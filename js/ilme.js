/* Suorapuhe – ilme 'Signaali': kohina suoristuu vierittäessä. Valikon piilotus,
   osioiden esiinnousu ja tavutus. Ei kirjastoja; liike jää pois, kun liikettä on vähennetty. */
(function () {
  'use strict';
  var d = document, w = window;
  var vahenna = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  d.documentElement.classList.add('ilme-js');

  /* ---- suomen tavutus: selain ei tavuta suomea itse, joten tasattu palsta saa
     pehmeät tavuviivat konsonanttisäännöllä (ennen konsonantti+vokaali-paria) ---- */
  var V = 'aeiouyäöåAEIOUYÄÖÅ', SANA = /[A-Za-zÅÄÖåäöéü]{7,}/g;
  function tavu(w) {
    if (/[A-Z]{2}/.test(w)) return w;
    var o = '', vok = false;
    for (var i = 0; i < w.length; i++) {
      var ch = w[i];
      if (vok && i >= 2 && i <= w.length - 2 && V.indexOf(ch) < 0 && V.indexOf(w[i + 1]) >= 0) o += '\u00AD';
      if (V.indexOf(ch) >= 0) vok = true;
      o += ch;
    }
    return o;
  }
  var palstat = d.querySelectorAll('.article-body th, .article-body td:first-child, .article-body p, .article-body li, .etu-hero-inner > p, .etu-ingressi, .manifesti p, .etu-osio > p, .card-desc, .cat-desc, .article-standfirst, .tyokalu span, .vaihe-kortti p, .aihe-kortti small, .etu-kirja p, .footer-desc, .polku-kortti p, .laatikko p, .tyokalu-nosto p, .hz-promo p, .sivu-hero p');
  palstat.forEach(function (el) {
    var tw = d.createTreeWalker(el, NodeFilter.SHOW_TEXT), n;
    while ((n = tw.nextNode())) if (n.nodeValue.length > 6) n.nodeValue = n.nodeValue.replace(SANA, tavu);
  });

  /* ---- osiot nousevat näkyviin ---- */
  /* ---- leveä taulukko vierii omassa kehyksessään eikä mene sivupalkin alle ---- */
  d.querySelectorAll('.article-body table').forEach(function (t) {
    if (t.closest('.laskuri, .tv')) return;
    var k = d.createElement('div'), v = d.createElement('p');
    k.className = 'tv'; v.className = 'tv-vihje'; v.textContent = 'Vieritä taulukkoa sivulle \u2192';
    if (t.rows[0] && t.rows[0].cells.length > 5) k.className += ' tv-leve';
    // luku ja yksikkö pysyvät samalla rivillä
    var tw = d.createTreeWalker(t, 4), n;
    while ((n = tw.nextNode())) n.nodeValue = n.nodeValue.replace(/(\d) (?=\d{3}(?!\d)|M?€|%|kg|min|kcal|g\b|h\b)/g, '$1\u00a0');
    t.parentNode.insertBefore(k, t); k.appendChild(t); k.parentNode.insertBefore(v, k);
    function mittaa() { var yli = k.scrollWidth > k.clientWidth + 4; v.hidden = !yli; if (yli) k.tabIndex = 0; else k.removeAttribute('tabindex'); }
    mittaa(); w.addEventListener('resize', mittaa); w.addEventListener('load', mittaa);
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(mittaa);
  });
  var osiot = d.querySelectorAll('.etu-osio, .cat-osio, .lue-seuraavaksi');
  if (!vahenna && 'IntersectionObserver' in w) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('nakyy'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px 15% 0px' });
    osiot.forEach(function (o) { io.observe(o); });
  } else {
    osiot.forEach(function (o) { o.classList.add('nakyy'); });
  }

  /* ---- valikko väistyy alas vieritettäessä, palaa ylös vieritettäessä ---- */
  var nav = d.querySelector('.site-nav');
  if (nav) {
    var ed = w.scrollY, tikki = false;
    w.addEventListener('scroll', function () {
      if (tikki) return; tikki = true;
      w.requestAnimationFrame(function () {
        var y = w.scrollY, auki = d.querySelector('.nav-links.open, .nav-links.active, .menu-toggle[aria-expanded="true"]');
        if (!auki && y > 240 && y > ed + 6) nav.classList.add('nav-piilossa');
        else if (y < ed - 6 || y < 240) nav.classList.remove('nav-piilossa');
        ed = y; tikki = false;
      });
    }, { passive: true });
    nav.addEventListener('focusin', function () { nav.classList.remove('nav-piilossa'); });
  }

  /* ---- SIGNAALI ----
     Sivuston tunnus: kohina → suora viiva. Kannen otsikon kirjaimet aaltoilevat kuin
     häiriöinen signaali ja asettuvat suoraan riviin, kun lukija vierittää. Yläreunan
     signaalijana suoristuu sitä mukaa kuin artikkelia on luettu. */
  function kohina(i, s) { return Math.sin(i * 0.61 + s) * 0.55 + Math.sin(i * 1.73 + s * 2.1) * 0.3 + Math.sin(i * 3.1 + s * .7) * 0.15; }

  // 1) kannen otsikko: kirjaimet omiksi elementeikseen (ruudunlukija lukee alkuperäisen tekstin)
  var kansi = d.querySelector('.etu-hero');
  var h1 = kansi && kansi.querySelector('h1');
  if (h1 && !vahenna) {
        var kuva = d.createElement('span'); kuva.setAttribute('aria-hidden', 'true'); kuva.className = 'sg-rivi';
    var ix = 0;
    (function pilko(lahde, kohde) {
      lahde.childNodes.forEach(function (n) {
        if (n.nodeType === 3) {
          n.nodeValue.split(/(\s+)/).forEach(function (sana) {
            if (!sana) return;
            if (/^\s+$/.test(sana)) { kohde.appendChild(d.createTextNode(' ')); return; }
            var sw = d.createElement('span'); sw.className = 'sg-sana';
            for (var k = 0; k < sana.length; k++) {
              var ch = d.createElement('span'); ch.className = 'sg-k'; ch.textContent = sana[k];
              ch.style.setProperty('--y', kohina(ix, 0).toFixed(3));
              ch.style.setProperty('--x', (Math.sin(ix * 2.3) * 0.5).toFixed(3));
              ch.style.setProperty('--d', (120 + ix * 22) + 'ms');
              ix++; sw.appendChild(ch);
            }
            kohde.appendChild(sw);
          });
        } else if (n.nodeType === 1) { var e = n.cloneNode(false); kohde.appendChild(e); pilko(n, e); }
      });
    })(h1, kuva);
    h1.setAttribute('aria-label', h1.textContent.replace(/\s+/g, ' ').trim()); h1.textContent = ''; h1.appendChild(kuva); h1.classList.add('sg-otsikko');
    kansi.classList.add('sg-kansi');
  }

  // 2) signaalijana: kannessa iso, muilla sivuilla yläreunan lukemisen edistyminen
  function jana(cv, haeP, vari, kohinaVari) {
    var g = cv.getContext('2d'), t0 = performance.now(), raf = 0, nakyy = true;
    function koko() { var r = Math.min(w.devicePixelRatio || 1, 2); cv.width = Math.round(cv.clientWidth * r); cv.height = Math.round(cv.clientHeight * r); }
    function piirra(nyt) {
      var p = haeP(), W = cv.width, H = cv.height, y0 = H / 2, t = vahenna ? 0 : (nyt - t0) / 1000, r = W / Math.max(1, cv.clientWidth);
      g.clearRect(0, 0, W, H); g.lineWidth = 1.25 * r; g.lineJoin = 'round';
      var raja = W * p;
      // luettu osa: suora signaali
      g.strokeStyle = vari; g.beginPath(); g.moveTo(0, y0); g.lineTo(raja, y0); g.stroke();
      // lukematon osa: kohina, joka vaimenee raja-alueella
      g.strokeStyle = kohinaVari; g.beginPath();
      for (var x = raja; x <= W; x += 2 * r) {
        var lahto = Math.min(1, (x - raja) / (W * .08 + 1));
        var a = (H * .36) * lahto * (0.35 + 0.65 * Math.abs(kohina(x / (9 * r), t * 1.6)));
        var y = y0 + a * Math.sin(x / (3.1 * r) + t * 7) * (Math.sin(x / (41 * r) + t) * .5 + .5);
        if (x === raja) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
      // mittauspiste
      g.fillStyle = vari; g.fillRect(raja - 1.5 * r, y0 - 5 * r, 3 * r, 10 * r);
      raf = (!vahenna && nakyy && !d.hidden) ? w.requestAnimationFrame(piirra) : 0;
    }
    function kaynnista() { if (!raf) raf = w.requestAnimationFrame(piirra); }
    koko(); kaynnista();
    w.addEventListener('resize', function () { koko(); kaynnista(); }, { passive: true });
    w.addEventListener('scroll', kaynnista, { passive: true });
    d.addEventListener('visibilitychange', kaynnista);
    if ('IntersectionObserver' in w) new IntersectionObserver(function (es) { nakyy = es[0].isIntersecting; kaynnista(); }).observe(cv);
  }
  var css = getComputedStyle(d.body), SIG = (css.getPropertyValue('--signal') || '#ff5a3c').trim(), INK = 'rgba(236,238,241,.42)', HIL = (css.getPropertyValue('--muted') || '#949ba3').trim();

  if (kansi) {
    var cv = kansi.querySelector('canvas.ilme-shader');
    if (cv) { cv.className = 'sg-jana'; kansi.querySelector('.etu-hero-inner').appendChild(cv); }
    var mittari = d.createElement('div'); mittari.className = 'sg-mittari'; mittari.setAttribute('aria-hidden', 'true');
    mittari.innerHTML = '<span>Turha melu</span><b class="sg-arvo">100 %</b><span class="sg-ohje">Keskity omaan elämääsi</span>';
    kansi.querySelector('.etu-hero-inner').appendChild(mittari);
    var arvo = mittari.querySelector('.sg-arvo');
    var t00 = performance.now(), KESTO = 900 + (ix || 0) * 22; // signaali suoristuu samassa tahdissa kuin otsikko asettuu
    var kp = function () { var t = Math.min(1, (performance.now() - t00) / KESTO); return 1 - Math.pow(1 - t, 3); };
    var aseta = function () { var p = vahenna ? 1 : kp(); kansi.style.setProperty('--p', p.toFixed(4)); arvo.textContent = Math.round((1 - p) * 100) + ' %'; kansi.classList.toggle('sg-suora', p > .985); };
    (function kierto() { aseta(); if (kp() < 1 && !vahenna) w.requestAnimationFrame(kierto); })();
    if (cv) jana(cv, kp, SIG, HIL);
  }
  var bar = d.querySelector('.sp-progress');
  var runko = d.querySelector('.article-body, .sivu-paa, main');
  if (!kansi && runko) {
    var yla = d.createElement('canvas'); yla.className = 'sg-yla'; yla.setAttribute('aria-hidden', 'true'); d.body.appendChild(yla);
    if (bar) bar.style.display = 'none';
    jana(yla, function () { var r = runko.getBoundingClientRect(), mx = Math.max(1, runko.offsetHeight - w.innerHeight * .6); return Math.min(1, Math.max(0, -r.top / mx)); }, SIG, HIL);
  }
})();

/* Saavutettavuus: nimeää kentät, joilla ei ole <label>-elementtiä (laskurien
   liukusäätimet ym.), viereisen otsikkotekstin mukaan ruudunlukijoita varten. */
(function () {
  'use strict';
  function nimea() {
    document.querySelectorAll('input:not([type=hidden]),select,textarea').forEach(function (k) {
      if ((k.labels && k.labels.length) || k.getAttribute('aria-label') || k.getAttribute('aria-labelledby') || k.title) return;
      var e = k.previousElementSibling;
      if (e && /^(SPAN|LABEL|B|P|DIV)$/.test(e.tagName) && e.textContent.trim()) k.setAttribute('aria-label', e.textContent.trim());
      else if (k.placeholder) k.setAttribute('aria-label', k.placeholder);
    });
  }
  if (document.readyState !== 'loading') nimea(); else document.addEventListener('DOMContentLoaded', nimea);
})();

/* SIGNAALIKARTTA: jokainen artikkeli on ruutu, joka täyttyy luettuna. Etusivulla koko
   kartta, artikkelin lopussa tiivis versio ja seuraava lukematon. Tila luetaan vain
   tämän selaimen tallennuksista (peli.js ja readpath.js), mitään ei lähetetä. */
(function () {
  'use strict';
  var d = document, w = window;
  var skripti = d.currentScript || d.querySelector('script[src*="js/ilme.js"]');
  var JUURI = skripti ? skripti.src.replace(/js\/ilme\.js.*$/, '') : '/';
  var JUURIPOLKU = new URL(JUURI).pathname;
  function avain(s) {
    s = String(s || '').replace(/^https?:\/\/[^/]+/, '');
    if (s.charAt(0) === '/' && s.indexOf(JUURIPOLKU) === 0) s = s.slice(JUURIPOLKU.length);
    return s.replace(/^\/+/, '').replace(/[?#].*$/, '').replace(/\.html$/, '').toLowerCase(); }
  function luetut() {
    var o = {};
    try { var p = JSON.parse(localStorage.getItem('sp_peli_v1') || 'null'); if (p && p.read) Object.keys(p.read).forEach(function (k) { o[avain(k)] = 1; }); } catch (e) {}
    try { var m = d.cookie.match(/(?:^|; )sp_read=([^;]*)/); if (m) Object.keys(JSON.parse(decodeURIComponent(m[1])) || {}).forEach(function (k) { o[avain(k)] = 1; }); } catch (e) {}
    return o;
  }
  var NYT = avain(location.pathname);

  // etusivu
  d.querySelectorAll('.kr-osio').forEach(function (kartta) {
    var L = luetut(), n = 0, seur = null;
    kartta.querySelectorAll('.kr-r[data-k]').forEach(function (r, i) {
      var on = !!L[r.getAttribute('data-k')];
      if (on) { n++; r.classList.add('on'); r.style.setProperty('--i', i); r.setAttribute('aria-label', r.title + ' (luettu)'); }
      else if (!seur || +(r.getAttribute('data-o') || 999) < +(seur.getAttribute('data-o') || 999)) seur = r;
    });
    kartta.querySelectorAll('.kr-osuus').forEach(function (s) {
      var c = s.getAttribute('data-cat'), kaikki = kartta.querySelectorAll('.kr-r[data-k^="' + c + '/"]'), m = 0;
      kaikki.forEach(function (r) { if (r.classList.contains('on')) m++; });
      s.textContent = m + '/' + kaikki.length;
    });
    kartta.querySelector('.kr-n').textContent = n;
    if (seur) { var p = kartta.querySelector('.kr-seur'), a = p.querySelector('a'); a.href = seur.href; a.textContent = seur.title + ' →'; if (n === 0) p.firstChild.nodeValue = 'Aloita: '; p.hidden = false; seur.classList.add('seuraava'); }
    else if (n > 0) { var v = kartta.querySelector('.kr-seur'); v.textContent = 'Kaikki luettu. Tästä alkaa sinun matkasi tuottajaksi.'; v.hidden = false; }
  });

  // lukusarjat: luetut rivit merkitään ja ensimmäinen lukematon nostetaan seuraavaksi
  var LS = luetut();
  d.querySelectorAll('.sarja').forEach(function (ol) {
    var ens = null;
    ol.querySelectorAll('.sarja-rivi[data-k]').forEach(function (r) {
      if (LS[r.getAttribute('data-k')]) { r.classList.add('luettu'); r.querySelector('h3').insertAdjacentHTML('beforeend', '<span class="vh"> (luettu)</span>'); }
      else if (!ens) ens = r;
    });
    if (ens && ens !== ol.firstElementChild && !ol.classList.contains('tiivis')) ens.classList.add('seuraava');
  });

  // polkukortin painike: ensimmäinen lukematon osa
  var LP = luetut();
  d.querySelectorAll('.polku-aloita').forEach(function (b) {
    var kortti = b.closest('.polku-taysi,.ek-osat'), linkit = kortti ? kortti.querySelectorAll('.polku-lista a[data-rel]') : [], luettu = 0, eka = null;
    linkit.forEach(function (a) { if (LP[avain(a.getAttribute('data-rel'))]) luettu++; else if (!eka) eka = a; });
    if (!luettu) return;
    if (eka) { b.href = eka.getAttribute('href'); b.querySelector('span').textContent = 'Jatka polkua · ' + luettu + '/' + linkit.length; b.querySelector('b').textContent = eka.textContent + ' →'; }
    else { b.classList.add('valmis'); b.querySelector('span').textContent = 'Polku luettu · ' + luettu + '/' + linkit.length; b.querySelector('b').textContent = 'Lue uudelleen alusta →'; }
  });

  // artikkelin loppu
  var ennen = d.querySelector('.lue-seuraavaksi');
  if (ennen && d.body.classList.contains('sivu-artikkeli') && w.fetch) {
    fetch(JUURI + 'search.json').then(function (r) { return r.json(); }).then(function (kaikki) {
      var art = kaikki.filter(function (x) { return x.cat_name !== 'Työkalu' && /\.html$/.test(x.url) && !/^https?:/.test(x.url); }).sort(function (x, y) { return x.o - y.o; });
      var laatikko = d.createElement('section'); laatikko.className = 'kr-loppu'; laatikko.setAttribute('aria-label', 'Lukemisen edistyminen');
      ennen.parentNode.insertBefore(laatikko, ennen);
      var tama = art.map(function (x) { return avain(x.url); }).indexOf(NYT);
      function piirra(uusi) {
        var L = luetut(), n = 0, seur = null, eka = null;
        var ruudut = art.map(function (x, i) {
          var k = avain(x.url), on = !!L[k]; if (on) n++;
          if (!on && k !== NYT) { if (!eka) eka = x; if (!seur && i > tama) seur = x; }
          return '<a class="kr-r' + (x.y ? '' : ' syv') + (on ? ' on' : '') + (k === NYT ? ' tama' + (uusi ? ' uusi' : '') : '') + '" href="' + JUURI + x.url + '" title="' + x.title.replace(/"/g, '&quot;') + '" style="--cc:var(--signal)"><span class="vh">' + x.title + '</span></a>';
        });
        function osa(nimi, ydin) {
          var o = [], m = 0;
          art.forEach(function (x, i) { if (!!x.y === ydin) { o.push(ruudut[i]); if (L[avain(x.url)]) m++; } });
          return '<p class="kr-osa' + (ydin ? '' : ' syv') + '">' + nimi + ' <b>' + m + '/' + o.length + '</b></p><div class="kr-ruudut kr-tiivis" aria-hidden="true">' + o.join('') + '</div>';
        }
        if (!seur || !art[tama] || !art[tama].y) seur = eka; // syventävästä palataan polulle
        laatikko.innerHTML = '<div class="kr-loppu-yla"><p class="kr-luku"><b>' + n + '</b><span>/ ' + art.length + ' luettu</span></p>' +
          (seur ? '<a class="kr-loppu-seur" href="' + JUURI + seur.url + '"><small>Seuraava lukematon</small><span>' + seur.title + ' →</span></a>' : '<p class="kr-loppu-seur"><small>Kaikki luettu</small><span>Olet irti kuluttajan roolista. Tästä alkaa sinun matkasi tuottajaksi.</span></p>') +
          '</div>' + osa('Kurssi – suorita nämä', true) + osa('Syventävät – täydentävät kurssia', false);
      }
      piirra(false);
      d.addEventListener('sp:complete', function () { setTimeout(function () { piirra(true); }, 120); });
    }).catch(function () {});
  }
})();

/* Laskurit: ladataan vain sivuille, joilla on [data-laskuri] (js/laskurit.js) */
(function () {
  'use strict';
  function lataa() {
    if (!document.querySelector('[data-laskuri]')) return;
    var oma = document.querySelector('script[src*="js/ilme.js"]');
    if (!oma) return;
    var s = document.createElement('script');
    s.src = oma.getAttribute('src').replace('ilme.js', 'laskurit.js');
    s.defer = true;
    document.head.appendChild(s);
  }
  if (document.readyState !== 'loading') lataa(); else document.addEventListener('DOMContentLoaded', lataa);
})();

/* Pelko ja ahneus -mittari: hakee päivän lukeman Alternative.me:n avoimesta rajapinnasta.
   Ei evästeitä eikä tunnisteita; jos haku epäonnistuu, sivulle jää viimeksi tallennettu lukema. */
(function () {
  'use strict';
  var m = document.querySelector('[data-fng]');
  if (!m || !window.fetch) return;
  var API = 'https://api.alternative.me/';
  function tila(v) { return v < 25 ? 'Äärimmäinen pelko' : v < 47 ? 'Pelko' : v < 55 ? 'Neutraali' : v < 76 ? 'Ahneus' : 'Äärimmäinen ahneus'; }
  function vari(v) { return v < 25 ? '#c4301a' : v < 47 ? '#c9661a' : v < 55 ? '#9a8a1c' : v < 76 ? '#5e8f2a' : '#2e7d44'; }
  function aseta(sel, t) { var e = m.querySelector(sel); if (e) e.textContent = t; return e; }
  fetch(API + 'fng/?limit=60', { credentials: 'omit', referrerPolicy: 'no-referrer' }).then(function (r) { return r.json(); }).then(function (j) {
    var d = j && j.data; if (!d || !d.length) return;
    var v = +d[0].value, pv = new Date(d[0].timestamp * 1000);
    aseta('.fg-arvo', v);
    var t = aseta('.fg-tila', tila(v)); if (t) t.style.color = vari(v);
    var l = m.querySelector('.fg-luku'); if (l) l.style.color = vari(v);
    var i = m.querySelector('.fg-palkki i'); if (i) i.style.left = v + '%';
    aseta('.fg-pvm', pv.getDate() + '.' + (pv.getMonth() + 1) + '.' + pv.getFullYear());
    var ryhma = function (x) { return x < 25 ? 0 : x < 47 ? 1 : x < 55 ? 2 : x < 76 ? 3 : 4; }, r0 = ryhma(v), n = 0;
    while (n < d.length && ryhma(+d[n].value) === r0) n++;
    var nimi = ['äärimmäisen pelon alueella (alle 25)', 'pelon alueella (25–46)', 'neutraalilla alueella (47–54)', 'ahneuden alueella (55–75)', 'äärimmäisen ahneuden alueella (yli 75)'][r0];
    aseta('.fg-putki', n > 1 ? ' Indeksi on ollut ' + nimi + ' ' + (n >= d.length ? 'yli ' + (n - 1) : n) + ' päivää putkeen.' : ' Indeksi siirtyi tänään ' + nimi.replace('alueella', 'alueelle') + '.');
    m.setAttribute('aria-label', 'Crypto Fear and Greed -indeksi ' + v + '/100, ' + tila(v).toLowerCase());
  }).catch(function () {});
  fetch(API + 'v2/ticker/bitcoin/?convert=USD', { credentials: 'omit', referrerPolicy: 'no-referrer' }).then(function (r) { return r.json(); }).then(function (j) {
    var h = j && j.data && j.data['1'] && j.data['1'].quotes.USD.price; if (!h) return;
    aseta('.fg-btc', ' Bitcoin noin ' + (Math.round(h / 100) * 100).toLocaleString('fi-FI') + ' dollaria.');
  }).catch(function () {});
})();
