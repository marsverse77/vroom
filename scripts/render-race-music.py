"""Rebuild the shipped original music: python3 scripts/render-race-music.py [track IDs].

Requires NumPy and FFmpeg with libopus (set FFMPEG to override the executable).
The source score, instruments and percussion are synthesized here without samples.
"""
import argparse
from functools import lru_cache
import os
from pathlib import Path
import subprocess

import numpy as np

from race_scores import SCORES

RATE = 32000
TAU = 2 * np.pi
OUT = Path(__file__).resolve().parents[1] / "web/public/audio/music"
SCALES = {
    "major": (0, 2, 4, 5, 7, 9, 11), "minor": (0, 2, 3, 5, 7, 8, 10),
    "dorian": (0, 2, 3, 5, 7, 9, 10), "mixolydian": (0, 2, 4, 5, 7, 9, 10),
    "lydian": (0, 2, 4, 6, 7, 9, 11),
    "harmonic_minor": (0, 2, 3, 5, 7, 8, 11),
    "melodic_minor": (0, 2, 3, 5, 7, 9, 11),
    "double_harmonic": (0, 1, 4, 5, 7, 8, 11),
}
# Positions within a bar, encoded in hexadecimal sixteenths:
# kick, backbeat, hat/shaker, bass, chord stabs, auxiliary percussion, swing.
GROOVES = {
    "lounge": ("08a", "4c", "02468ace", "0368be", "268d", "7f", .18),
    "grass": ("08", "4c", "246ace", "048c", "4c", "27af", .13),
    "stomp": ("068a", "4c", "0248ace", "068ae", "269d", "37be", .10),
    "breaks": ("03a", "4bc", "026789abef", "035689bd", "369e", "27af", .00),
    "disco": ("048c", "4c", "0268acef", "023678abe", "26ae", "39bf", .02),
    "ski": ("068", "4c", "02468ace", "0478be", "26ae", "17bd", .04),
    "island": ("069", "4c", "024678acef", "036abe", "367abe", "37ad", .09),
    "batucada": ("038a", "6c", "0235678abcef", "0368bd", "369be", "2479bef", .12),
    "rock": ("0268b", "4c", "02468ace", "024678ace", "068b", "7ef", .00),
    "bounce": ("0368", "4c", "02468ace", "036abe", "269e", "5bf", .10),
    "half": ("03a", "8", "0268acde", "037ad", "06b", "47cf", .18),
    "swing": ("08a", "4c", "02468ace", "048c", "4c", "6e", .44),
    "lift": ("048c", "4c", "0268acef", "0268ace", "26ae", "3bdf", .00),
    "glide": ("069", "4c", "02468ace", "047abd", "36ad", "7bf", .12),
    "jig": ("048c", "4c", "0234678abcef", "048c", "27af", "37bf", .29),
    "tribal": ("038c", "6c", "0268ace", "0378cd", "38be", "24579bdf", .13),
    "march": ("068", "24ace", "02468ace", "048c", "26ae", "37bf", .02),
    "funk": ("037a", "4c", "0234678abcef", "03579adf", "367bde", "2abf", .14),
    "cascade": ("068", "4c", "0268acde", "0269ce", "27bf", "357adf", .03),
    "samba": ("0369b", "4c", "0235678abdef", "03689ce", "367abe", "247abf", .10),
    "rocket": ("0368c", "4c", "024678acef", "023679bdef", "269d", "37bf", .00),
    "regatta": ("089", "4c", "0246ace", "0468be", "26ae", "37abef", .19),
    "motorik": ("048c", "4c", "02468ace", "024678acf", "369e", "3bdf", .01),
    "skank": ("089", "48c", "02468acdef", "0678bd", "26ae", "37bf", .14),
    "bolero": ("08a", "347bc", "02468ace", "0378bde", "269c", "3579def", .06),
    "rail": ("028a", "4bc", "01245689acde", "048ce", "26ae", "37bf", .17),
    "patter": ("069", "4bce", "0245678acef", "0358abe", "369e", "256abef", .22),
    "shuffle": ("08a", "4c", "0234678abcdef", "03478bcf", "37bf", "7ef", .31),
    "shuffle_pop": ("038a", "4c", "024678ace", "0358ad", "369d", "37af", .18),
    "tresillo": ("069", "3c", "02468ace", "0369be", "369e", "25ae", .09),
    "clock": ("048b", "4c", "01246789abce", "0268bcf", "26ad", "357bdf", .01),
    "drift": ("069c", "48c", "02468ace", "03568acd", "369e", "7bef", .10),
    "procession": ("08", "46ce", "246ace", "048bc", "26ae", "37bf", .08),
}
# Additive spectra, with a separate brightness envelope for each material.
# Values are harmonic amplitudes, brightness falloff, attack, and release.
TONES = {
    "mandolin": ((1, .55, .37, .19, .18, .12, .14, .09), 4.5, .004, .095),
    "guitar": ((1, .48, .11, .18, .03, .09, .06), 3.4, .004, .10),
    "uke": ((1, .40, .26, .06, .12, .03), 6.1, .003, .08),
    "twang": ((1, .60, .12, .40, .09, .23, .04, .13), 3.4, .005, .13),
    "surf": ((1, .48, .25, .31, .08, .19, .06, .12), 2.8, .006, .14),
    "reed": ((1, .10, .43, .07, .19, .03, .12), .85, .026, .075),
    "squeeze": ((1, .44, .37, .22, .13, .07, .09), .6, .019, .09),
    "brass": ((1, .68, .47, .28, .16, .13, .07), 1.9, .035, .11),
    "horn": ((1, .63, .40, .28, .17, .11), 1.7, .052, .12),
    "air": ((1, .28, .08, .04), .38, .075, .24),
    "flute": ((1, .18, .13, .035), .7, .04, .13),
    "pulse": ((1, .63, .18, .20, .22, .07, .12), 1.9, .012, .10),
    "chip": ((1, 0, .27, 0, .13, 0, .07, 0, .04), 2.1, .005, .065),
    "soar": ((1, .55, .29, .20, .12, .09, .08, .06), 1.1, .026, .16),
    "drive": ((1, .7, .31, .33, .20, .23, .13), 1.7, .007, .09),
    "pad": ((1, .46, .27, .16, .1, .05), 1.3, .065, .20),
    "pizz": ((1, .46, .36, .12, .12, .06), 6.6, .004, .09),
    "finger": ((1, .46, .23, .09, .08), 3.8, .008, .065),
    "sub": ((1, .34, .13, .04), 2.1, .011, .07),
    "analog": ((1, .51, .33, .18, .11, .09), 3.3, .009, .074),
    "rubber": ((1, .51, .22, .18, .12), 5.4, .007, .085),
    "upright": ((1, .68, .29, .20, .11, .07), 3.5, .012, .078),
    "log": ((1, .40, .24, .13), 4.6, .007, .085),
    "organ": ((1, .59, .19, .41, .04, .14, .03, .06), .22, .016, .095),
    "fiddle": ((1, .63, .54, .32, .24, .21, .11, .07), .52, .042, .09),
    "ocarina": ((1, .075, .025), .55, .027, .15),
    "muted": ((.85, 1, .73, .42, .22, .13, .07), 2.1, .026, .1),
    "soprano": ((1, .34, .46, .21, .18, .08), .75, .037, .11),
    "clav": ((1, .61, .48, .28, .10, .17), 7.9, .003, .075),
    "baritone": ((1, .80, .45, .27, .14, .11, .06), 1.4, .029, .095),
    "bouzouki": ((1, .35, .27, .37, .12, .22, .10, .11), 4.4, .004, .12),
}
# Inharmonic partials give each struck or tine instrument a distinctive attack.
MALLETS = {
    "wood": ((1, 3.99, 9.75), (1, .37, .13), (.34, .055, .018)),
    "pan": ((1, 2.014, 3.02, 4.16, 5.19), (1, .50, .36, .17, .11), (.54, .26, .12, .07, .042)),
    "bells": ((1, 2.40, 3.01, 4.22), (1, .39, .28, .16), (.71, .28, .17, .10)),
    "glass": ((1, 2.72, 4.08, 5.93), (1, .43, .28, .14), (.79, .33, .19, .08)),
    "vibes": ((1, 3.98, 10.02), (1, .31, .07), (.75, .16, .045)),
    "keys": ((1, 2, 2.99, 4.03, 7.02), (1, .32, .24, .1, .07), (.73, .32, .15, .11, .04)),
    "harp": ((1, 2.002, 3.002, 4.01, 5.012), (1, .48, .29, .17, .12), (.53, .25, .16, .09, .06)),
    "fm": ((1, 2.002, 3.58, 5.13), (1, .38, .35, .16), (.72, .35, .17, .08)),
    "kalimba": ((1, 2.02, 5.14, 7.28), (1, .18, .46, .13), (.62, .11, .077, .029)),
    "dulcimer": ((1, 1.004, 2.005, 3.012, 4.16), (.65, .5, .43, .20, .13), (.68, .74, .31, .15, .055)),
    "celesta": ((1, 2.01, 3.93, 5.27), (1, .13, .65, .2), (.88, .23, .23, .11)),
    "bronze": ((1, 1.496, 2.34, 3.06, 4.56), (1, .12, .33, .30, .14), (.70, .48, .26, .19, .074)),
}


@lru_cache(maxsize=768)
def tone(name, midi, milliseconds):
    freq = 440 * 2 ** ((midi - 69) / 12)
    hold = milliseconds * .001
    release = .16 if name in MALLETS else TONES[name][3]
    t = np.arange(int((hold + 4 * release) * RATE)) / RATE
    if name in MALLETS:
        partials, amps, decays = MALLETS[name]
        wave = np.zeros_like(t)
        for ratio, amp, decay in zip(partials, amps, decays):
            if freq * ratio < RATE * .46:
                wave += amp * np.sin(TAU * freq * ratio * t) * np.exp(-t / decay)
        if name == "vibes":
            wave *= .89 + .11 * np.cos(TAU * 5.6 * t)
        attack = .0035
    else:
        harmonics, falloff, attack, _ = TONES[name]
        phase = TAU * freq * t
        if name in ("flute", "air", "reed", "horn", "surf", "soar", "squeeze", "fiddle", "soprano", "ocarina"):
            phase += freq * .00075 * np.sin(TAU * 5.5 * t) * (1 - np.exp(-t * 9))
        if name in ("twang", "rubber", "log"):
            phase += freq * .007 * (1 - np.exp(-t * 45))
        wave = np.zeros_like(t)
        for i, amp in enumerate(harmonics, 1):
            if amp and i * freq < RATE * .46:
                wave += amp * np.sin(i * phase + .09 * (i - 1)) * np.exp(-t * falloff * (.26 + i * .32))
        if name in ("soar", "squeeze", "pad", "mandolin", "drive", "surf", "bouzouki"):
            wave += .24 * np.sin(phase * 1.003) + .16 * np.sin(phase * 1.995)
        if name == "drive":
            wave = np.tanh(1.6 * wave)
    wave *= (1 - np.exp(-t / attack)) * np.exp(-np.maximum(0, t - hold) / release)
    # Normalize onset so that mixing levels for the score are portable.
    return (wave / max(.68, np.max(np.abs(wave)))).astype("float32")


def make_drums(seed):
    rng = np.random.default_rng(seed)
    t = np.arange(int(RATE * .6)) / RATE
    white = rng.normal(0, .5, len(t))
    bright = np.concatenate(([0], np.diff(white)))
    smooth = np.convolve(white, np.ones(4) / 4, "same")
    def pitch_drop(high, low, rate):
        return np.sin(TAU * (low * t + (high - low) / rate * (1 - np.exp(-rate * t))))
    kick = pitch_drop(147, 48, 32) * np.exp(-t * 12) + .23 * bright * np.exp(-t * 220)
    snare = .55 * smooth * np.exp(-t * 28) + .27 * bright * np.exp(-t * 25) + .44 * pitch_drop(245, 166, 31) * np.exp(-t * 44)
    clap = bright * (.68*np.exp(-t*29) + .53*np.exp(-abs(t-.014)*180) + .36*np.exp(-abs(t-.027)*190))
    hat = bright * np.exp(-t * 91) + .12 * np.sin(TAU * 6203 * t) * np.exp(-t * 127)
    loose = bright * np.exp(-t * 30)
    rim = (.58*np.sin(TAU*875*t) + .4*np.sin(TAU*1663*t) + bright*.20) * np.exp(-t*96)
    tom = pitch_drop(217, 105, 15) * np.exp(-t * 18) + .13 * smooth * np.exp(-t * 67)
    block = (.64*np.sin(TAU*638*t) + .28*np.sin(TAU*1043*t) + .12*white) * np.exp(-t*56)
    drums = (kick, snare, clap, hat, loose, rim, tom, block)
    names = ("kick", "snare", "clap", "hat", "loose", "rim", "tom", "block")
    # All percussion starts and ends at zero, even at the loop boundary.
    env = (1 - np.exp(-t*1200)) * np.minimum(1, (.6 - t) * 100)
    return {k: (a * env / np.max(np.abs(a * env))).astype("float32") for k, a in zip(names, drums)}


def render(score, seed):
    beat = 60 / score.bpm
    length = round(16 * 4 * beat * RATE)
    mix = np.zeros((length, 2), dtype="float32")
    space = np.zeros_like(mix)
    drums = make_drums(seed)
    scale = SCALES[score.mode]
    rhythm = GROOVES[score.groove]
    patterns = [tuple(int(ch, 16) for ch in part) for part in rhythm[:6]]

    def note(d):
        return score.key + 12 * (d // 7) + scale[d % 7]

    def add(wave, step, gain, pan=0., send=.0):
        # Mixing modulo the loop length also carries release/reverb over the seam.
        frame = round(step * beat * RATE / 4) % length
        gains = gain * np.sqrt([(1 - pan) * .5, (1 + pan) * .5])
        count = min(length-frame, len(wave))
        for buf, offset, section in ((wave[:count], frame, count), (wave[count:], 0, len(wave)-count)):
            if not section:
                continue
            for side in (0, 1):
                samples = buf * gains[side]
                mix[offset:offset+section, side] += samples
                if send:
                    space[offset:offset+section, side] += samples * send

    def play(name, pitch, start, slots, gain, pan, send):
        length_ms = max(28, round(slots * beat * 250))
        add(tone(name, pitch, length_ms), start, gain, pan, send)

    def motif(text):
        return [tuple(map(int, event.split(":"))) for event in text.split()]

    phrases = (motif(score.motif), motif(score.reply))
    swing = rhythm[-1]
    electric = score.groove in ("disco","breaks","half","lift","rocket","bounce","cascade","motorik","clock","drift")
    airy = score.lead in ("air","fm","glass","vibes","flute","bells")
    for bar in range(16):
        chord = score.progression[bar % 8]
        # First statement, answering phrase, reduced bridge, full-band final phrase.
        bridge = bar in (8, 9)
        chorus = bar >= 12
        def at(pos):
            # Swing a pair of written eighths, retaining the strong beat.
            swing_curve = (0., .5, 1., .5)[pos % 4]
            return bar * 16 + pos + swing_curve * swing
        kick, back, hats, bassline, stabs, aux = patterns
        for p in kick:
            if not bridge or p in (0, 8):
                add(drums["kick"], at(p), .41 if p % 4 == 0 else .30)
        for p in back:
            hit = "clap" if electric else ("rim" if score.groove in ("samba", "island", "lounge") else "snare")
            if bridge:
                hit = "rim"
            add(drums[hit], at(p) + .032, .28 if p in (4, 8, 12) else .13, -.08, .22)
        for p in hats:
            if not bridge or p % 2 == 0:
                open_hat = (p == hats[-1] and bar % 2 == 1) or (electric and p in (6,14) and chorus)
                add(drums["loose" if open_hat else "hat"], at(p), .080 if p % 4 == 2 else .047, .31, .08)
        hand = "tom" if score.groove in ("tribal","batucada","stomp","jig","rock") else "block" if not electric else "rim"
        for i, p in enumerate(aux):
            if (bar % 4 >= 2 or chorus) and not bridge:
                add(drums[hand], at(p) + .04, .108 if i % 2 else .079, -.40, .23)
        if bar in (3, 7, 11, 15):
            for i, p in enumerate((13,14,15) if bar % 8 == 7 else (14,15)):
                add(drums["tom" if i < 2 else "snare"], at(p), .115 + i*.024, -.25+i*.20, .17)
        for i, p in enumerate(bassline):
            if bridge and i % 2:
                continue
            span = (bassline[i+1] if i+1 < len(bassline) else 16) - p
            bass = chord - 14
            if p >= 14:
                bass = score.progression[(bar + 1) % 8] - 14 - 1
            elif i % 4 == 2 or (not electric and p in (4,12)):
                bass += 4
            elif electric and i % 4 == 3:
                bass += 7
            play(score.bass, note(bass), at(p), span * (.69 if electric else .78), .32 if i == 0 else .26, -.025, .026)

        chord_notes = [note(chord+d) for d in (0,2,4)]
        # Close voicings and inversions keep accompaniment below the melody.
        chord_notes = sorted(n - 12 if n > score.key+5 else n for n in chord_notes)
        if score.comp == "pad":
            for i, n in enumerate(chord_notes):
                play("pad", n, at(0) + i*.027, 12.5 if bridge else 8.5, .093, -.38+i*.32, .48)
            for i, p in enumerate(stabs):
                if not bridge:
                    play("keys", chord_notes[i%3]+12, at(p), .65, .098, .43, .43)
        elif score.comp == "harp":
            for i, p in enumerate((0,3,6,8,11,14)):
                play("harp", chord_notes[(i + bar) % 3] + (12 if i % 3 == 1 else 0),
                     at(p), 2.4, .091, -.47 + .15 * (i % 5), .45)
        else:
            for p in stabs:
                if bridge and p != stabs[0]:
                    continue
                for i, n in enumerate(chord_notes):
                    play(score.comp, n, at(p) + .05*i, 1.22, .114, -.48 + .09*i, .22)

        phrase = phrases[(bar % 4 in (1,3)) ^ (bar in (6,7,12,13))]
        lead_name = score.answer if bridge or bar in (5, 11) else score.lead
        for i, (pos, d) in enumerate(phrase):
            if bridge and i % 2:
                continue
            span = (phrase[i+1][0] if i+1 < len(phrase) else 16) - pos
            if bar in (3, 7, 11, 15) and i >= len(phrase)-2:
                # A different cadence at each phrase end, ending on the tonic at the loop.
                d = (chord + (4 if i == len(phrase)-2 else 2)) % 7 + (7 if d >= 8 else 0)
                if bar == 15 and i == len(phrase)-1:
                    d = 7
            sustain = 1.17 if bridge else .82 if lead_name in ("flute","air","soar","reed") else .68
            play(lead_name, note(d), at(pos), span*sustain, .302 if i in (0,3) else .264, .065, .45 if airy else .32)
            if chorus and i in (0, len(phrase)-2):
                play(score.answer, note(d-2), at(pos)+.075, span*.82, .117, .45, .37)
        if not bridge and bar % 4 in (1,3):
            for p, interval in ((10,4), (13,2)):
                play(score.answer, note(chord+interval), at(p), 1.15, .095, .49, .43)

    # A bounded circular stereo delay and early room reflections; all baked.
    for secs, level, cross in ((.029,.22,True),(.057,.14,False),(.083,.11,True),
                               (beat*.75,.23,True),(beat*1.50,.09,False)):
        reflected = space[:,::-1] if cross else space
        mix += level * np.roll(reflected, round(secs*RATE), axis=0)
    # Gentle bus saturation and level matching with headroom for game sounds.
    mix = np.tanh(1.2 * mix)
    rms = np.sqrt(np.mean(mix*mix))
    mix *= min(.163 / rms, .91 / np.max(np.abs(mix)))
    # Opus begins with fresh predictor state on each decoded loop. Taper four
    # milliseconds inside the downbeat so the decoded edge stays click-free.
    edge = np.sin(np.linspace(0, np.pi/2, round(.004*RATE))) ** 2
    mix[:len(edge)] *= edge[:, None]
    mix[-len(edge):] *= edge[::-1, None]
    return np.round(mix*32767).astype("<i2")


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("ids", nargs="*", help="Defaults to all tracks including garage.")
    args = p.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    for name in args.ids or SCORES:
        if name not in SCORES:
            p.error(f"Unknown track: {name}")
        score = SCORES[name]
        pcm = render(score, list(SCORES).index(name) + 713)
        target = OUT / (name + ".ogg")
        subprocess.run([os.environ.get("FFMPEG", "ffmpeg"), "-hide_banner", "-loglevel", "error",
            "-y", "-f", "s16le", "-ar", str(RATE), "-ac", "2", "-i", "pipe:0",
            "-c:a", "libopus", "-b:a", "56k", "-vbr", "on", "-application", "audio",
            "-metadata", f"title={score.title}", "-metadata", "artist=Vroom Buddies",
            "-metadata", f"comment=Original 16-bar score; {score.bpm} BPM", str(target)],
            input=pcm.tobytes(), check=True)
        print(f"{name:8s} {score.bpm} BPM  {len(pcm)/RATE:5.2f}s  {target.stat().st_size:6d} bytes", flush=True)


if __name__ == "__main__":
    main()
