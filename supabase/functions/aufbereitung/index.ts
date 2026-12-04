// JD Aufbereitung – Lexware Office: Angebot und Rechnung als Entwurf anlegen, Artikelpreise lesen.
// Läuft im Supabase-Projekt der Montage-App (gleiche Anmeldung, gleicher Schlüssel LEXWARE_API_KEY).
// Nur angemeldete Team-Mitglieder (is_member) dürfen sie nutzen. Belege bleiben Entwürfe – abschließen in Lexware.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const LEX_API = "https://api.lexware.io/v1";
const LINK = { quotation: "https://app.lexware.de/permalink/quotations/edit/", invoice: "https://app.lexware.de/permalink/invoices/edit/" };
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const antwort = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const warte = (ms: number) => new Promise((r) => setTimeout(r, ms));
const rund2 = (x: number) => Math.round(x * 100) / 100;

async function lex(pfad: string, init: RequestInit = {}) {
  const key = Deno.env.get("LEXWARE_API_KEY");
  if (!key) throw new Error("Der Lexware-Schlüssel ist noch nicht hinterlegt.");
  for (let i = 0; i < 4; i++) {
    const r = await fetch(LEX_API + pfad, { ...init, headers: { Authorization: "Bearer " + key, Accept: "application/json", "Content-Type": "application/json" } });
    if (r.status === 429) { await warte(900 * (i + 1)); continue; }
    const t = await r.text();
    if (!r.ok) throw new Error(r.status === 401 ? "Lexware lehnt den Schlüssel ab – bitte neu hinterlegen." : `Lexware ${r.status}: ${t.slice(0, 400)}`);
    await warte(550); // höchstens 2 Anfragen pro Sekunde
    return t ? JSON.parse(t) : {};
  }
  throw new Error("Lexware ist gerade ausgelastet – bitte gleich noch einmal.");
}

// Datum mit deutscher Zeitzone, wie Lexware es verlangt: 2026-12-04T00:00:00.000+01:00
function lexDatum(ms: number) {
  const d = new Date(ms);
  const teile = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit", timeZoneName: "shortOffset" }).formatToParts(d).map((p) => [p.type, p.value]));
  const off = String(teile.timeZoneName || "GMT+1").replace("GMT", "") || "+1";
  const m = off.match(/([+-])(\d+)(?::(\d+))?/); const oz = m ? `${m[1]}${m[2].padStart(2, "0")}:${(m[3] || "00").padStart(2, "0")}` : "+01:00";
  return `${teile.year}-${teile.month}-${teile.day}T00:00:00.000${oz}`;
}

const kontaktName = (c: any) => c?.company?.name || [c?.person?.firstName, c?.person?.lastName].filter(Boolean).join(" ") || "";
// Kunde in Lexware finden (E-Mail, dann Name) oder neu anlegen – nur wenn eine Anschrift da ist
async function kontakt(k: any): Promise<{ id: string | null; adresse: any }> {
  const name = k.firma || [k.vorname, k.nachname].filter(Boolean).join(" ");
  const hatAdresse = k.strasse && k.plz && k.ort;
  const manuell = { name: name || "Kunde", ...(k.strasse ? { street: k.strasse } : {}), ...(k.plz ? { zip: k.plz } : {}), ...(k.ort ? { city: k.ort } : {}), countryCode: "DE" };
  if (k.id) return { id: k.id, adresse: { contactId: k.id } };
  try {
    if (k.email) { const r = await lex(`/contacts?email=${encodeURIComponent(k.email)}&customer=true`); const c = (r.content || [])[0]; if (c) return { id: c.id, adresse: { contactId: c.id } }; }
    if (name.length >= 3) { const r = await lex(`/contacts?name=${encodeURIComponent(name)}&customer=true`); const c = (r.content || []).find((x: any) => kontaktName(x).toLowerCase() === name.toLowerCase()); if (c) return { id: c.id, adresse: { contactId: c.id } }; }
  } catch (_) { /* weiter mit Anlegen */ }
  if (!hatAdresse) return { id: null, adresse: manuell };
  const firma = !!k.firma;
  const neu: any = { version: 0, roles: { customer: {} }, addresses: { billing: [{ street: k.strasse, zip: k.plz, city: k.ort, countryCode: "DE" }] } };
  if (firma) neu.company = { name: k.firma, ...(k.nachname ? { contactPersons: [{ ...(k.anrede ? { salutation: k.anrede } : {}), firstName: k.vorname || undefined, lastName: k.nachname, ...(k.email ? { emailAddress: k.email } : {}), ...(k.tel ? { phoneNumber: k.tel } : {}) }] } : {}) };
  else neu.person = { ...(k.anrede ? { salutation: k.anrede } : {}), ...(k.vorname ? { firstName: k.vorname } : {}), lastName: k.nachname || name };
  if (k.email) neu.emailAddresses = { [firma ? "business" : "private"]: [k.email] };
  if (k.tel) neu.phoneNumbers = { [/^(\+49|0049|0)1[5-7]/.test(k.tel.replace(/\s/g, "")) ? "mobile" : firma ? "business" : "private"]: [k.tel] };
  const r = await lex("/contacts", { method: "POST", body: JSON.stringify(neu) });
  return { id: r.id, adresse: { contactId: r.id } };
}

function belegDaten(d: any, art: "quotation" | "invoice", adresse: any) {
  const jetzt = Date.now();
  const lineItems = (d.positionen || []).map((p: any) => ({
    type: "custom", name: String(p.name).slice(0, 255), ...(p.text ? { description: String(p.text).slice(0, 2000) } : {}),
    quantity: Number(p.menge) || 1, unitName: p.einheit || "Stück",
    unitPrice: { currency: "EUR", grossAmount: rund2(Number(p.preis) || 0), taxRatePercentage: Number(d.mwst) || 19 },
  }));
  const hinweise = [d.fahrzeug ? `Fahrzeug: ${d.fahrzeug}` : "", d.abHinweis ? "Bei „ab“-Preisen hängt der Endpreis von Verschmutzung, Lackzustand und Fahrzeuggröße ab." : "", d.rabattText || ""].filter(Boolean).join("\n");
  const b: any = {
    voucherDate: lexDatum(jetzt), address: adresse, lineItems,
    totalPrice: { currency: "EUR", ...(Number(d.rabattProzent) ? { totalDiscountPercentage: rund2(Number(d.rabattProzent)) } : {}) },
    taxConditions: { taxType: "gross" },
    title: art === "quotation" ? "Angebot" : "Rechnung",
    introduction: art === "quotation" ? `Vielen Dank für Ihr Interesse. Gerne bieten wir Ihnen an:${d.fahrzeug ? "\n" + d.fahrzeug : ""}` : `Vielen Dank für Ihren Auftrag. Wir berechnen:${d.fahrzeug ? "\n" + d.fahrzeug : ""}`,
    remark: art === "quotation" ? `${hinweise}\n\nWir freuen uns auf Ihren Auftrag!`.trim() : `${hinweise}\n\nVielen Dank, dass Sie sich für JD Brüder entschieden haben.`.trim(),
  };
  if (art === "quotation") b.expirationDate = lexDatum(jetzt + (Number(d.gueltigTage) || 30) * 864e5);
  else b.shippingConditions = { shippingDate: lexDatum(Number(d.leistungsdatum) || jetzt), shippingType: "service" };
  return b;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const auth = req.headers.get("Authorization") || "";
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
    const { data: u } = await sb.auth.getUser();
    if (!u?.user) return antwort({ fehler: "Bitte anmelden." }, 401);
    const { data: mitglied } = await sb.rpc("is_member");
    if (!mitglied) return antwort({ fehler: "Kein Zugriff – bitte von JD Brüder freischalten lassen." }, 403);

    const { aktion, daten } = await req.json();
    if (aktion === "status" || aktion === "artikel") {
      const alle: any[] = [];
      for (let s = 0; s < 8; s++) { const r = await lex(`/articles?size=250&page=${s}`); alle.push(...(r.content || [])); if (r.last !== false) break; }
      const produkte = alle.filter((a) => a.type === "PRODUCT" && !a.archived);
      if (aktion === "status") return antwort({ ok: true, artikel: alle.length, produkte: produkte.length });
      return antwort({ artikel: produkte.map((a) => ({ id: a.id, nr: String(a.articleNumber ?? "").trim(), name: a.title, einheit: a.unitName, brutto: a.price?.grossPrice ?? null, netto: a.price?.netPrice ?? null })) });
    }
    if (aktion === "angebot" || aktion === "rechnung") {
      if (!daten?.positionen?.length) return antwort({ fehler: "Keine Positionen." }, 400);
      const art = aktion === "angebot" ? "quotation" : "invoice";
      const k = await kontakt(daten.kunde || {});
      const r = await lex(art === "quotation" ? "/quotations" : "/invoices", { method: "POST", body: JSON.stringify(belegDaten(daten, art, k.adresse)) });
      return antwort({ id: r.id, link: LINK[art] + r.id, kontaktId: k.id });
    }
    return antwort({ fehler: "Unbekannte Aktion." }, 400);
  } catch (e) {
    return antwort({ fehler: (e as Error).message || String(e) }, 500);
  }
});
