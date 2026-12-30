// Aloita tästä -sivun (aloita.html) askelkortit. Avain = ydinpolun id (asetukset.mjs).
// Määrät (osat, minuutit, teot) laskee rakentaja. nimi = tarkennus askeleen nimen perään, myydaan = millaisina kursseina samoja aiheita myydään,
// opit = mitä lukija osaa jälkeen, mukana = [teksti, linkki].
export const OSA_ALUEET = {
  heraa: { nimi: 'irti somesta ja kulutuksesta', myydaan: 'somepaasto, tuottavuuskurssi ja motivaatiovalmennus',
    opit: ['Näet, miten some, uutiset ja mainokset tienaavat sinun ajallasi.', 'Vähennät ruutuaikaa niin, että muutos myös pysyy.', 'Aloitat asian, jota olet lykännyt, ennen kuin olet valmis.', 'Katsot jokaista ostosta myyjän silmin.', 'Teet ensimmäiset eurot tavaroilla, jotka sinulla jo on.'],
    mukana: [['Ruutuaikalaskuri', 'ruutuaika.html']] },
  keho: { nimi: 'uni, ruoka ja kunto', myydaan: 'univalmennus, ruokavaliovalmennus ja treeniohjelma',
    opit: ['Nukut paremmin ilman unilääkettä.', 'Rakennat aamun, joka alkaa puolella litralla vettä eikä puhelimella.', 'Syöt oikeaa ruokaa ja jätät siemenöljyt ja ultraprosessoidun ruoan kauppaan.', 'Treenaat kotona ilman kuntosalia.', 'Tiedät, mitä alkoholi tekee unelle, keholle ja rahoille.'],
    mukana: [['Kehopainotreenin ohjelma', 'terveys-ja-liikunta/kehopainoharjoittelu-treeniohjelma-tuloksia-ilman-kuntosalia.html'], ['Ruokalista ja ostoslista 1–28 päiväksi', 'https://vitruvius.fi/']] },
  mieli: { nimi: 'itsetunto ja keskittyminen', myydaan: 'itsetuntokurssi, mielenhallintakurssi ja elämäntaitovalmennus',
    opit: ['Lopetat yliajattelun ja teet päätöksen.', 'Luot alter egon, joka toimii silloin, kun sinua jännittää.', 'Kestät epäonnistumisen, vertailun ja toisten mielipiteet.', 'Valitset ihmiset, joiden kanssa vietät aikaasi.', 'Keskityt taas yhteen asiaan loppuun asti.'],
    mukana: [['Alter ego -opas', 'mielenterveys/alter-ego-metodi-taydellinen-opas-siihen-miten-luot-itsestasi-paremman-version.html']] },
  hallinta: { nimi: 'oma talous ja velat', myydaan: 'talousvalmennus ja säästökurssi',
    opit: ['Näet, mihin rahasi menevät.', 'Kasvatat puskurin: ensin 1 000 euroa, sitten kuukauden menot, lopuksi 3–6 kuukauden menot.', 'Maksat kalleimman velan pois ensin.', 'Ymmärrät, miksi pelkkä säästäminen ei tee sinusta varakasta.'],
    mukana: [['Hätärahaston ohje', 'lisatulot/hatarahasto-miksi-et-laita-kaikkea-rahaa-osakkeisiin-ja-mita-puskurirahasto-oikeasti-tarkoittaa.html']] },
  rakenna: { nimi: 'myynti ja omat tulot', myydaan: 'myyntikoulutus, yrittäjäkurssi, verkkokauppakurssi ja somekurssi',
    opit: ['Valitset yhden tavan tienata ja pysyt siinä.', 'Myyt, vaikka et ole koskaan myynyt mitään.', 'Hankit ensimmäisen maksavan asiakkaan ilman verkostoa.', 'Hinnoittelet työsi etkä alenna sitä.', 'Teet asiakkaan kanssa sopimuksen, joka suojaa sinua.', 'Käytät somea tuottajana: sinä julkaiset, ja muut katsovat.'],
    mukana: [['Flippauslaskuri', 'lisatulot/mita-on-flippaaminen-ja-miten-aloitat-tanaan-ilman-rahaa.html'], ['Hinnoittelulaskuri', 'lisatulot/miten-hinnoitella-palvelusi-oikein-ala-alenna.html'], ['Affiliate-laskuri', 'lisatulot/affiliate-markkinointi-suomessa-miten-rakennat-sivuston-joka-tienaa-nukkuessasi.html'], ['Sopimusopas', 'lisatulot/sopimus-asiakkaan-kanssa-nain-valtat-sudenkuopat.html']] },
  kasvata: { nimi: 'sijoittaminen', myydaan: 'sijoituskurssi, osakeanalyysikurssi ja kryptokurssi',
    opit: ['Tiedät, mihin ensimmäinen 1 000 euroa laitetaan ja missä järjestyksessä.', 'Valitset osakesäästötilin ja arvo-osuustilin väliltä.', 'Vertaat välittäjien kulut ennen ensimmäistä ostosta.', 'Aloitat kuukausisijoittamisen, kun puskuri on täynnä.', 'Opetat lapsille, miten raha toimii.'],
    mukana: [['Sijoitussanasto', 'sanasto.html'], ['Osinkolaskuri', 'mediakritiikki/miljonaarivero-mita-miljoonan-euron-osinko-oikeasti-vaatii.html']] },
};
