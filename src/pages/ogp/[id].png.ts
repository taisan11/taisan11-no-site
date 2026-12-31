import type { APIRoute, GetStaticPaths } from "astro";
import { getCollection } from "astro:content";
import { renderBlogOgp } from "../../lib/ogp";

interface OgpProps {
    title: string;
    description?: string;
    publishedAt?: string | null;
}

function stripMarkdown(markdown: string): string {
    return markdown
        .replace(/```[\s\S]*?```/g, " ")
        .replace(/`[^`]*`/g, " ")
        .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
        .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
        .replace(/^#{1,6}\s+/gm, "")
        .replace(/^>\s?/gm, "")
        .replace(/^[-*+]\s+/gm, "")
        .replace(/^\d+\.\s+/gm, "")
        .replace(/[*_~]/g, "")
        .replace(/\s+/g, " ")
        .trim();
}

export const getStaticPaths = (async () => {
    const posts = (await getCollection("blog")).filter(
        (post) => post.data.isListed,
    );

    return posts.map((post) => ({
        params: { id: post.id },
        props: {
            title: post.data.title ?? post.id,
            description:
                post.data.description ??
                (post.body ? stripMarkdown(post.body).slice(0, 120) : undefined),
            publishedAt: post.data.date ? post.data.date.toISOString() : null,
        } satisfies OgpProps,
    }));
}) satisfies GetStaticPaths;

export const GET: APIRoute<OgpProps> = async ({ props }) => {
    const png = await renderBlogOgp({
        title: props.title,
        description: props.description,
        publishedAt: props.publishedAt,
    });

    return new Response(png, {
        headers: {
            "Content-Type": "image/png",
            "Cache-Control": "public, max-age=31536000, immutable",
        },
    });
};
