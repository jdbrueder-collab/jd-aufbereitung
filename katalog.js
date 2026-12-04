/* JD Aufbereitung – Grunddaten
   Leistungen und Preise: Lexware Office (Artikel Fahrzeugaufbereitung, Stand 25.11.2026) = Website-Preise, brutto inkl. 19 % MwSt.
   Alles hier ist nur die Vorbelegung: in der App unter „Mehr → Einstellungen“ änderbar, Preise auch „aus Lexware laden“. */
window.JD_KATALOG = (() => {
  const L = (nr, name, preis, gruppe, x = {}) => ({ nr: String(nr), name, preis, gruppe, einheit: "Stück", ...x });

  // ---------- Leistungen ----------
  // dauerH = Richtwert der Website; schritte = Arbeitsschritte, die die Leistung im Auftrag anlegt
  const leistungen = [
    L("", "Ganz nach Wunsch", 60, "pakete", { ab: true, dauerH: 1, schritte: [], info: "Sie sagen, was wichtig ist – wir stellen die Pflege zusammen." }),
    L(101, "Schnelle Wäsche", 180, "pakete", { ab: true, dauerH: 3, schritte: ["vorwaesche", "felgen", "handwaesche", "trocknen", "scheiben", "innen_saugen", "endkontrolle"], info: "Handwäsche, Felgen, Scheiben, Innenraum saugen. Keine Fleckentfernung auf Sitzen." }),
    L(103, "Leasingrückläufer", 479, "pakete", { dauerH: 8, gross: true, schritte: ["vorwaesche", "felgen", "handwaesche", "dekon", "trocknen", "politur_vorb", "politur_onestep", "innen_saugen", "innen_kunststoff", "scheiben", "kofferraum", "endkontrolle"], info: "Handwäsche, Glas & Kunststoffe, Innenraum, Kunststoffpflege, Knete, einstufige Politur." }),
    L(104, "Basic", 440, "pakete", { dauerH: 9, gross: true, schritte: ["vorwaesche", "felgen", "handwaesche", "dekon", "trocknen", "politur_vorb", "politur_onestep", "versiegelung", "innen_saugen", "innen_kunststoff", "scheiben", "kofferraum", "endkontrolle"], info: "Handwäsche, Felgen & Radkästen, Glas & Kunststoffe, Innenraum, Knete, einstufige Politur, Langzeitversiegelung." }),
    L(105, "Premium", 970, "pakete", { dauerH: 16, gross: true, schritte: ["vorwaesche", "felgen", "handwaesche", "dekon", "trocknen", "politur_vorb", "politur_schleifen", "politur_finish", "versiegelung", "innen_saugen", "innen_kunststoff", "leder", "scheiben", "kofferraum", "endkontrolle"], info: "Alles aus Basic, zweistufige Politur, Leder reinigen & pflegen, Reifen- und Gummipflege, Carnauba-Wachs." }),
    L(106, "Luxus", 1490, "pakete", { dauerH: 21, gross: true, schritte: ["vorwaesche", "felgen", "handwaesche", "dekon", "trocknen", "politur_vorb", "politur_schleifen", "politur_finish", "versiegelung", "innen_saugen", "innen_kunststoff", "leder", "scheiben", "kofferraum", "endkontrolle"], info: "Alles aus Premium, Hochglanzpolitur, Hybridcoating PROFILINE CC One." }),
    L(107, "Exklusiv", 2420, "pakete", { dauerH: 40, gross: true, schritte: ["vorwaesche", "felgen", "handwaesche", "dekon", "trocknen", "politur_vorb", "politur_schleifen", "politur_finish", "versiegelung", "innen_saugen", "innen_kunststoff", "leder", "scheiben", "kofferraum", "endkontrolle"], info: "Alles aus Luxus, Felgen demontiert & keramisch beschichtet, Keramikversiegelung Labocosmetica." }),
    L("", "High End Detailing", 0, "pakete", { anfrage: true, dauerH: 48, gross: true, schritte: ["vorwaesche", "felgen", "handwaesche", "dekon", "trocknen", "politur_vorb", "politur_schleifen", "politur_finish", "versiegelung", "motorraum", "innen_saugen", "innen_kunststoff", "leder", "scheiben", "kofferraum", "endkontrolle"], info: "Auf Anfrage nach Besichtigung: Preis im Angebot selbst eintragen." }),
    L(108, "Verkaufsaufbereitung Basic (Händler)", 190.4, "pakete", { schritte: ["vorwaesche", "felgen", "handwaesche", "trocknen", "innen_saugen", "innen_kunststoff", "scheiben", "endkontrolle"] }),
    L(109, "Verkaufsaufbereitung Premium (Händler)", 249.9, "pakete", { schritte: ["vorwaesche", "felgen", "handwaesche", "dekon", "trocknen", "innen_saugen", "innen_kunststoff", "sitze", "scheiben", "kofferraum", "endkontrolle"] }),

    L(208, "Innenraumaufbereitung mit Trockeneis", 226.1, "innen", { schritte: ["trockeneis", "innen_saugen", "innen_kunststoff"] }),
    L(209, "Ledersitze reinigen und pflegen, je Sitz", 65, "innen", { proStueck: true, schritte: ["leder"] }),
    L(210, "Teilledersitze reinigen", 60, "innen", { schritte: ["sitze"] }),
    L(211, "Stoffsitze reinigen", 50, "innen", { ab: true, schritte: ["sitze"] }),
    L(212, "Alcantara-Sitz reinigen, je Sitz", 47.6, "innen", { proStueck: true, schritte: ["sitze"] }),
    L(213, "Zusatz: Lederreinigung", 105, "innen", { zusatz: true, schritte: ["leder"] }),
    L(214, "Zusatz: Polsterreinigung", 135, "innen", { zusatz: true, schritte: ["sitze"] }),
    L(215, "Zusatz: Hundehaare entfernen", 75, "innen", { zusatz: true, schritte: ["tierhaare"] }),

    L(301, "Politur One-Step", 380.8, "lack", { einheit: "Aufwand", schritte: ["politur_vorb", "politur_onestep"] }),
    L(302, "Politur Two-Step", 1523.2, "lack", { einheit: "Aufwand", schritte: ["politur_vorb", "politur_schleifen", "politur_finish"] }),
    L(303, "Polierarbeiten je Stunde, inkl. Material", 65.45, "lack", { einheit: "Stunde", proStueck: true, schritte: ["politur_onestep"] }),
    L(304, "Keramikversiegelung Labocosmetica SAM + HPC 2.0 (bis 4 Jahre)", 357, "lack", { schritte: ["versiegelung"] }),
    L(305, "Keramikversiegelung Labocosmetica Blindo Plus + HPC Pro (bis 5 Jahre)", 714, "lack", { schritte: ["versiegelung"] }),
    L(306, "Material Keramikversiegelung", 475.98, "lack", { schritte: [] }),
    L(307, "Keramikversiegelung für matte Folie und PPF (Labocosmetica Armorius Matt)", 595, "lack", { schritte: ["versiegelung"] }),
    L(308, "Felgen-Keramikversiegelung servFaces Ceramic Coat Rims", 59.5, "lack", { proStueck: true, schritte: ["felgen"] }),
    L(309, "Radhausschalen keramisch versiegeln", 357, "lack", { einheit: "Aufwand", schritte: ["felgen"] }),

    L(401, "Teilfolierung je Stunde", 77.35, "folie", { einheit: "Stunde", proStueck: true, schritte: ["folie"] }),
    L(402, "Teilfolierung Spiegelkappen (Paar)", 129, "folie", { ab: true, schritte: ["folie"] }),
    L(403, "Teilfolierung Dach", 349, "folie", { ab: true, schritte: ["folie"] }),
    L(404, "Teilfolierung Motorhaube", 349, "folie", { ab: true, schritte: ["folie"] }),
    L(405, "Chrome Delete (Fensterleisten schwarz)", 399, "folie", { ab: true, schritte: ["folie"] }),
    L(406, "Vollfolierung Farbwechsel Kleinwagen", 1890, "folie", { ab: true, schritte: ["handwaesche", "dekon", "folie", "endkontrolle"] }),
    L(407, "Vollfolierung Farbwechsel Kompaktklasse", 2290, "folie", { ab: true, schritte: ["handwaesche", "dekon", "folie", "endkontrolle"] }),
    L(408, "Vollfolierung Farbwechsel Mittel- und Oberklasse", 2990, "folie", { ab: true, schritte: ["handwaesche", "dekon", "folie", "endkontrolle"] }),
    L(409, "Vollfolierung Farbwechsel SUV und Van", 3490, "folie", { ab: true, schritte: ["handwaesche", "dekon", "folie", "endkontrolle"] }),
    L(411, "Vollfolierung Farbwechsel Transporter", 3690, "folie", { ab: true, schritte: ["handwaesche", "dekon", "folie", "endkontrolle"] }),
    L(412, "Foliendesign nach Wunsch", 595, "folie", { einheit: "Aufwand", schritte: [] }),
    L(413, "Interior folieren", 250, "folie", { ab: true, schritte: ["folie"] }),
    L(414, "Schriftzüge veredeln (Bronze-Lackierung)", 357, "folie", { schritte: ["folie"] }),
    L(415, "Scheibenkeil SunTek", 166.6, "folie", { schritte: ["folie"] }),
    L(416, "Unterbodenbeleuchtung", 350, "folie", { ab: true, schritte: ["veredelung"] }),
    L(417, "Ambientebeleuchtung", 890, "folie", { ab: true, schritte: ["veredelung"] }),
    L(418, "Sternenhimmel", 1290, "folie", { ab: true, schritte: ["veredelung"] }),

    L(502, "PPF-Vorbereitung: Intensive Handwäsche (3 Eimer)", 416.5, "ppf", { einheit: "Aufwand", schritte: ["vorwaesche", "handwaesche", "dekon", "trocknen"] }),
    L(503, "PPF-Vorbereitung: One-Step-Politur", 595, "ppf", { einheit: "Aufwand", schritte: ["politur_vorb", "politur_onestep"] }),
    L(504, "PPF Ladekante", 199, "ppf", { ab: true, schritte: ["ppf"] }),
    L(505, "PPF Scheinwerfer (Paar)", 199, "ppf", { ab: true, schritte: ["ppf"] }),
    L(506, "PPF Stoßstange hinten", 714, "ppf", { schritte: ["ppf"] }),
    L(507, "PPF Frontpaket klein", 1090, "ppf", { ab: true, einheit: "Aufwand", schritte: ["ppf"] }),
    L(508, "PPF Full Front", 2190, "ppf", { ab: true, schritte: ["ppf"] }),
    L(509, "PPF ganzes Auto, Klein- und Kompaktwagen", 4990, "ppf", { ab: true, schritte: ["ppf", "endkontrolle"] }),
    L(510, "PPF ganzes Auto, Mittelklasse und SUV", 5990, "ppf", { ab: true, schritte: ["ppf", "endkontrolle"] }),
    L(511, "PPF Vollfolierung STEK DYNOshield, inkl. Demontage", 10115, "ppf", { schritte: ["ppf", "endkontrolle"] }),

    L(601, "Unterboden: Trockeneisreinigung", 773.5, "eis", { einheit: "Aufwand", schritte: ["trockeneis"] }),
    L(602, "Unterboden: Schutz mit TimeMax auftragen", 416.5, "eis", { einheit: "Aufwand", schritte: ["unterboden"] }),
    L(603, "Unterboden: Material und Verbrauch TimeMax", 714, "eis", { schritte: [] }),
    L(604, "Unterbodenkonservierung komplett", 1071, "eis", { einheit: "Aufwand", schritte: ["trockeneis", "unterboden"] }),
    L(605, "Trockeneisreinigung Motorraum und Bremsanlage", 595, "eis", { einheit: "Aufwand", schritte: ["motorraum", "trockeneis"] }),
    L(606, "Felgen abbauen und Unterbodenwäsche", 238, "eis", { einheit: "Aufwand", schritte: ["felgen", "unterboden"] }),
    L(607, "Strahlarbeiten je Stunde (Glasperlen, Walnuss, Trockeneis)", 113.05, "eis", { einheit: "Stunde", proStueck: true, schritte: ["trockeneis"] }),

    L(701, "Reifenmontage je Reifen", 11.9, "raeder", { proStueck: true, schritte: ["raeder"] }),
    L(702, "Auswuchten je Rad", 5.95, "raeder", { proStueck: true, schritte: ["raeder"] }),

    L(901, "Hol- und Bringservice", 0, "sonst", { schritte: [] }),
    L(902, "Videoproduktion Werbematerial", 357, "sonst", { einheit: "Aufwand", schritte: [] }),
  ];

  const gruppen = [
    ["pakete", "Aufbereitung (Pakete)"], ["innen", "Innenraum & Sitze"], ["lack", "Politur & Versiegelung"],
    ["folie", "Folie & Veredelung"], ["ppf", "Lackschutzfolie (PPF)"], ["eis", "Trockeneis & Unterboden"],
    ["raeder", "Räder"], ["sonst", "Sonstiges"],
  ];

  // ---------- Fahrzeugklassen (Zuschlag gilt für Aufbereitungspakete – Website: Bus, SUV, Transporter + 50 bis 100 €) ----------
  const klassen = [
    { k: "klein", name: "Kleinwagen", zuschlag: 0 },
    { k: "kompakt", name: "Kompaktklasse", zuschlag: 0 },
    { k: "mittel", name: "Mittel-/Oberklasse", zuschlag: 0 },
    { k: "suv", name: "SUV", zuschlag: 50 },
    { k: "van", name: "Van / Bus", zuschlag: 75 },
    { k: "transporter", name: "Transporter", zuschlag: 100 },
  ];

  // ---------- Standard-Fotos: immer dieselben Positionen, damit Vorher und Nachher zusammenpassen ----------
  // w = Blickwinkel um das Auto (0 = von vorn, 90 = von links/Fahrerseite …), i = Position im Innenraum
  const fotos = [
    { id: "a_front", gr: "Außen", name: "Front", w: 0, tipp: "Gerade von vorn, 4–5 m Abstand, Kamera auf Scheinwerferhöhe, ganzes Auto im Bild, Querformat." },
    { id: "a_fl", gr: "Außen", name: "Front links (Fahrerseite) 45°", w: 45, tipp: "Schräg von vorn links, Vorderrad leicht eingeschlagen, ganzes Auto im Bild." },
    { id: "a_l", gr: "Außen", name: "Seite links", w: 90, tipp: "Genau seitlich, Mitte Auto, Kamera auf Türgriffhöhe." },
    { id: "a_hl", gr: "Außen", name: "Heck links 45°", w: 135, tipp: "Schräg von hinten links, ganzes Auto im Bild." },
    { id: "a_heck", gr: "Außen", name: "Heck", w: 180, tipp: "Gerade von hinten, Kennzeichen mittig." },
    { id: "a_hr", gr: "Außen", name: "Heck rechts 45°", w: 225, tipp: "Schräg von hinten rechts." },
    { id: "a_r", gr: "Außen", name: "Seite rechts", w: 270, tipp: "Genau seitlich, Kamera auf Türgriffhöhe." },
    { id: "a_fr", gr: "Außen", name: "Front rechts 45°", w: 315, tipp: "Schräg von vorn rechts." },
    { id: "r_vl", gr: "Räder", name: "Felge vorn links", w: 60, nah: true, tipp: "Felge formatfüllend, Ventil oben, Kamera auf Nabenhöhe." },
    { id: "r_vr", gr: "Räder", name: "Felge vorn rechts", w: 300, nah: true, tipp: "Felge formatfüllend, Ventil oben." },
    { id: "r_hl", gr: "Räder", name: "Felge hinten links", w: 120, nah: true, tipp: "Felge formatfüllend, Ventil oben." },
    { id: "r_hr", gr: "Räder", name: "Felge hinten rechts", w: 240, nah: true, tipp: "Felge formatfüllend, Ventil oben." },
    { id: "i_cockpit", gr: "Innen", name: "Cockpit (von der Rückbank)", i: "cockpit", tipp: "Von der Rückbank Mitte nach vorn, Lenkrad gerade, Armaturen + beide Sitze im Bild." },
    { id: "i_fahrer", gr: "Innen", name: "Fahrersitz", i: "fahrer", tipp: "Fahrertür ganz offen, von außen auf den Sitz, Einstieg mit im Bild." },
    { id: "i_beifahrer", gr: "Innen", name: "Beifahrersitz", i: "beifahrer", tipp: "Beifahrertür ganz offen, von außen auf den Sitz." },
    { id: "i_fond_l", gr: "Innen", name: "Rückbank links", i: "fond_l", tipp: "Hintere linke Tür offen, ganze Rückbank." },
    { id: "i_fond_r", gr: "Innen", name: "Rückbank rechts", i: "fond_r", tipp: "Hintere rechte Tür offen, ganze Rückbank." },
    { id: "i_fuss", gr: "Innen", name: "Fußraum Fahrer", i: "fahrer", tipp: "Von oben in den Fußraum, Pedale und Matte im Bild." },
    { id: "i_mitte", gr: "Innen", name: "Mittelkonsole", i: "mitte", tipp: "Von oben zwischen den Sitzen, Schalthebel und Ablagen." },
    { id: "i_tuer", gr: "Innen", name: "Türverkleidung Fahrer", i: "fahrer", tipp: "Tür offen, Verkleidung und Einstieg." },
    { id: "i_himmel", gr: "Innen", name: "Dachhimmel", i: "mitte", tipp: "Von der Mitte nach oben." },
    { id: "i_koffer", gr: "Innen", name: "Kofferraum", i: "koffer", tipp: "Heckklappe offen, von hinten, ganzer Laderaum." },
    { id: "d_km", gr: "Details", name: "Tacho mit km-Stand", i: "fahrer", tipp: "Zündung an, km-Stand und Warnleuchten lesbar." },
    { id: "d_motor", gr: "Details", name: "Motorraum", w: 0, nah: true, tipp: "Motorhaube offen, von vorn oben." },
    { id: "d_lack", gr: "Details", name: "Lack unter Lampe (Motorhaube)", w: 20, nah: true, tipp: "Swirl-Lampe schräg auf die Motorhaube, Kratzer/Hologramme sichtbar. Für Nachher gleiche Stelle, gleiche Lampe." },
    { id: "d_schein", gr: "Details", name: "Scheinwerfer links", w: 30, nah: true, tipp: "Scheinwerfer formatfüllend, leicht schräg." },
  ];
  const videos = [
    { id: "v_walk", gr: "Videos", name: "Walkaround außen 360°", video: true, w: 45, tipp: "Langsam einmal ums Auto, ca. 2 m Abstand, Querformat, bei vorn links starten. Ca. 40–60 Sekunden." },
    { id: "v_innen", gr: "Videos", name: "Innenraum-Schwenk", video: true, i: "cockpit", tipp: "Von Fahrertür über Cockpit zur Rückbank, langsam." },
    { id: "v_lack", gr: "Videos", name: "Lack unter Swirl-Lampe", video: true, w: 20, nah: true, tipp: "Lampe langsam über die Motorhaube führen." },
  ];
  // Fotosätze je Abschnitt
  const saetze = {
    erst: ["a_fl", "a_hr", "i_cockpit", "i_fahrer", "d_km"],
    vorher: ["a_front", "a_fl", "a_l", "a_hl", "a_heck", "a_hr", "a_r", "a_fr", "r_vl", "r_vr", "r_hl", "r_hr", "i_cockpit", "i_fahrer", "i_beifahrer", "i_fond_l", "i_fond_r", "i_fuss", "i_mitte", "i_tuer", "i_himmel", "i_koffer", "d_km", "d_motor", "d_lack", "d_schein", "v_walk", "v_innen", "v_lack"],
  };

  // ---------- Arbeitsschritte (für Zeit, Material, Vorher/Nachher je Schritt) ----------
  const schritte = [
    { k: "vorwaesche", name: "Vorwäsche / Snow Foam", ber: "Wäsche", shots: ["Verschmutzung Front", "Verschmutzung Seite / Schweller"] },
    { k: "felgen", name: "Felgen, Reifen & Radkästen", ber: "Wäsche", shots: ["Felge vorn links", "Radkasten vorn links"] },
    { k: "handwaesche", name: "Handwäsche (2 Eimer)", ber: "Wäsche", shots: [] },
    { k: "dekon", name: "Dekontamination (Flugrost, Teer, Knete)", ber: "Wäsche", shots: ["Flugrost Motorhaube / Heckklappe"] },
    { k: "trocknen", name: "Trocknen & Fugen ausblasen", ber: "Wäsche", shots: [] },
    { k: "politur_vorb", name: "Abkleben & Lackmessung", ber: "Lack", shots: [], messung: true },
    { k: "politur_schleifen", name: "Schleifpolitur (Cut)", ber: "Lack", shots: ["Motorhaube unter Lampe", "Fahrertür unter Lampe", "50/50-Testfläche"] },
    { k: "politur_finish", name: "Finish-Politur (Hochglanz)", ber: "Lack", shots: ["Motorhaube unter Lampe", "Fahrertür unter Lampe"] },
    { k: "politur_onestep", name: "One-Step-Politur", ber: "Lack", shots: ["Motorhaube unter Lampe", "Fahrertür unter Lampe", "50/50-Testfläche"] },
    { k: "versiegelung", name: "Versiegelung / Keramik / Wachs", ber: "Lack", shots: ["Abperleffekt Motorhaube"] },
    { k: "innen_saugen", name: "Innenraum aussaugen & ausblasen", ber: "Innenraum", shots: ["Fußraum Fahrer", "Fußraum Beifahrer"] },
    { k: "innen_kunststoff", name: "Kunststoffe, Armaturen & Türverkleidungen", ber: "Innenraum", shots: ["Armaturenbrett", "Türverkleidung Fahrer"] },
    { k: "sitze", name: "Sitze / Polster reinigen", ber: "Innenraum", shots: ["Fahrersitz", "Beifahrersitz", "Rückbank"] },
    { k: "leder", name: "Leder reinigen & pflegen", ber: "Innenraum", shots: ["Fahrersitz Wange", "Fahrersitz Sitzfläche"] },
    { k: "tierhaare", name: "Tierhaare entfernen", ber: "Innenraum", shots: ["Kofferraum", "Rückbank"] },
    { k: "scheiben", name: "Scheiben innen & außen", ber: "Innenraum", shots: [] },
    { k: "kofferraum", name: "Kofferraum", ber: "Innenraum", shots: ["Kofferraum"] },
    { k: "motorraum", name: "Motorraum", ber: "Sonder", shots: ["Motorraum"] },
    { k: "trockeneis", name: "Trockeneis-Strahlen", ber: "Sonder", shots: ["Bereich 1", "Bereich 2"] },
    { k: "unterboden", name: "Unterbodenschutz", ber: "Sonder", shots: ["Unterboden vorn", "Unterboden hinten"] },
    { k: "folie", name: "Folierung (Demontage, Kleben, Montage)", ber: "Folie", shots: ["Bauteil vorher/nachher"] },
    { k: "ppf", name: "PPF kleben", ber: "Folie", shots: ["Bauteil vorher/nachher"] },
    { k: "veredelung", name: "Veredelung / Einbau", ber: "Sonder", shots: ["Einbau"] },
    { k: "raeder", name: "Räder / Reifen", ber: "Sonder", shots: [] },
    { k: "endkontrolle", name: "Endkontrolle", ber: "Abschluss", shots: [] },
  ];

  // ---------- Material (Einkaufspreise netto: bitte eintragen, dann rechnet die Auswertung die Kosten) ----------
  const material = [
    { id: "m_schaum", name: "Snow Foam / Vorreiniger", einheit: "ml", preis: 0 },
    { id: "m_shampoo", name: "Autoshampoo", einheit: "ml", preis: 0 },
    { id: "m_felgen", name: "Felgenreiniger", einheit: "ml", preis: 0 },
    { id: "m_flugrost", name: "Flugrostentferner", einheit: "ml", preis: 0 },
    { id: "m_teer", name: "Teerentferner", einheit: "ml", preis: 0 },
    { id: "m_knete", name: "Reinigungsknete", einheit: "Stück", preis: 0 },
    { id: "m_cut", name: "Schleifpolitur (Cut)", einheit: "ml", preis: 0 },
    { id: "m_finish", name: "Finish-Politur", einheit: "ml", preis: 0 },
    { id: "m_onestep", name: "One-Step-Politur", einheit: "ml", preis: 0 },
    { id: "m_pad", name: "Polierpad", einheit: "Stück", preis: 0 },
    { id: "m_ipa", name: "Panel Wipe / IPA", einheit: "ml", preis: 0 },
    { id: "m_keramik", name: "Keramikversiegelung", einheit: "ml", preis: 0 },
    { id: "m_wachs", name: "Wachs / Sealant", einheit: "ml", preis: 0 },
    { id: "m_apc", name: "Allzweckreiniger (APC)", einheit: "ml", preis: 0 },
    { id: "m_polster", name: "Polsterreiniger", einheit: "ml", preis: 0 },
    { id: "m_leder", name: "Lederreiniger", einheit: "ml", preis: 0 },
    { id: "m_lederpflege", name: "Lederpflege", einheit: "ml", preis: 0 },
    { id: "m_kunststoff", name: "Kunststoffpflege", einheit: "ml", preis: 0 },
    { id: "m_glas", name: "Glasreiniger", einheit: "ml", preis: 0 },
    { id: "m_reifen", name: "Reifenglanz", einheit: "ml", preis: 0 },
    { id: "m_tuch", name: "Mikrofasertuch", einheit: "Stück", preis: 0 },
    { id: "m_tape", name: "Abklebeband", einheit: "m", preis: 0 },
    { id: "m_eis", name: "Trockeneis", einheit: "kg", preis: 0 },
    { id: "m_folie", name: "Folie", einheit: "m²", preis: 0 },
  ];

  // ---------- Schadensbild: Bereiche (Zonen der Fahrzeugskizze) ----------
  const schadenArten = ["Kratzer", "Delle", "Steinschlag", "Lackschaden", "Rost", "Riss / Bruch", "Bordsteinschaden", "Fleck / Verfärbung", "Brandloch", "Verschleiß", "Fehlteil", "Sonstiges"];
  const innenZonen = ["Fahrersitz", "Beifahrersitz", "Rückbank", "Armaturenbrett", "Lenkrad", "Mittelkonsole", "Dachhimmel", "Teppich / Fußmatten", "Türverkleidung", "Kofferraum", "Scheiben innen", "Sonstiges innen"];
  const lackZonen = ["Motorhaube", "Dach", "Heckklappe", "Kotflügel VL", "Tür VL", "Tür HL", "Seitenwand HL", "Kotflügel VR", "Tür VR", "Tür HR", "Seitenwand HR", "Stoßstange vorn", "Stoßstange hinten"];

  const endkontrolle = [
    "Lack schlieren- und hologrammfrei (unter Lampe geprüft)", "Keine Politur- oder Wachsreste in Fugen, Emblemen, Dichtungen",
    "Scheiben und Spiegel innen und außen streifenfrei", "Felgen, Reifen und Radkästen sauber", "Türfalze, Einstiege und Tankdeckel sauber",
    "Innenraum gesaugt, Kunststoffe gereinigt", "Sitze und Polster trocken", "Geruch neutral", "Fußmatten eingelegt",
    "Sitz, Lenkrad und Spiegel wie bei Annahme eingestellt", "Gegenstände des Kunden zurück im Fahrzeug", "Keine neuen Schäden – sonst unten im Schadensbild eingetragen",
  ];

  const pflege = "Pflegehinweise: Versiegelte Flächen in den ersten 7 Tagen nicht waschen und keine Waschanlage. Danach am besten per Hand mit pH-neutralem Shampoo waschen, keine Bürstenwaschanlage. Vogelkot und Insekten zeitnah entfernen. Leder alle 3–6 Monate pflegen.";

  return { leistungen, gruppen, klassen, fotos, videos, saetze, schritte, material, schadenArten, innenZonen, lackZonen, endkontrolle, pflege,
    firma: { name: "JD Brüder GbR", zeile: "Auf der Held 14 · 56305 Puderbach", tel: "02684 9572269", mail: "jd.brueder@gmail.com", web: "www.jd-brueder.de", inhaber: "Jonathan Apelt und David Apelt" },
    personen: ["Jonathan", "David"], stundensatzIntern: 40, mwst: 19, angebotTage: 30 };
})();
