import fs from 'node:fs';
import sharp from 'sharp';

const buf = fs.readFileSync('public/models/Fox.glb');
const jsonLen = buf.readUInt32LE(12);
const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
console.log(
  'Fox materials:',
  (json.materials || []).map((m) => ({
    name: m.name,
    color: m.pbrMetallicRoughness?.baseColorFactor
  }))
);

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fef3c7"/>
      <stop offset="100%" stop-color="#fda4af"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="112" fill="url(#bg)"/>
  <circle cx="256" cy="276" r="132" fill="#f6b94c" stroke="#3b2314" stroke-width="16"/>
  <ellipse cx="146" cy="240" rx="46" ry="82" transform="rotate(16 146 240)" fill="#cf7528" stroke="#3b2314" stroke-width="14"/>
  <ellipse cx="366" cy="240" rx="46" ry="82" transform="rotate(-16 366 240)" fill="#cf7528" stroke="#3b2314" stroke-width="14"/>
  <ellipse cx="256" cy="318" rx="76" ry="54" fill="#fff8e1" stroke="#3b2314" stroke-width="12"/>
  <ellipse cx="256" cy="292" rx="26" ry="18" fill="#3b2314"/>
  <circle cx="206" cy="252" r="18" fill="#3b2314"/>
  <circle cx="306" cy="252" r="18" fill="#3b2314"/>
  <circle cx="200" cy="246" r="6" fill="#ffffff"/>
  <circle cx="300" cy="246" r="6" fill="#ffffff"/>
  <ellipse cx="178" cy="292" rx="20" ry="11" fill="#fb7185" opacity="0.65"/>
  <ellipse cx="334" cy="292" rx="20" ry="11" fill="#fb7185" opacity="0.65"/>
  <path d="M256 146c-12-22-42-22-52-2-10 20 12 44 52 72 40-28 62-52 52-72-10-20-40-20-52 2z" fill="#fb7185" stroke="#3b2314" stroke-width="10"/>
</svg>`;

await Promise.all([
  sharp(Buffer.from(svg)).resize(512, 512).png().toFile('public/assets/icon-512.png'),
  sharp(Buffer.from(svg)).resize(192, 192).png().toFile('public/assets/icon-192.png'),
  sharp(Buffer.from(svg)).resize(180, 180).png().toFile('public/assets/apple-touch-icon.png')
]);
console.log('Icons generated cleanly.');
