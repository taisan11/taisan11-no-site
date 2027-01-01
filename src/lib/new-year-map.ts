export const MAP_WIDTH = 1800;
export const MAP_LAT_MIN = -58;
export const MAP_LAT_MAX = 84;

export type CityLabelPosition = "left" | "right" | "top" | "bottom" | "bottom-left";

export interface MapCity {
    name: string;
    lat: number;
    lon: number;
    /** Where the place name sits relative to its dot. */
    pos: CityLabelPosition;
    /** 1 = always shown, 2 = hidden on narrow maps, 3 = hidden a little earlier. */
    tier: 1 | 2 | 3;
}

function mercatorY(lat: number): number {
    const phi = (lat * Math.PI) / 180;
    return Math.log(Math.tan(Math.PI / 4 + phi / 2));
}

const Y_MAX = mercatorY(MAP_LAT_MAX);
const Y_MIN = mercatorY(MAP_LAT_MIN);

/** SVG viewBox height for the Mercator map (keeps the map's aspect ratio). */
export const MAP_HEIGHT = (MAP_WIDTH * (Y_MAX - Y_MIN)) / (2 * Math.PI);

/** Project a coordinate onto the SVG viewBox. */
export function project(lat: number, lon: number): { x: number; y: number } {
    const x = ((lon + 180) / 360) * MAP_WIDTH;
    const y = ((Y_MAX - mercatorY(lat)) / (Y_MAX - Y_MIN)) * MAP_HEIGHT;
    return { x, y };
}

/**
 * New Year wave route: east (right) to west (left).
 * Ordered roughly west-to-east for a tidy DOM; the animation sorts by longitude.
 */
export const MAP_CITIES: MapCity[] = [
    { name: "Auckland", lat: -36.8485, lon: 174.7633, pos: "bottom-left", tier: 2 },
    { name: "Sydney", lat: -33.8688, lon: 151.2093, pos: "left", tier: 1 },
    { name: "Tokyo", lat: 35.6762, lon: 139.6503, pos: "right", tier: 1 },
    { name: "Seoul", lat: 37.5665, lon: 126.978, pos: "top", tier: 1 },
    { name: "Beijing", lat: 39.9042, lon: 116.4074, pos: "left", tier: 3 },
    { name: "Shanghai", lat: 31.2304, lon: 121.4737, pos: "right", tier: 2 },
    { name: "Hong Kong", lat: 22.3193, lon: 114.1694, pos: "left", tier: 3 },
    { name: "Taipei", lat: 25.033, lon: 121.5654, pos: "right", tier: 3 },
    { name: "Manila", lat: 14.5995, lon: 120.9842, pos: "right", tier: 3 },
    { name: "Bangkok", lat: 13.7563, lon: 100.5018, pos: "left", tier: 2 },
    { name: "Singapore", lat: 1.3521, lon: 103.8198, pos: "right", tier: 1 },
    { name: "Jakarta", lat: -6.2088, lon: 106.8456, pos: "left", tier: 3 },
    { name: "Honolulu", lat: 21.3069, lon: -157.8583, pos: "right", tier: 1 },
    { name: "Los Angeles", lat: 34.0522, lon: -118.2437, pos: "right", tier: 1 },
    { name: "Mexico City", lat: 19.4326, lon: -99.1332, pos: "right", tier: 2 },
    { name: "New York", lat: 40.7128, lon: -74.006, pos: "right", tier: 1 },
    { name: "São Paulo", lat: -23.5505, lon: -46.6333, pos: "right", tier: 1 },
    { name: "Buenos Aires", lat: -34.6037, lon: -58.3816, pos: "right", tier: 3 },
    { name: "London", lat: 51.5074, lon: -0.1278, pos: "left", tier: 1 },
    { name: "Paris", lat: 48.8566, lon: 2.3522, pos: "bottom", tier: 1 },
    { name: "Berlin", lat: 52.52, lon: 13.405, pos: "right", tier: 3 },
    { name: "Moscow", lat: 55.7558, lon: 37.6173, pos: "right", tier: 1 },
    { name: "Istanbul", lat: 41.0082, lon: 28.9784, pos: "right", tier: 2 },
    { name: "Cairo", lat: 30.0444, lon: 31.2357, pos: "right", tier: 1 },
    { name: "Dubai", lat: 25.2048, lon: 55.2708, pos: "right", tier: 3 },
    { name: "Delhi", lat: 28.6139, lon: 77.209, pos: "top", tier: 1 },
    { name: "Mumbai", lat: 19.076, lon: 72.8777, pos: "left", tier: 2 },
    { name: "Lagos", lat: 6.5244, lon: 3.3792, pos: "left", tier: 3 },
    { name: "Nairobi", lat: -1.2921, lon: 36.8219, pos: "right", tier: 3 },
    { name: "Cape Town", lat: -33.9249, lon: 18.4241, pos: "right", tier: 3 },
];
