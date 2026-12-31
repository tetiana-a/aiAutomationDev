(() => {
  // Real, approved reviews only. Copy the author's text unchanged after confirming it by email:
  // {name:'Jan N.', role:'client', work:'House Fix Brno', rating:5, date:'2027-01-15', lang:'cs', text:'…'}
  const PUBLISHED = [
    {name:'Eduard Korolov', role:'partner', work:'VIA BASILICATA', rating:5, date:'2026-12-31', lang:'en', text:'Great experience working together on the via basilicata project! Everything was done professionally, on time, and with great attention to detail. Highly recommended.'},
  ];

  const root = document.getElementById('reviews');
  if (!root) return;
  const API = 'https://portfolio-enquiries.kotolup24.workers.dev/', MAIL = 'tetiana.kotolup.global@gmail.com';
  const ROLES = ['client', 'employer', 'colleague', 'partner', 'course'];
  const COPY = {
    en: {h:'Reviews', lead:'Have we worked or studied together? Tell others how it went.', open:'Leave a review', none:'No reviews published yet. Until then, judge the work itself:', demo:'Open demo', demos:['Find risky clauses in a contract, each linked to the exact article of law.','Live charts, risk calculation before a trade and an AI review of the journal.'], code:'Source code on GitHub',
      policy:'I confirm by email that the author and I really worked together. I don’t pay for reviews, edit their text or hide critical ones.',
      rating:'Your rating', stars:'out of 5', name:'Your name', email:'Email', emailHint:'Used only to confirm the review. Never published.', role:'How we know each other', roles:['Client','Employer','Colleague','Project partner','Course or studies'],
      work:'Project or company', text:'Your review', hint:'What was done? What went well, and what could be better?', pub:'How to show it on the site', pubs:['Full name','First name and initial','Anonymously: only how we know each other','Don’t publish, for Tetiana only'],
      consent:'I agree that Tetiana Kotolup may use these details to confirm my review and publish it as I chose above. I can withdraw consent at any time.', privacy:'Privacy', send:'Send review', close:'Close',
      bad:'Please choose a rating, fill in the required fields (review: at least 10 characters) and tick the consent.', ok:'Thank you! Your review is saved. I’ll confirm it by email before publishing.', fail:'I couldn’t confirm that the review was saved. Try again or', mail:'send it by email', optional:'optional'},
    cs: {h:'Reference', lead:'Spolupracovali jsme nebo společně studovali? Napište ostatním, jaké to bylo.', open:'Napsat referenci', none:'Zatím tu není žádná reference. Posuďte zatím samotnou práci:', demo:'Otevřít demo', demos:['Najde rizikové body ve smlouvě a u každého odkáže na konkrétní paragraf.','Živé grafy, výpočet rizika před obchodem a AI rozbor deníku.'], code:'Zdrojový kód na GitHubu',
      policy:'E-mailem ověřuji, že jsme s autorem skutečně spolupracovali. Za reference neplatím, text neupravuji a kritické reference neskrývám.',
      rating:'Vaše hodnocení', stars:'z 5', name:'Vaše jméno', email:'E-mail', emailHint:'Slouží jen k ověření reference. Nezveřejňuje se.', role:'Odkud se známe', roles:['Klient','Zaměstnavatel','Kolega','Partner v projektu','Kurz nebo studium'],
      work:'Projekt nebo firma', text:'Vaše reference', hint:'Co se dělalo? Co se povedlo a co by mohlo být lepší?', pub:'Jak ji zobrazit na webu', pubs:['Celé jméno','Křestní jméno a iniciála','Anonymně: jen odkud se známe','Nezveřejňovat, jen pro Tetianu'],
      consent:'Souhlasím, aby Tetiana Kotolup použila tyto údaje k ověření reference a zveřejnila ji podle mé volby výše. Souhlas mohu kdykoli odvolat.', privacy:'Soukromí', send:'Odeslat referenci', close:'Zavřít',
      bad:'Vyberte hodnocení, vyplňte povinná pole (reference alespoň 10 znaků) a zaškrtněte souhlas.', ok:'Děkuji! Reference je uložená. Před zveřejněním ji s vámi ověřím e-mailem.', fail:'Uložení se nepodařilo potvrdit. Zkuste to znovu nebo', mail:'pošlete referenci e-mailem', optional:'nepovinné'},
    uk: {h:'Відгуки', lead:'Ми разом працювали або навчалися? Розкажіть іншим, як це було.', open:'Залишити відгук', none:'Опублікованих відгуків ще немає. Поки що оцініть саму роботу:', demo:'Відкрити демо', demos:['Знаходить ризикові пункти в договорі й до кожного показує точну статтю закону.','Живі графіки, розрахунок ризику перед угодою та AI-розбір журналу.'], code:'Код на GitHub',
      policy:'Я перевіряю поштою, що ми з автором справді співпрацювали. Не плачу за відгуки, не змінюю їхній текст і не приховую критичних.',
      rating:'Ваша оцінка', stars:'з 5', name:'Ваше ім’я', email:'Електронна пошта', emailHint:'Потрібна лише для підтвердження відгуку. Не публікується.', role:'Звідки ми знайомі', roles:['Клієнт','Роботодавець','Колега','Партнер у проєкті','Курс або навчання'],
      work:'Проєкт або компанія', text:'Ваш відгук', hint:'Що було зроблено? Що вдалося, а що могло бути краще?', pub:'Як показати на сайті', pubs:['Повне ім’я','Ім’я та перша літера прізвища','Анонімно: лише звідки ми знайомі','Не публікувати, лише для Тетяни'],
      consent:'Дозволяю Тетяні Котолуп використати ці дані, щоб підтвердити мій відгук і опублікувати його так, як я вказав(-ла) вище. Згоду можна відкликати будь-коли.', privacy:'Конфіденційність', send:'Надіслати відгук', close:'Закрити',
      bad:'Оберіть оцінку, заповніть обов’язкові поля (відгук від 10 символів) і позначте згоду.', ok:'Дякую! Відгук збережено. Перед публікацією я підтверджу його з вами поштою.', fail:'Не вдалося підтвердити збереження. Спробуйте ще раз або', mail:'надішліть відгук поштою', optional:'необов’язково'},
    ru: {h:'Отзывы', lead:'Мы вместе работали или учились? Расскажите другим, как это было.', open:'Оставить отзыв', none:'Опубликованных отзывов пока нет. Пока что оцените саму работу:', demo:'Открыть демо', demos:['Находит рискованные пункты в договоре и к каждому показывает точную статью закона.','Живые графики, расчёт риска перед сделкой и AI-разбор журнала.'], code:'Код на GitHub',
      policy:'Я проверяю по почте, что мы с автором действительно сотрудничали. Не плачу за отзывы, не меняю их текст и не скрываю критические.',
      rating:'Ваша оценка', stars:'из 5', name:'Ваше имя', email:'Электронная почта', emailHint:'Нужна только для подтверждения отзыва. Не публикуется.', role:'Откуда мы знакомы', roles:['Клиент','Работодатель','Коллега','Партнёр по проекту','Курс или учёба'],
      work:'Проект или компания', text:'Ваш отзыв', hint:'Что было сделано? Что получилось, а что могло быть лучше?', pub:'Как показать на сайте', pubs:['Полное имя','Имя и первая буква фамилии','Анонимно: только откуда мы знакомы','Не публиковать, только для Татьяны'],
      consent:'Разрешаю Татьяне Котолуп использовать эти данные, чтобы подтвердить мой отзыв и опубликовать его так, как я указал(-а) выше. Согласие можно отозвать в любое время.', privacy:'Конфиденциальность', send:'Отправить отзыв', close:'Закрыть',
      bad:'Выберите оценку, заполните обязательные поля (отзыв от 10 символов) и отметьте согласие.', ok:'Спасибо! Отзыв сохранён. Перед публикацией я подтвержу его с вами по почте.', fail:'Не удалось подтвердить сохранение. Попробуйте ещё раз или', mail:'отправьте отзыв по почте', optional:'необязательно'},
    it: {h:'Recensioni', lead:'Abbiamo lavorato o studiato insieme? Racconta com’è andata.', open:'Lascia una recensione', none:'Nessuna recensione pubblicata per ora. Intanto valuta il lavoro stesso:', demo:'Apri la demo', demos:['Trova le clausole rischiose di un contratto e indica l’articolo di legge esatto.','Grafici dal vivo, calcolo del rischio prima dell’operazione e analisi AI del diario.'], code:'Codice su GitHub',
      policy:'Verifico via email che io e l’autore abbiamo davvero collaborato. Non pago le recensioni, non ne modifico il testo e non nascondo quelle critiche.',
      rating:'La tua valutazione', stars:'su 5', name:'Il tuo nome', email:'Email', emailHint:'Serve solo a confermare la recensione. Non viene pubblicata.', role:'Come ci conosciamo', roles:['Cliente','Datore di lavoro','Collega','Partner di progetto','Corso o studi'],
      work:'Progetto o azienda', text:'La tua recensione', hint:'Che cosa è stato fatto? Cosa è andato bene e cosa si poteva migliorare?', pub:'Come mostrarla sul sito', pubs:['Nome completo','Nome e iniziale del cognome','In forma anonima: solo come ci conosciamo','Non pubblicare, solo per Tetiana'],
      consent:'Acconsento che Tetiana Kotolup usi questi dati per confermare la recensione e pubblicarla come indicato sopra. Posso revocare il consenso in qualsiasi momento.', privacy:'Privacy (EN)', send:'Invia la recensione', close:'Chiudi',
      bad:'Scegli una valutazione, compila i campi obbligatori (recensione di almeno 10 caratteri) e spunta il consenso.', ok:'Grazie! La recensione è salvata. La confermerò con te via email prima di pubblicarla.', fail:'Non è stato possibile confermare il salvataggio. Riprova oppure', mail:'inviala via email', optional:'facoltativo'},
  };
  const DEMOS = [['LegisFlow', 'https://legisflow-ai.vercel.app', 'legisflow'], ['AI Trading Journal', 'https://tetiana-a.github.io/ai-trading-journal/', 'trading-journal']];
  const language = () => { const l = document.documentElement.dataset.lang || document.documentElement.lang; return COPY[l] ? l : 'en'; };
  const stars = n => '★'.repeat(n) + '☆'.repeat(5 - n);

  function publishedCard(r, t) {
    const card = document.createElement('figure');
    card.className = 'rev-card';
    const add = (tag, cls, text) => { const el = document.createElement(tag); el.className = cls; el.textContent = text; card.append(el); return el; };
    const mark = add('div', 'rev-stars', stars(r.rating));
    mark.setAttribute('role', 'img'); mark.setAttribute('aria-label', `${r.rating} ${t.stars}`);
    add('blockquote', '', r.text).lang = r.lang;
    add('figcaption', '', [r.name, t.roles[ROLES.indexOf(r.role)], r.work, r.date].filter(Boolean).join(' · '));
    return card;
  }

  function render() {
    const lang = language(), t = COPY[lang];
    // Texts below are constants from this file; visitor input never reaches innerHTML.
    root.innerHTML = `<div class="wrap">
      <div class="sec-head"><span class="sec-num">08</span><h2 class="sec-title">${t.h}</h2></div>
      <div class="rev-intro"><div><p class="rev-lead">${t.lead}</p><p class="rev-policy">${t.policy}</p></div>
        <button type="button" class="rev-btn" data-open aria-haspopup="dialog">${t.open}</button></div>
      ${PUBLISHED.length ? '' : `<p class="rev-none">${t.none}</p>`}
      <div class="rev-list">${PUBLISHED.length ? '' : DEMOS.map(([name, url, img], i) => `<a class="rev-card rev-demo" href="${url}" target="_blank" rel="noopener"><img src="/img/cards/${img}.webp?v=2" alt="" loading="lazy"><b>${name}</b><span>${t.demos[i]}</span><em>${t.demo} ↗</em></a>`).join('')}</div>
      ${PUBLISHED.length ? '' : `<p class="rev-code"><a href="https://github.com/tetiana-a" target="_blank" rel="noopener">${t.code} ↗</a></p>`}</div>
      <dialog class="rev-dialog" aria-labelledby="rev-title"><form novalidate>
        <header><h3 id="rev-title">${t.open}</h3><button type="button" class="rev-x" data-close aria-label="${t.close}">×</button></header>
        <div class="rev-body">
          <fieldset class="rev-rate"><legend>${t.rating}</legend>${[1,2,3,4,5].map(n => `<label><input type="radio" name="rating" value="${n}" required aria-label="${n} ${t.stars}"><span aria-hidden="true">★</span></label>`).join('')}</fieldset>
          <label>${t.name}<input name="name" autocomplete="name" required maxlength="80"></label>
          <label>${t.email}<input name="email" type="email" autocomplete="email" required maxlength="254" aria-describedby="rev-email"><small id="rev-email">${t.emailHint}</small></label>
          <label>${t.role}<select name="role">${ROLES.map((r, i) => `<option value="${r}">${t.roles[i]}</option>`).join('')}</select></label>
          <label>${t.work} (${t.optional})<input name="work" autocomplete="organization" maxlength="80"></label>
          <label class="wide">${t.text}<textarea name="text" rows="5" required minlength="10" maxlength="900" placeholder="${t.hint}"></textarea></label>
          <fieldset class="wide rev-pub"><legend>${t.pub}</legend>${['full','initial','anonymous','private'].map((v, i) => `<label><input type="radio" name="publish" value="${v}" required><span>${t.pubs[i]}</span></label>`).join('')}</fieldset>
          <input name="website" tabindex="-1" autocomplete="off" hidden>
          <label class="wide rev-consent"><input type="checkbox" name="consent" required><span>${t.consent} <a href="/legal/${lang === 'it' ? 'en' : lang}/#privacy" target="_blank" rel="noopener">${t.privacy}</a></span></label>
        </div>
        <div class="rev-foot"><p role="status" aria-live="polite"></p><button type="submit" class="rev-btn">${t.send}</button></div>
      </form></dialog>`;
    const list = root.querySelector('.rev-list');
    PUBLISHED.forEach(r => list.append(publishedCard(r, t)));

    const dialog = root.querySelector('dialog'), form = root.querySelector('form'), status = form.querySelector('[role=status]'), submit = form.querySelector('[type=submit]');
    let id = null, busy = false;
    root.querySelector('[data-open]').onclick = () => { status.textContent = ''; dialog.showModal(); };
    root.querySelector('[data-close]').onclick = () => dialog.close();
    dialog.addEventListener('close', () => { if (location.hash === '#review') history.replaceState(null, '', location.pathname + location.search); });
    form.addEventListener('input', () => { id = null; status.textContent = ''; });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (busy) return;
      const v = Object.fromEntries(new FormData(form));
      if (v.website) return;
      // The same address rule as the server, so a visitor never gets an unexplained refusal.
      if (!form.checkValidity() || !v.name.trim() || v.text.trim().length < 10 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) {
        status.textContent = t.bad; form.querySelector('input:invalid,textarea:invalid')?.focus(); return;
      }
      // The enquiry server has no review fields: they travel as the first line of the message.
      const message = `[REVIEW ${v.rating}/5] publish=${v.publish} role=${v.role} work=${v.work.trim() || '-'}\n\n${v.text.trim()}`;
      busy = submit.disabled = true; status.textContent = '…';
      try {
        const requestId = id ||= crypto.randomUUID();
        const response = await fetch(API, {method:'POST', referrerPolicy:'no-referrer', headers:{'Content-Type':'application/json'}, signal:AbortSignal.timeout(20000),
          body:JSON.stringify({name:v.name, email:v.email, message, lang, requestId, consent:true})});
        const result = await response.json();
        if (!response.ok || result.saved !== true || result.requestId !== requestId) throw Error();
        form.reset(); id = null; status.textContent = t.ok;
      } catch {
        const a = document.createElement('a');
        a.href = `mailto:${MAIL}?subject=${encodeURIComponent(t.h)}&body=${encodeURIComponent(`${message}\r\n\r\n${v.name}`)}`;
        a.textContent = t.mail;
        status.replaceChildren(t.fail + ' ', a, '.');
      } finally { busy = submit.disabled = false; }
    });
  }
  const openFromLink = () => { const d = root.querySelector('dialog'); if (location.hash === '#review' && !d.open) d.showModal(); };
  render(); openFromLink();
  addEventListener('hashchange', openFromLink);
  let shown = language();
  new MutationObserver(() => { if (language() !== shown) { shown = language(); render(); openFromLink(); } }).observe(document.documentElement, {attributes:true, attributeFilter:['data-lang']});
})();
