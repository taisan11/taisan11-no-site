import { render } from "wasm-html-to-image";

export interface BlogOgpOptions {
    title: string;
    description?: string;
    publishedAt?: Date | string | null;
}

function escapeHtml(text: string): string {
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function truncate(text: string, maxLength: number): string {
    const normalized = text.replace(/\s+/g, " ").trim();
    return normalized.length > maxLength
        ? `${normalized.slice(0, maxLength - 1)}…`
        : normalized;
}

function formatDate(value: Date | string | null | undefined): string {
    if (!value) return "";
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat("ja-JP", {
        year: "numeric",
        month: "long",
        day: "numeric",
        timeZone: "Asia/Tokyo",
    }).format(date);
}

function getTitleFontSize(title: string): number {
    if (title.length <= 20) return 72;
    if (title.length <= 32) return 62;
    if (title.length <= 46) return 54;
    return 46;
}

interface OgpCardOptions {
    title: string;
    description?: string;
    footerLeft: string;
    footerRight: string;
}

async function renderOgpCard(options: OgpCardOptions): Promise<Uint8Array> {
    const title = truncate(options.title, 76);
    const description = options.description
        ? truncate(options.description, 110)
        : "";
    const titleFontSize = getTitleFontSize(title);

    const html = `
<div style="width:1200px;height:630px;position:relative;overflow:hidden;background:#141a21;color:#ffffff;font-family:sans-serif;box-sizing:border-box;">
  <div style="position:absolute;left:0;top:0;width:16px;height:630px;background:#71c479;"></div>
  <div style="position:absolute;left:16px;right:0;top:0;height:12px;background:#d8dde2;"></div>
  <div style="position:absolute;right:0;top:0;bottom:0;width:12px;background:#d8dde2;"></div>
  <div style="position:absolute;left:16px;right:0;bottom:0;height:12px;background:#d8dde2;"></div>

  <div style="position:relative;display:flex;flex-direction:column;justify-content:space-between;width:1200px;height:630px;padding:84px 84px 50px 88px;box-sizing:border-box;">
    <div style="flex:1;display:flex;flex-direction:column;justify-content:flex-start;padding:44px 0 24px;">
      <div style="font-size:${titleFontSize}px;line-height:1.32;font-weight:700;color:#ffffff;overflow:hidden;max-height:290px;">
        ${escapeHtml(title)}
      </div>
      ${
          description
              ? `<div style="margin-top:22px;font-size:28px;line-height:1.55;color:#c7d3df;overflow:hidden;max-height:88px;">${escapeHtml(description)}</div>`
              : ""
      }
    </div>

    <div style="display:flex;justify-content:space-between;align-items:center;width:100%;font-size:34px;line-height:1.2;font-weight:700;">
      <span style="color:#d6e1ec;">${escapeHtml(options.footerLeft)}</span>
      <span style="color:#a8f5b4;letter-spacing:0.02em;">${escapeHtml(options.footerRight)}</span>
    </div>
  </div>
</div>`;

    const result = await render({
        value: html,
        width: 1200,
        height: 630,
        format: "png",
    });

    if (!(result.data instanceof Uint8Array)) {
        throw new Error("Failed to render OGP image as PNG");
    }

    return result.data;
}

export async function renderBlogOgp(options: BlogOgpOptions): Promise<Uint8Array> {
    return renderOgpCard({
        title: options.title,
        description: options.description,
        footerLeft: formatDate(options.publishedAt),
        footerRight: "taisan11.dev/blog",
    });
}

export async function renderSiteOgp(): Promise<Uint8Array> {
    return renderOgpCard({
        title: "taisan11のサイト",
        description: "プロフィールとブログ・多彩な便利ツールがある個人サイトです!!",
        footerLeft: "",
        footerRight: "taisan11.dev",
    });
}

export async function renderToolOgp(options: {
    title: string;
    description?: string;
}): Promise<Uint8Array> {
    return renderOgpCard({
        title: options.title,
        description: options.description,
        footerLeft: "Tools",
        footerRight: "taisan11.dev/tools",
    });
}
