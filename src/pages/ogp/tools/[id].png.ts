import type { APIRoute, GetStaticPaths } from "astro";
import { renderToolOgp } from "../../../lib/ogp";
import { toolOgpEntries } from "../../../lib/tool-ogp";

interface OgpProps {
    title: string;
    description: string;
}

export const getStaticPaths = (async () =>
    toolOgpEntries.map((tool) => ({
        params: { id: tool.id },
        props: {
            title: tool.title,
            description: tool.description,
        } satisfies OgpProps,
    }))) satisfies GetStaticPaths;

export const GET: APIRoute<OgpProps> = async ({ props }) => {
    const png = await renderToolOgp({
        title: props.title,
        description: props.description,
    });

    return new Response(png, {
        headers: {
            "Content-Type": "image/png",
            "Cache-Control": "public, max-age=31536000, immutable",
        },
    });
};
