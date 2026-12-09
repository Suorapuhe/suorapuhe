/* Suorapuhe – ruutuaikalaskuri. Kaikki lasketaan selaimessa, mitään ei tallenneta eikä lähetetä. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var f = function (n, d) { return Number(n).toLocaleString('fi-FI', { maximumFractionDigits: d || 0, minimumFractionDigits: d || 0 }); };
  var URL0 = 'https://suorapuhe.fi/ruutuaika.html';

  // Tulos voidaan jakaa linkkinä: ?s=2.5&u=0.5&v=1.5
  var q = new URLSearchParams(location.search);
  [['s', 'rl-some'], ['u', 'rl-uutiset'], ['v', 'rl-viihde']].forEach(function (p) { if (q.has(p[0])) $(p[1]).value = q.get(p[0]); });

  function h(v) { var t = Math.floor(v), m = Math.round((v - t) * 60); return (t ? t + ' h' : '') + (m ? ' ' + m + ' min' : (t ? '' : '0 h')); }

  function calc() {
    var s = +$('rl-some').value, u = +$('rl-uutiset').value, v = +$('rl-viihde').value;
    var age = Math.min(90, Math.max(10, +$('rl-ika').value || 30)), eur = Math.max(0, +$('rl-tunti').value || 0);
    $('rl-some-v').textContent = h(s); $('rl-uutiset-v').textContent = h(u); $('rl-viihde-v').textContent = h(v);
    var day = s + u + v, year = day * 365, days = year / 24, wake = year / 16;
    var left = Math.max(0, 80 - age), lifeYears = day * 365 * left / 24 / 365;
    $('rl-paivat').textContent = f(days) + ' vuorokautta';
    $('rl-selite').textContent = day > 0
      ? 'Se on ' + f(days / 30.4, 1) + ' kuukautta joka vuosi – ' + h(day) + ' päivässä. Somen ja politiikan osuus on ' + f(((s + u) * 365) / 24) + ' vuorokautta.'
      : 'Nolla tuntia? Kirjoita tämä sivusto uusiksi – sinua ei tarvitse herättää.';
    $('rl-tunnit').textContent = f(year);
    $('rl-valve').textContent = f(wake);
    $('rl-elama').textContent = f(lifeYears, 1);
    $('rl-raha').textContent = f(year * eur) + ' €';

    var su = (s + u) * 365; // some + uutiset tuntia vuodessa
    var items = [
      ['', f(su / 6) + ' kirjaa', 'luettua, jos yksi kirja vie noin 6 tuntia.'],
      ['', f(su * 0.5 / 10) + ' flippiä', 'myytyä, jos puolet some- ja uutisajasta menisi flippaukseen ja yksi kauppa veisi 10 tuntia ostosta myyntiin.'],
      ['', f(su / 0.5 / 52, 1) + ' puolen tunnin lenkkiä viikossa', 'koko vuoden ajan pelkällä some- ja uutisajalla.'],
      ['', f(su / 24) + ' vuorokautta', 'yhteistä aikaa perheen tai ystävien kanssa – joka vuosi.'],
      ['', f(su * 0.25 * eur) + ' €', 'lisätuloa vuodessa, jos vain neljännes some- ja uutisajasta muuttuisi työksi omalla tuntiarvollasi.'],
    ];
    $('rl-vaihtoehdot').innerHTML = items.map(function (i) { return '<li>' + i[0] + ' <b>' + i[1] + '</b> ' + i[2] + '</li>'; }).join('');

    // Jakolinkit tuloksen kanssa
    var link = URL0 + '?s=' + s + '&u=' + u + '&v=' + v;
    var text = 'Ruudun ääressä menee minulla ' + f(days) + ' vuorokautta vuodessa. Paljonko sinulla?';
    var e = encodeURIComponent;
    $('rl-wa').href = 'https://wa.me/?text=' + e(text + ' ' + link);
    $('rl-fb').href = 'https://www.facebook.com/sharer/sharer.php?u=' + e(link);
    $('rl-x').href = 'https://x.com/intent/post?text=' + e(text) + '&url=' + e(link);
    $('rl-tg').href = 'https://t.me/share/url?url=' + e(link) + '&text=' + e(text);
    var box = $('rl-jaa'); box.setAttribute('data-url', link); box.setAttribute('data-title', text);
  }
  document.querySelectorAll('#rl-lomake input').forEach(function (i) { i.addEventListener('input', calc); });
  calc();
})();
