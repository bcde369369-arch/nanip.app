// NANIP Clairvoyance (천리안) Analytics Engine v1.2
// 1-document-per-day (YYYY-MM-DD) aggregate architecture + Live Pulse + CSV Export

const STORE_KEY = 'nanip_clairvoyance_days_v1';
const EVENTS_KEY = 'nanip_clairvoyance_events_v1';
// Kept until logout. Holds the server's token, never the password
export const ADMIN_SESSION_KEY = 'nanip_admin_session_v4';


export const TOOL_DEFS = [
  { key: 'play', label: '세계관 난입', color: '#dfc08a' },
  { key: 'dice', label: 'D20 판정', color: '#9d6bff' },
  { key: 'skill', label: '액티브 스킬', color: '#38bdf8' },
  { key: 'viewer', label: '소설 뷰어', color: '#34d399' },
  { key: 'studio', label: '서재 집필', color: '#f472b6' },
  { key: 'publish', label: '세계관 출판', color: '#fb923c' }
];

export function getDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function detectDevice() {
  if (typeof navigator === 'undefined') return 'desktop';
  return /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ? 'mobile' : 'desktop';
}

export function detectReferrerSource() {
  if (typeof document === 'undefined' || !document.referrer) return 'direct';
  const ref = document.referrer.toLowerCase();
  if (ref.includes('nanip.app') || ref.includes('localhost')) return 'direct';
  if (/google\.|naver\.|daum\.|bing\.|yahoo\./.test(ref)) return 'search';
  if (/twitter\.|x\.com|facebook\.|instagram\.|t\.co|youtube\.|kakao|threads/.test(ref)) return 'social';
  return 'referral';
}

function loadDaysMap() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
  } catch {
    return {};
  }
}

function saveDaysMap(map) {
  try {
    // Retain up to 90 days locally
    const keys = Object.keys(map).sort();
    while (keys.length > 90) {
      delete map[keys.shift()];
    }
    localStorage.setItem(STORE_KEY, JSON.stringify(map));
  } catch {}
}

function ensureDayDoc(map, dateKey) {
  if (!map[dateKey]) {
    map[dateKey] = {
      date: dateKey,
      visitors: 0,
      pageviews: 0,
      devices: { mobile: 0, desktop: 0 },
      sources: { direct: 0, search: 0, social: 0, referral: 0 },
      hourly: {},
      tools: { play: 0, dice: 0, skill: 0, viewer: 0, studio: 0, publish: 0 },
      worlds: {},
      updatedAt: Date.now()
    };
  }
  return map[dateKey];
}

const VISIT_KEY = 'nanip_visit_batch_v1';
const excludeAnalytics = () => isAdminAuthenticated();

// Only undo page views from the current tab's recent visit, never older daily totals.
function forgetAdminVisit() {
  try {
    const batch = JSON.parse(sessionStorage.getItem(VISIT_KEY) || 'null');
    sessionStorage.removeItem(VISIT_KEY);
    if (!batch || Date.now() - batch.started > 1800000) return;
    const map = loadDaysMap();
    for (const {dateKey, device, source, hourKey} of batch.views) {
      const doc = map[dateKey];
      if (!doc || !doc.pageviews) continue;
      doc.pageviews--;
      for (const [group, key] of [[doc.devices,device],[doc.sources,source],[doc.hourly,hourKey]]) {
        group[key] = Math.max(0, (group[key] || 0) - 1);
      }
      if (!doc.pageviews) {
        doc.visitors = 0;
        localStorage.removeItem('nanip_cv_uv_' + dateKey);
      }
    }
    saveDaysMap(map);
    const events = JSON.parse(localStorage.getItem(EVENTS_KEY) || '[]');
    localStorage.setItem(EVENTS_KEY, JSON.stringify(events.filter(e => e.visitId !== batch.id)));
  } catch {}
}

function pushLiveEvent(eventObj) {
  try {
    const list = JSON.parse(localStorage.getItem(EVENTS_KEY) || '[]');
    list.unshift({ ...eventObj, createdAt: Date.now() });
    localStorage.setItem(EVENTS_KEY, JSON.stringify(list.slice(0, 40)));
  } catch {}
}

export function trackPageView(path = '/', label = '로비') {
  if (typeof localStorage === 'undefined' || excludeAnalytics()) return;
  const now = new Date();
  const dateKey = getDateKey(now);
  const hourKey = String(now.getHours()).padStart(2, '0');
  const device = detectDevice();
  const source = detectReferrerSource();

  const map = loadDaysMap();
  const doc = ensureDayDoc(map, dateKey);

  const uvFlag = `nanip_cv_uv_${dateKey}`;
  if (!localStorage.getItem(uvFlag)) {
    doc.visitors += 1;
    localStorage.setItem(uvFlag, '1');
  }
  doc.pageviews += 1;
  doc.devices[device] = (doc.devices[device] || 0) + 1;
  doc.sources[source] = (doc.sources[source] || 0) + 1;
  doc.hourly[hourKey] = (doc.hourly[hourKey] || 0) + 1;
  doc.updatedAt = Date.now();
  saveDaysMap(map);

  let visitId;
  try {
    let batch = JSON.parse(sessionStorage.getItem(VISIT_KEY) || 'null');
    if (!batch || Date.now() - batch.started > 1800000) {
      batch = { id: crypto.randomUUID(), started: Date.now(), views: [] };
    }
    batch.views.push({dateKey, device, source, hourKey});
    sessionStorage.setItem(VISIT_KEY, JSON.stringify(batch));
    visitId = batch.id;
  } catch {}
  pushLiveEvent({ path, label, pageType: 'pageview', source, device, visitId });
}

export function trackToolActivity(toolKey, label = '', worldTitle = '') {
  if (typeof localStorage === 'undefined' || excludeAnalytics()) return;
  const dateKey = getDateKey(new Date());
  const map = loadDaysMap();
  const doc = ensureDayDoc(map, dateKey);
  if (toolKey) {
    doc.tools[toolKey] = (doc.tools[toolKey] || 0) + 1;
  }
  if (worldTitle) {
    doc.worlds[worldTitle] = (doc.worlds[worldTitle] || 0) + 1;
  }
  doc.updatedAt = Date.now();
  saveDaysMap(map);

  pushLiveEvent({
    path: `/${toolKey}`,
    label: label || worldTitle || toolKey,
    pageType: toolKey,
    source: detectReferrerSource(),
    device: detectDevice()
  });
}

export function getClairvoyanceRange(daysCount = 14) {
  const map = loadDaysMap();
  const result = [];
  const today = new Date();
  for (let i = daysCount - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = getDateKey(d);
    result.push(
      map[key] || {
        date: key,
        visitors: 0,
        pageviews: 0,
        devices: { mobile: 0, desktop: 0 },
        sources: { direct: 0, search: 0, social: 0, referral: 0 },
        hourly: {},
        tools: { play: 0, dice: 0, skill: 0, viewer: 0, studio: 0, publish: 0 },
        worlds: {}
      }
    );
  }
  return result;
}

export function getLivePulseEvents() {
  try {
    return JSON.parse(localStorage.getItem(EVENTS_KEY) || '[]');
  } catch {
    return [];
  }
}

export function summarizeClairvoyance(days) {
  const sum = {
    totalUv: 0,
    totalPv: 0,
    devices: { mobile: 0, desktop: 0 },
    sources: { direct: 0, search: 0, social: 0, referral: 0 },
    hourly: {},
    tools: { play: 0, dice: 0, skill: 0, viewer: 0, studio: 0, publish: 0 },
    worlds: {}
  };
  for (let h = 0; h < 24; h++) {
    sum.hourly[String(h).padStart(2, '0')] = 0;
  }

  for (const d of days) {
    sum.totalUv += d.visitors || 0;
    sum.totalPv += d.pageviews || 0;
    for (const k of ['mobile', 'desktop']) sum.devices[k] += d.devices?.[k] || 0;
    for (const k of ['direct', 'search', 'social', 'referral']) sum.sources[k] += d.sources?.[k] || 0;
    for (const [h, v] of Object.entries(d.hourly || {})) {
      sum.hourly[h] = (sum.hourly[h] || 0) + (v || 0);
    }
    for (const t of TOOL_DEFS) {
      sum.tools[t.key] += d.tools?.[t.key] || 0;
    }
    for (const [w, v] of Object.entries(d.worlds || {})) {
      sum.worlds[w] = (sum.worlds[w] || 0) + (v || 0);
    }
  }
  return sum;
}

export function exportClairvoyanceCsv(days) {
  const header = ['날짜', '방문자(UV)', '페이지뷰(PV)', '모바일', '데스크톱', '난입플레이', 'D20판정', '스킬', '뷰어', '서재', '출판'];
  const rows = days.map(d => [
    d.date,
    d.visitors || 0,
    d.pageviews || 0,
    d.devices?.mobile || 0,
    d.devices?.desktop || 0,
    d.tools?.play || 0,
    d.tools?.dice || 0,
    d.tools?.skill || 0,
    d.tools?.viewer || 0,
    d.tools?.studio || 0,
    d.tools?.publish || 0
  ]);
  return '\uFEFF' + [header, ...rows].map(r => r.join(',')).join('\n');
}

export function clearClairvoyanceData() {
  if (typeof localStorage === 'undefined') return;
  sessionStorage.removeItem(VISIT_KEY);
  localStorage.removeItem('nanip_cv_uv_' + getDateKey());
  localStorage.removeItem(STORE_KEY);
  localStorage.removeItem(EVENTS_KEY);
}

const adminSession = () => {
  try { return JSON.parse(localStorage.getItem(ADMIN_SESSION_KEY)); } catch { return null; }
};

// Admin session verified by /api/admin only
export const isAdminAuthenticated = () => Boolean(adminSession()?.token);

/** Shows the AI server that the owner is asking. Empty for everybody else. */
export const getAdminToken = () => adminSession()?.token || '';

export const getAdminRoadmap = () => adminSession()?.roadmap || '';

export function logoutAdminSession() {
  try { localStorage.removeItem(ADMIN_SESSION_KEY); } catch {}
}

const askAdminServer = body => fetch('/api/admin', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body)
});

/** What the AI cost in the last days, or null when the server does not say. */
export async function loadSpending() {
  try {
    const res = await askAdminServer({ token: getAdminToken(), spending: true });
    return res.ok ? (await res.json()).spending || null : null;
  } catch {
    return null;
  }
}

export async function verifyAdminPassword(password) {
  try {
    const res = await askAdminServer({ password });
    if (res.status === 401) return { ok: false, error: '관리자 비밀번호가 일치하지 않습니다.' };
    const data = await res.json();
    if (res.ok && data.ok && data.token) {
      localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify({ token: data.token, roadmap: data.roadmap }));
      forgetAdminVisit();
      return { ok: true };
    }
  } catch {
    // Network failures must not grant access.
  }
  return { ok: false, error: '관리자 인증 서버를 확인해 주세요.' };
}

/** Asks the server whether the kept login still holds. Only a clear no ends it, so being offline does not. */
export async function recheckAdminSession() {
  const token = adminSession()?.token;
  if (!token) return true;
  try {
    const res = await askAdminServer({ token });
    // The login may have been replaced or ended while waiting
    if (adminSession()?.token !== token) return true;
    if (res.status === 401) {
      logoutAdminSession();
      return false;
    }
    const data = await res.json();
    if (res.ok && data.ok) localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify({ token, roadmap: data.roadmap }));
  } catch {}
  return true;
}
