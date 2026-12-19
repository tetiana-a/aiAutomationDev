(() => {
  const panel=document.querySelector('#contact .contact-panel');
  if(!panel || panel.querySelector('form')) return;
  const lang=document.documentElement.lang;
  const copy={
    uk:['Ваше ім’я','Електронна пошта','Що потрібно автоматизувати?','Наприклад, заявки з пошти мають потрапляти у CRM.','Дозволяю Тетяні Котолуп використати ці дані для відповіді на запит. Не додавайте паролі чи конфіденційні дані.','Надіслати заявку','Підготувати лист','Зараз доступна заявка поштою. Надішліть лист у поштовому застосунку.','Дякую! Заявку збережено. Відповім на вказану пошту.','Не вдалося підтвердити збереження. Можна повторити спробу або написати напряму.','Перевірте ім’я, email, опис (від 10 символів) і згоду.','Запит щодо автоматизації','Якщо пошта не відкрилася, скопіюйте текст і напишіть на адресу нижче.'],
    cs:['Vaše jméno','E-mail','Co potřebujete automatizovat?','Například přenos poptávek z e-mailu do CRM.','Souhlasím, aby Tetiana Kotolup použila tyto údaje k odpovědi na mou poptávku. Nevkládejte hesla ani důvěrné údaje.','Odeslat poptávku','Připravit e-mail','Poptávku nyní můžete poslat e-mailem. Zprávu odešlete v e-mailové aplikaci.','Děkuji! Poptávka je uložená. Odpovím na uvedený e-mail.','Uložení se nepodařilo potvrdit. Zkuste to znovu nebo mi napište přímo.','Zkontrolujte jméno, e-mail, popis (alespoň 10 znaků) a souhlas.','Poptávka automatizace','Pokud se aplikace neotevřela, zkopírujte text a napište na adresu níže.'],
    en:['Your name','Email','What would you like to automate?','For example, send email enquiries to our CRM.','I agree that Tetiana Kotolup may use these details to respond to my enquiry. Do not include passwords or confidential data.','Send enquiry','Prepare email','Email enquiries are available now. Send the draft in your email app.','Thank you! Your enquiry is saved. I’ll reply to the email address you entered.','I couldn’t confirm receipt. Retry or contact me directly.','Check your name, email, description (at least 10 characters) and consent.','Automation enquiry','If your email app did not open, copy the text and email the address below.'],
    ru:['Ваше имя','Электронная почта','Что нужно автоматизировать?','Например, передавать заявки из почты в CRM.','Разрешаю Татьяне Котолуп использовать эти данные для ответа на запрос. Не добавляйте пароли или конфиденциальные данные.','Отправить заявку','Подготовить письмо','Сейчас можно оставить заявку по почте. Отправьте письмо в почтовом приложении.','Спасибо! Заявка сохранена. Отвечу на указанную почту.','Не удалось подтвердить сохранение. Попробуйте ещё раз или напишите напрямую.','Проверьте имя, email, описание (от 10 символов) и согласие.','Запрос по автоматизации','Если почта не открылась, скопируйте текст и напишите на адрес ниже.']
  }[lang];
  if(!copy)return;
  const [name,email,task,hint,permission,send,draft,offline,done,error,invalid,subject,manual]=copy;
  const form=document.createElement('form');
  form.className='enquiry';
  form.noValidate=true;
  form.innerHTML=`<label>${name}<input name="name" autocomplete="name" required maxlength="80"></label>
    <label>${email}<input name="email" type="email" autocomplete="email" required maxlength="254"></label>
    <label class="wide">${task}<textarea name="message" rows="4" required minlength="10" maxlength="1200" placeholder="${hint}"></textarea></label>
    <input name="website" tabindex="-1" autocomplete="off" hidden>
    <label class="wide permission"><input name="consent" type="checkbox" required><span>${permission}</span></label>
    <div class="wide"><button class="button primary" type="submit"></button><p role="status" aria-live="polite"></p></div>`;
  const button=form.querySelector('button'),status=form.querySelector('[role=status]');
  const api='https://portfolio-enquiries.kotolup24.workers.dev/';
  let ready=false,busy=false,id=null;
  button.textContent=draft;
  status.textContent=offline;
  form.addEventListener('input',()=>{id=null;if(checking)return;status.textContent=ready?'':offline});
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if(busy || checking)return;
    const value=Object.fromEntries(new FormData(form));
    if(value.website)return;
    if(!form.checkValidity()||!value.name.trim()||value.message.trim().length<10||!value.email.includes('@')||!value.email.split('@')[1].includes('.')){
      status.textContent=invalid;
      form.querySelector(':invalid')?.focus();return;
    }
    if(!ready){
      status.textContent=manual;
      location.href='mailto:tetiana.kotolup.global@gmail.com?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(value.message+'\r\n\r\n'+value.name+' · '+value.email);
      return;
    }
    busy=true;button.disabled=true;
    id ||= crypto.randomUUID();
    const requestId=id;
    const fields=form.querySelectorAll('input,textarea');
    fields.forEach(x=>x.disabled=true);
    status.textContent='…';
    try{
      const response=await fetch(api,{referrerPolicy:'no-referrer',method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(20000),body:JSON.stringify({...value,lang,requestId,consent:true})});
      const result=await response.json();
      if(!response.ok||result.saved!==true||result.requestId!==requestId)throw Error();
      form.reset();id=null;ready=false;button.textContent=draft;
      status.textContent=done+' #'+requestId.slice(0,8);
      if(result.created)document.dispatchEvent(new Event('portfolio:saved'));
    }catch{status.textContent=error}
    finally{busy=false;button.disabled=false;fields.forEach(x=>x.disabled=false)}
  });
  panel.querySelector('.actions').before(form);
  const checkingText={"ru":"Проверяю доступность прямой отправки…","uk":"Перевіряю доступність прямого надсилання…","en":"Checking direct submission…","cs":"Ověřuji možnost přímého odeslání…"}[lang];
  const consent=form.elements.namedItem('consent');
  let checking=false,epoch=0;
  async function checkDelivery(){
    const current=++epoch;
    ready=false;
    checking=false;
    button.disabled=false;
    button.textContent=draft;
    status.textContent=offline;
    if(!consent.checked || !window.crypto?.randomUUID || !window.AbortSignal?.timeout)return;
    checking=true;
    button.disabled=true;
    status.textContent=checkingText;
    try {
      const r=await fetch(api,{signal:AbortSignal.timeout(4500),credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'});
      const info=r.ok?await r.json():null;
      if(current===epoch && consent.checked && info?.ready===true)ready=true;
    } catch { /* The visitor can still send an email draft. */ }
    finally {
      if(current===epoch){
        checking=false;
        button.disabled=false;
        button.textContent=ready?send:draft;
        status.textContent=ready?'':offline;
      }
    }
  }
  consent.addEventListener('change',checkDelivery);
})();