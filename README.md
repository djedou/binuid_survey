# Investor Interest Survey

Formulaire d'intérêt investisseur pour la levée de fonds — Next.js 14 + Supabase.

## Stack

- **Next.js 14** (App Router)
- **Supabase** (PostgreSQL + Row Level Security)
- **TypeScript**
- **Tailwind CSS**
- **DM Mono + DM Serif Display** (Google Fonts)

---

## Setup rapide

### 1. Cloner et installer

```bash
npm install
```

### 2. Créer le projet Supabase

1. Aller sur [supabase.com](https://supabase.com) → New project
2. Dans **SQL Editor**, exécuter le fichier `supabase/schema.sql`

### 3. Variables d'environnement

Copier `.env.local.example` en `.env.local` :

```bash
cp .env.local.example .env.local
```

Remplir avec vos clés Supabase (Settings > API) :

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...   # optionnel, pour l'API route
```

### 4. Lancer en développement

```bash
npm run dev
```

→ Ouvrir [http://localhost:3000](http://localhost:3000)

---

## Déploiement sur Vercel

```bash
npx vercel
```

Ajouter les variables d'environnement dans Vercel > Settings > Environment Variables.

---

## Consulter les réponses

Dans Supabase > **SQL Editor**, utiliser les requêtes analytiques du fichier `supabase/schema.sql` :

```sql
-- Personnes prêtes à un call
SELECT email, role, ticket, call, lang, created_at
FROM survey_responses
WHERE call ILIKE '%oui%' OR call ILIKE '%yes%'
ORDER BY created_at DESC;
```

Ou directement dans **Table Editor** > `survey_responses`.

---

## Structure du projet

```
src/
├── app/
│   ├── globals.css       # Styles globaux
│   ├── layout.tsx        # Root layout
│   ├── page.tsx          # Page principale
│   └── api/survey/
│       └── route.ts      # API route (validation serveur)
├── components/
│   └── Survey.tsx        # Composant formulaire
├── i18n/
│   ├── fr.ts             # Traductions FR
│   ├── en.ts             # Traductions EN
│   └── index.ts
└── lib/
    └── supabase.ts       # Client Supabase

supabase/
└── schema.sql            # Table + RLS + queries analytiques
```

---

## Sécurité

- **RLS activé** : seul le formulaire peut insérer (anon), seul l'admin peut lire (authenticated)
- **robots meta** : `noindex, nofollow` — la page n'est pas indexée par Google
- **Validation email** côté client et serveur
- **Pas de données Binuid** exposées dans le formulaire
