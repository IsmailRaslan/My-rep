import { readFileSync } from 'node:fs';
import { site, prices } from './content/site.mjs';
const legal = JSON.parse(readFileSync(new URL('./content/legal.json', import.meta.url), 'utf8'));

/* ---------- helpers ---------- */
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ICONS = {
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', minus: '<path d="M6 12h12"/>', next: '<path d="m9 5 7 7-7 7"/>', prev: '<path d="m15 5-7 7 7 7"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  camera: '<path d="M4 8h3.500L9 5.500h6L16.5 8H20v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  chat: '<path d="M4 5h16v11H10l-5 4v-4H4z"/>', drop: '<path d="M12 3.500s6 6.3 6 10.500a6 6 0 0 1-12 0c0-4.2 6-10.5 6-10.500z"/>',
  chart: '<path d="M5 20V11M12 20V4M19 20v-6"/>', video: '<path d="M3 6.500h12v11H3zM15 11l6-3.500v9L15 13z"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', close: '<path d="m6 6 12 12M18 6 6 18"/>', mail: '<path d="M3.5 6h17v12h-17zM3.5 7l8.5 6.500L20.5 7"/>',
};
const icon = (n, flip) => `<svg class="i${flip ? ' flip' : ''}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;
const MARK = '<svg class="mark" viewBox="120 60 113.2 127" aria-hidden="true"><path d="M157.5 171.2 175 66.400a5.5 5.5 0 0 0-9.8-3l-43.3 97.100a19.2 19.2 0 1 0 35.6 10.700zM231.6 160.5 188.3 63.400a5.5 5.5 0 0 0-9.9 3l17.6 104.800a19.2 19.2 0 1 0 35.6-10.700z"/></svg>';
const year = 2026;

/** Per-page context: links, prices, escaped translations. */
function context(lang, t) {
  const c = { lang, ar: lang === 'ar', raw: t };
  c.t = (k, v) => esc(t(k, v));
  c.link = p => `/${lang}${p}`;
  c.signUp = `/web/${lang}/sign-up`;
  c.signIn = `/web/${lang}/sign-in`;
  c.sar = n => { const s = n.toLocaleString('en-US'); return lang === 'ar' ? `\u200f${s} ر.س.\u200f` : `SAR ${s}`; };
  c.price = n => { const s = `<b>${n.toLocaleString('en-US')}</b>`; return lang === 'ar' ? `${s} <span>ر.س.</span>` : `<span>SAR</span> ${s}`; };
  c.val = o => esc(o?.[lang] ?? o);
  /** Copy of the form "Lead: rest", with the lead set in bold. */
  c.lead = k => { const s = t(k), i = s.indexOf(':'); return `<b>${esc(s.slice(0, i + 1))}</b>${esc(s.slice(i + 1))}`; };
  /** "Term: explanation" as a definition-list entry. */
  c.pair = k => { const [dt, ...dd] = t(k).split(':'), x = dd.join(':').trim(); return `<div><dt>${esc(dt)}</dt><dd>${esc(x[0].toUpperCase() + x.slice(1))}</dd></div>`; };
  /** Copy that names a page inside a sentence, with that name linked. */
  c.linked = (k, name, href) => c.t(k).replace(c.t(name), m => `<a href="${href}">${m}</a>`);
  c.ai = '<span class="ai">AI</span>';
  c.more = (href, k) => `<a class="more" href="${href}">${c.t(k)}${icon('next', true)}</a>`;
  c.start = (k = 'Create your account', cls = '') => `<a class="btn ${cls}" data-signup href="${c.signUp}">${c.t(k)}</a>`;
  return c;
}

/* ---------- the dial ---------- */
const STEPS = [
  ['step-record.svg', 'Your medical record', 'You create it and accept the consents. You…'],
  ['step-questions.svg', 'A few short health questions', 'Before you pay.'],
  ['step-payment.svg', 'Payment', 'Monthly, or 3 or 6 months paid once. Your…'],
  ['step-answers.svg', 'The full health questions', 'Your doctor reads your answers before the visit.'],
  ['care-assessment.webp', 'A blood test at home', 'Drawn at home by our contracted laboratory.'],
  ['care-review.webp', 'A video consultation with your doctor', 'In the Ahsan app or on the website.'],
  ['step-report.svg', 'Your two-page report', 'The WAZNK Consult Report.'],
  ['care-mpm.webp', 'Your next steps', 'Your Medical Program Manager helps you with…'],
];
const ticks = (every, not, r1, r2) => {
  let d = '';
  for (let i = 0; i < 160; i++) {
    if (i % every || (not && i % not === 0)) continue;
    const a = (i / 160) * 2 * Math.PI, s = Math.sin(a), k = -Math.cos(a);
    d += `M${(500 + r1 * s).toFixed(1)} ${(500 + r1 * k).toFixed(1)}L${(500 + r2 * s).toFixed(1)} ${(500 + r2 * k).toFixed(1)}`;
  }
  return d;
};
const DIAL = `<path class="t1" d="${ticks(1, 5, 482, 462)}"/><path class="t2" d="${ticks(5, 20, 482, 448)}"/><path class="t3" d="${ticks(20, 0, 482, 432)}"/>`;
const dial = (eager) => `
<div class="dial" data-dial>
  <svg viewBox="0 0 1000 1000" aria-hidden="true">
    <circle class="face" cx="500" cy="500" r="494"/>
    <g class="turn">${DIAL}${STEPS.map((_, i) => `<g class="stop${i ? '' : ' on'}" style="--i:${i}"><text x="500" y="112">${i + 1}</text></g>`).join('')}</g>
    <path class="needle" d="M495 70 477-34a23 23 0 1 1 46 0L505 70a5 5 0 0 1-10 0z"/>
  </svg>
  <div class="scenes">${STEPS.map(([img], i) => `<img src="/assets/img/${img}" alt="" width="600" height="600" class="${i ? '' : 'on'}"${i || !eager ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async">`).join('')}</div>
</div>`;

/* ---------- shared blocks ---------- */
const memberships = (c, h = 'h3') => `
<div class="pair">
  <article class="plan care">
    <${h} dir="ltr">WAZNK CARE</${h}>
    <p class="big">${c.t('Your goals, habits and tests in one place, for your doctor and Medical Program Manager.')}</p>
    <p class="price">${c.price(prices.care[1])} <span>${c.t('a month')}</span></p>
    <p class="fine">${c.t('from SAR 399 a month on a 6-month term')}</p>
    <ul class="ticks">
      <li>${icon('check')}${c.t('Your initial assessment: a blood test drawn at home…')}</li>
      <li>${icon('check')}${c.t('Then ongoing care from your doctor, with one consultation a month.')}</li>
      <li>${icon('check')}${c.t('Ongoing support from your Medical Program Manager, between visits.')}</li>
      <li>${icon('check')}${c.t('Every WAZNK360 feature.')}</li>
    </ul>
    <p class="acts">${c.start('See if WAZNK CARE suits you')}${c.more(c.link('/how-it-works'), 'How WAZNK CARE works')}</p>
  </article>
  <article class="plan app">
    <${h} dir="ltr">WAZNK360</${h}>
    <p class="big">${c.t('Your habits, every day')}</p>
    <p class="price">${c.price(prices.app.month)} <span>${c.t('a month')}</span></p>
    <p class="fine">${c.t('Or SAR 399 a year, paid up front.')}</p>
    <ul class="ticks">
      <li>${icon('check')}${c.t('Photo food log')} ${c.ai}</li>
      <li>${icon('check')}${c.t('Food assistant')} ${c.ai}</li>
      <li>${icon('check')}${c.t('Weight, water and movement')}</li>
      <li>${icon('check')}${c.t('Weekly and monthly reports')}</li>
    </ul>
    <p class="acts">${c.start('Create your account', 'line')}${c.more(c.link('/waznk'), 'About WAZNK360')}</p>
  </article>
</div>`;

const week = n => `<i class="wk" aria-hidden="true">${[...Array(7)].map((_, i) => `<b${i < n ? ' class="y"' : ''}></b>`).join('')}</i>`;
const DEMO = [
  ['camera', 'Photo food log', 'Photograph your meal or search for a food, and adjust the amounts.', true, c => `
    <p class="h">${c.t('Lunch')}</p><img src="/assets/img/habit-photo.webp" alt="" width="706" height="530" loading="lazy">
    <ul>${[['Chicken kabsa', '1 plate'], ['Green salad', '1 bowl'], ['Dates', '3 pieces']].map(([a, b]) => `<li><span>${c.t(a)}</span><em>${c.t(b)}</em></li>`).join('')}</ul>
    <p>${c.t('Check the amounts, then save.')}</p><span class="fake">${c.t('Save')}</span>`],
  ['chat', 'Food assistant', 'Food and recipe questions only. It does not give medical advice.', true, c => `
    <p class="h">${c.t('Food assistant')} ${c.ai}</p>
    ${['What can I cook with lentils and tomatoes?', 'Lentil soup works well. Cook the lentils with chopped tomato, onion and cumin.', 'How long does it take?', 'About 30 minutes on a medium heat.'].map((m, i) => `<p class="msg ${i % 2 ? 'them' : 'me'}">${c.t(m)}</p>`).join('')}`],
  ['drop', 'Weight, water and movement', 'Every day, from your phone.', false, c => `
    <p class="h">${c.t('Today')}</p>
    <ul class="rows">${[['Weight', c.t('Logged'), 6], ['Water', c.t('6 cups'), 5], ['Steps', '7,240', 6], ['Sleep', c.t('7 h 20 min'), 4]].map(([a, b, n]) => `<li><span>${c.t(a)}</span><em>${b}</em>${week(n)}</li>`).join('')}</ul>`],
  ['chart', 'Weekly and monthly reports', 'Your week and month at a glance.', false, c => `
    <p class="h">${c.t('Your week')}</p>
    <div class="bars" aria-hidden="true">${[62, 80, 45, 90, 74, 58, 84].map(h => `<i style="block-size:${h}%"></i>`).join('')}</div>
    <ul><li><span>${c.t('Meals logged')}</span><em>18</em></li><li><span>${c.t('Days you moved')}</span><em>${c.t('5 of 7')}</em></li></ul>`],
];
const demo = c => `
<div class="demo" data-tabs>
  <div class="tabs" role="tablist" aria-orientation="vertical" aria-label="WAZNK360">
    ${DEMO.map(([ic, h, p, ai], i) => `<button role="tab" id="tab-${i}" aria-controls="scr-${i}" aria-selected="${!i}"${i ? ' tabindex="-1"' : ''}>${icon(ic)}<span><b>${c.t(h)}${ai ? ' ' + c.ai : ''}</b><small>${c.t(p)}</small></span></button>`).join('')}
  </div>
  <figure>
    <div class="phone">${DEMO.map(([, , , , f], i) => `<div class="scr" role="tabpanel" id="scr-${i}" aria-labelledby="tab-${i}"${i ? ' hidden' : ''}>${f(c)}</div>`).join('')}</div>
    <figcaption>${c.t('Example screens')}</figcaption>
  </figure>
</div>`;

const chooser = c => {
  const opt = (go, k) => `<button type="button" data-go="${go}">${c.t(k)}</button>`;
  const end = (id, h, p, act) => `<div data-q="${id}" hidden><h3 tabindex="-1">${c.t(h)}</h3><p>${c.t(p)}</p><p class="acts">${act}<button type="button" class="more" data-go="need">${c.t('Start again')}</button></p></div>`;
  return `
<div class="choose" data-choose>
  <div><h2>${c.t('Which membership fits you?')}</h2><p>${c.t('Two quick questions. Your answers stay on this page.')}</p></div>
  <div class="qs">
    <div data-q="need"><h3 tabindex="-1">${c.t('What would you like help with?')}</h3><div class="opts">${opt('app', 'Logging my food and following my habits')}${opt('age', 'Medical care for my weight, with a doctor')}</div></div>
    <div data-q="age" hidden><h3 tabindex="-1">${c.t('Are you 18 or over?')}</h3><div class="opts two">${opt('care', 'Yes')}${opt('young', 'No')}</div></div>
    ${end('app', 'WAZNK360 covers this', 'You can move to WAZNK CARE later if you want a doctor’s care.', c.start('Create your account'))}
    ${end('care', 'Look at WAZNK CARE', 'After your initial assessment, your doctor decides whether the care is right for you.', c.start('See if WAZNK CARE suits you'))}
    ${end('young', 'WAZNK CARE is for adults', 'Medical services are for adults aged 18 and over. WAZNK360 has no medical service and is open to you.', c.start('Create your account'))}
  </div>
</div>`;
};

const FAQ = [
  ['App', [['Who can use medical services?', 'Medical services, including WAZNK CARE and…'], ['Is the food assistant a doctor?', 'No. The food assistant is AI…'], ['Can I use Waznk from the website?', 'Yes. Sign in with the same account from your browser: your food log…'], ['How does the app estimate my food from a photo?', 'You photograph your meal and the app suggests…']]],
  ['Consultation', [['Will I get medicine after the consultation?', 'Not necessarily. The doctor assesses…'], ['Where do I join the video visit?', 'In the Ahsan app or on the website, signed in…'], ['How is my identity checked?', 'You confirm that your details are true, and bring…'], ['Are tests included in the price?', 'In WAZNK CARE, the tests in your initial assessment are included, and so…']]],
  ['Prices and payment', [['How much does the app cost?', 'WAZNK360 is SAR 49 a month or SAR 399 a year. WAZNK CARE, which…'], ['When can I get a refund?', 'Within 7 days of buying, if you have not used the service, we refund that payment in full, once per person.…']]],
  ['Privacy', [['Where is my medical record kept?', 'Your medical record is kept by the licensed…'], ['How do I delete my account?', 'From your account, in the app or on the website.…']]],
];
const qa = (c, [q, a], open) => `<details${open ? ' open' : ''}><summary>${c.t(q)}</summary><p>${c.t(a)}</p></details>`;

const getApp = c => `
<section class="band get"><div class="wrap">
  <div><h2>${c.t('Get the Ahsan app')}</h2><p>${c.t('Or use Ahsan in your browser with the same account.')}</p></div>
  <p class="acts"><a class="btn light" href="${site.stores.apple}">App Store</a><a class="btn light" href="${site.stores.google}">Google Play</a></p>
</div></section>`;

const head = (c, h, p, extra = '') => `<header class="top"><div class="wrap"><h1>${c.t(h)}</h1>${p ? `<p class="lede">${c.t(p)}</p>` : ''}${extra}</div></header>`;
const riyadh = c => `<p class="place">${icon('pin')}${c.t('Available in Riyadh for now')}</p>`;

/* ---------- pages ---------- */
const home = c => `
<section class="hero"><div class="wrap">
  <div class="say">
    <h1>${c.t('Weight care, led by your doctor.')}</h1>
    <p class="lede">${c.t('A consultant who knows your tests and your habits, a Medical Program Manager between visits, and one app that keeps it together.')}</p>
    <p class="acts">${c.start('See if WAZNK CARE suits you', 'light')}${c.more(c.link('/pricing'), 'See pricing')}</p>
    ${riyadh(c)}
  </div>
  ${dial(true)}
  <div class="read">
    <h2>${c.t('Your initial assessment, in eight steps')}</h2>
    <ol>${STEPS.map(([, h, p], i) => `<li class="${i ? '' : 'on'}"><small>${c.t('Step {n} of 8', { n: i + 1 })}</small><b>${c.t(h)}</b><span>${c.t(p)}</span></li>`).join('')}</ol>
    <div class="nav"><button type="button" data-turn="-1" aria-label="${c.t('Previous step')}">${icon('prev', true)}</button><button type="button" data-turn="1" aria-label="${c.t('Next step')}">${icon('next', true)}</button></div>
  </div>
</div></section>

<section class="band"><div class="wrap">
  <h2>${c.t('Choose how much support you want')}</h2>
  ${memberships(c)}
  <p class="fine after">${c.t('All prices include VAT.')} ${c.t('WAZNK CARE is for adults aged 18 and over.')}</p>
</div></section>

<section class="band white"><div class="wrap">
  <h2>${c.t('After the assessment, care every month')}</h2>
  <div class="month">
    <figure><img src="/assets/img/care-review.webp" alt="" width="706" height="530" loading="lazy"><figcaption><h3>${c.t('One consultation a month')}</h3><p>${c.t('One consultation a month with your doctor, by video…')}</p></figcaption></figure>
    <figure><img src="/assets/img/care-mpm.webp" alt="" width="706" height="530" loading="lazy"><figcaption><h3>${c.t('Someone to ask between visits')}</h3><p>${c.t('Your Medical Program Manager, in the app through…')}</p></figcaption></figure>
    <figure><img src="/assets/img/care-progress.webp" alt="" width="706" height="530" loading="lazy"><figcaption><h3>${c.t('Your progress in one place')}</h3><p>${c.t('Weight, water and movement, in weekly and monthly reports your doctor can discuss with you.')}</p></figcaption></figure>
  </div>
</div></section>

<section class="band sand"><div class="wrap">
  <h2>${c.t('Your habits, every day')}</h2>
  <p class="lede">${c.t('An app where you log your food and follow your progress, from your phone or from our website.')}</p>
  ${demo(c)}
</div></section>

<section class="band tint"><div class="wrap">${chooser(c)}</div></section>

<section class="band"><div class="wrap split">
  <div>
    <h2>${c.t('What to know before you start')}</h2>
    <dl class="know">
      <div><dt>${c.t('Will I get medicine after the consultation?')}</dt><dd>${c.t('Not necessarily. The doctor assesses…')}</dd></div>
      ${['Medicines: sold separately, from a pharmacy…', 'Emergencies: Waznk is not for emergencies.…'].map(c.pair).join('')}
    </dl>
  </div>
  <div>
    <h2>${c.t('Common questions')}</h2>
    ${qa(c, FAQ[1][1][3])}${qa(c, FAQ[2][1][1])}${qa(c, FAQ[1][1][2])}${qa(c, FAQ[3][1][0])}
    <p class="acts">${c.more(c.link('/faq'), 'All questions')}</p>
  </div>
</div></section>
${getApp(c)}`;

const TESTS = 'Tests: in WAZNK CARE, the tests in your…';
const waznk = c => `
${head(c, 'Waznk', 'An app where you log your food and follow your progress, from your phone or from our website. Waznk…', `<p class="acts">${c.start('Create your account', 'light')}${c.more(c.link('/how-it-works'), 'How Waznk works')}</p>`)}
<section class="band sand"><div class="wrap">
  <h2 dir="ltr" class="start">WAZNK360</h2>
  <p class="price">${c.price(prices.app.month)} <span>${c.t('a month')}</span></p>
  <p class="fine">${c.t('Or SAR 399 a year, paid up front. Renews…')}</p>
  ${demo(c)}
  <div class="cols two">
    <div><h3>${c.t('AI nutrition plan')} ${c.ai}</h3><p>${c.t('Built by AI from a fixed library…')}</p></div>
    <div><h3>${c.t('Progress')}</h3><p>${c.t('Weight, water and movement, with steps, sleep…')}</p></div>
  </div>
</div></section>
<section class="band white"><div class="wrap split">
  <div><h2 dir="ltr" class="start">WAZNK CARE</h2><p class="price">${c.price(prices.care[1])} <span>${c.t('a month')}</span></p>
    <p>${c.t('WAZNK CARE is medical weight care by telehealth, for adults aged 18 and over. It includes WAZNK360.')}</p>
    <p class="acts">${c.start('See if WAZNK CARE suits you')}${c.more(c.link('/pricing'), 'Pricing in detail')}</p>
    <p class="fine">${c.t('For adults aged 18 and over; you need a medical record.…')}</p></div>
  <div><h3>${c.t('Every month:')}</h3><ul class="ticks">
    <li>${icon('check')}${c.t('One video consultation with a consultant…')}</li>
    <li>${icon('check')}${c.t('Your Medical Program Manager, in the app through…')}</li>
    <li>${icon('check')}${c.t('Everything in WAZNK360.')}</li></ul>
    <p>${c.t('One consultation a month; an unused one…')}</p></div>
</div></section>
<section class="band"><div class="wrap split">
  <div><h2>${c.t('Everything in the app is on the website too')}</h2><p>${c.t('Sign in with the same account from your browser:')}</p>
    <ul class="ticks">${['Food log and food assistant', 'Log and progress', 'Booking the visit and joining it by video', 'Documents and results', '“I have a question” to the Medical Program Manager', 'Subscription and payments'].map(k => `<li>${icon('check')}${c.t(k)}</li>`).join('')}</ul></div>
  <div><h2>${c.t('What Waznk does not include')}</h2><ul class="nots">${[TESTS, 'Medicines: sold separately, from a pharmacy…', 'Emergencies: Waznk is not for emergencies.…'].map(k => `<li>${icon('minus')}<span>${c.lead(k)}</span></li>`).join('')}</ul></div>
</div></section>
<section class="band tint"><div class="wrap">${chooser(c)}</div></section>`;

const how = c => `
${head(c, 'How it works', 'Start with WAZNK360, in the app or on our website. When you want…')}
<section class="band"><div class="wrap split">
  <h2>${c.t('Start with WAZNK360')}</h2>
  <div><p class="big">${c.t('Create your account with your name, email…')}</p><p class="fine">${c.t('Prices include VAT. WAZNK360 on its own…')}</p><p class="acts">${c.start()}</p></div>
</div></section>
<section class="band deep walk"><div class="wrap">
  <div class="intro"><h2>${c.t('WAZNK CARE: your initial assessment')}</h2><p class="lede">${c.t("When you want a doctor's care…")}</p></div>
  <div class="stick">${dial(false)}</div>
  <ol class="steps" data-steps>${STEPS.map(([img, h, p], i) => `<li><img src="/assets/img/${img}" alt="" width="600" height="600" loading="lazy"><small>${c.t('Step {n} of 8', { n: i + 1 })}</small><h3>${c.t(h)}</h3><p>${c.t(p)}</p></li>`).join('')}</ol>
  <p class="big end">${c.t('After your initial assessment, your doctor recommends the care that is right for you.')}</p>
</div></section>
<section class="band white"><div class="wrap split">
  <h2>${c.t('Care, month by month')}</h2>
  <div><p class="big">${c.t('One consultation a month with your doctor, by video…')}</p><p>${c.t('Book a time, or join the queue instead…')}</p><p>${c.t('Between consultations, you reach your…')}</p>
    <p class="acts">${c.more(c.link('/legal/refund-policy'), 'Cancellation and refund policy')}</p></div>
</div></section>
<section class="band"><div class="wrap split">
  <h2>${c.t('Medicines and tests')}</h2>
  <ul class="nots"><li>${icon('minus')}<span>${c.lead('Medicines: from a pharmacy, under its own terms.')}</span></li><li>${icon('check')}<span>${c.lead('Laboratory tests: in WAZNK CARE, the…')}</span></li></ul>
</div><div class="wrap"><p class="alert">${c.t('We do not provide emergency care. In an emergency, call 997…')}</p><p class="acts">${c.start()}${c.more(c.link('/pricing'), 'Pricing in detail')}</p></div></section>`;

const pricing = c => {
  const term = (m, label) => `<label><input type="radio" name="term" value="${m}"${m === 1 ? ' checked' : ''}><span>${c.t(label)}</span></label>`;
  const line = m => {
    const total = prices.care[m], per = total / m;
    const note = m === 1 ? c.t('Renews each month until you cancel') : c.t('{total} paid once. SAR {save} less than paying monthly.', { total: c.sar(total), save: (prices.care[1] * m - total).toLocaleString('en-US') });
    return `<div data-term="${m}"${m === 1 ? '' : ' hidden'}><p class="price">${c.price(per)} <span>${c.t('a month')}</span></p><p class="fine">${note}</p></div>`;
  };
  const yes = `${icon('check')}<span>${c.t('Included')}</span>`, no = `${icon('minus')}<span>${c.t('Not included')}</span>`;
  const row = (h, a, b) => `<tr><th scope="row">${h}</th><td>${a}</td><td>${b}</td></tr>`;
  const terms = [
    ['Age', ['WAZNK CARE is for adults aged 18 and over.']],
    ['3- and 6-month terms', ['Paid once, up front. If you leave before the term ends, nothing is refunded. The 7-day refund still applies. If your care stops for a medical reason, the unused months are refunded. A term never renews or charges again; we remind you before it ends.']],
    ['The 7-day refund', ['Within 7 days of buying, if you have not used the service, we refund that payment in full. This…']],
    ['Cancelling', ['Monthly memberships: cancel at any time…']],
    ['Changing your membership', ['From WAZNK360 to WAZNK CARE, you pay…', 'Moving down on a monthly membership…']],
    ['Time away', ['Monthly memberships and WAZNK360 cannot be paused…']],
    ['After your initial assessment', ['If your doctor finds the care right for you…']],
  ];
  return `
${head(c, 'Pricing', 'Two memberships: WAZNK CARE, which includes WAZNK360…', riyadh(c))}
<section class="band"><div class="wrap">
  <div class="pair">
    <article class="plan care" data-terms>
      <h2 dir="ltr">WAZNK CARE</h2><p class="big">${c.t('Weight care, led by your doctor.')}</p>
      <fieldset class="seg"><legend>${c.t('How would you like to pay for WAZNK CARE?')}</legend>${term(1, 'Monthly')}${term(3, '3 months')}${term(6, '6 months')}</fieldset>
      <div class="quote" aria-live="polite">${line(1)}${line(3)}${line(6)}</div>
      <ul class="ticks">${['Your initial assessment: a blood test drawn at home…', 'Then ongoing care from your doctor, with one consultation a month.', 'Ongoing support from your Medical Program Manager, between visits.', 'Every WAZNK360 feature.'].map(k => `<li>${icon('check')}${c.t(k)}</li>`).join('')}</ul>
      <p class="acts">${c.start('See if WAZNK CARE suits you')}${c.more(c.link('/how-it-works'), 'How WAZNK CARE works')}</p>
      <p class="fine">${c.lead('How you buy it: by card on our payment page.…')}</p>
      <p class="fine">${c.t('Your membership starts on the day you buy it, with…')}</p>
    </article>
    <article class="plan app">
      <h2 dir="ltr">WAZNK360</h2><p class="big">${c.t('Your habits, every day')}</p>
      <p class="price">${c.price(prices.app.month)} <span>${c.t('a month')}</span></p><p class="fine">${c.t('Or SAR 399 a year, paid up front.')}</p>
      <ul class="ticks">${['Food logging', 'Insights', 'Weight and habit tracking', 'Reports', 'Connected apps'].map((k, i) => `<li>${icon('check')}${c.t(k)}${i ? '' : ' ' + c.ai}</li>`).join('')}</ul>
      <p class="acts">${c.start('Create your account', 'line')}</p>
      <p class="fine">${c.lead('How you buy it: in the app, through…')}</p>
    </article>
  </div>
</div></section>
<section class="band white"><div class="wrap">
  <h2>${c.t('The two memberships side by side')}</h2>
  <table class="vs"><thead><tr><th scope="col">${c.t('Feature')}</th><th scope="col"><bdi>WAZNK CARE</bdi></th><th scope="col"><bdi>WAZNK360</bdi></th></tr></thead><tbody>
    ${row(c.t('Photo food log'), yes, yes)}${row(c.t('Food assistant'), yes, yes)}${row(c.t('Weekly and monthly reports'), yes, yes)}
    ${row(c.t('Consultation with a doctor'), c.t('One a month'), no)}${row(c.t('Medical Program Manager'), c.t('On working days'), no)}
    ${row(c.t('Initial assessment and home blood test'), yes, no)}${row(c.t('Medicines'), c.t('Paid to the pharmacy'), no)}
    ${row(c.t('Who it is for'), c.t('Adults 18 and over'), c.t('No medical service'))}
  </tbody></table>
</div></section>
<section class="band"><div class="wrap split wide">
  <div><h2>${c.t('Before you pay')}</h2><p>${c.t('Before you pay, we show you the price…')}</p><p class="acts">${c.more(c.link('/legal/refund-policy'), 'Cancellation and refund policy')}</p></div>
  <dl class="know">${terms.map(([h, ps]) => `<div><dt>${c.t(h)}</dt>${ps.map(p => `<dd>${c.t(p)}</dd>`).join('')}</div>`).join('')}</dl>
</div></section>
<section class="band white"><div class="wrap split">
  <div><h2>${c.t('Medicines and tests')}</h2><ul class="nots"><li>${icon('minus')}<span>${c.lead('Medicines: if your doctor prescribes one…')}</span></li><li>${icon('check')}<span>${c.lead("Laboratory tests: The initial assessment's tests…")}</span></li></ul></div>
  <div><h2>${c.t('Payment')}</h2><p>${c.t('WAZNK CARE, and WAZNK360 bought on this website…')}</p><p>${c.t('WAZNK360 bought in the app is paid through…')}</p></div>
</div></section>`;
};

const doctors = c => `
${head(c, 'Doctors', 'The doctors who provide consultations and follow-up in Waznk.')}
<section class="band"><div class="wrap">
  <div class="docs" data-doctors data-service="${c.t('Video consultations')}" data-ar="${c.ar ? 'العربية' : 'Arabic'}" data-en="${c.ar ? 'الإنجليزية' : 'English'}" data-empty="${c.t('Doctor profiles will appear here once they are published.')}" aria-live="polite"><p class="big">${c.t('Loading the list of doctors…')}</p></div>
  <p class="after">${c.t('You book the consultation from the app or the website.')}</p>
  <p class="acts">${c.start()}${c.more(c.link('/how-it-works'), 'How WAZNK CARE works')}</p>
</div></section>`;

const programmes = c => `
${head(c, 'Upcoming programmes', 'Waznk is available now.')}
<section class="band"><div class="wrap"><a class="prog" href="${c.link('/waznk')}"><img src="/assets/img/habit-reports.webp" alt="" width="706" height="530"><span><b>${c.t('Waznk')}</b><span>${c.t('Weight and nutrition')}</span><em>${c.t('Available now')}</em></span></a></div></section>`;

const programme = c => `
${head(c, 'Waznk', "Ahsan's weight-management programme", `<p class="acts">${c.start('Start WAZNK', 'light')}${c.more(c.link('/waznk'), 'How Waznk works')}</p>`)}
<section class="band"><div class="wrap">${memberships(c, 'h2')}</div></section>`;

const faq = c => `
${head(c, 'FAQ', 'Answers about Waznk, WAZNK360 and WAZNK CARE.')}
<section class="band"><div class="wrap narrow" data-faq>
  <label class="find" for="faq-q"><span>${c.t('Search the questions')}</span><span class="box">${icon('search')}<input id="faq-q" type="search" autocomplete="off"></span></label>
  ${FAQ.map(([g, list]) => `<section><h2>${c.t(g)}</h2>${list.map(x => qa(c, x)).join('')}</section>`).join('')}
  <p class="none" role="status" hidden>${c.t('No question matches your search. Try another word, or contact us.')}</p>
  <p class="acts"><b>${c.t("Didn't find your answer?")}</b>${c.more(c.link('/contact'), 'Contact us')}</p>
</div></section>`;

const field = (c, id, label, attrs, err, tag = 'input') => `<div class="field"><label for="${id}">${c.t(label)}</label>${tag === 'textarea' ? `<textarea id="${id}" ${attrs} rows="5" aria-describedby="${id}-e"></textarea>` : `<input id="${id}" ${attrs} aria-describedby="${id}-e">`}<p class="err" id="${id}-e" hidden>${err ? c.t(err) : ''}</p></div>`;
const form = (c, kind, ok, body, send) => `<form data-form="${kind}" novalidate data-sending="${c.t('Sending…')}" data-fail="${c.t('It could not be sent. Try again, or email support@ahsan-care.com.')}">
  ${body}<div class="hp" aria-hidden="true"><input name="hp" tabindex="-1" autocomplete="off"></div>
  <p class="alert" role="alert" hidden></p><button class="btn" type="submit">${c.t(send)}</button></form><p class="done" role="status" tabindex="-1" hidden>${c.t(ok)}</p>`;

const providers = c => `
${head(c, 'For doctors and care teams', "Ahsan's doctors and care teams see their patients by video…", `<p class="acts"><a class="btn light" href="/provider/${c.lang}/sign-in">${c.t('Sign in to the provider portal')}</a>${c.more('#join', "Join Ahsan's medical team")}</p>`)}
<section class="band"><div class="wrap"><div class="cols">${[['Your day at a glance', "Today's visits and your upcoming schedule…"], ['Video consultations', 'Join visits from your browser…'], ['The full picture', "Your patient's record and care plan…"], ['Prescriptions and lab tests', 'Sign e-prescriptions, order lab tests…'], ['One care team', 'Message your patients and hand over…'], ["Already on Ahsan's team?", 'Sign in with the email and password you set up…']].map(([h, p]) => `<div><h2>${c.t(h)}</h2><p>${c.t(p)}</p></div>`).join('')}</div>
  <p class="after">${c.t('Got an invitation by email? Open its link…')}</p><p class="acts">${c.more(`/labs/${c.lang}`, 'Sign in to the labs portal')}</p></div></section>
<section class="band white" id="join"><div class="wrap split">
  <div><h2>${c.t("Join Ahsan's medical team")}</h2><p class="big">${c.t('For doctors registered with the Saudi Commission…')}</p></div>
  <div>${form(c, 'join', 'Your request has been sent. Ahsan’s team will review it and contact you.', `
    <div class="cols two">${field(c, 'j-name', 'Full name', 'name="name" autocomplete="name" maxlength="100" required', 'Enter your name.')}${field(c, 'j-specialty', 'Specialty', 'name="specialty" maxlength="100" required', 'Fill in this field.')}
    ${field(c, 'j-email', 'Email for our reply', 'name="email" type="email" dir="ltr" autocomplete="email" required', 'Enter an email address like name@example.com.')}${field(c, 'j-mobile', 'Mobile number', 'name="mobile" type="tel" dir="ltr" autocomplete="tel" maxlength="20" data-mobile', 'Enter a Saudi mobile number like 05XXXXXXXX.')}</div>
    ${field(c, 'j-licence', 'SCFHS registration number (optional)', 'name="licence" dir="ltr" maxlength="40"')}${field(c, 'j-message', 'A few words about you (optional)', 'name="message" maxlength="1000"', '', 'textarea')}`, 'Send request')}</div>
</div></section>`;

const hours = c => [c.t('Sunday–Thursday'), site.supportHours && c.val(site.supportHours), site.replyTime && c.val(site.replyTime)].filter(Boolean).join(' · ');
const contact = c => `
${head(c, 'Contact us', 'For questions about your account, subscription…')}
<section class="band"><div class="wrap split">
  <div>
    <div class="sos"><p>${c.t('These channels are not for emergencies. In…')}</p><a class="btn red" href="tel:997"><bdi>997</bdi></a></div>
    <h2>${c.t('Support channels')}</h2><p>${hours(c)}</p>
    <p><a class="mail" href="mailto:${site.email}">${icon('mail')}<bdi>${site.email}</bdi></a></p>
    <p class="fine">${c.t('Do not send health information by email.…')}</p>
  </div>
  <div class="panel"><h2>${c.t('Send a message')}</h2>${form(c, 'contact', 'Your message has been sent. We will reply by email.', `
    <div class="cols two">${field(c, 'c-name', 'Name', 'name="name" autocomplete="name" maxlength="120" required', 'Enter your name.')}${field(c, 'c-email', 'Email for our reply', 'name="email" type="email" dir="ltr" autocomplete="email" required', 'Enter an email address like name@example.com.')}</div>
    <div class="field"><label for="c-topic">${c.t('Topic')}</label><select id="c-topic" name="topic">${[['Technical', 'Account and sign-in'], ['Billing', 'Subscription and payments'], ['General', 'Another question'], ['Partnership', 'Partnerships'], ['Media', 'Media']].map(([v, k]) => `<option value="${v}">${c.t(k)}</option>`).join('')}</select></div>
    ${field(c, 'c-message', 'Your message', 'name="message" minlength="10" maxlength="2000" required', 'Write at least 10 characters.', 'textarea')}
    <p class="fine">${c.t('Do not write health information in this message.')} ${c.linked('We use your details only to reply to your message.…', 'Privacy policy', c.link('/legal/privacy'))}</p>`, 'Send')}</div>
</div></section>`;

const clinic = c => {
  const facts = [['Facility name', c.t('Ahsan Hal Company')], ['Facility licence number', site.licenceNumber && c.val(site.licenceNumber)], ['Licensing body', site.licensingBody && c.val(site.licensingBody)], ['Commercial registration', `<bdi>${site.registration}</bdi>`], ['Registered address', site.address && c.val(site.address)]];
  const times = [['Consultations', [c.t('Sunday–Thursday'), site.consultationHours && c.val(site.consultationHours)].filter(Boolean).join(' · ')], ['Medical Program Manager replies', c.t('On working days')], ['Support team replies', site.replyTime && c.val(site.replyTime)]];
  const dl = rows => `<dl class="facts">${rows.filter(r => r[1]).map(([k, x]) => `<div><dt>${c.t(k)}</dt><dd>${x}</dd></div>`).join('')}</dl>`;
  return `
${head(c, 'Clinic information', 'Who provides the service, what can and cannot…')}
<section class="band"><div class="wrap split"><h2>${c.t('Facility details')}</h2><div><p class="big">${c.t('WAZNK CARE consultations are provided by…')}</p>${dl(facts)}</div></div></section>
<section class="band white"><div class="wrap split">
  <div><h2>${c.t('What we offer remotely')}</h2><ul class="ticks">${['Video consultations for adults on weight…', 'Ongoing support from your Medical Program Manager between visits, included…', 'Test requests and electronic prescriptions…'].map(k => `<li>${icon('check')}${c.t(k)}</li>`).join('')}</ul></div>
  <div><h2>${c.t('What we do not offer remotely')}</h2><ul class="nots">${['Emergencies', 'Anything that needs an in-person examination'].map(k => `<li>${icon('minus')}<span>${c.t(k)}</span></li>`).join('')}</ul><p>${c.t('Medical services are for adults aged 18 and over.')}</p></div>
</div></section>
<section class="band"><div class="wrap split">
  <div><h2>${c.t('Working and reply hours')}</h2>${dl(times)}</div>
  <div><h2>${c.t('Complaints')}</h2><p>${c.t('Send your complaint from the contact page.…')}</p><p class="acts">${c.more(c.link('/contact'), 'Make a complaint')}</p></div>
</div><div class="wrap"><div class="sos"><p><b>${c.t('In an emergency')}</b> ${c.t('Do not use Ahsan. Call an ambulance on 997…')}</p><a class="btn red" href="tel:997">${c.t('Call 997')}</a></div></div></section>`;
};

const app = c => `
${head(c, 'Get the app', 'Waznk is on the App Store and Google Play.', `<p class="acts"><a class="btn light" href="${site.stores.apple}">${c.t('Download on the App Store')}</a><a class="btn light" href="${site.stores.google}">${c.t('Get it on Google Play')}</a></p>`)}
<section class="band sand"><div class="wrap">${demo(c)}</div></section>
<section class="band"><div class="wrap split"><h2>${c.t('Or use it in your browser')}</h2><div><p class="big">${c.t('Or use Ahsan in your browser with the same account.')}</p><p class="acts"><a class="btn" href="${c.signIn}">${c.t('Sign in')}</a>${c.more(c.signUp, 'Create your account')}</p></div></div></section>`;

const LEGAL = [['terms', 'Terms'], ['privacy', 'Privacy'], ['refund-policy', 'Refunds']];
const doc = slug => c => {
  const [h1, date, ...rest] = legal[slug];
  let n = 0, list = false, html = '', toc = '';
  for (const b of rest) {
    if (list && b.t !== 'li') { html += '</ul>'; list = false; }
    if (b.t === 'li' && !list) { html += '<ul>'; list = true; }
    const x = esc(b[c.lang]);
    if (b.t === 'h2') { n++; html += `<h2 id="s${n}">${x}</h2>`; toc += `<li><a href="#s${n}">${x}</a></li>`; } else html += `<${b.t}>${x}</${b.t}>`;
  }
  if (list) html += '</ul>';
  return `
<header class="top"><div class="wrap"><nav class="docs-nav" aria-label="${c.t('Legal documents')}">${LEGAL.map(([s, k]) => `<a href="${c.link('/legal/' + s)}"${s === slug ? ' aria-current="page"' : ''}>${c.t(k)}</a>`).join('')}</nav><h1>${esc(h1[c.lang])}</h1><p>${esc(date[c.lang])}</p></div></header>
<section class="band white"><div class="wrap legal"><nav aria-label="${c.t('Contents')}"><ol>${toc}</ol></nav><article>${html}</article></div></section>`;
};

const cookies = c => {
  const row = (id, h, p, note, locked) => `<label class="sw" for="${id}"><span><b>${c.t(h)}</b><span>${c.t(p)}</span><small>${c.t(note)}</small></span><input type="checkbox" role="switch" id="${id}"${locked ? ' checked disabled' : ''}></label>`;
  return `
${head(c, 'Choose what you agree to')}
<section class="band"><div class="wrap narrow" data-prefs>
  ${row('k-need', 'Essential', 'Makes the website work, and keeps you…', 'Always on', true)}
  ${row('k-marketing', 'Ad measurement', "Advertising platforms' tools that show…", 'Off until you agree')}
  ${row('k-analytics', 'Visit measurement', 'Counts visits so we can improve the website.…', 'Off until you agree')}
  <p class="acts"><button class="btn" type="button" data-save>${c.t('Save my choice')}</button><button class="btn line" type="button" data-all>${c.t('Accept all')}</button></p>
  <p class="done" role="status" hidden>${c.t('Your choice has been saved.')}</p>
  <p class="fine">${c.linked('You can change your choice at any time…', 'Privacy notice', c.link('/legal/privacy'))}</p>
</div></section>`;
};

const lost = c => `
${head(c, 'This page does not exist', 'The link may be old or mistyped. These pages should help.')}
<section class="band"><div class="wrap"><p class="acts"><a class="btn" href="${c.link('')}">${c.t('Home')}</a>${c.more(c.link('/how-it-works'), 'How it works')}${c.more(c.link('/pricing'), 'Pricing')}${c.more(c.link('/contact'), 'Contact us')}</p></div></section>`;

export const pages = [
  { path: '', title: null, desc: 'Log your food with photos, follow your weight, and see a doctor when you need one. In Arabic and English.', body: home, cls: 'home' },
  { path: '/waznk', title: 'Waznk programme', desc: 'An app where you log your food and follow your progress, from your phone or from our website. Waznk…', body: waznk },
  { path: '/how-it-works', title: 'How it works', desc: 'Start with WAZNK360, in the app or on our website. When you want…', body: how },
  { path: '/pricing', title: 'Pricing', desc: 'Two memberships: WAZNK CARE, which includes WAZNK360…', body: pricing },
  { path: '/doctors', title: 'Doctors', desc: 'The doctors who provide consultations and follow-up in Waznk.', body: doctors },
  { path: '/programmes', title: 'Upcoming programmes', desc: 'Waznk is available now.', body: programmes },
  { path: '/faq', title: 'FAQ', desc: 'Answers about Waznk, WAZNK360 and WAZNK CARE.', body: faq },
  { path: '/providers', title: 'For doctors and care teams', desc: "Ahsan's doctors and care teams see their patients by video…", body: providers },
  { path: '/contact', title: 'Contact us', desc: 'For questions about your account, subscription…', body: contact },
  { path: '/clinic', title: 'Clinic information', desc: 'Who provides the service, what can and cannot…', body: clinic },
  { path: '/get-the-app', title: 'Get the app', desc: 'Waznk is on the App Store and Google Play.', body: app },
  { path: '/legal/terms', title: 'Terms and conditions', desc: 'These terms apply when you use the Ahsan…', body: doc('terms') },
  { path: '/legal/privacy', title: 'Privacy policy', desc: 'This notice explains what personal data…', body: doc('privacy') },
  { path: '/legal/refund-policy', title: 'Cancellation and refund policy', desc: 'This policy explains when you can get a refund…', body: doc('refund-policy') },
  { path: '/cookies', title: 'Cookies', desc: 'You can change your choice at any time…', body: cookies },
  { path: '/programmes/waznk', title: 'Waznk', desc: "Ahsan's weight-management programme", body: programme },
];
export const notFound = { path: '/404', title: 'This page does not exist', desc: 'The link may be old or mistyped. These pages should help.', body: lost, hidden: true };

/* ---------- document ---------- */
const NAV = [['/waznk', 'Waznk programme'], ['/how-it-works', 'How it works'], ['/pricing', 'Pricing'], ['/doctors', 'Doctors'], ['/faq', 'FAQ']];
export function layout({ page, lang, t, v }) {
  const c = context(lang, t), other = c.ar ? 'en' : 'ar', brand = 'أحسن | Ahsan';
  const title = page.title ? `${t(page.title)} · ${brand}` : `${t('Weight care, led by your doctor.').replace(/\.$/, '')} · ${brand}`;
  const full = t(page.desc), desc = full.length > 165 ? `${full.slice(0, 160).replace(/\s\S*$/, '')}…` : full;
  const url = l => `${site.origin}/${l}${page.path}`;
  const ld = [{ '@type': 'MedicalOrganization', '@id': `${site.origin}/#org`, name: c.ar ? 'أحسن' : 'Ahsan', alternateName: c.ar ? 'Ahsan' : 'أحسن', legalName: t('Ahsan Hal Company'), url: site.origin, logo: `${site.origin}/assets/brand/favicon.svg`, email: site.email, areaServed: { '@type': 'City', name: c.ar ? 'الرياض' : 'Riyadh' }, contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', email: site.email, availableLanguage: ['ar', 'en'] } }];
  if (page.path === '') ld.push({ '@type': 'WebSite', name: brand, url: site.origin, inLanguage: ['ar', 'en'], publisher: { '@id': `${site.origin}/#org` } });
  if (page.path === '/faq') ld.push({ '@type': 'FAQPage', mainEntity: FAQ.flatMap(g => g[1]).map(([q, a]) => ({ '@type': 'Question', name: t(q), acceptedAnswer: { '@type': 'Answer', text: t(a) } })) });
  if (page.path && !page.hidden) ld.push({ '@type': 'BreadcrumbList', itemListElement: [[t('Home'), url(lang).slice(0, -page.path.length)], [t(page.title), url(lang)]].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) });
  const cur = p => (page.path === p ? ' aria-current="page"' : '');
  const langLink = `<a class="lang" href="/${other}${page.hidden ? '' : page.path}" hreflang="${other}" lang="${other}">${c.ar ? 'English' : 'العربية'}</a>`;
  return `<!DOCTYPE html>
<html lang="${lang}" dir="${c.ar ? 'rtl' : 'ltr'}">
<head>
<meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#12383a">
<meta name="robots" content="${page.hidden ? 'noindex' : 'index, follow'}">
${page.hidden ? '' : `<link rel="canonical" href="${url(lang)}">
<link rel="alternate" hreflang="ar" href="${url('ar')}">
<link rel="alternate" hreflang="en" href="${url('en')}">
<link rel="alternate" hreflang="x-default" href="${url('ar')}">`}
<meta property="og:type" content="website"><meta property="og:site_name" content="${brand}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url(lang)}"><meta property="og:locale" content="${c.ar ? 'ar_SA' : 'en_GB'}">
<meta property="og:image" content="${site.origin}/assets/img/share-${lang}.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="/assets/brand/favicon.svg"><link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="/assets/fonts/readex-pro-${c.ar ? 'arabic' : 'latin'}-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/site.css?v=${v.css}">
<script src="/assets/js/site.js?v=${v.js}" type="module"></script>
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': ld }).replace(/</g, '\\u003c')}</script>
</head>
<body class="${page.cls ?? ''}" data-api="${site.api}" data-store="${site.storageKey}" data-consent="${site.consentVersion}">
<a class="skip" href="#main">${c.t('Skip to the content')}</a>
<header class="site"><div class="wrap">
  <a class="brand" href="${c.link('')}">${MARK}<span>${c.ar ? 'أحسن' : 'Ahsan'}</span></a>
  <nav id="nav" aria-label="${c.t('Main menu')}">${NAV.map(([p, k]) => `<a href="${c.link(p)}"${cur(p)}>${c.t(k)}</a>`).join('')}<a class="m" href="${c.link('/contact')}"${cur('/contact')}>${c.t('Contact us')}</a><a class="m" href="${c.link('/get-the-app')}"${cur('/get-the-app')}>${c.t('Get the app')}</a><a class="m" href="${c.signIn}">${c.t('Sign in')}</a><a class="m join" data-signup href="${c.signUp}">${c.t('Create your account')}</a></nav>
  <div class="side">${langLink}<a class="in" href="${c.signIn}">${c.t('Sign in')}</a>${c.start('Create your account', 'small')}<button type="button" class="burger" aria-expanded="false" aria-controls="nav" aria-label="${c.t('Menu')}">${icon('menu')}${icon('close')}</button></div>
</div></header>
<main id="main" tabindex="-1">${page.body(c)}</main>
<footer class="site-foot"><div class="wrap">
  <div class="who"><a class="brand" href="${c.link('')}">${MARK}<span>${c.ar ? 'أحسن' : 'Ahsan'}</span></a><p>${c.t('Waznk is an Ahsan programme.')}</p><p>${c.t('In an emergency, call')} <a href="tel:997"><bdi>997</bdi></a></p></div>
  <nav aria-label="${c.t('Waznk')}"><h2>${c.t('Waznk')}</h2>${[...NAV.slice(0, 4), ['/programmes', 'Upcoming programmes'], ['/get-the-app', 'Get the app']].map(([p, k]) => `<a href="${c.link(p)}">${c.t(k)}</a>`).join('')}</nav>
  <nav aria-label="${c.t('Help')}"><h2>${c.t('Help')}</h2>${[['/faq', 'FAQ'], ['/contact', 'Contact us'], ['/clinic', 'Clinic information'], ['/providers', 'For providers']].map(([p, k]) => `<a href="${c.link(p)}">${c.t(k)}</a>`).join('')}</nav>
  <nav aria-label="${c.t('Terms and privacy')}"><h2>${c.t('Terms and privacy')}</h2>${[['/legal/terms', 'Terms and conditions'], ['/legal/privacy', 'Privacy policy'], ['/legal/refund-policy', 'Cancellation and refund policy'], ['/cookies', 'Cookies']].map(([p, k]) => `<a href="${c.link(p)}">${c.t(k)}</a>`).join('')}</nav>
  <p class="legalline"><span>${c.t('Ahsan Hal Company')} · ${c.t('Commercial registration')} <bdi>${site.registration}</bdi></span><a href="/provider/${lang}/sign-in">${c.t('Provider sign-in')}</a><span>© ${year} ${c.ar ? 'أحسن' : 'Ahsan'}</span></p>
</div></footer>
<section class="consent" aria-label="${c.t('Cookies on Ahsan')}" hidden><h2>${c.t('Cookies on Ahsan')}</h2><p>${c.t('We use cookies the site needs to work. With…')}</p><p class="acts"><button class="btn small" type="button" data-all>${c.t('Accept all')}</button><button class="btn small" type="button" data-need>${c.t("Only what's needed")}</button><a class="more" href="${c.link('/cookies')}">${c.t('Choose')}</a></p></section>
</body>
</html>
`;
}
