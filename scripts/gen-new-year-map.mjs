// public/new-year-map/world.svg を生成する
// 地図データ: Natural Earth 1:50m land (パブリックドメイン) https://www.naturalearthdata.com/
// 使い方: node scripts/gen-new-year-map.mjs
import { mkdir, writeFile } from "node:fs/promises";

const SOURCE =
    "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_land.geojson";

// src/lib/new-year-map.ts の投影設定と揃える
const WIDTH = 1800;
const LAT_MIN = -58;
const LAT_MAX = 84;
const TAU = Math.PI * 2;

const mercatorY = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const yMax = mercatorY(LAT_MAX);
const yMin = mercatorY(LAT_MIN);
const height = (WIDTH * (yMax - yMin)) / TAU;

function project(lon, lat) {
    const clampedLat = Math.min(LAT_MAX, Math.max(LAT_MIN, lat));
    const x = ((lon + 180) / 360) * WIDTH;
    const y = ((yMax - mercatorY(clampedLat)) / (yMax - yMin)) * height;
    return [x, y];
}

function ringBounds(ring) {
    let minLon = Infinity;
    let maxLon = -Infinity;
    let minLat = Infinity;
    let maxLat = -Infinity;
    for (const [lon, lat] of ring) {
        if (lon < minLon) minLon = lon;
        if (lon > maxLon) maxLon = lon;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
    }
    return { minLon, maxLon, minLat, maxLat };
}

function round(value) {
    return Math.round(value * 100) / 100;
}

function ringToPath(ring) {
    const points = [];
    for (const [lon, lat] of ring) {
        const [x, y] = project(lon, lat);
        const px = round(x);
        const py = round(y);
        const previous = points[points.length - 1];
        if (!previous || previous[0] !== px || previous[1] !== py) {
            points.push([px, py]);
        }
    }
    if (points.length < 3) return "";
    return `M${points.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" ")}Z`;
}

const response = await fetch(SOURCE);
if (!response.ok) {
    throw new Error(`Failed to fetch Natural Earth data: ${response.status} ${response.statusText}`);
}
const geojson = await response.json();

const parts = [];
for (const feature of geojson.features) {
    const geometry = feature.geometry;
    if (!geometry) continue;
    const polygons =
        geometry.type === "Polygon"
            ? [geometry.coordinates]
            : geometry.type === "MultiPolygon"
              ? geometry.coordinates
              : [];

    for (const polygon of polygons) {
        const rings = [];
        for (const ring of polygon) {
            const bounds = ringBounds(ring);
            if (bounds.maxLat <= LAT_MIN || bounds.minLat >= LAT_MAX) continue;
            const path = ringToPath(ring);
            if (path) rings.push(path);
        }
        if (rings.length > 0) parts.push(rings.join(""));
    }
}

const landPath = parts.join("");

const graticule = [];
for (let lon = -180; lon <= 180; lon += 30) {
    const x = ((lon + 180) / 360) * WIDTH;
    graticule.push(`<path d="M${x.toFixed(2)},0V${height.toFixed(3)}"/>`);
}
for (let lat = -45; lat <= 75; lat += 15) {
    const [, y] = project(0, lat);
    graticule.push(`<path d="M0,${y.toFixed(3)}H${WIDTH.toFixed(2)}"/>`);
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${height.toFixed(4)}" width="${WIDTH}" height="${height.toFixed(4)}" role="img" aria-label="World map">
  <metadata>Natural Earth 1:50m land (public domain, naturalearthdata.com), Mercator projection, longitude -180 to 180, latitude ${LAT_MIN} to ${LAT_MAX}.</metadata>
  <style>
    .graticule{fill:none;stroke:#8db8ff;stroke-opacity:.075;stroke-width:1}
    .land{fill:#29416c;stroke:#89c4f4;stroke-opacity:.38;stroke-width:1.05;stroke-linejoin:round}
  </style>
  <g class="graticule">${graticule.join("")}</g>
  <path class="land" fill-rule="evenodd" d="${landPath}"/>
</svg>
`;

await mkdir("public/new-year-map", { recursive: true });
await writeFile("public/new-year-map/world.svg", svg);
console.log(
    `wrote public/new-year-map/world.svg (${WIDTH}x${height.toFixed(2)}, ${(svg.length / 1024).toFixed(0)} KiB)`,
);
