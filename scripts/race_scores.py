"""Original Vroom Buddies arrangements. Melody events are sixteenth:scale-degree.

Pitches and chord roots are relative to the tonic. A bar is divided into sixteen
equal parts, including the compound-meter shuffles (four dotted beats).
"""
from typing import NamedTuple


class Score(NamedTuple):
    title: str
    bpm: int
    key: int
    mode: str
    progression: tuple
    lead: str
    answer: str
    comp: str
    bass: str
    groove: str
    motif: str
    reply: str


SCORES = {
    "garage": Score("Keys in the Ignition", 104, 60, "major", (0, 5, 1, 4, 0, 2, 3, 4),
        "keys", "vibes", "guitar", "finger", "lounge",
        "0:4 3:6 6:7 9:4 12:2", "2:2 4:3 7:4 10:1 13:0"),
    "meadow": Score("Windmill Relay", 135, 62, "major", (0, 3, 0, 4, 5, 3, 4, 0),
        "mandolin", "flute", "guitar", "upright", "grass",
        "0:2 2:4 4:7 7:6 8:4 12:2 14:1", "0:0 3:2 6:3 8:5 11:4 14:2"),
    "canyon": Score("Switchback Stampede", 132, 57, "dorian", (0, 0, 3, 0, 6, 3, 4, 0),
        "twang", "reed", "mandolin", "upright", "stomp",
        "0:0 3:0 4:2 6:3 8:4 11:6 14:4", "1:7 4:6 6:4 9:3 11:2 14:0"),
    "station": Score("Launch Window", 146, 59, "dorian", (0, 3, 5, 4, 0, 6, 3, 4),
        "pulse", "fm", "keys", "sub", "breaks",
        "0:7 2:4 5:8 7:4 9:10 12:8 15:6", "0:9 3:7 5:5 8:4 10:8 13:7"),
    "city": Score("Neon Overdrive", 140, 58, "minor", (0, 5, 2, 6, 0, 3, 5, 6),
        "brass", "pulse", "pad", "analog", "disco",
        "0:7 3:7 6:9 8:11 11:10 14:9", "2:6 4:8 7:9 10:6 12:4 15:6"),
    "snow": Score("Summit Slalom", 138, 64, "major", (0, 4, 5, 3, 1, 5, 4, 0),
        "bells", "reed", "keys", "finger", "ski",
        "0:7 2:9 4:11 7:9 8:8 11:6 14:4", "0:5 4:7 6:9 8:8 10:7 12:4"),
    "beach": Score("First Light Calypso", 126, 62, "major", (0, 3, 1, 4, 5, 3, 4, 0),
        "pan", "flute", "uke", "finger", "island",
        "0:4 3:7 6:9 9:8 12:7 14:4", "2:2 5:4 7:5 10:4 13:1 15:2"),
    "jungle": Score("Canopy Clatter", 136, 60, "dorian", (0, 3, 0, 6, 2, 3, 4, 0),
        "wood", "flute", "pan", "log", "batucada",
        "0:7 2:4 4:5 7:7 10:9 12:7 14:4", "1:3 4:5 6:8 9:7 11:5 14:3"),
    "volcano": Score("Magma Motor", 145, 55, "minor", (0, 5, 3, 4, 0, 6, 5, 4),
        "drive", "brass", "guitar", "analog", "rock",
        "0:0 2:0 5:4 8:7 10:7 13:6 15:4", "0:9 4:7 7:6 8:4 12:5 14:4"),
    "candy": Score("Jellybean Jackpot", 147, 63, "major", (0, 5, 1, 4, 0, 2, 3, 4),
        "chip", "bells", "keys", "rubber", "bounce",
        "0:4 2:7 4:9 6:11 9:9 12:7 15:4", "0:8 3:5 6:4 8:7 10:5 13:2"),
    "moon": Score("Lunar Lowrider", 112, 61, "lydian", (0, 1, 0, 4, 2, 1, 5, 4),
        "fm", "air", "pad", "sub", "half",
        "0:7 5:10 8:9 11:6 14:4", "2:3 6:7 9:8 12:6 15:4"),
    "autumn": Score("Acorn Express", 132, 55, "major", (0, 2, 3, 4, 5, 1, 4, 0),
        "reed", "mandolin", "guitar", "upright", "swing",
        "0:4 3:6 4:7 7:6 8:4 11:2 14:0", "0:3 3:5 6:7 8:9 12:7 15:5"),
    "rainbow": Score("Cloud Nine", 148, 65, "lydian", (0, 1, 4, 0, 5, 1, 4, 0),
        "soar", "bells", "keys", "analog", "lift",
        "0:2 2:4 5:7 8:10 12:11 15:9", "0:8 4:6 7:7 10:4 12:3 15:4"),
    "ice": Score("Northern Lights", 128, 62, "dorian", (0, 3, 6, 0, 2, 3, 4, 0),
        "vibes", "air", "harp", "finger", "glide",
        "0:7 4:6 6:4 9:2 12:0", "1:3 4:5 8:8 11:6 14:4"),
    "pirate": Score("Jolly Rigging", 121, 62, "mixolydian", (0, 6, 3, 0, 5, 3, 6, 0),
        "squeeze", "flute", "mandolin", "upright", "jig",
        "0:0 2:2 3:4 4:7 7:6 8:4 10:2 12:4", "0:5 2:7 4:8 7:7 8:5 10:3 12:2 15:1"),
    "dino": Score("Cretaceous Caravan", 127, 56, "mixolydian", (0, 0, 6, 3, 0, 5, 6, 0),
        "horn", "wood", "guitar", "log", "tribal",
        "0:0 3:2 6:4 8:6 12:4", "0:7 4:9 7:7 10:4 12:3 15:2"),
    "toy": Score("Clockwork Rally", 142, 65, "major", (0, 4, 0, 1, 3, 0, 4, 0),
        "pizz", "chip", "wood", "rubber", "march",
        "0:0 2:4 4:7 6:4 9:6 11:5 12:2 14:4", "0:7 3:9 4:11 7:9 8:8 10:5 13:4"),
    "sunset": Score("Last Light Boulevard", 122, 60, "mixolydian", (0, 6, 3, 0, 5, 6, 4, 0),
        "surf", "keys", "guitar", "finger", "funk",
        "1:4 4:6 6:7 9:6 11:4 14:2", "0:3 3:4 6:6 8:5 11:2 14:0"),
    "crystal": Score("Prism Echoes", 139, 63, "dorian", (0, 2, 3, 4, 0, 6, 3, 0),
        "glass", "vibes", "harp", "sub", "cascade",
        "0:4 2:7 5:9 7:11 10:7 13:4", "1:5 3:8 6:10 9:8 11:6 14:3"),
    "reef": Score("Bubble Samba", 125, 64, "major", (0, 1, 4, 0, 5, 2, 4, 0),
        "flute", "pan", "keys", "finger", "samba",
        "0:7 3:9 5:8 7:7 10:4 13:2", "2:4 4:5 6:7 9:6 11:5 14:3"),
    "galaxy": Score("Starfield Finale", 151, 60, "minor", (0, 5, 6, 4, 0, 2, 5, 6),
        "soar", "fm", "pad", "analog", "rocket",
        "0:4 2:7 4:9 7:11 10:9 12:8 15:7", "0:11 4:10 6:8 8:7 11:6 14:4"),
}
