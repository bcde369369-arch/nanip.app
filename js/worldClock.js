// The time of the world, taken from the site's own server: changing the clock of a phone changes nothing.
let mark = null; // { server, here }
let asking = null;

/** Asks the server for the time. Without a connection the last answer goes on running; without any there is no time yet. */
export function syncClock() {
  asking ||= (async () => {
    try {
      const before = performance.now();
      const res = await fetch(`/manifest.webmanifest?clock=${Math.random().toString(36).slice(2)}`, { method: 'HEAD', cache: 'no-store' });
      const server = Date.parse(res.headers.get('date'));
      if (server) mark = { server, here: (before + performance.now()) / 2 };
    } catch { /* offline: the world waits */ } finally { asking = null; }
    return serverNow();
  })();
  return asking;
}
export const serverNow = () => (mark ? mark.server + performance.now() - mark.here : null);
/** How long ago the server was last asked, in milliseconds. */
export const clockAge = () => (mark ? performance.now() - mark.here : Infinity);
