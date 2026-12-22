/* JD Aufbereitung – Angebot, Zustandsbericht (Kunde/intern) zum Drucken/PDF und Auswertung */
"use strict";
const BERICHT_CSS = `<style>
.ber{background:#fff;color:#1a1a1a;max-width:820px;margin:0 auto;padding:28px 30px 40px;font:13px/1.45 -apple-system,"Segoe UI",Inter,Arial,sans-serif}
.ber h1{font-size:21px;margin:0 0 2px;color:#111}.ber h2{font-size:15px;margin:22px 0 8px;padding-bottom:4px;border-bottom:2px solid #b49759;color:#111;break-after:avoid}
.ber .kopf{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;border-bottom:1px solid #ddd;padding-bottom:12px;margin-bottom:14px}
.ber .kopf img{height:64px}.ber .firma{text-align:right;font-size:11.5px;color:#555}
.ber table{width:100%;border-collapse:collapse}.ber td,.ber th{padding:5px 6px;border-bottom:1px solid #e5e5e5;text-align:left;vertical-align:top}.ber th{font-size:11px;color:#666;font-weight:600}
.ber td.n,.ber th.n{text-align:right;white-space:nowrap}.ber .summe td{font-weight:800;font-size:15px;border-top:2px solid #111;border-bottom:0}
.ber .daten{display:grid;grid-template-columns:repeat(2,1fr);gap:0 18px}.ber .daten div{display:flex;justify-content:space-between;border-bottom:1px solid #eee;padding:4px 0;gap:8px}.ber .daten span{color:#666}
.ber .fotos{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.ber .fotos figure{margin:0;break-inside:avoid}.ber .fotos img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:4px;background:#eee;display:block}
.ber figcaption{font-size:10.5px;color:#555;margin-top:2px;line-height:1.3}
.ber .paar{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:10px;break-inside:avoid}.ber .paar img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:4px;background:#eee;display:block}
.ber .paar .t{grid-column:1/3;font-weight:650;font-size:12px}
.ber .tag{display:inline-block;font-size:10px;font-weight:800;padding:1px 6px;border-radius:3px;background:#111;color:#fff;margin-right:4px}.ber .tag.n{background:#b49759;color:#111}
.ber .hin{background:#f6f2e8;border-left:3px solid #b49759;padding:8px 10px;margin:10px 0;font-size:12px}
.ber .sig{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:10px}.ber .sig img{height:60px;display:block}.ber .sig div{border-top:1px solid #999;padding-top:4px;font-size:11px;color:#555;margin-top:4px}
.ber .klein{font-size:10.5px;color:#777}.ber .ok{color:#1d7a46;font-weight:700}
.ber .lk-ber{display:grid;grid-template-columns:260px 1fr;gap:16px;align-items:start;break-inside:avoid}.ber .lk-skizze{width:100%;display:block}
.ber .lk-skizze .lk-z path{fill:#f3f3f3;stroke:#999;stroke-width:1.2}.ber .lk-skizze .lk-z.auff path{stroke:#111;stroke-dasharray:4 3;stroke-width:2}.ber .lk-skizze .lk-glas{fill:#e3ebf3;stroke:#ccc}.ber .lk-skizze .lk-rad{fill:#ddd;stroke:#bbb}
.ber .lk-skizze text{text-anchor:middle;dominant-baseline:central}.ber .lk-skizze .lk-b,.ber .lk-skizze .lk-n{fill:#777;font-size:8px}.ber .lk-skizze .lk-n.d{fill:#111;font-weight:600}.ber .lk-skizze .lk-v{fill:#111;font-size:11px;font-weight:800}.ber .lk-skizze .lk-v.s{font-size:8px}.ber .lk-skizze .lk-m{fill:#222;font-size:7.5px}
.ber .lk-leg{display:flex;flex-wrap:wrap;gap:3px 10px;font-size:10.5px;color:#555;margin:8px 0 4px}.ber .lk-leg i,.ber .lk-pkt{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:4px;vertical-align:-1px}
@media (max-width:600px){.ber .lk-ber{grid-template-columns:1fr}}
.ber .skizze-gross{max-width:340px}.ber .skizze-gross .zone{fill:#f3f3f3;stroke:#999}.ber .skizze-gross .glas{fill:#e3ebf3}.ber .skizze-gross .beschr{fill:#888}
.ber .schad{display:grid;grid-template-columns:340px 1fr;gap:16px;align-items:start}
@media(max-width:640px){.ber{padding:16px}.ber table{font-size:11.5px}.ber .schad{grid-template-columns:1fr}.ber .fotos{grid-template-columns:1fr 1fr}.ber .daten{grid-template-columns:1fr}}
.ber-knopf{position:sticky;top:0;z-index:5;display:flex;gap:8px;justify-content:center;padding:calc(10px + var(--safe-t)) 10px 10px;margin:-14px calc(-1 * var(--rand-r)) 0 calc(-1 * var(--rand-l));background:#0b0b0c;border-bottom:1px solid #2a2a2e}
@media print{.ber-knopf{display:none!important}body{background:#fff!important;padding:0!important}.ber{padding:0;max-width:none}@page{margin:14mm}}
</style>`;

function seiteBericht(id, art) {
  const a = S.auftraege[id]; if (!a) return { html: `<div class="leer">Nicht gefunden.</div>` };
  const html = art === "angebot" ? berichtAngebot(a) : berichtZustand(a, art === "intern");
  return { html: `${BERICHT_CSS}<div class="ber-knopf"><button class="btn sm" data-go="#/a/${id}">‹ Zurück</button><button class="btn sm pri" data-act="drucken" id="druckK" disabled>Fotos werden vorbereitet …</button></div>${html}`,
    nach: async r => {
      // Fotos in Druckqualität (1400 px) statt der riesigen Originale – 3 gleichzeitig, mit Fortschritt
      const l = $$("img[data-bmid]", r); let fertig = 0; const k = $("#druckK");
      const eins = async img => { const m = S.medien[img.dataset.bmid];
        try { if (!m) return; if (urlCache.has("b" + m.id)) { img.src = urlCache.get("b" + m.id); return; }
          let u; if (m.video) u = await thumbUrl(m.id); else { const b = await origBlob(m.id); u = !b ? await thumbUrl(m.id) : URL.createObjectURL(/png/.test(m.typ) ? b : (await verkleinert(b, 1400, .85)).blob); }
          urlCache.set("b" + m.id, u); img.src = u; } catch (e) { img.alt = "Bild fehlt"; }
        finally { fertig++; if (k && k.isConnected) k.textContent = fertig < l.length ? `Fotos ${fertig}/${l.length} …` : "Drucken / als PDF sichern"; } };
      const reihe = [...l]; await Promise.all([0, 1, 2].map(async () => { while (reihe.length) await eins(reihe.shift()); }));
      if (k && k.isConnected) { k.disabled = false; k.textContent = "Drucken / als PDF sichern"; }
    } };
}
ACT.drucken = () => { const t = document.title; const a = aktA() || S.auftraege[S.route.id]; document.title = dateiName(`${S.route.art === "angebot" ? "Angebot" : "Zustandsbericht"}_${a?.nr}_${fzVon(a).kennzeichen || ""}`); print(); setTimeout(() => document.title = t, 1000); };
function berKopf(titel, unter) {
  return `<div class="kopf"><div><img src="img/logo-quer.png" alt="JD Brüder"></div><div class="firma"><b>${esc(K.firma.name)}</b><br>${esc(K.firma.zeile)}<br>Tel. ${esc(K.firma.tel)} · ${esc(K.firma.mail)}<br>${esc(K.firma.web)}</div></div><h1>${titel}</h1><div class="klein">${unter}</div>`;
}
function berFz(a) {
  const f = fzVon(a), k = kundeVon(a); const kl = einst().klassen.find(x => x.k === f.klasse);
  return `<div class="daten"><div><span>Kunde</span><b>${esc(kundeName(k))}</b></div><div><span>Fahrzeug</span><b>${esc(fzName(f))}</b></div><div><span>Kennzeichen</span><b>${esc(f.kennzeichen || "–")}</b></div><div><span>Farbe</span><b>${esc(f.farbe || "–")}</b></div><div><span>Baujahr</span><b>${esc(f.baujahr || "–")}</b></div><div><span>FIN</span><b>${esc(f.fin || "–")}</b></div><div><span>Klasse</span><b>${esc(kl?.name || "–")}</b></div><div><span>Auftrag</span><b>${esc(a.nr || "")}</b></div></div>`;
}
const bImg = (m, cap) => `<figure><img data-bmid="${m.id}" alt="">${cap ? `<figcaption>${cap}</figcaption>` : ""}</figure>`;
const beweis = m => `${fmtDT(m.aufgenommen || m.am)}${m.sha ? ` · SHA-256 ${m.sha.slice(0, 16)}…` : ""}`;

function berichtAngebot(a) {
  const k = kundeVon(a), p = preis(a), e = einst(), ang = a.angebot || {};
  return `<div class="ber">${berKopf(`Angebot ${esc(ang.nr || a.nr)}`, `vom ${fmtD(ang.am || Date.now())} · gültig bis ${fmtD(ang.gueltig || Date.now() + e.angebotTage * 864e5)}`)}
    <div style="margin:16px 0;display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap"><div>${esc(k.firma || "")}${k.firma ? "<br>" : ""}${esc([k.anrede, k.vorname, k.nachname].filter(Boolean).join(" "))}<br>${esc(k.strasse || "")}<br>${esc([k.plz, k.ort].filter(Boolean).join(" "))}</div>
    <div class="klein" style="text-align:right">Fahrzeug: <b>${esc(fzName(fzVon(a)))}</b>${fzVon(a).kennzeichen ? `<br>Kennzeichen: ${esc(fzVon(a).kennzeichen)}` : ""}${p.dauerH ? `<br>Dauer: ca. ${zahl(p.dauerH)} Std.` : ""}</div></div>
    <p>${k.nachname ? `Guten Tag ${esc([k.anrede, k.nachname].filter(Boolean).join(" "))}` : "Guten Tag"},<br>vielen Dank für Ihr Interesse. Gerne bieten wir Ihnen an:</p>
    <table><tr><th>Pos.</th><th>Leistung</th><th class="n">Menge</th><th class="n">Einzelpreis</th><th class="n">Gesamt</th></tr>
    ${p.pos.map((x, i) => `<tr><td>${i + 1}</td><td><b>${esc(x.name)}</b>${x.info ? `<div class="klein">${esc(x.info)}</div>` : ""}${(e.leistungen.find(l => l.nr && l.nr === x.nr) || {}).info ? `<div class="klein">${esc(e.leistungen.find(l => l.nr === x.nr).info)}</div>` : ""}</td><td class="n">${zahl(x.menge, 2)} ${x.einheit === "Stunde" ? "Std." : ""}</td><td class="n">${x.ab ? "ab " : ""}${euro(x.preis)}</td><td class="n">${euro(x.summe)}</td></tr>`).join("")}
    ${p.zuschlag ? `<tr><td></td><td>Zuschlag Fahrzeuggröße${p.klasse ? ` (${esc(p.klasse.name)})` : ""}</td><td class="n">1</td><td class="n">${euro(p.zuschlag)}</td><td class="n">${euro(p.zuschlag)}</td></tr>` : ""}
    ${p.rabattP ? `<tr><td></td><td>Rabatt ${zahl(p.rabattP)} %${a.referenz ? " – Aktion Referenzauto" : ""}</td><td></td><td></td><td class="n">− ${euro(p.rabatt)}</td></tr>` : ""}
    <tr class="summe"><td></td><td>Gesamtbetrag</td><td></td><td></td><td class="n">${euro(p.summe)}</td></tr>
    <tr><td></td><td class="klein">darin ${e.mwst} % MwSt.</td><td></td><td></td><td class="n klein">${euro(p.mwst)}</td></tr></table>
    ${p.ab ? `<div class="hin">Bei „ab“-Preisen hängt der Endpreis von Verschmutzung, Lackzustand und Fahrzeuggröße ab. Größere Abweichungen besprechen wir vorher mit Ihnen.</div>` : ""}
    ${a.referenz ? `<div class="hin">Aktion Referenzauto: Sie erhalten ${e.referenzProzent} % Rabatt. Dafür dürfen wir Fotos und Videos Ihres Fahrzeugs vorher und nachher auf unserer Website und in sozialen Medien zeigen – das Kennzeichen machen wir unkenntlich.</div>` : ""}
    <p>Bei der Annahme dokumentieren wir den Zustand Ihres Fahrzeugs mit Fotos – bei der Abholung erhalten Sie einen Bericht mit Vorher-/Nachher-Bildern.</p>
    <p>Wir freuen uns auf Ihren Auftrag!<br>Viele Grüße<br><b>Jonathan und David Apelt</b></p>
    <div class="klein" style="margin-top:24px;border-top:1px solid #ddd;padding-top:8px">${esc(K.firma.name)} · Inhaber ${esc(K.firma.inhaber)} · ${esc(K.firma.zeile)} · ${esc(K.firma.tel)} · ${esc(K.firma.web)}</div></div>`;
}

function berichtZustand(a, intern) {
  const e = einst(), n = a.annahme || {}, ab = a.abgabe || {}, ek = a.endkontrolle || {};
  const sch = schadenListe(a.id);
  const vor = e.vorherSatz.map(id => ({ id, d: fotoDef(id), v: medium1(a.id, "std", id, "vorher"), n: medium1(a.id, "std", id, "nachher") }));
  const paare = vergleichsPaare(a); const sigA = medium1(a.id, "sig", "annahme"), sigB = medium1(a.id, "sig", "abgabe");
  let h = `<div class="ber">${berKopf(`Fahrzeug-Zustandsbericht${intern ? " (intern)" : ""}`, `Aufbereitungsprotokoll ${esc(a.nr || "")} · erstellt ${fmtDT(Date.now())}`)}
    <h2>Fahrzeug</h2>${berFz(a)}
    <h2>Annahme</h2><div class="daten"><div><span>Datum</span><b>${fmtDT(n.am) || "–"}</b></div><div><span>Kilometerstand</span><b>${n.km != null ? zahl(n.km, 0) + " km" : "–"}</b></div><div><span>Tank / Akku</span><b>${tankText(n.tank)}</b></div><div><span>Schlüssel</span><b>${n.schluessel ?? "–"}</b></div><div><span>Fahrzeugschein</span><b>${n.schein == null ? "–" : n.schein ? "ja" : "nein"}</b></div><div><span>Warnleuchten</span><b>${esc(n.warn || "–")}</b></div><div><span>Gegenstände im Fahrzeug</span><b>${esc(n.wertsachen || "–")}</b></div><div><span>Angenommen von</span><b>${esc(n.von || "–")}</b></div></div>
    ${n.hinweise ? `<div class="hin"><b>Hinweise des Kunden:</b> ${esc(n.hinweise)}</div>` : ""}
    ${lackBericht(a)}
    <h2>Schadensbild</h2>${sch.length ? `<div class="schad"><div>${skizzeGross("aussen", sch.filter(s => s.ansicht !== "innen").map(s => ({ id: s.id, x: s.x, y: s.y, nr: s.nr, cls: SCH_FARBE[s.phase] || "" })))}${sch.some(s => s.ansicht === "innen") ? skizzeGross("innen", sch.filter(s => s.ansicht === "innen").map(s => ({ id: s.id, x: s.x, y: s.y, nr: s.nr, cls: SCH_FARBE[s.phase] || "" }))) : ""}</div>
      <table><tr><th>Nr.</th><th>Stelle / Art</th><th>festgestellt</th></tr>${sch.map(s => `<tr><td><b>${s.nr}</b></td><td><b>${esc(s.zone)}</b> – ${esc(s.art || "")}${s.schwere ? ` (${esc(s.schwere)})` : ""}${s.notiz ? `<div class="klein">${esc(s.notiz)}</div>` : ""}</td><td class="klein">${s.phase === "annahme" ? "<b>bei Annahme vorhanden</b>" : s.phase === "arbeit" ? "während der Arbeit" : "bei Abgabe"}<br>${fmtDT(s.am)}</td></tr>`).join("")}</table></div>
      <div class="fotos" style="margin-top:10px">${sch.flatMap(s => medienVon(a.id, { satz: "schaden", slot: s.id }).map(m => bImg(m, `Schaden ${s.nr} · ${esc(s.zone)}<br>${beweis(m)}`))).join("")}</div>`
      : `<p>Bei der Annahme wurden keine Schäden festgestellt.</p>`}
    <div class="hin">Alle Fotos wurden bei uns mit Zeitstempel aufgenommen und unverändert gespeichert. Die Prüfsumme (SHA-256) belegt, dass eine Originaldatei nicht nachträglich verändert wurde.</div>
    <h2>Zustand bei Annahme</h2><div class="fotos">${vor.filter(x => x.v).map(x => bImg(x.v, `${esc(x.d.name)}${x.v.video ? " (Video)" : ""} · ${fmtDT(x.v.aufgenommen || x.v.am)}`)).join("") || `<p class="klein">Keine Vorher-Fotos.</p>`}</div>
    <h2>Durchgeführte Arbeiten</h2><table><tr><th>Arbeitsschritt</th><th>Status</th>${intern ? `<th class="n">Zeit</th><th class="n">Material</th>` : ""}</tr>${(a.schritte || []).map(s => { const zs = zeitenVon(a.id).filter(z => z.schrittId === s.id); const mt = materialVon(a.id).filter(m => m.schrittId === s.id); return `<tr><td>${esc(s.name)}${s.notiz ? `<div class="klein">${esc(s.notiz)}</div>` : ""}${intern && mt.length ? `<div class="klein">${mt.map(m => `${esc(m.name)} ${zahl(m.menge, 2)} ${esc(m.einheit)}`).join(", ")}</div>` : ""}</td><td>${s.status === "fertig" ? '<span class="ok">✓ erledigt</span>' : "offen"}</td>${intern ? `<td class="n">${fmtStd(summeZ(zs))}</td><td class="n">${euro(matKosten(mt))}</td>` : ""}</tr>`; }).join("")}</table>
    ${paare.length ? `<h2>Vorher / Nachher</h2>${paare.map(p => `<div class="paar"><div class="t">${esc(p.t)}${p.gr !== "Fahrzeug" ? ` <span class="klein">· ${esc(p.gr)}</span>` : ""}</div><figure style="margin:0"><img data-bmid="${p.v.id}"><figcaption><span class="tag">VORHER</span>${fmtDT(p.v.aufgenommen || p.v.am)}</figcaption></figure><figure style="margin:0"><img data-bmid="${p.n.id}"><figcaption><span class="tag n">NACHHER</span>${fmtDT(p.n.aufgenommen || p.n.am)}</figcaption></figure></div>`).join("")}` : ""}
    ${ek.am ? `<h2>Endkontrolle</h2><table>${e.endkontrolle.map((t, i) => `<tr><td>${(ek.checks || {})[i] ? '<span class="ok">✓</span>' : "–"}</td><td>${esc(t)}</td></tr>`).join("")}</table><div class="klein">geprüft am ${fmtDT(ek.am)} von ${esc(ek.von || "")}${ek.notiz ? " · " + esc(ek.notiz) : ""}</div>` : ""}
    <h2>Übergabe</h2><div class="daten"><div><span>Datum</span><b>${fmtDT(ab.am) || "–"}</b></div><div><span>Kilometerstand</span><b>${ab.km != null ? zahl(ab.km, 0) + " km" : "–"}</b></div><div><span>Übergeben von</span><b>${esc(ab.von || "–")}</b></div><div><span>Abgeholt von</span><b>${esc(ab.wer || ab.sigName || "–")}</b></div></div>
    ${ab.notiz ? `<div class="hin">${esc(ab.notiz)}</div>` : ""}
    ${ab.pflege || !intern ? `<div class="hin">${esc(e.pflege)}</div>` : ""}
    <div class="sig"><div style="border:0">${sigA ? `<img data-bmid="${sigA.id}">` : `<div style="height:60px"></div>`}<div>Kunde bei Annahme${n.sigName ? ": " + esc(n.sigName) : ""}${sigA ? " · " + fmtDT(sigA.am) : ""}</div></div><div style="border:0">${sigB ? `<img data-bmid="${sigB.id}">` : `<div style="height:60px"></div>`}<div>Kunde bei Übergabe${ab.sigName ? ": " + esc(ab.sigName) : ""}${sigB ? " · " + fmtDT(sigB.am) : ""}</div></div></div>`;
  if (intern) { const nk = nachkalk(a); h += `<h2>Nachkalkulation</h2><table><tr><td>Umsatz netto</td><td class="n">${euro(nk.p.netto)}</td></tr><tr><td>Arbeitszeit</td><td class="n">${zahl(nk.h)} h${nk.sollH ? ` (geplant ${zahl(nk.sollH)} h)` : ""}</td></tr><tr><td>Material</td><td class="n">${euro(nk.mat)}</td></tr><tr><td>Arbeit intern</td><td class="n">${euro(nk.lohn)}</td></tr><tr class="summe"><td>Deckungsbeitrag</td><td class="n">${euro(nk.db)}</td></tr><tr><td>erwirtschaftet je Std.</td><td class="n">${euro(nk.satz)}</td></tr></table>
    <table style="margin-top:8px"><tr><th>Person</th><th class="n">Zeit</th></tr>${Object.entries(nk.proPerson).map(([p, ms]) => `<tr><td>${esc(p)}</td><td class="n">${fmtStd(ms)}</td></tr>`).join("")}</table>`; }
  return h + `<div class="klein" style="margin-top:24px;border-top:1px solid #ddd;padding-top:8px">${esc(K.firma.name)} · ${esc(K.firma.zeile)} · ${esc(K.firma.tel)} · ${esc(K.firma.web)}</div></div>`;
}

/* ---------- Auswertung: Zeiten, Material, Preise besser kalkulieren ---------- */
function seiteAuswertung() {
  if (!istChef()) return { html: `<div class="leer">Nur für die Chefs.</div>` };
  const e = einst(); const zr = S.azr || "jahr", kl = S.akl || "";
  const grenze = zr === "90" ? Date.now() - 90 * 864e5 : zr === "jahr" ? new Date(new Date().getFullYear(), 0, 1).getTime() : 0;
  const fertig = auftragListe().filter(a => ["fertig", "uebergeben"].includes(a.status) && (a.abgabe?.am || a.endkontrolle?.am || a.erstellt) >= grenze && (!kl || fzVon(a).klasse === kl));
  const nk = fertig.map(a => ({ a, n: nachkalk(a) }));
  const umsatz = nk.reduce((s, x) => s + x.n.p.netto, 0), h = nk.reduce((s, x) => s + x.n.h, 0), mat = nk.reduce((s, x) => s + x.n.mat, 0);
  const alle = auftragListe().filter(a => (a.erstellt || 0) >= grenze);
  const angebote = alle.filter(a => a.angebot), zus = alle.filter(a => a.zusage), abg = alle.filter(a => a.status === "abgelehnt");
  // je Arbeitsschritt
  const ps = {}; nk.forEach(({ a, n }) => n.proSchritt.forEach(s => { if (!s.ms) return; const o = ps[s.k] || (ps[s.k] = { name: s.name, l: [], mat: 0 }); o.l.push(s.ms); o.mat += s.mat; }));
  const psL = Object.values(ps).map(o => ({ ...o, avg: o.l.reduce((x, y) => x + y, 0) / o.l.length, min: Math.min(...o.l), max: Math.max(...o.l) })).sort((x, y) => y.avg - x.avg);
  const maxS = Math.max(1, ...psL.map(x => x.avg));
  // je Leistung (Paket)
  const pl = {}; nk.forEach(({ a, n }) => (a.pos || []).filter(p => p.gruppe === "pakete" || p.gruppe === "lack" || p.gruppe === "ppf" || p.gruppe === "folie").slice(0, 1).forEach(p => { const k = p.nr || p.name; const o = pl[k] || (pl[k] = { name: p.name, preis: nn(p.preis), soll: p.dauerH || 0, l: [] }); o.l.push(n); }));
  const plL = Object.values(pl).map(o => { const avg = f => o.l.reduce((s, x) => s + f(x), 0) / o.l.length; const hh = avg(x => x.h), mm = avg(x => x.mat), net = avg(x => x.p.netto); const empf = (hh * e.zielSatz + mm) * (1 + e.mwst / 100); return { ...o, n: o.l.length, h: hh, mat: mm, net, satz: hh ? (net - mm) / hh : 0, empf }; }).sort((x, y) => y.n - x.n);
  // Absagegründe
  const gruende = {}; abg.forEach(a => { const g = (a.abgelehnt?.grund || "ohne Angabe").trim() || "ohne Angabe"; gruende[g] = (gruende[g] || 0) + 1; });
  const html = `<h1>Auswertung</h1>
    <div class="wahl" style="margin-bottom:8px">${[["90", "90 Tage"], ["jahr", "Dieses Jahr"], ["alle", "Alles"]].map(([v, t]) => `<button data-act="azr" data-v="${v}" class="${zr === v ? "an" : ""}">${t}</button>`).join("")}</div>
    <div class="wahl" style="margin-bottom:12px"><button data-act="akl" data-v="" class="${!kl ? "an" : ""}" style="min-width:auto">alle Klassen</button>${e.klassen.map(k => `<button data-act="akl" data-v="${k.k}" class="${kl === k.k ? "an" : ""}" style="min-width:auto">${esc(k.name)}</button>`).join("")}</div>
    <div class="kpis"><div class="kpi"><div class="w">${nk.length}</div><div class="l">fertige Aufträge</div></div><div class="kpi"><div class="w">${euro0(Math.round(umsatz))}</div><div class="l">Umsatz netto</div></div><div class="kpi"><div class="w">${zahl(h)} h</div><div class="l">Arbeitszeit gestoppt</div></div>
      <div class="kpi"><div class="w ${h && (umsatz - mat) / h < e.zielSatz ? "bad-t" : ""}">${h ? euro0(Math.round((umsatz - mat) / h)) : "–"}</div><div class="l">netto je Std. nach Material<br>(Ziel ${euro0(e.zielSatz)})</div></div><div class="kpi"><div class="w">${euro0(Math.round(mat))}</div><div class="l">Material${umsatz ? ` (${zahl(mat / umsatz * 100)} %)` : ""}</div></div>
      <div class="kpi"><div class="w">${angebote.length ? zahl(zus.length / angebote.length * 100, 0) + " %" : "–"}</div><div class="l">Angebote angenommen (${zus.length}/${angebote.length})</div></div></div>
    ${!nk.length ? `<div class="hinweis">Sobald die ersten Aufträge mit Stoppuhr fertig sind, siehst du hier, wie lange jeder Schritt wirklich dauert, was er an Material kostet und welcher Preis sich lohnt.</div>` : ""}
    ${plL.length ? `<div class="card"><h3>Lohnt sich der Preis? (je Leistung)</h3><div class="small mute" style="margin-bottom:6px">Empfehlung = Ø Ist-Stunden × Ziel ${euro0(e.zielSatz)}/h + Ø Material, inkl. MwSt.</div><div style="overflow-x:auto"><table class="t"><tr><th>Leistung</th><th class="n">Aufträge</th><th class="n">Ø Zeit</th><th class="n">Plan</th><th class="n">Ø Mat.</th><th class="n">€/h</th><th class="n">Preis</th><th class="n">Empf.</th></tr>
      ${plL.map(o => `<tr><td>${esc(o.name)}</td><td class="n">${o.n}</td><td class="n">${zahl(o.h)} h</td><td class="n">${o.soll ? zahl(o.soll) + " h" : "–"}</td><td class="n">${euro0(Math.round(o.mat))}</td><td class="n ${o.satz < e.zielSatz ? "bad-t" : "ok-t"}">${euro0(Math.round(o.satz))}</td><td class="n">${euro0(o.preis)}</td><td class="n"><b class="${o.empf > o.preis * 1.05 ? "warn-t" : ""}">${euro0(Math.round(o.empf / 5) * 5)}</b></td></tr>`).join("")}</table></div></div>` : ""}
    ${psL.length ? `<div class="card"><h3>Ø Dauer je Arbeitsschritt</h3>${psL.map(o => `<div class="bal"><span>${esc(o.name)}<div class="tiny mute">${o.l.length}× · ${fmtStd(o.min)}–${fmtStd(o.max)}${o.mat ? ` · Ø Mat. ${euro(o.mat / o.l.length)}` : ""}</div></span><div class="spur"><i style="width:${o.avg / maxS * 100}%"></i></div><span class="num small">${fmtStd(o.avg)}</span></div>`).join("")}</div>` : ""}
    ${nk.length ? `<div class="card"><h3>Aufträge: Plan gegen Ist</h3><div style="overflow-x:auto"><table class="t"><tr><th>Auftrag</th><th class="n">netto</th><th class="n">Plan</th><th class="n">Ist</th><th class="n">€/h</th></tr>${nk.sort((x, y) => (y.a.abgabe?.am || 0) - (x.a.abgabe?.am || 0)).map(({ a, n }) => `<tr style="cursor:pointer" data-go="#/a/${a.id}/kalkulation"><td>${esc(auftragTitel(a))}<div class="tiny mute">${esc((a.pos || []).map(p => p.name).join(" + "))}</div></td><td class="n">${euro0(Math.round(n.p.netto))}</td><td class="n">${n.sollH ? zahl(n.sollH) + " h" : "–"}</td><td class="n ${n.abw > .15 ? "bad-t" : ""}">${zahl(n.h)} h</td><td class="n ${n.satz < e.zielSatz ? "bad-t" : ""}">${n.h ? euro0(Math.round(n.satz)) : "–"}</td></tr>`).join("")}</table></div>
      <button class="btn sm" style="margin-top:10px" data-act="csv">Als Tabelle (CSV) herunterladen</button></div>` : ""}
    ${abg.length ? `<div class="card"><h3>Warum abgelehnt?</h3>${Object.entries(gruende).sort((x, y) => y[1] - x[1]).map(([g, c]) => `<div class="row between small" style="padding:3px 0"><span>${esc(g)}</span><b>${c}</b></div>`).join("")}</div>` : ""}`;
  return { html };
}
ACT.azr = el => { S.azr = el.dataset.v; render(true); };
ACT.akl = el => { S.akl = el.dataset.v; render(true); };
ACT.csv = () => {
  const zeilen = [["Auftrag", "Datum", "Fahrzeug", "Klasse", "Leistungen", "Umsatz netto", "Plan h", "Ist h", "Material", "Arbeit intern", "Deckungsbeitrag", "€ je h"]];
  auftragListe().filter(a => ["fertig", "uebergeben"].includes(a.status)).forEach(a => { const n = nachkalk(a); zeilen.push([a.nr, fmtD(a.abgabe?.am || a.erstellt), auftragTitel(a), fzVon(a).klasse || "", (a.pos || []).map(p => p.name).join(" + "), n.p.netto, n.sollH, n.h, n.mat, n.lohn, n.db, n.satz].map(x => typeof x === "number" ? x.toFixed(2).replace(".", ",") : x)); });
  const csv = "﻿" + zeilen.map(z => z.map(x => `"${String(x ?? "").replace(/"/g, '""')}"`).join(";")).join("\r\n");
  herunterladen(new Blob([csv], { type: "text/csv" }), `jd-aufbereitung-auswertung_${tagKey(Date.now())}.csv`);
};
