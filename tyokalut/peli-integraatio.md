# Pelillistäminen – mitä rakennusskriptin (rakenna.mjs) pitää lisätä

Uudet tiedostot:

- `js/peli.js` – ladataan jokaiselle sivulle (defer). Päättelee sivuston juuren omasta `src`-osoitteestaan.
- `css/peli.css` – ladataan jokaiselle sivulle.
- `tyokalut/sivut/avainkortti.html` – sisältöfragmentti → `avainkortti.html` (juuri).
- `tyokalut/sivut/30-paivan-haaste.html` – sisältöfragmentti → `30-paivan-haaste.html` (juuri).

Tieto tallentuu vain selaimen localStorageen (`sp_peli_v1`). Mitään ei lähetetä minnekään. peli.js hakee vain saman sivuston `search.json`-tiedoston.

## 1. Tyyli ja skripti jokaiselle sivulle

Kaikkiin sivuihin, jotka build kirjoittaa (artikkelit, kategoriat, etusivu, pageShell-sivut ja `patchLegacyPages`-sivut kuten haaste.html, haku.html, 404.html):

```html
<link rel="stylesheet" href="{P}css/peli.css?v=1">        <!-- head: style.css:n JÄLKEEN -->
<script src="{P}js/peli.js?v=1" defer></script>           <!-- readpath.js:n JÄLKEEN -->
```

`{P}` = suhteellinen etuliite juureen (`''` tai `'../'`). Käytännössä:

- `head()`: lisää `<link rel="stylesheet" href="${prefix}css/peli.css?v=${PELIV}">` style.css-rivin perään.
- `scripts()`: lisää `<script src="${prefix}js/peli.js?v=${PELIV}" defer></script>` readpath.js-rivin perään.
- `patchLegacyPages()`: lisää samat rivit, jos niitä ei vielä ole, ja päivitä versio samalla regexillä kuin muut (`/js\/peli\.js\?v=\d+/`, `/css\/peli\.css\?v=\d+/`).
- 404.html: siellä polut muutetaan absoluuttisiksi (A.BASE) – toimii, koska peli.js päättelee juuren script-osoitteesta.

Järjestyksellä ei ole kriittistä merkitystä, mutta readpath.js ennen peli.js:ää pitää korttien ✓ Luettu -merkinnät yhtenä elementtinä.

## 2. Kaksi uutta sivua (pageShell)

Fragmentti sisältää oman `<div class="container pl-sivu">`-kääreen ja h1:n, joten sitä EI kääritä `container kapea` -diviin (kapea = 820 px estäisi skaalautumisen isoilla näytöillä). `content: fragment('avainkortti.html')` sellaisenaan.

| Tiedosto | title | desc | crumb | bodyClass | image |
|---|---|---|---|---|---|
| `avainkortti.html` | `Avainkortti – oma edistymisesi, taso ja merkit \| Suorapuhe` | `Taso, kokemuspisteet, putki ja merkit. Kaikki tallentuu vain selaimeesi – ei kirjautumista, ei seurantaa. Siirrä edistymisesi avainkortilla.` | `Avainkortti` | `sivu-avainkortti` | oletus-og |
| `30-paivan-haaste.html` | `30 päivän haaste: kuri, keho ja mieli kuntoon \| Suorapuhe` | `30 päivää ilman sokeria, somea ja uutisia – joka päivä kävely, lihaskunto ja vesi. Valitse säännöt, kuittaa päivät rehellisesti ja kasvata putkea. Ilmainen.` | `30 päivän haaste` | `sivu-h30` | oletus-og |

Ehdotus schema-graafiksi:

- avainkortti: `{ '@type': 'WebPage', '@id': url, name: 'Avainkortti', url, inLanguage: 'fi', isPartOf: { '@id': A.BASE + '#sivusto' } }` + `crumbs`, ORG, WEBSITE. Sivulle `<meta name="robots" content="noindex,follow">` on suositeltava (henkilökohtainen näkymä, ei hakusisältöä) – päätä itse.
- 30-paivan-haaste: `{ '@type': 'HowTo', '@id': url + '#haaste', name: '30 päivän haaste: kuri, keho ja mieli kuntoon', url, inLanguage: 'fi', totalTime: 'P30D', isAccessibleForFree: true, step: [...] }` – askeleet voi poimia fragmentin `<ol>`-listasta (Valitse säännöt / Elä päivä / Kuittaa päivä illalla / Unohditko?). Lisäksi `crumbs`, PERSON, ORG, WEBSITE.

Molemmat sitemap.xml:ään (`add(...)` hoitaa) ja haluttaessa navigaatioon/footeriin. 30-paivan-haaste kannattaa lisätä myös `writeSearch`-funktion `tools`-listaan:

```js
{ title: '30 päivän haaste: kuri, keho ja mieli kuntoon', slug: '30-paivan-haaste', cat: 'mielenterveys', cat_name: 'Työkalu', desc: '30 päivää ilman sokeria, somea ja uutisia – joka päivä liikettä ja vettä. Kuittaa päivät ja kasvata putkea.', url: '30-paivan-haaste.html', preview: 'haaste 30 päivää putki kuri keho some sokeri' },
```

(peli.js ohittaa Työkalu-rivit artikkelilaskennassa, koska niiden url ei ole muotoa `kategoria/slug`.)

Fragmenttien linkit ovat suhteellisia juuresta (`aloita.html`, `haaste.html`, `ruutuaika.html`, `avainkortti.html`, `30-paivan-haaste.html`, artikkelipolut) – sivut ovat juuressa, joten etuliitettä ei tarvita. Huom: fragmentit linkittävät toisiinsa, joten molemmat sivut pitää julkaista yhtä aikaa.

## 3. search.json: lisää päivämäärä (tarvitaan "Uutta sinulle" -merkintään)

`writeSearch`-funktiossa artikkeliriveihin kenttä `date` (päivitys- tai julkaisupäivä, `YYYY-MM-DD`):

```js
const items = articles.map((a) => ({ title: a.h1, slug: a.slug, cat: a.cat, cat_name: catOf(a.cat).name, desc: a.desc, url: a.rel, date: a.modified || a.date, preview: a.text.slice(0, 220) }));
```

Ilman tätä kenttää "Uutta sinulle" ei näy (muu toimii). peli.js lukee kentät `title`, `url`, `cat` ja `modified`/`date`.

## 4. Oppimispolut pysyvät synkronissa (valinnainen mutta suositeltava)

peli.js sisältää kopion `POLUT`-taulukosta merkkien `/*POLUT-ALKU*/` ja `/*POLUT-LOPPU*/` välissä. Jos muutat polkuja asetukset.mjs:ssä, build voi kirjoittaa ne uudelleen:

```js
const polut = A.POLUT.map((p) => ({ id: p.id, name: p.name, emoji: p.emoji, items: p.items }));
let pj = rd('js/peli.js');
pj = pj.replace(/\/\*POLUT-ALKU\*\/[\s\S]*?\/\*POLUT-LOPPU\*\//, `/*POLUT-ALKU*/\n  var POLUT = ${JSON.stringify(polut)};\n  /*POLUT-LOPPU*/`);
wr('js/peli.js', pj);
```

(Muuta silloin myös `?v=`-versiota.) Nykyinen kopio vastaa asetukset.mjs:n POLUT-taulukkoa 3.12.2026.

## 5. Mitä peli.js tekee itse (ei build-muutoksia)

- Lisää navigaatioon (`.site-nav-inner`, varalla `.site-nav .nav-links`) ennen `#menu-toggle`-painiketta pelaajasirun: taso, XP-palkki, putki 🔥 ja haasteen päivä ("Päivä 12/30"). Linkki `avainkortti.html`. Alle 480 px leveällä artikkelisivulla siru väistää lukuaikamerkkiä (`.sp-remaining`); avainkorttilinkki on silloin lukemisen tila -laatikossa.
- Artikkelisivulla (`body.sivu-artikkeli` + `.article-body`) lisää ennen `.lue-seuraavaksi`-osiota (tai article-bodyn perään) lukemisen tila -laatikon ja oppimispolun tilan.
- Etusivulla (`.etu-hero`) lisää heron alle "Seuraava tehtäväsi" -kortin.
- Artikkelikortteihin (`.card a[href]`) "Uutta sinulle" ja ✓ Luettu (jos avainkortin mukaan luettu).
- Lukee readpath.js:n evästeen `sp_read` kerran (aiemmin luetut, +10 XP/kpl) ja haaste.js:n `sp_haaste_v1`:n viikkokatsaukset. Ei kirjoita kumpaankaan – paitsi kun käyttäjä painaa avainkorttisivulla "Poista kaikki tietoni", jolloin myös ne poistetaan.

## 6. Huomio olemassa olevasta navigaatiosta

Testissä 375 px leveällä artikkelisivulla `.site-nav-inner` on jo ilman pelaajasirua noin 420 px leveä: `.sp-remaining` (opacity 0, mutta vie tilaa) + `.sp-nav-haaste-mini` + valikkopainike työntävät hampurilaisvalikon osittain ruudun ulkopuolelle. Tämä ei johdu peli.js:stä. Korjausehdotus style.css:ään: `@media(max-width:480px){.sp-remaining:not(.is-on){display:none}}` tai lukuaikamerkin piilotus kapealla näytöllä.
