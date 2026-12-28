// Renders the PWA icons from one SVG. Run: node scripts/generate-icons.mjs
// Uses `sharp`, which Next.js installs as its own optional dependency.
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const out = new URL('../public/icons/', import.meta.url);

/** The four-stat radar: a diamond grid with a filled "current form" shape. */
const svg = ({ radius, scale }) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#22D3EE"/><stop offset="1" stop-color="#A78BFA"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="${radius}" fill="#0B0D12"/>
  <g transform="translate(256 256) scale(${scale})" stroke-linejoin="round">
    <path d="M0-176 176 0 0 176-176 0Z" fill="#131722" stroke="#39425A" stroke-width="12"/>
    <path d="M0-140 96 0 0 112-128 0Z" fill="url(#g)"/>
    <circle cy="-140" r="22" fill="#22D3EE"/><circle cx="96" r="22" fill="#FB7185"/>
    <circle cy="112" r="22" fill="#34D399"/><circle cx="-128" r="22" fill="#A78BFA"/>
  </g>
</svg>
`;

const rounded = svg({ radius: 112, scale: 1 });
const square = svg({ radius: 0, scale: 1 });
const maskable = svg({ radius: 0, scale: 0.88 }); // stays inside the central 80% safe zone

await mkdir(out, { recursive: true });
await writeFile(new URL('icon.svg', out), rounded);
for (const [name, source, size] of [
  ['icon-192.png', rounded, 192],
  ['icon-512.png', rounded, 512],
  ['icon-maskable-512.png', maskable, 512],
  ['apple-touch-icon.png', square, 180],
]) {
  await sharp(Buffer.from(source), { density: 300 }).resize(size, size).png().toFile(fileURLToPath(new URL(name, out)));
  console.log(`${name} ${size}x${size}`);
}
