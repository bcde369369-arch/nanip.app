// A real twenty-sided die, as pure geometry: which way it must be turned so that a number faces the viewer.
// x to the right, y up, z towards the viewer. The corners lie on a ball of radius 1.

const PHI = (1 + Math.sqrt(5)) / 2;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = Math.hypot(...a); return a.map(n => n / l); };
const sum = (...all) => all.reduce((a, b) => a.map((n, i) => n + b[i]));

export const CORNERS = [
  [0, 1, PHI], [0, -1, PHI], [0, 1, -PHI], [0, -1, -PHI],
  [1, PHI, 0], [-1, PHI, 0], [1, -PHI, 0], [-1, -PHI, 0],
  [PHI, 0, 1], [-PHI, 0, 1], [PHI, 0, -1], [-PHI, 0, -1]
].map(unit);

function build() {
  const near = (a, b) => dot(CORNERS[a], CORNERS[b]) > 0.4; // neighbours on the ball
  const sides = [];
  for (let a = 0; a < 12; a++) for (let b = a + 1; b < 12; b++) for (let c = b + 1; c < 12; c++) {
    if (!near(a, b) || !near(b, c) || !near(a, c)) continue;
    const normal = unit(sum(CORNERS[a], CORNERS[b], CORNERS[c]));
    const turned = dot(cross(sum(CORNERS[b], CORNERS[a].map(n => -n)), sum(CORNERS[c], CORNERS[a].map(n => -n))), normal) < 0;
    sides.push({ corners: turned ? [a, c, b] : [a, b, c], normal, number: 0 });
  }
  // As on a real die, two opposite sides make 21 together, and big and small numbers take turns
  let small = 0;
  for (const side of sides) {
    if (side.number) continue;
    small += 1;
    side.number = small % 2 ? small : 21 - small;
    sides.find(o => dot(o.normal, side.normal) < -0.999).number = 21 - side.number;
  }
  return sides;
}

/** The twenty sides: { corners, normal, number }. */
export const SIDES = build();

/** Two directions that lie in a side: up to its first corner, and right of that. */
export function axesOf(side) {
  const middle = side.normal.map(n => n * dot(side.normal, CORNERS[side.corners[0]]));
  const up = unit(CORNERS[side.corners[0]].map((n, i) => n - middle[i]));
  return { up, right: cross(up, side.normal), middle };
}

export const turn = (m, v) => [dot(m[0], v), dot(m[1], v), dot(m[2], v)];
export const times = (a, b) => a.map(row => [0, 1, 2].map(i => row[0] * b[0][i] + row[1] * b[1][i] + row[2] * b[2][i]));

/** Turning by an angle round an axis. */
export function about(axis, angle) {
  const [x, y, z] = unit(axis), c = Math.cos(angle), s = Math.sin(angle), k = 1 - c;
  return [[c + x * x * k, x * y * k - z * s, x * z * k + y * s], [y * x * k + z * s, c + y * y * k, y * z * k - x * s], [z * x * k - y * s, z * y * k + x * s, c + z * z * k]];
}

/** How the die lies when this number looks straight at the viewer, upright. */
export function restOf(number) {
  const side = SIDES.find(s => s.number === number) || SIDES[0];
  const { up, right } = axesOf(side);
  return [right, up, side.normal];
}
