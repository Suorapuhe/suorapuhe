#!/usr/bin/env node
// Suorapuhe – kuvageneraattori (Windows + Microsoft Edge tai Chrome).
// Ajo: node tyokalut/kuvat.mjs   (lisää --uudelleen, jos haluat luoda kaikki kuvat uudelleen)
// Luo: uusien artikkelien kansikuvat (kuvat/kannet/), somejakokuvat JPG-muodossa (kuvat/og/),
// sivujen jakokuvat, logon ja kirjan kansipienoiskuvat. Ajo ennen rakenna.mjs:ää tai sen jälkeen.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as A from './asetukset.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FORCE = process.argv.includes('--uudelleen');
const OG = process.argv.includes('--og'); // jakokuvat uudelleen (esim. ilmeen vaihtuessa)
const BROWSERS = [process.env.CHROME, '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/microsoft-edge', '/snap/bin/chromium', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'];
const BROWSER = BROWSERS.find((b) => b && fs.existsSync(b));
if (!BROWSER) { console.error('Edgeä tai Chromea ei löytynyt.'); process.exit(1); }
const fileUrl = (p) => pathToFileURL(path.join(ROOT, p)).href;
const has = (p) => fs.existsSync(path.join(ROOT, p));

const jobs = [];
const add = (out, job) => { if (FORCE || (OG && job.type === 'og') || !has(out)) jobs.push({ out, ...job }); };

// Artikkelit (rakenna.mjs kirjoittaa listan)
const list = has('tyokalut/artikkelit.json') ? JSON.parse(fs.readFileSync(path.join(ROOT, 'tyokalut/artikkelit.json'), 'utf8')) : [];
for (const a of list) {
  const c = A.CATS.find((x) => x.key === a.cat) || { name: '', color: '#c79a3a' };
  const slug = a.rel.split('/')[1].replace(/\.html$/, '');
  if (a.image.startsWith('kuvat/kannet/')) {
    add(a.image, { type: 'cover', title: a.h1, kicker: c.name, color: c.color, scale: 1 });
    add(a.image.replace(/\.jpg$/, '@2x.jpg'), { type: 'cover', title: a.h1, kicker: c.name, color: c.color, scale: 2 });
  }
  const kuva = /\.(webp|png|jpe?g)$/i.test(a.image) && has(a.image) ? fileUrl(a.image) : '';
  add(`kuvat/og/${slug}.jpg`, { type: 'og', title: a.h1, kicker: c.name, src: kuva });
}
// Sivujen jakokuvat
const pages = [
  ['kuvat/og/suorapuhe.jpg', 'Käytät kaksi kuukautta vuodessa muiden elämän seuraamiseen.', 'Kuluttajasta tuottajaksi'],
  ['kuvat/og/aloita.jpg', 'Aloita tästä: kuusi askelta kuluttajasta tuottajaksi', 'Lue järjestyksessä'],
  ['kuvat/og/kirja.jpg', 'Vaurastumisen harha – tätä sinulle ei kerrota koulussa', 'Kirja'],
  ['kuvat/og/kirjoittaja.jpg', 'Kuka on Massikeimo?', 'Kirjoittaja'],
  ['kuvat/og/ruutuaika.jpg', 'Montako päivää vuodessa katsot ruutua? Laske.', 'Ruutuaikalaskuri'],
  ['kuvat/og/sanasto.jpg', 'Sijoitussanasto – osaketermit suomeksi', 'Sanasto'],
];
pages.push(['kuvat/og/haaste.jpg', '30 päivän haaste: kuri, keho ja mieli kuntoon', 'Ilmainen haaste']);
for (const [out, title, kicker] of pages) add(out, { type: 'og', title, kicker, src: '', iso: true });
add('kuvat/logo-512.png', { type: 'logo', png: true });
if (has('kuvat/VaurastumisenHarha-kansi-kuva.png')) {
  add('kuvat/kirja-kansi-240.jpg', { type: 'img', src: fileUrl('kuvat/VaurastumisenHarha-kansi-kuva.png'), w: 240, fit: 'width' });
  add('kuvat/kirja-kansi-480.jpg', { type: 'img', src: fileUrl('kuvat/VaurastumisenHarha-kansi-kuva.png'), w: 480, fit: 'width' });
  add('kuvat/kirja-kansi-960.jpg', { type: 'img', src: fileUrl('kuvat/VaurastumisenHarha-kansi-kuva.png'), w: 960, fit: 'width' });
}

if (!jobs.length) { console.log('Kaikki kuvat ovat jo olemassa.'); process.exit(0); }

const FONTS = { d: fileUrl('fonts/archivo.woff2'), t: fileUrl('fonts/newsreader.woff2') };
const DRAW = `
function loadImg(src){return new Promise(function(res,rej){var i=new Image();i.onload=function(){res(i)};i.onerror=function(){rej(src)};i.src=src;});}
function wrap(ctx,text,maxW){var w=text.split(/\\s+/),lines=[],cur='';w.forEach(function(x){var t=cur?cur+' '+x:x;if(ctx.measureText(t).width>maxW&&cur){lines.push(cur);cur=x}else cur=t});if(cur)lines.push(cur);return lines;}
function cover(j){var S=j.scale||1;var c=document.createElement('canvas');c.width=1200*S;c.height=630*S;var g=c.getContext('2d');g.scale(S,S);
 var bg=g.createLinearGradient(0,0,1200,630);bg.addColorStop(0,'#141414');bg.addColorStop(1,'#1d140a');g.fillStyle=bg;g.fillRect(0,0,1200,630);
 var r=g.createRadialGradient(950,-50,10,950,-50,700);r.addColorStop(0,'rgba(199,154,58,.35)');r.addColorStop(1,'rgba(199,154,58,0)');g.fillStyle=r;g.fillRect(0,0,1200,630);
 g.fillStyle='#c79a3a';g.fillRect(0,0,1200,10);
 g.font='800 26px "Segoe UI",system-ui,sans-serif';g.fillStyle='#c79a3a';g.letterSpacing='6px';g.fillText('SUORAPUHE',72,92);g.letterSpacing='0px';
 g.font='800 22px "Segoe UI",system-ui,sans-serif';var k=(j.kicker||'').toUpperCase();var kw=g.measureText(k).width+36;g.fillStyle=j.color;roundRect(g,72,122,kw,40,20);g.fill();g.fillStyle='#fff';g.fillText(k,90,150);
 var size=68,lines;for(;size>=44;size-=4){g.font='800 '+size+'px "Segoe UI",system-ui,sans-serif';lines=wrap(g,j.title,1050);if(lines.length<=4)break;}
 lines=lines.slice(0,4);g.fillStyle='#ffffff';var y=222+size;lines.forEach(function(l){g.fillText(l,72,y);y+=size*1.16;});
 g.fillStyle='#c79a3a';g.fillRect(72,548,80,7);g.font='600 24px "Segoe UI",system-ui,sans-serif';g.fillStyle='#bdb6a6';g.fillText('Massikeimo · Kuluttajasta tuottajaksi',172,560);
 return c;}
function roundRect(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
async function fontit(){if(window.__f)return;window.__f=1;var a=new FontFace('Archivo','url('+FONTS.d+')',{weight:'100 900',stretch:'62% 125%'});var t=new FontFace('Newsreader','url('+FONTS.t+')',{weight:'200 800'});document.fonts.add(await a.load());document.fonts.add(await t.load());}
async function og(j){await fontit();var c=document.createElement('canvas');c.width=1200;c.height=630;var g=c.getContext('2d');
 var P='#f4f5f6',I='#16181c',R='#c4301a',M='#5b626b';g.fillStyle=P;g.fillRect(0,0,1200,630);
 var tw=j.src?600:1056;
 if(j.src){try{var im=await loadImg(j.src);var x0=600,w0=600;var s=Math.max(w0/im.naturalWidth,630/im.naturalHeight);var w=im.naturalWidth*s,h=im.naturalHeight*s;g.save();g.beginPath();g.rect(x0,0,w0,630);g.clip();g.filter='saturate(.85) contrast(1.04)';g.drawImage(im,x0+(w0-w)/2,(630-h)/2,w,h);g.restore();g.filter='none';}catch(e){tw=1056;}}
 if(tw<1000){g.fillStyle=I;g.fillRect(598,0,4,630);}
 g.fillStyle=R;g.fillRect(64,76,46,4);g.fontStretch='normal';g.font='700 21px Archivo';g.letterSpacing='4px';g.fillStyle=R;g.fillText((j.kicker||'').toUpperCase(),126,85);g.letterSpacing='0px';
 var max=tw-(tw<1000?100:64),size=j.iso?108:84,lines;for(;size>=40;size-=4){g.font='800 '+(j.iso?'extra-condensed':'condensed')+' '+size+'px Archivo';lines=wrap(g,j.title,max);if(lines.length<=(j.iso?3:5)&&lines.length*size*0.98<330)break;}
 g.fillStyle=I;var y=150+size*.86;lines.forEach(function(l){g.fillText(l,64,y);y+=size*1.0;});
 g.fillStyle=I;g.fillRect(64,520,tw<1000?500:1072,2);
 g.font='850 condensed 44px Archivo';g.fillStyle=I;g.fillText('Suorapuhe',64,578);var ww=g.measureText('Suorapuhe').width;g.fillStyle=R;g.fillText('.',64+ww,578);
 if(tw>1000){g.font='italic 400 24px Newsreader';g.fillStyle=M;g.textAlign='right';g.fillText('Kuluttajasta tuottajaksi · suorapuhe.fi',1136,575);g.textAlign='left';}else{g.font='600 18px Archivo';g.fillStyle=M;g.textAlign='right';g.fillText('SUORAPUHE.FI',536,573);g.textAlign='left';}
 return c;}
function logo(){var c=document.createElement('canvas');c.width=512;c.height=512;var g=c.getContext('2d');g.fillStyle='#111';g.fillRect(0,0,512,512);g.fillStyle='#c79a3a';g.fillRect(0,0,512,18);
 g.font='900 300px "Segoe UI",system-ui,sans-serif';g.textAlign='center';g.fillStyle='#c79a3a';g.fillText('S',256,350);g.font='800 46px "Segoe UI",system-ui,sans-serif';g.fillStyle='#fff';g.letterSpacing='8px';g.fillText('SUORAPUHE',262,450);return c;}
async function img(j){var i=await loadImg(j.src);var c=document.createElement('canvas');var g=c.getContext('2d');
 if(j.fit==='width'){c.width=j.w;c.height=Math.round(i.naturalHeight*j.w/i.naturalWidth);g.drawImage(i,0,0,c.width,c.height);return c;}
 c.width=j.w;c.height=j.h;var s=Math.max(j.w/i.naturalWidth,j.h/i.naturalHeight);var w=i.naturalWidth*s,h=i.naturalHeight*s;g.fillStyle='#111';g.fillRect(0,0,j.w,j.h);g.drawImage(i,(j.w-w)/2,(j.h-h)/2,w,h);return c;}
(async function(){var out=[];for(var n=0;n<JOBS.length;n++){var j=JOBS[n];try{var c=j.type==='cover'?cover(j):j.type==='og'?await og(j):j.type==='logo'?logo():await img(j);out.push(c.toDataURL(j.png?'image/png':'image/jpeg',j.scale===2?0.8:0.84));}catch(e){out.push('VIRHE '+e);}}
 var p=document.createElement('pre');p.id='out';p.textContent=JSON.stringify(out);document.body.appendChild(p);})();`;

// Väliaikaiskansio repon sisällä: Ubuntun snap-Chromium ei näe järjestelmän /tmp-kansiota
fs.mkdirSync(path.join(ROOT, '.tmp'), { recursive: true });
const tmp = fs.mkdtempSync(path.join(ROOT, '.tmp', 'sp-kuvat-'));
let made = 0;
for (let i = 0; i < jobs.length; i += 20) {
  const batch = jobs.slice(i, i + 20);
  const htmlFile = path.join(tmp, `b${i}.html`);
  fs.writeFileSync(htmlFile, `<!doctype html><meta charset="utf-8"><body><script>var JOBS=${JSON.stringify(batch)},FONTS=${JSON.stringify(FONTS)};${DRAW}</script></body>`);
  const dom = execFileSync(BROWSER, ['--headless=new', '--disable-gpu', '--allow-file-access-from-files', '--virtual-time-budget=30000', `--user-data-dir=${path.join(tmp, 'profiili')}`, '--dump-dom', pathToFileURL(htmlFile).href], { maxBuffer: 512 * 1024 * 1024 }).toString();
  const m = dom.match(/<pre id="out">([\s\S]*?)<\/pre>/);
  if (!m) { console.error('Selain ei palauttanut kuvia erässä', i); continue; }
  const arr = JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
  arr.forEach((d, k) => {
    const job = batch[k];
    if (!d.startsWith('data:')) { console.error(job.out, d); return; }
    const outPath = path.join(ROOT, job.out);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, Buffer.from(d.split(',')[1], 'base64'));
    made++;
  });
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`Kuvia luotu: ${made}/${jobs.length}`);
