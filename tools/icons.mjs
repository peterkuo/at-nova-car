// Geometric Austrian Alpine green badge with stylized road/tax emblem.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function renderPixel(x, y, n) {
  const nx = (x + 0.5) / n - 0.5;
  const ny = (y + 0.5) / n - 0.5;
  const r = Math.hypot(nx, ny);
  // Outer rounded-feel card / Alpine pine background #2d4f40
  const bg = 0x2d4f40;
  const cream = 0xf5f3ec;
  const accent = 0xc84b3c;

  // Inner subtle ring
  if (r > 0.37 && r < 0.405) return cream;
  // Austrian crimson accent bar at bottom inside ring
  if (r <= 0.34 && ny > 0.14 && ny < 0.205 && Math.abs(nx) < 0.21) return accent;
  // Stylized minimalist car roof + body silhouette in cream
  const body = Math.abs(nx) < 0.24 && ny >= 0.01 && ny <= 0.11;
  const cabin = ny >= -0.095 && ny < 0.01 && Math.abs(nx) < (0.14 + (ny + 0.095) * 0.65);
  const wheelL = Math.hypot(nx + 0.125, ny - 0.11) < 0.048;
  const wheelR = Math.hypot(nx - 0.125, ny - 0.11) < 0.048;
  if (wheelL || wheelR) return bg;
  if (body || cabin) return cream;
  return bg;
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      data.writeUIntBE(renderPixel(x, y, n), y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
