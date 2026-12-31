// Austria NoVA Car Registration Tax emblem icon generator (180, 192, 512 PNG)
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

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const nx = (x + 0.5) / n - 0.5;
      const ny = (y + 0.5) / n - 0.5;
      // Austrian red-white-red horizontal triband badge with car silhouette
      let color = Math.abs(ny) < 0.17 ? 0xf6f4ef : 0xb91c1c;
      const inCarBody = Math.abs(nx) <= 0.30 && ny >= -0.02 && ny <= 0.14;
      const inCarRoof = Math.abs(nx) <= 0.18 && ny >= -0.14 && ny < -0.02 && (Math.abs(nx) * 0.6 + (ny + 0.14) >= 0.03);
      const inWheelL = Math.hypot(nx + 0.17, ny - 0.15) <= 0.075;
      const inWheelR = Math.hypot(nx - 0.17, ny - 0.15) <= 0.075;
      if (inCarBody || inCarRoof || inWheelL || inWheelR) color = 0x1b2430;
      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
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
