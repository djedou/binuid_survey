-- =========================================================
-- BINUID INVESTOR SURVEY — Supabase Schema v2
-- Run this in Supabase > SQL Editor
-- =========================================================

-- 1. DROP old table if migrating (CAUTION: deletes data)
-- DROP TABLE IF EXISTS public.survey_responses;

-- 2. Create table with all new fields
CREATE TABLE IF NOT EXISTS public.survey_responses (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at  TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  lang        TEXT NOT NULL CHECK (lang IN ('fr', 'en')),

  -- Q01 — Segmentation profil
  profile     TEXT,
  -- Q02 — Expérience investissement
  experience  TEXT,
  -- Q03 — Secteurs (multi)
  sectors     TEXT[] DEFAULT '{}',
  -- Q04 — Ticket
  ticket      TEXT,
  -- Q05 — Timing / urgence
  timing      TEXT,
  -- Q06 — Confort Web3
  web3        TEXT,
  -- Q07 — Perception douleur marché
  pain        TEXT,
  -- Q08 — Réseau & référence
  network     TEXT,
  -- Q09 — Intérêt advisor
  advisor     TEXT,
  -- Q10 — Disponibilité call
  call        TEXT,
  -- Q11 — Email
  email       TEXT NOT NULL,

  ip_country  TEXT
);

-- 3. Row Level Security
ALTER TABLE public.survey_responses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow anon insert"
  ON public.survey_responses FOR INSERT TO anon WITH CHECK (true);

CREATE POLICY "Allow authenticated read"
  ON public.survey_responses FOR SELECT TO authenticated USING (true);

-- 4. Index
CREATE INDEX IF NOT EXISTS idx_survey_created_at ON public.survey_responses (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_survey_lang       ON public.survey_responses (lang);
CREATE INDEX IF NOT EXISTS idx_survey_profile    ON public.survey_responses (profile);
CREATE INDEX IF NOT EXISTS idx_survey_timing     ON public.survey_responses (timing);
CREATE INDEX IF NOT EXISTS idx_survey_call       ON public.survey_responses (call);

-- =========================================================
-- MIGRATION : si vous avez déjà une table v1, ajoutez les colonnes manquantes
-- =========================================================
-- ALTER TABLE public.survey_responses ADD COLUMN IF NOT EXISTS profile    TEXT;
-- ALTER TABLE public.survey_responses ADD COLUMN IF NOT EXISTS experience TEXT;
-- ALTER TABLE public.survey_responses ADD COLUMN IF NOT EXISTS timing     TEXT;
-- ALTER TABLE public.survey_responses ADD COLUMN IF NOT EXISTS network    TEXT;
-- ALTER TABLE public.survey_responses ADD COLUMN IF NOT EXISTS advisor    TEXT;
-- ALTER TABLE public.survey_responses RENAME COLUMN role TO profile;


-- =========================================================
-- ANALYTICS QUERIES
-- =========================================================

-- Vue d'ensemble : volume par jour
SELECT DATE(created_at) AS jour, COUNT(*) AS réponses
FROM survey_responses GROUP BY jour ORDER BY jour DESC;

-- Segmentation : profil F&F / Angel / VC
SELECT profile, COUNT(*) AS total
FROM survey_responses GROUP BY profile ORDER BY total DESC;

-- Qualification : expérience investissement
SELECT experience, COUNT(*) AS total
FROM survey_responses GROUP BY experience ORDER BY total DESC;

-- Ticket × Profil (matrice de qualification)
SELECT profile, ticket, COUNT(*) AS total
FROM survey_responses
GROUP BY profile, ticket
ORDER BY profile, total DESC;

-- Urgence : combien sont prêts maintenant ?
SELECT timing, COUNT(*) AS total
FROM survey_responses GROUP BY timing ORDER BY total DESC;

-- Confort Web3
SELECT web3, COUNT(*) AS total
FROM survey_responses GROUP BY web3 ORDER BY total DESC;

-- Perception de l'opportunité marché
SELECT pain, COUNT(*) AS total
FROM survey_responses GROUP BY pain ORDER BY total DESC;

-- Réseau mobilisable
SELECT network, COUNT(*) AS total
FROM survey_responses GROUP BY network ORDER BY total DESC;

-- Potentiels advisors
SELECT advisor, COUNT(*) AS total
FROM survey_responses
WHERE advisor NOT ILIKE '%Non%'
GROUP BY advisor ORDER BY total DESC;

-- Sectors (dépliés)
SELECT sector, COUNT(*) AS total
FROM survey_responses, UNNEST(sectors) AS sector
GROUP BY sector ORDER BY total DESC;

-- Contacts prioritaires : disponibles maintenant + ticket >10k + call oui
SELECT email, profile, experience, ticket, timing, network, advisor, call, lang, created_at
FROM survey_responses
WHERE timing ILIKE '%Immédiatement%'
   OR timing ILIKE '%Immediately%'
   OR timing ILIKE '%3 prochains%'
   OR timing ILIKE '%3 months%'
ORDER BY created_at DESC;

-- Contacts call + email
SELECT email, profile, ticket, call, advisor, lang, created_at
FROM survey_responses
WHERE call NOT ILIKE '%Non%'
  AND call NOT ILIKE '%No%'
  AND call NOT ILIKE '%pas pour%'
  AND call NOT ILIKE '%not right now%'
ORDER BY created_at DESC;

-- Score de priorité composite (contacts les plus chauds)
SELECT
  email, profile, ticket, timing, call, network, advisor, lang,
  (
    CASE WHEN timing ILIKE '%Immédiatement%' OR timing ILIKE '%Immediately%' THEN 3
         WHEN timing ILIKE '%3 prochains%'  OR timing ILIKE '%3 months%'     THEN 2
         ELSE 1 END
    +
    CASE WHEN ticket ILIKE '%150%' OR ticket ILIKE '%50 000%' THEN 3
         WHEN ticket ILIKE '%10 000%' THEN 2
         ELSE 1 END
    +
    CASE WHEN call ILIKE '%Calendly%' THEN 2
         WHEN call ILIKE '%email%'    THEN 1
         ELSE 0 END
    +
    CASE WHEN network ILIKE '%réseau actif%' OR network ILIKE '%active network%' THEN 2
         WHEN network ILIKE '%Peut-être%'    OR network ILIKE '%Maybe%'          THEN 1
         ELSE 0 END
  ) AS score_priorite
FROM survey_responses
ORDER BY score_priorite DESC, created_at DESC;
