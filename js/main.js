(function(){
  'use strict';

  // ── Mobiilimenu ────────────────────────────────────────────
  var toggle = document.getElementById('menu-toggle');
  var navLinks = document.querySelector('.nav-links');
  if(toggle && navLinks){
    toggle.addEventListener('click', function(){
      var open = navLinks.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open);
    });
  }

  // ── Ulkoiset linkit ────────────────────────────────────────
  document.querySelectorAll('.article-body a').forEach(function(a){
    if(a.hostname && a.hostname !== location.hostname){
      if(!a.getAttribute('target')) a.setAttribute('target','_blank');
      if(!a.getAttribute('rel')) a.setAttribute('rel','noopener');
    }
  });

  // ── TOC: vain H2, max 6 kpl ───────────────────────────────
  var tocWidget = document.getElementById('toc-widget');
  if(tocWidget){
    // Vain H2, ei H3
    var headings = Array.prototype.slice.call(document.querySelectorAll('.article-body h2')).filter(function(h){return !h.closest('.lahteet');}).slice(0, 12);
    if(headings.length >= 2){
      var ul = document.createElement('ul');
      ul.className = 'toc-list';
      var idx = 0;
      headings.forEach(function(h){
        if(!h.id){ h.id = 'h-' + (++idx); }
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.href = '#' + h.id;
        // Lyhennetään jos liian pitkä
        var txt = h.textContent.trim();
        a.textContent = txt.length > 55 ? txt.slice(0,52)+'…' : txt;
        a.addEventListener('click', function(e){
          e.preventDefault();
          h.scrollIntoView({behavior:'smooth', block:'start'});
        });
        li.appendChild(a);
        ul.appendChild(li);
      });
      var title = document.createElement('div');
      title.className = 'toc-title';
      title.textContent = 'Sisällysluettelo';
      tocWidget.appendChild(title);
      tocWidget.appendChild(ul);
    } else {
      tocWidget.style.display = 'none';
    }
  }

  // ── Reading progress bar ───────────────────────────────────
  var bar = document.createElement('div');
  bar.className = 'sp-progress';
  document.body.appendChild(bar);
  window.addEventListener('scroll', function(){
    var h = document.documentElement, b = document.body;
    var st = h.scrollTop || b.scrollTop;
    var sh = (h.scrollHeight || b.scrollHeight) - h.clientHeight;
    if(sh > 0) bar.style.width = (st / sh * 100) + '%';
  }, {passive: true});

})();


/* ==========================================================================
   Suorapuhe v2 – lukukokemus
   - "N min jäljellä" -merkki navigaatiossa
   - sisällysluettelo seuraa lukijaa (luetut osiot merkitään)
   - kun artikkeli on luettu loppuun, lähetetään 'sp:complete' (readpath.js
     merkitsee artikkelin luetuksi ja näyttää "Luit loppuun" -kortin)
   ========================================================================== */
(function(){
  'use strict';
  var body = document.querySelector('.article-body');
  if (!body) return;


  var WPM = 200;
  var words = (body.innerText || body.textContent || '').trim().split(/\s+/).length;
  var totalMin = Math.max(1, Math.round(words / WPM));

  // Jäljellä oleva aika -merkki navigaatioon
  var nav = document.querySelector('.site-nav-inner');
  var pill = document.createElement('span');
  pill.className = 'sp-remaining';
  pill.setAttribute('aria-live', 'polite');
  if (nav) {
    var toggle = document.getElementById('menu-toggle');
    if (toggle) nav.insertBefore(pill, toggle); else nav.appendChild(pill);
  }

  // Sisällysluettelon tila
  var tocLinks = [], heads = [];
  function collectToc(){
    tocLinks = Array.prototype.slice.call(document.querySelectorAll('.toc-list a'));
    heads = tocLinks.map(function(a){ return document.getElementById(a.getAttribute('href').slice(1)); });
    var w = document.getElementById('toc-widget');
    if (w && tocLinks.length && !w.querySelector('.toc-progress')) {
      var p = document.createElement('div');
      p.className = 'toc-progress';
      p.innerHTML = '<span></span>';
      w.appendChild(p);
    }
  }

  var completed = false, ticking = false;
  function update(){
    ticking = false;
    var rect = body.getBoundingClientRect();
    var vh = window.innerHeight || document.documentElement.clientHeight;
    var read = (vh * 0.6 - rect.top) / rect.height;          // luettu osuus tekstistä
    read = Math.min(1, Math.max(0, read));
    var started = rect.top < vh * 0.4;

    // Jäljellä-merkki
    var left = Math.ceil(totalMin * (1 - read));
    if (completed || read >= 0.97) {
      pill.textContent = '✓ Luettu';
      pill.classList.add('is-done');
    } else {
      pill.textContent = '' + left + ' min jäljellä';
      pill.classList.remove('is-done');
    }
    pill.classList.toggle('is-on', started);

    // Sisällysluettelo
    var line = 110, activeIdx = -1;
    for (var i = 0; i < heads.length; i++) {
      if (heads[i] && heads[i].getBoundingClientRect().top < line) activeIdx = i;
    }
    for (var j = 0; j < tocLinks.length; j++) {
      tocLinks[j].classList.toggle('is-active', j === activeIdx);
      tocLinks[j].classList.toggle('is-done', j < activeIdx || (completed && j <= activeIdx));
    }
    var tp = document.querySelector('.toc-progress > span');
    if (tp) tp.style.width = Math.round(read * 100) + '%';

    // Valmis: lukija on päässyt tekstin loppuun
    if (!completed && rect.bottom < vh * 0.95 && read > 0.9) {
      completed = true;
      document.dispatchEvent(new CustomEvent('sp:complete'));
      update();
    }
  }
  function onScroll(){ if (!ticking) { ticking = true; setTimeout(update, 60); } }

  function start(){
    collectToc();
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
  }
  // Odota, että readpath.js on kuuntelemassa ja TOC on rakennettu
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ setTimeout(start, 0); });
  else setTimeout(start, 0);
  window.addEventListener('load', function(){ collectToc(); onScroll(); });
})();

/* Haaste-painike yläpalkkiin myös suljetulla mobiilivalikolla */
(function(){
  var big=document.querySelector(".nav-links .nav-haaste"), inner=document.querySelector(".site-nav-inner");
  if(!big||!inner||big.classList.contains("active")) return;
  var a=document.createElement("a");
  a.className="sp-nav-haaste-mini"; a.href=big.getAttribute("href"); a.textContent=big.textContent.replace(/ ·.*/,"");
  var t=document.getElementById("menu-toggle");
  if(t) inner.insertBefore(a,t); else inner.appendChild(a);
})();

/* ==========================================================================
   v7: jakonapit, mobiilin sisällysluettelo, sanaston haku
   ========================================================================== */
(function(){
  'use strict';
  // Jakonapit: natiivi jako (puhelimet) ja linkin kopiointi
  document.querySelectorAll('.jaa').forEach(function(box){
    var U = function(){ return box.getAttribute('data-url') || location.href; }, T = function(){ return box.getAttribute('data-title') || document.title; };
    var nat = box.querySelector('.jaa-native');
    if (nat && navigator.share) {
      nat.hidden = false;
      nat.addEventListener('click', function(){ navigator.share({ title: T(), text: T(), url: U() }).catch(function(){}); });
    }
    var cp = box.querySelector('.jaa-kopioi');
    if (cp) cp.addEventListener('click', function(){
      var url = U();
      var done = function(){ cp.textContent = '✓ Kopioitu'; cp.classList.add('is-ok'); setTimeout(function(){ cp.textContent = 'Kopioi linkki'; cp.classList.remove('is-ok'); }, 2200); };
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, function(){ prompt('Kopioi linkki:', url); });
      else prompt('Kopioi linkki:', url);
    });
  });

  // Mobiilin sisällysluettelo (sivupalkki menee mobiilissa sivun loppuun)
  var body = document.querySelector('.sivu-artikkeli .article-body');
  if (body) {
    var hs = Array.prototype.slice.call(body.querySelectorAll('h2')).filter(function(h){ return h.id && !h.closest('.lahteet'); });
    if (hs.length >= 3) {
      var d = document.createElement('details'); d.className = 'toc-mobile';
      var html = '<summary>Tässä artikkelissa (' + hs.length + ' osiota)</summary><ol>';
      hs.forEach(function(h){ html += '<li><a href="#' + h.id + '">' + h.textContent.replace(/</g, '&lt;') + '</a></li>'; });
      d.innerHTML = html + '</ol>';
      body.parentNode.insertBefore(d, body);
      d.addEventListener('click', function(e){ if (e.target.tagName === 'A') d.open = false; });
    }
  }

  // Sanaston suodatus
  var q = document.getElementById('sanasto-haku');
  if (q) {
    var dts = Array.prototype.slice.call(document.querySelectorAll('dl.sanasto dt'));
    q.addEventListener('input', function(){
      var v = q.value.trim().toLowerCase();
      dts.forEach(function(dt){
        var dd = dt.nextElementSibling;
        var hit = !v || (dt.textContent + ' ' + (dd ? dd.textContent : '')).toLowerCase().indexOf(v) >= 0;
        dt.classList.toggle('piilossa', !hit); if (dd) dd.classList.toggle('piilossa', !hit);
      });
    });
  }

  // ── Tuottajahaku (esim. Bovaer-lista): hakee artikkelin taulukoista ──
  var th = document.querySelector('.tuottajahaku');
  if (th) {
    var hk = th.querySelector('input'), out = th.querySelector('.tuottajahaku-tulos');
    var norm = function (t) { return String(t || '').toLowerCase().replace(/\s+/g, ' ').trim(); };
    var esc2 = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var rows = [];
    Array.prototype.forEach.call(document.querySelectorAll('.article-body table'), function (tb, ti) {
      var heads = Array.prototype.map.call(tb.querySelectorAll('thead th'), function (h) { return norm(h.textContent); });
      var iName = heads.indexOf('tuottaja'), iStat = heads.indexOf('status');
      if (iName < 0 || iStat < 0) return;
      Array.prototype.forEach.call(tb.querySelectorAll('tbody tr'), function (tr) {
        var c = tr.children; if (!c[iName]) return;
        var extra = Array.prototype.filter.call(c, function (x, i) { return i !== iName && i !== iStat; }).map(function (x) { return x.textContent.trim(); }).filter(function (t) { return t && !/^\d+$/.test(t); });
        rows.push({ tr: tr, name: c[iName].textContent.trim(), stat: c[iStat] ? c[iStat].textContent.trim() : '', info: extra.join(' · '), list: ti });
      });
    });
    var show = function () {
      var v = norm(hk.value);
      rows.forEach(function (r) { r.tr.classList.remove('haku-osuma'); });
      if (v.length < 2) { out.innerHTML = ''; return; }
      var hits = rows.filter(function (r) { return norm(r.name + ' ' + r.info).indexOf(v) >= 0; });
      if (!hits.length) {
        out.innerHTML = '<div class="th-rivi th-tuntematon"><b>Ei listoilla: ' + esc2(hk.value.trim()) + '</b><span>Tuottajasta ei ole vahvistusta kumpaankaan suuntaan. Kysy suoraan tuottajalta, käyttääkö se tai sen maidon- tai lihantoimittajat 3-NOP-rehulisäainetta (Bovaer). Varmin valinta kaupassa on EU-luomumerkki, koska luomutuotannossa Bovaer ei ole sallittu.</span></div>';
        return;
      }
      out.innerHTML = hits.slice(0, 8).map(function (r) {
        var cls = /✓/.test(r.stat) ? 'th-ok' : /✗/.test(r.stat) ? 'th-ei' : 'th-varo';
        r.tr.classList.add('haku-osuma');
        return '<div class="th-rivi ' + cls + '"><b>' + esc2(r.name) + '</b><span class="th-status">' + esc2(r.stat) + '</span>' + (r.list > 0 && r.info ? '<span>' + esc2(r.info) + '</span>' : '') + '</div>';
      }).join('') + (hits.length > 8 ? '<p class="tuottajahaku-huom">Näytetään 8 / ' + hits.length + ' osumasta. Tarkenna hakua.</p>' : '');
    };
    hk.addEventListener('input', show);
  }
})();
