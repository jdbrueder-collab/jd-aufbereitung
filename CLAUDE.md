# JD Aufbereitung

Werkstatt-App von JD Brüder für die Fahrzeugaufbereitung: Kunde → Erstgespräch mit Live-Preis → Angebot (Druck/PDF, WhatsApp, Lexware) → Zusage mit Erstaufnahme-Fotos → Termin → Annahme (Übergabeprotokoll, Schadensbild mit Beweisfotos, feste Vorher-Fotos, Unterschrift) → Arbeit (Stoppuhr je Schritt und Person mit Pause, Material, Vorher/Nachher je Schritt) → Endkontrolle, Nachher-Fotos, Übergabe mit Unterschrift → Zustandsbericht (Kunde/intern) → Rechnung in Lexware. Auswertung: Ø Zeit je Arbeitsschritt, Material, € je Stunde, Preisempfehlung je Leistung.

## Aufbau

Reine Web-App (PWA) ohne Build-Schritt, Dateien direkt im Ordner:

- `katalog.js` – Grunddaten: Leistungen + Preise (Lexware-Artikel 25.11.2026 = Website, brutto), Fahrzeugklassen, Foto-Positionen, Arbeitsschritte, Material, Schadenszonen, Endkontrolle. Alles in der App unter Mehr → Einstellungen überschreibbar (`af_einstellungen/allgemein`).
- `kern.js` – Hilfen, Gerätespeicher (IndexedDB `jd-aufbereitung`: `docs`, `orig` = Originaldateien in voller Qualität, `thumb`, `queue`), Abgleich mit Supabase, Medien, Kamera mit Vorlage, Unterschrift, ZIP, Skizzen.
- `rechnen.js` – Preis, Zeiten, Nachkalkulation, Erfahrungswerte, Status/nächster Schritt.
- `auftrag.js` – Auftragsseite mit Reitern Beratung, Termin, Annahme, Arbeit, Abschluss, Medien, Kalkulation; Lexware-Knöpfe.
- `bericht.js` – Angebot und Zustandsbericht zum Drucken/als PDF, Auswertung.
- `reel.js` – Reel für Instagram: schneidet Videos/Fotos eines Auftrags im Browser zu einem Hochformat-Video (Canvas + MediaRecorder, MP4 auf iPhone, ohne Ton), mit Beschriftung je Schritt, Vorher/Nachher-Wischer und Logo-Schlussbild. Gespeichert als Medium `satz: "reel"`, Auswahl im Auftrag unter `reel`.
- `lack.js` – Lackschichtdicke: Fahrzeugskizze je Typ (Limousine, Coupé, Cabrio, Van, Pickup), mehrere Messpunkte je Bauteil, Farbstufen (`LACK_STUFEN`), Vergleich zum Dach, Bericht-Abschnitt. Daten in `annahme.lackMess` (Punkte) und `annahme.lack` (Ø je Bauteil). Bluetooth-Messgerät (NexPTG Professional) über Web Bluetooth (`PTG`): geht in Chrome/Edge und auf dem iPhone nur im Browser Bluefy, nicht in Safari. Das Funkprotokoll ist nicht veröffentlicht, deshalb wird einmal „angelernt“ (bekannter Wert, z. B. Kalibrierplatte 90 µm) und die gefundene Regel in `localStorage.jdaPtgRegel` gemerkt; Protokoll unter ⚙ teilbar.
- `seiten.js` – Übersicht, Erstgespräch, Kunden, Kalender, Mehr/Einstellungen, Router, Start.
- `supabase/functions/aufbereitung/` – Server-Funktion für Lexware (Angebot/Rechnung als Entwurf, Artikelpreise). Nutzt Secret `LEXWARE_API_KEY`.

## Daten

Gleiche Supabase wie die Montage-App (`config.js`, Projekt glxnvjpoipcienngybmj), Tabelle `docs`, Sammlungen mit Präfix `af_`: `af_kunden`, `af_fahrzeuge`, `af_auftraege`, `af_zeiten`, `af_medien`, `af_material`, `af_schaeden`, `af_einstellungen`. Die bestehenden Regeln erlauben allen freigeschalteten Nutzern Lesen/Schreiben – keine Datenbank-Änderung nötig. Dateien im Bucket `assets` unter `af/<id>`. Jeder Eintrag hat `geaendert` (neuester gewinnt), Löschen = `geloescht: true`.

Ohne Anmeldung arbeitet die App nur auf dem Gerät. Auf localhost ist sie immer im Testmodus (keine Verbindung zur Team-Datenbank), außer mit `?cloud`.

## Testen

Testserver aus JD Brain: `.claude/launch.json` → `aufbereitung-app` (Port 8790).

## Online

- App: https://jdbrueder-collab.github.io/jd-aufbereitung/ (GitHub Pages aus `main`, Repo `jdbrueder-collab/jd-aufbereitung`, seit 04.12.2026).
- Lexware-Funktion `aufbereitung` ist im Supabase-Projekt eingespielt (04.12.2026). Neu einspielen: `npx.cmd --yes supabase@3.2.0 functions deploy aufbereitung --remote=glxnvjpoipcienngybmj --use-api --yes` (im Ordner dieser App, nur mit Freigabe des Nutzers).
- Supabase-Speicher im Blick behalten: Videos in voller Qualität sind groß. Zu große Dateien bleiben auf dem Gerät und werden markiert.
