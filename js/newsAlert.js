// The red line that breaks in when something large happens in the world: a picture, a few words, and the way to the window. It never waits for an answer.
// What is worth it is decided in core/newsWire.js (alertOf). Whoever does not want it turns it off in the news window.
import { ALERT_NAMES } from './core/newsWire.js?v=1.12.0';
import { getCity } from './core/earthAtlas.js?v=1.1.0';
import { playAlarm } from './diceFx.js?v=1.6.0';

const KEY = 'nanip_news_alert_v1';
const STAYS = 11000;
const REST = 75000; // At least so long between two
export const pictureOf = kind => `/assets/news/${kind}.webp?v=${kind === 'argash' ? 2 : 1}`;
export const alertsOn = () => { try { return localStorage.getItem(KEY) !== 'false'; } catch { return true; } };
export function setAlerts(isOn) { try { localStorage.setItem(KEY, String(isOn)); } catch { /* It stays on for this visit only */ } }

let last = -Infinity;
let closing = null;
export const canAlert = () => alertsOn() && Date.now() - last > REST;
/** Shows one. `onOpen(line)`: somebody wants to see it. */
export function showAlert(x, { escapeHtml, onOpen }) {
  last = Date.now();
  let box = document.getElementById('newsAlert');
  if (!box) {
    box = document.createElement('div');
    box.id = 'newsAlert';
    box.setAttribute('role', 'status');
    document.body.append(box);
  }
  clearTimeout(closing);
  const close = () => { box.classList.remove('is-in'); clearTimeout(closing); };
  box.innerHTML = `<button type="button" class="alert-main"><img class="of-${x.a}" src="${pictureOf(x.a)}" alt="" width="960" height="540"><span><b>긴급 속보<i>${escapeHtml(ALERT_NAMES[x.a])}${x.c ? ` · ${escapeHtml(getCity(x.c).name)}` : ''}</i></b>${x.star ? `<em>★ ${escapeHtml(x.star)}</em>` : ''}<span>${escapeHtml(x.t)}</span></span></button><button type="button" class="alert-close" aria-label="속보 닫기">×</button>`;
  box.querySelector('.alert-main').addEventListener('click', () => { close(); onOpen(x); });
  box.querySelector('.alert-close').addEventListener('click', close);
  void box.offsetWidth;
  box.classList.add('is-in');
  playAlarm();
  closing = setTimeout(close, STAYS);
}
