// Portfolio enquiries: GET -> {ready}, POST -> saves to D1 and notifies via Telegram and optional RESEND_API_KEY.
// Bindings: DB (D1), secrets TELEGRAM_TOKEN, TELEGRAM_CHAT_ID.
const ORIGINS = ['https://tetianakotolup.com', 'https://www.tetianakotolup.com'];
const LANGS = ['en', 'cs', 'uk', 'ru', 'it'];
export const DAILY_LIMIT = 50;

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

// Classify locally: do not send private enquiries to a translation service.
const vocabulary = {
  uk: 'добрий доброго день вітаю привіт дякую ласка мені хочу потрібно потрібна потрібен треба можете скільки коштує сайт зробити створити налаштувати допоможіть щодо запит автоматизації цікавить ми хочемо для нашого звязатися замовити розробка коли вартість надішліть пропозицію допомога вашим послуги бізнесу',
  ru: 'добрый день здравствуйте привет спасибо пожалуйста мне хочу нужно нужен нужна надо можете сколько стоит сайт сделать создать настроить помогите запрос автоматизации интересует мы хотим для нашего заказать разработка когда можно доброго стоимость пришлите предложение помощь ваши услуги бизнеса нужна заявка консультация разработку',
  cs: 'dobrý dobry den ahoj zdravím zdravim děkuji dekuji prosím prosim mám mam zájem zajem potřebuji potrebuji potřebujeme potrebujeme potřeboval chtěla chtěl chci chceme kolik stojí stoji můžete muzete vytvořit vytvorit propojit napojení automatizace automatizaci webu nabídku poptávka poptávku pro naše naši pomoc hledám hledam poradit mi s jak se vám',
  en: 'hello hi dear good morning afternoon thanks thank please can could would you your help how much does cost need want like we our for a my the to me looking for build create website interested in an quote project automate business connect integrate with i is estimate pricing',
};
const vocab = Object.entries(vocabulary).map(([lang, words]) => [lang, new Set(words.split(' '))]);
export function replyLanguage(message, fallback) {
  const clean = message.normalize('NFC').toLowerCase().replace(/https?:\/\/\S+|\S+@\S+/gu, ' ');
  const words = new Set(clean.match(/\p{L}+/gu) || []);
  const scores = vocab.map(([lang, dict]) => {
    let score = 0;
    for (const word of words) if (dict.has(word)) score++;
    if (lang === 'uk' && /[іїєґ]/u.test(clean)) score += 3;
    if (lang === 'ru' && /[ыэёъ]/u.test(clean)) score += 3;
    if (lang === 'cs' && /[čďěňřšťůž]/u.test(clean)) score += 3;
    return {lang, score};
  }).sort((a,b) => b.score - a.score);
  if (scores[0].score > scores[1].score) return scores[0].lang;
  return fallback;
}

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
  out.lang = replyLanguage(out.message, out.lang);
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
  uk: ['Заявку отримано', 'Добрий день!', 'Дякую, що написали мені. Я отримала вашу заявку. Ознайомлюся з деталями й відповім особисто на цю адресу.', 'Бажаю вам гарного дня!', 'З повагою,', 'Кожен день — подарунок. Час, який ми звільняємо завдяки технологіям, можна подарувати тим, хто нам дорогий.', 'Якщо ви не надсилали заявку, просто проігноруйте цей лист.'],
  ru: ['Заявка получена', 'Здравствуйте!', 'Спасибо, что написали мне. Я получила вашу заявку. Ознакомлюсь с деталями и лично отвечу на этот адрес.', 'Желаю вам хорошего дня!', 'С уважением,', 'Каждый день — подарок. Время, которое мы экономим благодаря технологиям, можно подарить тем, кто нам дорог.', 'Если вы не отправляли заявку, просто проигнорируйте это письмо.'],
  cs: ['Potvrzení přijetí poptávky', 'Dobrý den,', 'děkuji, že jste mi napsali. Vaši poptávku jsem obdržela. Projdu si podrobnosti a osobně vám odpovím na tuto e-mailovou adresu.', 'Přeji vám krásný den!', 'S pozdravem', 'Každý den je dar. Čas, který díky technologiím ušetříme, můžeme věnovat těm, na kterých nám záleží.', 'Pokud jste poptávku neposlali, tento e-mail prosím ignorujte.'],
  en: ['Enquiry received', 'Hello,', 'Thank you for getting in touch. I’ve received your enquiry. I’ll review the details and reply personally to this email address.', 'Wishing you a lovely day!', 'Warm regards,', 'Every day is a gift. The time we save with technology is time we can give to the people we love.', 'If you didn’t submit an enquiry, please ignore this email.'],
};

// Only trusted translations and a validated reference enter the HTML.
function clientLetter(e, ref) {
  const lang = Object.hasOwn(receipt, e.lang) ? e.lang : 'en';
  const [title, hello, body, wish, signoff, ps, notice] = receipt[lang];
  const site = 'https://tetianakotolup.com/' + (lang === 'en' ? '' : lang + '/');
  const role = 'AI Automation & Full-Stack Developer';
  const subject = title + ' ' + ref;
  const text = [hello, body, wish, [signoff, 'Tetiana Kotolup', role, site].join('\n'),
    'P.S. ' + ps, subject, notice].join('\n\n');
  const html = `<div lang="${lang}" style="max-width:560px;margin:0 auto;padding:24px 12px;font:16px/1.6 Arial,sans-serif;color:#252525">
    <div style="font-size:13px;color:#656565;border-bottom:1px solid #ddd;padding-bottom:14px">${subject}</div>
    <p style="margin:24px 0 12px">${hello}</p>
    <p style="margin:0 0 16px">${body}</p>
    <p style="margin:0 0 24px">${wish}</p>
    <div style="font-size:15px">${signoff}</div>
    <div style="font:italic 28px/1.45 'Segoe Script','Snell Roundhand','Brush Script MT',Georgia,serif">Tetiana Kotolup</div>
    <div style="font-size:14px;color:#595959">AI Automation &amp; Full-Stack Developer</div>
    <a style="color:#17665f;font-size:14px" href="${site}">tetianakotolup.com</a>
    <p style="margin:26px 0;padding-left:16px;border-left:2px solid #b49663;font:italic 17px/1.55 Georgia,serif">P.S. ${ps}</p>
    <div style="border-top:1px solid #ddd;padding-top:14px;color:#696969;font-size:12px">${notice}</div>
  </div>`;
  return {subject, text, html};
}

async function sendMail(env, e, kind, to, subject, text, html) {
  const key = 'portfolio/' + kind + '/' + e.requestId;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const result = await fetch('https://api.resend.com/emails', {
        method: 'POST', signal: AbortSignal.timeout(6000),
        headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY,
          'Content-Type': 'application/json', 'Idempotency-Key': key },
        body: JSON.stringify({ from: 'Tetiana Kotolup <hello@tetianakotolup.com>',
          to: [to], reply_to: mailbox, subject, text, html }),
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
    const letter = clientLetter(e, ref);
    jobs.push(sendMail(env, e, 'receipt', e.email, letter.subject, letter.text, letter.html));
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

    // A script can fake the Origin header: cap new enquiries per day so a flood cannot fill D1 or spam Telegram.
    // shortcut: global cap, not per IP; add Turnstile if real visitors start hitting it.
    const recent = await env.DB.prepare(
      "SELECT count(*) AS n FROM enquiries WHERE created_at >= datetime('now','-1 day')"
    ).first();
    if (recent && recent.n >= DAILY_LIMIT) return json({ error: 'busy' }, 429, allow);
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
