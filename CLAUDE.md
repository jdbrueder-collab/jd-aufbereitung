# JD Aufbereitung

Werkstatt-App von JD Brüder für die Fahrzeugaufbereitung: Kunde → Erstgespräch mit Live-Preis → Angebot (Druck/PDF, WhatsApp, Lexware) → Zusage mit Erstaufnahme-Fotos → Termin → Annahme (Übergabeprotokoll, Schadensbild mit Beweisfotos, feste Vorher-Fotos, Unterschrift) → Arbeit (Stoppuhr je Schritt und Person mit Pause, Material, Vorher/Nachher je Schritt) → Endkontrolle, Nachher-Fotos, Übergabe mit Unterschrift → Zustandsbericht (Kunde/intern) → Rechnung in Lexware. Auswertung: Ø Zeit je Arbeitsschritt, Material, € je Stunde, Preisempfehlung je Leistung.

## Aufbau

Reine Web-App (PWA) ohne Build-Schritt, Dateien direkt im Ordner:

- `katalog.js` – Grunddaten: Leistungen + Preise (Lexware-Artikel 25.11.2026 = Website, brutto), Fahrzeugklassen, Foto-Positionen, Arbeitsschritte, Material, Schadenszonen, Endkontrolle. Alles in der App unter Mehr → Einstellungen überschreibbar (`af_einstellungen/allgemein`).
- `kern.js` – Hilfen, Gerätespeicher (IndexedDB `jd-aufbereitung`: `docs`, `orig` = Originaldateien in voller Qualität, `thumb`, `queue`), Abgleich mit Supabase, Medien, Kamera mit Vorlage, Unterschrift, ZIP, Skizzen.
- `rechnen.js` – Preis, Zeiten, Nachkalkulation, Erfahrungswerte, Status/nächster Schritt.
- `auftrag.js` – Auftragsseite mit Reitern Beratung, Termin, Annahme, Arbeit, Abschluss, Medien, Kalkulation; Lexware-Knöpfe.
- `bericht.js` – Angebot und Zustandsbericht zum Drucken/als PDF, Auswertung.
- `seiten.js` – Übersicht, Erstgespräch, Kunden, Kalender, Mehr/Einstellungen, Router, Start.
- `supabase/functions/aufbereitung/` – Server-Funktion für Lexware (Angebot/Rechnung als Entwurf, Artikelpreise). Nutzt Secret `LEXWARE_API_KEY`.

## Daten

Gleiche Supabase wie die Montage-App (`config.js`, Projekt glxnvjpoipcienngybmj), Tabelle `docs`, Sammlungen mit Präfix `af_`: `af_kunden`, `af_fahrzeuge`, `af_auftraege`, `af_zeiten`, `af_medien`, `af_material`, `af_schaeden`, `af_einstellungen`. Die bestehenden Regeln erlauben allen freigeschalteten Nutzern Lesen/Schreiben – keine Datenbank-Änderung nötig. Dateien im Bucket `assets` unter `af/<id>`. Jeder Eintrag hat `geaendert` (neuester gewinnt), Löschen = `geloescht: true`.

Ohne Anmeldung arbeitet die App nur auf dem Gerät. Auf localhost ist sie immer im Testmodus (keine Verbindung zur Team-Datenbank), außer mit `?cloud`.

## Testen

Testserver aus JD Brain: `.claude/launch.json` → `aufbereitung-app` (Port 8790).

## Noch offen (nur mit Freigabe des Nutzers)

- Online stellen (eigenes Repo `jdbrueder-collab/jd-aufbereitung` + GitHub Pages).
- Lexware-Funktion einspielen: `npx.cmd --yes supabase@3.2.0 functions deploy aufbereitung --project-ref glxnvjpoipcienngybmj` (im Ordner dieser App).
- Supabase-Speicher prüfen: Videos in voller Qualität sind groß (Dateigrenze des Projekts, Speicherplatz des Tarifs). Zu große Dateien bleiben auf dem Gerät und werden markiert.
