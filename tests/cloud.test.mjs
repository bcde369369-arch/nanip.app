import test from 'node:test';
import assert from 'node:assert/strict';
import { checkCloudRevision } from '../js/core/cloudSync.js';

test('New local campaign may only create an empty slot', () => {
  assert.equal(checkCloudRevision({turn:1}, 'a'),1);
  assert.throws(()=>checkCloudRevision({turn:3}, 'a', {revision:1,turn:1}));
});
test('Matching cloud revision and owner allow an update', () => {
  const state={turn:5,_cloud:{uid:'a',revision:3}};
  assert.equal(checkCloudRevision(state,'a',{revision:3,turn:4}),4);
});
test('Stale tabs, switched accounts, missing saves and older turns cannot overwrite', () => {
  const state={turn:4,_cloud:{uid:'a',revision:2}};
  assert.throws(()=>checkCloudRevision(state,'a',{revision:3,turn:4}));
  assert.throws(()=>checkCloudRevision(state,'b',{revision:2,turn:4}));
  assert.throws(()=>checkCloudRevision(state,'a'));
  assert.throws(()=>checkCloudRevision(state,'a',{revision:2,turn:5}));
});
