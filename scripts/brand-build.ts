// Genera iconos a partir de brand/logo-source.svg (npm run brand:build).
import sharp from 'sharp';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';

const svg = readFileSync('brand/logo-source.svg');
mkdirSync('public/icons', { recursive: true });

async function png(size: number, file: string, padPct = 0) {
  const inner = Math.round(size * (1 - padPct * 2));
  const logo = await sharp(svg, { density: 384 }).resize(inner, inner).png().toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: '#060D26' } })
    .composite([{ input: logo, gravity: 'center' }])
    .png()
    .toFile(file);
}

await png(192, 'public/icons/icon-192.png');
await png(512, 'public/icons/icon-512.png');
await png(180, 'public/icons/apple-touch-icon.png');
await png(512, 'public/icons/maskable-512.png', 0.12); // zona segura del 12 % por lado
await png(32, 'public/icons/favicon-32.png');
writeFileSync('public/icons/.generated', new Date().toISOString().slice(0, 10) + '\n');
console.log('brand:build OK -> public/icons');
