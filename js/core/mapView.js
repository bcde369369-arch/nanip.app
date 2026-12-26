// Map View: where things are on the world map, and which part of it is in the window. Rules only, nothing is drawn here.

/** The whole map in its own units: longitude as it is, latitude stretched so that Korea has its true shape. */
export const MAP = { w: 360, h: 202.5, top: 84 };
export const project = ({ lon, lat }) => ({ x: lon + 180, y: (MAP.top - lat) * 1.265625 });
export const CLOSEST = 14; // Units across the window when nearest

const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
/** A view is { x, y, w }: its middle and how many units it is wide. `tall` is the height of the window as a part of its width. */
export function fitView({ x, y, w }, tall) {
  const wide = clamp(w, CLOSEST, Math.min(MAP.w, MAP.h / tall));
  const high = wide * tall;
  return { x: clamp(x, wide / 2, MAP.w - wide / 2), y: clamp(y, high / 2, MAP.h - high / 2), w: wide };
}
/** Nearer or farther, with the point under the finger staying where it is. */
export function zoomAt(view, at, by, tall) {
  const next = fitView({ ...view, w: view.w / by }, tall);
  const left = next.w / view.w;
  return fitView({ x: at.x + (view.x - at.x) * left, y: at.y + (view.y - at.y) * left, w: next.w }, tall);
}
/** From the map to the window, `width` pixels wide, and back. */
export const toScreen = (view, tall, width, p) => ({ x: (p.x - view.x) / view.w * width + width / 2, y: (p.y - view.y) / view.w * width + width * tall / 2 });
export const toMap = (view, tall, width, p) => ({ x: (p.x - width / 2) / width * view.w + view.x, y: (p.y - width * tall / 2) / width * view.w + view.y });

/** What is nearest to a point in the window, no farther than `reach` pixels. `items` have { x, y } in the window. */
export function nearestTo(items, at, reach = Infinity) {
  const far = i => (i.x - at.x) ** 2 + (i.y - at.y) ** 2;
  const best = items.reduce((a, b) => (!a || far(b) < far(a) ? b : a), null);
  return best && far(best) <= reach ** 2 ? best : null;
}

/** The names that fit without covering each other. `items`: { x, y, text, rank }, the lowest rank first; `size` is the height of the letters. */
export function placeLabels(items, size) {
  const taken = [];
  const kept = [];
  for (const item of [...items].sort((a, b) => a.rank - b.rank)) {
    const half = item.text.length * size / 2 + 3;
    const box = [item.x - half, item.y - size * 1.9, item.x + half, item.y - size * 0.4];
    if (taken.some(t => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1])) continue;
    taken.push(box);
    kept.push(item);
  }
  return kept;
}
