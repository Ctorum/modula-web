// Gera os ícones PNG sem dependências: dois acordes (círculos) ligados por um arco de transição.
import { deflateSync } from "node:zlib";
import { writeFileSync } from "node:fs";

const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = ~0; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };

const BG = [28, 24, 19], BRASS = [226, 188, 96], TEAL = [96, 190, 196], INK = [244, 237, 224];
function draw(size) {
  const SS = 3, px = Buffer.alloc(size * (size * 3 + 1));
  const s = size;
  const circ = (x, y, cx, cy, r) => Math.hypot(x - cx * s, y - cy * s) <= r * s;
  const ring = (x, y, cx, cy, r, w) => Math.abs(Math.hypot(x - cx * s, y - cy * s) - r * s) <= (w * s) / 2;
  for (let y = 0; y < s; y++) {
    px[y * (s * 3 + 1)] = 0;
    for (let x = 0; x < s; x++) {
      let acc = [0, 0, 0];
      for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) {
        const fx = x + (i + 0.5) / SS, fy = y + (j + 0.5) / SS;
        let c = BG;
        // arco entre os dois acordes
        const ang = Math.atan2(fy - 0.78 * s, fx - 0.5 * s);
        if (ring(fx, fy, 0.5, 0.78, 0.30, 0.035) && ang < -0.35 && ang > -2.8) c = INK;
        if (circ(fx, fy, 0.30, 0.50, 0.14)) c = BRASS;
        if (circ(fx, fy, 0.70, 0.50, 0.14)) c = TEAL;
        acc = acc.map((v, k) => v + c[k]);
      }
      const o = y * (s * 3 + 1) + 1 + x * 3;
      for (let k = 0; k < 3; k++) px[o + k] = Math.round(acc[k] / (SS * SS));
    }
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(s, 0); ihdr.writeUInt32BE(s, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(px)), chunk("IEND", Buffer.alloc(0))]);
}
writeFileSync("public/icon-192.png", draw(192));
writeFileSync("public/icon-512.png", draw(512));
writeFileSync("app/apple-icon.png", draw(180));
writeFileSync("app/icon.png", draw(512));
