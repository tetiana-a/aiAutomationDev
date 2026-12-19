// Portfolio enquiries: GET -> {ready}, POST -> saves to D1 and notifies via Telegram and optional RESEND_API_KEY.
// Bindings: DB (D1), secrets TELEGRAM_TOKEN, TELEGRAM_CHAT_ID.
const ORIGINS = ['https://tetianakotolup.com', 'https://www.tetianakotolup.com'];
const LANGS = ['en', 'cs', 'uk', 'ru', 'it'];

const cors = (origin) => ({
  'Cache-Control': 'no-store',
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Vary': 'Origin',
});
const json = (body, status, origin) => new Response(JSON.stringify(body), {
  status,
  headers: { ...cors(origin), 'Content-Type': 'application/json' },
});

export function validate(v) {
  if (!v || typeof v !== 'object') return null;
  const s = (x, max) => (typeof x === 'string' ? x.trim() : '').slice(0, max);
  const out = {
    name: s(v.name, 80),
    email: s(v.email, 254),
    message: s(v.message, 1200),
    lang: LANGS.includes(v.lang) ? v.lang : 'en',
    requestId: s(v.requestId, 64),
  };
  if (v.website) return null; // honeypot filled: bot
  if (v.consent !== true) return null;
  if (!out.name || out.message.length < 10) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(out.email)) return null;
  if (!/^[0-9a-f-]{36}$/i.test(out.requestId)) return null;
  return out;
}

async function notify(env, e) {
  // The privacy notice promises: no name, email or description in Telegram.
  const text = `Нова заявка (${e.lang}) #${e.requestId.slice(0, 8)}\nПрочитати: Cloudflare → D1 → portfolio-enquiries`;
  // A Telegram failure must not lose the enquiry: it is already in D1.
  try {
    await fetch(`https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text, disable_web_page_preview: true }),
    });
  } catch {}
}


const mailbox = 'tetiana.kotolup.global@gmail.com';
const receipt = {
  uk: ['Заявку отримано', 'Дякую за звернення! Я отримала вашу заявку й відповім на цю адресу. Якщо ви не надсилали заявку, проігноруйте цей лист.'],
  ru: ['Заявка получена', 'Спасибо за обращение! Я получила вашу заявку и отвечу на этот адрес. Если вы не отправляли заявку, проигнорируйте это письмо.'],
  cs: ['Potvrzení přijetí poptávky', 'Děkuji za zprávu! Poptávku jsem obdržela a odpovím na tuto adresu. Pokud jste poptávku neposlali, tento e-mail prosím ignorujte.'],
  en: ['Enquiry received', 'Thank you for getting in touch! I received your enquiry and will reply to this address. If you did not submit an enquiry, please ignore this email.'],
};

async function sendMail(env, e, kind, to, subject, text) {
  const key = 'portfolio/' + kind + '/' + e.requestId;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const result = await fetch('https://api.resend.com/emails', {
        method: 'POST', signal: AbortSignal.timeout(6000),
        headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY,
          'Content-Type': 'application/json', 'Idempotency-Key': key },
        body: JSON.stringify({ from: 'Tetiana Kotolup <hello@tetianakotolup.com>',
          to: [to], reply_to: mailbox, subject, text }),
      });
      if (result.ok && (await result.json()).id) return;
      if (result.status < 500 && result.status !== 429) break;
    } catch { /* Retry once with the same idempotency key. */ }
    if (!attempt) await new Promise(resolve => setTimeout(resolve, 1100));
  }
  console.warn('Mail acceptance unconfirmed', kind, e.requestId.slice(0,8));
}

async function emailNotifications(env, e) {
  if (!env.RESEND_API_KEY) return;
  const ref = '#' + e.requestId.slice(0, 8);
  // Limit outbound mail independently of storage. Break ties using SQLite rowid.
  const counts = await env.DB.prepare(`SELECT count(*) AS total,
    sum(lower(email) = lower(?)) AS recipient
    FROM enquiries WHERE created_at >= datetime('now','-1 day')
    AND rowid <= (SELECT rowid FROM enquiries WHERE id = ?)`).bind(e.email,e.requestId).first();
  if (counts.total > 45) return;
  const jobs = [sendMail(env, e, 'owner', mailbox, 'Нова заявка з портфоліо ' + ref,
    'Мова: ' + e.lang.toUpperCase() + '\nНомер: ' + ref +
    '\nВідкрийте Cloudflare → D1 → portfolio-enquiries → enquiries.\nhttps://dash.cloudflare.com/')];
  if (counts.recipient <= 2 && /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(e.email)) {
    const [title, body] = receipt[e.lang] || receipt.en;
    jobs.push(sendMail(env, e, 'receipt', e.email, title + ' ' + ref,
      body + '\n\nTetiana Kotolup\nhttps://tetianakotolup.com/'));
  }
  await Promise.all(jobs);
}

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get('Origin') || '';
    const allow = ORIGINS.includes(origin) ? origin : ORIGINS[0];
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(allow) });
    if (request.method === 'GET') return json({ ready: Boolean(env.DB && env.TELEGRAM_TOKEN && env.TELEGRAM_CHAT_ID) }, 200, allow);
    if (request.method !== 'POST') return json({ error: 'method' }, 405, allow);
    if (!ORIGINS.includes(origin)) return json({ error: 'origin' }, 403, allow);
    if (Number(request.headers.get('Content-Length') || 0) > 8000) return json({ error: 'size' }, 413, allow);

    let body;
    try { body = await request.json(); } catch { return json({ error: 'json' }, 400, allow); }
    const e = validate(body);
    if (!e) return json({ error: 'invalid' }, 400, allow);

    // shortcut: no captcha or per-IP rate limit; add Turnstile if spam appears.
    const r = await env.DB.prepare(
      'INSERT OR IGNORE INTO enquiries (id, name, email, message, lang) VALUES (?, ?, ?, ?, ?)'
    ).bind(e.requestId, e.name, e.email, e.message, e.lang).run();
    const created = r.meta.changes > 0; // retry with the same requestId does not duplicate
    if (created) {
      const delivery = Promise.all([notify(env, e), emailNotifications(env, e)])
        .catch(() => console.warn('Notification error', e.requestId.slice(0,8)));
      if (ctx?.waitUntil) ctx.waitUntil(delivery);
      else await delivery;
    }
    return json({ saved: true, requestId: e.requestId, created }, 200, allow);
  },
};
