// Suorapuhe – sivuston asetukset. Rakennusskripti (rakenna.mjs) lukee nämä.
// Muokkaa tätä tiedostoa, kun lisäät kategorian, oppimispolun tai kumppanilinkin.

export const BASE = 'https://suorapuhe.fi/';
export const SITE = 'Suorapuhe';
export const AUTHOR = 'Massikeimo';
export const BOOK_URL = 'https://kirjakauppa.bod.fi/vaurastumisen-harha-massikeimo-9789528903147';
export const BOOK_ISBN = '9789528903147';
export const RUOKAVALIO_URL = 'https://vitruvius.fi/';

// Kategoriat navigaation järjestyksessä. nav = lyhyt nimi valikossa.
// Uudelle kategorialle anna title, desc ja intro. Vanhoilla ne luetaan olemassa olevasta index.html:stä.
export const CATS = [
  { key: 'yhteiskunta', name: 'Yhteiskunta', nav: 'Yhteiskunta', color: '#1565c0',
    title: 'Yhteiskunta: näin järjestelmä oikeasti toimii | Suorapuhe',
    desc: 'Miksi palkkatyö, eläke ja pankki eivät tee sinusta vapaata? Kaunistelematon katsaus rahaan, valtaan ja koulutukseen – ja siihen, mitä teet itse.' },
  { key: 'terveys-ja-liikunta', name: 'Terveys ja liikunta', nav: 'Terveys', color: '#2e7d32',
    title: 'Terveys ja liikunta: uni, ruoka ja treeni | Suorapuhe',
    desc: 'Unohda terveysmyytit. Suoraa puhetta unesta, ruoasta, lisäravinteista, treenistä ja palautumisesta – ja siitä, mikä oikeasti pitää kehon kunnossa.' },
  { key: 'mielenterveys', name: 'Mielenterveys', nav: 'Mieli', color: '#6a1b9a',
    title: 'Mielenterveys: ota aivosi ja aikasi takaisin | Suorapuhe',
    desc: 'Murra uhrimentaliteetti ja lopeta itsesi sabotointi. Suoraa puhetta ahdistuksesta, dopamiinipaastosta, jumista ja asenteesta, joka kantaa.' },
  { key: 'mediakritiikki', name: 'Mediakritiikki', nav: 'Media', color: '#b71c1c',
    title: 'Mediakritiikki: näe otsikoiden taakse | Suorapuhe',
    desc: 'Älä usko kaikkea, mitä luet. Näin uutiset ja some ohjaavat tunteitasi – ja näin luet otsikoita kriittisesti ja menet itse lähteille.' },
  { key: 'perhe', name: 'Perhe', nav: 'Perhe', color: '#00838f',
    title: 'Perhe: ruutuaika, raha ja yhteinen aika | Suorapuhe',
    desc: 'Lapsesi eivät muista, mitä somessa tapahtui. Perheen digisäännöt, lasten rahakasvatus, yhteinen aika ja edullinen ruoka – ilman syyllistämistä.',
    intro: 'Some, brändit ja politiikka eivät muista sinua. Lapsesi muistavat. Tämä osio käsittelee sitä, mikä oikeasti ratkaisee: yhteistä aikaa, perheen digisääntöjä, lasten rahakasvatusta ja ruokaa, joka pitää koko perheen terveenä, ilman että budjetti hajoaa. Tavoite on kasvattaa lapsista tuottajia, ei kuluttajia.' },
  { key: 'lisatulot', name: 'Lisätulot', nav: 'Lisätulot', color: '#e65100',
    title: 'Lisätulot: ensimmäiset omat eurot tyhjästä | Suorapuhe',
    desc: 'Kuluttaja maksaa, tuottaja tienaa. Opi tienaamaan flippaamalla, hustlaamalla ja affiliate-markkinoinnilla – ja muuttamaan sivutulo yritykseksi.',
    // Osion lukujärjestys kirjan logiikalla: ensin ajattelutapa, sitten ensimmäiset eurot, yritys ja lopuksi raha töihin.
    // Artikkeli, jota ei ole tässä, näytetään lopussa kohdassa "Muut".
    osiot: [
      { title: 'Ensin ajattelutapa', intro: 'Ennen ensimmäistäkään euroa: miksi pelkkä säästäminen ei vaurasta, miksi aikasi on pääomaa ja miksi asenne ratkaisee enemmän kuin markkina tai taloustilanne.',
        items: ['lisatulot/miksi-saastaminen-on-haitallista.html', 'lisatulot/ala-tuhlaa-elamaasi-aika-on-paaomaa.html',
          'lisatulot/pessimistit-haviavat-tekijat-voittavat-aina-lopulta.html', 'lisatulot/sinulla-ei-tarvitse-olla-kaikki-selvitettyna-heti.html',
          'lisatulot/miten-lopettaa-yliajattelu-toimi-ala-mieti.html', 'lisatulot/vapautuneet-tunnit-nain-siirrat-someajan-omaan-tekemiseen.html', 'lisatulot/muuta-silmasi-jokainen-ostos-on-maksettu-markkinoinnin-oppitunti.html'] },
      { title: 'Ensimmäiset omat eurot', intro: 'Flippaa, hustlaa ja hanki ensimmäinen asiakas. Opettele myymään ja hinnoittelemaan, ennen kuin rakennat mitään isompaa.',
        items: ['lisatulot/mista-rahaa-nopeasti.html', 'lisatulot/mita-on-flippaaminen-ja-miten-aloitat-tanaan-ilman-rahaa.html',
          'lisatulot/hustlaus-suomessa-miten-muutat-naapuriavun-kassavirraksi-ja-keikkailun-yritykseksi.html',
          'lisatulot/valitse-yksi-tie-flippaus-hustlaus-affiliate-vai-oma-ammattitaito.html', 'lisatulot/miten-myydaan-opas-joka-toimii-heti.html',
          'lisatulot/ensimmainen-asiakas-miten-hankit-sen-flippaukseen-hustlaukseen-tai-palveluusi-ilman-verkostoa.html',
          'lisatulot/miten-hinnoitella-palvelusi-oikein-ala-alenna.html', 'lisatulot/sopimus-asiakkaan-kanssa-nain-valtat-sudenkuopat.html',
      'lisatulot/ensimmaisesta-eurosta-viikkorytmiin.html',
          'lisatulot/hoida-yritysten-some-ja-myynti-nain-rakennat-kuukausitulon.html',
          'lisatulot/haluatko-oppia-editoimaan-videoita-kuten-ammattilainen.html'] },
      { title: 'Yritys ja digitaalinen omaisuus', intro: 'Kun ensimmäiset eurot tulevat, tee sivutulosta yritys ja rakenna omaisuutta, joka tienaa myös silloin, kun et ole töissä.',
        items: ['lisatulot/nain-perustat-taydellisen-yrityksen-tyhjasta.html',
          'lisatulot/affiliate-markkinointi-suomessa-miten-rakennat-sivuston-joka-tienaa-nukkuessasi.html',
          'lisatulot/hakukoneoptimointi-ymyl-eeat-ja-kaikki-mita-tarvitset-suoraan-googlelta.html',
          'lisatulot/henkilobrandi-miten-se-rakennetaan-miksi-suomalaiset-eivat-usko-siihen-ja-miten-se-muutetaan-rahaksi.html',
          'lisatulot/poistu-somesta-kuluttajana-palaa-tuottajana.html',
      'lisatulot/ala-luovuta-liian-aikaisin-tulos-syntyy-toistoista.html',
      'lisatulot/mita-on-digitaalinen-omaisuus-ja-miten-rakennat-sellaisen.html'] },
      { title: 'Raha töihin', intro: 'Kun rahaa alkaa jäädä: ensin puskuri, sitten sijoittaminen. Lopuksi ohje siihen, mitä teet, jos käteen tulee kerralla iso summa.',
        items: ['lisatulot/hatarahasto-miksi-et-laita-kaikkea-rahaa-osakkeisiin-ja-mita-puskurirahasto-oikeasti-tarkoittaa.html',
          'lisatulot/sijoittaminen-aloittelijalle-mista-aloittaa-mihin-sijoittaa-ja-mita-virheita-valttaa.html',
          'lisatulot/52-osinkoaristokraattia-salkku-joka-maksaa-joka-viikko.html',
          'lisatulot/mita-teet-suurella-rahasummalla-ala-tee-tata-virhetta.html'] },
    ] },
  { key: 'sijoittaminen', name: 'Sijoittaminen', nav: 'Sijoittaminen', color: '#0b6e4f',
    title: 'Sijoittaminen ja osakkeet: opas alusta asti | Suorapuhe',
    desc: 'Säästötilillä raha sulaa. Opi osakesäästötili, USA-osakkeet, verotus, kaaviot ja SEC-raportit – ja miten vältät penniosakkeiden ansat.',
    intro: 'Säästötilillä raha sulaa. Sijoittaessa se voi kasvaa – jos tiedät, mitä teet. Tämä osio opettaa järjestyksessä: ensin perusta ja verotus, sitten miten luet yhtiön lukuja ja kaavioita, miten etsit aliarvostettuja osakkeita ja miten tunnistat penniosakkeiden ansat ennen kuin ne syövät rahasi. Ei vinkkejä, ei signaaleja, ei tuottolupauksia – vain taidot, joilla teet omat päätöksesi.',
    // Sijoittamisen etusivulle nostetaan myös muiden kansioiden artikkeleita ja kryptoartikkelit.
    extra: ['lisatulot/hatarahasto-miksi-et-laita-kaikkea-rahaa-osakkeisiin-ja-mita-puskurirahasto-oikeasti-tarkoittaa.html',
      'lisatulot/sijoittaminen-aloittelijalle-mista-aloittaa-mihin-sijoittaa-ja-mita-virheita-valttaa.html',
      'lisatulot/52-osinkoaristokraattia-salkku-joka-maksaa-joka-viikko.html'] },
  { key: 'kryptovaluutta', name: 'Kryptovaluutta', nav: 'Krypto', color: '#8d5b00',
    title: 'Kryptovaluutat: lompakko, pörssit ja huijaukset | Suorapuhe',
    desc: 'Kryptot turvallisesti alusta asti: oma lompakko ja avainten säilytys, pörssit, DeFi ja verotus – ja miten tunnistat huijauksen ennen kuin maksat.', hideInNav: true },
];

// Kategoriasivujen lukujärjestys kirjan logiikalla (Harha → Keho → Mieli → Ympäristö → Raha → Toiminta).
// Lyhyt nimi = saman kategorian artikkeli, "kansio/nimi" = toisen kategorian artikkeli.
function osiot(cat, lista) {
  const c = CATS.find((x) => x.key === cat);
  c.osiot = lista.map(([title, intro, items]) => ({ title, intro, items: items.map((s) => (s.includes('/') ? s : cat + '/' + s) + '.html') }));
  const vieraat = c.osiot.flatMap((o) => o.items).filter((r) => !r.startsWith(cat + '/'));
  if (vieraat.length) c.extra = [...new Set([...(c.extra || []), ...vieraat])];
}
osiot('yhteiskunta', [
  ['Herää: järjestelmä, joka pitää sinut paikallaan', 'Ensin näet, miten järjestelmä toimii: mihin aikasi menee, mitä koulu jätti opettamatta ja miksi kukaan ei tule pelastamaan sinua.',
    ['miten-maailma-pyorii-ymparillasi-heraa-vihdoin', 'miksi-koulujarjestelma-ei-opeta-sinulle-tarkeimpia-asioita', 'kukaan-ei-tule-koputtamaan-oveesi-digitaalinen-dopamiiniansa-ja-passiivisuuden-neurobiologia',
      'mikaan-ei-muutu-jos-mikaan-ei-muutu', 'suomalainen-hiljaisuus-ja-talous']],
  ['Vahvista itsesi', 'Kumpi kehä pyörittää elämääsi, millaisen kuvan rakennat itsestäsi ja miksi sinut halutaan lokeroida.',
    ['luuserin-keha-ja-menestyjan-keha-kumpi-pyorittaa-sinun-elamaasi', 'omakuva-ja-itsetunto-rakenna-se-tietoisesti', 'miksi-sinut-halutaan-lokeroida',
      'miksi-ystavapiirisi-pitaa-sinut-koyhana-ja-jumissa', 'nain-tuhoat-lapsesi-aivot-tietamattasi']],
  ['Vaurastumisen harha: palkka, pankki ja eläke', 'Miksi palkkatyö, säästötili ja eläke eivät tee sinusta vapaata – ja miten velka pitää oravanpyörän käynnissä.',
    ['miksi-9-17-tyo-ei-tee-sinusta-varakasta-ja-mita-tehda', 'elakejarjestelma-suomessa-miksi-se-ei-pelasta-sinua-ja-mita-sen-sijaan-pitaa-tehda',
      'pankkien-suuri-kusetus-miksi-saastotilisi-syo-rahasi', 'velkavankeudessa-asuntolaina-kulutusluotot-ja-oravanpyora', 'kateinen-katoaa-digitaalinen-euro-ja-valvonta']],
  ['Karsi arjen turhat menot', 'Vakuutukset, asuminen ja operaattorit: kuukausikulut, joista useimmat maksavat liikaa.',
    ['vakuutukset-mita-oikeasti-tarvitset', 'asunto-ostaa-vai-vuokrata-matematiikka-ratkaisee-ei-tunne', 'miten-operaattorit-huijaavat-sinua']],
  ['Ajattele itse', 'Kuka rahoitti tutkimuksen, kuka kirjoittaa netissä ja mitä ruoassasi oikeasti on.',
    ['kuka-rahoitti-taman-tutkimuksen-ja-miksi-se-on-ainoa-kysymys-joka-todella-ratkaisee', 'puolet-internetista-on-botteja-kuka-niita-kayttaa-mihin-ja-miksi-sinun-pitaisi-valittaa',
      'bovaer-lista-nama-suomalaiset-tuottajat-eivat-kayta-bovaeria-ja-mita-3-nop-oikeasti-tekee']],
]);
osiot('terveys-ja-liikunta', [
  ['Uni ja aamu', 'Kaikki alkaa unesta. Kun nukut ja aloitat päivän oikein, jaksat rakentaa kaiken muun.',
    ['taydellinen-uni', 'aamurituaali-joka-toimii-rakenna-paiva-ennen-kuin-maailma-hairitsee', 'kortisoli-miten-stressihormonisi-sabotoi-taloutesi-paatoksesi-ja-kykysi-rakentaa-parempaa-elamaa']],
  ['Polttoaine: ruoka, vesi ja mineraalit', 'Mitä syöt ja juot, mitä jätät pois ja mitä suomalainen tarvitsee lisäksi.',
    ['mika-on-terveellinen-ruokavalio', 'ultraprosessoitu-ruoka-hiljainen-tappaja-kaupan-hyllylla', 'proteiini-miksi-liian-vahainen-saanti-sabotoi-kehosi-lihaksesi-ja-suorituskykysi-ilman-etta-huomaat-sita',
      'nesteytyksella-terava-mieli', 'magnesium-ja-palautuminen-miksi-puutteesta-karsii-niin-moni', 'd-vitamiini-suomalaiselle-miksi-lahes-jokainen-tarvitsee-lisaa-ja-mita-tapahtuu-kun-ei-saa',
      'omega-3-mista-on-oikeasti-nayttoa-ja-kenelle-se-sopii', 'kasvioljyt-huijaus-vai-terveytta', 'gluteeni-kenelle-haittaa-ja-kenelle-turha-pelko', 'paasto-vai-vahemman-syominen-kumpi-laihduttaa', 'sokeririippuvuus-miten-sokeri-tuhoaa-terveytesi-hitaasti-ja-mita-sille-pitaa-tehda',
      'krooninen-tulehdus-kytee-hiljaa-miten-tunnistat-sen-ja-mita-elamantapamuutoksia-se-vaatii', 'sitruunahappo-e330']],
  ['Liike', 'Miksi liike muuttaa mielen ja kehon, ja treeniohjelmat kotiin ja salille.',
    ['miten-liikunta-vaikuttaa-sinuun', 'kehopainoharjoittelu-treeniohjelma-tuloksia-ilman-kuntosalia', 'painoharjoittelu-treeniohjelma-rakenna-tuloksia-fiksusti',
      'venyttelyohje-palautuminen-kayntiin-ja-paikat-auki', 'kylmaaltistus-ja-avantouinti-mita-tiede-sanoo', 'sauna-ja-terveys-mita-tutkimukset-oikeasti-sanovat']],
  ['Myrkyt pois', 'Alkoholi, tupakka, aurinko ja kemikaalit: mitä vältät ja miltä suojaudut.',
    ['miten-alkoholi-vaikuttaa-sinuun-ja-miksi-valttaa-sita', 'mediakritiikki/miten-lopettaa-tupakointi-tehokkaasti', 'aurinkorasva-vai-ruokavalio-kumpi-suojaa-ihosyovalta', 'miksi-pukeutua-orgaanisiin-vaatteisiin']],
]);
osiot('mielenterveys', [
  ['Ajatusmallit, jotka pitävät sinut paikallaan', 'Uhrimentaliteetti, itsensä sabotointi, murehtiminen ja epäonnistumisen pelko. Tunnista ne ensin, niin voit katkaista ne.',
    ['uhrimentaliteetti-suurin-este-menestyksesi-tiella', 'mitka-ajatusmallit-ovat-haitallasia', 'miten-lopettaa-itsensa-sabotoiminen-tunnista-kierre-ennen-kuin-se-tunnistaa-sinut',
      'huoli-on-turhaa-tiede-todistaa-sen', 'murehtija-vai-kulkija-kumpi-voittaa', 'kukaan-ei-ajattele-sinua-niin-paljon-kuin-luulet', 'taydellisyyden-tavoittelu-on-pahin-esteesi', 'epaonnistuminen-on-edellytys-ja-jos-pelkaat-sita-olet-jo-havinnyt-ennen-kuin-aloitat']],
  ['Ota aivosi takaisin', 'Some, dopamiini ja vertailu syövät keskittymisesi. Näin otat sen takaisin.',
    ['aivosi-ovat-tulessa-nain-someriippuvuus-lihottaa-lompakkosi', 'dopamiinipaasto-miten-otat-aivosi-takaisin-haltuun', 'miksi-et-pysty-keskittymaan', 'vertailun-ansa-miksi-toisten-menestys-lamaannuttaa-sinua',
      'poista-negatiivisuus-elamastasi']],
  ['Rakenna uusi minä', 'Kun vanha elämä ei enää sovi sinulle: alter ego, irti menneisyydestä ja toiminta ennen kuin olet valmis.',
    ['elama-on-videopeli-kehita-omaa-hahmoasi', 'alter-ego-metodi-taydellinen-opas-siihen-miten-luot-itsestasi-paremman-version', 'menneisyys-ei-maarita-tulevaisuuttasi-konkreettiset-askeleet-irtautumiseen',
      'et-enaa-samastu-kaikkiin-ja-se-on-hyva-merkki', 'jumin-murtaminen-toimi-ennen-kuin-olet-valmis']],
  ['Kun on raskasta', 'Ahdistus, masennus ja yksinäisyys. Jos olo on vaikea, hae apua: et ole yksin.',
    ['miten-parantaa-ahdistus-ja-masennus', 'yksinaisyys-nykymaailmassa-miten-rakennat-oikeat-yhteydet']],
]);
osiot('mediakritiikki', [
  ['Näe otsikoiden taakse', 'Miten uutiset ohjaavat tunteitasi ja miksi politiikka vie energiasi.',
    ['klikkiotsikot-nain-uutiset-tienaavat-pelollasi', 'miksi-saalahetyksen-kartat-ovat-muuttuneet-vaarallisen-nakoisiksi', 'miksi-polttoaineen-hinta-ei-laske-raakaoljyn-hinnan-mukana', 'miljonaarivero-mita-miljoonan-euron-osinko-oikeasti-vaatii', 'bitcoinin-romahdus-jatkuu-vai-jatkuuko',
      'politiikka-asia-johon-et-voi-vaikuttaa-lopeta-turha-taistelu']],
  ['Älä osta, mitä sinulle myydään', 'Vaurastumisen myytit, brändit ja tupakka: tuotteet ja uskomukset, joista joku muu hyötyy.',
    ['nain-suomalaiset-luulevat-vaurastuvan-ja-miksi-he-ovat-vaarassa', 'kapselivaatekaappi-ja-zuckerberg-tyyli-ilman-brandilogoja', 'miten-lopettaa-tupakointi-tehokkaasti']],
  ['Valvonta ja yksityisyys', 'Mitä sinusta kerätään verkossa ja miten suojaat itsesi.',
    ['eu-seuraa-mita-teet-verkossa-digitaalinen-id-dac7-ja-somepostausten-hinta-britanniassa', 'anonyymi-linux-taydellinen-opas-yksityisyyteen-ja-anonymiteettiin-verkossa']],
  ['Tekoäly, osaaminen ja valta', 'Tekoäly voi kasvattaa tuottavuutta ja avata uusia mahdollisuuksia. Mutta kuka omistaa teknologian, mitä tapahtuu ihmisen omalle osaamiselle ja kenelle tekoälyn tuottama vauraus lopulta kertyy?',
    ['ai-uhka-vai-mahdollisuus-tekoaly-osaaminen-ja-varallisuuden-keskittyminen']],
]);

// Artikkelit, joissa näytetään "Ei sijoitusneuvontaa" -huomautus (kategorioiden sijoittaminen ja kryptovaluutta lisäksi).
export const INVEST_EXTRA = [
  'lisatulot/hatarahasto-miksi-et-laita-kaikkea-rahaa-osakkeisiin-ja-mita-puskurirahasto-oikeasti-tarkoittaa.html',
  'lisatulot/sijoittaminen-aloittelijalle-mista-aloittaa-mihin-sijoittaa-ja-mita-virheita-valttaa.html',
  'lisatulot/52-osinkoaristokraattia-salkku-joka-maksaa-joka-viikko.html',
  'mediakritiikki/bitcoinin-romahdus-jatkuu-vai-jatkuuko.html',
  'mediakritiikki/nain-suomalaiset-luulevat-vaurastuvan-ja-miksi-he-ovat-vaarassa.html',
];

// Kumppanilinkkien tunnisteet. Näitä vastaavat linkit saavat rel="sponsored" ja artikkeliin tulee mainosmerkintä.
export const AFFILIATE_PATTERNS = [
  'med.etoro.com/B22136', 'aff_id=118048', 'shop.ledger.com/?r=', 'affil.trezor.io', 'crypto.com/app/',
  'kucoin.com/r/', 'koinly.io/?via=', 'divly.com/?ref=', 'simpleswap.io/?ref=', 'debridge.com/r/',
  'gmgn.ai/r/', 'letsenhance.io?via=', 'letsenhance.io/?via=', 'reellu.com/massikeimo', 'vues.app/r/', 'viralify.gg?ref=',
];

// Vanhat osoitteet, jotka ohjataan uuteen paikkaan (tiedosto korvataan ohjaussivulla).
export const REDIRECTS = {
  'haaste/index.html': 'haaste.html',
  '30-paivan-haaste.html': 'haaste.html',
  'kryptovaluutta/miten-tokenin-hinta-liikkuu-vaikka-kukaan-ei-treidaa-sita-xsol-ja-solana-esimerkkina.html': 'kryptovaluutta/',
  'mielenterveys/miksi-murehtiminen-on-ajan-tuhlausta-lopeta-nyt.html': 'mielenterveys/huoli-on-turhaa-tiede-todistaa-sen.html',
};

// Kuusi askelta kuluttajasta tuottajaksi. Ydinpolku (ydin: true) on askeleen lukujärjestys, muut ovat syventäviä polkuja.
// Artikkeli näyttää "Askel n/6 · osa n/N" ja edellinen/seuraava-napit. Artikkeli saa olla vain yhdessä ydinpolussa.
export const POLUT = [
  { id: 'heraa', vaihe: 'Herää', ydin: true, name: 'Herää', emoji: '',
    desc: 'Näe, miten some, mainokset ja omat tekosyyt pitävät sinut kuluttajana. Askeleen lopussa tiedät, kuka huomiollasi tienaa.',
    items: [
      'yhteiskunta/miten-maailma-pyorii-ymparillasi-heraa-vihdoin.html',
      'mediakritiikki/klikkiotsikot-nain-uutiset-tienaavat-pelollasi.html',
      'mielenterveys/aivosi-ovat-tulessa-nain-someriippuvuus-lihottaa-lompakkosi.html',
      'yhteiskunta/luuserin-keha-ja-menestyjan-keha-kumpi-pyorittaa-sinun-elamaasi.html',
      'mielenterveys/uhrimentaliteetti-suurin-este-menestyksesi-tiella.html',
      'mielenterveys/dopamiinipaasto-miten-otat-aivosi-takaisin-haltuun.html',
      'yhteiskunta/mikaan-ei-muutu-jos-mikaan-ei-muutu.html',
      'mielenterveys/elama-on-videopeli-kehita-omaa-hahmoasi.html',
      'mielenterveys/jumin-murtaminen-toimi-ennen-kuin-olet-valmis.html',
      'lisatulot/muuta-silmasi-jokainen-ostos-on-maksettu-markkinoinnin-oppitunti.html',
      'lisatulot/mista-rahaa-nopeasti.html',
    ] },
  { id: 'keho', vaihe: 'Keho ja arki kuntoon', ydin: true, name: 'Keho ja arki kuntoon', emoji: '',
    desc: 'Uni, puoli litraa vettä heti aamulla, ruoka, liike ja alkoholi pois. Ilman toimivaa kehoa et jaksa rakentaa mitään muuta.',
    items: [
      'terveys-ja-liikunta/taydellinen-uni.html',
      'terveys-ja-liikunta/nesteytyksella-terava-mieli.html',
      'terveys-ja-liikunta/aamurituaali-joka-toimii-rakenna-paiva-ennen-kuin-maailma-hairitsee.html',
      'terveys-ja-liikunta/mika-on-terveellinen-ruokavalio.html',
      'terveys-ja-liikunta/ultraprosessoitu-ruoka-hiljainen-tappaja-kaupan-hyllylla.html',
      'terveys-ja-liikunta/kasvioljyt-huijaus-vai-terveytta.html',
      'terveys-ja-liikunta/magnesium-ja-palautuminen-miksi-puutteesta-karsii-niin-moni.html',
      'terveys-ja-liikunta/miten-liikunta-vaikuttaa-sinuun.html',
      'terveys-ja-liikunta/kehopainoharjoittelu-treeniohjelma-tuloksia-ilman-kuntosalia.html',
      'terveys-ja-liikunta/miten-alkoholi-vaikuttaa-sinuun-ja-miksi-valttaa-sita.html',
    ] },
  { id: 'mieli', vaihe: 'Mieli ja ympäristö', ydin: true, name: 'Mieli ja ympäristö', emoji: '',
    desc: 'Katkaise yliajattelu, lopeta vertailu ja väittely, valitse seurasi ja päätä, kuka haluat olla. Varaa vapautuneet tunnit omalle tekemiselle.',
    items: [
      'lisatulot/miten-lopettaa-yliajattelu-toimi-ala-mieti.html',
      'mielenterveys/murehtija-vai-kulkija-kumpi-voittaa.html',
      'mielenterveys/alter-ego-metodi-taydellinen-opas-siihen-miten-luot-itsestasi-paremman-version.html',
      'yhteiskunta/omakuva-ja-itsetunto-rakenna-se-tietoisesti.html',
      'mielenterveys/epaonnistuminen-on-edellytys-ja-jos-pelkaat-sita-olet-jo-havinnyt-ennen-kuin-aloitat.html',
      'mielenterveys/vertailun-ansa-miksi-toisten-menestys-lamaannuttaa-sinua.html',
      'mielenterveys/kukaan-ei-ajattele-sinua-niin-paljon-kuin-luulet.html',
      'yhteiskunta/miksi-sinut-halutaan-lokeroida.html',
      'mediakritiikki/politiikka-asia-johon-et-voi-vaikuttaa-lopeta-turha-taistelu.html',
      'yhteiskunta/miksi-ystavapiirisi-pitaa-sinut-koyhana-ja-jumissa.html',
      'mielenterveys/et-enaa-samastu-kaikkiin-ja-se-on-hyva-merkki.html',
      'mielenterveys/miksi-et-pysty-keskittymaan.html',
      'lisatulot/vapautuneet-tunnit-nain-siirrat-someajan-omaan-tekemiseen.html',
      'lisatulot/sinulla-ei-tarvitse-olla-kaikki-selvitettyna-heti.html',
    ] },
  { id: 'hallinta', vaihe: 'Raha hallintaan', ydin: true, name: 'Raha hallintaan', emoji: '',
    desc: 'Menot näkyviin, puskuri alkuun ja kalliit velat pois. Muuten uudetkin tulot katoavat turhiin menoihin.',
    items: [
      'mediakritiikki/nain-suomalaiset-luulevat-vaurastuvan-ja-miksi-he-ovat-vaarassa.html',
      'lisatulot/miksi-saastaminen-on-haitallista.html',
      'lisatulot/hatarahasto-miksi-et-laita-kaikkea-rahaa-osakkeisiin-ja-mita-puskurirahasto-oikeasti-tarkoittaa.html',
      'yhteiskunta/velkavankeudessa-asuntolaina-kulutusluotot-ja-oravanpyora.html',
    ] },
  { id: 'rakenna', vaihe: 'Tuottajaksi', ydin: true, name: 'Tuottajaksi', emoji: '',
    desc: 'Valitse yksi tie, opettele myymään, hanki ensimmäinen asiakas ja tee siitä viikkorytmi. Yritys vasta sen jälkeen.',
    items: [
      'yhteiskunta/miksi-9-17-tyo-ei-tee-sinusta-varakasta-ja-mita-tehda.html',
      'lisatulot/mita-on-flippaaminen-ja-miten-aloitat-tanaan-ilman-rahaa.html',
      'lisatulot/hustlaus-suomessa-miten-muutat-naapuriavun-kassavirraksi-ja-keikkailun-yritykseksi.html',
      'lisatulot/valitse-yksi-tie-flippaus-hustlaus-affiliate-vai-oma-ammattitaito.html',
      'lisatulot/miten-myydaan-opas-joka-toimii-heti.html',
      'lisatulot/ensimmainen-asiakas-miten-hankit-sen-flippaukseen-hustlaukseen-tai-palveluusi-ilman-verkostoa.html',
      'lisatulot/miten-hinnoitella-palvelusi-oikein-ala-alenna.html',
      'lisatulot/sopimus-asiakkaan-kanssa-nain-valtat-sudenkuopat.html',
      'lisatulot/ensimmaisesta-eurosta-viikkorytmiin.html',
      'lisatulot/nain-perustat-taydellisen-yrityksen-tyhjasta.html',
      'lisatulot/poistu-somesta-kuluttajana-palaa-tuottajana.html',
      'lisatulot/ala-luovuta-liian-aikaisin-tulos-syntyy-toistoista.html',
      'lisatulot/mita-on-digitaalinen-omaisuus-ja-miten-rakennat-sellaisen.html',
    ] },
  { id: 'kasvata', vaihe: 'Omistajaksi', ydin: true, name: 'Omistajaksi', emoji: '',
    desc: 'Kassavirta puskuriin, sijoituksiin ja omaan tekemiseen. Lopuksi opetat eteenpäin sen, minkä opit.',
    items: [
      'sijoittaminen/mihin-laittaa-ensimmainen-1000-euroa.html',
      'lisatulot/sijoittaminen-aloittelijalle-mista-aloittaa-mihin-sijoittaa-ja-mita-virheita-valttaa.html',
      'sijoittaminen/osakesaastotili-vai-arvo-osuustili-kumpi-sinulle.html',
      'sijoittaminen/valittajavertailu-mista-ostat-osakkeita-suomessa.html',
      'perhe/lapset-ja-raha-kasvata-tuottaja-ala-kuluttaja.html',
    ] },
  { id: 'perhe', vaihe: 'Mieli ja ympäristö', name: 'Perhe ensin', emoji: '',
    desc: 'Lapsesi eivät muista, mitä somessa tapahtui. He muistavat, olitko läsnä.',
    items: [
      'perhe/yhteinen-aika-vs-ruutuaika-mita-lapsesi-oikeasti-muistaa.html',
      'perhe/perheen-digisaannot-ruutuaika-ikarajat-ja-pelisaannot.html',
      'yhteiskunta/nain-tuhoat-lapsesi-aivot-tietamattasi.html',
      'perhe/perheen-ruokabudjetti-terveellisesti-ja-edullisesti.html',
    ] },
  { id: 'usa', vaihe: 'Omistajaksi', name: 'USA-osakkeet ja verotus', emoji: '',
    desc: 'Miten ostat USA-osakkeita, täytät W-8BEN-lomakkeen ja ilmoitat ulkomaisen välittäjän kaupat verottajalle.',
    items: [
      'sijoittaminen/usa-osakkeiden-ostaminen-suomesta-vaihe-vaiheelta.html',
      'sijoittaminen/w-8ben-lomake-tayttoohje-ja-miksi-se-puolittaa-lahdeveron.html',
      'sijoittaminen/ulkomaisen-valittajan-verotus-nain-ilmoitat-kaupat-ja-osingot.html',
    ] },
  { id: 'osakeanalyysi', vaihe: 'Omistajaksi', name: 'Osakeanalyysi ja penniosakkeet', emoji: '',
    desc: 'Miten luet kaaviota ja SEC-raporttia, löydät aliarvostetun yhtiön ja vältät penniosakkeiden ansat.',
    items: [
      'sijoittaminen/miten-lukea-osakekaaviota-trendi-tuki-vastus-ja-volyymi.html',
      'sijoittaminen/aliarvostettujen-osakkeiden-etsiminen-p-b-kassavirta-ja-arvoansat.html',
      'sijoittaminen/sec-raporttien-lukeminen-10-k-10-q-8-k-ja-form-4.html',
      'sijoittaminen/small-cap-penniosake-ja-otc-mita-eroa.html',
      'sijoittaminen/penniosakkeet-totuus-miksi-lahes-kaikki-haviavat.html',
      'sijoittaminen/laimennus-warrantit-ja-atm-ohjelmat-penniosakkeen-piilotetut-ansat.html',
      'sijoittaminen/pump-and-dump-nain-tunnistat-penniosakehuijauksen.html',
      'sijoittaminen/miten-loydat-hyvia-osakkeita-oma-seula-vaihe-vaiheelta.html',
      'lisatulot/52-osinkoaristokraattia-salkku-joka-maksaa-joka-viikko.html',
    ] },
  { id: 'krypto', vaihe: 'Omistajaksi', name: 'Krypto turvallisesti', emoji: '',
    desc: 'Vapaaehtoinen polku: ensin oma lompakko ja avainten säilytys, sitten pörssit ja vasta lopuksi DeFi. Käy askel 6 läpi ensin.',
    items: [
      'kryptovaluutta/kryptolompakot-taydellinen-opas-seed-lauseesta-kylmasailytykseen-ja-yksityisyytta-suojaaviin-vaihtoehtoihin.html',
      'kryptovaluutta/cex-porssit-taydellisesti-kycsta-pankkitiliin-lompakoihin-ja-kryptoveroihin.html',
      'kryptovaluutta/dex-porssit-ja-meme-tokenit-miten-tunnistat-huijaukset-kaytat-oikeita-tyokaluja-ja-treidaat-turvallisesti.html',
      'kryptovaluutta/nain-voit-kayttaa-kryptojasi-stablecoineista-defiin-ja-kryptomaksukortteihin.html',
    ] },
];

// Edeltävät artikkelit: Lue seuraavaksi -osio ehdottaa näitä ennen saman kategorian juttuja.
const HATA = 'lisatulot/hatarahasto-miksi-et-laita-kaikkea-rahaa-osakkeisiin-ja-mita-puskurirahasto-oikeasti-tarkoittaa.html';
const SIJ = 'lisatulot/sijoittaminen-aloittelijalle-mista-aloittaa-mihin-sijoittaa-ja-mita-virheita-valttaa.html';
export const SIJOITUS_POHJA = [HATA, SIJ];
export const EDELTAJAT = {
  'yhteiskunta/vakuutukset-mita-oikeasti-tarvitset.html': [HATA],
  'yhteiskunta/asunto-ostaa-vai-vuokrata-matematiikka-ratkaisee-ei-tunne.html': [HATA, 'yhteiskunta/velkavankeudessa-asuntolaina-kulutusluotot-ja-oravanpyora.html'],
  'lisatulot/mita-teet-suurella-rahasummalla-ala-tee-tata-virhetta.html': [HATA, SIJ],
};

// Askeleet etusivulla ja Aloita tästä -sivulla: kysymys, johon askel vastaa, ja mitä lukija näkee askeleen jälkeen (naet).
// syventavat: artikkelit, jotka kuuluvat askeleeseen mutta eivät ytimeen. Uusi artikkeli lisätään joko ytimeen tai tähän.
export const VAIHEET = [
  { id: 'Herää', polku: 'heraa', title: 'Herää', kysymys: 'Mihin aikani menee ja kuka siitä hyötyy?', text: 'Näe, miten some, mainokset ja omat tekosyyt pitävät sinut kuluttajana. Askeleen lopussa tiedät, kuka huomiollasi tienaa.',
    naet: 'Näet, kuka tienaa huomiollasi ja missä kohdassa se tapahtuu.',
    syventavat: [
      'lisatulot/ala-tuhlaa-elamaasi-aika-on-paaomaa.html',
      'yhteiskunta/kukaan-ei-tule-koputtamaan-oveesi-digitaalinen-dopamiiniansa-ja-passiivisuuden-neurobiologia.html',
      'yhteiskunta/puolet-internetista-on-botteja-kuka-niita-kayttaa-mihin-ja-miksi-sinun-pitaisi-valittaa.html',
    ] },
  { id: 'Keho ja arki kuntoon', polku: 'keho', title: 'Keho ja arki kuntoon', kysymys: 'Jaksanko tehdä jotain työpäivän jälkeen?', text: 'Uni, puoli litraa vettä heti aamulla, ruoka, liike ja alkoholi pois. Ilman toimivaa kehoa et jaksa rakentaa mitään muuta.',
    naet: 'Jaksat illalla etkä osta kassalta sitä, mitä et tullut hakemaan.',
    syventavat: [
      'terveys-ja-liikunta/sokeririippuvuus-miten-sokeri-tuhoaa-terveytesi-hitaasti-ja-mita-sille-pitaa-tehda.html',
      'terveys-ja-liikunta/proteiini-miksi-liian-vahainen-saanti-sabotoi-kehosi-lihaksesi-ja-suorituskykysi-ilman-etta-huomaat-sita.html',
      'terveys-ja-liikunta/omega-3-mista-on-oikeasti-nayttoa-ja-kenelle-se-sopii.html',
      'terveys-ja-liikunta/d-vitamiini-suomalaiselle-miksi-lahes-jokainen-tarvitsee-lisaa-ja-mita-tapahtuu-kun-ei-saa.html',
      'terveys-ja-liikunta/kortisoli-miten-stressihormonisi-sabotoi-taloutesi-paatoksesi-ja-kykysi-rakentaa-parempaa-elamaa.html',
      'terveys-ja-liikunta/paasto-vai-vahemman-syominen-kumpi-laihduttaa.html',
      'terveys-ja-liikunta/krooninen-tulehdus-kytee-hiljaa-miten-tunnistat-sen-ja-mita-elamantapamuutoksia-se-vaatii.html',
      'terveys-ja-liikunta/gluteeni-kenelle-haittaa-ja-kenelle-turha-pelko.html',
      'terveys-ja-liikunta/sitruunahappo-e330.html',
      'yhteiskunta/bovaer-lista-nama-suomalaiset-tuottajat-eivat-kayta-bovaeria-ja-mita-3-nop-oikeasti-tekee.html',
      'terveys-ja-liikunta/painoharjoittelu-treeniohjelma-rakenna-tuloksia-fiksusti.html',
      'terveys-ja-liikunta/venyttelyohje-palautuminen-kayntiin-ja-paikat-auki.html',
      'terveys-ja-liikunta/sauna-ja-terveys-mita-tutkimukset-oikeasti-sanovat.html',
      'terveys-ja-liikunta/kylmaaltistus-ja-avantouinti-mita-tiede-sanoo.html',
      'terveys-ja-liikunta/aurinkorasva-vai-ruokavalio-kumpi-suojaa-ihosyovalta.html',
      'terveys-ja-liikunta/miksi-pukeutua-orgaanisiin-vaatteisiin.html',
      'mediakritiikki/miten-lopettaa-tupakointi-tehokkaasti.html',
    ] },
  { id: 'Mieli ja ympäristö', polku: 'mieli', title: 'Mieli ja ympäristö', kysymys: 'Mikä vetää minut takaisin vanhaan?', text: 'Katkaise yliajattelu, lopeta vertailu ja väittely, valitse seurasi ja päätä, kuka haluat olla. Varaa vapautuneet tunnit omalle tekemiselle.',
    naet: 'Huomaat, milloin maksat pelkästä brändistä ja milloin otsikko vain houkuttelee klikkaamaan.',
    syventavat: [
      'mielenterveys/huoli-on-turhaa-tiede-todistaa-sen.html',
      'mielenterveys/mitka-ajatusmallit-ovat-haitallasia.html',
      'mielenterveys/miten-lopettaa-itsensa-sabotoiminen-tunnista-kierre-ennen-kuin-se-tunnistaa-sinut.html',
      'mielenterveys/taydellisyyden-tavoittelu-on-pahin-esteesi.html',
      'mielenterveys/menneisyys-ei-maarita-tulevaisuuttasi-konkreettiset-askeleet-irtautumiseen.html',
      'mielenterveys/poista-negatiivisuus-elamastasi.html',
      'mielenterveys/miten-parantaa-ahdistus-ja-masennus.html',
      'mielenterveys/yksinaisyys-nykymaailmassa-miten-rakennat-oikeat-yhteydet.html',
      'yhteiskunta/suomalainen-hiljaisuus-ja-talous.html',
      'yhteiskunta/kuka-rahoitti-taman-tutkimuksen-ja-miksi-se-on-ainoa-kysymys-joka-todella-ratkaisee.html',
      'mediakritiikki/miksi-saalahetyksen-kartat-ovat-muuttuneet-vaarallisen-nakoisiksi.html',
      'mediakritiikki/kapselivaatekaappi-ja-zuckerberg-tyyli-ilman-brandilogoja.html',
    ] },
  { id: 'Raha hallintaan', polku: 'hallinta', title: 'Raha hallintaan', kysymys: 'Mihin rahani menevät?', text: 'Menot näkyviin, puskuri alkuun ja kalliit velat pois. Muuten uudetkin tulot katoavat turhiin menoihin.',
    naet: 'Näet kuukausierän takana kokonaishinnan ja tiedät, mihin omat rahasi menevät.',
    syventavat: [
      'yhteiskunta/miksi-koulujarjestelma-ei-opeta-sinulle-tarkeimpia-asioita.html',
      'yhteiskunta/pankkien-suuri-kusetus-miksi-saastotilisi-syo-rahasi.html',
      'yhteiskunta/miten-operaattorit-huijaavat-sinua.html',
      'yhteiskunta/vakuutukset-mita-oikeasti-tarvitset.html',
      'yhteiskunta/asunto-ostaa-vai-vuokrata-matematiikka-ratkaisee-ei-tunne.html',
      'mediakritiikki/miksi-polttoaineen-hinta-ei-laske-raakaoljyn-hinnan-mukana.html',
      'yhteiskunta/kateinen-katoaa-digitaalinen-euro-ja-valvonta.html',
      'yhteiskunta/elakejarjestelma-suomessa-miksi-se-ei-pelasta-sinua-ja-mita-sen-sijaan-pitaa-tehda.html',
    ] },
  { id: 'Tuottajaksi', polku: 'rakenna', title: 'Tuottajaksi', kysymys: 'Kuka maksaa minulle ja mistä?', text: 'Valitse yksi tie, opettele myymään, hanki ensimmäinen asiakas ja tee siitä viikkorytmi. Yritys vasta sen jälkeen.',
    naet: 'Katsot palvelua, tavaraa tai videota ja osaat sanoa, mistä raha tulee ja miten sitä tulisi enemmän.',
    syventavat: [
      'lisatulot/hoida-yritysten-some-ja-myynti-nain-rakennat-kuukausitulon.html',
      'lisatulot/haluatko-oppia-editoimaan-videoita-kuten-ammattilainen.html',
      'lisatulot/affiliate-markkinointi-suomessa-miten-rakennat-sivuston-joka-tienaa-nukkuessasi.html',
      'lisatulot/hakukoneoptimointi-ymyl-eeat-ja-kaikki-mita-tarvitset-suoraan-googlelta.html',
      'lisatulot/henkilobrandi-miten-se-rakennetaan-miksi-suomalaiset-eivat-usko-siihen-ja-miten-se-muutetaan-rahaksi.html',
      'lisatulot/pessimistit-haviavat-tekijat-voittavat-aina-lopulta.html',
      'mediakritiikki/ai-uhka-vai-mahdollisuus-tekoaly-osaaminen-ja-varallisuuden-keskittyminen.html',
      'mediakritiikki/eu-seuraa-mita-teet-verkossa-digitaalinen-id-dac7-ja-somepostausten-hinta-britanniassa.html',
      'mediakritiikki/anonyymi-linux-taydellinen-opas-yksityisyyteen-ja-anonymiteettiin-verkossa.html',
      'mediakritiikki/miljonaarivero-mita-miljoonan-euron-osinko-oikeasti-vaatii.html',
    ] },
  { id: 'Omistajaksi', polku: 'kasvata', title: 'Omistajaksi', kysymys: 'Miten rahani tuottaa lisää rahaa?', text: 'Kassavirta puskuriin, sijoituksiin ja omaan tekemiseen. Lopuksi opetat eteenpäin sen, minkä opit.',
    naet: 'Istut kahvilassa ja lasket pöydät, katteen ja palkat ennen kuin kahvi on jäähtynyt.',
    syventavat: [
      'lisatulot/mita-teet-suurella-rahasummalla-ala-tee-tata-virhetta.html',
      'mediakritiikki/bitcoinin-romahdus-jatkuu-vai-jatkuuko.html',
      'kryptovaluutta/airdrop-farmaus-taydellinen-opas-setupista-verotukseen.html',
    ] },
];
