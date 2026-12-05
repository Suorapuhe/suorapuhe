/* ==========================================================================
   Suorapuhe – oma edistyminen: XP, tasot, putki, merkit, oppimispolut,
   avainkortti ja 30 päivän haaste.
   - Kaikki tieto tallentuu vain tämän selaimen localStorageen (avain
     'sp_peli_v1'). Mitään ei lähetetä minnekään, eikä sivusto tiedä,
     kuka olet. Avainkortti (koodi tai kuva) on ainoa tapa siirtää
     edistyminen toiselle laitteelle.
   - Lähteinä luetaan myös readpath.js:n eväste 'sp_read' (aiemmin luetut)
     ja haaste.js:n 'sp_haaste_v1' (12 viikon haasteen viikkokatsaukset).
     Niitä ei muuteta, paitsi kun käyttäjä itse poistaa kaikki tietonsa.
   - Puhdas ES2017, ei kirjastoja. Jos tallennus on estetty, peli piiloutuu.
   ========================================================================== */
(function () {
  'use strict';

  var KEY = 'sp_peli_v1';
  var doc = document;

  /* ---------- sivuston juuri päätellään omasta script-osoitteesta ---------- */
  var ROOT = (function () {
    var s = doc.currentScript;
    if (!s || !/peli\.js/.test(s.src || '')) s = doc.querySelector('script[src*="js/peli.js"]');
    var src = s ? s.src : '';
    var i = src.search(/js\/peli\.js/);
    try { return i >= 0 ? src.slice(0, i) : new URL('./', location.href).href; } catch (e) { return ''; }
  })();
  var ROOT_PATH = (function () { try { return new URL(ROOT).pathname; } catch (e) { return '/'; } })();

  /* ---------- tallennus käytettävissä? ---------- */
  var LS = null;
  try { var tk = '__sp_peli_testi'; localStorage.setItem(tk, '1'); localStorage.removeItem(tk); LS = localStorage; } catch (e) { LS = null; }

  function ready(fn) { if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', fn); else fn(); }

  if (!LS) {
    ready(function () {
      ['pl-kortti', 'pl-h30-app'].forEach(function (id) {
        var m = doc.getElementById(id);
        if (m) m.innerHTML = '<p class="pl-huom">Selaimesi estää tietojen tallentamisen tälle sivustolle (esimerkiksi yksityinen tila tai evästeasetukset). Edistymistä ei voi seurata ilman paikallista tallennusta. Mitään ei lähetetä minnekään.</p>';
      });
    });
    return;
  }

  /* ---------- apurit ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseIso(s) { var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function diffDays(a, b) { return Math.round((parseIso(b) - parseIso(a)) / 864e5); }
  function addDays(s, n) { var d = parseIso(s); d.setDate(d.getDate() + n); return iso(d); }
  function fiDate(s) { var d = parseIso(s); return d.getDate() + '.' + (d.getMonth() + 1) + '.' + d.getFullYear(); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function isObj(o) { return !!o && typeof o === 'object' && !Array.isArray(o); }
  function each(list, fn) { Array.prototype.forEach.call(list || [], fn); }
  function $(id) { return doc.getElementById(id); }
  var reduceMotion = false;
  try { reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var CATS = ['yhteiskunta', 'terveys-ja-liikunta', 'mielenterveys', 'perhe', 'lisatulot', 'sijoittaminen', 'mediakritiikki', 'kryptovaluutta'];
  var CAT_NAMES = { yhteiskunta: 'Yhteiskunta', 'terveys-ja-liikunta': 'Terveys ja liikunta', mielenterveys: 'Mielenterveys', perhe: 'Perhe', lisatulot: 'Lisätulot', sijoittaminen: 'Sijoittaminen', mediakritiikki: 'Mediakritiikki', kryptovaluutta: 'Kryptovaluutta' };

  function keyOfRel(rel) {
    return String(rel || '').split('#')[0].split('?')[0].replace(/^(?:\.\.?\/)+/, '').replace(/^\/+/, '')
      .replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '').replace(/\/+$/, '').toLowerCase();
  }
  function keyOfHref(href) {
    try {
      var u = new URL(href, location.href);
      if (u.origin !== location.origin) return '';
      var p = decodeURIComponent(u.pathname);
      if (p.indexOf(ROOT_PATH) !== 0) return '';
      return keyOfRel(p.slice(ROOT_PATH.length));
    } catch (e) { return ''; }
  }
  function isArticleKey(k) { var p = String(k).split('/'); return p.length === 2 && !!p[1] && CATS.indexOf(p[0]) >= 0; }
  var PAGE = keyOfHref(location.href);

  /* ---------- oppimispolut (sama kuin tyokalut/asetukset.mjs POLUT) ----------
     Rakennusskripti voi kirjoittaa taulukon uudelleen merkkien välille. */
  /*POLUT-ALKU*/
  var POLUT = [
    { id: 'heraa', name: 'Herää: ota aikasi takaisin', emoji: '', items: ['yhteiskunta/miten-maailma-pyorii-ymparillasi-heraa-vihdoin.html', 'yhteiskunta/luuserin-keha-ja-menestyjan-keha-kumpi-pyorittaa-sinun-elamaasi.html', 'mielenterveys/uhrimentaliteetti-suurin-este-menestyksesi-tiella.html', 'mielenterveys/aivosi-ovat-tulessa-nain-someriippuvuus-lihottaa-lompakkosi.html', 'mielenterveys/dopamiinipaasto-miten-otat-aivosi-takaisin-haltuun.html', 'terveys-ja-liikunta/aamurituaali-joka-toimii-rakenna-paiva-ennen-kuin-maailma-hairitsee.html', 'mielenterveys/vertailun-ansa-miksi-toisten-menestys-lamaannuttaa-sinua.html', 'yhteiskunta/miksi-ystavapiirisi-pitaa-sinut-koyhana-ja-jumissa.html', 'mielenterveys/jumin-murtaminen-toimi-ennen-kuin-olet-valmis.html'] },
    { id: 'keho', name: 'Keho kuntoon', emoji: '', items: ['terveys-ja-liikunta/taydellinen-uni.html', 'terveys-ja-liikunta/mika-on-terveellinen-ruokavalio.html', 'terveys-ja-liikunta/ultraprosessoitu-ruoka-hiljainen-tappaja-kaupan-hyllylla.html', 'terveys-ja-liikunta/proteiini-miksi-liian-vahainen-saanti-sabotoi-kehosi-lihaksesi-ja-suorituskykysi-ilman-etta-huomaat-sita.html', 'terveys-ja-liikunta/nesteytyksella-terava-mieli.html', 'terveys-ja-liikunta/d-vitamiini-suomalaiselle-miksi-lahes-jokainen-tarvitsee-lisaa-ja-mita-tapahtuu-kun-ei-saa.html', 'terveys-ja-liikunta/miten-liikunta-vaikuttaa-sinuun.html', 'terveys-ja-liikunta/kehopainoharjoittelu-treeniohjelma-tuloksia-ilman-kuntosalia.html', 'terveys-ja-liikunta/painoharjoittelu-treeniohjelma-rakenna-tuloksia-fiksusti.html', 'terveys-ja-liikunta/miten-alkoholi-vaikuttaa-sinuun-ja-miksi-valttaa-sita.html', 'mediakritiikki/miten-lopettaa-tupakointi-tehokkaasti.html'] },
    { id: 'perhe', name: 'Perhe ensin', emoji: '', items: ['perhe/yhteinen-aika-vs-ruutuaika-mita-lapsesi-oikeasti-muistaa.html', 'perhe/perheen-digisaannot-ruutuaika-ikarajat-ja-pelisaannot.html', 'yhteiskunta/nain-tuhoat-lapsesi-aivot-tietamattasi.html', 'perhe/lapset-ja-raha-kasvata-tuottaja-ala-kuluttaja.html', 'perhe/perheen-ruokabudjetti-terveellisesti-ja-edullisesti.html'] },
    { id: 'rakenna', name: 'Rakenna omat tulot', emoji: '', items: ['lisatulot/miksi-saastaminen-on-haitallista.html', 'yhteiskunta/miksi-9-17-tyo-ei-tee-sinusta-varakasta-ja-mita-tehda.html', 'mediakritiikki/nain-suomalaiset-luulevat-vaurastuvan-ja-miksi-he-ovat-vaarassa.html', 'lisatulot/pessimistit-haviavat-tekijat-voittavat-aina-lopulta.html', 'lisatulot/sinulla-ei-tarvitse-olla-kaikki-selvitettyna-heti.html', 'lisatulot/mista-rahaa-nopeasti.html', 'lisatulot/mita-on-flippaaminen-ja-miten-aloitat-tanaan-ilman-rahaa.html', 'lisatulot/hustlaus-suomessa-miten-muutat-naapuriavun-kassavirraksi-ja-keikkailun-yritykseksi.html', 'lisatulot/ensimmainen-asiakas-miten-hankit-sen-flippaukseen-hustlaukseen-tai-palveluusi-ilman-verkostoa.html', 'lisatulot/miten-myydaan-opas-joka-toimii-heti.html', 'lisatulot/miten-hinnoitella-palvelusi-oikein-ala-alenna.html', 'lisatulot/haluatko-oppia-editoimaan-videoita-kuten-ammattilainen.html', 'lisatulot/nain-perustat-taydellisen-yrityksen-tyhjasta.html', 'lisatulot/affiliate-markkinointi-suomessa-miten-rakennat-sivuston-joka-tienaa-nukkuessasi.html', 'lisatulot/mita-on-digitaalinen-omaisuus-ja-miten-rakennat-sellaisen.html'] },
    { id: 'kasvata', name: 'Sijoittamisen perusta', emoji: '', items: ['lisatulot/hatarahasto-miksi-et-laita-kaikkea-rahaa-osakkeisiin-ja-mita-puskurirahasto-oikeasti-tarkoittaa.html', 'yhteiskunta/velkavankeudessa-asuntolaina-kulutusluotot-ja-oravanpyora.html', 'yhteiskunta/pankkien-suuri-kusetus-miksi-saastotilisi-syo-rahasi.html', 'lisatulot/sijoittaminen-aloittelijalle-mista-aloittaa-mihin-sijoittaa-ja-mita-virheita-valttaa.html', 'sijoittaminen/mihin-laittaa-ensimmainen-1000-euroa.html', 'sijoittaminen/osakesaastotili-vai-arvo-osuustili-kumpi-sinulle.html', 'sijoittaminen/valittajavertailu-mista-ostat-osakkeita-suomessa.html', 'sijoittaminen/usa-osakkeiden-ostaminen-suomesta-vaihe-vaiheelta.html', 'sijoittaminen/w-8ben-lomake-tayttoohje-ja-miksi-se-puolittaa-lahdeveron.html', 'sijoittaminen/ulkomaisen-valittajan-verotus-nain-ilmoitat-kaupat-ja-osingot.html'] },
    { id: 'osakeanalyysi', name: 'Osakeanalyysi ja penniosakkeet', emoji: '', items: ['sijoittaminen/miten-lukea-osakekaaviota-trendi-tuki-vastus-ja-volyymi.html', 'sijoittaminen/aliarvostettujen-osakkeiden-etsiminen-p-b-kassavirta-ja-arvoansat.html', 'sijoittaminen/sec-raporttien-lukeminen-10-k-10-q-8-k-ja-form-4.html', 'sijoittaminen/small-cap-penniosake-ja-otc-mita-eroa.html', 'sijoittaminen/penniosakkeet-totuus-miksi-lahes-kaikki-haviavat.html', 'sijoittaminen/laimennus-warrantit-ja-atm-ohjelmat-penniosakkeen-piilotetut-ansat.html', 'sijoittaminen/pump-and-dump-nain-tunnistat-penniosakehuijauksen.html', 'sijoittaminen/miten-loydat-hyvia-osakkeita-oma-seula-vaihe-vaiheelta.html', 'lisatulot/52-osinkoaristokraattia-salkku-joka-maksaa-joka-viikko.html'] },
    { id: 'krypto', name: 'Krypto turvallisesti', emoji: '', items: ['kryptovaluutta/kryptolompakot-taydellinen-opas-seed-lauseesta-kylmasailytykseen-ja-yksityisyytta-suojaaviin-vaihtoehtoihin.html', 'kryptovaluutta/cex-porssit-taydellisesti-kycsta-pankkitiliin-lompakoihin-ja-kryptoveroihin.html', 'kryptovaluutta/dex-porssit-ja-meme-tokenit-miten-tunnistat-huijaukset-kaytat-oikeita-tyokaluja-ja-treidaat-turvallisesti.html', 'kryptovaluutta/nain-voit-kayttaa-kryptojasi-stablecoineista-defiin-ja-kryptomaksukortteihin.html'] }
  ];
  /*POLUT-LOPPU*/
  POLUT.forEach(function (p) { p.keys = p.items.map(keyOfRel); });

  /* ---------- tasot ---------- */
  var LEVELS = [
    { xp: 0, name: 'Kuluttaja', txt: 'Selaat, vertailet ja ostat. Kaikki alkaa siitä, että huomaat sen.' },
    { xp: 120, name: 'Herännyt', txt: 'Näet, mihin aikasi menee. Seuraavaksi otat sen takaisin.' },
    { xp: 450, name: 'Rakentaja', txt: 'Keho, mieli ja rutiinit rakentuvat. Teet enemmän kuin luet.' },
    { xp: 1100, name: 'Tekijä', txt: 'Teet oikeita asioita silloinkin, kun ei huvita.' },
    { xp: 2300, name: 'Tuottaja', txt: 'Luot enemmän kuin kulutat – aikaa, terveyttä ja rahaa.' },
    { xp: 4500, name: 'Vapaa', txt: 'Päätät itse, mihin aikasi menee. Kukaan ei myy sitä sinulle takaisin.' }
  ];
  function level(xp) {
    var i = 0;
    for (var j = 0; j < LEVELS.length; j++) if (xp >= LEVELS[j].xp) i = j;
    var cur = LEVELS[i], nx = LEVELS[i + 1];
    return { i: i, n: i + 1, name: cur.name, txt: cur.txt, from: cur.xp, to: nx ? nx.xp : null, next: nx ? nx.name : null,
      pct: nx ? Math.max(0, Math.min(100, Math.round((xp - cur.xp) / (nx.xp - cur.xp) * 100))) : 100 };
  }

  /* XP-säännöt */
  var XP = { read: 5, quiz: 10, task: 30, path: 150, dayOk: 30, dayPart: 10, h30: 500, week12: 50, oldRead: 10 };
  var STREAK_BONUS = [[7, 100], [14, 200], [30, 500]];

  /* ---------- tila ---------- */
  function fresh() {
    return { v: 1, nick: '', created: iso(), xp: 0, read: {}, quiz: {}, mc: {}, task: {}, rdt: {}, seen: {}, rd: {},
      act: { last: '', cur: 0, best: 0 }, bon: {}, badges: {}, h30: null, h30hist: [],
      visit: { last: '', prev: '' }, saved: '', orph: [] };
  }
  function cleanH30(h) {
    if (!isObj(h) || !/^\d{4}-\d\d-\d\d$/.test(h.start) || !Array.isArray(h.rules)) return null;
    return { start: h.start, rules: h.rules.filter(function (r) { return typeof r === 'string'; }).slice(0, 40),
      custom: typeof h.custom === 'string' ? h.custom.slice(0, 40) : '', time: /^\d\d:\d\d$/.test(h.time) ? h.time : '20:00',
      days: isObj(h.days) ? h.days : {}, chk: isObj(h.chk) ? h.chk : {}, xp: isObj(h.xp) ? h.xp : {}, done: typeof h.done === 'string' ? h.done : '' };
  }
  function clean(o) {
    var f = fresh();
    if (!isObj(o) || o.v !== 1) return f;
    Object.keys(f).forEach(function (k) {
      var a = f[k], b = o[k];
      if (k === 'h30') { f.h30 = cleanH30(b); return; }
      if (Array.isArray(a)) { if (Array.isArray(b)) f[k] = b; return; }
      if (isObj(a)) { if (isObj(b)) f[k] = b; return; }
      if (typeof a === typeof b) f[k] = b;
    });
    f.xp = isFinite(f.xp) && f.xp > 0 ? Math.round(f.xp) : 0;
    f.nick = String(f.nick).slice(0, 40);
    var a = f.act; f.act = { last: typeof a.last === 'string' ? a.last : '', cur: +a.cur || 0, best: +a.best || 0 };
    var v = f.visit; f.visit = { last: typeof v.last === 'string' ? v.last : '', prev: typeof v.prev === 'string' ? v.prev : '' };
    f.h30hist = f.h30hist.filter(isObj).slice(-20);
    return f;
  }
  function load() {
    var raw = null;
    try { raw = LS.getItem(KEY); } catch (e) { raw = null; }
    if (!raw) return null;
    try { return clean(JSON.parse(raw)); } catch (e) {
      try { LS.setItem(KEY + '_rikki', raw); } catch (e2) {}
      return null;
    }
  }
  var S = load() || fresh();
  var dead = false;
  function save() { if (dead) return; try { LS.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  /* ---------- tunnus: satunnainen 12-numeroinen luku ---------- */
  function rnd(n) {
    try { var a = new Uint32Array(1); window.crypto.getRandomValues(a); return a[0] % n; } catch (e) { return Math.floor(Math.random() * n); }
  }
  function newNick() { var t = ''; for (var i = 0; i < 12; i++) t += String(i === 0 ? 1 + rnd(9) : rnd(10)); return t; }
  function nickOk(v) { return /^[1-9]\d{11}$/.test(String(v || '')); }
  function fmtNick(v) { return String(v).replace(/(\d{4})(?=\d)/g, '$1 '); }
  if (!nickOk(S.nick)) { S.nick = newNick(); save(); }

  /* ---------- ilmoitukset (+XP, tason nousu, merkit) ---------- */
  var toastBox = null;
  function toast(html, kind) {
    if (!doc.body) return;
    if (!toastBox) {
      toastBox = doc.createElement('div');
      toastBox.className = 'pl-toastit';
      toastBox.setAttribute('role', 'status');
      toastBox.setAttribute('aria-live', 'polite');
      doc.body.appendChild(toastBox);
    }
    var t = doc.createElement('div');
    t.className = 'pl-toast' + (kind ? ' pl-toast-' + kind : '');
    t.innerHTML = html;
    toastBox.appendChild(t);
    while (toastBox.children.length > 4) toastBox.removeChild(toastBox.firstChild);
    var ms = kind === 'taso' ? 6500 : 3800;
    setTimeout(function () { t.classList.add('is-on'); }, 20);
    setTimeout(function () { t.classList.remove('is-on'); }, ms);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, ms + (reduceMotion ? 50 : 500));
  }

  var renderers = [];
  function refresh() { renderChip(); renderers.forEach(function (fn) { try { fn(); } catch (e) {} }); }

  function gain(n, why) {
    if (!n || dead) return;
    var before = level(S.xp).i;
    S.xp += n;
    save();
    toast('<b>+' + n + ' XP</b> ' + esc(why));
    var L = level(S.xp);
    if (L.i > before) toast('<b>Taso ' + L.n + ': ' + esc(L.name) + '.</b> ' + esc(L.txt), 'taso');
    refresh();
  }

  /* ---------- putki: päivät, joina luit artikkelin tai onnistuit haastepäivässä ---------- */
  function markActive(day) {
    day = day || iso();
    var a = S.act;
    if (a.last && day <= a.last) return;
    a.cur = a.last && diffDays(a.last, day) === 1 ? a.cur + 1 : 1;
    a.last = day;
    if (a.cur > a.best) a.best = a.cur;
    save();
    STREAK_BONUS.forEach(function (p) {
      if (a.cur >= p[0] && !S.bon['s' + p[0]]) { S.bon['s' + p[0]] = 1; gain(p[1], p[0] + ' päivän putki'); }
    });
  }
  function streak() { var a = S.act; if (!a.last) return 0; return diffDays(a.last, iso()) <= 1 ? a.cur : 0; }

  /* ---------- polut ---------- */
  function pathStat(p) {
    var n = 0, next = '';
    p.keys.forEach(function (k) { if (S.read[k]) n++; else if (!next) next = k; });
    return { n: n, total: p.keys.length, next: next, done: n === p.keys.length };
  }
  function checkPaths() {
    POLUT.forEach(function (p) {
      if (pathStat(p).done && !S.bon['p_' + p.id]) { S.bon['p_' + p.id] = 1; gain(XP.path, 'Polku suoritettu: ' + p.name); }
    });
  }

  /* ---------- merkit ---------- */
  function ctx() {
    var c = { n: 0, cat: {}, quiz: 0, cats: 0 };
    Object.keys(S.read).forEach(function (k) {
      if (!isArticleKey(k)) return;
      c.n++;
      var ct = k.split('/')[0];
      c.cat[ct] = (c.cat[ct] || 0) + 1;
    });
    Object.keys(S.quiz).forEach(function (k) { if (S.read[k] && S.quiz[k]) c.quiz++; });
    c.cats = CATS.filter(function (x) { return c.cat[x]; }).length;
    return c;
  }
  function pathDone(id) { var p = POLUT.filter(function (x) { return x.id === id; })[0]; return !!p && pathStat(p).done; }
  var BADGES = [
    { id: 'askel', ic: '', name: 'Ensimmäinen askel', how: 'Lue ensimmäinen artikkeli loppuun.', ok: function (c) { return c.n >= 1; } },
    { id: 'lukija10', ic: '', name: 'Lukija', how: 'Lue 10 artikkelia loppuun.', ok: function (c) { return c.n >= 10; } },
    { id: 'lukija50', ic: '', name: 'Syväsukeltaja', how: 'Lue 50 artikkelia loppuun.', ok: function (c) { return c.n >= 50; } },
    { id: 'ymmarrys', ic: '', name: 'Ymmärsit, et vain lukenut', how: 'Avaa Tarkista ymmärryksesi -vastaukset 10 luetussa artikkelissa.', ok: function (c) { return c.quiz >= 10; } },
    { id: 'kaikki', ic: '', name: 'Koko kuva', how: 'Lue vähintään yksi artikkeli jokaisesta kahdeksasta aiheesta.', ok: function (c) { return c.cats >= CATS.length; } },
    { id: 'tuottaja', ic: '', name: 'Kuluttajasta tuottajaksi', how: 'Lue 5 Lisätulot-artikkelia.', ok: function (c) { return (c.cat.lisatulot || 0) >= 5; } },
    { id: 'herannyt', ic: '', name: 'Herännyt', how: 'Suorita oppimispolku Herää: ota aikasi takaisin.', ok: function () { return pathDone('heraa'); } },
    { id: 'keho', ic: '', name: 'Keho kuntoon', how: 'Suorita oppimispolku Keho kuntoon.', ok: function () { return pathDone('keho'); } },
    { id: 'perhe', ic: '', name: 'Perhe ensin', how: 'Suorita oppimispolku Perhe ensin.', ok: function () { return pathDone('perhe'); } },
    { id: 'rakentaja', ic: '', name: 'Omat tulot', how: 'Suorita oppimispolku Rakenna omat tulot.', ok: function () { return pathDone('rakenna'); } },
    { id: 'perusta', ic: '', name: 'Perusta valettu', how: 'Suorita oppimispolku Sijoittamisen perusta.', ok: function () { return pathDone('kasvata'); } },
    { id: 'analyytikko', ic: '', name: 'Analyytikko', how: 'Suorita oppimispolku Osakeanalyysi ja penniosakkeet.', ok: function () { return pathDone('osakeanalyysi'); } },
    { id: 'sanasto', ic: '', name: 'Sanaston mestari', how: 'Käy sijoitussanastossa ja lue 5 Sijoittaminen-artikkelia.', ok: function (c) { return !!S.seen.sanasto && (c.cat.sijoittaminen || 0) >= 5; } },
    { id: 'ruutuaika', ic: '', name: 'Ruutuaika laskettu', how: 'Laske oma ruutuaikasi ruutuaikalaskurilla.', ok: function () { return !!S.seen.ruutuaika; } },
    { id: 'putki7', ic: '', name: 'Viikko putkeen', how: '7 päivän putki: lue artikkeli tai onnistu haastepäivässä joka päivä.', ok: function () { return S.act.best >= 7; } },
    { id: 'putki14', ic: '', name: 'Kaksi viikkoa', how: '14 päivän putki.', ok: function () { return S.act.best >= 14; } },
    { id: 'putki30', ic: '', name: 'Kuukausi ilman tekosyitä', how: '30 päivän putki.', ok: function () { return S.act.best >= 30; } },
    { id: 'haaste30', ic: '', name: '30 päivän haaste', how: 'Suorita 30 päivän haaste: 30 onnistunutta päivää peräkkäin.', ok: function () { return !!S.bon.h30done; } },
    { id: 'haaste12', ic: '', name: '12 viikkoa', how: 'Tee 12 viikon haasteen kaikki 12 viikkokatsausta.', ok: function () { return !!S.bon.hz12; } },
    { id: 'tallessa', ic: '', name: 'Kortti tallessa', how: 'Tallenna avainkorttisi koodina tai kuvana.', ok: function () { return !!S.saved; } }
  ];
  function checkBadges(quiet) {
    if (dead) return;
    var c = ctx(), changed = false;
    BADGES.forEach(function (b) {
      if (!S.badges[b.id] && b.ok(c)) {
        S.badges[b.id] = iso(); changed = true;
        if (!quiet) toast(b.ic + ' <b>Uusi merkki: ' + esc(b.name) + '</b>', 'merkki');
      }
    });
    if (changed) { save(); refresh(); }
  }
  function badgeCount() { return BADGES.filter(function (b) { return S.badges[b.id]; }).length; }

  /* ---------- aiemmat lähteet: sp_read-eväste ja 12 viikon haaste ---------- */
  function importCookie() {
    if (S.bon.imp) return;
    S.bon.imp = 1;
    var m = doc.cookie.match(/(?:^|; )sp_read=([^;]*)/), r = {}, n = 0;
    try { r = m ? JSON.parse(decodeURIComponent(m[1])) || {} : {}; } catch (e) { r = {}; }
    if (isObj(r)) Object.keys(r).forEach(function (k) {
      k = keyOfRel(k);
      if (isArticleKey(k) && !S.read[k]) { S.read[k] = 1; n++; }
    });
    save();
    if (n) gain(n * XP.oldRead, 'Aiemmin luetut artikkelit (' + n + ') siirretty korttiisi');
  }
  function syncHaaste12() {
    var h = null;
    try { h = JSON.parse(LS.getItem('sp_haaste_v1') || 'null'); } catch (e) { h = null; }
    if (!isObj(h) || !isObj(h.log)) return;
    var all = true;
    for (var w = 1; w <= 12; w++) {
      var L = h.log[w * 7];
      if (isObj(L) && L.review && !S.bon['hz' + w]) { S.bon['hz' + w] = 1; gain(XP.week12, '12 viikon haaste: viikko ' + w + ' katsottu'); }
      if (!S.bon['hz' + w]) all = false;
    }
    if (all && !S.bon.hz12) { S.bon.hz12 = 1; save(); }
  }

  /* ---------- artikkelilista (search.json, sama palvelin) ---------- */
  var artP = null;
  function articles() {
    if (artP) return artP;
    if (!window.fetch) { artP = Promise.resolve({}); return artP; }
    artP = fetch(ROOT + 'search.json', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (list) {
        var out = {};
        (Array.isArray(list) ? list : []).forEach(function (a) {
          if (!isObj(a) || !a.url || /^[a-z]+:/i.test(a.url)) return;
          var k = keyOfRel(a.url);
          if (!isArticleKey(k)) return;
          out[k] = { title: String(a.title || k), cat: a.cat || k.split('/')[0], date: String(a.modified || a.date || '') };
        });
        return out;
      })
      .catch(function () { return {}; });
    return artP;
  }
  function titleOf(A, k) { return A[k] ? A[k].title : k.split('/')[1].replace(/-/g, ' '); }
  function href(k) { return ROOT + k + (/\/$/.test(k) || !k ? '' : '.html'); }

  /* ---------- 30 päivän haaste: laskenta ---------- */
  function h30T(h) { return diffDays(h.start, iso()) + 1; }
  function h30Date(h, d) { return addDays(h.start, d - 1); }
  function h30Open(h, d) { var t = h30T(h); return d >= 1 && d <= 30 && (d === t || (d === t - 1 && new Date().getHours() < 12)); }
  function h30Stat(h, d) {
    var t = h30T(h);
    if (h.days[d] === 'd' || h.days[d] === 'p') return h.days[d];
    if (d > t) return 'tulossa';
    if (d === t) return 'tanaan';
    if (h30Open(h, d)) return 'avoin';
    return 'm';
  }
  function h30AllDone(h) { for (var d = 1; d <= 30; d++) if (h.days[d] !== 'd') return false; return true; }
  function h30Finished(h) {
    if (h30AllDone(h)) return true;
    var t = h30T(h);
    return t > 30 && !(h30Open(h, 30) && h.days[30] !== 'd');
  }
  function h30Streak(h) {
    var d = Math.min(30, h30T(h)), s = 0;
    var st = h30Stat(h, d);
    if (st === 'tanaan' || st === 'avoin' || st === 'tulossa') d--;
    if (h30Stat(h, d) === 'avoin') d--;
    for (; d >= 1; d--) { if (h.days[d] === 'd') s++; else break; }
    return s;
  }
  function h30Count(h) { var n = 0; for (var d = 1; d <= 30; d++) if (h.days[d] === 'd') n++; return n; }
  function h30Day() { var h = S.h30; if (!h || h30Finished(h)) return 0; var t = h30T(h); return t >= 1 && t <= 30 ? t : 0; }
  function readOn(day) { return (S.rd[day] || 0) > 0; }

  /* ---------- pelaajasiru navigaatioon ---------- */
  function renderChip() {
    var host = doc.querySelector('.site-nav-inner') || doc.querySelector('.site-nav .nav-links');
    if (!host) return;
    var a = $('pl-siru');
    if (dead) { if (a && a.parentNode) a.parentNode.removeChild(a); return; }
    if (!a) {
      a = doc.createElement('a');
      a.id = 'pl-siru';
      a.className = 'pl-siru';
      a.href = ROOT + 'avainkortti.html';
      var t = $('menu-toggle');
      if (t && t.parentNode === host) host.insertBefore(a, t); else host.appendChild(a);
      if (PAGE === 'avainkortti') a.setAttribute('aria-current', 'page');
    }
    var L = level(S.xp), st = streak(), hd = h30Day();
    var label = 'Avainkorttisi: taso ' + L.n + ', ' + L.name + ', ' + S.xp + ' XP' + (st ? ', putki ' + st + ' päivää' : '') + (hd ? ', 30 päivän haaste päivä ' + hd + '/30' : '');
    a.setAttribute('aria-label', label);
    a.title = label;
    a.innerHTML = '<span class="pl-siru-taso" aria-hidden="true">' + L.n + '</span>' +
      '<span class="pl-siru-tiedot" aria-hidden="true"><span class="pl-siru-nimi">' + esc(L.name) + '</span><span class="pl-siru-palkki"><i style="width:' + L.pct + '%"></i></span></span>' +
      (st ? '<span class="pl-siru-putki" aria-hidden="true">' + st + '</span>' : '') +
      (hd ? '<span class="pl-siru-h30" aria-hidden="true"><span class="pl-siru-sana">Päivä </span>' + hd + '/30</span>' : '');
  }

  /* ---------- artikkelisivu: lukemisen seuranta ---------- */
  function articlePage() {
    var body = doc.querySelector('.article-body');
    if (!body || !doc.body.classList.contains('sivu-artikkeli') || !isArticleKey(PAGE)) return;
    var key = PAGE;
    var words = (body.innerText || body.textContent || '').trim().split(/\s+/).length || 1;
    var need = Math.max(15000, Math.round(words / 200 * 60000 * 0.4));
    var spent = 0, atEnd = false, quizHint = false, justDone = false;

    var box = doc.createElement('aside');
    box.className = 'pl-luku';
    box.setAttribute('aria-label', 'Lukemisen edistyminen');
    var ls = doc.querySelector('.lue-seuraavaksi');
    if (ls && ls.parentNode) ls.parentNode.insertBefore(box, ls);
    else body.parentNode.insertBefore(box, body.nextSibling);
    box.innerHTML = '<div class="pl-luku-rivi"><span class="pl-luku-ikoni" aria-hidden="true"></span><div><p class="pl-luku-tila" aria-live="polite"></p><p class="pl-luku-ehdot"></p></div></div><div class="pl-luku-polku"></div><p class="pl-luku-kortti"><a href="' + ROOT + 'avainkortti.html">Avainkorttisi →</a></p>';
    var elIcon = box.querySelector('.pl-luku-ikoni'), elTila = box.querySelector('.pl-luku-tila'), elEhdot = box.querySelector('.pl-luku-ehdot'), elPolku = box.querySelector('.pl-luku-polku');

    function mmss(ms) { var s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + pad(s % 60); }
    function setTila(txt) { if (elTila.textContent !== txt) elTila.textContent = txt; }
    function draw() {
      var done = !!S.read[key];
      box.classList.toggle('is-luettu', done);
      elIcon.textContent = done ? '✓' : '○';
      if (done) {
        setTila(justDone ? '✓ Luettu +' + XP.read + ' XP' : '✓ Luettu');
        var q = S.quiz[key] || 0, nq = 0; while (q) { nq += q & 1; q >>= 1; }
        elEhdot.textContent = doc.querySelector('.mc') ? 'Tarkista ymmärryksesi: jokainen oikea vastaus +' + XP.quiz + ' XP. Valinta lukittuu.' : (doc.querySelector('.tarkista details, details.tarkista') ? 'Tarkista ymmärryksesi -vastaukset antavat nyt +' + XP.quiz + ' XP kukin' + (nq ? ' (avattu ' + nq + ')' : '') + '.' : '');
      } else {
        setTila(quizHint ? 'Kysymyksiin voi vastata, kun artikkeli on luettu.' : 'Merkitse luetuksi: artikkeli merkitään automaattisesti, kun luet sen loppuun (+' + XP.read + ' XP).');
        elEhdot.innerHTML = '<span class="pl-ehto' + (atEnd ? ' is-ok' : '') + '">' + (atEnd ? '✓' : '○') + ' Loppuun asti</span> <span class="pl-ehto' + (spent >= need ? ' is-ok' : '') + '">' + (spent >= need ? '✓' : '○') + ' Lukuaika ' + mmss(Math.min(spent, need)) + ' / ' + mmss(need) + '</span>';
      }
    }
    function drawPolku() {
      var ps = POLUT.filter(function (p) { return p.keys.indexOf(key) >= 0; });
      if (!ps.length) { elPolku.innerHTML = ''; return; }
      articles().then(function (A) {
        elPolku.innerHTML = ps.map(function (p) {
          var st = pathStat(p);
          return '<p>' + p.emoji + ' Oppimispolku <b>' + esc(p.name) + '</b>: ' + st.n + '/' + st.total + ' luettu' +
            (st.done ? ' – suoritettu ✓' : st.next && st.next !== key ? '. Seuraava lukematon: <a href="' + esc(href(st.next)) + '">' + esc(titleOf(A, st.next)) + '</a>' : '') + '</p>';
        }).join('');
      });
    }
    function complete() {
      if (S.read[key] || dead) return;
      S.read[key] = 1;
      var t = iso();
      S.rd[t] = (S.rd[t] || 0) + 1;
      S.rdt[key] = t;
      Object.keys(S.rd).forEach(function (d) { if (diffDays(d, t) > 45) delete S.rd[d]; });
      justDone = true;
      save();
      gain(XP.read, 'Artikkeli luettu');
      markActive(t);
      checkPaths();
      checkBadges();
      draw(); drawPolku();
      if (mcRefresh) mcRefresh.forEach(function (fn) { fn(); });
    }
    function check() { if (!S.read[key] && atEnd && spent >= need) complete(); }
    function onScroll() {
      if (atEnd || S.read[key]) return;
      var r = body.getBoundingClientRect(), vh = window.innerHeight || doc.documentElement.clientHeight;
      if (r.bottom <= vh + 4) { atEnd = true; draw(); check(); }
    }
    var tick = setInterval(function () {
      if (S.read[key]) { clearInterval(tick); return; }
      if (doc.visibilityState === 'visible') spent += 1000;
      if (!atEnd && spent % 2000 === 0) onScroll();
      if (spent % 5000 === 0 || spent === need) draw();
      check();
    }, 1000);
    var sc = false;
    window.addEventListener('scroll', function () { if (!sc) { sc = true; setTimeout(function () { sc = false; onScroll(); }, 120); } }, { passive: true });
    doc.addEventListener('sp:complete', function () { atEnd = true; draw(); check(); });

    /* Monivalinnat: valinta lukittuu pysyvästi, oikea vastaus +XP.quiz */
    var mcRefresh = [];
    each(doc.querySelectorAll('.tarkista details, details.tarkista'), function (d, i) {
      var ul = d.querySelector('ul.vaihtoehdot');
      if (!ul) return;
      var opts = [].slice.call(ul.querySelectorAll('li')), right = -1;
      opts.forEach(function (li, j) { if (li.hasAttribute('data-oikein')) right = j; });
      if (right < 0 || opts.length < 2) return;
      var sum = d.querySelector('summary'), expl = [].slice.call(d.children).filter(function (c) { return c !== sum && c !== ul; });
      var box = doc.createElement('div'); box.className = 'mc'; box.setAttribute('role', 'group');
      var qid = 'mc-' + i, q = doc.createElement('p'); q.className = 'mc-q'; q.id = qid; q.innerHTML = sum.innerHTML; box.setAttribute('aria-labelledby', qid);
      var btns = doc.createElement('div'); btns.className = 'mc-napit';
      var info = doc.createElement('p'); info.className = 'mc-tila'; info.setAttribute('aria-live', 'polite');
      var sel = doc.createElement('div'); sel.className = 'mc-selitys'; sel.hidden = true;
      expl.forEach(function (c) { sel.appendChild(c); });
      var bs = opts.map(function (li, j) {
        var b = doc.createElement('button'); b.type = 'button'; b.className = 'mc-btn';
        b.innerHTML = '<span class="mc-kirjain">' + 'ABCDE'.charAt(j) + '</span> ' + li.innerHTML;
        b.addEventListener('click', function () { pick(j); });
        btns.appendChild(b); return b;
      });
      box.appendChild(q); box.appendChild(btns); box.appendChild(info); box.appendChild(sel);
      d.parentNode.replaceChild(box, d);
      function chosen() { var s = S.mc[key] || ''; var c = s.charAt(i); return c && c !== '0' ? (+c - 1) : -1; }
      function show() {
        var c = chosen(), locked = c >= 0;
        bs.forEach(function (b, j) {
          b.disabled = locked || dead;
          b.classList.toggle('is-oikein', locked && j === right);
          b.classList.toggle('is-vaarin', locked && j === c && c !== right);
          b.classList.toggle('is-valittu', locked && j === c);
          b.setAttribute('aria-pressed', locked && j === c ? 'true' : 'false');
        });
        sel.hidden = !locked;
        box.classList.toggle('is-lukittu', locked);
        info.textContent = locked ? (c === right ? '✓ Oikein! +' + XP.quiz + ' XP' : '✗ Väärin. Oikea vastaus on merkitty vihreällä. Valinta on lukittu.')
          : 'Valitse yksi. Valintaa ei voi muuttaa jälkikäteen.';
      }
      function pick(j) {
        if (dead || chosen() >= 0) return;
        var s = S.mc[key] || '';
        while (s.length < i + 1) s += '0';
        S.mc[key] = s.slice(0, i) + (j + 1) + s.slice(i + 1);
        S.quiz[key] = (S.quiz[key] || 0) | (1 << Math.min(i, 30));
        save();
        if (j === right) gain(XP.quiz, 'Oikea vastaus');
        checkBadges(); show(); draw();
      }
      mcRefresh.push(show); show();
    });
    renderers.push(function () { mcRefresh.forEach(function (f) { f(); }); });
    doc.addEventListener('sp:complete', function () { setTimeout(function () { mcRefresh.forEach(function (f) { f(); }); }, 50); });

    each(doc.querySelectorAll('.tarkista details, details.tarkista'), function (d, i) {
      d.addEventListener('toggle', function () {
        if (!d.open || dead) return;
        if (!S.read[key]) { quizHint = true; draw(); return; }
        var m = S.quiz[key] || 0, bit = 1 << Math.min(i, 30);
        if (m & bit) return;
        S.quiz[key] = m | bit;
        save();
        gain(XP.quiz, 'Tarkistit ymmärryksesi');
        checkBadges();
        draw();
      });
    });
    /* Tein sen ✓ -painike Mitä teet tänään -osioon */
    each(doc.querySelectorAll('section.tee-tanaan'), function (sec) {
      var p = doc.createElement('p'); p.className = 'tein-sen-rivi';
      var b = doc.createElement('button'); b.type = 'button'; b.className = 'tein-sen';
      function show() { var done = !!S.task[key]; b.textContent = done ? '✓ Tehty ' + String(S.task[key]).split('-').reverse().map(Number).join('.') : 'Tein sen ✓ (+' + XP.task + ' XP)'; b.disabled = done; p.classList.toggle('is-done', done); }
      b.addEventListener('click', function () {
        if (dead || S.task[key]) return;
        S.task[key] = iso(); save();
        gain(XP.task, 'Teit päivän tehtävän');
        checkBadges(); show(); draw();
      });
      p.appendChild(b); sec.appendChild(p); show();
    });
    renderers.push(function () { draw(); });
    draw(); drawPolku(); onScroll();
  }

  /* ---------- artikkelikortit: ✓ Luettu ja "Uutta sinulle" ---------- */
  function decorateCards() {
    var cards = doc.querySelectorAll('.card');
    if (!cards.length) return;
    articles().then(function (A) {
      var prev = S.visit.prev;
      each(cards, function (card) {
        var a = card.querySelector('a[href]');
        if (!a) return;
        var k = keyOfHref(a.getAttribute('href'));
        if (!isArticleKey(k)) return;
        if (S.read[k]) {
          if (!card.querySelector('.card-read')) {
            card.classList.add('is-read');
            var b = doc.createElement('span'); b.className = 'card-read'; b.textContent = '✓ Luettu'; card.appendChild(b);
          }
          return;
        }
        var info = A[k];
        if (prev && info && info.date && info.date > prev && !card.querySelector('.pl-uutta')) {
          var u = doc.createElement('span'); u.className = 'pl-uutta'; u.textContent = 'Uutta sinulle'; card.appendChild(u);
        }
      });
    });
  }

  /* ---------- Seuraava tehtäväsi ---------- */
  function nextTask(A) {
    var h = S.h30;
    if (h && !h30Finished(h)) {
      var t = h30T(h);
      if (t < 1) return { k: '30 päivän haaste', h: 'Haaste alkaa ' + fiDate(h.start), p: 'Säännöt on lukittu. Lisää päivittäinen muistutus kalenteriisi, niin et unohda kuitata.', a: ROOT + '30-paivan-haaste.html', b: 'Avaa haaste' };
      if (h30Open(h, t - 1) && !h.days[t - 1]) return { k: '30 päivän haaste', h: 'Kuittaa eilinen päivä ' + (t - 1) + '/30', p: 'Eilisen voi kuitata tänään kello 12 asti. Sen jälkeen päivä jää väliin.', a: ROOT + '30-paivan-haaste.html', b: 'Kuittaa päivä' };
      if (t <= 30 && h.days[t] !== 'd') return { k: '30 päivän haaste', h: 'Päivä ' + t + '/30: tee ja kuittaa', p: 'Putki: ' + h30Streak(h) + ' päivää. Kuittaa, kun olet tehnyt kaiken – ei ennen.', a: ROOT + '30-paivan-haaste.html', b: 'Kuittaa päivä' };
    }
    var best = null;
    POLUT.forEach(function (p) {
      var st = pathStat(p);
      if (st.n > 0 && !st.done) { var f = st.n / st.total; if (!best || f > best.f) best = { p: p, st: st, f: f }; }
    });
    if (!best) {
      var any = Object.keys(S.read).some(isArticleKey);
      var p0 = POLUT.filter(function (p) { return !pathStat(p).done; })[0];
      if (p0) { var s0 = pathStat(p0); best = { p: p0, st: s0, f: 0, fresh: !any }; }
    }
    if (best) {
      var st2 = best.st;
      return { k: best.p.emoji + ' ' + best.p.name + ' · osa ' + (st2.n + 1) + '/' + st2.total, h: titleOf(A, st2.next),
        p: best.fresh ? 'Aloita tästä. Polku etenee järjestyksessä, ja jokainen osa rakentuu edellisen päälle.' : 'Jatka siitä, mihin jäit. Polun lopussa odottaa +' + XP.path + ' XP.',
        a: href(st2.next), b: 'Lue seuraava osa' };
    }
    if (!S.bon.h30done) return { k: 'Seuraava taso', h: 'Kaikki polut luettu. Nyt tekoja.', p: '30 päivän haaste muuttaa luetun päivittäiseksi tekemiseksi.', a: ROOT + '30-paivan-haaste.html', b: 'Aloita 30 päivän haaste' };
    return { k: 'Vapaa valinta', h: 'Olet lukenut polut ja tehnyt haasteen.', p: 'Lue jotain uutta tai aloita haaste uudestaan tiukemmilla säännöillä.', a: ROOT + 'haku.html', b: 'Hae artikkeleita' };
  }
  function renderNext(mount, wrap) {
    if (!mount) return;
    function draw() {
      articles().then(function (A) {
        var t = nextTask(A), L = level(S.xp);
        var html = '<section class="pl-seuraava" aria-labelledby="pl-seuraava-otsikko"><div class="pl-seuraava-teksti"><p class="pl-kicker">Seuraava tehtäväsi · ' + esc(t.k) + '</p>' +
          '<h2 id="pl-seuraava-otsikko">' + esc(t.h) + '</h2><p>' + esc(t.p) + '</p></div>' +
          '<div class="pl-seuraava-toimi"><a class="btn-primary" href="' + esc(t.a) + '">' + esc(t.b) + ' →</a>' +
          '<a class="pl-pieni pl-profiili" href="' + ROOT + 'avainkortti.html" title="Avaa avainkorttisi">' + esc(fmtNick(S.nick)) + ' · taso ' + L.n + ' ' + esc(L.name) + (L.to ? ' · ' + (L.to - S.xp) + ' XP seuraavaan tasoon' : '') + ' <span aria-hidden="true">↗</span></a></div></section>';
        mount.innerHTML = wrap ? '<div class="container pl-sivu">' + html + '</div>' : html;
      });
    }
    renderers.push(draw);
    draw();
  }

  /* ---------- koodi: base64url(JSON + tarkistussumma) ---------- */
  function fnv(s) { var h = 0x811c9dc5; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); }
  function utf8(s) { return unescape(encodeURIComponent(s)); }
  function fromUtf8(b) { return decodeURIComponent(escape(b)); }
  var CRC = null;
  function crc32(s) {
    if (!CRC) { CRC = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; } }
    var b = utf8(s), crc = -1;
    for (var i = 0; i < b.length; i++) crc = (crc >>> 8) ^ CRC[(crc ^ b.charCodeAt(i)) & 255];
    return ((crc ^ -1) >>> 0).toString(36);
  }
  function b64u(s) { return btoa(utf8(s)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64u(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return fromUtf8(atob(s)); }

  function exportCode() {
    var h = S.h30 ? JSON.parse(JSON.stringify(S.h30)) : null;
    if (h) { var t = h30T(h); Object.keys(h.chk).forEach(function (d) { if (+d < t - 1) delete h.chk[d]; }); }
    var o = { v: 1, n: S.nick, c: S.created, x: S.xp,
      r: Object.keys(S.read).map(fnv).concat(S.orph || []),
      q: Object.keys(S.quiz).map(function (k) { return fnv(k) + '.' + S.quiz[k]; }),
      c: Object.keys(S.mc).map(function (k) { return fnv(k) + '.' + S.mc[k]; }),
      s: Object.keys(S.seen), a: [S.act.last, S.act.cur, S.act.best], b: Object.keys(S.bon),
      m: Object.keys(S.badges).map(function (k) { return k + '.' + String(S.badges[k]).replace(/-/g, ''); }),
      h: h, hh: S.h30hist, rd: S.rd,
      k: Object.keys(S.task).map(function (k) { return fnv(k) + '.' + String(S.task[k]).replace(/-/g, ''); }),
      d: Object.keys(S.rdt).map(function (k) { return fnv(k) + '.' + String(S.rdt[k]).replace(/-/g, ''); }), t: iso() };
    var j = JSON.stringify(o);
    return 'SP1.' + b64u(j + '|' + crc32(j));
  }
  function decodeCode(str) {
    str = String(str || '').replace(/\s+/g, '');
    if (!str) throw new Error('Liitä ensin koodi kenttään.');
    if (str.indexOf('SP1.') !== 0) throw new Error('Koodi ei ala tunnisteella SP1. Tarkista, että kopioit koko koodin.');
    var p;
    try { p = unb64u(str.slice(4)); } catch (e) { throw new Error('Koodi on vaurioitunut: siitä puuttuu merkkejä tai siinä on vääriä merkkejä.'); }
    var i = p.lastIndexOf('|');
    if (i < 0) throw new Error('Koodi on vaurioitunut: tarkistussumma puuttuu.');
    var j = p.slice(0, i);
    if (crc32(j) !== p.slice(i + 1)) throw new Error('Tarkistussumma ei täsmää. Koodista puuttuu merkki tai jokin merkki on väärin.');
    var o;
    try { o = JSON.parse(j); } catch (e) { throw new Error('Koodin sisältö ei ole luettavissa.'); }
    if (!isObj(o) || o.v !== 1) throw new Error('Tuntematon avainkortin versio.');
    return o;
  }
  function buildFromCode(o, A) {
    var map = {};
    Object.keys(A).forEach(function (k) { map[fnv(k)] = k; });
    POLUT.forEach(function (p) { p.keys.forEach(function (k) { map[fnv(k)] = k; }); });
    var n = fresh();
    n.nick = nickOk(o.n) ? String(o.n) : newNick();
    n.created = /^\d{4}-\d\d-\d\d$/.test(o.c) ? o.c : iso();
    n.xp = Math.max(0, Math.round(+o.x || 0));
    (Array.isArray(o.r) ? o.r : []).forEach(function (h) { h = String(h); if (map[h]) n.read[map[h]] = 1; else if (n.orph.indexOf(h) < 0) n.orph.push(h); });
    (Array.isArray(o.q) ? o.q : []).forEach(function (s) { var p = String(s).split('.'); if (map[p[0]]) n.quiz[map[p[0]]] = (+p[1] || 0); });
    (Array.isArray(o.s) ? o.s : []).forEach(function (k) { n.seen[String(k)] = 1; });
    if (Array.isArray(o.a)) n.act = { last: String(o.a[0] || ''), cur: +o.a[1] || 0, best: +o.a[2] || 0 };
    (Array.isArray(o.b) ? o.b : []).forEach(function (k) { n.bon[String(k)] = 1; });
    (Array.isArray(o.m) ? o.m : []).forEach(function (s) {
      var p = String(s).split('.'), d = p[1] || '';
      n.badges[p[0]] = /^\d{8}$/.test(d) ? d.slice(0, 4) + '-' + d.slice(4, 6) + '-' + d.slice(6) : iso();
    });
    n.h30 = cleanH30(o.h);
    n.h30hist = Array.isArray(o.hh) ? o.hh : [];
    if (isObj(o.rd)) n.rd = o.rd;
    function dated(list, into) { (Array.isArray(list) ? list : []).forEach(function (s) { var p = String(s).split('.'), d = p[1] || ''; if (map[p[0]] && /^\d{8}$/.test(d)) into[map[p[0]]] = d.slice(0, 4) + '-' + d.slice(4, 6) + '-' + d.slice(6); }); }
    dated(o.k, n.task); dated(o.d, n.rdt);
    (Array.isArray(o.c) ? o.c : []).forEach(function (s) { var p = String(s).split('.'); if (map[p[0]] && /^[0-9]{1,30}$/.test(p[1] || '')) n.mc[map[p[0]]] = p[1]; });
    n.saved = typeof o.t === 'string' ? o.t : iso();
    n.visit = { last: iso(), prev: iso() };
    n.bon.imp = 1;
    return clean(n);
  }

  /* ---------- PNG-vienti (canvas) ---------- */
  function canvasFor(W, H) {
    var dpr = window.devicePixelRatio || 1;
    var scale = Math.max(2, dpr * 2);
    scale = Math.min(scale, Math.sqrt(16000000 / (W * H)));
    scale = Math.max(scale, 2000 / W);
    var c = doc.createElement('canvas');
    c.width = Math.round(W * scale); c.height = Math.round(H * scale);
    var x = c.getContext('2d');
    x.scale(scale, scale);
    return { c: c, x: x };
  }
  var UI = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
  var MONO = 'ui-monospace, Consolas, "Courier New", monospace';
  function downloadCanvas(c, name) {
    function go(url, revoke) {
      var a = doc.createElement('a'); a.href = url; a.download = name; a.style.display = 'none';
      doc.body.appendChild(a); a.click();
      setTimeout(function () { if (revoke) URL.revokeObjectURL(url); if (a.parentNode) a.parentNode.removeChild(a); }, 1500);
    }
    if (c.toBlob) c.toBlob(function (b) { if (b) go(URL.createObjectURL(b), true); else go(c.toDataURL('image/png'), false); }, 'image/png');
    else go(c.toDataURL('image/png'), false);
  }
  function roundRect(x, X, Y, w, h, r) {
    x.beginPath(); x.moveTo(X + r, Y); x.lineTo(X + w - r, Y); x.quadraticCurveTo(X + w, Y, X + w, Y + r); x.lineTo(X + w, Y + h - r);
    x.quadraticCurveTo(X + w, Y + h, X + w - r, Y + h); x.lineTo(X + r, Y + h); x.quadraticCurveTo(X, Y + h, X, Y + h - r); x.lineTo(X, Y + r); x.quadraticCurveTo(X, Y, X + r, Y); x.closePath();
  }
  function wrapCode(code, x, maxW) {
    x.font = '500 17px ' + MONO;
    var cw = x.measureText('M').width || 10, per = Math.max(20, Math.floor(maxW / cw)), out = [];
    for (var i = 0; i < code.length; i += per) out.push(code.slice(i, i + per));
    return out;
  }
  function cardPng(code, total) {
    var W = 1100, L = level(S.xp), c = ctx();
    var probe = doc.createElement('canvas').getContext('2d');
    var lines = wrapCode(code, probe, W - 140);
    var H = 600 + lines.length * 24 + 90;
    var cv = canvasFor(W, H), x = cv.x;
    x.fillStyle = '#111'; x.fillRect(0, 0, W, H);
    var g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#c4301a'); g.addColorStop(1, '#f19a84');
    x.fillStyle = g; x.fillRect(0, 0, W, 10);
    x.fillStyle = '#f19a84'; x.font = '800 20px ' + UI; x.textBaseline = 'alphabetic';
    x.fillText('SUORAPUHE · AVAINKORTTI', 60, 70);
    x.fillStyle = '#9a958a'; x.font = '500 18px ' + UI; x.textAlign = 'right';
    x.fillText('Tallennettu ' + fiDate(iso()), W - 60, 70); x.textAlign = 'left';
    x.fillStyle = '#fff'; x.font = '900 54px ' + UI; x.fillText(fmtNick(S.nick), 60, 145);
    x.fillStyle = '#f19a84'; x.font = '800 28px ' + UI; x.fillText('Taso ' + L.n + ' · ' + L.name, 60, 195);
    roundRect(x, 60, 220, W - 120, 22, 11); x.fillStyle = '#2b2b2b'; x.fill();
    if (L.pct > 0) { roundRect(x, 60, 220, Math.max(22, (W - 120) * L.pct / 100), 22, 11); x.fillStyle = g; x.fill(); }
    x.fillStyle = '#cfcac0'; x.font = '600 20px ' + UI;
    x.fillText(S.xp + ' XP' + (L.to ? ' · ' + (L.to - S.xp) + ' XP tasoon ' + L.next : ' · korkein taso'), 60, 272);
    var stats = [['Putki', streak() + ' pv'], ['Pisin putki', S.act.best + ' pv'], ['Luettu', c.n + (total ? ' / ' + total : '')], ['Polut', POLUT.filter(function (p) { return pathStat(p).done; }).length + ' / ' + POLUT.length], ['Merkit', badgeCount() + ' / ' + BADGES.length]];
    var cw = (W - 120) / stats.length;
    stats.forEach(function (s, i) {
      var X = 60 + i * cw;
      x.fillStyle = '#9a958a'; x.font = '700 16px ' + UI; x.fillText(s[0].toUpperCase(), X, 325);
      x.fillStyle = '#fff'; x.font = '800 30px ' + UI; x.fillText(s[1], X, 362);
    });
    var earned = BADGES.filter(function (b) { return S.badges[b.id]; });
    x.font = '30px ' + UI;
    x.fillStyle = '#fff';
    x.fillText(earned.length ? earned.map(function (b) { return b.ic; }).join(' ') : 'Ei vielä merkkejä', 60, 420);
    x.fillStyle = '#9a958a'; x.font = '700 16px ' + UI;
    x.fillText('AVAINKOODI – syötä sivulla avainkortti.html kohtaan "Ota kortti käyttöön"', 60, 478);
    roundRect(x, 50, 492, W - 100, lines.length * 24 + 36, 12); x.fillStyle = '#1d1d1d'; x.fill();
    x.fillStyle = '#f3efe6'; x.font = '500 17px ' + MONO;
    lines.forEach(function (l, i) { x.fillText(l, 70, 524 + i * 24); });
    x.fillStyle = '#9a958a'; x.font = '500 16px ' + UI;
    x.fillText('Tieto on vain tässä kuvassa ja selaimessasi. Sivusto ei tiedä, kuka olet. suorapuhe.fi', 60, H - 40);
    return cv.c;
  }
  function h30Png(h) {
    var W = 1200, H = 675, cv = canvasFor(W, H), x = cv.x;
    var g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#1a1408'); g.addColorStop(1, '#111');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    var gold = x.createLinearGradient(0, 0, W, 0); gold.addColorStop(0, '#c4301a'); gold.addColorStop(1, '#f19a84');
    x.fillStyle = gold; x.fillRect(0, 0, W, 12);
    x.textAlign = 'center';
    x.font = '110px ' + UI; x.fillText('', W / 2, 170);
    x.fillStyle = '#f19a84'; x.font = '800 24px ' + UI; x.fillText('SUORAPUHE · 30 PÄIVÄN HAASTE', W / 2, 225);
    x.fillStyle = '#fff'; x.font = '900 50px ' + UI; x.fillText('Suoritin Suorapuheen 30 päivän haasteen', W / 2, 300);
    x.fillStyle = '#f19a84'; x.font = '800 36px ' + UI; x.fillText(fmtNick(S.nick), W / 2, 360);
    x.fillStyle = '#cfcac0'; x.font = '600 24px ' + UI;
    x.fillText('30/30 onnistunutta päivää · ' + h.rules.length + ' sääntöä · ' + fiDate(h.start) + '–' + fiDate(h30Date(h, 30)), W / 2, 410);
    var names = h30RuleTexts(h).slice(0, 12);
    x.font = '500 19px ' + UI; x.fillStyle = '#bdb7ab';
    var rows = [names.slice(0, 6), names.slice(6, 12)];
    rows.forEach(function (r, i) { if (r.length) x.fillText(r.join(' · '), W / 2, 470 + i * 34, W - 100); });
    x.fillStyle = '#9a958a'; x.font = '500 18px ' + UI;
    x.fillText('Kuri, keho ja mieli kuntoon · suorapuhe.fi', W / 2, H - 45);
    return cv.c;
  }

  /* ---------- kertaus: kysymyksiä noin viikko sitten luetuista artikkeleista ---------- */
  function kertaus(host) {
    if (!host || dead || !window.fetch) return;
    var t = iso(), keys = Object.keys(S.rdt || {});
    if (!keys.length) return;
    fetch(ROOT + 'kertaus.json', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (K) {
      var byKey = {};
      Object.keys(K || {}).forEach(function (rel) { byKey[keyOfRel(rel)] = { rel: rel, d: K[rel] }; });
      var cand = keys.filter(function (k) { var d = diffDays(S.rdt[k], t); return byKey[k] && d >= 5 && d <= 21; });
      if (!cand.length) cand = keys.filter(function (k) { return byKey[k] && diffDays(S.rdt[k], t) >= 2; });
      if (!cand.length) return;
      cand.sort(function (a, b) { return Math.abs(diffDays(S.rdt[a], t) - 7) - Math.abs(diffDays(S.rdt[b], t) - 7); });
      var seed = +t.replace(/-/g, ''), picks = [];
      cand.slice(0, 3).forEach(function (k, i) {
        var e = byKey[k], qs = e.d.q || [];
        if (qs.length) picks.push({ rel: e.rel, title: e.d.t, q: qs[(seed + i) % qs.length] });
      });
      if (!picks.length) return;
      var box = doc.createElement('section');
      box.className = 'pl-kertaus tarkista';
      box.setAttribute('aria-labelledby', 'pl-kertaus-otsikko');
      box.innerHTML = '<h2 id="pl-kertaus-otsikko">Kertaa: muistatko vielä?</h2><p class="pl-kertaus-ingressi">Asia jää mieleen, kun palautat sen muistiin noin viikon päästä. Vastaa ensin mielessäsi ja avaa vasta sitten.</p>' +
        picks.map(function (p) { return '<details><summary>' + esc(p.q[0]) + '</summary><p>' + esc(p.q[1]) + ' <a href="' + esc(ROOT + p.rel) + '">' + esc(p.title) + ' →</a></p></details>'; }).join('');
      host.appendChild(box);
    }).catch(function () {});
  }

  /* ---------- avainkorttisivu ---------- */
  function avainkortti() {
    var mK = $('pl-kortti');
    if (!mK) return;
    var mNick = $('pl-nimimerkki'), mBadges = $('pl-merkit'), mSave = $('pl-tallenna'), mImp = $('pl-tuo'), mDel = $('pl-poista');
    var total = 0;

    function stat(ic, k, v) { return '<div><dt><span aria-hidden="true">' + ic + '</span> ' + k + '</dt><dd>' + v + '</dd></div>'; }
    function drawCard() {
      if (dead) return;
      articles().then(function (A) {
        total = Object.keys(A).length;
        var L = level(S.xp), c = ctx(), st = streak();
        var pDone = POLUT.filter(function (p) { return pathStat(p).done; });
        var h = S.h30, hLine = '';
        if (h && !h30Finished(h)) { var t = h30T(h); hLine = t < 1 ? '30 päivän haaste alkaa ' + fiDate(h.start) + '.' : '30 päivän haaste: päivä ' + Math.min(t, 30) + '/30 · ' + h30Count(h) + ' onnistunutta · putki ' + h30Streak(h) + ' pv.'; }
        mK.innerHTML = '<div class="pl-kortti">' +
          '<div class="pl-kortti-yla"><span>SUORAPUHE · AVAINKORTTI</span><span>Taso ' + L.n + '/' + LEVELS.length + '</span></div>' +
          '<p class="pl-kortti-nimi">' + esc(fmtNick(S.nick)) + '</p>' +
          '<p class="pl-kortti-taso"><b>' + esc(L.name) + '</b> – ' + esc(L.txt) + '</p>' +
          '<div class="pl-xp-palkki" role="progressbar" aria-label="Kokemuspisteet tasolla ' + esc(L.name) + '" aria-valuemin="' + L.from + '" aria-valuemax="' + (L.to || S.xp) + '" aria-valuenow="' + S.xp + '" aria-valuetext="' + S.xp + ' XP"><i style="width:' + L.pct + '%"></i></div>' +
          '<p class="pl-xp-teksti"><b>' + S.xp + ' XP</b>' + (L.to ? ' · vielä ' + (L.to - S.xp) + ' XP tasoon ' + esc(L.next) : ' · korkein taso') + '</p>' +
          '<dl class="pl-tilastot">' + stat('', 'Putki', st + ' pv') + stat('', 'Pisin putki', S.act.best + ' pv') + stat('', 'Luettu', c.n + ' / ' + (total || '–')) +
          stat('', 'Polut', pDone.length + ' / ' + POLUT.length) + stat('', 'Merkit', badgeCount() + ' / ' + BADGES.length) + '</dl>' +
          (pDone.length ? '<p class="pl-kortti-rivi">Suoritetut polut: ' + pDone.map(function (p) { return p.emoji + ' ' + esc(p.name); }).join(' · ') + '</p>' : '<p class="pl-kortti-rivi">Ei vielä suoritettuja oppimispolkuja. <a href="' + ROOT + 'aloita.html">Valitse polku →</a></p>') +
          (hLine ? '<p class="pl-kortti-rivi">' + esc(hLine) + ' <a href="' + ROOT + '30-paivan-haaste.html">Avaa haaste →</a></p>' : '') +
          '<p class="pl-kortti-rivi pl-himmea">Kortti luotu ' + fiDate(S.created) + (S.saved ? ' · viimeksi tallennettu ' + fiDate(S.saved) : ' · <b>ei vielä tallennettu</b>') + '</p>' +
          '</div>';
      });
    }

    function drawNick() {
      if (!mNick || dead) return;
      if (mNick) mNick.innerHTML = '';
    }

    function drawBadges() {
      if (!mBadges || dead) return;
      mBadges.innerHTML = '<p class="pl-pieni">' + badgeCount() + ' / ' + BADGES.length + ' ansaittu.</p><ul class="pl-merkit">' + BADGES.map(function (b) {
        var d = S.badges[b.id];
        return '<li class="pl-merkki' + (d ? ' is-ok' : ' is-lukittu') + '"><span class="pl-merkki-ikoni" aria-hidden="true">' + b.ic + '</span>' +
          '<span class="pl-merkki-nimi">' + esc(b.name) + '</span><span class="pl-merkki-miten">' + esc(b.how) + '</span>' +
          '<span class="pl-merkki-tila">' + (d ? '✓ Ansaittu ' + fiDate(d) : 'Lukittu') + '</span></li>';
      }).join('') + '</ul>';
    }

    function drawSave() {
      if (!mSave || dead) return;
      mSave.innerHTML = '<div class="pl-napit"><button type="button" class="pl-btn pl-btn-ensisijainen" data-pl="koodi" aria-expanded="false" aria-controls="pl-koodi-alue">Näytä avainkoodi</button>' +
        '<button type="button" class="pl-btn" data-pl="png">Lataa kortti kuvana (PNG)</button></div>' +
        '<div id="pl-koodi-alue" class="pl-koodi-alue" hidden><label for="pl-koodi">Avainkoodisi – kopioi ja säilytä turvassa (esim. muistiinpanoissa tai salasanojen hallinnassa)</label>' +
        '<textarea id="pl-koodi" readonly rows="5" spellcheck="false"></textarea>' +
        '<div class="pl-napit"><button type="button" class="pl-btn pl-btn-ensisijainen" data-pl="kopioi">Kopioi koodi</button></div></div>' +
        '<p class="pl-pieni" id="pl-tallenna-tila" aria-live="polite"></p>';
    }

    function drawImport() {
      if (!mImp || dead) return;
      mImp.innerHTML = '<label for="pl-tuo-koodi">Liitä avainkoodi (alkaa SP1.)</label>' +
        '<textarea id="pl-tuo-koodi" rows="4" spellcheck="false" autocomplete="off" placeholder="SP1.…"></textarea>' +
        '<div class="pl-napit"><button type="button" class="pl-btn pl-btn-ensisijainen" data-pl="tarkista">Tarkista koodi</button></div>' +
        '<div id="pl-tuo-tila" aria-live="polite"></div>';
    }

    function drawDelete() {
      if (!mDel) return;
      if (dead) { mDel.innerHTML = '<p class="pl-huom" tabindex="-1" id="pl-poistettu">Tiedot poistettu tästä selaimesta. <a href="' + ROOT + 'avainkortti.html">Lataa sivu uudelleen</a>, jos haluat aloittaa alusta uudella kortilla.</p>'; return; }
      mDel.innerHTML = '<div class="pl-napit"><button type="button" class="pl-btn pl-btn-vaara" data-pl="poista" aria-expanded="false" aria-controls="pl-poista-vahvistus">Poista kaikki tietoni</button></div>' +
        '<div id="pl-poista-vahvistus" class="pl-vahvistus pl-vahvistus-vaara" hidden><p><b>Poistetaanko kaikki?</b> Tästä selaimesta poistetaan avainkortti (XP, taso, merkit, putki, 30 päivän haaste), artikkelien ✓ Luettu -merkinnät ja 12 viikon haasteen edistyminen. Tätä ei voi perua. Jos haluat säilyttää edistymisesi, tallenna avainkortti ensin.</p>' +
        '<div class="pl-napit"><button type="button" class="pl-btn pl-btn-vaara" data-pl="poista-ok">Poista pysyvästi</button><button type="button" class="pl-btn" data-pl="poista-peru">Peruuta</button></div></div>';
    }

    function markSaved(what) {
      S.saved = iso(); save(); checkBadges();
      var t = $('pl-tallenna-tila'); if (t) t.textContent = what;
      drawCard();
    }

    var pending = null;
    doc.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-pl]') : null;
      if (!b || dead) return;
      var act = b.getAttribute('data-pl');
      if (act === 'koodi') {
        var al = $('pl-koodi-alue'); al.hidden = !al.hidden; b.setAttribute('aria-expanded', String(!al.hidden));
        if (!al.hidden) { var ta = $('pl-koodi'); ta.value = exportCode(); ta.focus(); ta.select(); markSaved('Koodi luotu. Kopioi se talteen. Koodi sisältää kaiken edistymisesi tältä päivältä.'); }
      } else if (act === 'kopioi') {
        var ta2 = $('pl-koodi'); ta2.value = exportCode();
        var ok = function () { markSaved('✓ Koodi kopioitu leikepöydälle. Säilytä se turvallisessa paikassa.'); };
        var fallback = function () { ta2.focus(); ta2.select(); var r = false; try { r = doc.execCommand('copy'); } catch (er) { r = false; } if (r) ok(); else { var t2 = $('pl-tallenna-tila'); if (t2) t2.textContent = 'Kopiointi ei onnistunut automaattisesti. Koodi on valittuna – kopioi se itse (Ctrl+C tai pitkä painallus).'; } };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta2.value).then(ok, fallback); else fallback();
      } else if (act === 'png') {
        try { downloadCanvas(cardPng(exportCode(), total), 'suorapuhe-avainkortti.png'); markSaved('✓ Kortti tallennettu kuvana (suorapuhe-avainkortti.png). Koodi on kuvassa tekstinä.'); }
        catch (er) { var t3 = $('pl-tallenna-tila'); if (t3) t3.textContent = 'Kuvan luonti ei onnistunut tässä selaimessa. Käytä koodia.'; }
      } else if (act === 'tarkista') {
        var box = $('pl-tuo-tila');
        var o;
        try { o = decodeCode($('pl-tuo-koodi').value); } catch (er) { box.innerHTML = '<p class="pl-virhe">' + esc(er.message) + '</p>'; return; }
        box.innerHTML = '<p class="pl-pieni">Tarkistetaan…</p>';
        articles().then(function (A) {
          pending = buildFromCode(o, A);
          var L2 = level(pending.xp), n2 = Object.keys(pending.read).filter(isArticleKey).length;
          box.innerHTML = '<div class="pl-vahvistus" tabindex="-1" id="pl-tuo-vahvistus"><p><b>Koodi on kunnossa.</b> Kortti: <b>' + esc(fmtNick(pending.nick)) + '</b> · taso ' + L2.n + ' ' + esc(L2.name) + ' · ' + pending.xp + ' XP · ' + n2 + ' luettua artikkelia · ' + Object.keys(pending.badges).length + ' merkkiä' + (pending.saved ? ' · tallennettu ' + fiDate(pending.saved) : '') + '.</p>' +
            '<p>Tämä <b>korvaa</b> nykyisen korttisi (' + esc(fmtNick(S.nick)) + ', ' + S.xp + ' XP) tässä selaimessa. Nykyistä korttia ei voi palauttaa, ellet ole tallentanut sitä.</p>' +
            '<div class="pl-napit"><button type="button" class="pl-btn pl-btn-ensisijainen" data-pl="tuo-ok">Korvaa nykyinen kortti</button><button type="button" class="pl-btn" data-pl="tuo-peru">Peruuta</button></div></div>';
          $('pl-tuo-vahvistus').focus();
        });
      } else if (act === 'tuo-ok' && pending) {
        S = pending; pending = null; save(); checkPaths(); checkBadges(true);
        $('pl-tuo-koodi').value = '';
        $('pl-tuo-tila').innerHTML = '<p class="pl-ok">✓ Kortti otettu käyttöön. Tervetuloa takaisin, ' + esc(fmtNick(S.nick)) + '.</p>';
        refresh();
      } else if (act === 'tuo-peru') {
        pending = null; $('pl-tuo-tila').innerHTML = '<p class="pl-pieni">Peruttu. Nykyinen kortti säilyi.</p>';
      } else if (act === 'poista') {
        var v = $('pl-poista-vahvistus'); v.hidden = !v.hidden; b.setAttribute('aria-expanded', String(!v.hidden));
      } else if (act === 'poista-peru') {
        $('pl-poista-vahvistus').hidden = true;
      } else if (act === 'poista-ok') {
        wipeAll();
        drawDelete();
        [mK, mNick, mBadges, mSave, mImp].forEach(function (m) { if (m) m.innerHTML = ''; });
        var nx = $('pl-seuraava'); if (nx) nx.innerHTML = '';
        var p = $('pl-poistettu'); if (p) p.focus();
      }
    });

    renderers.push(function () { drawCard(); drawBadges(); });
    drawCard(); drawNick(); drawBadges(); drawSave(); drawImport(); drawDelete();
    renderNext($('pl-seuraava'), false);
  }

  function wipeAll() {
    dead = true;
    try { LS.removeItem(KEY); LS.removeItem(KEY + '_rikki'); LS.removeItem('sp_haaste_v1'); } catch (e) {}
    var exp = ';expires=Thu, 01 Jan 1970 00:00:00 GMT;SameSite=Lax';
    ['/suorapuhe/', ROOT_PATH, '/'].forEach(function (p) { doc.cookie = 'sp_read=' + exp + ';path=' + p; });
    renderChip();
  }

  /* ---------- 30 päivän haaste -sivu ---------- */
  function h30Rules() {
    var out = [];
    each(doc.querySelectorAll('#h30-saannot [data-saanto]'), function (li) {
      var t = li.querySelector('.h30-s-teksti');
      out.push({ id: li.getAttribute('data-saanto'), grp: li.getAttribute('data-ryhma') || 'tee', def: li.getAttribute('data-oletus') === '1',
        text: (t ? t.textContent : li.textContent).replace(/\s+/g, ' ').trim(),
        why: Array.prototype.map.call(li.querySelectorAll('a.h30-miksi'), function (a) { return { href: a.getAttribute('href'), t: a.textContent.trim() }; }) });
    });
    return out;
  }
  var RULES = null;
  function ruleById(id) { return (RULES || []).filter(function (r) { return r.id === id; })[0]; }
  function ruleText(h, id) {
    var r = ruleById(id);
    if (id === 'vapaa' && h && h.custom) return '30 × ' + h.custom;
    return r ? r.text : id;
  }
  function h30RuleTexts(h) { return h.rules.map(function (id) { return ruleText(h, id); }); }
  function whyLinks(r) {
    if (!r || !r.why.length) return '';
    return ' <span class="h30-miksi-linkit">' + r.why.map(function (w) { return '<a href="' + esc(w.href) + '">' + esc(w.t) + '</a>'; }).join(' · ') + '</span>';
  }

  function h30Page() {
    var app = $('pl-h30-app');
    if (!app) return;
    RULES = h30Rules();
    var staticList = $('h30-saannot');
    if (staticList) staticList.hidden = true;
    var flash = '';

    var GROUPS = [['ei', 'EI-säännöt', 'Asiat, jotka jätät pois 30 päiväksi.'], ['tee', 'TEE-säännöt', 'Asiat, jotka teet joka päivä.'], ['lisa', 'Lisähaasteet', 'Valinnaisia. Ota mukaan, jos haluat tiukemman jakson.']];

    function setup() {
      var prev = S.h30hist.length ? S.h30hist[S.h30hist.length - 1] : null;
      var sel = prev && Array.isArray(prev.rules) ? prev.rules : RULES.filter(function (r) { return r.def; }).map(function (r) { return r.id; });
      var custom = prev && prev.custom ? prev.custom : '';
      var h = '<form id="h30-aloitus" class="h30-kortti" novalidate><h2>Valitse säännöt</h2>' +
        '<p>Oletuksena kaikki perussäännöt ovat päällä. Poista ne, joihin et tällä kertaa sitoudu – mutta älä poista mitään vain siksi, että se tuntuu vaikealta. <b>Valinta lukittuu 30 päiväksi.</b></p>';
      GROUPS.forEach(function (g) {
        var rs = RULES.filter(function (r) { return r.grp === g[0]; });
        if (!rs.length) return;
        h += '<fieldset class="h30-ryhma"><legend>' + g[1] + '</legend><p class="pl-pieni">' + g[2] + '</p><ul>';
        rs.forEach(function (r) {
          var on = sel.indexOf(r.id) >= 0;
          h += '<li><input type="checkbox" id="h30-s-' + esc(r.id) + '" name="saanto" value="' + esc(r.id) + '"' + (on ? ' checked' : '') + '>' +
            '<label for="h30-s-' + esc(r.id) + '">' + esc(r.text) + '</label>' + whyLinks(r);
          if (r.id === 'vapaa') h += '<div class="h30-vapaa"><label for="h30-vapaa-nimi">Liikkeen nimi</label><input type="text" id="h30-vapaa-nimi" maxlength="40" autocomplete="off" placeholder="esim. vatsarutistus, leuanveto, burpee" value="' + esc(custom) + '"></div>';
          h += '</li>';
        });
        h += '</ul></fieldset>';
      });
      h += '<fieldset class="h30-ryhma"><legend>Aloituspäivä</legend><div class="h30-radiot">' +
        '<label><input type="radio" name="h30-alku" value="0" checked> Tänään (' + fiDate(iso()) + ')</label>' +
        '<label><input type="radio" name="h30-alku" value="1"> Huomenna (' + fiDate(addDays(iso(), 1)) + ')</label></div></fieldset>' +
        '<p class="pl-virhe" id="h30-virhe" aria-live="assertive"></p>' +
        '<button type="submit" class="pl-btn pl-btn-ensisijainen pl-btn-iso">Lukitse säännöt ja aloita</button></form>';
      return h;
    }

    function calendar(h) {
      var t = h30T(h), out = '<ol class="h30-kalenteri" aria-label="30 päivän kalenteri">';
      var names = { d: 'onnistui', p: 'osittain', m: 'jäi väliin', tanaan: 'tänään, kuittaamatta', avoin: 'kuittaamatta, aikaa klo 12 asti', tulossa: 'tulossa' };
      var marks = { d: '✓', p: '½', m: '–', tanaan: '•', avoin: '!', tulossa: '' };
      for (var d = 1; d <= 30; d++) {
        var s = h30Stat(h, d);
        out += '<li class="h30-pv is-' + s + (d === t ? ' is-nyt' : '') + '"><span class="h30-pv-nro">' + d + '</span><span class="h30-pv-merkki" aria-hidden="true">' + marks[s] + '</span><span class="pl-sr">Päivä ' + d + ' (' + fiDate(h30Date(h, d)) + '): ' + names[s] + '</span></li>';
      }
      out += '</ol><p class="h30-selite" aria-hidden="true"><span class="is-d">✓ onnistui</span><span class="is-p">½ osittain</span><span class="is-m">– väliin</span><span class="is-tanaan">• tänään</span><span class="is-tulossa">tulossa</span></p>';
      return out;
    }

    function checkCard(h, d) {
      var date = h30Date(h, d), chk = h.chk[d] || [], st = h.days[d];
      var title = d === h30T(h) ? 'Tänään · päivä ' + d + '/30' : 'Eilinen · päivä ' + d + '/30 – kuittaa kello 12 mennessä';
      var out = '<form class="h30-kortti h30-kuittaus" data-paiva="' + d + '"><h2>' + esc(title) + '</h2>' +
        '<p class="h30-rehellisyys" role="note"><b>Voit valehdella tässä.</b> Mutta et valehtele kenellekään muulle kuin itsellesi – ja se on haitallista.</p>' +
        (st === 'p' ? '<p class="h30-osittain">Kuitattu osittain. Jos teet loputkin vielä tänään, voit kuitata päivän uudelleen.</p>' : '') + '<ul class="h30-lista">';
      h.rules.forEach(function (id) {
        var r = ruleById(id), auto = id === 'lue', on = auto ? readOn(date) : chk.indexOf(id) >= 0;
        out += '<li><input type="checkbox" id="h30-k-' + d + '-' + esc(id) + '" data-saanto="' + esc(id) + '"' + (on ? ' checked' : '') + (auto ? ' disabled' : '') + '>' +
          '<label for="h30-k-' + d + '-' + esc(id) + '">' + esc(ruleText(h, id)) + (auto ? ' <small>' + (on ? '(kuittautui luetusta artikkelista)' : '(kuittautuu automaattisesti, kun luet artikkelin loppuun – <a href="' + ROOT + 'aloita.html">valitse artikkeli</a>)') + '</small>' : '') + '</label>' + (auto ? '' : whyLinks(r)) + '</li>';
      });
      var n = h.rules.filter(function (id) { return id === 'lue' ? readOn(date) : chk.indexOf(id) >= 0; }).length;
      out += '</ul><p class="h30-laskuri" aria-live="polite">' + n + ' / ' + h.rules.length + ' kuitattu</p>' +
        '<button type="submit" class="pl-btn pl-btn-ensisijainen pl-btn-iso">Kuittaa päivä ' + d + '</button>' +
        '<p class="pl-pieni">Päivä onnistuu vain, jos kaikki valitut säännöt on kuitattu. Muuten päivä merkitään osittaiseksi ja putki katkeaa.</p></form>';
      return out;
    }

    function reminder(h) {
      return '<section class="h30-kortti"><h2>Muistutus</h2><p>Luo kalenteriisi toistuva päivittäinen muistutus jäljellä oleville päiville. Tiedosto luodaan selaimessasi – mitään ei lähetetä minnekään.</p>' +
        '<div class="pl-rivi"><label for="h30-aika">Kellonaika</label><input type="time" id="h30-aika" value="' + esc(h.time) + '">' +
        '<button type="button" class="pl-btn" data-h30="ics">Lisää päivittäinen muistutus kalenteriin</button></div><p class="pl-pieni" id="h30-ics-tila" aria-live="polite"></p></section>';
    }

    function rulesLocked(h) {
      return '<section class="h30-kortti"><h2>Sääntösi <small>lukittu ' + fiDate(h30Date(h, 30)) + ' asti</small></h2><ul class="h30-lukitut">' +
        h.rules.map(function (id) { return '<li>' + esc(ruleText(h, id)) + whyLinks(ruleById(id)) + '</li>'; }).join('') + '</ul></section>';
    }

    function active(h) {
      var t = h30T(h), out = '';
      var streakNow = h30Streak(h), okN = h30Count(h);
      out += '<div class="h30-tila"><div><span class="h30-iso">' + (t < 1 ? '0' : Math.min(t, 30)) + '<small>/30</small></span><span>päivä</span></div>' +
        '<div><span class="h30-iso">' + streakNow + '</span><span>putki</span></div><div><span class="h30-iso">' + okN + '</span><span>onnistunutta</span></div></div>';
      var broken = false;
      for (var d = 1; d < Math.min(t, 31); d++) { var s = h30Stat(h, d); if (s === 'p' || s === 'm') broken = true; }
      if (broken) out += '<div class="h30-kortti h30-katkesi"><p><b>Putki on katkennut tällä jaksolla.</b> XP ja historia säilyvät. Voit jatkaa tätä jaksoa loppuun – tai aloittaa puhtaan 30 päivän jakson huomenna. Haasteen merkki vaatii 30 onnistunutta päivää peräkkäin.</p>' +
        '<div class="pl-napit"><button type="button" class="pl-btn" data-h30="uusi-huomenna">Aloita uusi jakso huomenna samoilla säännöillä</button></div></div>';
      var grid = '<div class="h30-ruudukko"><div class="h30-paa">';
      if (t < 1) grid += '<div class="h30-kortti"><h2>Haaste alkaa ' + fiDate(h.start) + '</h2><p>Säännöt on lukittu. Valmistaudu tänään: tyhjennä kaapista herkut, poista somesovellukset puhelimen etusivulta ja laita vesipullo esille.</p></div>';
      if (h30Open(h, t - 1) && h.days[t - 1] !== 'd') grid += checkCard(h, t - 1);
      if (t >= 1 && t <= 30) grid += h.days[t] === 'd' ? '<div class="h30-kortti h30-valmis"><h2>✓ Päivä ' + t + '/30 onnistui</h2><p>Hyvä. Huominen ratkaistaan huomenna. Nyt lepo, uni ja ruudut kiinni ajoissa.</p></div>' : checkCard(h, t);
      grid += '</div><div class="h30-sivu"><section class="h30-kortti"><h2>Kalenteri</h2>' + calendar(h) + '</section>' + rulesLocked(h) + reminder(h) +
        '<div class="h30-kortti"><button type="button" class="pl-btn pl-btn-vaara" data-h30="keskeyta">Keskeytä haaste</button><p class="pl-pieni">Keskeytetty jakso siirtyy historiaan. XP säilyy.</p></div></div></div>';
      return out + grid;
    }

    function finished(h) {
      var okN = h30Count(h);
      if (h.done) {
        return '<div class="h30-kortti h30-juhla"><p class="h30-juhla-ikoni" aria-hidden="true"></p><h2>30/30. Teit sen.</h2>' +
          '<p>Kolmekymmentä päivää peräkkäin ilman tekosyitä. Et tehnyt sitä kenellekään muulle, ja juuri siksi se merkitsee. Nyt tiedät, mihin pystyt, kun päätät.</p>' +
          '<p><b>+' + XP.h30 + ' XP</b> ja merkki 30 päivän haaste on lisätty avainkorttiisi.</p>' +
          '<div class="pl-napit"><button type="button" class="pl-btn pl-btn-ensisijainen" data-h30="png">Lataa saavutuskuva (PNG)</button><a class="pl-btn" href="' + ROOT + 'avainkortti.html">Avainkorttisi →</a></div>' +
          '<p class="pl-pieni">Kuvassa on vain satunnainen tunnuksesi, ei henkilötietoja.</p>' +
          '<div class="pl-napit"><button type="button" class="pl-btn" data-h30="uusi">Aloita uusi 30 päivän jakso</button></div></div>' + '<section class="h30-kortti"><h2>Jaksosi</h2>' + calendar(h) + '</section>';
      }
      return '<div class="h30-kortti"><h2>Jakso päättyi: ' + okN + '/30 onnistunutta päivää</h2>' +
        '<p>Et saanut 30 päivää putkeen tällä kertaa. Se ei ole epäonnistuminen, se on mittaus: nyt tiedät, mikä sääntö kaatuu ensimmäisenä. Aloita uusi jakso ja ole sen säännön kanssa valmiimpi.</p>' +
        '<div class="pl-napit"><button type="button" class="pl-btn pl-btn-ensisijainen" data-h30="uusi">Aloita uusi 30 päivän jakso</button></div></div><section class="h30-kortti"><h2>Jaksosi</h2>' + calendar(h) + '</section>';
    }

    function history() {
      if (!S.h30hist.length) return '';
      return '<section class="h30-kortti h30-historia"><h2>Aiemmat jaksot</h2><ul>' + S.h30hist.slice().reverse().map(function (r) {
        return '<li>' + (r.s ? fiDate(r.s) : '?') + ' – ' + (r.e ? fiDate(r.e) : '?') + ': ' + (+r.ok || 0) + '/30 onnistunutta' + (r.done ? ' · suoritettu' : '') + '</li>';
      }).join('') + '</ul></section>';
    }

    function draw() {
      if (dead) { app.innerHTML = ''; return; }
      var h = S.h30, html = flash ? '<p class="pl-ok h30-flash" tabindex="-1">' + esc(flash) + '</p>' : '';
      if (!h) html += setup();
      else if (h30Finished(h)) html += finished(h);
      else html += active(h);
      html += history();
      app.innerHTML = html;
      var f = app.querySelector('.h30-flash'); if (f) { f.focus(); flash = ''; }
    }

    function finishCheck(h) {
      if (h30AllDone(h) && !h.done) {
        h.done = iso(); S.bon.h30done = 1; save();
        gain(XP.h30, '30 päivän haaste suoritettu');
        checkBadges();
      }
    }
    function archive(h) {
      S.h30hist.push({ s: h.start, e: iso(), ok: h30Count(h), done: !!h.done, rules: h.rules, custom: h.custom });
      S.h30hist = S.h30hist.slice(-20);
      S.h30 = null;
    }

    app.addEventListener('change', function (e) {
      var el = e.target, h = S.h30;
      if (el.name === 'saanto' && el.value === 'vapaa') { var n = $('h30-vapaa-nimi'); if (n && el.checked) n.focus(); }
      var form = el.closest ? el.closest('.h30-kuittaus') : null;
      if (!form || !h) return;
      var d = +form.getAttribute('data-paiva'), id = el.getAttribute('data-saanto');
      if (!id || id === 'lue') return;
      var list = (h.chk[d] || []).filter(function (x) { return x !== id; });
      if (el.checked) list.push(id);
      h.chk[d] = list; save();
      var date = h30Date(h, d);
      var n2 = h.rules.filter(function (r) { return r === 'lue' ? readOn(date) : list.indexOf(r) >= 0; }).length;
      var c = form.querySelector('.h30-laskuri'); if (c) c.textContent = n2 + ' / ' + h.rules.length + ' kuitattu';
    });

    app.addEventListener('submit', function (e) {
      e.preventDefault();
      var form = e.target;
      if (form.id === 'h30-aloitus') {
        var ids = Array.prototype.map.call(form.querySelectorAll('input[name="saanto"]:checked'), function (i) { return i.value; });
        var err = $('h30-virhe'), custom = '';
        if (!ids.length) { err.textContent = 'Valitse vähintään yksi sääntö.'; return; }
        if (ids.indexOf('vapaa') >= 0) {
          custom = String(($('h30-vapaa-nimi') || {}).value || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 40);
          if (!custom) { err.textContent = 'Anna vapaavalintaiselle liikkeelle nimi tai poista sääntö.'; $('h30-vapaa-nimi').focus(); return; }
        }
        var tomorrow = (form.querySelector('input[name="h30-alku"]:checked') || {}).value === '1';
        S.h30 = { start: tomorrow ? addDays(iso(), 1) : iso(), rules: ids, custom: custom, time: '20:00', days: {}, chk: {}, xp: {}, done: '' };
        save();
        flash = tomorrow ? 'Säännöt lukittu. Haaste alkaa huomenna.' : 'Säännöt lukittu. Päivä 1/30 alkaa nyt.';
        draw(); renderChip();
        return;
      }
      if (form.classList.contains('h30-kuittaus') && S.h30) {
        var h = S.h30, d = +form.getAttribute('data-paiva');
        if (!h30Open(h, d)) { flash = 'Tämän päivän kuittausaika on päättynyt.'; draw(); return; }
        var date = h30Date(h, d), chk = h.chk[d] || [];
        var ok = h.rules.every(function (id) { return id === 'lue' ? readOn(date) : chk.indexOf(id) >= 0; });
        h.days[d] = ok ? 'd' : 'p';
        var want = ok ? XP.dayOk : XP.dayPart, had = +h.xp[d] || 0;
        if (want > had) h.xp[d] = want;
        save();
        if (want > had) gain(want - had, ok ? 'Päivä ' + d + '/30 onnistui' : 'Päivä ' + d + '/30 kuitattu osittain');
        if (ok) markActive(date);
        finishCheck(h);
        checkBadges();
        flash = ok ? '✓ Päivä ' + d + '/30 onnistui. Putki: ' + h30Streak(h) + ' päivää.' : 'Päivä ' + d + '/30 kuitattu osittain. ' + (h.days[d - 1] === 'd' ? 'Putki katkesi' : 'Putki alkaa vasta onnistuneesta päivästä') + ' – rehellisesti merkitty on parempi kuin kaunisteltu. XP ja historia säilyvät.';
        draw(); renderChip();
      }
    });

    app.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-h30]') : null;
      if (!b) return;
      var act = b.getAttribute('data-h30'), h = S.h30;
      if (act === 'ics' && h) {
        var tm = ($('h30-aika') || {}).value || '20:00';
        if (!/^\d\d:\d\d$/.test(tm)) tm = '20:00';
        h.time = tm; save();
        var t = h30T(h), from = t < 1 ? h.start : iso(), count = 30 - Math.max(0, t - 1);
        if (count < 1) return;
        var blob = new Blob([ics(from, tm, count)], { type: 'text/calendar;charset=utf-8' });
        var url = URL.createObjectURL(blob), a = doc.createElement('a');
        a.href = url; a.download = 'suorapuhe-30-paivan-haaste.ics'; a.style.display = 'none';
        doc.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(url); if (a.parentNode) a.parentNode.removeChild(a); }, 1500);
        var st = $('h30-ics-tila'); if (st) st.textContent = '✓ Kalenteritiedosto luotu: ' + count + ' päivittäistä muistutusta klo ' + tm + ' alkaen ' + fiDate(from) + '. Avaa tiedosto, niin kalenterisi lisää sen.';
      } else if (act === 'png' && h) {
        try { downloadCanvas(h30Png(h), 'suorapuhe-30-paivan-haaste.png'); } catch (er) {}
      } else if (act === 'uusi' && h) {
        archive(h); save(); draw(); renderChip();
      } else if (act === 'uusi-huomenna' && h) {
        if (!window.confirm('Aloitetaanko uusi 30 päivän jakso huomenna samoilla säännöillä? Nykyinen jakso siirtyy historiaan. XP säilyy.')) return;
        var rules = h.rules, custom = h.custom, time = h.time;
        archive(h);
        S.h30 = { start: addDays(iso(), 1), rules: rules, custom: custom, time: time, days: {}, chk: {}, xp: {}, done: '' };
        save(); flash = 'Uusi jakso alkaa huomenna. Puhdas pöytä.'; draw(); renderChip();
      } else if (act === 'keskeyta' && h) {
        if (!window.confirm('Keskeytetäänkö 30 päivän haaste? Jakso siirtyy historiaan, XP säilyy.')) return;
        archive(h); save(); flash = 'Haaste keskeytetty. Voit aloittaa uuden jakson milloin vain.'; draw(); renderChip();
      }
    });

    renderers.push(function () { var a = doc.activeElement; if (a && app.contains(a) && /INPUT|TEXTAREA/.test(a.tagName)) return; draw(); });
    draw();
  }

  function ics(from, tm, count) {
    function e(s) { return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'); }
    function fold(line) { var out = [], b = line; while (utf8(b).length > 73) { var i = 60; out.push(b.slice(0, i)); b = ' ' + b.slice(i); } out.push(b); return out.join('\r\n'); }
    var d = from.replace(/-/g, ''), hm = tm.replace(':', '') + '00';
    var now = new Date(), stamp = now.getUTCFullYear() + pad(now.getUTCMonth() + 1) + pad(now.getUTCDate()) + 'T' + pad(now.getUTCHours()) + pad(now.getUTCMinutes()) + pad(now.getUTCSeconds()) + 'Z';
    var uid = Date.now().toString(36) + '-' + rnd(1e9).toString(36) + '@suorapuhe-30-paivan-haaste';
    var url = ROOT + '30-paivan-haaste.html';
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Suorapuhe//30 paivan haaste//FI', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'BEGIN:VEVENT', 'UID:' + uid, 'DTSTAMP:' + stamp, 'DTSTART:' + d + 'T' + hm, 'DURATION:PT15M', 'RRULE:FREQ=DAILY;COUNT=' + count,
      fold('SUMMARY:' + e('30 päivän haaste – kuittaa päivä')),
      fold('DESCRIPTION:' + e('Tee päivän säännöt ja kuittaa rehellisesti: ' + url)),
      fold('URL:' + url),
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0M', fold('DESCRIPTION:' + e('30 päivän haaste – kuittaa päivä')), 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
  }

  /* ---------- käynnistys ---------- */
  function init() {
    var t = iso();
    if (S.visit.last !== t) { S.visit.prev = S.visit.last; S.visit.last = t; }
    if (PAGE === 'sanasto') S.seen.sanasto = 1;
    if (PAGE === 'ruutuaika') S.seen.ruutuaika = 1;
    save();
    importCookie();
    syncHaaste12();
    checkPaths();
    checkBadges();
    renderChip();
    articlePage();
    decorateCards();
    avainkortti();
    h30Page();
    if (PAGE === '' && doc.querySelector('.etu-hero')) {
      var hero = doc.querySelector('.etu-hero'), m = doc.createElement('div');
      m.id = 'pl-seuraava-etusivu';
      hero.parentNode.insertBefore(m, hero.nextSibling);
      renderNext(m, true);
      kertaus(m);
    }
    if (PAGE === 'avainkortti') { var ko = $('pl-kortti'); if (ko && ko.parentNode) kertaus(ko.parentNode); }
    if (PAGE === 'haaste' || PAGE === 'haaste/') {
      doc.addEventListener('click', function () { setTimeout(syncHaaste12, 400); });
    }
    window.addEventListener('storage', function (e) {
      if (e.key !== KEY || dead) return;
      var n = load(); if (n) { S = n; refresh(); }
    });
  }
  ready(function () { try { init(); } catch (e) { /* peli ei saa kaataa sivua */ } });
})();
