# Todo-App

Todo-Verwaltung für mehrere Benutzer mit React, Vite und Supabase.
Row Level Security sorgt in der Datenbank dafür, dass jeder nur die eigenen Todos sieht.

## Einrichten

1. Node.js (LTS) installieren, dann `npm install`.
2. Im Supabase Dashboard im **SQL Editor** den Inhalt von `supabase/schema.sql` ausführen.
3. `.env.example` nach `.env` kopieren und Projekt-URL sowie **Publishable Key** eintragen
   (niemals den `secret`/`service_role` Key, er wäre im Browser sichtbar).
4. Unter **Authentication → URL Configuration** `http://localhost:5173` als Site URL setzen,
   damit die Bestätigungsmails auf die App verweisen.

## Befehle

- `npm run dev` – Entwicklungsserver auf http://localhost:5173
- `npm run build` – Typprüfung und Produktions-Build nach `dist/`
- `npm run preview` – Produktions-Build lokal ansehen

## Veröffentlichen (GitHub Pages)

Jeder Push auf `main` baut die App und veröffentlicht sie über `.github/workflows/deploy.yml`.

- **Settings → Pages:** Source „GitHub Actions“
- **Settings → Secrets and variables → Actions → Variables:** `VITE_SUPABASE_URL` und
  `VITE_SUPABASE_PUBLISHABLE_KEY` (ohne Anführungszeichen)
- **Supabase → Authentication → URL Configuration:** Pages-Adresse als Site URL,
  `http://localhost:5173/` zusätzlich unter Redirect URLs
