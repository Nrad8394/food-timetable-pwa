// Draws the app icon (a plate ring) and writes PNGs with node:zlib. Run: node scripts/make-icons.mjs
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const BG = hex('#fffdf9'), ACCENT = hex('#d9603b'), GREEN = hex('#8fb996'), EMPTY = hex('#f1ebe2');

function colorAt(x, y, n) {
  const dx = x - n / 2, dy = y - n / 2;
  const r = Math.hypot(dx, dy) / n;
  if (r < 0.22 || r > 0.38) return BG;
  // angle from 12 o'clock, clockwise, 0..1
  const a = ((Math.atan2(dx, -dy) / (2 * Math.PI)) + 1) % 1;
  return a < 0.62 ? ACCENT : a < 0.82 ? GREEN : EMPTY;
}

function png(n) {
  const SS = 4;
  const raw = Buffer.alloc(n * (n * 3 + 1));
  for (let y = 0; y < n; y++) {
    raw[y * (n * 3 + 1)] = 0;
    for (let x = 0; x < n; x++) {
      const sum = [0, 0, 0];
      for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
        const c = colorAt(x + (sx + 0.5) / SS, y + (sy + 0.5) / SS, n);
        sum[0] += c[0]; sum[1] += c[1]; sum[2] += c[2];
      }
      const o = y * (n * 3 + 1) + 1 + x * 3;
      for (let k = 0; k < 3; k++) raw[o + k] = Math.round(sum[k] / (SS * SS));
    }
  }
  const crcTable = Array.from({ length: 256 }, (_, i) => {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = buf => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(n, 0); ihdr.writeUInt32BE(n, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0; // 8-bit RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ]);
}

for (const n of [192, 512]) writeFileSync(`icons/icon-${n}.png`, png(n));
console.log('wrote icons/icon-192.png and icons/icon-512.png');
