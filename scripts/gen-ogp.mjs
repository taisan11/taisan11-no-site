// public/ogp.png を生成する（OGP/Twitterカード用の1200x630画像）
// 使い方: node scripts/gen-ogp.mjs
import sharp from "sharp";
import { mkdir } from "node:fs/promises";

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#323d4a"/>
      <stop offset="1" stop-color="#1d252e"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect x="80" y="150" width="120" height="8" rx="4" fill="#4eb8ff"/>
  <text x="80" y="300" font-family="Yu Gothic UI, Yu Gothic, Meiryo, Noto Sans JP, sans-serif" font-size="96" font-weight="700" fill="#4eb8ff">taisan11.dev</text>
  <text x="80" y="400" font-family="Yu Gothic UI, Yu Gothic, Meiryo, Noto Sans JP, sans-serif" font-size="44" fill="#ffffff">taisan11のサイト</text>
  <text x="80" y="480" font-family="Yu Gothic UI, Yu Gothic, Meiryo, Noto Sans JP, sans-serif" font-size="28" fill="#a8b3bf">Blog / Tools / Works</text>
  <circle cx="1050" cy="480" r="90" fill="none" stroke="#4eb8ff" stroke-width="2" opacity="0.5"/>
  <circle cx="1050" cy="480" r="55" fill="none" stroke="#4eb8ff" stroke-width="2" opacity="0.35"/>
</svg>`;

await mkdir("public", { recursive: true });
const info = await sharp(Buffer.from(svg)).png().toFile("public/ogp.png");
console.log(`wrote public/ogp.png (${info.width}x${info.height})`);
