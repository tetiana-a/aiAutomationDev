// node workers/enquiries/worker.test.mjs
import assert from 'node:assert/strict';
import worker, { validate, replyLanguage, DAILY_LIMIT } from './worker.js';

const ok = { name: 'Jana', email: 'jana@firma.cz', message: 'Potřebuji CRM napojení', lang: 'cs', requestId: crypto.randomUUID(), consent: true };
assert.ok(validate(ok));
const samples = {uk:'Доброго дня, мене цікавить інтеграція CRM',ru:'Здравствуйте, мне нужен сайт',cs:'Dobrý den, potřebuji propojit CRM',en:'Hello, can you help me automate my business?'};
for (const [expected, message] of Object.entries(samples)) {
  for (const lang of Object.keys(samples)) assert.equal(validate({...ok,lang,message}).lang,expected);
}
assert.equal(replyLanguage('CRM API 123456','cs'),'cs');
assert.equal(replyLanguage('Dobry den, potrebuji pomoc','ru'),'cs');
assert.equal(validate({ ...ok, website: 'x' }), null);
assert.equal(validate({ ...ok, consent: false }), null);
assert.equal(validate({ ...ok, email: 'bad' }), null);
assert.equal(validate({ ...ok, message: 'short' }), null);

const rows = new Set(); const sent = []; let daily = 0;
const env = {
  TELEGRAM_TOKEN: 't', TELEGRAM_CHAT_ID: '1',
  DB: { prepare: () => ({ first: async () => ({ n: daily }), bind: (id) => ({ run: async () => ({ meta: { changes: rows.has(id) ? 0 : (rows.add(id), 1) } }) }) }) },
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
daily = DAILY_LIMIT;
assert.equal((await post({ ...ok, requestId: crypto.randomUUID() })).status, 429);
daily = 0;
console.log('ok');

env.RESEND_API_KEY = 'mock';
let recipient = 1;
const prepare = env.DB.prepare;
env.DB.prepare = sql => sql.startsWith('SELECT')
  ? { first: async () => ({ n: 0 }), bind: () => ({ first: async () => ({total: 4, recipient}) }) } : prepare();
const mail = [];
globalThis.fetch = async (url, opts) => {
  if (!url.includes('resend.com')) return new Response('{}');
  mail.push(JSON.parse(opts.body));
  return Response.json({id:'mock'});
};
for (const [lang, word] of Object.entries({uk:'Дякую', ru:'Спасибо', cs:'děkuji', en:'Thank you'})) {
  mail.length = 0;
  const data = {...ok, message:samples[lang], lang:lang==="cs"?"ru":"cs", requestId:crypto.randomUUID()};
  assert.equal((await (await post(data)).json()).saved,true);
  await post(data);
  assert.equal(mail.length,2);
  assert.equal(mail[0].to[0],'tetiana.kotolup.global@gmail.com');
  assert.equal(mail[1].to[0],ok.email);
  for (const part of [mail[1].text, mail[1].html]) {
    for (const token of [word, 'P.S.', 'Tetiana Kotolup', data.requestId.slice(0,8), 'Full-Stack Developer'])
      assert.ok(part.includes(token));
  }
  assert.equal(mail[0].html,undefined);
  assert.ok(mail[1].html.includes('lang="' + lang + '"'));
  assert.ok(!JSON.stringify(mail).includes(ok.message));
}
recipient = 3;
mail.length = 0;
await post({...ok, requestId:crypto.randomUUID()});
assert.equal(mail.length,1);
globalThis.fetch = async () => new Response('', {status:403});
assert.equal((await (await post({...ok,requestId:crypto.randomUUID()})).json()).saved,true);
console.log('mail tests passed');
