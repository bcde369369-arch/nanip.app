import test from 'node:test';
import assert from 'node:assert/strict';
import {trackPageView, trackToolActivity, verifyAdminPassword, logoutAdminSession, getClairvoyanceRange, getLivePulseEvents} from '../js/clairvoyance.js';

function storage() {
  const values = new Map();
  return { getItem:k=>values.get(k) ?? null, setItem:(k,v)=>values.set(k,String(v)), removeItem:k=>values.delete(k) };
}
for (const prior of [false,true]) {
  test('Admin analytics exclusion, prior visitor = '+prior, async t => {
    for (const key of ['sessionStorage','localStorage']) {
      const old = Object.getOwnPropertyDescriptor(globalThis,key);
      Object.defineProperty(globalThis,key,{value:storage(),configurable:true,writable:true});
      t.after(()=>old ? Object.defineProperty(globalThis,key,old) : delete globalThis[key]);
    }
    const day = ()=>getClairvoyanceRange(1)[0];
    if (prior) { trackPageView(); globalThis.sessionStorage = storage(); }
    const before = day();
    trackPageView(); trackPageView();
    let allowed = false;
    t.mock.method(globalThis,'fetch',async()=>allowed ? Response.json({ok:true,expiresAt:Date.now()+1800000}) : Response.json({}, {status:401}));
    await verifyAdminPassword('mock');
    assert.equal(day().pageviews,before.pageviews+2);
    allowed = true;
    await verifyAdminPassword('mock');
    trackPageView(); trackToolActivity('play');
    assert.equal(day().tools.play,0);
    assert.equal(day().visitors,before.visitors);
    assert.equal(day().pageviews,before.pageviews);
    assert.equal(getLivePulseEvents().length,before.pageviews);
    for (const key of ['devices','sources','hourly']) assert.equal(Object.values(day()[key]).reduce((a,b)=>a+b,0),before.pageviews);
    logoutAdminSession();
    trackPageView();
    assert.equal(day().visitors,1);
    assert.equal(day().pageviews,before.pageviews+1);
  });
}
