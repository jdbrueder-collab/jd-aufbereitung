/* JD Aufbereitung – Reel: Videos und Fotos eines Auftrags direkt im Handy zu einem Hochformat-Video (9:16) für Instagram schneiden */
const REEL_FPS = 30;
const REEL_SCHRIFT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif';

function reelText(a, m) {
  if (m.satz === "schritt") return schrittVon(a, m.slot.split("#")[0])?.name || m.label || "";
  if (m.satz === "std" || m.satz === "erst") return m.seite === "nachher" ? "Nachher" : "Vorher";
  return m.label && m.label !== "Weiteres" ? m.label : "";
}
// Reihenfolge: Erstaufnahme/Vorher → Arbeitsschritte (in Schritt-Reihenfolge) → Weitere → Nachher
function reelQuellen(a) {
  const si = id => { const i = (a.schritte || []).findIndex(s => s.id === id); return i < 0 ? 99 : i; };
  const rang = m => m.satz === "erst" ? [0, 0, 0] : m.satz === "std" ? (m.seite === "nachher" ? [4, 0, 0] : [1, 0, 0]) : m.satz === "schritt" ? [2, si(m.slot.split("#")[0]), m.seite === "nachher" ? 1 : 0] : [3, 0, 0];
  return medienVon(a.id).filter(m => !["sig", "reel", "schaden"].includes(m.satz)).sort((x, y) => {
    const r = rang(x), q = rang(y); for (let i = 0; i < 3; i++) if (r[i] !== q[i]) return r[i] - q[i];
    return (x.aufgenommen || x.am) - (y.aufgenommen || y.am);
  });
}
function reelPlan(a) {
  const q = reelQuellen(a); const vids = q.some(m => m.video);
  const items = q.map(m => ({ mid: m.id, an: vids ? !!m.video : m.satz === "std", text: reelText(a, m), ab: 0, dauer: 0 }));
  const std = { items, laenge: 3, text: true, wischer: vergleichsPaare(a).length ? 0 : -1, wpos: "ende", ende: true, hd: true };
  const alt = a.reel; if (!alt) return std;
  const da = new Set(items.map(i => i.mid)); const neu = (alt.items || []).filter(i => da.has(i.mid)); const drin = new Set(neu.map(i => i.mid));
  items.forEach(i => { if (!drin.has(i.mid)) neu.push(i); });
  return { ...std, ...alt, items: neu };
}
function reelDauer(P, i, m) {
  const d = i.dauer > 0 ? i.dauer : P.laenge;
  return m.video ? Math.max(.5, Math.min(d, (m.dauer || d) - (i.ab || 0))) : d;
}
function reelGesamt(a, P) {
  let s = 0; for (const i of P.items) { const m = S.medien[i.mid]; if (i.an && m) s += reelDauer(P, i, m); }
  if (P.wischer >= 0 && vergleichsPaare(a)[P.wischer]) s += 4; if (P.ende) s += 2.5; return s;
}
const reelZahl = v => Math.max(0, parseFloat(String(v).replace(",", ".")) || 0);

ACT.reel = () => reelDialog(aktA());
function reelDialog(a) {
  const P = reelPlan(a); const paare = vergleichsPaare(a); const abbruch = { an: false };
  const d = dialog(`<h2>Reel für Instagram</h2><div class="small mute">Die App schneidet aus den ausgewählten Videos und Fotos ein Hochformat-Video (9:16) mit Beschriftung und eurem Logo am Ende.</div><div id="reelBox"></div>`, { breit: true, onClose: () => { abbruch.an = true; } });
  const box = d.querySelector("#reelBox");
  const summe = () => { const e = box.querySelector("#reelSumme"); if (e) e.textContent = `${P.items.filter(i => i.an).length} ausgewählt · ca. ${Math.round(reelGesamt(a, P))} Sekunden`; };
  const zeichnen = () => {
    box.innerHTML = `<div class="card" style="margin:12px 0">
      <label class="f" style="margin-top:0">Länge je Clip</label><div class="wahl">${[2, 3, 4, 6].map(s => `<button data-o="laenge" data-v="${s}" class="${P.laenge === s ? "an" : ""}">${s} Sek.</button>`).join("")}</div>
      ${paare.length ? `<label class="f">Vorher/Nachher-Wischer</label><select class="i" data-o="wischer"><option value="-1">ohne</option>${paare.map((p, k) => `<option value="${k}" ${P.wischer === k ? "selected" : ""}>${esc(p.gr === "Fahrzeug" ? p.t : p.gr + " – " + p.t)}</option>`).join("")}</select>
        ${P.wischer >= 0 ? `<div class="wahl" style="margin-top:6px">${[["anfang", "Am Anfang"], ["ende", "Am Ende"]].map(([v, n]) => `<button data-o="wpos" data-v="${v}" class="${P.wpos === v ? "an" : ""}">${n}</button>`).join("")}</div>` : ""}` : ""}
      <div style="margin-top:12px;display:grid;gap:8px">
        <label class="row nowrap" style="gap:10px"><input type="checkbox" data-o="text" ${P.text ? "checked" : ""}><span class="small">Beschriftung einblenden (z. B. „Sitze / Polster reinigen“)</span></label>
        <label class="row nowrap" style="gap:10px"><input type="checkbox" data-o="ende" ${P.ende ? "checked" : ""}><span class="small">Schlussbild mit Logo</span></label>
        <label class="row nowrap" style="gap:10px"><input type="checkbox" data-o="hd" ${P.hd ? "checked" : ""}><span class="small">Volle Qualität (1080 × 1920). Aus = schneller und kleiner</span></label>
      </div></div>
      <div class="row between" style="margin:4px 0"><b class="small" id="reelSumme"></b><span class="row"><button class="btn sm" data-r="alle">Alle</button><button class="btn sm" data-r="keine">Keine</button></span></div>
      ${P.items.length ? P.items.map((i, k) => { const m = S.medien[i.mid]; if (!m) return ""; return `<div class="reel-z ${i.an ? "" : "aus"}" data-i="${k}">
        <input type="checkbox" data-r="an" ${i.an ? "checked" : ""} aria-label="Im Reel">
        <div class="ava"><img data-mid="${m.id}" alt="">${m.video ? '<span class="vid">▶</span>' : ""}</div>
        <div class="grow" style="min-width:0"><input class="i" data-r="text" value="${esc(i.text || "")}" placeholder="ohne Text" style="min-height:36px;padding:6px 9px">
          <div class="tiny mute reel-zahlen">${m.video ? `<span>ab <input class="i mini" data-r="ab" inputmode="decimal" value="${i.ab ? zahl(i.ab) : ""}" placeholder="0"> s</span>` : ""}<span>Länge <input class="i mini" data-r="dauer" inputmode="decimal" value="${i.dauer ? zahl(i.dauer) : ""}" placeholder="${P.laenge}"> s</span><span>${m.video ? `Video ${zahl(m.dauer || 0)} s` : "Foto"}</span></div></div>
        <div class="reel-pf"><button class="btn sm" data-r="hoch" aria-label="nach oben">↑</button><button class="btn sm" data-r="runter" aria-label="nach unten">↓</button></div></div>`; }).join("")
        : `<div class="hinweis">Zu diesem Auftrag gibt es noch keine Videos oder Fotos. Videos nimmst du im Reiter Arbeit bei jedem Schritt mit „🎬 Video“ auf.</div>`}
      <div class="tiny mute" style="margin:10px 0">Tipp: Musik am besten danach in Instagram dazunehmen, das Reel hat keinen Ton. Während des Schneidens die App offen lassen und das Handy nicht sperren, das dauert so lange wie das Reel selbst.</div>
      <button class="btn pri block big" data-r="los" ${P.items.some(i => i.an) || (P.wischer >= 0) ? "" : "disabled"}>🎬 Reel erstellen</button>`;
    bilderNachladen(box); summe();
  };
  box.addEventListener("input", ev => {
    const el = ev.target, z = el.closest("[data-i]"); if (!z) return; const it = P.items[+z.dataset.i];
    if (el.dataset.r === "text") it.text = el.value; if (el.dataset.r === "ab") it.ab = reelZahl(el.value); if (el.dataset.r === "dauer") it.dauer = reelZahl(el.value); summe();
  });
  box.addEventListener("change", ev => {
    const el = ev.target, z = el.closest("[data-i]");
    if (z && el.dataset.r === "an") { P.items[+z.dataset.i].an = el.checked; z.classList.toggle("aus", !el.checked); summe(); box.querySelector('[data-r="los"]').disabled = !P.items.some(i => i.an) && P.wischer < 0; return; }
    const o = el.dataset.o; if (!o) return;
    if (el.type === "checkbox") P[o] = el.checked; else { P[o] = +el.value; zeichnen(); } summe();
  });
  box.addEventListener("click", ev => {
    const b = ev.target.closest("button"); if (!b) return;
    if (b.dataset.o === "laenge") { P.laenge = +b.dataset.v; zeichnen(); }
    if (b.dataset.o === "wpos") { P.wpos = b.dataset.v; zeichnen(); }
    if (b.dataset.r === "alle" || b.dataset.r === "keine") { P.items.forEach(i => i.an = b.dataset.r === "alle"); zeichnen(); }
    const z = b.closest("[data-i]");
    if (z && (b.dataset.r === "hoch" || b.dataset.r === "runter")) { const i = +z.dataset.i, j = i + (b.dataset.r === "hoch" ? -1 : 1); if (j < 0 || j >= P.items.length) return; [P.items[i], P.items[j]] = [P.items[j], P.items[i]]; zeichnen(); }
    if (b.dataset.r === "los") los();
  });
  async function los() {
    aendern("auftraege", a.id, { reel: { ...P } }, { still: true });
    box.innerHTML = `<canvas class="reel-cv"></canvas><div class="center small" id="reelStand">Bereite vor …</div><div class="reel-spur"><i id="reelBalken" style="width:0"></i></div>
      <div class="tiny mute center">App offen lassen, Handy nicht sperren.</div><button class="btn block" style="margin-top:12px" data-r="stopp">Abbrechen</button>`;
    box.querySelector('[data-r="stopp"]').onclick = () => { abbruch.an = true; };
    const cv = box.querySelector("canvas"), stand = box.querySelector("#reelStand"), balken = box.querySelector("#reelBalken");
    try {
      const { blob, fehlt } = await reelRendern(a, P, cv, (s, g) => { stand.textContent = `Schneide … ${Math.floor(s)} von ${Math.round(g)} Sekunden`; balken.style.width = Math.min(100, s / g * 100) + "%"; }, abbruch);
      stand.textContent = "Speichere …";
      const f = fzVon(a); const ext = /mp4/.test(blob.type) ? ".mp4" : ".webm";
      const datei = new File([blob], dateiName(`Reel_${f.kennzeichen || a.nr}_${fzName(f)}_${tagKey(Date.now())}`) + ext, { type: blob.type });
      await mediumSpeichern(datei, { auftragId: a.id, satz: "reel", slot: "reel", label: "Instagram-Reel" });
      const u = URL.createObjectURL(blob);
      box.innerHTML = `<video class="reel-cv" src="${u}" controls playsinline autoplay muted loop></video>
        ${fehlt ? `<div class="hinweis warn">${fehlt} Datei${fehlt > 1 ? "en lagen" : " lag"} nicht auf diesem Gerät und ${fehlt > 1 ? "fehlen" : "fehlt"} im Reel.</div>` : ""}
        <div class="small mute center" style="margin:6px 0 12px">Gespeichert im Auftrag unter Medien → Instagram-Reels.</div>
        <div class="grid2"><button class="btn pri" data-r="teilen">Teilen / in Fotos sichern</button><button class="btn" data-r="nochmal">Ändern</button></div>`;
      box.querySelector('[data-r="teilen"]').onclick = () => teilenOderLaden([datei]);
      box.querySelector('[data-r="nochmal"]').onclick = () => { URL.revokeObjectURL(u); zeichnen(); };
      toast("✓ Reel fertig");
    } catch (e) {
      if (e.message !== "abgebrochen") console.error(e); if (!d.isConnected) return;
      toast(e.message === "abgebrochen" ? "Abgebrochen" : e.message || String(e), 5000); zeichnen();
    }
  }
  zeichnen();
}

async function reelRendern(a, P, cv, info, abbruch) {
  if (!window.MediaRecorder || !cv.captureStream) throw new Error("Dieser Browser kann keine Videos erstellen. Bitte Safari (ab iOS 15) oder Chrome nehmen.");
  const W = P.hd ? 1080 : 720, H = Math.round(W * 16 / 9); cv.width = W; cv.height = H;
  const c = cv.getContext("2d");
  // Abschnitte zusammenstellen
  const segs = [];
  for (const i of P.items) { const m = S.medien[i.mid]; if (!i.an || !m) continue; segs.push({ art: m.video ? "video" : "bild", m, ab: m.video ? i.ab || 0 : 0, dauer: reelDauer(P, i, m), text: P.text ? (i.text || "").trim() : "" }); }
  const pw = vergleichsPaare(a)[P.wischer];
  if (pw) { const w = { art: "wischer", v: pw.v, n: pw.n, dauer: 4, text: P.text ? "Vorher / Nachher" : "" }; if (P.wpos === "anfang") segs.unshift(w); else segs.push(w); }
  if (P.ende) segs.push({ art: "ende", dauer: 2.5 });
  if (!segs.some(s => s.art !== "ende")) throw new Error("Bitte mindestens ein Video oder Foto auswählen.");

  const versteck = document.createElement("div"); versteck.style.cssText = "position:fixed;left:0;top:0;width:2px;height:2px;overflow:hidden;opacity:.01;pointer-events:none;z-index:-1";
  document.body.appendChild(versteck);
  const logo = await bildLaden("img/logo-quer.png").catch(() => null);
  const mitFrist = (p, ms, text) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(text)), ms))]);
  async function bildVon(mid) { const b = await origBlob(mid); if (!b) return null; const r = await verkleinert(b, 2400, .92); const bm = await bitmap(r.blob); return { bm, w: bm.width, h: bm.height }; }
  async function vorbereiten(s) {
    try {
      if (s.art === "video") {
        const b = await origBlob(s.m.id); if (!b) return { fehlt: true };
        const u = URL.createObjectURL(b); const v = document.createElement("video");
        v.muted = true; v.defaultMuted = true; v.playsInline = true; v.setAttribute("playsinline", ""); v.setAttribute("muted", ""); v.preload = "auto"; v.src = u; versteck.appendChild(v);
        const weg = () => { v.pause(); v.removeAttribute("src"); v.load(); v.remove(); URL.revokeObjectURL(u); };
        try {
          await mitFrist(new Promise((res, rej) => { if (v.readyState >= 1) return res(); v.onloadedmetadata = res; v.onerror = () => rej(new Error("Video lässt sich nicht öffnen")); }), 20000, "Video lädt zu lange");
          if (s.ab > 0) { v.currentTime = Math.min(s.ab, Math.max(0, (v.duration || s.ab) - .3)); await mitFrist(new Promise(r => { v.onseeked = r; }), 8000, "Video springt nicht").catch(() => {}); }
          if (v.readyState < 2) await mitFrist(new Promise(r => { v.onloadeddata = r; v.oncanplay = r; }), 8000, "").catch(() => {});
        } catch (e) { weg(); throw e; }
        return { v, w: v.videoWidth, h: v.videoHeight, weg };
      }
      if (s.art === "bild") { const r = await bildVon(s.m.id); return r ? { ...r, weg: () => r.bm.close?.() } : { fehlt: true }; }
      if (s.art === "wischer") { const [v, n] = await Promise.all([bildVon(s.v.id), bildVon(s.n.id)]); if (!v || !n) return { fehlt: true }; return { v, n, weg: () => { v.bm.close?.(); n.bm.close?.(); } }; }
    } catch (e) { console.warn(e); return { fehlt: true }; }
    return {};
  }
  const merk = p => { p.bereit = false; p.then(() => { p.bereit = true; }); return p; };

  // Zeichnen
  const klein = document.createElement("canvas"); klein.width = 18; klein.height = 32; const kc = klein.getContext("2d");
  function flaeche(src, sw, sh, zoom = 1) {
    if (!sw || !sh) return { y0: 0, y1: H };
    if (sw / sh <= .8) { const s = Math.max(W / sw, H / sh) * zoom; c.drawImage(src, (W - sw * s) / 2, (H - sh * s) / 2, sw * s, sh * s); return { y0: 0, y1: H }; }
    // Querformat: unscharfer Hintergrund aus dem Bild selbst, Bild in voller Breite darüber
    const s0 = Math.max(18 / sw, 32 / sh); kc.drawImage(src, (18 - sw * s0) / 2, (32 - sh * s0) / 2, sw * s0, sh * s0);
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.drawImage(klein, -W * .1, -H * .1, W * 1.2, H * 1.2);
    c.fillStyle = "rgba(0,0,0,.5)"; c.fillRect(0, 0, W, H);
    const bh = sh * W / sw, y = (H - bh) / 2, s = W / sw * zoom;
    c.save(); c.beginPath(); c.rect(0, y, W, bh); c.clip(); c.drawImage(src, (W - sw * s) / 2, y + (bh - sh * s) / 2, sw * s, sh * s); c.restore();
    return { y0: y, y1: y + bh };
  }
  function zeilen(t, max) { const w = t.split(/\s+/), z = []; let l = ""; for (const x of w) { const n = l ? l + " " + x : x; if (c.measureText(n).width > max && l) { z.push(l); l = x; } else l = n; } if (l) z.push(l); return z; }
  function schrift(t, al) {
    if (!t) return; const fs = Math.round(W * .07); c.save(); c.globalAlpha = al;
    c.font = `800 ${fs}px ${REEL_SCHRIFT}`; c.textAlign = "center"; c.textBaseline = "middle";
    const z = zeilen(t, W * .84).slice(0, 3); const y0 = H * .17 + (1 - al) * fs * .4;
    c.shadowColor = "rgba(0,0,0,.6)"; c.shadowBlur = fs * .45; c.fillStyle = "#fff";
    z.forEach((l, k) => c.fillText(l, W / 2, y0 + k * fs * 1.14));
    c.shadowBlur = 0; c.fillStyle = "#b49759"; c.fillRect(W / 2 - W * .06, y0 - fs * 1.05, W * .12, Math.max(4, Math.round(W * .006)));
    c.restore();
  }
  function marke(t, x, y, al, rechts) {
    if (al <= 0) return; const fs = Math.round(W * .034); c.save(); c.globalAlpha = al; c.font = `700 ${fs}px ${REEL_SCHRIFT}`; c.textBaseline = "middle";
    const b = c.measureText(t).width + fs * 1.4, h = fs * 2; const x0 = rechts ? x - b : x;
    c.fillStyle = "rgba(0,0,0,.6)"; c.beginPath(); c.roundRect ? c.roundRect(x0, y, b, h, h / 2) : c.rect(x0, y, b, h); c.fill();
    c.fillStyle = "#fff"; c.textAlign = "center"; c.fillText(t, x0 + b / 2, y + h / 2); c.restore();
  }
  function wischer(q, t) {
    const x = Math.min(1, Math.max(0, (t - .7) / 2.2)); const k = x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
    const r = flaeche(q.v.bm, q.v.w, q.v.h, 1);
    c.save(); c.beginPath(); c.rect(0, 0, W * k, H); c.clip(); flaeche(q.n.bm, q.n.w, q.n.h, 1); c.restore();
    const lx = W * k; if (k > 0 && k < 1) { c.fillStyle = "#b49759"; c.fillRect(lx - 3, r.y0, 6, r.y1 - r.y0); }
    const rand = W * .04, oben = (r.y0 > 0 ? r.y0 : H * .3) + rand;
    marke("VORHER", W - rand, oben, 1 - k, true); marke("NACHHER", rand, oben, k, false);
  }
  function ende(t) {
    c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); const al = Math.min(1, t / .5); c.save(); c.globalAlpha = al;
    let unten = H * .45;
    if (logo) { const lw = W * .62, lh = lw * logo.height / logo.width; c.drawImage(logo, (W - lw) / 2, H * .43 - lh / 2, lw, lh); unten = H * .43 + lh / 2; }
    c.textAlign = "center"; c.textBaseline = "middle";
    c.fillStyle = "#555"; c.font = `500 ${Math.round(W * .038)}px ${REEL_SCHRIFT}`; c.fillText("Fahrzeugaufbereitung · Puderbach", W / 2, unten + W * .1);
    c.fillStyle = "#b49759"; c.font = `700 ${Math.round(W * .045)}px ${REEL_SCHRIFT}`; c.fillText("jd-brueder.de", W / 2, unten + W * .18);
    c.restore();
  }
  function malen(s, q, t) {
    if (s.art === "ende") return ende(t);
    c.fillStyle = "#0b0b0c"; c.fillRect(0, 0, W, H);
    if (s.art === "video") flaeche(q.v, q.w || q.v.videoWidth, q.h || q.v.videoHeight, 1);
    else if (s.art === "bild") flaeche(q.bm, q.w, q.h, 1 + .07 * t / s.dauer);
    else if (s.art === "wischer") wischer(q, t);
    if (s.text) schrift(s.text, Math.min(1, t / .3));
  }

  // Aufnehmen
  const typ = ["video/mp4;codecs=avc1.640028", "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find(t => MediaRecorder.isTypeSupported?.(t)) || "";
  const stream = cv.captureStream(REEL_FPS);
  const rec = new MediaRecorder(stream, { ...(typ ? { mimeType: typ } : {}), videoBitsPerSecond: P.hd ? 12e6 : 6e6 });
  const teile = []; rec.ondataavailable = e => { if (e.data && e.data.size) teile.push(e.data); };
  const gestoppt = new Promise(r => { rec.onstop = r; });
  const weg = () => { abbruch.versteckt = true; };
  document.addEventListener("visibilitychange", weg);
  let wach = null; try { wach = await navigator.wakeLock?.request("screen"); } catch (e) {}
  const gesamt = segs.reduce((s, x) => s + x.dauer, 0); let fertigS = 0, fehlt = 0, gestartet = false;
  let naechst = merk(vorbereiten(segs[0])); let q = null;
  try {
    for (let k = 0; k < segs.length; k++) {
      const s = segs[k];
      if (gestartet && !naechst.bereit && rec.state === "recording") rec.pause();
      q = await naechst; naechst = k + 1 < segs.length ? merk(vorbereiten(segs[k + 1])) : null;
      if (abbruch.an) throw new Error("abgebrochen");
      if (abbruch.versteckt) throw new Error("Die App war im Hintergrund. Bitte noch einmal starten und die App dabei offen lassen.");
      if (q.fehlt) { fehlt++; fertigS += s.dauer; continue; }
      if (s.art === "video") await mitFrist(q.v.play(), 8000, "Video startet nicht").catch(() => {});
      malen(s, q, 0);
      if (!gestartet) { rec.start(1000); gestartet = true; } else if (rec.state === "paused") rec.resume();
      const t0 = performance.now();
      await new Promise((res, rej) => {
        const bild = () => {
          if (abbruch.an) return rej(new Error("abgebrochen"));
          if (abbruch.versteckt) return rej(new Error("Die App war im Hintergrund. Bitte noch einmal starten und die App dabei offen lassen."));
          const t = Math.min((performance.now() - t0) / 1000, s.dauer);
          malen(s, q, t); info(fertigS + t, gesamt);
          if (t >= s.dauer) return res();
          requestAnimationFrame(bild);
        };
        requestAnimationFrame(bild);
      });
      fertigS += s.dauer; q.weg?.(); q = null;
    }
    if (!gestartet) throw new Error("Keine der ausgewählten Dateien liegt auf diesem Gerät.");
    rec.stop(); await gestoppt;
  } catch (e) {
    if (rec.state !== "inactive") { rec.stop(); await gestoppt; }
    q?.weg?.(); naechst?.then(x => x?.weg?.());
    throw e;
  } finally {
    document.removeEventListener("visibilitychange", weg); try { wach?.release(); } catch (e) {}
    stream.getTracks().forEach(t => t.stop()); versteck.remove();
  }
  return { blob: new Blob(teile, { type: (typ || "video/webm").split(";")[0] }), fehlt };
}
