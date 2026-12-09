#!/usr/bin/env node
// Suorapuhe – rakennusskripti.
// Ajo sivuston juuresta:  node tyokalut/rakenna.mjs
//
// Mitä tekee:
// - lukee jokaisen artikkelin (vanha täysi sivu TAI uusi muoto: sp-meta + <div class="article-body">)
// - kirjoittaa artikkelin uudelleen yhtenäiseen pohjaan: SEO-head, schema.org (JSON-LD), jakonapit,
//   oppimispolku, sisällysluettelo, kumppanilinkkien merkinnät, lähteet, kirjanosto
// - generoi kategoriasivut, etusivun, Aloita tästä-, kirja-, kirjoittaja-, sanasto- ja ruutuaikasivut
// - päivittää navigaation ja footerin muille sivuille, sitemap.xml:n, search.json:n ja robots.txt:n
// Leipätekstiä (article-body) ei muuteta muuten kuin teknisesti (otsikoiden id:t, linkkien rel-merkinnät).

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as A from './asetukset.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TODAY = process.env.SP_PVM || new Date().toISOString().slice(0, 10);
const CSSV = '53', JSV = '14', PELIV = '12', ILMEV = '33';
// Ilme: omat fontit (esiladataan), ilme.css viimeisenä ja ilme.js (shader, edistymispalkki, valikko)
const ilmeHead = (p) => `<link rel="preload" href="${p}fonts/archivo.woff2" as="font" type="font/woff2" crossorigin>\n<link rel="preload" href="${p}fonts/newsreader.woff2" as="font" type="font/woff2" crossorigin>\n`;
const ilmeCss = (p) => `<link rel="stylesheet" href="${p}css/ilme.css?v=${ILMEV}">`;
const ilmeJs = (p) => `<script src="${p}js/ilme.js?v=${ILMEV}" defer></script>`;
const BASELINE = process.env.SP_BASELINE || ''; // git-commit, johon leipätekstiä verrataan ensimmäisellä ajolla

const rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
// Etusivu- ja kansiolinkit aina ilman index.html-päätettä: "./", "../", "https://suorapuhe.fi/", "kategoria/"
const cleanIndex = (s) => s
  .replace(/href="((?:\.\.\/)*)index\.html(#[^"]*)?"/g, (_, up, h) => `href="${up || './'}${h || ''}"`)
  .replace(/href="((?:https:\/\/(?:suorapuhe|vitruvius)\.fi\/|\.{1,2}\/|\/)?(?:[a-z0-9-]+\/)*)index\.html(#[^"]*)?"/g, (_, pre, h) => `href="${pre || './'}${h || ''}"`);
const wr = (p, s) => { if (p.endsWith('.html')) s = cleanIndex(s); fs.mkdirSync(path.dirname(path.join(ROOT, p)), { recursive: true }); fs.writeFileSync(path.join(ROOT, p), s); };
const ex = (p) => fs.existsSync(path.join(ROOT, p));

// ---------- apufunktiot ----------
const ENT = { '&amp;': '&', '&quot;': '"', '&#39;': "'", '&#039;': "'", '&lt;': '<', '&gt;': '>', '&nbsp;': ' ', '&ndash;': '–', '&mdash;': '—', '&hellip;': '…' };
const decode = (s) => String(s || '').replace(/&(amp|quot|#39|#039|lt|gt|nbsp|ndash|mdash|hellip);/g, (m) => ENT[m] || m).replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n));
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const strip = (s) => decode(String(s || '').replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const slugify = (s) => strip(s).toLowerCase().replace(/[äå]/g, 'a').replace(/ö/g, 'o').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'osio';
const hash = (s) => crypto.createHash('sha1').update(String(s).replace(/\s+/g, ' ').trim()).digest('hex').slice(0, 12);
const jsonld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const fiDate = (d) => { const [y, m, dd] = d.split('-').map(Number); const kk = ['tammikuuta', 'helmikuuta', 'maaliskuuta', 'huhtikuuta', 'toukokuuta', 'kesäkuuta', 'heinäkuuta', 'elokuuta', 'syyskuuta', 'lokakuuta', 'marraskuuta', 'joulukuuta']; return `${dd}. ${kk[m - 1]} ${y}`; };
const catOf = (key) => A.CATS.find((c) => c.key === key);
const abs = (rel) => A.BASE + rel.replace(/^\.\.\//, '').replace(/^\//, '');

function getAttr(tag, name) { const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*"([^"]*)"`, 'i')); return m ? m[1] : null; }
function setAttr(tag, name, val) {
  if (new RegExp(`\\s${name}\\s*=\\s*"[^"]*"`, 'i').test(tag)) return tag.replace(new RegExp(`(\\s${name}\\s*=\\s*)"[^"]*"`, 'i'), `$1"${val}"`);
  return tag.replace(/^<(\w+)/, `<$1 ${name}="${val}"`);
}

// Poimi elementti, joka alkaa annetusta indeksistä (div-sisäkkäisyys huomioiden).
function extractDiv(html, startIdx) {
  const re = /<div\b[^>]*>|<\/div>/gi; re.lastIndex = startIdx; let depth = 0, m, openEnd = -1;
  while ((m = re.exec(html))) {
    if (m[0][1] === '/') { depth--; if (depth === 0) return { inner: html.slice(openEnd, m.index), end: re.lastIndex, open: html.slice(startIdx, openEnd) }; }
    else { if (depth === 0) openEnd = re.lastIndex; depth++; }
  }
  throw new Error('article-body ei sulkeudu');
}

function git(cmd) { try { return execSync(`git ${cmd}`, { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString(); } catch { return null; } }

// ---------- sanasto (termien title-tekstit) ----------
const TERMS = {};
function loadTerms() {
  if (!ex('sanasto.html')) return;
  const h = rd('sanasto.html');
  const re = /<dt[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/gi; let m;
  while ((m = re.exec(h))) { let t = strip(m[3]).replace(/\s*Lue lisää\.?$/i, ''); if (t.length > 220) t = t.slice(0, 217).replace(/\s\S*$/, '') + '…'; TERMS[m[1]] = t; }
}

// ---------- ruokavalio-sivuston sivut (ristilinkitys) ----------
// Lähde: viereinen ruokavalio-repo (../../ruokavalio/ruokavalio-main/tyokalut/), kopio tallennetaan tähän repoon,
// jotta build toimii myös ilman viereistä kansiota.
const RUOKA = { pages: [], codes: {} };
function loadRuoka() {
  const sib = path.join(ROOT, '..', '..', 'ruokavalio', 'ruokavalio-main', 'tyokalut');
  for (const [f, key] of [['sivut.json', 'pages'], ['ekoodit.json', 'codes']]) {
    const local = `tyokalut/ruokavalio-${f}`;
    try { if (fs.existsSync(path.join(sib, f))) wr(local, fs.readFileSync(path.join(sib, f), 'utf8')); } catch { /* ei viereistä repoa */ }
    if (ex(local)) { try { RUOKA[key] = JSON.parse(rd(local)); } catch { console.warn('Virheellinen', local); } }
  }
  RUOKA.pages = (Array.isArray(RUOKA.pages) ? RUOKA.pages : []).map((p) => ({ ...p, title: String(p.title || '').replace(/\s*[|–]\s*(Vitruvius|Suorapuhe)[^|]*$/i, ''), url: p.url.startsWith('http') ? p.url : A.RUOKAVALIO_URL + p.url.replace(/^\/?(ruokavalio\/)?/, '') }));
}
const ruokaPage = (slug) => RUOKA.pages.find((p) => p.url === A.RUOKAVALIO_URL + slug);
// vanhat #-ankkurit → omat sivut, kun ne ovat olemassa
const RUOKA_HASH = { juomat: 'juomat.html', vitamiinit: 'vitamiinit.html', etiketti: 'e-koodit.html', liikunta: 'liikunta.html', reseptit: 'reseptit.html', tietoa: 'mihin-tama-perustuu.html', laatu: 'ravitsemuksen-laatu.html', kokkaus: 'kokkausopas.html' };
// aiheet, joiden perusteella artikkeliin valitaan ruokavalio-sivut
const RUOKA_TOPICS = [
  ['e-koodit.html', /\bE ?\d{3}|lisäaine|ultraprosessoi|säilöntäaine|väriaine|makeutusaine/gi],
  ['juomat.html', /kahvi|kofeiini|energiajuom|nesteyty|juomave|alkoholi/gi],
  ['vitamiinit.html', /vitamiini|magnesium|omega-3|kivennäis|sinkki|rauta/gi],
  ['ravitsemuksen-laatu.html', /ravitsemu|proteiini|sokeri|kuitu|tulehdu|rasvahap/gi],
  ['reseptit.html', /resepti|ateria|kotiruoka|ruokalista|ruokabudjet|kauppalist/gi],
  ['liikunta.html', /liikunta|treeni|askel|voimaharjoit|kestävyys/gi],
];
const RUOKA_CATS = new Set(['terveys-ja-liikunta', 'perhe']);

// kategoriasivuille: ruokavalio-sivuston pääsivut (hakemistot ja infosivut, ei yksittäisiä reseptejä tai koodeja)
function ruokaSivut() {
  const main = RUOKA.pages.filter((p) => (p.kind ? p.kind === 'hub' : /\/$/.test(p.url)) && p.url !== A.RUOKAVALIO_URL);
  return `<section class="ruoka-sivut"><h2>Ruokavaliogeneraattori ja ravintotieto</h2><p><a href="${A.RUOKAVALIO_URL}"><strong>Ruokavaliogeneraattori perheelle</strong></a> tekee puhtaan ja edullisen ruokalistan suomalaisesta kotiruoasta 1–28 päiväksi ostoslistoineen. Ilmainen, eikä mitään tallenneta palvelimelle.</p>${main.length ? `<ul>${main.map((p) => `<li><a href="${p.url}">${esc(p.title)}</a></li>`).join('')}</ul>` : ''}</section>`;
}

function linkECodes(b) {
  if (!Object.keys(RUOKA.codes).length) return b;
  const done = new Set(); let n = 0;
  // käsitellään vain tekstiä linkkien, otsikoiden, koodin ja skriptien ulkopuolella
  return b.split(/(<a\b[\s\S]*?<\/a>|<h[1-6]\b[\s\S]*?<\/h[1-6]>|<script[\s\S]*?<\/script>|<code[\s\S]*?<\/code>|<[^>]+>)/gi).map((part, i) => {
    if (i % 2 === 1 || n >= 10) return part;
    return part.replace(/(^|[^\w-])E ?(\d{3,4}[a-f]?)(?![\w])/g, (m, pre, num) => {
      const code = 'E' + num.toUpperCase().replace(/([A-F])$/, (x) => x.toLowerCase()); const url = RUOKA.codes[code] || RUOKA.codes['E' + num];
      if (!url || done.has(code) || n >= 10) return m;
      done.add(code); n++;
      return `${pre}<a class="ekoodi" href="${url}">${m.slice(pre.length)}</a>`;
    });
  }).join('');
}

function ruokaBox(b, rel) {
  const cat = rel.split('/')[0];
  if (!RUOKA_CATS.has(cat) && !/ruoka|ravinto|sokeri|alkoholi|ruokabudjet/.test(rel)) return b;
  const text = strip(b);
  const picks = RUOKA_TOPICS.map(([slug, re]) => [slug, (text.match(re) || []).length]).filter(([slug, c]) => c >= 2 && ruokaPage(slug)).sort((x, y) => y[1] - x[1]).slice(0, 3);
  if (!picks.length && cat !== 'terveys-ja-liikunta' && cat !== 'perhe') return b;
  const items = picks.map(([slug]) => { const p = ruokaPage(slug); return `<li><a href="${p.url}">${esc(p.title)}</a></li>`; }).join('');
  const box = `<aside class="tyokalu-nosto" aria-label="Ilmainen työkalu"><p class="tn-kicker">Ilmainen työkalu</p><p class="tn-title"><a href="${A.RUOKAVALIO_URL}">Ruokavaliogeneraattori: ruokalista ja ostoslista perheelle</a></p><p>Puhdas ja edullinen ruokalista suomalaisesta kotiruoasta 1–28 päiväksi. Annokset jokaiselle perheenjäsenelle, vitamiinit ruoasta ja ostoslista alle budjetin.</p>${items ? `<ul>${items}</ul>` : ''}</aside>\n`;
  const at = b.search(/<section class="lahteet">/);
  return at >= 0 ? b.slice(0, at) + box + b.slice(at) : b + '\n' + box;
}

// muokkauspäivän vertailu ilman automaattisia ristilinkkejä (ne eivät ole sisällön muutos)
const hashBody = (b) => hash(b.replace(/<aside class="tyokalu-nosto"[\s\S]*?<\/aside>\s*/gi, '').replace(/<a class="ekoodi" href="[^"]*">([\s\S]*?)<\/a>/gi, '$1'));

// ---------- leipätekstin tekninen käsittely ----------
const isAff = (href) => href && A.AFFILIATE_PATTERNS.some((p) => href.includes(p));
function transformBody(body, rel) {
  let b = body;
  b = b.replace(/<aside class="tyokalu-nosto"[\s\S]*?<\/aside>\s*/gi, '');
  b = b.replace(/<a class="ekoodi" href="[^"]*">([\s\S]*?)<\/a>/gi, '$1');
  // kirjabannerit leipätekstistä pois (sivupohja näyttää kirjan hallitusti), vanha kirjanosto pois
  b = b.replace(/<a\b[^>]*class="book-banner-wide"[^>]*>[\s\S]*?<\/a>/gi, '');
  b = b.replace(/<aside class="kirja-nosto"[\s\S]*?<\/aside>\n?/gi, '');
  b = b.replace(/<p>\s*<\/p>/g, '');
  // linkit: ohjaukset, .html-päätteet, kumppanit, sanasto
  b = b.replace(/<a\b[^>]*>/gi, (tag) => {
    let href = getAttr(tag, 'href'); if (!href) return tag;
    let h = href;
    // oman sivuston absoluuttiset ja päätteettömät linkit → suhteellinen .html
    if (h.startsWith(A.BASE)) { const r = h.slice(A.BASE.length).split('#'); let p = r[0]; if (p && !p.endsWith('/') && !p.endsWith('.html') && ex(p + '.html')) p += '.html'; if (p && ex(p.endsWith('/') ? p + 'index.html' : p)) h = '../' + p + (r[1] ? '#' + r[1] : ''); }
    else if (h.startsWith('../') && !/\.html(#|$)/.test(h) && !h.endsWith('/') && !h.includes('#') && ex(h.slice(3) + '.html')) h = h + '.html';
    const target = h.startsWith('../') ? h.slice(3).split('#')[0] : (!/^[a-z]+:/i.test(h) && !h.startsWith('#') ? path.posix.join(path.posix.dirname(rel), h).split('#')[0] : null);
    if (/^(\.\.\/)?(haaste|ruutuaika)\/(index\.html)?(#|$)/.test(h)) h = h.replace(/^(\.\.\/)?(haaste|ruutuaika)\/(index\.html)?/, '$1$2.html');
    if (target && A.REDIRECTS[target]) { const to = A.REDIRECTS[target]; h = '../' + to; }
    { const m = h.startsWith(A.RUOKAVALIO_URL) && h.slice(A.RUOKAVALIO_URL.length).match(/^([a-z0-9-]+)\/(index\.html)?$/); if (m && ruokaPage(m[1] + '.html')) h = A.RUOKAVALIO_URL + m[1] + '.html'; }
    if (h.startsWith(A.RUOKAVALIO_URL + '#')) { const k = h.split('#')[1]; if (RUOKA_HASH[k] && ruokaPage(RUOKA_HASH[k])) h = A.RUOKAVALIO_URL + RUOKA_HASH[k]; }
    if (h !== href) tag = setAttr(tag, 'href', h);
    if (isAff(h)) { tag = setAttr(tag, 'rel', 'sponsored noopener'); tag = setAttr(tag, 'target', '_blank'); const c = getAttr(tag, 'class') || ''; if (!/\bkumppani\b/.test(c)) tag = setAttr(tag, 'class', (c + ' kumppani').trim()); }
    if (/\btermi\b/.test(getAttr(tag, 'class') || '')) { const id = (h.split('#')[1] || ''); if (TERMS[id]) tag = setAttr(tag, 'title', esc(TERMS[id])); }
    return tag;
  });
  // H2-otsikoille pysyvät id:t
  const used = new Set();
  b = b.replace(/<h2\b([^>]*)>([\s\S]*?)<\/h2>/gi, (m, attrs, inner) => {
    let id = getAttr('<h2' + attrs + '>', 'id');
    if (!id) { id = slugify(inner); let n = 2, base = id; while (used.has(id)) id = base + '-' + n++; attrs += ` id="${id}"`; }
    used.add(id); return `<h2${attrs}>${inner}</h2>`;
  });
  b = linkECodes(b);
  b = ruokaBox(b, rel);
  return b.trim();
}

function insertBookBox(b, prefix) {
  // Kirjanosto kerran, tehtävä- ja tarkistusosioiden jälkeen (ei keskeytä opetusta kesken artikkelin).
  if ([...b.matchAll(/<h2\b/gi)].length < 3) return b;
  let at = b.search(/<section class="lahteet">/);
  if (at < 0) at = b.length;
  const box = `<aside class="kirja-nosto" aria-label="Kirja"><a class="kn-kansi" href="${prefix}kirja.html"><img src="${prefix}kuvat/kirja-kansi-240.jpg" srcset="${prefix}kuvat/kirja-kansi-240.jpg 1x, ${prefix}kuvat/kirja-kansi-480.jpg 2x, ${prefix}kuvat/kirja-kansi-960.jpg 4x" alt="Vaurastumisen harha -kirjan kansi" width="120" height="180" loading="lazy"></a><div><p class="kn-kicker">Massikeimon kirja</p><p class="kn-title">Vaurastumisen harha</p><p>Tämä artikkeli on yksi pala. Kirja kokoaa koko järjestelmän yksiin kansiin: keho, mieli, ympäristö ja raha – ja 30 päivän toimintasuunnitelma, jolla aloitat.</p><div class="kn-toimet"><a class="kn-osta" href="${A.BOOK_URL}" target="_blank" rel="noopener">Tilaa kirja – 24,90 € →</a><a class="kn-link" href="${prefix}kirja.html">Lue lisää kirjasta</a></div></div></aside>\n`;
  return b.slice(0, at).replace(/\n{3,}$/, '\n\n') + box + b.slice(at);
}

// ---------- artikkelien luku ----------
function parseArticle(rel) {
  const html = rd(rel);
  const [cat, file] = rel.split('/');
  const slug = file.replace(/\.html$/, '');
  let meta = {};
  const mm = html.match(/<script type="application\/json" id="sp-meta">([\s\S]*?)<\/script>/);
  if (mm) meta = JSON.parse(mm[1]);
  const bi = html.search(/<div class="article-body"/);
  if (bi < 0) throw new Error('article-body puuttuu: ' + rel);
  const { inner } = extractDiv(html, bi);
  if (!meta.title) {
    const t = html.match(/<title>([\s\S]*?)<\/title>/); meta.title = decode(t ? t[1].trim() : slug);
    const d = html.match(/<meta name="description" content="([^"]*)"/); meta.desc = decode(d ? d[1] : '');
    const h = html.match(/<h1[^>]*class="article-title"[^>]*>([\s\S]*?)<\/h1>/); meta.h1 = h ? strip(h[1]) : meta.title;
    const dp = html.match(/"datePublished":\s*"(\d{4}-\d{2}-\d{2})/) || html.match(/datetime="(\d{4}-\d{2}-\d{2})"/); meta.date = dp ? dp[1] : TODAY;
    const og = html.match(/<meta property="og:image" content="([^"]*)"/); if (og) meta.image = og[1].replace(A.BASE, '');
    const fig = html.match(/<figure class="article-img"><img[^>]*alt="([^"]*)"/); meta.imageAlt = fig ? decode(fig[1]) : meta.h1;
  }
  meta.h1 = meta.h1 || meta.title; meta.date = meta.date || TODAY;
  if (!meta.image) meta.image = `kuvat/kannet/${slug}.jpg`;
  if (!meta.imageAlt) meta.imageAlt = meta.h1;
  const body = transformBody(inner, rel);
  const bodyHash = hashBody(body);
  // muokkauspäivä: muuttuuko leipäteksti edellisestä ajosta / lähtötilanteesta?
  let prev = meta.bodyHash || null;
  if (!prev && BASELINE) { const old = git(`show ${BASELINE}:${rel}`); if (old) { const oi = old.search(/<div class="article-body"/); if (oi >= 0) prev = hashBody(transformBody(extractDiv(old, oi).inner, rel)); } }
  let modified;
  if (!prev) modified = meta.modified || meta.date;
  else if (prev !== bodyHash) modified = TODAY;
  else modified = (mm && meta.modified) ? meta.modified : meta.date;
  const text = strip(body);
  const words = text.split(/\s+/).length;
  const sources = [...((body.match(/<section class="lahteet">([\s\S]*?)<\/section>/) || [])[1] || '').matchAll(/href="(https?:[^"]+)"/g)].map((m) => decode(m[1]));
  return { rel, cat, slug, url: A.BASE + rel, ...meta, modified, bodyHash, body, text, words, minutes: Math.max(1, Math.round(words / 200)), sources, hasAff: /class="[^"]*\bkumppani\b/.test(body) };
}

// ---------- yhteiset osat ----------
function nav(prefix, active) {
  const links = A.CATS.filter((c) => !c.hideInNav).map((c) => `<a href="${prefix}${c.key}/"${c.key === active ? ' class="active" aria-current="page"' : ''}>${c.nav}</a>`).join('');
  return `<a class="skip-link" href="#sisalto">Siirry sisältöön</a>
<nav class="site-nav" aria-label="Päävalikko">
  <div class="site-nav-inner">
    <a href="${prefix}index.html" class="site-logo" aria-label="Suorapuhe, etusivu">Suorapuhe<span aria-hidden="true">.</span></a>
    <button id="menu-toggle" class="menu-toggle" aria-label="Valikko" aria-expanded="false"><span></span><span></span><span></span></button>
    <div class="nav-links">${links}<a href="${prefix}aloita.html" class="nav-aloita${active === 'aloita' ? ' active' : ''}">Aloita tästä</a><a href="${prefix}haaste.html" class="nav-haaste-linkki${active === 'haaste' ? ' active' : ''}">Haaste</a><a href="${prefix}kirja.html" class="nav-haaste nav-kirja${active === 'kirja' ? ' active' : ''}">Kirja · 24,90 €</a><a href="${prefix}haku.html" class="nav-search-link" title="Haku" aria-label="Haku"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg></a></div>
  </div>
</nav>`;
}

function footer(prefix) {
  const cats = A.CATS.map((c) => `<a href="${prefix}${c.key}/">${c.name}</a>`).join('');
  return `<footer class="site-footer"><div class="footer-inner"><div class="footer-top"><div class="footer-brand"><div class="footer-logo">Suorapuhe<span>.</span></div><p class="footer-desc">Kuluttajasta tuottajaksi. Suomalainen blogi, joka sanoo asiat suoraan.</p><a href="${prefix}kirja.html" class="footer-book-link">Kirja: Vaurastumisen harha →</a></div><div class="footer-links-group"><div class="footer-col"><h4>Aiheet</h4>${cats}</div><div class="footer-col"><h4>Työkalut</h4><a href="${prefix}aloita.html">Aloita tästä</a><a href="${prefix}haaste.html" class="footer-haaste">12 viikon haaste</a><a href="${prefix}ruutuaika.html">Ruutuaikalaskuri</a><a href="${prefix}30-paivan-haaste.html">30 päivän haaste</a><a href="${prefix}avainkortti.html">Avainkortti</a><a href="${A.RUOKAVALIO_URL}" class="footer-ruoka">Ruokavaliogeneraattori ↗</a><a href="${prefix}sanasto.html">Sijoitussanasto</a><a href="${prefix}haku.html">Haku</a></div><div class="footer-col"><h4>Tiedot</h4><a href="${prefix}kirjoittaja.html">Kuka on Massikeimo?</a><a href="${prefix}kirja.html">Kirja</a><a href="${prefix}tietosuojaseloste.html">Tietosuojaseloste</a><a href="${prefix}kayttoehdot.html">Käyttöehdot</a><a href="${prefix}evasteet.html">Evästekäytäntö</a></div></div></div><div class="footer-bottom"><span>© <span class="cpyr-year">2026</span> Suorapuhe. Sisällön kopiointi tai uudelleenjulkaisu ilman lupaa on kielletty. Lyhyt lainaus ja linkki ovat aina tervetulleita.</span><span>Ei ammattimaista neuvontaa. Osa linkeistä on kumppanuuslinkkejä, ja ne on merkitty.</span></div></div></footer>`;
}

const ORG = { '@type': 'Organization', '@id': A.BASE + '#organisaatio', name: A.SITE, url: A.BASE, description: 'Suorapuhe on suomenkielinen verkkojulkaisu itsensä kehittämisestä, terveydestä, lisätuloista ja sijoittamisesta. Asiat suoraan, ilman kaunistelua ja ilman seurantaa.', inLanguage: 'fi', founder: { '@id': A.BASE + 'kirjoittaja.html#massikeimo' }, logo: { '@type': 'ImageObject', url: A.BASE + 'kuvat/logo-512.png', width: 512, height: 512 } };
const PERSON = { '@type': 'Person', '@id': A.BASE + 'kirjoittaja.html#massikeimo', name: A.AUTHOR, url: A.BASE + 'kirjoittaja.html', sameAs: [A.BOOK_URL], description: 'Suomalainen kirjoittaja, kirjan Vaurastumisen harha tekijä ja Suorapuhe-sivuston kirjoittaja.' };
// Opas- ja työkalusivujen Article-solmu (julkaistu nykyisessä muodossaan omalla domainilla 3.12.2026)
const PAGE_PUBLISHED = '2026-12-03';
const pageArticle = (url, headline, description, image) => ({ '@type': 'Article', '@id': url + '#artikkeli', headline, description, url, mainEntityOfPage: { '@id': url }, inLanguage: 'fi', datePublished: PAGE_PUBLISHED, dateModified: TODAY < PAGE_PUBLISHED ? PAGE_PUBLISHED : TODAY, author: { '@id': A.BASE + 'kirjoittaja.html#massikeimo' }, publisher: { '@id': A.BASE + '#organisaatio' }, ...(image ? { image: A.BASE + image } : {}), isAccessibleForFree: true });
const WEBSITE = { '@type': 'WebSite', '@id': A.BASE + '#sivusto', name: A.SITE, url: A.BASE, inLanguage: 'fi', publisher: { '@id': ORG['@id'] }, potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: A.BASE + 'haku.html?q={search_term_string}' }, 'query-input': 'required name=search_term_string' } };
const crumbs = (list) => ({ '@type': 'BreadcrumbList', itemListElement: list.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: url })) });

function head({ title, desc, canonical, prefix, image, imageAlt, ogType = 'website', graph, extra = '', robots = 'max-image-preview:large', meta }) {
  const img = image ? (image.startsWith('http') ? image : A.BASE + image) : A.BASE + 'kuvat/og/suorapuhe.jpg';
  return `<!DOCTYPE html>
<html lang="fi">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="${robots}">
<meta name="author" content="${A.AUTHOR}">
<link rel="canonical" href="${canonical}">
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="${A.SITE}">
<meta property="og:locale" content="fi_FI">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(imageAlt || title)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${img}">
${extra}<meta name="theme-color" content="#0c0d0f">
<link rel="icon" href="${prefix}favicon.svg" type="image/svg+xml">
${ilmeHead(prefix)}
<link rel="stylesheet" href="${prefix}css/style.css?v=${CSSV}">
<link rel="stylesheet" href="${prefix}css/peli.css?v=${PELIV}">
${ilmeCss(prefix)}
${graph ? jsonld({ '@context': 'https://schema.org', '@graph': graph }) : ''}
${meta ? `<script type="application/json" id="sp-meta">${JSON.stringify(meta, null, 0).replace(/</g, '\\u003c')}</script>` : ''}
</head>`;
}

const scripts = (prefix, extra = '') => `<script src="${prefix}js/main.js?v=${JSV}" defer></script>
<script src="${prefix}js/readpath.js?v=${JSV}" defer></script>
<script src="${prefix}js/peli.js?v=${PELIV}" defer></script>
${ilmeJs(prefix)}${extra}`;

function shareBar(url, title, variant) {
  const u = encodeURIComponent(url), t = encodeURIComponent(title);
  const big = variant === 'loppu';
  return `<div class="jaa jaa-${variant}" data-url="${esc(url)}" data-title="${esc(title)}">
${big ? '<p class="jaa-otsikko">Jaa artikkeli</p>' : ''}<div class="jaa-napit">
<button type="button" class="jaa-btn jaa-native" hidden>Jaa…</button>
<a class="jaa-btn jaa-wa" href="https://wa.me/?text=${t}%20${u}" target="_blank" rel="noopener nofollow">WhatsApp</a>
<a class="jaa-btn jaa-fb" href="https://www.facebook.com/sharer/sharer.php?u=${u}" target="_blank" rel="noopener nofollow">Facebook</a>
<a class="jaa-btn jaa-x" href="https://x.com/intent/post?text=${t}&amp;url=${u}" target="_blank" rel="noopener nofollow">X</a>
<a class="jaa-btn jaa-tg" href="https://t.me/share/url?url=${u}&amp;text=${t}" target="_blank" rel="noopener nofollow">Telegram</a>
<a class="jaa-btn jaa-li" href="https://www.linkedin.com/sharing/share-offsite/?url=${u}" target="_blank" rel="noopener nofollow">LinkedIn</a>
<a class="jaa-btn jaa-mail" href="mailto:?subject=${t}&amp;body=${t}%0A%0A${u}" rel="nofollow">Sähköposti</a>
<button type="button" class="jaa-btn jaa-kopioi">Kopioi linkki</button>
</div></div>`;
}

// SIGNAALIKARTTA: jokainen artikkeli on ruutu, joka täyttyy luettuna (ilme.js lukee tilan selaimesta)
function karttaHtml(articles, sorted, P) {
  const ryhmat = A.CATS.map((c) => { const l = sorted.filter((a) => a.cat === c.key); if (!l.length) return '';
    return `<div class="kr-ryhma" style="--cc:${c.color}"><a class="kr-nimi" href="${P}${c.key}/">${c.name} <span class="kr-osuus" data-cat="${c.key}">0/${l.length}</span></a><div class="kr-ruudut">${l.map((a) => `<a class="kr-r" href="${P}${a.rel}" data-k="${a.rel.replace(/.html$/, '').toLowerCase()}" title="${esc(a.h1)}"><span class="vh">${esc(a.h1)}</span></a>`).join('')}</div></div>`; }).join('');
  return `<section class="etu-osio kr-osio" aria-labelledby="kr-otsikko">
  <h2 id="kr-otsikko" data-nro="02">${articles.length} artikkelia. Montako olet lukenut?</h2>
  <div class="kr-tila"><p class="kr-luku"><b class="kr-n">0</b><span>/ ${articles.length} luettu</span></p><p class="kr-seur" hidden>Seuraava lukematon: <a href="#"></a></p></div>
  <div class="kr-kartta" style="--s:${Math.max(...A.CATS.map((c) => sorted.filter((a) => a.cat === c.key).length))}">${ryhmat}</div>
  <p class="kr-huom">Jokainen ruutu on yksi artikkeli. Ruutu täyttyy, kun luet artikkelin loppuun. Tila tallentuu vain tähän selaimeen.</p>
</section>`;
}

function card(a, prefix, opts = {}) {
  const c = catOf(a.cat);
  const img = a.image.startsWith('http') ? a.image : prefix + a.image;
  return `<article class="card"><a class="card-link" href="${prefix}${a.rel}"><div class="card-img"><img src="${img}" alt="${esc(a.imageAlt)}" loading="lazy" width="400" height="225"></div><div class="card-body"><div class="card-cat" style="color:${c.color}">${c.name}</div><h${opts.h || 3} class="card-title">${esc(a.h1)}</h${opts.h || 3}>${opts.desc ? `<p class="card-desc">${esc(a.desc)}</p>` : ''}<div class="card-meta">${a.minutes} min lukuaika${a.modified > a.date ? ` · päivitetty ${fiDate(a.modified)}` : ''}</div></div></a></article>`;
}

// Lukusarjan rivi: numero, pieni kuva, otsikko, ingressi ja luettu-merkki (ilme.js täyttää)
function rivi(a, prefix, n, opts = {}) {
  const c = catOf(a.cat);
  const img = a.image.startsWith('http') ? a.image : prefix + a.image;
  const kat = opts.kat !== false && a.cat !== opts.oma ? `<span class="sr-kat">${c.name}</span>` : '';
  const pv = a.modified > a.date ? `päivitetty ${fiDate(a.modified)}` : fiDate(a.date);
  return `<li class="sarja-rivi" data-k="${a.rel.replace(/\.html$/, '').toLowerCase()}"><a href="${prefix}${a.rel}">${n ? `<span class="sr-nro">${String(n).padStart(2, '0')}</span>` : ''}<span class="sr-kuva"><img src="${img}" alt="${esc(a.imageAlt)}" loading="lazy" width="400" height="225"></span><span class="sr-teksti">${kat}<h3 class="sr-otsikko">${esc(a.h1)}</h3>${opts.desc === false ? '' : `<span class="sr-desc">${esc(a.desc)}</span>`}<span class="sr-meta">${a.minutes} min · ${pv}</span></span><span class="sr-tila" aria-hidden="true"></span></a></li>`;
}

const bookBanner = (prefix, cls) => `<a href="${prefix}kirja.html" class="${cls}"><img src="${prefix}kuvat/vaurastumisen-harha-banneri.webp" alt="Vaurastumisen harha – Massikeimo. Lue lisää kirjasta" loading="lazy"></a>`;

function haastePromo(prefix) {
  return `<section class="hz-promo" id="haaste">
<span class="hz-kicker">Ilmainen · 12 viikkoa · 15–30 min päivässä</span>
<h2>Lukeminen ei muuta mitään. Tekeminen muuttaa.</h2>
<p>12 viikon haaste vie sinut sivuston sisällön läpi oikeassa järjestyksessä – mieli, keho ja raha rinnakkain – ja muuttaa jokaisen opin päivittäiseksi teoksi. Edistymisesi tallentuu vain omaan selaimeesi.</p>
<div class="hz-grid3"><div class="hz-info" style="--tc:#c4301a"><b>Mieli</b><p>Somepaasto, jumin murtaminen, huolen hallinta ja itsevarmuus.</p></div><div class="hz-info" style="--tc:#2e7d32"><b>Keho</b><p>Liike, uni, ruoka, treeni ja palautuminen – sinun tasoltasi.</p></div><div class="hz-info" style="--tc:#c26a00"><b>Raha</b><p>Puskuri, velat ja lisätulot flippaamalla tai hustlaamalla.</p></div></div>
<p class="hz-promo-cta"><a class="btn-primary" href="${prefix}haaste.html" id="sp-haaste-cta">Aloita 12 viikon haaste →</a></p>
</section>`;
}

// ---------- päärakennus ----------
function main() {
  loadTerms();
  if (ex('haaste/index.html') && !ex('haaste.html') && !/Sivu on siirretty/.test(rd('haaste/index.html'))) {
    wr('haaste.html', rd('haaste/index.html').replace(/(href|src)="\.\.\//g, '$1="'));
  }
  if (ex('ruutuaika/index.html')) fs.rmSync(path.join(ROOT, 'ruutuaika'), { recursive: true, force: true });
  loadRuoka();
  const articles = [];
  for (const c of A.CATS) {
    if (!ex(c.key)) continue;
    for (const f of fs.readdirSync(path.join(ROOT, c.key)).sort()) {
      if (!f.endsWith('.html') || f === 'index.html') continue;
      const rel = `${c.key}/${f}`;
      if (A.REDIRECTS[rel]) continue;
      try { articles.push(parseArticle(rel)); } catch (e) { console.error('VIRHE', rel, e.message); process.exitCode = 1; }
    }
  }
  const byRel = Object.fromEntries(articles.map((a) => [a.rel, a]));
  const sorted = [...articles].sort((x, y) => (y.date + y.rel).localeCompare(x.date + x.rel));

  // polut
  const pathOf = {};
  for (const p of A.POLUT) { p.items = p.items.filter((r) => byRel[r]); p.items.forEach((r, i) => { if (!pathOf[r]) pathOf[r] = { p, i }; }); }

  const catSeq = {};
  for (const c of A.CATS) catSeq[c.key] = catGroups(c, articles, byRel).flatMap((g) => g.items);
  for (const a of articles) wr(a.rel, renderArticle(a, byRel, sorted, pathOf, catSeq));
  // js/peli.js: polkutaulukko samaksi kuin asetukset.mjs (merkkien POLUT-ALKU/LOPPU välissä)
  {
    const pj = path.join(ROOT, 'js/peli.js'), src = fs.readFileSync(pj, 'utf8');
    const q = (v) => "'" + String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
    const arr = '  var POLUT = [\n' + A.POLUT.map((p) => `    { id: ${q(p.id)}, name: ${q(p.name)}, emoji: ${q(p.emoji)}, items: [${p.items.map(q).join(', ')}] }`).join(',\n') + '\n  ];\n';
    const out = src.replace(/(\/\*POLUT-ALKU\*\/\n)[\s\S]*?(  \/\*POLUT-LOPPU\*\/)/, (m, x, y) => x + arr + y);
    if (out !== src) fs.writeFileSync(pj, out);
  }
  for (const c of A.CATS) if (ex(c.key) || articles.some((a) => a.cat === c.key)) wr(`${c.key}/index.html`, renderCategory(c, articles, byRel, pathOf));
  for (const [from, to] of Object.entries(A.REDIRECTS)) wr(from, redirectStub(from, to));

  const pages = renderPages(articles, sorted, byRel);
  patchLegacyPages();
  writeSitemap(articles, pages);
  writeSearch(articles);
  wr('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${A.BASE}sitemap.xml\n`);
  wr('tyokalut/artikkelit.json', JSON.stringify(articles.map(({ rel, h1, image, imageAlt, cat, date }) => ({ rel, h1, image, imageAlt, cat, date })), null, 1));
  console.log(`Valmis: ${articles.length} artikkelia, ${A.CATS.length} kategoriaa, päivä ${TODAY}.`);
}

function renderArticle(a, byRel, sorted, pathOf, catSeq) {
  const c = catOf(a.cat); const P = '../';
  const invest = a.cat === 'sijoittaminen' || a.cat === 'kryptovaluutta' || A.INVEST_EXTRA.includes(a.rel);
  const pp = pathOf[a.rel];
  const body = insertBookBox(a.body, P);
  const graph = [
    { '@type': 'BlogPosting', '@id': a.url + '#artikkeli', headline: a.h1.slice(0, 110), name: a.title, description: a.desc, url: a.url,
      image: { '@type': 'ImageObject', url: A.BASE + ogImage(a), width: 1200, height: 630 }, datePublished: a.date, dateModified: a.modified,
      author: { '@id': PERSON['@id'] }, publisher: { '@id': ORG['@id'] }, mainEntityOfPage: { '@type': 'WebPage', '@id': a.url },
      isPartOf: { '@id': A.BASE + '#sivusto' }, articleSection: c.name, inLanguage: 'fi', wordCount: a.words, timeRequired: `PT${a.minutes}M`,
      isAccessibleForFree: true, ...(a.keywords && a.keywords.length ? { keywords: a.keywords.join(', ') } : {}), ...(a.sources.length ? { citation: a.sources } : {}) },
    crumbs([['Etusivu', A.BASE], [c.name, A.BASE + c.key + '/'], [a.h1, a.url]]), PERSON, ORG, WEBSITE,
  ];
  const extra = `<meta property="article:published_time" content="${a.date}">\n<meta property="article:modified_time" content="${a.modified}">\n<meta property="article:section" content="${esc(c.name)}">\n<meta property="article:author" content="${A.AUTHOR}">\n`;
  const meta = { title: a.title, h1: a.h1, desc: a.desc, date: a.date, modified: a.modified, image: a.image, imageAlt: a.imageAlt, keywords: a.keywords || [], bodyHash: a.bodyHash };
  // Polulla oleva artikkeli seuraa polkua; muut seuraavat oman kategoriasivunsa lukujärjestystä.
  const cs = (catSeq && catSeq[a.cat]) || [], cix = cs.indexOf(a), cp = !pp && cix >= 0;
  const aihe = cp ? seuraavaAihe(a.cat) : null;
  const seq = pp ? pp.p.items.map((r) => byRel[r]) : cp ? cs : [], pos = pp ? pp.i : cix;
  const pathBox = pp ? `<div class="polku-palkki"><span>Oppimispolku <a href="${P}aloita.html#${pp.p.id}">${esc(pp.p.name)}</a> · osa <b>${pp.i + 1}/${pp.p.items.length}</b></span>${pp.i > 0 ? `<a class="polku-edellinen" href="${P}${pp.p.items[pp.i - 1]}">← Edellinen osa</a>` : ''}</div>`
    : cp ? `<div class="polku-palkki"><span>Aihe <a href="${P}${a.cat}/">${esc(c.name)}</a> · osa <b>${cix + 1}/${cs.length}</b></span>${cix > 0 ? `<a class="polku-edellinen" href="${P}${cs[cix - 1].rel}">← Edellinen osa</a>` : ''}</div>` : '';
  const next = seq.length && pos < seq.length - 1 ? seq[pos + 1] : null;
  const prev = seq.length && pos > 0 ? seq[pos - 1] : null;
  const seurPolku = pp ? A.POLUT[A.POLUT.indexOf(pp.p) + 1] : null;
  const loppu = pp ? (seurPolku && seurPolku.items.length ? `<a class="polku-nav-seur" href="${P}${seurPolku.items[0]}"><small>Polku suoritettu ✓ Seuraava polku →</small>${esc(seurPolku.name)}</a>` : `<a class="polku-nav-seur" href="${P}30-paivan-haaste.html"><small>Polku suoritettu ✓ Seuraavaksi →</small>30 päivän haaste</a>`)
    : aihe ? `<a class="polku-nav-seur" href="${P}${aihe.href}"><small>Aihe luettu ✓ Seuraava aihe →</small>${esc(aihe.name)}</a>` : '';
  const pathNav = seq.length ? `<nav class="polku-nav" aria-label="${pp ? 'Oppimispolku' : 'Aiheen lukujärjestys'}">${prev ? `<a class="polku-nav-ed" href="${P}${prev.rel}"><small>← Edellinen osa</small>${esc(prev.h1)}</a>` : '<span></span>'}${next ? `<a class="polku-nav-seur" href="${P}${next.rel}"><small>Seuraava osa ${pos + 2}/${seq.length} →</small>${esc(next.h1)}</a>` : loppu}</nav>` : '';
  // Saman kategorian naapurit aikajärjestyksessä (vuorotellen uudempi/vanhempi, kiertäen),
  // jotta jokainen artikkeli saa linkkejä myös vanhemmista ja uudemmista jutuista.
  const catAll = sorted.filter((x) => x.cat === a.cat), ci = catAll.indexOf(a);
  const sameCat = [];
  for (let d = 1; d < catAll.length; d++) for (const j of [ci + d, ci - d]) { const x = catAll[((j % catAll.length) + catAll.length) % catAll.length]; if (x !== a && !sameCat.includes(x)) sameCat.push(x); }
  const pre = ((A.EDELTAJAT || {})[a.rel] || (invest ? A.SIJOITUS_POHJA || [] : [])).filter((r) => r !== a.rel).map((r) => byRel[r]);
  const related = [next, ...pre, ...sameCat].filter(Boolean).filter((x, i, arr) => arr.indexOf(x) === i).slice(0, 3);
  const pathList = pp ? `<div class="widget polku-widget" data-polku="${pp.p.id}"><h3 class="widget-title">${esc(pp.p.name)}</h3><ol class="polku-lista">${pp.p.items.map((r, i) => `<li${r === a.rel ? ' class="is-current"' : ''}><a href="${P}${r}" data-rel="${r}">${esc(byRel[r].h1)}</a></li>`).join('')}</ol></div>` : '';
  const modifiedNote = a.modified > a.date ? `<span class="paivitetty">päivitetty <time datetime="${a.modified}">${fiDate(a.modified)}</time></span>` : '';
  return `${head({ title: a.title, desc: a.desc, canonical: a.url, prefix: P, image: ogImage(a), imageAlt: a.imageAlt, ogType: 'article', graph, extra, meta })}
<body class="sivu-artikkeli">
${nav(P, a.cat)}
<main id="sisalto"><div class="page-layout">
  <article class="content-main">
    <nav class="breadcrumb" aria-label="Murupolku"><a href="${P}index.html">Etusivu</a><span>›</span><a href="${P}${a.cat}/">${c.name}</a><span>›</span><span>${esc(a.h1)}</span></nav>
    <header class="article-header">
      <a href="${P}${a.cat}/" class="article-cat" style="background:${c.color}">${c.name}</a>
      <h1 class="article-title">${esc(a.h1)}</h1>
      <p class="article-standfirst">${esc(a.desc)}</p>
      <div class="article-meta"><a class="tekija" href="${P}kirjoittaja.html">${A.AUTHOR}</a><time datetime="${a.date}">${fiDate(a.date)}</time>${modifiedNote}<span class="reading-badge">${a.minutes} min lukuaika</span>${a.sources.length ? `<a class="lahde-badge" href="#lahteet">${a.sources.length} lähdettä</a>` : ''}</div>
    </header>
    ${pathBox}
    <figure class="article-img"><img src="${a.image.startsWith('http') ? a.image : P + a.image}"${ex(a.image.replace(/\.jpg$/, '@2x.jpg')) && a.image.endsWith('.jpg') ? ` srcset="${P + a.image} 1200w, ${P + a.image.replace(/\.jpg$/, '@2x.jpg')} 2400w" sizes="(min-width: 3300px) 1500px, (min-width: 2200px) 1100px, (max-width: 900px) 100vw, 760px"` : ''} alt="${esc(a.imageAlt)}" width="1200" height="630" fetchpriority="high"></figure>
    ${a.hasAff ? `<p class="aff-top"><b>Mainos:</b> Artikkeli sisältää kumppanuuslinkkejä (merkitty ↗). Jos rekisteröidyt tai ostat niiden kautta, Suorapuhe voi saada palkkion. Hinta ei muutu sinulle, eikä palkkio vaikuta sisältöön.</p>` : ''}
    <div class="article-body">
${body}
</div>
    ${invest ? `<div class="laatikko varoitus sijoitus-huom"><p class="laatikko-otsikko">Ei sijoitusneuvontaa</p><p>Tämä artikkeli on yleistä opetusta, ei henkilökohtaista sijoitusneuvontaa eikä osto- tai myyntisuositus. Sijoittamiseen liittyy aina riski menettää sijoitettu pääoma osittain tai kokonaan. Menneet tuotot eivät takaa tulevia. Tee omat päätöksesi ja tarkista verotus <a href="https://www.vero.fi/" target="_blank" rel="noopener">vero.fi</a>:stä.</p></div>` : ''}
    ${pathNav}
    ${shareBar(a.url, a.h1, 'loppu')}
    <section class="lue-seuraavaksi"><h2>Lue seuraavaksi</h2><div class="cards-grid cards-3">${related.map((r) => card(r, P)).join('')}</div></section>
  </article>
  <aside class="sidebar">
    <div class="sidebar-sticky"><div id="toc-widget" class="toc-widget"></div></div>
    <div class="sidebar-below">${bookBanner(P, 'book-banner-sidebar')}${pathList}</div>
  </aside>
</div></main>
${footer(P)}
${scripts(P)}
</body>
</html>
`;
}

function ogImage(a) {
  if (a.image.startsWith('kuvat/kannet/')) return a.image;
  if (ex(`kuvat/og/${a.slug}.jpg`)) return `kuvat/og/${a.slug}.jpg`;
  return a.image;
}

function catMeta(c) {
  const out = { ...c, title: c.title || `${c.name} | Suorapuhe`, desc: c.desc || '', intro: c.intro || '' };
  if (ex(`${c.key}/index.html`)) {
    const h = rd(`${c.key}/index.html`);
    const t = h.match(/<title>([\s\S]*?)<\/title>/); if (t && !c.title) out.title = decode(t[1].trim());
    const d = h.match(/<meta name="description" content="([^"]*)"/); if (d && !c.desc) out.desc = decode(d[1]);
    const i = h.match(/<p class="cat-desc">([\s\S]*?)<\/p>/); if (i && !c.intro) out.intro = decode(strip(i[1]));
  }
  return out;
}

// Kategoriasivun lukujärjestys ryhmittäin. Sama järjestys ohjaa artikkelien Seuraava osa -linkkejä.
function catGroups(c0, articles, byRel) {
  const c = catMeta(c0);
  const own = articles.filter((a) => a.cat === c.key).sort((x, y) => y.date.localeCompare(x.date));
  const shown = new Set(), out = [];
  const add = (title, intro, arr) => { const items = arr.filter((a) => a && !shown.has(a.rel)); items.forEach((a) => shown.add(a.rel)); if (items.length) out.push({ title, intro, items }); };
  const polku = (id) => (A.POLUT.find((p) => p.id === id) || { items: [] }).items.map((r) => byRel[r]);
  if (c.key === 'sijoittaminen') {
    add('Perusta ja verotus', 'Puskuri, tilit, välittäjät ja verot kuntoon ennen ensimmäistäkään ostoa.', polku('kasvata'));
    add('Osakeanalyysi ja penniosakkeet', 'Kaaviot, SEC-raportit, aliarvostetut yhtiöt ja penniosakkeiden ansat.', polku('osakeanalyysi'));
    add('Muut sijoitusartikkelit', 'Lisää aiheesta.', own);
    const kp = polku('krypto').filter(Boolean);
    add('Krypto', 'Kryptovaluutat ovat spekulatiivisin omaisuuslaji. Lue nämä ennen kuin ostat mitään.', [...kp, ...articles.filter((a) => a.cat === 'kryptovaluutta')]);
  } else if (c0.osiot) {
    c0.osiot.forEach((o) => add(o.title, o.intro, o.items.map((r) => byRel[r])));
    add('Muut', 'Lisää aiheesta.', own);
  } else {
    const jarj = [];
    A.POLUT.filter((p) => p.items.some((r) => r.startsWith(c.key + '/'))).forEach((p) => p.items.forEach((r) => { const a = byRel[r]; if (a && a.cat === c.key) jarj.push(a); }));
    add('', '', [...jarj, ...own]);
  }
  return out;
}

// Aiheiden järjestys kirjan mukaan: valikon järjestys, viimeisen jälkeen 30 päivän haaste.
const AIHE_SYY = {
  'terveys-ja-liikunta': 'Ilman toimivaa kehoa et jaksa rakentaa mitään muuta. Uni, ruoka, liike ja myrkyt pois.',
  mielenterveys: 'Kun keho toimii, korjaa ajatusmallit, jotka pitävät sinut paikallaan.',
  mediakritiikki: 'Seuraavaksi ympäristö: miten uutiset, some ja politiikka ohjaavat sinua.',
  perhe: 'Ympäristöösi kuuluu myös perhe. Lapsesi muistavat, olitko läsnä.',
  lisatulot: 'Nyt olet valmis rakentamaan omat tulot: ensin ajattelutapa, sitten ensimmäiset eurot.',
  sijoittaminen: 'Kun rahaa alkaa jäädä, laita se töihin: puskuri, tilit ja verotus ensin.',
};
function seuraavaAihe(key) {
  const cats = A.CATS.filter((x) => !x.hideInNav);
  const i = cats.findIndex((x) => x.key === key);
  const n = i >= 0 ? cats[i + 1] : (key === 'kryptovaluutta' ? null : cats[0]);
  if (!n) return { cat: null, href: '30-paivan-haaste.html', name: '30 päivän haaste', why: 'Tieto ei muuta mitään ilman toimintaa. Valitse yksi tie ja aloita tänään.' };
  return { cat: n.key, href: n.key + '/', name: n.name, why: AIHE_SYY[n.key] || '' };
}

function renderCategory(c0, articles, byRel, pathOf) {
  const c = catMeta(c0); const P = '../'; const url = A.BASE + c.key + '/';
  const ryhmat = catGroups(c0, articles, byRel), seqAll = ryhmat.flatMap((g) => g.items);
  const own = articles.filter((a) => a.cat === c.key);
  const extra = (c.extra || []).map((r) => byRel[r]).filter((a) => a && !own.includes(a));
  const polut = A.POLUT.filter((p) => p.items.some((r) => r.startsWith(c.key + '/')));
  const ix = (a) => { const i = seqAll.indexOf(a); return i < 0 ? 1e9 : i; };
  const list = [...own, ...extra].sort((x, y) => ix(x) - ix(y));
  const graph = [
    { '@type': 'CollectionPage', '@id': url + '#sivu', name: c.name, description: c.desc, url, inLanguage: 'fi', isPartOf: { '@id': A.BASE + '#sivusto' },
      mainEntity: { '@type': 'ItemList', numberOfItems: list.length, itemListElement: list.map((a, i) => ({ '@type': 'ListItem', position: i + 1, url: a.url, name: a.h1 })) } },
    crumbs([['Etusivu', A.BASE], [c.name, url]]), ORG, WEBSITE,
  ];

  let juoksu = 0;
  const secHtml = (g, nro) => `<section class="cat-osio"><h2><span class="co-nro">${nro}</span>${g.title}</h2><p>${g.intro}</p><ol class="sarja" start="${juoksu + 1}">${g.items.map((a) => rivi(a, P, ++juoksu, { oma: c.key })).join('')}</ol></section>`;
  const seur = seuraavaAihe(c.key);
  const silta = `<aside class="aihe-silta"><p class="as-pieni">${seur.cat ? 'Kun olet lukenut tämän aiheen' : 'Kun olet lukenut kaikki aiheet'}</p><a href="${P}${seur.href}"><small>Seuraava aihe →</small>${esc(seur.name)}</a><p>${esc(seur.why)}</p></aside>`;
  const sections = (ryhmat.length === 1 && !ryhmat[0].title
    ? `<section class="cat-osio cat-sarja"><h2>Lue tässä järjestyksessä</h2><p>Numerot kertovat lukujärjestyksen: jokainen osa rakentuu edellisen päälle. Luetut merkitään ruutuun.</p><ol class="sarja">${ryhmat[0].items.map((a, i) => rivi(a, P, i + 1, { oma: c.key })).join('')}</ol></section>`
    : `<p class="cat-ohje">Lue tässä järjestyksessä: jokainen osa rakentuu edellisen päälle. Luetut merkitään ruutuun.</p>` + ryhmat.map((g, i) => secHtml(g, i + 1)).join('')) + silta;
  const polkuBoxes = polut.length ? `<div class="polku-kortit">${polut.map((p) => polkuKortti(p, P, byRel)).join('')}</div>` : '';
  return `${head({ title: c.title, desc: c.desc, canonical: url, prefix: P, graph })}
<body class="sivu-kategoria">
${nav(P, c.key)}
<main id="sisalto"><div class="container">
<nav class="breadcrumb" aria-label="Murupolku"><a href="${P}index.html">Etusivu</a><span>›</span><span>${c.name}</span></nav>
<div class="cat-header" style="--cc:${c.color}"><h1>${c.name}</h1><p class="cat-desc">${esc(c.intro)}</p><p class="cat-count">${list.length} artikkelia${polut.length ? ` · ${polut.length} oppimispolku${polut.length > 1 ? 'a' : ''}` : ''}</p><aside class="kr-osio kr-kat" aria-label="Edistymisesi tässä aiheessa"><p class="kr-luku"><b class="kr-n">0</b><span>/ ${list.length} luettu</span></p><div class="kr-ruudut">${list.map((a) => `<a class="kr-r" href="../${a.rel}" data-k="${a.rel.replace(/.html$/, '').toLowerCase()}" title="${esc(a.h1)}"><span class="vh">${esc(a.h1)}</span></a>`).join('')}</div><p class="kr-seur" hidden>Seuraava lukematon: <a href="#"></a></p></aside></div>
${polkuBoxes}
${sections}
${c.key === 'sijoittaminen' ? `<p class="cat-sanasto">Vieras termi? Katso <a href="${P}sanasto.html">sijoitussanasto</a> – lyhyet selitykset suomeksi.</p>` : ''}
${RUOKA_CATS.has(c.key) ? ruokaSivut() : ''}
${haastePromo(P)}
</div></main>
${footer(P)}
${scripts(P)}
</body>
</html>
`;
}

function polkuKortti(p, P, byRel) {
  return `<div class="polku-kortti" data-polku="${p.id}"><p class="pk-vaihe">${p.vaihe}</p><h3>${esc(p.name)}</h3><p>${esc(p.desc)}</p><p class="pk-tila"><span class="pk-luettu" data-items="${esc(p.items.join(' '))}">${p.items.length} osaa</span></p><a class="btn-ghost-small" href="${P}${p.items[0]}">Aloita polku →</a> <a class="pk-kaikki" href="${P}aloita.html#${p.id}">Näytä osat</a></div>`;
}

function redirectStub(from, to) {
  const target = A.BASE + to; const relT = path.posix.relative(path.posix.dirname(from), to) || './'; const r = to.endsWith('/') && !relT.endsWith('/') ? relT + '/' : relT;
  return `<!DOCTYPE html>
<html lang="fi"><head><meta charset="UTF-8"><title>Sivu on siirretty | Suorapuhe</title><meta name="robots" content="noindex,follow"><link rel="canonical" href="${target}"><meta http-equiv="refresh" content="0; url=${r}"><script>location.replace(${JSON.stringify(r)})</script></head>
<body><p>Sivu on siirretty: <a href="${r}">jatka tästä</a>.</p></body></html>
`;
}

// ---------- erilliset sivut ----------
// Kapean sivun (container kapea) muunto: sivu-header / kirja-hero -> koko leveyden tumma kaista,
// loppu -> kaksipalstainen runko (teksti + sivupalkki). Palauttaa null, jos sivu ei ole kapea.
function sivuAside(P, active) {
  const k = [];
  if (active !== 'avainkortti') k.push(`<a class="as-kortti as-peli" href="${P}avainkortti.html"><span class="as-kicker">Oma edistymisesi</span><b>Avainkortti</b><span class="as-teksti">Taso, kokemuspisteet, putki ja merkit. Tallentuu vain selaimeesi.</span><span class="as-cta">Avaa kortti →</span></a>`);
  if (active !== 'h30') k.push(`<a class="as-kortti as-haaste" href="${P}30-paivan-haaste.html"><span class="as-kicker">Haaste</span><b>30 päivän haaste</b><span class="as-teksti">Ei sokeria, ei somea, ei uutisia. Joka päivä liikettä ja vettä.</span><span class="as-cta">Aloita →</span></a>`);
  if (active !== 'ruutuaika') k.push(`<a class="as-kortti" href="${P}ruutuaika.html"><span class="as-kicker">Laskuri</span><b>⏱ Paljonko aikaa menee ruudulle?</b><span class="as-teksti">Kahden minuutin laskuri. Tulos yllättää lähes aina.</span><span class="as-cta">Laske →</span></a>`);
  if (active !== 'kirja') k.push(`<a class="as-kortti as-kirja" href="${P}kirja.html"><img src="${P}kuvat/kirja-kansi-240.jpg" srcset="${P}kuvat/kirja-kansi-240.jpg 1x, ${P}kuvat/kirja-kansi-480.jpg 2x" alt="" width="84" height="126" loading="lazy"><span><span class="as-kicker">Kirja</span><b>Vaurastumisen harha</b><span class="as-cta">Lue lisää →</span></span></a>`);
  k.push(`<a class="as-kortti as-ruoka" href="${A.RUOKAVALIO_URL}"><span class="as-kicker">Ilmainen työkalu</span><b>Ruokavaliogeneraattori</b><span class="as-teksti">Puhdas ja edullinen ruokalista koko perheelle.</span><span class="as-cta">Avaa →</span></a>`);
  return `<aside class="sivu-aside"><div class="sivu-aside-in">${k.join('')}</div></aside>`;
}
function wideLayout(content, P, active, crumbHtml, heroSide, aside) {
  const m = content.trim().match(/^<div class="container kapea">([\s\S]*)<\/div>$/);
  if (!m) return null;
  let c = m[1].trim(), hero = '', kirja = false;
  const hm = c.match(/^<header class="sivu-header">([\s\S]*?)<\/header>/);
  const km = c.match(/^<section class="kirja-hero">([\s\S]*?)<\/section>/);
  if (hm) { hero = hm[1]; c = c.slice(hm[0].length); } else if (km) { hero = km[1]; c = c.slice(km[0].length); kirja = true; } else return null;
  const side = heroSide ? `<div class="sh-side">${heroSide}</div>` : '';
  const band = kirja
    ? `<section class="sivu-hero sh-kirja"><div class="container">${crumbHtml}<div class="sh-in kirja-hero">${hero}</div></div></section>`
    : `<section class="sivu-hero"><div class="container">${crumbHtml}<div class="sh-in${side ? ' sh-has-side' : ''}"><div class="sh-teksti">${hero}</div>${side}</div></div></section>`;
  const body = aside === false
    ? `<div class="container sivu-leve">${c}</div>`
    : `<div class="container sivu-grid"><div class="sivu-paa">${c}</div>${aside || sivuAside(P, active)}</div>`;
  return band + body;
}

function pageShell({ file, title, desc, h1, active, prefix, graph, image, imageAlt, bodyClass, content, extraScripts = '', crumb, robots, heroSide, aside }) {
  const canonical = A.BASE + file.replace(/index\.html$/, '');
  const crumbHtml = crumb ? `<nav class="breadcrumb" aria-label="Murupolku"><a href="${prefix}index.html">Etusivu</a><span>›</span><span>${esc(crumb)}</span></nav>` : '';
  const wide = wideLayout(content, prefix, active, crumbHtml, heroSide, aside);
  return `${head({ title, desc, canonical, prefix, image, imageAlt, graph, ...(robots ? { robots } : {}) })}
<body class="${bodyClass}${wide ? ' sivu-wide' : ''}">
${nav(prefix, active)}
<main id="sisalto">${wide ? wide : `${crumbHtml ? `<div class="container">${crumbHtml}</div>` : ''}
${content}`}
</main>
${footer(prefix)}
${scripts(prefix, extraScripts)}
</body>
</html>
`;
}

function fragment(name) { return rd(`tyokalut/sivut/${name}`); }

function renderPages(articles, sorted, byRel) {
  const pages = [];
  const add = (file, html, lastmod) => { wr(file, html); pages.push({ file, lastmod: lastmod || TODAY }); };
  const P = '';

  // Aloita tästä
  {
    const url = A.BASE + 'aloita.html';
    const vaiheet = A.VAIHEET.map((v) => {
      const ps = A.POLUT.filter((p) => p.vaihe === v.id);
      return `<section class="vaihe" id="vaihe-${slugify(v.id)}"><div class="vaihe-otsikko"><div class="vaihe-tunnus"><span class="vaihe-emoji">0${A.VAIHEET.indexOf(v) + 1}</span><div><p class="vaihe-kicker">Vaihe ${A.VAIHEET.indexOf(v) + 1} / ${A.VAIHEET.length}</p><h2>${v.title}</h2></div></div><p class="vaihe-teksti">${esc(v.text)}</p></div>${ps.map((p) => `<div class="polku-taysi" id="${p.id}" data-polku="${p.id}"><h3>${esc(p.name)} <span class="pk-luettu" data-items="${esc(p.items.join(' '))}"></span></h3><p>${esc(p.desc)}</p><ol class="polku-lista">${p.items.map((r) => `<li><a href="${r}" data-rel="${r}">${esc(byRel[r].h1)}</a> <span class="pl-min">${byRel[r].minutes} min</span></li>`).join('')}</ol><a class="polku-aloita" href="${p.items[0]}" data-items="${esc(p.items.join(' '))}"><span>Aloita polku</span><b>${esc(byRel[p.items[0]].h1)} →</b></a></div>`).join('')}</section>`;
    }).join('');
    const graph = [{ '@type': 'WebPage', '@id': url, name: 'Aloita tästä – oppimispolut', url, inLanguage: 'fi', isPartOf: { '@id': A.BASE + '#sivusto' },
      mainEntity: { '@type': 'ItemList', name: 'Oppimispolut', numberOfItems: A.POLUT.length, itemListElement: A.POLUT.map((p, pi) => ({ '@type': 'ListItem', position: pi + 1, item: { '@type': 'ItemList', '@id': url + '#' + p.id, name: p.name, url: url + '#' + p.id, itemListOrder: 'https://schema.org/ItemListOrderAscending', itemListElement: p.items.map((r, i) => ({ '@type': 'ListItem', position: i + 1, url: A.BASE + r, name: byRel[r].h1 })) } })) } },
      pageArticle(url, 'Aloita tästä – mistä aloitan ja missä järjestyksessä?', 'Kolme vaihetta, seitsemän oppimispolkua ja ensimmäisen päivän pikapolku: herää, rakenna omat tulot ja kasvata varallisuutta.', 'kuvat/og/aloita.jpg'),
      crumbs([['Etusivu', A.BASE], ['Aloita tästä', url]]), PERSON, ORG, WEBSITE];
    const nArt = articles.length;
    const aloitaSide = `<div class="sh-tiles"><div class="sh-tile"><b>3</b><span>vaihetta</span></div><div class="sh-tile"><b>${A.POLUT.length}</b><span>oppimispolkua</span></div><div class="sh-tile"><b>${nArt}</b><span>artikkelia</span></div><div class="sh-tile"><b>0 €</b><span>ei kirjautumista</span></div></div>`;
    add('aloita.html', pageShell({ heroSide: aloitaSide, aside: false, file: 'aloita.html', title: 'Aloita tästä: lue oikeassa järjestyksessä | Suorapuhe', desc: 'Kolme vaihetta ja seitsemän oppimispolkua: herää, rakenna omat tulot ja kasvata varallisuutta. Lue artikkelit järjestyksessä, jossa ne oikeasti opettavat.', active: 'aloita', prefix: P, graph, image: 'kuvat/og/aloita.jpg', bodyClass: 'sivu-aloita', crumb: 'Aloita tästä',
      content: `<div class="container kapea">${fragment('aloita.html')}${vaiheet}${haastePromo(P)}</div>` }));
  }

  // Kirja
  {
    const url = A.BASE + 'kirja.html';
    const graph = [{ '@type': 'Book', '@id': url + '#kirja', name: 'Vaurastumisen harha – Tätä sinulle ei kerrota koulussa', alternateName: 'Vaurastumisen harha', author: { '@id': PERSON['@id'] }, isbn: A.BOOK_ISBN, inLanguage: 'fi', datePublished: '2026', numberOfPages: 180, bookFormat: 'https://schema.org/Paperback', image: A.BASE + 'kuvat/kirja-kansi-480.jpg', url,
      description: 'Käytännöllinen järjestelmä neljällä alueella – keho, mieli, ympäristö ja raha – joka päättyy 30 päivän toimintasuunnitelmaan.',
      offers: { '@type': 'Offer', url: A.BOOK_URL, price: '24.90', priceCurrency: 'EUR', availability: 'https://schema.org/InStock' } },
      crumbs([['Etusivu', A.BASE], ['Kirja', url]]), PERSON, ORG, WEBSITE];
    add('kirja.html', pageShell({ file: 'kirja.html', title: 'Vaurastumisen harha: miksi palkkatyö ei vaurasta – kirja', desc: 'Miksi palkkatyö ja säästäminen eivät vaurasta ja mitä tehdä sen sijaan. Keho, mieli, ympäristö ja raha – ja 30 päivän suunnitelma. 24,90 €.', active: 'kirja', prefix: P, graph, image: 'kuvat/og/kirja.jpg', bodyClass: 'sivu-kirja', crumb: 'Kirja', content: fragment('kirja.html').replaceAll('{{BOOK_URL}}', A.BOOK_URL) }));
  }

  // Kirjoittaja
  {
    const url = A.BASE + 'kirjoittaja.html';
    // Googlen profiilisivu: henkilö suoraan ProfilePagen mainEntityksi. Erillinen Article (author = sama henkilö) sai Googlen hylkäämään
    // profiilisivun virheellä 'Virheellinen objektin tyyppi kentässä <parent_node>'.
    const graph = [{ '@type': 'ProfilePage', '@id': url, url, name: 'Kuka on Massikeimo?', mainEntity: PERSON, inLanguage: 'fi', isPartOf: { '@id': A.BASE + '#sivusto' }, dateCreated: PAGE_PUBLISHED + 'T00:00:00Z', dateModified: (TODAY < PAGE_PUBLISHED ? PAGE_PUBLISHED : TODAY) + 'T00:00:00Z' },
      crumbs([['Etusivu', A.BASE], ['Kirjoittaja', url]]), ORG, WEBSITE];
    add('kirjoittaja.html', pageShell({ heroSide: '<div class="sh-tiles"><div class="sh-tile"><b>0</b><span>kurssia myynnissä</span></div><div class="sh-tile"><b>0</b><span>sähköpostilistaa</span></div><div class="sh-tile"><b>0</b><span>seurantaa</span></div><div class="sh-tile"><b>1</b><span>nimimerkki</span></div></div>', file: 'kirjoittaja.html', title: 'Kuka on Massikeimo? – kirjoittaja ja periaatteet | Suorapuhe', desc: 'Massikeimo kirjoittaa Suorapuhetta ja kirjan Vaurastumisen harha. Miksi nimimerkki, mitkä periaatteet ohjaavat sisältöä ja miten kumppanuuslinkit toimivat.', active: 'kirjoittaja', prefix: P, graph, image: 'kuvat/og/kirjoittaja.jpg', bodyClass: 'sivu-kirjoittaja', crumb: 'Kirjoittaja', content: fragment('kirjoittaja.html') }));
  }

  // Ruutuaikalaskuri
  {
    const url = A.BASE + 'ruutuaika.html';
    const graph = [{ '@type': 'WebApplication', '@id': url + '#laskuri', name: 'Ruutuaikalaskuri – paljonko elämästäsi menee ruudulle?', url, applicationCategory: 'LifestyleApplication', operatingSystem: 'Selain', inLanguage: 'fi', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' }, author: { '@id': PERSON['@id'] }, publisher: { '@id': ORG['@id'] } },
      crumbs([['Etusivu', A.BASE], ['Ruutuaikalaskuri', url]]), PERSON, ORG, WEBSITE];
    add('ruutuaika.html', pageShell({ file: 'ruutuaika.html', title: 'Ruutuaikalaskuri: montako päivää vuodessa katoaa? | Suorapuhe', desc: 'Laske, montako päivää vuodessa ja vuotta elämästäsi kuluu somen ja ruudun ääressä – ja mitä samalla ajalla voisi rakentaa. Ilmainen, ei rekisteröitymistä.', active: 'ruutuaika', prefix: '', graph, image: 'kuvat/og/ruutuaika.jpg', bodyClass: 'sivu-ruutuaika', crumb: 'Ruutuaikalaskuri', content: fragment('ruutuaika.html'), extraScripts: `\n<script src="js/ruutuaika.js?v=${JSV}" defer></script>` }));
  }

  // Avainkortti (pelillistäminen, henkilökohtainen näkymä -> noindex)
  {
    const url = A.BASE + 'avainkortti.html';
    const graph = [{ '@type': 'WebPage', '@id': url, name: 'Avainkortti', url, inLanguage: 'fi', isPartOf: { '@id': A.BASE + '#sivusto' } },
      crumbs([['Etusivu', A.BASE], ['Avainkortti', url]]), ORG, WEBSITE];
    add('avainkortti.html', pageShell({ file: 'avainkortti.html', title: 'Avainkortti – oma edistymisesi, taso ja merkit | Suorapuhe', desc: 'Taso, kokemuspisteet, putki ja merkit. Kaikki tallentuu vain selaimeesi – ei kirjautumista, ei seurantaa. Siirrä edistymisesi avainkortilla.', active: 'avainkortti', prefix: P, graph, bodyClass: 'sivu-avainkortti', crumb: 'Avainkortti', robots: 'noindex,follow', content: fragment('avainkortti.html') }));
  }

  // 30 päivän haaste
  {
    const url = A.BASE + '30-paivan-haaste.html';
    const fr = fragment('30-paivan-haaste.html');
    const ol = (fr.match(/<ol[^>]*>([\s\S]*?)<\/ol>/) || [, ''])[1];
    const steps = [...ol.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map((m, i) => ({ '@type': 'HowToStep', position: i + 1, text: strip(m[1]) }));
    const graph = [{ '@type': 'HowTo', '@id': url + '#haaste', name: '30 päivän haaste: kuri, keho ja mieli kuntoon', url, inLanguage: 'fi', totalTime: 'P30D', isAccessibleForFree: true, author: { '@id': PERSON['@id'] }, publisher: { '@id': ORG['@id'] }, ...(steps.length ? { step: steps } : {}) },
      pageArticle(url, '30 päivän haaste: kuri, keho ja mieli kuntoon', '30 päivää ilman sokeria, somea ja uutisia – joka päivä kävely, lihaskunto ja vesi.'),
      crumbs([['Etusivu', A.BASE], ['30 päivän haaste', url]]), PERSON, ORG, WEBSITE];
    add('30-paivan-haaste.html', pageShell({ file: '30-paivan-haaste.html', title: '30 päivän haaste: kuri, keho ja mieli kuntoon | Suorapuhe', desc: '30 päivää ilman sokeria, somea ja uutisia – joka päivä kävely, lihaskunto ja vesi. Valitse säännöt, kuittaa päivät rehellisesti ja kasvata putkea. Ilmainen.', active: 'h30', prefix: P, graph, bodyClass: 'sivu-h30', crumb: '30 päivän haaste', content: fr }));
  }

  // Sanasto (agentin kirjoittama runko sp-meta + article-body)
  if (ex('sanasto.html')) {
    const h = rd('sanasto.html'); const mm = h.match(/<script type="application\/json" id="sp-meta">([\s\S]*?)<\/script>/);
    const meta = mm ? JSON.parse(mm[1]) : { title: 'Sijoitussanasto | Suorapuhe', h1: 'Sijoitussanasto', desc: 'Sijoitustermit selitettynä suomeksi.' };
    const bi = h.search(/<div class="article-body[\s"]/); const inner = bi >= 0 ? extractDiv(h, bi).inner : '';
    if (!/<dt\b/.test(inner)) throw new Error('sanasto.html: termejä ei löytynyt – sivua ei kirjoiteta uudelleen');
    const url = A.BASE + 'sanasto.html';
    const terms = [...inner.matchAll(/<dt[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/gi)];
    const graph = [{ '@type': 'DefinedTermSet', '@id': url + '#sanasto', name: meta.h1 || 'Sijoitussanasto', url, inLanguage: 'fi', hasDefinedTerm: terms.map((m) => ({ '@type': 'DefinedTerm', '@id': url + '#' + m[1], name: strip(m[2]), description: strip(m[3]).replace(/\s*Lue lisää\.?$/i, ''), url: url + '#' + m[1] })) },
      pageArticle(url, meta.h1 || 'Sijoitussanasto', meta.desc, 'kuvat/og/sanasto.jpg'),
      crumbs([['Etusivu', A.BASE], ['Sijoitussanasto', url]]), PERSON, ORG, WEBSITE];
    const letters = [...new Set(terms.map((m) => strip(m[2])[0].toUpperCase()))];
    const content = `<div class="container kapea"><header class="sivu-header"><h1>${esc(meta.h1)}</h1><p class="sivu-ingressi">${esc(meta.desc)}</p><input type="search" id="sanasto-haku" class="sanasto-haku" placeholder="Etsi termiä… (esim. P/B, warrantti, W-8BEN)" aria-label="Etsi termiä"><p class="sanasto-kirjaimet">${letters.map((l) => `<span>${l}</span>`).join('')}</p></header><div class="article-body sanasto-body">${inner}</div></div>`;
    const html = pageShell({ heroSide: `<div class="sh-tiles"><div class="sh-tile"><b>${terms.length}</b><span>termiä</span></div><div class="sh-tile"><b>${letters.length}</b><span>kirjainta</span></div></div>`, file: 'sanasto.html', title: meta.title, desc: meta.desc, active: 'sanasto', prefix: P, graph, image: 'kuvat/og/sanasto.jpg', bodyClass: 'sivu-sanasto', crumb: 'Sijoitussanasto', content })
      .replace('</head>', `<script type="application/json" id="sp-meta">${JSON.stringify(meta)}</script>\n</head>`);
    add('sanasto.html', html);
  }

  // Etusivu
  {
    const graph = [WEBSITE, ORG, PERSON, { '@type': 'WebPage', '@id': A.BASE + '#etusivu', url: A.BASE, name: 'Suorapuhe – kuluttajasta tuottajaksi', isPartOf: { '@id': A.BASE + '#sivusto' }, about: 'Itsensä kehittäminen, terveys, lisätulot ja sijoittaminen', inLanguage: 'fi' },
      { '@type': 'ItemList', name: 'Uusimmat artikkelit', itemListElement: sorted.slice(0, 12).map((a, i) => ({ '@type': 'ListItem', position: i + 1, url: a.url, name: a.h1 })) }];
    const vaiheet = A.VAIHEET.map((v, i) => { const ps = A.POLUT.filter((p) => p.vaihe === v.id); return `<div class="vaihe-kortti"><span class="vk-nro">${i + 1}</span><h3>${v.title}</h3><p>${esc(v.text)}</p><ul>${ps.map((p) => `<li><a href="${p.items[0]}">${esc(p.name)}</a> <span class="pk-luettu" data-items="${esc(p.items.join(' '))}"></span></li>`).join('')}</ul></div>`; }).join('');
    const maxN = Math.max(...A.CATS.map((c) => articles.filter((a) => a.cat === c.key).length));
    const catCards = A.CATS.map((c) => { const n = articles.filter((a) => a.cat === c.key).length; const cm = catMeta(c); const ls = (cm.desc || '').split(/(?<=[.?!])\s/); const lause = ls[0].length < 60 && ls[1] ? ls[0] + ' ' + ls[1] : ls[0]; return `<li><a class="rekisteri-rivi" href="${c.key}/" style="--osuus:${(n / maxN).toFixed(3)}"><h3>${c.name}</h3><span class="rr-n">${n}<small> artikkelia</small></span><span class="rr-palkki" aria-hidden="true"><i></i></span><span class="rr-desc">${esc(lause)}</span><span class="rr-nuoli" aria-hidden="true">→</span></a></li>`; }).join('');
    const [eka, ...muut] = sorted.slice(0, 9);
    const ekaImg = eka.image.startsWith('http') ? eka.image : P + eka.image;
    const paajuttu = `<article class="paajuttu"><a href="${P}${eka.rel}"><span class="pj-kuva"><img src="${ekaImg}" alt="${esc(eka.imageAlt)}" loading="lazy" width="800" height="450"></span><span class="pj-teksti"><span class="sr-kat">${catOf(eka.cat).name} · uusin</span><h3>${esc(eka.h1)}</h3><span class="pj-desc">${esc(eka.desc)}</span><span class="sr-meta">${eka.minutes} min · ${fiDate(eka.modified > eka.date ? eka.modified : eka.date)}</span><span class="pj-cta">Lue artikkeli →</span></span></a></article>`;
    const uusimmat = paajuttu + `<ul class="sarja tiivis">${muut.map((a) => rivi(a, P, 0, { desc: false })).join('')}</ul>`;
    const content = fragment('etusivu.html')
      .replace('{{VAIHEET}}', vaiheet)
      .replace('{{UUSIMMAT}}', uusimmat)
      .replace('{{AIHEET}}', catCards)
      .replace('{{HAASTE}}', haastePromo(P))
      .replace('{{ARTIKKELIMAARA}}', String(articles.length))
      .split('{{BOOK_URL}}').join(A.BOOK_URL)
      .replace('{{KARTTA}}', karttaHtml(articles, sorted, P));
    add('index.html', pageShell({ file: 'index.html', title: 'Suorapuhe – kuluttajasta tuottajaksi. Asiat suoraan.', desc: 'Käytät kaksi kuukautta vuodessa muiden elämän seuraamiseen. Suorapuhe näyttää, miten otat ajan takaisin, laitat terveyden kuntoon ja rakennat omat tulot.', active: 'etusivu', prefix: P, graph, image: 'kuvat/og/suorapuhe.jpg', bodyClass: 'sivu-etusivu', content }));
  }
  return pages;
}

const LEGAL = {
  'evasteet.html': 'Suorapuhe ei käytä analytiikka- eikä mainosevästeitä. Selaimeesi tallentuvat vain luetut artikkelit ja asetukset. Näin evästeet toimivat ja näin poistat ne.',
  'kayttoehdot.html': 'Suorapuheen käyttöehdot: sisältö on yleistä tietoa eikä sijoitus-, terveys- tai oikeudellista neuvontaa. Tekijänoikeudet, sisällön käyttö ja vastuunrajaus.',
  'tietosuojaseloste.html': 'Suorapuhe ei kerää henkilötietoja eikä käytä kävijäanalytiikkaa. Lue, mitä tietoja GitHub Pages käsittelee, mitä selaimeesi tallentuu ja mitkä oikeutesi ovat.',
};

// Muut olemassa olevat sivut: vaihdetaan navigaatio, footer, tyylitiedoston versio ja canonical.
// Somejaot: jokaisella sivulla täysi Open Graph- ja X-kortti (JPG 1200×630, ei SVG:tä), ei vanhentuneita tageja
function jakoMeta(h, oletusKuva) {
  const get = (re) => (h.match(re) || [, ''])[1];
  const desc = get(/<meta name="description" content="([^"]*)"/);
  const title = get(/<meta property="og:title" content="([^"]*)"/) || get(/<title>([^<]*)<\/title>/);
  let img = get(/<meta property="og:image" content="([^"]*)"/);
  if (!img || /\.svg$/.test(img) || /og-default/.test(img) || (/og\/suorapuhe\.jpg$/.test(img) && !/suorapuhe\.jpg$/.test(oletusKuva))) img = A.BASE + oletusKuva;
  h = h.replace(/<meta name="keywords"[^>]*>\n?/g, '').replace(/<meta (name|property)="(og:image(:width|:height|:alt|:type)?|twitter:[a-z:]+)"[^>]*>\n?/g, '');
  const tags = `<meta property="og:image" content="${img}">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta property="og:image:alt" content="${title}">\n<meta name="twitter:card" content="summary_large_image">\n<meta name="twitter:title" content="${title}">\n<meta name="twitter:description" content="${desc}">\n<meta name="twitter:image" content="${img}">\n`;
  return /<meta property="og:[a-z_:]+"/.test(h) ? h.replace(/(<meta property="og:[^>]*>\n?)(?![\s\S]*<meta property="og:)/, (m) => m.replace(/\n?$/, '\n') + tags) : h.replace('</head>', tags + '</head>');
}
function patchLegacyPages() {
  const list = [['haaste.html', '', 'haaste.html'], ['haku.html', '', 'haku.html'], ['evasteet.html', '', 'evasteet.html'], ['kayttoehdot.html', '', 'kayttoehdot.html'], ['tietosuojaseloste.html', '', 'tietosuojaseloste.html'], ['404.html', A.BASE, null]];
  for (const [f, P, canon] of list) {
    if (!ex(f)) continue;
    let h = rd(f);
    h = h.replace(/(<a class="skip-link"[^>]*>[^<]*<\/a>\s*)?<nav class="site-nav"[\s\S]*?<\/nav>/, nav(P, f.startsWith('haaste') ? 'haaste' : ''));
    h = h.replace(/<footer class="site-footer">[\s\S]*?<\/footer>/, footer(P));
    h = h.replace(/css\/style\.css\?v=\d+/g, `css/style.css?v=${CSSV}`).replace(/js\/main\.js\?v=\d+/g, `js/main.js?v=${JSV}`).replace(/js\/readpath\.js\?v=\d+/g, `js/readpath.js?v=${JSV}`);
    h = h.replace(/css\/peli\.css\?v=\d+/g, `css/peli.css?v=${PELIV}`).replace(/js\/peli\.js\?v=\d+/g, `js/peli.js?v=${PELIV}`);
    if (!/css\/peli\.css/.test(h)) h = h.replace(/(<link rel="stylesheet" href="[^"]*css\/style\.css\?v=\d+">)/, (m) => `${m}\n<link rel="stylesheet" href="${P}css/peli.css?v=${PELIV}">`);
    if (!/js\/peli\.js/.test(h)) h = h.replace('</body>', `<script src="${P}js/peli.js?v=${PELIV}" defer></script>\n</body>`);
    h = h.replace(/<link rel="preload" href="[^"]*fonts\/[^>]*>\n?/g, '').replace(/<link rel="stylesheet" href="[^"]*css\/ilme\.css\?v=\d+">\n?/g, '').replace(/<script src="[^"]*js\/ilme\.js\?v=\d+" defer><\/script>\n?/g, '');
    h = h.replace(/(<link rel="stylesheet" href="[^"]*css\/peli\.css\?v=\d+">)/, (m) => `${ilmeHead(P)}${m}\n${ilmeCss(P)}`).replace('</body>', `${ilmeJs(P)}\n</body>`).replace(/<meta name="theme-color" content="[^"]*">/, '<meta name="theme-color" content="#0c0d0f">');
    // sivut ilman peli.css:ää (esim. haku): peli.css ja ilme style.css:n perään
    if (!/css\/ilme\.css/.test(h)) h = h.replace(/(<link rel="stylesheet" href="[^"]*css\/style\.css\?v=\d+"\s*\/?>)/, (m) => `${m}\n${ilmeHead(P)}<link rel="stylesheet" href="${P}css/peli.css?v=${PELIV}">\n${ilmeCss(P)}`);
    if (canon) h = h.replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${A.BASE + canon}">`);
    if (canon) {
      // og:url = canonical; vanha haaste/-osoite (uudelleenohjaus) pois myös JSON-LD:stä
      const cu = A.BASE + canon;
      h = h.replaceAll(`"${A.BASE}haaste/"`, `"${A.BASE}haaste.html"`);
      if (/<meta property="og:url"/.test(h)) h = h.replace(/<meta property="og:url" content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${cu}">`);
      else h = h.replace(/(<link rel="canonical" href="[^"]*">)/, `$1\n<meta property="og:url" content="${cu}">`);
      h = h.replaceAll(`${A.BASE}kuvat/og-default.svg`, `${A.BASE}kuvat/og/suorapuhe.jpg`);
      const ld = LEGAL[f];
      if (ld) {
        h = h.replace(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${esc(ld)}">`);
        if (!/og:title/.test(h)) {
          const t = decode((h.match(/<title>([\s\S]*?)<\/title>/) || [, ''])[1].trim());
          h = h.replace(/(<meta property="og:url"[^>]*>)/, `<meta property="og:type" content="website">\n<meta property="og:site_name" content="${A.SITE}">\n<meta property="og:title" content="${esc(t)}">\n<meta property="og:description" content="${esc(ld)}">\n$1\n<meta property="og:locale" content="fi_FI">\n<meta name="twitter:card" content="summary_large_image">`);
        }
      }
      // sisäinen haku: ei hakutuloksiin, linkit seurataan
      if (f === 'haku.html' && !/name="robots"/.test(h)) h = h.replace(/(<link rel="canonical" href="[^"]*">)/, `$1\n<meta name="robots" content="noindex,follow">`);
    }
    if (f === '404.html') { h = h.replace(/(href|src)="(?!https?:|#|mailto:)([^"]+)"/g, (m, at, v) => `${at}="${A.BASE}${v.replace(/^\.\//, '')}"`); if (!/noindex/.test(h)) h = h.replace('<head>', '<head>\n<meta name="robots" content="noindex">'); }
    if (!/class="sivu-hero"/.test(h)) {
      const lm = h.match(/<div class="container" style="padding:3rem 1\.5rem;max-width:800px">\s*<h1[^>]*>([\s\S]*?)<\/h1>([\s\S]*?)<\/div>\s*<\/main>/);
      if (lm) h = h.replace(lm[0], `<section class="sivu-hero"><div class="container"><nav class="breadcrumb" aria-label="Murupolku"><a href="index.html">Etusivu</a><span>›</span><span>${lm[1].trim()}</span></nav><div class="sh-in"><div class="sh-teksti"><h1>${lm[1].trim()}</h1></div></div></div></section>\n<div class="container sivu-grid"><div class="sivu-paa">${lm[2].trim()}</div>${sivuAside('', '')}</div>\n</main>`).replace(/<body( class="([^"]*)")?>/, (x, y, c) => /sivu-wide/.test(c || '') ? x : `<body class="${c ? c + ' ' : ''}sivu-wide">`);
    }
    if (!/id="sisalto"/.test(h)) h = h.replace(/<main([^>]*)>/, (m, at) => /\sid=/.test(at) ? m : `<main id="sisalto"${at}>`);
    h = jakoMeta(h, f === 'haaste.html' ? 'kuvat/og/haaste.jpg' : 'kuvat/og/suorapuhe.jpg');
    wr(f, h);
  }
}

function writeSitemap(articles, pages) {
  const urls = [];
  const u = (loc, lastmod) => urls.push(`<url><loc>${loc}</loc><lastmod>${lastmod}</lastmod></url>`);
  const newest = articles.reduce((m, a) => (a.modified > m ? a.modified : m), '2026-01-01');
  for (const p of pages.filter((q) => q.file !== 'avainkortti.html')) u(A.BASE + p.file.replace(/index\.html$/, ''), p.file === 'index.html' ? newest : p.lastmod);
  u(A.BASE + 'haaste.html', newest);
  for (const c of A.CATS) { const own = articles.filter((a) => a.cat === c.key); if (own.length) u(A.BASE + c.key + '/', own.reduce((m, a) => (a.modified > m ? a.modified : m), '2026-01-01')); }
  for (const a of [...articles].sort((x, y) => x.rel.localeCompare(y.rel))) u(a.url, a.modified);
  wr('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
  // llms.txt: tiivis sisällysluettelo tekoälyhauille ja -avustajille (llmstxt.org)
  const yksi = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const osiot = A.CATS.map((c) => { const own = articles.filter((a) => a.cat === c.key).sort((x, y) => x.h1.localeCompare(y.h1, 'fi')); return own.length ? `## ${c.name}\n\n${own.map((a) => `- [${yksi(a.h1)}](${a.url}): ${yksi(a.desc)}`).join('\n')}` : ''; }).filter(Boolean);
  wr('llms.txt', `# ${A.SITE}\n\n> Suomenkielinen verkkojulkaisu itsensä kehittämisestä, terveydestä, rahasta ja sijoittamisesta: kuluttajasta tuottajaksi. Asiat suoraan, väitteet lähteistettyinä. Kirjoittaja: ${A.AUTHOR} (kirja Vaurastumisen harha). Ei kirjautumista.\n\nArtikkelit ovat yleistä tietoa, eivät henkilökohtaista sijoitus-, terveys- tai oikeudellista neuvontaa. Lainatessa mainitse lähteeksi ${A.SITE} ja artikkelin osoite.\n\n## Aloita\n\n- [Aloita tästä](${A.BASE}aloita.html): oppimispolut aiheittain\n- [12 viikon haaste](${A.BASE}haaste.html): ilmainen elämänmuutosohjelma: mieli, keho ja raha\n- [Ruutuaikalaskuri](${A.BASE}ruutuaika.html): paljonko aikaa somelle ja ruudulle kuluu vuodessa\n- [Ruokavaliogeneraattori Vitruvius](${A.RUOKAVALIO_URL}): ilmainen ruokalista ja ostoslista perheelle\n\n${osiot.join('\n\n')}\n`);
}

function writeSearch(articles) {
  const tools = [
    { title: 'Ruokavaliogeneraattori perheelle – puhdas ja edullinen ruokalista', slug: 'ruokavaliogeneraattori', cat: 'terveys-ja-liikunta', cat_name: 'Työkalu', desc: 'Ilmainen työkalu: puhdas, edullinen ja suomalainen ruokalista 1–28 päiväksi, ostoslista, vitamiinit ruoasta, E-koodien tarkistin ja kofeiinilaskuri.', url: A.RUOKAVALIO_URL, preview: 'ruokavalio ruokalista ostoslista E-koodit lisäaineet perhe budjetti' },
    { title: 'Ruutuaikalaskuri – montako päivää vuodessa katsot ruutua?', slug: 'ruutuaika', cat: 'mielenterveys', cat_name: 'Työkalu', desc: 'Laske, paljonko elämästäsi kuluu somen ja ruudun ääressä ja mitä samalla ajalla voisi rakentaa.', url: 'ruutuaika.html', preview: 'ruutuaika some puhelin aika laskuri' },
    { title: 'Sijoitussanasto – osaketermit suomeksi', slug: 'sanasto', cat: 'sijoittaminen', cat_name: 'Työkalu', desc: 'Sijoitus- ja osaketermit lyhyesti selitettynä.', url: 'sanasto.html', preview: 'sanasto termit P/B osinko warrantti W-8BEN' },
    { title: '12 viikon elämänmuutoshaaste', slug: 'haaste', cat: 'mielenterveys', cat_name: 'Työkalu', desc: 'Ilmainen 12 viikon ohjelma: mieli, keho ja raha kuntoon rinnakkain.', url: 'haaste.html', preview: 'haaste ohjelma 12 viikkoa' },
    { title: '30 päivän haaste: kuri, keho ja mieli kuntoon', slug: '30-paivan-haaste', cat: 'mielenterveys', cat_name: 'Työkalu', desc: '30 päivää ilman sokeria, somea ja uutisia – joka päivä liikettä ja vettä. Kuittaa päivät ja kasvata putkea.', url: '30-paivan-haaste.html', preview: 'haaste 30 päivää putki kuri keho some sokeri' },
    { title: 'Avainkortti – oma edistymisesi, taso ja merkit', slug: 'avainkortti', cat: 'mielenterveys', cat_name: 'Työkalu', desc: 'Taso, kokemuspisteet, putki ja merkit. Tallentuu vain selaimeesi.', url: 'avainkortti.html', preview: 'avainkortti taso merkit XP putki' },
  ];
  const items = articles.map((a) => ({ title: a.h1, slug: a.slug, cat: a.cat, cat_name: catOf(a.cat).name, desc: a.desc, url: a.rel, date: a.modified || a.date, preview: a.text.slice(0, 220) }));
  wr('search.json', JSON.stringify([...tools, ...items]));
  // Kertauskysymykset (peli.js näyttää viikko sitten luettujen artikkelien kysymyksiä avainkortissa ja etusivulla)
  const kertaus = {};
  for (const a of articles) {
    const sec = (a.body.match(/<section class="tarkista">([\s\S]*?)<\/section>/) || [])[1];
    if (!sec) continue;
    const qs = [...sec.matchAll(/<details>\s*<summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)].map((m) => [strip(m[1]), strip(m[2].replace(/<ul class="vaihtoehdot"[\s\S]*?<\/ul>/, ''))]).filter(([q, v]) => q && v);
    if (qs.length) kertaus[a.rel] = { t: a.h1, q: qs.slice(0, 5) };
  }
  wr('kertaus.json', JSON.stringify(kertaus));
}

main();
