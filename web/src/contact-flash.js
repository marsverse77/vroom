import { CanvasTexture, SRGBColorSpace } from 'three';

// Painted once at startup and shared by all four pooled comic impact sprites.
export function makeContactFlash() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const g = canvas.getContext('2d');
  const paint = (color, path) => {
    g.fillStyle = color;
    g.fill(new Path2D(path));
  };

  paint('#e75221', 'M59 28 Q65 42 70 44 L88 26 L84 48 Q91 53 107 46 L98 62 L115 70 L96 78 L99 93 L81 88 L74 104 L62 91 Q54 93 44 104 L44 88 L24 92 L34 74 L17 65 L38 60 L31 42 L50 48 Z');
  paint('#ffb934', 'M59 35 L68 51 L83 37 L79 54 L99 51 L91 64 L106 70 L89 75 L93 86 L77 82 L72 95 L63 85 L48 95 L48 82 L32 86 L42 71 L26 65 L44 61 L37 49 L53 54 Z');
  paint('#fff2ab', 'M61 48 L68 58 L77 52 L76 61 L89 59 L82 68 L91 72 L78 75 L78 82 L66 78 L56 85 L55 78 L44 80 L50 69 L41 66 L54 64 L50 56 L59 59 Z');
  paint('#fffbdc', 'M60 61 Q66 54 71 61 Q77 61 75 67 Q79 72 71 74 Q67 79 62 73 Q54 72 56 66 Z');
  paint('#ffb637', 'M18 30 Q19 23 25 29 L34 40 Z M94 20 Q99 11 102 17 Q102 20 92 28 Z M101 98 L114 103 Q119 109 112 109 Z M18 82 Q9 90 12 92 Q16 95 24 82 Z');
  paint('#ffe897', 'M49 25 L44 16 Q43 12 47 13 Z M108 37 L116 31 Q121 31 118 34 Z M38 100 L32 111 Q32 115 37 110 Z');
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
