// Keeps the money the AI may take in a day. Counts are kept in the D1 database bound as USAGE_DB. Without one they are
// kept in the cache of the data centre that answers, which is less exact: each data centre counts for itself.
import { maskedName } from './adminToken.mjs';

const DOLLAR = 1450;
export const LIMITS = { turns: 100, won: 3000 }; // of one person, and of everybody together (the owner is not counted in)
const GUESS = 6; // won, set aside until the answer is there
// Dollars for a million tokens, in and out. What is not known is taken as dear
const PRICES = [[/3\.1-flash-lite/, 0.25, 1.5], [/2\.5-flash/, 0.3, 2.5], [/3\.5-flash/, 1.5, 9], [/./, 3, 15]];
const PICTURES = [[/2\.5-flash-image/, 57], [/./, 195]];

export const wonOf = (model, usage, letters = 0) => {
  const [, into, out] = PRICES.find(([name]) => name.test(model));
  const count = usage?.in || usage?.out ? [usage.in, usage.out] : [letters * 0.61, 1500];
  return ((count[0] * into + count[1] * out) / 1e6) * DOLLAR;
};
export const wonOfPicture = model => PICTURES.find(([name]) => name.test(model))[1];
export const limitsOf = env => ({ turns: Number(env.DAILY_TURNS) || LIMITS.turns, won: Number(env.DAILY_WON) || LIMITS.won });

/** The day in Korea. */
export const dayOf = (now = Date.now(), back = 0) => new Date(now + 9 * 3600e3 - back * 864e5).toISOString().slice(0, 10);

const here = new Map(); // when there is neither a database nor a cache
const address = (day, who) => `https://nanip.app/__spending/${day}/${who}`;

async function readCache(day, who) {
  const kept = here.get(`${day} ${who}`) || { n: 0, won: 0 };
  const found = await globalThis.caches?.default?.match(address(day, who)).then(r => r?.json()).catch(() => null);
  return found && found.n >= kept.n && found.won >= kept.won ? found : kept;
}

/** Adds to a count and tells what it is now. */
export async function add(env, day, who, n, won) {
  if (env.USAGE_DB) {
    const put = () => env.USAGE_DB.prepare('INSERT INTO spending (day, who, n, won) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (day, who) DO UPDATE SET n = n + ?3, won = won + ?4 RETURNING n, won')
      .bind(day, who, n, won).first();
    try {
      return await put();
    } catch {
      await env.USAGE_DB.prepare('CREATE TABLE IF NOT EXISTS spending (day TEXT, who TEXT, n INTEGER, won REAL, PRIMARY KEY (day, who))').run();
      return put();
    }
  }
  const was = await readCache(day, who);
  const now = { n: was.n + n, won: was.won + won };
  for (const key of here.keys()) if (!key.startsWith(day)) here.delete(key);
  here.set(`${day} ${who}`, now);
  await globalThis.caches?.default?.put(address(day, who), Response.json(now, { headers: { 'Cache-Control': 'public, max-age=691200' } })).catch(() => {});
  return now;
}

const look = async (env, day, who) => (env.USAGE_DB
  ? (await env.USAGE_DB.prepare('SELECT n, won FROM spending WHERE day = ?1 AND who = ?2').bind(day, who).first().catch(() => null)) || { n: 0, won: 0 }
  : readCache(day, who));

/** The house somebody calls from. An IPv6 home has endless addresses, so its first half stands for it. */
export function houseOf(request) {
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  return ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip;
}

/** Sets aside money for one answer. `refused` says why there is none; `close(won)` tells what it cost, 0 for no answer. */
export async function open(env, request, isOwner, now = Date.now()) {
  const day = dayOf(now);
  if (isOwner) return { close: async won => { if (won) await add(env, day, 'owner', 1, won); } };
  const limits = limitsOf(env);
  const who = await maskedName(env, day, houseOf(request));
  const all = await add(env, day, 'all', 1, GUESS);
  if (all.won > limits.won) {
    await add(env, day, 'all', -1, -GUESS);
    return { refused: '오늘 사이트 전체가 쓸 수 있는 AI 글을 모두 썼습니다. 밤 12시에 다시 채워집니다.' };
  }
  const mine = await add(env, day, who, 1, GUESS);
  if (mine.n > limits.turns) {
    await Promise.all([add(env, day, 'all', -1, -GUESS), add(env, day, who, -1, -GUESS)]);
    return { refused: `오늘 쓸 수 있는 AI 글 ${limits.turns}번을 모두 썼습니다. 밤 12시에 다시 채워집니다.` };
  }
  const close = won => Promise.all(['all', who].map(name => add(env, day, name, won ? 0 : -1, won - GUESS)));
  return { left: limits.turns - mine.n, close };
}

/** What the last days cost, for the owner. */
export async function report(env, now = Date.now(), days = 7) {
  const limits = limitsOf(env);
  const list = await Promise.all(Array.from({ length: days }, async (_, back) => {
    const day = dayOf(now, back);
    const [all, owner, pictures] = await Promise.all(['all', 'owner', 'pictures'].map(who => look(env, day, who)));
    return { day, all, owner, pictures };
  }));
  return { limits, isExact: Boolean(env.USAGE_DB), days: list };
}
