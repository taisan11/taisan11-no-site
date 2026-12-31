// public/ogp.png を生成する（OGP/Twitterカード用の1200x630画像）
// 使い方: node scripts/gen-ogp.mjs
import { mkdir, writeFile } from "node:fs/promises";
import { renderSiteOgp } from "../src/lib/ogp.ts";

await mkdir("public", { recursive: true });
const png = await renderSiteOgp();
await writeFile("public/ogp.png", png);
console.log("wrote public/ogp.png (1200x630)");
