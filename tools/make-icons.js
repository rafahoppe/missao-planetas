/* Desenha os ícones do aplicativo (PNG) sem depender de nenhuma biblioteca.
   Uso: node tools/make-icons.js */
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function crc32(buf) {
  let c, crc = ~0;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return ~crc >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

const BG = [11, 16, 48], BODY = [233, 196, 106], BAND = [212, 169, 74], RING = [244, 227, 177], STAR = [255, 255, 255];

// Cor de um ponto (x, y entre 0 e 1): Saturno no centro, sobre o céu escuro.
function color(x, y) {
  const dx = x - 0.5, dy = y - 0.5;
  const a = -0.32, rx = dx * Math.cos(a) - dy * Math.sin(a), ry = dx * Math.sin(a) + dy * Math.cos(a);
  const e = Math.sqrt((rx / 0.34) ** 2 + (ry / 0.095) ** 2);
  const inBody = Math.hypot(dx, dy) < 0.2;
  if (e > 0.8 && e < 1 && !(inBody && ry < 0)) return RING;
  if (inBody) return Math.abs(ry + 0.06) < 0.02 || Math.abs(ry - 0.09) < 0.025 ? BAND : BODY;
  const stars = [[0.2, 0.22, 0.012], [0.8, 0.18, 0.016], [0.74, 0.8, 0.012], [0.24, 0.76, 0.016], [0.5, 0.14, 0.008]];
  for (const s of stars) if (Math.hypot(x - s[0], y - s[1]) < s[2]) return STAR;
  return BG;
}

function png(size) {
  const SS = 3, raw = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0;
      for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
        const c = color((x + (sx + 0.5) / SS) / size, (y + (sy + 0.5) / SS) / size);
        r += c[0]; g += c[1]; b += c[2];
      }
      const o = y * (size * 3 + 1) + 1 + x * 3;
      raw[o] = r / (SS * SS); raw[o + 1] = g / (SS * SS); raw[o + 2] = b / (SS * SS);
    }
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0); head.writeUInt32BE(size, 4);
  head[8] = 8; head[9] = 2; head[10] = 0; head[11] = 0; head[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))
  ]);
}

const dir = path.join(__dirname, '..', 'icons');
fs.mkdirSync(dir, { recursive: true });
[192, 512].forEach(s => {
  fs.writeFileSync(path.join(dir, 'icon-' + s + '.png'), png(s));
  console.log('icons/icon-' + s + '.png');
});
