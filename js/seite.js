/* Tubeauté & More – Menü, Preisreiter, Laser-Rechner, Merkliste, Suche, Terminanfrage */
(() => {
  'use strict';
  const $ = (s, w = document) => w.querySelector(s), $$ = (s, w = document) => [...w.querySelectorAll(s)];
  const TEL = '4915222314060', MAIL = 'buruntugba@gmail.com';
  document.documentElement.classList.add('mit-js');

  /* Kopfzeile: beim Runterscrollen weg, beim Hochscrollen da */
  const kopf = $('#kopf'), nav = $('#nav'), menue = $('.menue');
  let alt = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY; kopf.classList.toggle('ist-fest', y > 40);
    if (Math.abs(y - alt) > 6) { kopf.classList.toggle('ist-weg', y > alt && y > innerHeight * .5); alt = y; }
  }, { passive: true });
  const klappe = auf => {
    nav.classList.toggle('ist-auf', auf); kopf.classList.toggle('ist-offen', auf); menue.setAttribute('aria-expanded', auf);
    $('.menue__t').textContent = auf ? 'Schließen' : 'Menü'; document.body.style.overflow = auf ? 'hidden' : ''; $('#inhalt').inert = auf;
  };
  menue.addEventListener('click', () => klappe(menue.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', e => { if (e.target.closest('a')) klappe(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('ist-auf')) { klappe(false); menue.focus(); } });
  matchMedia('(min-width: 1000px)').addEventListener('change', () => klappe(false));

  /* Handy: Seite nicht aus Versehen vergrößern (iPhone) */
  addEventListener('gesturestart', e => e.preventDefault(), { passive: false });

  /* Preisreiter */
  const reiter = $$('[role="tab"]'), tafeln = $$('[role="tabpanel"]');
  const zeige = (id, fokus) => {
    const t = reiter.find(r => r.getAttribute('aria-controls') === id); if (!t) return false;
    reiter.forEach(r => { const an = r === t; r.setAttribute('aria-selected', an); r.tabIndex = an ? 0 : -1; });
    tafeln.forEach(p => { p.hidden = p.id !== id; });
    const l = t.parentElement; if (l.scrollWidth > l.clientWidth) l.scrollTo({ left: t.offsetLeft - l.offsetLeft - 20, behavior: 'smooth' });
    if (fokus) t.focus(); return true;
  };
  reiter.forEach((r, i) => {
    r.addEventListener('click', () => zeige(r.getAttribute('aria-controls')));
    r.addEventListener('keydown', e => {
      const n = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: reiter.length - 1 }[e.key];
      if (n === undefined) return; e.preventDefault(); zeige(reiter[(n + reiter.length) % reiter.length].getAttribute('aria-controls'), true);
    });
  });
  const ausAdresse = () => { const id = location.hash.slice(1); if (id.startsWith('preise-') && zeige(id)) $('#preise .heft').scrollIntoView(); };
  zeige(tafeln[0].id); ausAdresse(); addEventListener('hashchange', ausAdresse);
  $$('a[href^="#preise-"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); leeren(); const id = a.hash.slice(1); history.pushState(null, '', a.hash); zeige(id); $('#preise .heft').scrollIntoView(); $('#' + id).focus({ preventScroll: true }); }));

  /* Laser-Rechner */
  const rechner = $('#rechner'), euro = n => n + '\u00a0€';
  let fuer = 'damen', wahl = null;
  const seite = () => $(`.zonen[data-seite="${fuer}"]`, rechner);
  const lese = () => $$('input:checked', seite()).map(i => ({ n: i.value, p: +i.dataset.preis }));
  const pakete = () => $$('.paket', seite()).map(b => ({ b, n: b.dataset.name, p: +b.dataset.preis, z: b.dataset.zonen.split('|') }));
  function rechne() {
    const z = lese(), namen = z.map(x => x.n), summe = z.reduce((s, x) => s + x.p, 0);
    let paket = null, tipp = null;
    for (const p of pakete()) {
      const drin = p.z.filter(n => namen.includes(n)), uebrig = z.filter(x => !p.z.includes(x.n)), rest = uebrig.reduce((s, x) => s + x.p, 0);
      const voll = drin.length === p.z.length, gleich = voll && namen.length === p.z.length;
      p.b.setAttribute('aria-pressed', gleich);
      if (gleich) paket = p;
      const preis = p.p + rest;
      if (drin.length > 1 && preis < summe && (!tipp || preis < tipp.preis)) tipp = { p, preis, rest, voll, uebrig: uebrig.map(x => x.n) };
    }
    const w = $('.summe__wahl', rechner), t = $('.summe__tipp', rechner), pr = $('.summe__preis', rechner), k = $('[data-uebernehmen]', rechner);
    t.textContent = ''; pr.hidden = !z.length; k.disabled = $('[data-merken]', rechner).disabled = !z.length; wahl = null;
    if (!z.length) { w.textContent = 'Noch keine Zone gewählt'; return; }
    if (paket) { w.textContent = `${paket.n}: ${namen.join(', ')}`; t.textContent = `Einzeln wären es ${euro(summe)}.`; pr.textContent = euro(paket.p); wahl = { text: `${paket.n} (${namen.join(', ')})`, preis: paket.p }; return; }
    w.textContent = namen.length > 4 ? `${namen.length} Zonen gewählt` : namen.join(', '); pr.textContent = euro(summe); wahl = { text: namen.join(', '), preis: summe };
    if (tipp) {
      const b = document.createElement('button'); b.type = 'button';
      b.textContent = `${tipp.p.n}${tipp.rest ? ' plus ' + tipp.uebrig.join(', ') : ''} für ${euro(tipp.preis)}`;
      t.append('Günstiger mit ', b, tipp.voll ? '' : ', mit mehr Zonen');
      if (tipp.rest) { if (tipp.voll) wahl = { text: `${tipp.p.n} (${tipp.p.z.join(', ')}) plus ${tipp.uebrig.join(', ')}`, preis: tipp.preis }; b.replaceWith(Object.assign(document.createElement('strong'), { textContent: b.textContent })); }
      else b.addEventListener('click', () => { nimm(tipp.p.z); });
    }
  }
  const nimm = z => { $$('input', seite()).forEach(i => { i.checked = z.includes(i.value); }); rechne(); };
  rechner.addEventListener('change', rechne);
  rechner.addEventListener('click', e => {
    const s = e.target.closest('[data-fuer]'), p = e.target.closest('.paket');
    if (s) { fuer = s.dataset.fuer; $$('[data-fuer]', rechner).forEach(b => b.setAttribute('aria-pressed', b === s)); $$('.zonen', rechner).forEach(d => { d.hidden = d.dataset.seite !== fuer; }); rechne(); }
    if (p) nimm(p.getAttribute('aria-pressed') === 'true' ? [] : p.dataset.zonen.split('|'));
    const los = e.target.closest('[data-merken], [data-uebernehmen]'); if (!los || !wahl) return;
    merke('laser-' + fuer, { n: wahl.text, g: 'Dauerhafte Haarentfernung ' + (fuer === 'damen' ? 'Damen' : 'Herren'), p: wahl.preis }, true); nimm([]);
    if ('uebernehmen' in los.dataset) { $('#termin').scrollIntoView(); $('input', form).focus({ preventScroll: true }); }
  });

  /* Terminanfrage: baut die Nachricht, gespeichert wird nichts */
  const form = $('#formular'), was = form.elements.was, tag = form.elements.tag;

  /* Merkliste: lebt nur im Speicher der offenen Seite */
  const liste = new Map(), korb = $('#korb'), leiste = $('#leiste'), merk = $('.leiste__merk', leiste), schnell = $('.leiste__schnell', leiste);
  const preis = x => (x.ab ? 'ab ' : '') + euro(x.p);
  const summe = () => { const l = [...liste.values()]; return preis({ p: l.reduce((s, x) => s + x.p, 0), ab: l.some(x => x.ab) }); };
  const knopfPlus = (name, extra = '') => Object.assign(document.createElement('button'), { type: 'button', className: 'merk' + extra, ariaLabel: name });
  const merkKnopf = (k, x) => {
    const b = knopfPlus(`${x.g}, ${x.n} merken`); b.dataset.k = k; b.setAttribute('aria-pressed', liste.has(k));
    b.addEventListener('click', () => merke(k, x)); return b;
  };
  function merke(k, x, immer) {
    if (liste.has(k) && !immer) liste.delete(k); else liste.set(k, x);
    const n = liste.size; $$('.merk[data-k]').forEach(b => b.setAttribute('aria-pressed', liste.has(b.dataset.k)));
    korb.hidden = merk.hidden = !n; schnell.hidden = $('#korb-tipp').hidden = n > 0; was.required = !n;
    $('#f-was-l').textContent = n ? 'Noch etwas dazu? (freiwillig)' : 'Behandlung';
    $('.korb__summe b', korb).textContent = n ? summe() : '';
    if (n) {
      $('p', merk).replaceChildren(n + ' ', Object.assign(document.createElement('span'), { textContent: n === 1 ? 'Behandlung ' : 'Behandlungen ' }), `gemerkt, ${summe()}`);
      if (was.hasAttribute('aria-invalid')) { $('#f-was-f').hidden = true; was.removeAttribute('aria-invalid'); was.removeAttribute('aria-describedby'); }
      merk.classList.remove('ist-neu'); void merk.offsetWidth; merk.classList.add('ist-neu');
    }
    $('ul', korb).replaceChildren(...[...liste].map(([s, e]) => {
      const li = document.createElement('li'), t = document.createElement('span'), g = document.createElement('small'), p = document.createElement('b');
      const w = Object.assign(document.createElement('button'), { type: 'button', className: 'korb__weg', ariaLabel: e.n + ' entfernen' });
      t.textContent = e.n; g.textContent = e.g; t.append(g); p.textContent = preis(e); li.append(t, p, w);
      w.addEventListener('click', () => { merke(s); ($('.korb__weg', korb) || was).focus(); });
      return li;
    }));
    leisteStand();
  }

  /* Alle Preiszeilen einsammeln, jede bekommt ein Plus */
  const glatt = s => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const auch = [
    [/brow|brauen/, 'brauen augenbrauen'], [/lips/, 'lippen'], [/zahnauf/, 'zaehne bleaching'], [/keratin/, 'haare glaetten'], [/haarstyling/, 'haare frisur friseur'],
    [/kids|party/, 'kinder geburtstag'], [/wimpern|lash/, 'wimpern lashes'], [/herren/, 'maenner mann'], [/damen/, 'frauen frau'], [/permanent|pmu/, 'pmu permanent make up'], [/diodenlaser/, 'laser haare entfernen']];
  const zeilen = [];
  $$('.tafel').forEach(t => $$('.gruppe', t).forEach(g => $$('dl > div', g).forEach((d, i) => {
    const dd = $('dd', d), roh = dd.textContent, x = { n: $('dt', d).textContent.trim(), g: $('h4', g).textContent.trim(), p: +roh.replace(/\D/g, ''), ab: roh.includes('ab') }, k = `${t.id}|${x.g}|${i}`;
    dd.append(merkKnopf(k, x)); zeilen.push({ k, x, b: $('h3', t).textContent });
  })));
  $$('.zonen').forEach(s => {
    const g = 'Dauerhafte Haarentfernung ' + (s.dataset.seite === 'damen' ? 'Damen' : 'Herren'), dazu = (z, n, p) => zeilen.push({ laser: s.dataset.seite, z, x: { n, g, p: +p }, b: 'Diodenlaser' });
    $$('.paket', s).forEach(b => dazu(b.dataset.zonen.split('|'), `${b.dataset.name}: ${$('.paket__t', b).textContent}`, b.dataset.preis));
    $$('input', s).forEach(i => dazu([i.value], i.value, i.dataset.preis));
  });
  zeilen.forEach(z => { const t = glatt(`${z.x.n} ${z.x.g} ${z.b}`); z.t = t + ' ' + auch.filter(a => a[0].test(t)).map(a => a[1]).join(' '); });

  /* Suche über alle Bereiche, versteht auch „bis 50 €“ */
  const suche = $('#suche'), treffer = $('#treffer'), stand = $('#suche-stand'), heft = $('.heft');
  const FUELL = ['fuer', 'und', 'mit', 'die', 'der', 'das', 'euro'];
  function suchen() {
    const roh = suche.value.trim(), q = glatt(roh), m = q.match(/\b(?:bis|unter|max)\s*(\d+)/), grenze = m ? +m[1] : Infinity;
    const worte = (m ? q.replace(m[0], ' ') : q).split(/[^a-z0-9]+/).filter(w => w && !FUELL.includes(w)), an = worte.length > 0 || !!m;
    heft.hidden = an; treffer.hidden = !an; stand.textContent = ''; if (!an) { treffer.replaceChildren(); return; }
    let l = zeilen.filter(z => z.x.p <= grenze && worte.every(w => z.t.includes(w))); if (m) l = [...l].sort((a, b) => a.x.p - b.x.p);
    if (!l.length) {
      stand.textContent = `Zu „${roh}“ steht nichts in der Liste.`;
      const b = Object.assign(document.createElement('button'), { type: 'button', className: 'knopf knopf--dunkel', textContent: 'Tuba direkt danach fragen' });
      b.addEventListener('click', () => { form.elements.text.value = `Bietest du auch „${roh}“ an?`; $('#termin').scrollIntoView(); was.focus({ preventScroll: true }); });
      treffer.replaceChildren(b); return;
    }
    stand.textContent = l.length === 1 ? '1 Treffer' : l.length + ' Treffer';
    const dl = document.createElement('dl');
    l.forEach(z => {
      const d = document.createElement('div'), dt = document.createElement('dt'), g = document.createElement('small'), dd = document.createElement('dd');
      dt.textContent = z.x.n; g.textContent = z.x.g; dt.append(g); dd.textContent = preis(z.x);
      if (z.laser) { const b = knopfPlus(`${z.x.g}, ${z.x.n} im Rechner auswählen`, ' merk--weiter'); b.addEventListener('click', () => insLaser(z)); dd.append(b); } else dd.append(merkKnopf(z.k, z.x));
      d.append(dt, dd); dl.append(d);
    });
    treffer.replaceChildren(dl);
  }
  const leeren = () => { suche.value = ''; suchen(); };
  const seiteLaser = s => { if (fuer !== s) $(`[data-fuer="${s}"]`, rechner).click(); };
  const insLaser = z => {
    leeren(); seiteLaser(z.laser); nimm([...new Set(lese().map(x => x.n).concat(z.z))]); zeige('preise-laser');
    heft.scrollIntoView(); $('#preise-laser').focus({ preventScroll: true });
  };
  suche.addEventListener('input', suchen); suche.addEventListener('keydown', e => { if (e.key === 'Escape') leeren(); });
  $$('.suche__tipps button').forEach(b => b.addEventListener('click', () => { suche.value = b.textContent; suchen(); }));
  $$('a[href^="#preise-"]').forEach(a => a.addEventListener('click', () => { if (a.dataset.laser) seiteLaser(a.dataset.laser); }));

  /* Tageszeit: die 3D-Uhr daneben springt auf die Auswahl */
  const zeigeZeit = () => { const r = [...form.elements.zeit].find(x => x.checked); dispatchEvent(new CustomEvent('wunschzeit', { detail: r ? +r.dataset.stunde : null })); };
  form.addEventListener('change', e => { if (e.target.name === 'zeit') zeigeZeit(); });
  addEventListener('load', zeigeZeit);

  /* Leiste unten: am Handy Schnellkontakt, mit Merkliste auf jedem Gerät */
  const sichtbar = { termin: false, rechner: false };
  function leisteStand() {
    const an = !sichtbar.termin && scrollY > innerHeight * .7 && (liste.size > 0 || !sichtbar.rechner);
    leiste.classList.toggle('ist-da', an); leiste.inert = !an;
    document.documentElement.style.setProperty('--leiste', (an ? leiste.offsetHeight : 0) + 'px');
  }
  const wacht = new IntersectionObserver(l => { l.forEach(e => { sichtbar[e.target.id] = e.isIntersecting; }); leisteStand(); }, { rootMargin: '0px 0px -12% 0px' });
  wacht.observe($('#termin')); wacht.observe(rechner);
  addEventListener('scroll', leisteStand, { passive: true }); addEventListener('resize', leisteStand);

  /* Karte wächst vom Studio aus, sobald sie zu sehen ist */
  const karte = $('.karte'), auf = new IntersectionObserver(l => { if (l[0].isIntersecting) { karte.classList.add('ist-auf'); auf.disconnect(); } }, { threshold: .3 });
  auf.observe(karte);
  if (suche.value) suchen();
  const heute = new Date(); tag.min = [heute.getFullYear(), String(heute.getMonth() + 1).padStart(2, '0'), String(heute.getDate()).padStart(2, '0')].join('-');
  $$('[data-wahl]').forEach(a => a.addEventListener('click', () => { was.value = a.dataset.wahl; pruefe(was); }));
  const pruefe = f => { const gut = f.value.trim() !== '', h = $(`#${f.id}-f`); h.hidden = gut; if (gut) { f.removeAttribute('aria-invalid'); f.removeAttribute('aria-describedby'); } else { f.setAttribute('aria-invalid', 'true'); f.setAttribute('aria-describedby', h.id); } return gut; };
  [was, form.elements.name].forEach(f => f.addEventListener('change', () => { if (f.hasAttribute('aria-invalid')) pruefe(f); }));
  const behandlung = w => liste.size ? ['Gewünschte Behandlungen:', ...[...liste.values()].map(x => `- ${x.g}: ${x.n}, ${preis(x)}`), `Zusammen laut Preisliste: ${summe()}`, ...(w ? [`Außerdem: ${w}`] : []), ''] : [`Gewünschte Behandlung: ${w}`];
  const nachricht = () => {
    const d = new FormData(form), t = d.get('tag') ? new Date(d.get('tag') + 'T12:00').toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : 'flexibel';
    const z = ['Hallo Tuba, ich möchte gern einen Termin anfragen.', '', ...behandlung(d.get('was')), `Wunschtag: ${t}`, `Bevorzugte Uhrzeit: ${d.get('zeit') || 'flexibel'}`];
    if (d.get('text').trim()) z.push(`Nachricht: ${d.get('text').trim()}`);
    return z.concat('', `Viele Grüße`, d.get('name').trim()).join('\n');
  };
  form.addEventListener('submit', e => {
    e.preventDefault();
    const falsch = [...(liste.size ? [] : [was]), form.elements.name].filter(f => !pruefe(f)); if (falsch.length) { falsch[0].focus(); return; }
    const t = encodeURIComponent(nachricht());
    if (e.submitter && e.submitter.value === 'mail') location.href = `mailto:${MAIL}?subject=${encodeURIComponent('Terminanfrage: ' + (was.value || 'Merkliste'))}&body=${t.replace(/%0A/g, '%0D%0A')}`;
    else window.open(`https://wa.me/${TEL}?text=${t}`, '_blank', 'noopener');
  });
})();
