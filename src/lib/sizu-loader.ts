import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import type { Loader, LoaderContext } from "astro/loaders";

export const SIZU_API_URL =
    "https://sizu.me/api/trpc/postList.index?batch=1&input=%7B%220%22%3A%7B%22userId%22%3A16478%2C%22pageNumber%22%3A1%7D%7D";

const CACHE_FILENAME = "sizu-posts.json";
const CACHE_TTL_MS = 60 * 60 * 1000;
const FETCH_TIMEOUT_MS = 10_000;

interface SizuDate {
    iso?: string | null;
    time?: number | null;
}

interface SizuPost {
    id: number;
    slug: string;
    title: string;
    visibility?: string | null;
    excerptHtml?: string | null;
    bodyCharacterCount?: number | null;
    createdAt?: SizuDate | null;
    bodyUpdatedAt?: SizuDate | null;
    firstPublishedAt?: SizuDate | null;
}

interface SizuCache {
    fetchedAt: number;
    posts: SizuPost[];
}

function isSizuPost(value: unknown): value is SizuPost {
    if (!value || typeof value !== "object") return false;
    const post = value as Record<string, unknown>;
    return (
        typeof post.slug === "string" &&
        post.slug.length > 0 &&
        typeof post.title === "string" &&
        post.title.length > 0 &&
        (post.visibility === undefined ||
            post.visibility === null ||
            post.visibility === "ANYONE")
    );
}

function getCachePath(config: LoaderContext["config"]): string {
    return fileURLToPath(new URL(CACHE_FILENAME, config.cacheDir));
}

async function readCache(cachePath: string): Promise<SizuCache | null> {
    try {
        const raw = await readFile(cachePath, "utf8");
        const parsed: unknown = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") return null;

        const cache = parsed as Partial<SizuCache>;
        if (
            typeof cache.fetchedAt !== "number" ||
            !Array.isArray(cache.posts) ||
            !cache.posts.every(isSizuPost)
        ) {
            return null;
        }

        return {
            fetchedAt: cache.fetchedAt,
            posts: cache.posts,
        };
    } catch {
        return null;
    }
}

async function writeCache(
    cachePath: string,
    cache: SizuCache,
    logger: LoaderContext["logger"],
): Promise<void> {
    try {
        await mkdir(dirname(cachePath), { recursive: true });
        await writeFile(cachePath, JSON.stringify(cache), "utf8");
    } catch (error) {
        logger.warn(
            `Failed to write sizu cache: ${error instanceof Error ? error.message : String(error)}`,
        );
    }
}

async function fetchSizuPosts(
    logger: LoaderContext["logger"],
): Promise<SizuPost[] | null> {
    try {
        const response = await fetch(SIZU_API_URL, {
            headers: {
                Accept: "application/json",
                "User-Agent": "taisan11.dev build (+https://taisan11.dev)",
            },
            signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        });

        if (!response.ok) {
            logger.warn(
                `sizu.me API returned ${response.status} ${response.statusText}`,
            );
            return null;
        }

        const payload: unknown = await response.json();
        if (!Array.isArray(payload)) {
            logger.warn("sizu.me API response was not an array");
            return null;
        }

        const first = payload[0] as
            | { result?: { data?: { posts?: unknown } } }
            | undefined;
        const posts = first?.result?.data?.posts;
        if (!Array.isArray(posts)) {
            logger.warn("sizu.me API response did not contain a posts array");
            return null;
        }

        return posts.filter(isSizuPost);
    } catch (error) {
        logger.warn(
            `Failed to fetch sizu.me posts: ${error instanceof Error ? error.message : String(error)}`,
        );
        return null;
    }
}

function stripHtml(html: string): string {
    return html
        .replace(/<br\s*\/?>/gi, " ")
        .replace(/<\/(?:p|h[1-6]|li)>/gi, " ")
        .replace(/<[^>]*>/g, "")
        .replace(/&nbsp;/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#(?:39|x27);/g, "'")
        .replace(/\s+/g, " ")
        .trim();
}

function toDate(value: SizuDate | null | undefined): Date | null {
    if (!value) return null;
    const raw = value.iso ?? value.time;
    if (raw === undefined || raw === null) return null;
    const date = new Date(raw);
    return Number.isNaN(date.getTime()) ? null : date;
}

export function sizuApiLoader(): Loader {
    return {
        name: "sizu-api-loader",
        load: async ({ store, logger, parseData, config }) => {
            const cachePath = getCachePath(config);
            const cached = await readCache(cachePath);
            const now = Date.now();

            let posts: SizuPost[] | null = null;
            let source: "cache" | "network" | "stale-cache" | "empty" = "empty";

            if (cached && now - cached.fetchedAt < CACHE_TTL_MS) {
                posts = cached.posts;
                source = "cache";
                logger.info(`Using cached sizu.me posts (${posts.length})`);
            } else {
                logger.info("Fetching sizu.me posts from API");
                const fetched = await fetchSizuPosts(logger);

                if (fetched) {
                    posts = fetched;
                    source = "network";
                    await writeCache(
                        cachePath,
                        { fetchedAt: now, posts: fetched },
                        logger,
                    );
                } else if (cached) {
                    posts = cached.posts;
                    source = "stale-cache";
                    logger.warn(
                        `Using stale cached sizu.me posts (${posts.length})`,
                    );
                } else {
                    logger.warn(
                        "No cached sizu.me posts available; skipping sizu collection",
                    );
                }
            }

            store.clear();
            if (!posts) return;

            let loaded = 0;
            for (const post of posts) {
                const id = post.slug;
                const link = `https://sizu.me/taisan11/posts/${post.slug}`;
                const publishedAt =
                    toDate(post.firstPublishedAt) ?? toDate(post.createdAt);
                const updatedAt = toDate(post.bodyUpdatedAt);
                const description = post.excerptHtml
                    ? stripHtml(post.excerptHtml).slice(0, 160)
                    : null;

                try {
                    const data = await parseData({
                        id,
                        data: {
                            title: post.title,
                            description: description || null,
                            link,
                            url: link,
                            pubDate: publishedAt,
                            published: publishedAt,
                            updated: updatedAt,
                            bodyCharacterCount:
                                post.bodyCharacterCount ?? undefined,
                        },
                    });
                    store.set({
                        id,
                        data,
                        body: "",
                        rendered: { html: "" },
                    });
                    loaded++;
                } catch (error) {
                    logger.warn(
                        `Failed to parse sizu.me post ${id}: ${error instanceof Error ? error.message : String(error)}`,
                    );
                }
            }

            logger.info(`Loaded ${loaded} sizu.me posts (${source})`);
        },
    };
}
