import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import type { Loader, LoaderContext } from "astro/loaders";

export const ZENN_API_URL =
    "https://zenn.dev/api/articles?page=1&username=taisan11&count=96&order=latest&order_by_user_pinned=1";

const CACHE_FILENAME = "zenn-articles.json";
const CACHE_TTL_MS = 60 * 60 * 1000;
const FETCH_TIMEOUT_MS = 10_000;

interface ZennApiArticle {
    id: number;
    slug: string;
    title: string;
    path: string;
    published_at?: string | null;
    body_updated_at?: string | null;
    article_type?: string | null;
    emoji?: string | null;
    liked_count?: number | null;
}

interface ZennApiResponse {
    articles?: unknown;
}

interface ZennCache {
    fetchedAt: number;
    articles: ZennApiArticle[];
}

function isZennArticle(value: unknown): value is ZennApiArticle {
    if (!value || typeof value !== "object") return false;
    const article = value as Record<string, unknown>;
    return (
        typeof article.slug === "string" &&
        article.slug.length > 0 &&
        typeof article.title === "string" &&
        article.title.length > 0 &&
        typeof article.path === "string" &&
        article.path.length > 0
    );
}

function getCachePath(config: LoaderContext["config"]): string {
    return fileURLToPath(new URL(CACHE_FILENAME, config.cacheDir));
}

async function readCache(cachePath: string): Promise<ZennCache | null> {
    try {
        const raw = await readFile(cachePath, "utf8");
        const parsed: unknown = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") return null;

        const cache = parsed as Partial<ZennCache>;
        if (
            typeof cache.fetchedAt !== "number" ||
            !Array.isArray(cache.articles) ||
            !cache.articles.every(isZennArticle)
        ) {
            return null;
        }

        return {
            fetchedAt: cache.fetchedAt,
            articles: cache.articles,
        };
    } catch {
        return null;
    }
}

async function writeCache(
    cachePath: string,
    cache: ZennCache,
    logger: LoaderContext["logger"],
): Promise<void> {
    try {
        await mkdir(dirname(cachePath), { recursive: true });
        await writeFile(cachePath, JSON.stringify(cache), "utf8");
    } catch (error) {
        logger.warn(
            `Failed to write Zenn cache: ${error instanceof Error ? error.message : String(error)}`,
        );
    }
}

async function fetchZennArticles(
    logger: LoaderContext["logger"],
): Promise<ZennApiArticle[] | null> {
    try {
        const response = await fetch(ZENN_API_URL, {
            headers: {
                Accept: "application/json",
                "User-Agent": "taisan11.dev build (+https://taisan11.dev)",
            },
            signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        });

        if (!response.ok) {
            logger.warn(`Zenn API returned ${response.status} ${response.statusText}`);
            return null;
        }

        const payload = (await response.json()) as ZennApiResponse;
        if (!Array.isArray(payload.articles)) {
            logger.warn("Zenn API response did not contain an articles array");
            return null;
        }

        return payload.articles.filter(isZennArticle);
    } catch (error) {
        logger.warn(
            `Failed to fetch Zenn articles: ${error instanceof Error ? error.message : String(error)}`,
        );
        return null;
    }
}

export function zennApiLoader(): Loader {
    return {
        name: "zenn-api-loader",
        load: async ({ store, logger, parseData, config }) => {
            const cachePath = getCachePath(config);
            const cached = await readCache(cachePath);
            const now = Date.now();

            let articles: ZennApiArticle[] | null = null;
            let source: "cache" | "network" | "stale-cache" | "empty" = "empty";

            if (cached && now - cached.fetchedAt < CACHE_TTL_MS) {
                articles = cached.articles;
                source = "cache";
                logger.info(`Using cached Zenn articles (${articles.length})`);
            } else {
                logger.info("Fetching Zenn articles from API");
                const fetched = await fetchZennArticles(logger);

                if (fetched) {
                    articles = fetched;
                    source = "network";
                    await writeCache(
                        cachePath,
                        { fetchedAt: now, articles: fetched },
                        logger,
                    );
                } else if (cached) {
                    articles = cached.articles;
                    source = "stale-cache";
                    logger.warn(
                        `Using stale cached Zenn articles (${articles.length})`,
                    );
                } else {
                    logger.warn(
                        "No cached Zenn articles available; skipping Zenn collection",
                    );
                }
            }

            store.clear();
            if (!articles) return;

            let loaded = 0;
            for (const article of articles) {
                const id = article.slug;
                const link = new URL(article.path, "https://zenn.dev").href;
                const publishedAt = article.published_at
                    ? new Date(article.published_at)
                    : null;
                const updatedAt = article.body_updated_at
                    ? new Date(article.body_updated_at)
                    : null;

                try {
                    const data = await parseData({
                        id,
                        data: {
                            title: article.title,
                            description: null,
                            link,
                            url: link,
                            pubDate: publishedAt,
                            published: publishedAt,
                            updated: updatedAt,
                            emoji: article.emoji ?? undefined,
                            articleType: article.article_type ?? undefined,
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
                        `Failed to parse Zenn article ${id}: ${error instanceof Error ? error.message : String(error)}`,
                    );
                }
            }

            logger.info(`Loaded ${loaded} Zenn articles (${source})`);
        },
    };
}
