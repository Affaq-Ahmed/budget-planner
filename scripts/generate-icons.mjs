// Generates the PWA icon set (192/512/maskable/apple) into public/icons.
//
// We avoid a binary image dependency (sharp etc.) by drawing each icon
// pixel-by-pixel and emitting a minimal RGBA PNG with Node's built-in zlib.
// The mark is a three-bar chart on the brand emerald, matching the app's
// money/budget theme. Run with `node scripts/generate-icons.mjs`.

import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(__dirname, "..", "public", "icons");

// Brand palette (emerald), matching theme_color / app accent.
const BG = [16, 185, 129, 255]; // #10b981
const BG_DARK = [4, 120, 87, 255]; // #047857 — subtle vertical gradient base
const BAR = [255, 255, 255, 255];

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type, "ascii");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  // rgba: Uint8Array length width*height*4. Add filter byte (0) per row.
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter type 0 (None) per row
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, y * stride + stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function lerp(a, b, t) {
  return Math.round(a + (b - a) * t);
}

// Draw the icon. `padding` is fraction of size kept clear around the rounded
// square (0 for maskable full-bleed). `radius` is corner radius fraction.
function draw(size, { padding, radius, safe }) {
  const buf = Buffer.alloc(size * size * 4);
  const inset = Math.round(size * padding);
  const sq = size - inset * 2;
  const r = Math.round(sq * radius);

  // Bars live inside a safe square (for maskable, the inner 80% safe zone so
  // a circular mask never clips the mark).
  const binset = Math.round(size * (safe ?? padding));
  const bsq = size - binset * 2;
  const heights = [0.4, 0.6, 0.78]; // relative bar heights (all fit the square)
  const barCount = heights.length;
  const gap = bsq * 0.08;
  const barW = (bsq * 0.7 - gap * (barCount - 1)) / barCount;
  const barsLeft = binset + bsq * 0.15;
  const baseline = binset + bsq * 0.8;

  const set = (x, y, [rr, gg, bb, aa]) => {
    const i = (y * size + x) * 4;
    buf[i] = rr;
    buf[i + 1] = gg;
    buf[i + 2] = bb;
    buf[i + 3] = aa;
  };

  const inRoundedSquare = (x, y) => {
    const lx = x - inset;
    const ly = y - inset;
    if (lx < 0 || ly < 0 || lx >= sq || ly >= sq) return false;
    // Corner rounding.
    const cx = Math.min(lx, sq - 1 - lx);
    const cy = Math.min(ly, sq - 1 - ly);
    if (cx < r && cy < r) {
      const dx = r - cx;
      const dy = r - cy;
      if (dx * dx + dy * dy > r * r) return false;
    }
    return true;
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!inRoundedSquare(x, y)) {
        set(x, y, [0, 0, 0, 0]); // transparent outside
        continue;
      }
      const t = (y - inset) / sq; // vertical gradient
      let color = [
        lerp(BG[0], BG_DARK[0], t),
        lerp(BG[1], BG_DARK[1], t),
        lerp(BG[2], BG_DARK[2], t),
        255,
      ];
      // Bars.
      for (let b = 0; b < barCount; b++) {
        const bx0 = barsLeft + b * (barW + gap);
        const bx1 = bx0 + barW;
        const top = baseline - bsq * heights[b];
        if (x >= bx0 && x < bx1 && y >= top && y <= baseline) {
          color = BAR;
        }
      }
      set(x, y, color);
    }
  }
  return encodePng(size, size, buf);
}

mkdirSync(OUT_DIR, { recursive: true });

const targets = [
  { name: "icon-192.png", size: 192, opts: { padding: 0.12, radius: 0.22 } },
  { name: "icon-512.png", size: 512, opts: { padding: 0.12, radius: 0.22 } },
  // Maskable: full bleed background, mark kept inside the inner-80% safe zone.
  {
    name: "maskable-512.png",
    size: 512,
    opts: { padding: 0, radius: 0, safe: 0.16 },
  },
  { name: "apple-touch-icon.png", size: 180, opts: { padding: 0, radius: 0 } },
];

for (const { name, size, opts } of targets) {
  writeFileSync(join(OUT_DIR, name), draw(size, opts));
  console.log(`wrote public/icons/${name} (${size}x${size})`);
}
