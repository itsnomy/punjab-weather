// Launcher icon generator — no deps, plain PNG writer + supersampled vector-ish shapes.
// node tools/icon.js  ->  res/mipmap-*/ic_launcher.png  +  ../icon-512.png
const fs = require("fs");
const zlib = require("zlib");
const path = require("path");

/* ---------- png ---------- */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function writePNG(file, w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, png);
}

/* ---------- geometry (unit space 0..1) ---------- */
const inRoundSquare = (x, y, r) => {
  const dx = Math.max(Math.abs(x - 0.5) - (0.5 - r), 0);
  const dy = Math.max(Math.abs(y - 0.5) - (0.5 - r), 0);
  return dx * dx + dy * dy <= r * r;
};
const inCircle = (x, y, cx, cy, r) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
function inCapsule(x, y, x1, y1, x2, y2, r) {
  const dx = x2 - x1, dy = y2 - y1;
  const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)));
  return inCircle(x, y, x1 + dx * t, y1 + dy * t, r);
}
function inCloud(x, y) {
  return (
    inCapsule(x, y, 0.335, 0.578, 0.665, 0.578, 0.075) ||
    inCircle(x, y, 0.372, 0.532, 0.106) ||
    inCircle(x, y, 0.516, 0.487, 0.136) ||
    inCircle(x, y, 0.658, 0.548, 0.096)
  );
}
const DROPS = [
  [0.345, 0.725, 0.305, 0.828],
  [0.505, 0.725, 0.465, 0.828],
  [0.665, 0.725, 0.625, 0.828],
];
const inDrop = (x, y) => DROPS.some((d) => inCapsule(x, y, d[0], d[1], d[2], d[3], 0.0225));

const lerp = (a, b, t) => a + (b - a) * t;
const mix = (c1, c2, t) => [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)];

const BG_T = [0x11, 0x27, 0x41];
const BG_B = [0x07, 0x11, 0x1d];
const CL_T = [0xef, 0xfa, 0xff];
const CL_B = [0x8f, 0xd6, 0xf7];
const DROP = [0x5e, 0xcb, 0xff];

/* ---------- render ---------- */
function render(size, S) {
  const W = size * S;
  const big = Buffer.alloc(W * W * 4);
  for (let py = 0; py < W; py++) {
    for (let px = 0; px < W; px++) {
      const x = (px + 0.5) / W, y = (py + 0.5) / W;
      const i = (py * W + px) * 4;
      if (!inRoundSquare(x, y, 0.225)) { big[i + 3] = 0; continue; }
      let col = mix(BG_T, BG_B, Math.min(1, y * 1.15));
      if (inCloud(x, y)) col = mix(CL_T, CL_B, Math.min(1, (y - 0.37) / 0.26));
      else if (inDrop(x, y)) col = DROP;
      big[i] = col[0]; big[i + 1] = col[1]; big[i + 2] = col[2]; big[i + 3] = 255;
    }
  }
  // box downsample
  const out = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < S; sy++) for (let sx = 0; sx < S; sx++) {
        const i = ((y * S + sy) * W + (x * S + sx)) * 4;
        const al = big[i + 3] / 255;
        r += big[i] * al; g += big[i + 1] * al; b += big[i + 2] * al; a += al;
      }
      const n = S * S, o = (y * size + x) * 4;
      if (a > 0) { out[o] = Math.round(r / a); out[o + 1] = Math.round(g / a); out[o + 2] = Math.round(b / a); }
      out[o + 3] = Math.round((a / n) * 255);
    }
  }
  return out;
}

const DENS = [
  ["mipmap-mdpi", 48],
  ["mipmap-hdpi", 72],
  ["mipmap-xhdpi", 96],
  ["mipmap-xxhdpi", 144],
  ["mipmap-xxxhdpi", 192],
];
const base = path.join(__dirname, "..");
for (const [dir, size] of DENS) {
  writePNG(path.join(base, "res", dir, "ic_launcher.png"), size, size, render(size, 4));
  console.log(`${dir}/ic_launcher.png  ${size}x${size}`);
}
writePNG(path.join(base, "..", "icon-512.png"), 512, 512, render(512, 2));
console.log("../icon-512.png  512x512");
