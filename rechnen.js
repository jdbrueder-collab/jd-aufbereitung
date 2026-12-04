/* JD Aufbereitung – Rechnen: Preis, Zeiten, Material, Nachkalkulation, Status */
"use strict";
const PHASEN = [
  ["beratung", "Erstgespräch"], ["angebot", "Angebot raus"], ["zugesagt", "Zugesagt"], ["terminiert", "Termin steht"],
  ["angenommen", "Fahrzeug da"], ["arbeit", "In Arbeit"], ["fertig", "Fertig"], ["uebergeben", "Übergeben"],
];
const PHASE_IDX = Object.fromEntries(PHASEN.map(([k], i) => [k, i]));
const phaseName = s => s === "abgelehnt" ? "Abgelehnt" : (PHASEN.find(p => p[0] === s) || [, s])[1];

const auftragListe = () => Object.values(S.auftraege).filter(a => !a.geloescht);
const kundeVon = a => S.kunden[a?.kundeId] || {};
const fzVon = a => S.fahrzeuge[a?.fahrzeugId] || {};
const kundeName = k => [k.firma, [k.vorname, k.nachname].filter(Boolean).join(" ")].filter(Boolean).join(" · ") || k.name || "Ohne Namen";
const fzName = f => [f.marke, f.modell].filter(Boolean).join(" ") || "Fahrzeug";
const auftragTitel = a => { const f = fzVon(a); return `${fzName(f)}${f.kennzeichen ? " · " + f.kennzeichen : ""}`; };

function preis(a) {
  const e = einst();
  const pos = (a.pos || []).map(p => ({ ...p, menge: nn(p.menge) || 1, summe: nn(p.preis) * (nn(p.menge) || 1) }));
  const zw = pos.reduce((s, p) => s + p.summe, 0);
  const kl = e.klassen.find(k => k.k === fzVon(a).klasse);
  const auto = pos.some(p => p.gross) ? (kl?.zuschlag || 0) : 0;
  const zuschlag = a.zuschlag != null && a.zuschlag !== "" ? nn(a.zuschlag) : auto;
  const basis = zw + zuschlag;
  const rabattP = (a.referenz ? e.referenzProzent : 0) + nn(a.rabattProzent);
  const rabatt = Math.round(basis * rabattP) / 100;
  const summe = Math.round((basis - rabatt) * 100) / 100;
  const netto = Math.round(summe / (1 + e.mwst / 100) * 100) / 100;
  const dauerH = pos.reduce((s, p) => s + (p.dauerH ? p.dauerH * (p.proStueck ? p.menge : 1) : p.einheit === "Stunde" ? p.menge : 0), 0);
  return { pos, zw, zuschlag, zuschlagAuto: auto, klasse: kl, rabattP, rabatt, summe, netto, mwst: Math.round((summe - netto) * 100) / 100, dauerH, ab: pos.some(p => p.ab), anfrage: pos.some(p => p.anfrage && !nn(p.preis)) };
}

/* Zeiten */
const zeitenVon = aid => Object.values(S.zeiten).filter(z => z.auftragId === aid && !z.geloescht).sort((a, b) => a.von - b.von);
const dauerZ = z => Math.max(0, (z.bis || Date.now()) - z.von);
const laufende = () => Object.values(S.zeiten).filter(z => !z.bis && !z.geloescht && S.auftraege[z.auftragId]);
const summeZ = l => l.reduce((s, z) => s + dauerZ(z), 0);
const schrittVon = (a, sid) => (a.schritte || []).find(s => s.id === sid);

function zeitStarten(aid, schrittId, person) {
  const jetzt = Date.now();
  for (const z of laufende().filter(z => z.person === person)) aendern("zeiten", z.id, { bis: jetzt }, { still: true });
  speichern("zeiten", neuId(), { auftragId: aid, schrittId, person, von: jetzt, bis: null }, { still: true });
  const a = S.auftraege[aid];
  const schritte = (a.schritte || []).map(s => s.id === schrittId && s.status !== "fertig" ? { ...s, status: "laeuft", start: s.start || jetzt } : s);
  aendern("auftraege", aid, { schritte, status: PHASE_IDX[a.status] < PHASE_IDX.arbeit ? "arbeit" : a.status, arbeitStart: a.arbeitStart || jetzt });
}
function zeitPause(person) { const j = Date.now(); laufende().filter(z => !person || z.person === person).forEach(z => aendern("zeiten", z.id, { bis: j }, { still: true })); spaeterRendern(); }
function schrittFertig(aid, sid, fertig = true) {
  const j = Date.now(); const a = S.auftraege[aid];
  if (fertig) laufende().filter(z => z.auftragId === aid && z.schrittId === sid).forEach(z => aendern("zeiten", z.id, { bis: j }, { still: true }));
  aendern("auftraege", aid, { schritte: a.schritte.map(s => s.id === sid ? { ...s, status: fertig ? "fertig" : "offen", fertigAm: fertig ? j : null, fertigVon: fertig ? S.ich : "" } : s) });
}

/* Material */
const materialVon = aid => Object.values(S.material).filter(m => m.auftragId === aid && !m.geloescht);
const matKosten = l => l.reduce((s, m) => s + nn(m.menge) * nn(m.preis), 0);

/* Schritte aus den Leistungen anlegen (Reihenfolge wie im Katalog) */
function schritteAusPositionen(a, alt = []) {
  const keys = new Set((a.pos || []).flatMap(p => p.schritte || []));
  if (!keys.size) keys.add("endkontrolle");
  const vorhanden = new Set(alt.map(s => s.k));
  const neu = K.schritte.filter(s => keys.has(s.k) && !vorhanden.has(s.k)).map(s => ({ id: neuId(), k: s.k, name: s.name, ber: s.ber, shots: [...s.shots], messung: !!s.messung, status: "offen" }));
  const alle = [...alt, ...neu]; const ord = k => { const i = K.schritte.findIndex(s => s.k === k); return i < 0 ? 999 : i; };
  return alle.sort((x, y) => ord(x.k) - ord(y.k));
}

/* Nachkalkulation */
function nachkalk(a) {
  const e = einst(), p = preis(a), z = zeitenVon(a.id), m = materialVon(a.id);
  const ms = summeZ(z), h = stdDez(ms), mat = matKosten(m), lohn = h * e.stundensatzIntern;
  const proSchritt = (a.schritte || []).map(s => { const zs = z.filter(x => x.schrittId === s.id); const ma = m.filter(x => x.schrittId === s.id); return { ...s, ms: summeZ(zs), mat: matKosten(ma), personen: [...new Set(zs.map(x => x.person))] }; });
  const proPerson = {}; z.forEach(x => proPerson[x.person || "?"] = (proPerson[x.person || "?"] || 0) + dauerZ(x));
  const db = p.netto - mat - lohn;
  return { p, ms, h, mat, lohn, db, satz: h ? (p.netto - mat) / h : 0, proSchritt, proPerson, sollH: p.dauerH, abw: p.dauerH ? (h - p.dauerH) / p.dauerH : 0 };
}

/* Erfahrungswerte aus abgeschlossenen Aufträgen (für Erstgespräch und Auswertung) */
function erfahrung(nrOderName, klasse) {
  const l = auftragListe().filter(a => ["fertig", "uebergeben"].includes(a.status) && (a.pos || []).some(p => (p.nr || p.name) === nrOderName) && (!klasse || fzVon(a).klasse === klasse));
  if (!l.length) return null;
  const w = l.map(nachkalk).filter(x => x.h > 0);
  if (!w.length) return null;
  const avg = f => w.reduce((s, x) => s + f(x), 0) / w.length;
  return { n: w.length, h: avg(x => x.h), mat: avg(x => x.mat), satz: avg(x => x.satz) };
}

/* Nächster Schritt im Ablauf – die App führt durch den Auftrag */
function naechster(a) {
  const p = preis(a), mv = id => medienVon(a.id);
  switch (a.status) {
    case "beratung": return !(a.pos || []).length ? { t: "Leistungen auswählen", tab: "beratung" } : { t: "Angebot erstellen und dem Kunden geben", tab: "beratung", anker: "angebot" };
    case "angebot": return { t: "Auf Antwort warten – sagt der Kunde Ja?", tab: "beratung", anker: "entscheidung" };
    case "zugesagt": { const n = einst().erstSatz.filter(s => !medium1(a.id, "erst", s)).length; return n ? { t: `Erstaufnahme-Fotos machen (${n} offen)`, tab: "beratung", anker: "erst" } : { t: "Termin vereinbaren", tab: "termin" }; }
    case "terminiert": return { t: `Termin ${fmtDK(a.termin?.start)} ${fmtT(a.termin?.start)} – Fahrzeug annehmen`, tab: "annahme" };
    case "angenommen": return { t: "Arbeit starten", tab: "arbeit" };
    case "arbeit": { const offen = (a.schritte || []).filter(s => s.status !== "fertig"); return offen.length ? { t: `Arbeit: noch ${offen.length} Schritt${offen.length > 1 ? "e" : ""} – ${offen[0].name}`, tab: "arbeit" } : { t: "Endkontrolle und Nachher-Fotos", tab: "abschluss" }; }
    case "fertig": return { t: "Fahrzeug an den Kunden übergeben", tab: "abschluss", anker: "uebergabe" };
    case "uebergeben": return a.rechnung?.lexId ? { t: "Erledigt", tab: "abschluss" } : { t: "Rechnung schreiben", tab: "abschluss", anker: "rechnung" };
    default: return { t: phaseName(a.status), tab: "beratung" };
  }
}
function neueNr() {
  const j = String(new Date().getFullYear()).slice(2); const re = new RegExp(`^A${j}-(\\d+)$`);
  const max = auftragListe().reduce((m, a) => { const r = String(a.nr || "").match(re); return r ? Math.max(m, +r[1]) : m; }, 0);
  return `A${j}-${String(max + 1).padStart(3, "0")}`;
}
const tankText = t => t == null || t === "" ? "–" : ["leer", "1/8", "1/4", "3/8", "1/2", "5/8", "3/4", "7/8", "voll"][+t] || "–";
