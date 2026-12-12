-- ════════════════════════════════════════════════════════════════
-- THE WEAPON INDEX — PostgreSQL schema (PostgreSQL 14+ / Supabase)
-- Normalised mirror of the JSON seed files in data/seed/.
-- Apply with:  psql "$DATABASE_URL" -f db/schema.sql
-- Then seed:   npm run db:seed
-- ════════════════════════════════════════════════════════════════

BEGIN;

DO $$ BEGIN
  CREATE TYPE weapon_domain       AS ENUM ('firearms', 'missiles');
  CREATE TYPE entity_type         AS ENUM ('weapon', 'variant', 'family', 'system');
  CREATE TYPE operational_status  AS ENUM ('in-service', 'limited-service', 'retired', 'in-development', 'cancelled');
  CREATE TYPE verification_status AS ENUM ('verified', 'partial', 'needs-verification');
  CREATE TYPE manufacturer_role   AS ENUM ('designer', 'manufacturer', 'developer', 'licensed-producer');
  CREATE TYPE source_type         AS ENUM ('official', 'government', 'manufacturer', 'encyclopedia', 'database', 'archive', 'publication');
  CREATE TYPE manufacturer_type   AS ENUM ('company', 'state-enterprise', 'government-agency', 'joint-venture', 'consortium', 'arsenal');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS categories (
  id           text PRIMARY KEY,
  slug         text NOT NULL UNIQUE,
  name         text NOT NULL,
  short_name   text NOT NULL,
  domain       weapon_domain NOT NULL,
  code         text NOT NULL,
  accent       text NOT NULL,
  icon         text NOT NULL,
  description  text NOT NULL,
  sort_order   integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS countries (
  id        char(2) PRIMARY KEY,            -- ISO 3166-1 alpha-2, lower-case
  slug      text NOT NULL UNIQUE,
  name      text NOT NULL,
  iso2      char(2) NOT NULL,
  region    text NOT NULL,
  lat       double precision NOT NULL,
  lng       double precision NOT NULL,
  overview  text NOT NULL
);

CREATE TABLE IF NOT EXISTS manufacturers (
  id          text PRIMARY KEY,
  slug        text NOT NULL UNIQUE,
  name        text NOT NULL,
  aliases     text[] NOT NULL DEFAULT '{}',
  related_organizations text[] NOT NULL DEFAULT '{}',
  country_id  char(2) NOT NULL REFERENCES countries(id),
  type        manufacturer_type NOT NULL,
  founded     integer,
  overview    text NOT NULL,
  website     text
);
CREATE INDEX IF NOT EXISTS manufacturers_country_idx ON manufacturers(country_id);

CREATE TABLE IF NOT EXISTS weapons (
  id                   text PRIMARY KEY,
  slug                 text NOT NULL UNIQUE,
  name                 text NOT NULL,
  entity_type          entity_type NOT NULL DEFAULT 'weapon',
  category_id          text NOT NULL REFERENCES categories(id),
  historical_origin    text,
  designers            text[] NOT NULL DEFAULT '{}',
  classification       text NOT NULL,
  cartridge            text,
  development_start    integer,
  development_end      integer,
  introduction_year    integer,
  status               operational_status,
  description          text NOT NULL,
  historical_overview  text NOT NULL,
  family_id            text REFERENCES weapons(id) DEFERRABLE INITIALLY DEFERRED,
  disputed             jsonb NOT NULL DEFAULT '{}'::jsonb,
  featured             boolean NOT NULL DEFAULT false,
  wikipedia            text,
  wikidata             text,
  verification_status  verification_status NOT NULL DEFAULT 'needs-verification',
  verification_method  text NOT NULL DEFAULT '',
  verification_checked date,
  verification_matched text[] NOT NULL DEFAULT '{}',
  verification_notes   text,
  search               tsvector GENERATED ALWAYS AS (
                         setweight(to_tsvector('simple', coalesce(name, '')), 'A') ||
                         setweight(to_tsvector('simple', coalesce(classification, '')), 'B') ||
                         setweight(to_tsvector('english', coalesce(description, '')), 'C')
                       ) STORED,
  CHECK (development_start IS NULL OR development_end IS NULL OR development_start <= development_end)
);
CREATE INDEX IF NOT EXISTS weapons_category_idx ON weapons(category_id);
CREATE INDEX IF NOT EXISTS weapons_year_idx     ON weapons(introduction_year);
CREATE INDEX IF NOT EXISTS weapons_search_idx   ON weapons USING gin(search);

CREATE TABLE IF NOT EXISTS weapon_aliases (
  weapon_id  text NOT NULL REFERENCES weapons(id) ON DELETE CASCADE,
  alias      text NOT NULL,
  PRIMARY KEY (weapon_id, alias)
);
CREATE INDEX IF NOT EXISTS weapon_aliases_alias_idx ON weapon_aliases(lower(alias));

CREATE TABLE IF NOT EXISTS weapon_categories (        -- secondary categories
  weapon_id    text NOT NULL REFERENCES weapons(id) ON DELETE CASCADE,
  category_id  text NOT NULL REFERENCES categories(id),
  PRIMARY KEY (weapon_id, category_id)
);

CREATE TABLE IF NOT EXISTS weapon_countries (
  weapon_id   text NOT NULL REFERENCES weapons(id) ON DELETE CASCADE,
  country_id  char(2) NOT NULL REFERENCES countries(id),
  position    smallint NOT NULL DEFAULT 0,
  PRIMARY KEY (weapon_id, country_id)
);
CREATE INDEX IF NOT EXISTS weapon_countries_country_idx ON weapon_countries(country_id);

CREATE TABLE IF NOT EXISTS weapon_manufacturers (
  weapon_id        text NOT NULL REFERENCES weapons(id) ON DELETE CASCADE,
  manufacturer_id  text NOT NULL REFERENCES manufacturers(id),
  role             manufacturer_role NOT NULL,
  position         smallint NOT NULL DEFAULT 0,
  PRIMARY KEY (weapon_id, manufacturer_id, role)
);
CREATE INDEX IF NOT EXISTS weapon_manufacturers_mfr_idx ON weapon_manufacturers(manufacturer_id);

CREATE TABLE IF NOT EXISTS weapon_variants (
  id                text PRIMARY KEY,
  weapon_id         text NOT NULL REFERENCES weapons(id) ON DELETE CASCADE,
  name              text NOT NULL,
  note              text,
  linked_weapon_id  text REFERENCES weapons(id) DEFERRABLE INITIALLY DEFERRED,
  position          smallint NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS weapon_relations (
  weapon_id          text NOT NULL REFERENCES weapons(id) ON DELETE CASCADE,
  related_weapon_id  text NOT NULL REFERENCES weapons(id) ON DELETE CASCADE,
  PRIMARY KEY (weapon_id, related_weapon_id),
  CHECK (weapon_id <> related_weapon_id)
);

CREATE TABLE IF NOT EXISTS sources (
  id         text PRIMARY KEY,
  title      text NOT NULL,
  publisher  text NOT NULL,
  url        text NOT NULL UNIQUE,
  type       source_type NOT NULL,
  accessed   date
);

CREATE TABLE IF NOT EXISTS weapon_sources (
  weapon_id  text NOT NULL REFERENCES weapons(id) ON DELETE CASCADE,
  source_id  text NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
  position   smallint NOT NULL DEFAULT 0,
  PRIMARY KEY (weapon_id, source_id)
);

CREATE TABLE IF NOT EXISTS images (
  id                    text PRIMARY KEY,
  weapon_id             text NOT NULL UNIQUE REFERENCES weapons(id) ON DELETE CASCADE,
  url                   text NOT NULL,
  width                 integer NOT NULL,
  height                integer NOT NULL,
  file_page             text NOT NULL,
  file_name             text NOT NULL,
  creator               text NOT NULL,
  license               text NOT NULL,
  license_url           text,
  attribution_required  boolean NOT NULL,
  credit                text,
  description           text,
  alt                   text NOT NULL,
  source                text NOT NULL DEFAULT 'Wikimedia Commons',
  reviewed              boolean NOT NULL DEFAULT false,
  backdrop              text NOT NULL DEFAULT 'scene' CHECK (backdrop IN ('plain', 'scene'))
);

CREATE TABLE IF NOT EXISTS models_3d (
  id                  text PRIMARY KEY,
  weapon_id           text NOT NULL REFERENCES weapons(id) ON DELETE CASCADE,
  url                 text NOT NULL,
  format              text NOT NULL CHECK (format IN ('glb', 'gltf')),
  title               text NOT NULL,
  source              text NOT NULL,
  source_url          text NOT NULL,
  source_uid          text,
  creator             text NOT NULL,
  creator_url         text,
  license             text NOT NULL CHECK (license IN ('CC0-1.0', 'CC-BY-4.0', 'CC-BY-3.0', 'CC-BY-SA-4.0', 'CC-BY-SA-3.0')),
  license_url         text NOT NULL,
  attribution         text NOT NULL,
  modifications       text,
  file_size_bytes     integer NOT NULL,
  verified            boolean NOT NULL DEFAULT false,
  verification_notes  text NOT NULL DEFAULT '',
  added_at            date NOT NULL,
  presets             jsonb NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX IF NOT EXISTS models_weapon_idx ON models_3d(weapon_id);

-- Supabase: expose read-only access to the anon role with Row Level Security.
-- Uncomment if you query these tables directly from the browser.
-- ALTER TABLE weapons ENABLE ROW LEVEL SECURITY;
-- CREATE POLICY "public read" ON weapons FOR SELECT USING (true);

COMMIT;
