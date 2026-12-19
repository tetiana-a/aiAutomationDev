// node workers/enquiries/worker.test.mjs
import assert from 'node:assert/strict';
import worker, { validate } from './worker.js';

const ok = { name: 'Jana', email: 'jana@firma.cz', message: 'Potřebuji CRM napojení', lang: 'cs', requestId: crypto.randomUUID(), consent: true };
assert.ok(validate(ok));
assert.equal(validate({ ...ok, website: 'x' }), null);
assert.equal(validate({ ...ok, consent: false }), null);
assert.equal(validate({ ...ok, email: 'bad' }), null);
assert.equal(validate({ ...ok, message: 'short' }), null);

const rows = new Set(); const sent = [];
const env = {
  TELEGRAM_TOKEN: 't', TELEGRAM_CHAT_ID: '1',
  DB: { prepare: () => ({ bind: (id) => ({ run: async () => ({ meta: { changes: rows.has(id) ? 0 : (rows.add(id), 1) } }) }) }) },
};
globalThis.fetch = async (u, o) => { sent.push(JSON.parse(o.body).text); return new Response('{}'); };
const post = (b, origin = 'https://tetianakotolup.com') => worker.fetch(new Request('https://w/api', { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify(b) }), env);

assert.deepEqual(await (await worker.fetch(new Request('https://w/api'), env)).json(), { ready: true });
const pre = await worker.fetch(new Request('https://w/api', { method: 'OPTIONS', headers: { Origin: 'https://tetianakotolup.com' } }), env);
assert.equal(pre.status, 204);
assert.equal(pre.headers.get('Access-Control-Allow-Origin'), 'https://tetianakotolup.com');
let r = await (await post(ok)).json();
assert.deepEqual(r, { saved: true, requestId: ok.requestId, created: true });
r = await (await post(ok)).json();
assert.equal(r.created, false);
assert.equal(sent.length, 1);
assert.ok(!sent[0].includes(ok.email) && !sent[0].includes(ok.name) && !sent[0].includes(ok.message));
assert.equal((await post(ok, 'https://evil.example')).status, 403);
assert.equal((await post({ ...ok, email: 'x' })).status, 400);
console.log('ok');
