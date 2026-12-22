const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const { api, store: key, consent: version } = document.body.dataset;
const lang = document.documentElement.lang;
const store = {
  get(k) { try { return localStorage.getItem(`${key}.${k}`); } catch { return null; } },
  set(k, v) { try { v === null ? localStorage.removeItem(`${key}.${k}`) : localStorage.setItem(`${key}.${k}`, v); } catch { /* storage blocked */ } },
};
const call = async (path, body) => {
  const res = await fetch(`${api}/${path}`, { method: body ? 'POST' : 'GET', headers: { 'Accept-Language': lang, ...(body && { 'Content-Type': 'application/json' }) }, body: body && JSON.stringify(body) });
  const json = await res.json();
  if (!res.ok || !json.success) throw new Error(json.message ?? res.status);
  return json.data;
};

/* Menu */
const burger = $('.burger');
const menu = open => { burger.setAttribute('aria-expanded', open); document.body.classList.toggle('open', open); };
burger.addEventListener('click', () => menu(burger.getAttribute('aria-expanded') !== 'true'));
addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('open')) { menu(false); burger.focus(); } });
matchMedia('(min-width:1060px)').addEventListener('change', () => menu(false));

/* The dial: turns so that the current step sits under the needle */
function turner(dial, onChange) {
  const stops = $$('.stop', dial), scenes = $$('.scenes img', dial);
  let at = 0;
  return {
    get at() { return at; },
    go(i) {
      if (i === at) return;
      at = i; // not wrapped, so going from step 8 to step 1 keeps turning the same way
      const n = ((i % 8) + 8) % 8;
      dial.style.setProperty('--at', i);
      stops.forEach((s, j) => s.classList.toggle('on', j === n));
      scenes[n].loading = 'eager';
      scenes.forEach((s, j) => s.classList.toggle('on', j === n));
      onChange?.(n);
    },
  };
}
const read = $('.read');
if (read) {
  const items = $$('li', read), dial = $('.hero [data-dial]');
  const list = $('ol', read);
  const t = turner(dial, n => items.forEach((li, j) => li.classList.toggle('on', j === n)));
  $$('[data-turn]', read).forEach(b => b.addEventListener('click', () => { list.setAttribute('aria-live', 'polite'); t.go(t.at + Number(b.dataset.turn)); }));
  let x = null;
  dial.addEventListener('pointerdown', e => { x = e.clientX; });
  dial.addEventListener('pointerup', e => {
    if (x === null) return;
    const d = e.clientX - x; x = null;
    const rtl = document.dir === 'rtl';
    t.go(t.at + (Math.abs(d) < 24 ? 1 : (d < 0) !== rtl ? 1 : -1));
  });
}
const steps = $('[data-steps]');
if (steps) {
  const t = turner($('.walk [data-dial]')), items = $$('li', steps);
  const seen = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && t.go(items.indexOf(e.target))), { rootMargin: '-45% 0px -45% 0px' });
  items.forEach(li => seen.observe(li));
}

/* Tabs */
$$('[data-tabs]').forEach(box => {
  const tabs = $$('[role=tab]', box);
  const pick = (tab, focus) => {
    tabs.forEach(b => {
      const on = b === tab;
      b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1;
      $(`#${b.getAttribute('aria-controls')}`).hidden = !on;
    });
    if (focus) tab.focus();
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => pick(tab));
    tab.addEventListener('keydown', e => {
      const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault(); pick(tabs[(to + tabs.length) % tabs.length], true);
    });
  });
});

/* Membership chooser */
$$('[data-choose]').forEach(box => box.addEventListener('click', e => {
  const go = e.target.closest('[data-go]')?.dataset.go;
  if (!go) return;
  $$('[data-q]', box).forEach(q => { q.hidden = q.dataset.q !== go; });
  $(`[data-q=${go}] h3`, box).focus({ preventScroll: true });
}));

/* Pricing terms */
$('[data-terms]')?.addEventListener('change', e => $$('[data-term]').forEach(d => { d.hidden = d.dataset.term !== e.target.value; }));

/* Question search. Arabic is matched without vowel marks and across alef and ya forms. */
const plain = s => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
const faq = $('[data-faq]');
if (faq) {
  const items = $$('details', faq).map(d => [d, plain(d.textContent)]);
  $('input', faq).addEventListener('input', e => {
    const words = plain(e.target.value).split(/\s+/).filter(Boolean);
    items.forEach(([d, text]) => { d.hidden = !words.every(w => text.includes(w)); });
    $$('section', faq).forEach(s => { s.hidden = !$('details:not([hidden])', s); });
    $('.none', faq).hidden = items.some(([d]) => !d.hidden);
  });
}

/* Doctors, from the same service the current site uses. The acceptance-test account is never shown. */
const docs = $('[data-doctors]');
if (docs) {
  const el = (tag, text, cls) => { const n = document.createElement(tag); n.textContent = text; if (cls) n.className = cls; return n; };
  call('doctors').catch(() => []).then(list => {
    const real = list.filter(d => !/\bUAT\b|التجريبي/.test(d.name));
    if (!real.length) return docs.replaceChildren(el('p', docs.dataset.empty, 'big'));
    docs.replaceChildren(...real.map(d => {
      const card = el('article', ''), body = el('div', '');
      const names = d.languages.map(l => docs.dataset[l.toLowerCase()] ?? l).join(lang === 'ar' ? '، ' : ', ');
      if (d.photo) { const img = new Image(); img.src = d.photo; img.alt = ''; card.append(img); }
      body.append(el('h2', d.name), el('p', `${d.title} · ${d.specialty}`, 'big'), el('p', `${docs.dataset.service} · ${names}`));
      if (d.bio) body.append(el('p', d.bio));
      card.append(body);
      return card;
    }));
  });
}

/* Forms */
const MOBILE = /^(\+?966|0)?5\d{8}$/;
$$('form[data-form]').forEach(form => {
  const button = $('button[type=submit]', form), alert = $('[role=alert]', form), label = button.textContent;
  const check = f => {
    const v = f.value.trim();
    const bad = (f.required && !v) || (f.type === 'email' && !/^\S+@\S+\.\S{2,}$/.test(v)) || (f.minLength > 0 && v.length < f.minLength) || ('mobile' in f.dataset && v && !MOBILE.test(v.replace(/[\s-]/g, '')));
    f.setAttribute('aria-invalid', bad);
    $(`#${f.id}-e`).hidden = !bad;
    return !bad;
  };
  const fields = $$('[required],[data-mobile]', form);
  fields.forEach(f => { f.addEventListener('blur', () => f.value && check(f)); f.addEventListener('input', () => f.getAttribute('aria-invalid') === 'true' && check(f)); });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const bad = fields.filter(f => !check(f));
    if (bad.length) return bad[0].focus();
    const v = Object.fromEntries([...new FormData(form)].map(([k, x]) => [k, x.trim()]));
    // Doctors' requests use the same endpoint and shape as the current site: a "Partnership" message
    const message = form.dataset.form === 'contact' ? v.message : [`Specialty: ${v.specialty}`, v.licence && `SCFHS: ${v.licence}`, v.message].filter(Boolean).join('\n');
    alert.hidden = true; button.disabled = true; button.textContent = form.dataset.sending;
    try {
      await call('contact', { name: v.name, email: v.email, mobile: v.mobile ? `+966${v.mobile.replace(/[^\d+]/g, '').replace(/^(\+?966|0)/, '')}` : null, topic: v.topic ?? 'Partnership', message, hp: v.hp || null });
      const done = form.nextElementSibling;
      form.hidden = true; done.hidden = false; done.focus();
    } catch {
      alert.textContent = form.dataset.fail; alert.hidden = false;
    } finally { button.disabled = false; button.textContent = label; }
  });
});

/* Consent. Same record as the patient web app, so the choice is asked once. */
const saved = (() => { try { return JSON.parse(store.get('consent')); } catch { return null; } })();
let consent = saved?.version === version ? saved : null;
const banner = $('.consent'), prefs = $('[data-prefs]');
const choose = (analytics, marketing) => {
  consent = { version, analytics, marketing, at: new Date().toISOString() };
  store.set('consent', JSON.stringify(consent));
  banner.hidden = true;
  if (prefs) { $('#k-analytics').checked = analytics; $('#k-marketing').checked = marketing; $('.done', prefs).hidden = false; }
  dispatchEvent(new CustomEvent('ahsan:consent', { detail: consent })); // analytics tags listen for this
  campaign();
};
banner.hidden = Boolean(consent || prefs);
$('[data-all]', banner).addEventListener('click', () => choose(true, true));
$('[data-need]', banner).addEventListener('click', () => choose(false, false));
if (prefs) {
  $('#k-analytics').checked = consent?.analytics ?? false;
  $('#k-marketing').checked = consent?.marketing ?? false;
  $('[data-save]', prefs).addEventListener('click', () => choose($('#k-analytics').checked, $('#k-marketing').checked));
  $('[data-all]', prefs).addEventListener('click', () => choose(true, true));
}

/* Campaign visits: kept on the device, and sent only after consent to measurement */
const q = new URLSearchParams(location.search);
const TAGS = { utm_source: 'utmSource', utm_medium: 'utmMedium', utm_campaign: 'utmCampaign', utm_term: 'utmTerm', utm_content: 'utmContent', gclid: 'gclid', fbclid: 'fbclid', ttclid: 'ttclid', sclid: 'sclid' };
if (Object.keys(TAGS).some(k => q.get(k))) {
  store.set('campaign.pending', JSON.stringify({ landingPath: location.pathname, referrer: document.referrer || null, ...Object.fromEntries(Object.entries(TAGS).map(([k, n]) => [n, q.get(k)?.slice(0, 200) || null])) }));
}
const tag = id => id && $$('[data-signup]').forEach(a => { a.search = `?visit=${encodeURIComponent(id)}`; });
async function campaign() {
  tag(store.get('campaign.visitId'));
  const pending = store.get('campaign.pending');
  if (!pending || !consent?.analytics) return;
  try {
    const { visitId } = await call('campaign-visit', JSON.parse(pending));
    store.set('campaign.visitId', visitId); store.set('campaign.pending', null); tag(visitId);
  } catch { /* tried again on the next page */ }
}
campaign();
