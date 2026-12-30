/* Suorapuhe – laskurit (flippaus, hinnoittelu, affiliate, miljoonaosinko).
   Artikkeliin: <div class="laskuri" data-laskuri="flippaus"></div>
   Kaikki lasketaan selaimessa. Mitään ei tallenneta eikä lähetetä.
   Luvut tarkistettu joulukuussa 2026 (Verohallinto, ETK). */
(function () {
  'use strict';

  var ALV_RAJA = 20000;        // arvonlisäverovelvollisuuden raja €/tilikausi (2025–)
  var ALV = 0.255;             // yleinen verokanta
  var IRTAIN_RAJA = 5000;      // oman käyttöirtaimiston myynnin verovapaus €/v
  var DAC7_KPL = 30, DAC7_EUR = 2000;
  var YEL_RAJA = 9423.09;      // YEL-vakuuttamisvelvollisuuden alaraja 2026
  var KTV = 0.40, KTV_MAX = 2100, KTV_OMA = 150; // kotitalousvähennys 2026–2027

  var e = function (n, d) { return n.toLocaleString('fi-FI', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); };
  var eur = function (n, d) { return (n < 0 ? '−' : '') + e(Math.abs(n), d === undefined ? (Math.abs(n) < 100 ? 2 : 0) : d) + ' €'; };
  var pros = function (n) { return e(n * 100, n < 0.1 ? 1 : 0) + ' %'; };
  var uid = 0;

  function kentta(k) {
    var id = 'lk' + (++uid);
    k.id = id;
    if (k.tyyppi === 'valinta') {
      return '<fieldset class="lk-valinta"><legend>' + k.nimi + '</legend>' + k.vaihtoehdot.map(function (v, i) {
        return '<label><input type="radio" name="' + id + '" value="' + v[0] + '"' + (i === 0 ? ' checked' : '') + '> ' + v[1] + '</label>';
      }).join('') + '</fieldset>';
    }
    return '<label class="lk-kentta" for="' + id + '"><span class="lk-nimi">' + k.nimi + '</span>' +
      '<span class="lk-syote"><input id="' + id + '" type="number" inputmode="decimal" min="0" step="' + (k.step || 1) + '" value="' + k.arvo + '">' +
      '<span class="lk-yks">' + k.yks + '</span></span>' + (k.vihje ? '<span class="lk-vihje">' + k.vihje + '</span>' : '') + '</label>';
  }

  function luku(el) { var v = parseFloat(String(el.value).replace(',', '.')); return isFinite(v) && v >= 0 ? v : 0; }

  function rakenna(juuri, maar) {
    var html = '<div class="lk-otsake"><span class="lk-kicker">Laskuri</span><h3 class="lk-otsikko">' + maar.otsikko + '</h3>' +
      (maar.ingressi ? '<p class="lk-ingressi">' + maar.ingressi + '</p>' : '') + '</div>' +
      '<form class="lk-lomake" novalidate>' + maar.kentat.map(kentta).join('') + '</form>' +
      '<div class="lk-tulos" aria-live="polite"></div>' +
      '<p class="lk-huom">Arvio on suuntaa antava, eikä se ole vero- tai sijoitusneuvontaa. Laskuri toimii selaimessasi, eikä mitään tallenneta.</p>';
    juuri.innerHTML = html;
    juuri.classList.add('lk-valmis');
    var lomake = juuri.querySelector('form');
    var tulos = juuri.querySelector('.lk-tulos');
    function arvot() {
      var a = {};
      maar.kentat.forEach(function (k) {
        if (k.tyyppi === 'valinta') { var c = lomake.querySelector('input[name="' + k.id + '"]:checked'); a[k.avain] = c ? c.value : k.vaihtoehdot[0][0]; }
        else a[k.avain] = luku(document.getElementById(k.id));
      });
      return a;
    }
    function paivita() { tulos.innerHTML = maar.laske(arvot()); }
    lomake.addEventListener('input', paivita);
    lomake.addEventListener('change', paivita);
    lomake.addEventListener('submit', function (ev) { ev.preventDefault(); });
    paivita();
  }

  function rivi(nimi, arvo, iso) { return '<div class="lk-rivi' + (iso ? ' lk-iso' : '') + '"><dt>' + nimi + '</dt><dd>' + arvo + '</dd></div>'; }
  function huomio(teksti, taso) { return '<li class="lk-' + (taso || 'info') + '">' + teksti + '</li>'; }

  var LASKURIT = {
    flippaus: {
      otsikko: 'Flippauslaskuri: paljonko kaupasta oikeasti jää?',
      ingressi: 'Syötä yhden tyypillisen kaupan luvut. Laskuri näyttää voiton kulujen jälkeen, tuntiansion ja sen, milloin verot ja ALV pitää ottaa huomioon.',
      kentat: [
        { avain: 'tapa', tyyppi: 'valinta', nimi: 'Mitä myyt?', vaihtoehdot: [['osto', 'Ostan tavaraa myydäkseni'], ['oma', 'Myyn omia käytettyjä tavaroitani']] },
        { avain: 'osto', nimi: 'Ostohinta', arvo: 20, yks: '€' },
        { avain: 'myynti', nimi: 'Myyntihinta', arvo: 60, yks: '€' },
        { avain: 'palkkio', nimi: 'Alustan palkkio', arvo: 0, yks: '%', step: 0.5, vihje: 'Tori ja Facebook usein 0 %, eBay noin 13 %' },
        { avain: 'posti', nimi: 'Postitus ja pakkaus', arvo: 0, yks: '€', step: 0.5 },
        { avain: 'min', nimi: 'Aika per kauppa', arvo: 45, yks: 'min', vihje: 'Hankinta, kuvaus, ilmoitus, viestit ja toimitus' },
        { avain: 'kpl', nimi: 'Kauppoja kuukaudessa', arvo: 10, yks: 'kpl' },
        { avain: 'vero', nimi: 'Oma marginaaliveroprosentti', arvo: 30, yks: '%', vihje: 'Löytyy verokortista, tyypillisesti 25–45 %' }
      ],
      laske: function (a) {
        var oma = a.tapa === 'oma';
        var kulut = a.myynti * a.palkkio / 100 + a.posti;
        var voitto = a.myynti - a.osto - kulut;
        var kk = voitto * a.kpl, lvKk = a.myynti * a.kpl, lvV = lvKk * 12, kplV = a.kpl * 12;
        var tunnit = a.min * a.kpl / 60;
        var vero = oma ? (lvV > IRTAIN_RAJA ? Math.max(0, kk) * 0.30 : 0) : Math.max(0, kk) * a.vero / 100;
        var h = '<dl class="lk-luvut">' +
          rivi('Voitto per kauppa', eur(voitto)) +
          rivi('Kate myyntihinnasta', a.myynti ? pros(voitto / a.myynti) : '–') +
          rivi('Tuntiansio', tunnit ? eur(kk / tunnit) + '/h' : '–') +
          rivi('Myynti kuukaudessa', eur(lvKk)) +
          rivi('Voitto kuukaudessa ennen veroja', eur(kk)) +
          rivi('Voitto kuukaudessa verojen jälkeen', eur(kk - vero), true) + '</dl><ul class="lk-huomiot">';
        if (voitto <= 0) h += huomio('Kauppa on tappiollinen. Nosta myyntihintaa, laske ostohintaa tai karsi kuluja.', 'varoitus');
        if (oma) {
          h += lvV <= IRTAIN_RAJA
            ? huomio('Omien käytettyjen tavaroiden myynti on verovapaata, kun myyntihinnat ovat vuodessa yhteensä enintään ' + eur(IRTAIN_RAJA, 0) + '. Sinulla ' + eur(lvV, 0) + ' vuodessa.', 'ok')
            : huomio('Vuoden myynti ' + eur(lvV, 0) + ' ylittää ' + eur(IRTAIN_RAJA, 0) + ':n rajan. Mahdollinen luovutusvoitto on veronalaista pääomatuloa (30 %). Jos ostat tavaraa myydäksesi, valitse ylempi vaihtoehto.', 'varoitus');
        } else {
          h += huomio('Kun ostat tavaraa myydäksesi, voitto on veronalaista tuloa ensimmäisestä eurosta. Säännöllinen toiminta on elinkeinotoimintaa: toiminimi tai laskutuspalvelu.', 'info');
          h += lvV > ALV_RAJA
            ? huomio('Liikevaihto ' + eur(lvV, 0) + ' vuodessa ylittää ALV-rajan ' + eur(ALV_RAJA, 0) + '. Rekisteröidy arvonlisäverovelvolliseksi. Käytetyissä tavaroissa voit käyttää marginaaliverotusta, jolloin vero lasketaan vain myyntikatteesta.', 'varoitus')
            : huomio('Liikevaihto ' + eur(lvV, 0) + ' vuodessa on ' + pros(lvV / ALV_RAJA) + ' ALV-rajasta (' + eur(ALV_RAJA, 0) + ').', 'ok');
        }
        h += (kplV >= DAC7_KPL || lvV > DAC7_EUR)
          ? huomio('Kauppa-alusta ilmoittaa myyntisi Verohallinnolle (DAC7), koska vuodessa kertyy vähintään ' + DAC7_KPL + ' kauppaa tai yli ' + eur(DAC7_EUR, 0) + ' myyntiä samalla alustalla.', 'info')
          : huomio('Alle ' + DAC7_KPL + ' kauppaa ja enintään ' + eur(DAC7_EUR, 0) + ' vuodessa samalla alustalla: alusta ei ilmoita sinua DAC7-säännösten perusteella.', 'ok');
        return h + '</ul>';
      }
    },

    hinnoittelu: {
      otsikko: 'Hinnoittelulaskuri: mikä tuntihinta riittää?',
      ingressi: 'Aloita siitä, paljonko haluat itse tienata. Laskuri lisää kulut, YEL-maksun, laskutuspalvelun palkkion ja ALV:n ja näyttää, mitä asiakas maksaa kotitalousvähennyksen jälkeen.',
      kentat: [
        { avain: 'malli', tyyppi: 'valinta', nimi: 'Miten laskutat?', vaihtoehdot: [['tmi', 'Toiminimi'], ['lp', 'Laskutuspalvelu (kevytyrittäjä)']] },
        { avain: 'tavoite', nimi: 'Tavoitetulo itsellesi kuukaudessa', arvo: 2500, yks: '€', step: 50, vihje: 'Ennen henkilökohtaisia veroja' },
        { avain: 'tunnit', nimi: 'Laskutettavat tunnit kuukaudessa', arvo: 60, yks: 'h', vihje: 'Vain asiakkaalta laskutettava työ, ei matkoja eikä markkinointia' },
        { avain: 'kulut', nimi: 'Kulut kuukaudessa', arvo: 250, yks: '€', step: 10, vihje: 'Välineet, auto, puhelin, vakuutukset, kirjanpito' },
        { avain: 'yel', nimi: 'YEL-maksu', arvo: 24, yks: '%', step: 0.1, vihje: 'Noin 24–26 % työtulosta. Aloittava yrittäjä saa 22 % alennuksen.' },
        { avain: 'lp', nimi: 'Laskutuspalvelun palkkio', arvo: 4, yks: '%', step: 0.5, vihje: 'Käytetään vain laskutuspalvelussa, tyypillisesti 2–5 %' },
        { avain: 'keikka', nimi: 'Esimerkkikeikan kesto', arvo: 3, yks: 'h', step: 0.5 }
      ],
      laske: function (a) {
        var lp = a.malli === 'lp' ? a.lp / 100 : 0;
        var yelPakko = a.tavoite * 12 >= YEL_RAJA;
        var yel = yelPakko ? a.tavoite * a.yel / 100 : 0;
        var tarve = (a.tavoite + yel + a.kulut) / (1 - lp);
        var h0 = a.tunnit ? tarve / a.tunnit : 0;
        var lvV = tarve * 12;
        var alv = lvV > ALV_RAJA || a.malli === 'lp';
        var hAlv = h0 * (1 + (alv ? ALV : 0));
        var keikka = hAlv * a.keikka;
        var vah = Math.min(KTV_MAX, keikka * KTV);
        var h = '<dl class="lk-luvut">' +
          rivi('Laskutettava kuukaudessa (ilman ALV:tä)', eur(tarve, 0)) +
          rivi('Tuntihinta ilman ALV:tä', eur(h0, 2)) +
          rivi('Tuntihinta asiakkaalle' + (alv ? ' (sis. ALV 25,5 %)' : ''), eur(hAlv, 2), true) +
          rivi('Esimerkkikeikka ' + e(a.keikka, 1) + ' h asiakkaalle', eur(keikka, 0)) +
          rivi('Asiakkaan kotitalousvähennys (40 %)', eur(vah, 0)) +
          rivi('Asiakkaalle jää maksettavaksi', eur(keikka - vah, 0), true) + '</dl><ul class="lk-huomiot">';
        h += yelPakko
          ? huomio('Vuoden työtulo ' + eur(a.tavoite * 12, 0) + ' ylittää YEL-rajan ' + eur(YEL_RAJA, 2) + ' (2026), joten YEL-vakuutus on pakollinen. Maksu määräytyy arvioidun työtulon mukaan.', 'info')
          : huomio('Vuoden työtulo jää alle YEL-rajan ' + eur(YEL_RAJA, 2) + ' (2026), joten YEL ei ole pakollinen.', 'ok');
        if (a.malli === 'lp') h += huomio('Laskutuspalvelu lisää laskuun ALV:n aina ja hoitaa ennakonpidätyksen. Tarkista palvelulta, saako asiakas kotitalousvähennyksen.', 'info');
        else h += lvV > ALV_RAJA
          ? huomio('Liikevaihto ' + eur(lvV, 0) + ' vuodessa ylittää ALV-rajan ' + eur(ALV_RAJA, 0) + ', joten hintaan lisätään 25,5 % ALV.', 'varoitus')
          : huomio('Liikevaihto ' + eur(lvV, 0) + ' vuodessa jää alle ALV-rajan ' + eur(ALV_RAJA, 0) + ', joten ALV:tä ei lisätä.', 'ok');
        h += huomio('Kotitalousvähennys 2026–2027: 40 % työn osuudesta, omavastuu ' + eur(KTV_OMA, 0) + ' ja enintään ' + eur(KTV_MAX, 0) + ' henkilöä kohden vuodessa. Edellyttää, että olet ennakkoperintärekisterissä ja laskussa on eritelty työn osuus. Omavastuu vähennetään kerran vuodessa kaikista töistä yhteensä, joten laskuri ei vähennä sitä yksittäisestä keikasta. Laskuri olettaa, että koko hinta on työtä.', 'info');
        if (h0 && h0 < 40) h += huomio('Alle 40 euron tuntihinta tarkoittaa yleensä, että teet töitä palkansaajaa halvemmalla. Tarkista tavoite ja tunnit.', 'varoitus');
        return h + '</ul>';
      }
    },

    affiliate: {
      otsikko: 'Affiliate-laskuri: paljonko sivustosi voisi tienata?',
      ingressi: 'Tulot syntyvät ketjusta: kävijät, klikkaukset, ostot ja provisio. Muuta lukuja ja katso, mikä vaikuttaa tuloihin eniten.',
      kentat: [
        { avain: 'kavijat', nimi: 'Kävijöitä kuukaudessa', arvo: 5000, yks: 'hlöä', step: 100 },
        { avain: 'ctr', nimi: 'Kumppanilinkkiä klikkaavia', arvo: 5, yks: '%', step: 0.5, vihje: 'Arvostelusivulla tyypillisesti 2–10 %' },
        { avain: 'konv', nimi: 'Klikkaajista ostaa', arvo: 3, yks: '%', step: 0.5, vihje: 'Tyypillisesti 1–5 %' },
        { avain: 'ostos', nimi: 'Keskiostos', arvo: 80, yks: '€' },
        { avain: 'prov', nimi: 'Provisio', arvo: 4, yks: '%', step: 0.5, vihje: 'Elektroniikka usein 1–5 %, ohjelmistot ja palvelut 20–40 %' },
        { avain: 'tavoite', nimi: 'Tavoite kuukaudessa', arvo: 500, yks: '€', step: 50 }
      ],
      laske: function (a) {
        var klik = a.kavijat * a.ctr / 100, ostot = klik * a.konv / 100;
        var kk = ostot * a.ostos * a.prov / 100;
        var rpm = a.kavijat ? kk / a.kavijat * 1000 : 0;
        var tarve = rpm ? a.tavoite / rpm * 1000 : 0;
        var h = '<dl class="lk-luvut">' +
          rivi('Klikkauksia kuukaudessa', e(klik)) +
          rivi('Ostoja kuukaudessa', e(ostot, ostot < 10 ? 1 : 0)) +
          rivi('Tulot 1 000 kävijää kohden', eur(rpm, 2)) +
          rivi('Tulot kuukaudessa', eur(kk), true) +
          rivi('Tulot vuodessa', eur(kk * 12, 0)) +
          rivi('Kävijöitä tarvitaan tavoitteeseen', tarve ? e(Math.ceil(tarve / 100) * 100) + ' / kk' : '–', true) + '</dl><ul class="lk-huomiot">';
        h += huomio('Useimmat affiliate-sivustot tienaavat vähän. Liikenne kasvaa hitaasti, ja hakutulosten tekoälyvastaukset vievät osan klikkauksista. Tee laskelma varovaisilla luvuilla.', 'varoitus');
        h += huomio('Merkitse kumppanilinkit mainonnaksi. Mainonnan tunnistettavuus perustuu kuluttajansuojalakiin ja KKV:n linjauksiin.', 'info');
        h += huomio('Provisiot ovat veronalaista tuloa. Säännöllisestä toiminnasta tulee elinkeinotoimintaa, ja ALV-raja on ' + eur(ALV_RAJA, 0) + ' vuodessa.', 'info');
        return h + '</ul>';
      }
    }
  };

  /* Miljoonaosinko: listaamattoman yhtiön osinko ja se, mitä yhtiön pitää tuottaa ennen sitä.
     Toimialaluvut: Tilastokeskus, yritysten tilinpäätöstilasto (15jt), kaikki yritykset.
     [koodi, nimi, liikevaihto €/htv 2025, liiketulos-% 2024–2025 keskiarvo, henkilöstökulut €/htv 2025, htv/yritys 2025] */
  var TOIMIALAT = [
    ['F', 'Rakentaminen', 282022, 2.4, 62327, 2.6],
    ['C', 'Teollisuus', 549991, 4.8, 69327, 10.5],
    ['K62', 'Ohjelmistot ja IT-konsultointi', 213258, 1.8, 83212, 4.2],
    ['G47', 'Vähittäiskauppa', 467714, 2.1, 50405, 4.4],
    ['H49', 'Kuljetus (maaliikenne)', 177951, 4.0, 51519, 3.3],
    ['N71', 'Insinööri- ja arkkitehtipalvelut', 176304, 4.4, 70637, 3.6],
    ['N69', 'Tilitoimistot ja lakipalvelut', 153528, 10.8, 69927, 2.4],
    ['R86', 'Terveyspalvelut', 185210, 7.4, 58718, 1.3],
    ['I56', 'Ravintolat', 139621, 1.2, 42345, 3.8],
    ['O81', 'Kiinteistönhoito ja siivous', 85067, 3.3, 41029, 3.7]
  ];
  var TUOTTO = 0.08, ALARAJA = 150000, PO_RAJA = 30000;
  var TA_OSUUS = 0.20;  // työnantajan maksut 2026: TyEL 17,10 + sairausvakuutus 1,91 + työttömyys 0,31 + tapaturma noin 0,7 %
  // työntekijän verot ja maksut bruttopalkasta 2026 ilman kirkollisveroa (Veronmaksajat, kirkollisvero vähennetty)
  var TT_TAULU = [[2480, 0.184], [3520, 0.252], [4480, 0.301], [6000, 0.353]];
  function poVero(x) { return 0.30 * Math.min(x, PO_RAJA) + 0.34 * Math.max(0, x - PO_RAJA); }
  function ttVero(kk) {
    var t = TT_TAULU; if (kk <= t[0][0]) return t[0][1];
    for (var i = 1; i < t.length; i++) if (kk <= t[i][0]) return t[i - 1][1] + (t[i][1] - t[i - 1][1]) * (kk - t[i - 1][0]) / (t[i][0] - t[i - 1][0]);
    return t[t.length - 1][1];
  }
  LASKURIT.miljoonaosinko = {
    otsikko: 'Miljoonaosinkolaskuri: mitä yrityksen pitää tehdä ennen osinkoa?',
    ingressi: 'Valitse toimiala ja osinko, jonka haluat nostaa itse. Laskuri näyttää osinkoverosi, yhtiöltä vaadittavan varallisuuden ja sen, kuinka suuri yritys toimialan keskiarvoilla tarvitaan, jotta sama osinko toistuu joka vuosi.',
    kentat: [
      { avain: 'ala', tyyppi: 'valinta', nimi: 'Toimiala', vaihtoehdot: TOIMIALAT.map(function (t) { return [t[0], t[1]]; }) },
      { avain: 'osinko', nimi: 'Osinko, jonka nostat itse vuodessa', arvo: 1000000, yks: '€', step: 10000 },
      { avain: 'osuus', nimi: 'Omistusosuutesi yhtiöstä', arvo: 100, yks: '%', step: 1, vihje: 'Osinko jaetaan kaikille omistajille omistusten suhteessa' },
      { avain: 'yht', tyyppi: 'valinta', nimi: 'Yhteisövero', vaihtoehdot: [['20', '20 % (2026)'], ['18', '18 % (2027 alkaen)']] }
    ],
    laske: function (a) {
      var t = TOIMIALAT.filter(function (x) { return x[0] === a.ala; })[0] || TOIMIALAT[0];
      var d = a.osinko, osuus = Math.min(100, Math.max(0.01, a.osuus)) / 100, yht = +a.yht / 100;
      var ala = Math.min(d, ALARAJA), yli = Math.max(0, d - ALARAJA);
      var vero = poVero(0.25 * ala + 0.85 * yli), kateen = d - vero;
      var arvo = d / TUOTTO, varat = arvo / osuus, jako = d / osuus, ennen = jako / (1 - yht), yvero = ennen - jako;
      var tulosHtv = t[2] * t[3] / 100, htv = ennen / tulosHtv, lv = htv * t[2], henk = htv * t[4];
      var palkat = henk / (1 + TA_OSUUS), tam = henk - palkat, ttv = palkat * ttVero(palkat / htv / 12);
      var tyypVoitto = t[5] * tulosHtv * (1 - yht);
      var v150 = tyypVoitto > 0 ? ALARAJA / TUOTTO / tyypVoitto : Infinity;
      var h = '<dl class="lk-luvut">' +
        rivi('Osinkoveroa sinulle', eur(vero, 0) + ' (' + e(d ? vero / d * 100 : 0, 1) + ' %)') +
        rivi('Käteen jää', eur(kateen, 0), true) +
        rivi('Osakkeidesi matemaattisen arvon oltava vähintään', eur(arvo, 0)) +
        rivi('Yhtiön nettovarallisuus vähintään', eur(varat, 0), true) +
        rivi('Yhtiö jakaa osinkoa kaikille omistajille', eur(jako, 0)) +
        rivi('Voittoa ennen veroja joka vuosi', eur(ennen, 0)) +
        rivi('Yhteisövero joka vuosi', eur(yvero, 0)) +
        rivi('Henkilöstöä toimialan keskiarvoilla', e(Math.ceil(htv)) + ' htv', true) +
        rivi('Liikevaihto ilman ALV:tä', eur(lv, 0)) +
        rivi('Palkat', eur(palkat, 0)) +
        rivi('Työnantajan lakisääteiset maksut (arvio)', eur(tam, 0)) +
        rivi('Työntekijöiden verot ja maksut palkoista (arvio)', eur(ttv, 0)) +
        rivi('Veroja ja maksuja yhteensä vuodessa ennen osinkoasi', eur(yvero + tam + ttv, 0), true) + '</dl><ul class="lk-huomiot">';
      h += huomio('Matala osinkovero koskee vain ' + eur(ALARAJA, 0) + ':a vuodessa henkeä kohden: siitä 25 % on veronalaista pääomatuloa. Ylimenevästä osasta veronalaista on 85 %. Kun veronalaisia pääomatuloja on yli ' + eur(PO_RAJA, 0) + ', vero on 34 %.', 'info');
      h += huomio(t[1] + ': keskimääräisessä yrityksessä on ' + e(t[5], 1) + ' henkilötyövuotta, ja sen voitto verojen jälkeen on noin ' + eur(tyypVoitto, 0) + ' vuodessa. Jos se jättäisi koko voiton yhtiöön, 150 000 euron matalan veron osingon vaatimaan ' + eur(ALARAJA / TUOTTO, 0) + ':n varallisuuteen menisi noin ' + e(Math.round(v150)) + ' vuotta.', 'varoitus');
      if (osuus < 1) h += huomio('Omistat ' + pros(osuus) + ', joten yhtiön pitää jakaa ' + eur(jako, 0) + ', jotta sinulle tulee ' + eur(d, 0) + '. Loput menevät muille omistajille, jotka maksavat niistä omat veronsa.', 'info');
      h += huomio('Toimialan luvut ovat kaikkien yritysten keskiarvoja (Tilastokeskus, 2024–2025). Suuret yritykset nostavat keskiarvoja, joten tyypillinen pieni yritys on vielä pienempi. Liiketulosta käytetään verotettavan tuloksen arviona.', 'info');
      return h + '</ul>';
    }
  };

  function kaynnista() {
    document.querySelectorAll('[data-laskuri]:not(.lk-valmis)').forEach(function (el) {
      var m = LASKURIT[el.getAttribute('data-laskuri')];
      if (m) rakenna(el, m);
    });
  }
  if (document.readyState !== 'loading') kaynnista(); else document.addEventListener('DOMContentLoaded', kaynnista);
})();
