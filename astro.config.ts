// Astro
import { defineConfig } from 'astro/config';
import cloudflare from "@astrojs/cloudflare";
import sitemap from '@astrojs/sitemap';
import playformCompress from '@playform/compress';
import aaa from "@taisan11/vite-plugin-budoux-build/astro"
import robotsTxt from "astro-robots-txt";
import mdx from "@astrojs/mdx";
//markdown
import { satteri, satteriHeadingIdsPlugin } from '@astrojs/markdown-satteri';
import { remarkEmbed, youTubeTransformer, googleSlidesTransformer, oEmbedTransformer, type RemarkEmbedOptions } from "./src/lib/satteri-plugins.ts";
import { satteriRemarkBreaks } from "./src/lib/satteri-plugins.ts";
//other
import { getLastCommit } from "git-last-commit";
import type { Commit } from "git-last-commit";
const lastCommit = await new Promise<Commit>((resolve, reject) => {
  getLastCommit((err: Error | undefined, commit: Commit) => {
    if (err) reject(err);
    else resolve(commit);
  });
});

// ブラウザ向けバンドルでNode組み込みモジュールを参照するライブラリ向けの空スタブ
const browserNodeStubs: Record<string, string> = {
  "node:fs": `
    export function existsSync() { return false; }
    export function readFileSync() { throw new Error("node:fs is not available in the browser"); }
  `,
  "node:url": `
    export function fileURLToPath(url) { return typeof url === "string" ? url : url.href; }
  `,
  "node:module": `
    export function createRequire() { throw new Error("node:module is not available in the browser"); }
  `,
};

// https://astro.build/config
export default defineConfig({
  site:"https://taisan11.dev",
  integrations:[sitemap({filter: (page) => !page.includes("/kakusi/") && !page.includes("/cdn-cgi/")}), playformCompress(), aaa(), robotsTxt({policy:[{userAgent:"*",disallow:["/kakusi/*","/cdn-cgi/*"]}],sitemap:"https://taisan11.dev/sitemap-index.xml"}),
  mdx()],

  output:"static",

  // /foo と /foo/ の両方が配信されて重複コンテンツ扱いになるのを防ぐ
  // （静的ホスティングは directory 形式なので always に揃える）
  trailingSlash:"always",
  build:{
    format:"directory"
  },

  markdown: {
    processor: satteri({
      mdastPlugins: [
        satteriRemarkBreaks,
        remarkEmbed({
          transformers: [youTubeTransformer, googleSlidesTransformer, oEmbedTransformer],
        } satisfies RemarkEmbedOptions),
      ],
      hastPlugins: [
        {
          name: "rehype-external-links",
          element: {
            filter: ["a"],
            visit(node, ctx) {
              const href = node.properties.href;
              if (typeof href === "string" && href.startsWith("http")) {
                ctx.setProperty(node, "target", "_blank");
                ctx.setProperty(node, "rel", "noopener noreferrer");
              }
            },
          },
        },
        satteriHeadingIdsPlugin()
      ],
    }),
  },

  vite:{
      define: {
          __LAST_COMMIT_HASH__: JSON.stringify(lastCommit.hash.substring(0, 6)),
          __LAST_COMMIT_AUTHOR__: JSON.stringify(lastCommit.author.name),
      },
      css:{
          transformer:"lightningcss",
      },
      plugins: [
          {
            name: "browser-node-builtin-stubs",
            enforce: "pre",
            resolveId(source, importer) {
                if (!importer || !(source in browserNodeStubs)) return null;
                if (this.environment.name !== "client") return null;
                if (
                    !importer.includes("@taisan11/lzma2") &&
                    !importer.includes("@taisan11+lzma2") &&
                    !importer.includes("wasm-image-optimization")
                ) {
                    return null;
                }
                return `\0browser-node-stub:${source}`;
            },
            load(id) {
                if (!id.startsWith("\0browser-node-stub:")) return null;
                const source = id.slice("\0browser-node-stub:".length);
                return browserNodeStubs[source] ?? null;
            },
          },
      ],
      build: {
          // wasm-image-optimization はWASMを同梱しているため大きい（遅延読み込みしている）
          chunkSizeWarningLimit: 10000,
      },
  },

  prefetch:true,
  adapter: cloudflare({
    imageService:"compile"
  }),
});
