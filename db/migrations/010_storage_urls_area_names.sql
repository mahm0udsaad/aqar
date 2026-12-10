-- Aqar: point leftover Supabase Storage links at the local uploads folder, give the
-- Arabic-only area "العمرانية" an English name, and add the land registration status.
-- Idempotent and PostgreSQL 10 compatible.
BEGIN;

-- 1. Image and video links saved while the site ran on Supabase. The files were copied to
--    UPLOADS_DIR with the same <bucket>/<path>, served at /aqar/uploads/<bucket>/<path>.
UPDATE areas SET image_url = regexp_replace(image_url, '^https?://[a-z0-9]+\.supabase\.co/storage/v1/object/public/', '/aqar/uploads/')
 WHERE image_url ~ '^https?://[a-z0-9]+\.supabase\.co/storage/v1/object/public/';
UPDATE categories SET image_url = regexp_replace(image_url, '^https?://[a-z0-9]+\.supabase\.co/storage/v1/object/public/', '/aqar/uploads/')
 WHERE image_url ~ '^https?://[a-z0-9]+\.supabase\.co/storage/v1/object/public/';
UPDATE properties SET thumbnail_url = regexp_replace(thumbnail_url, '^https?://[a-z0-9]+\.supabase\.co/storage/v1/object/public/', '/aqar/uploads/')
 WHERE thumbnail_url ~ '^https?://[a-z0-9]+\.supabase\.co/storage/v1/object/public/';
UPDATE properties SET contact_avatar = regexp_replace(contact_avatar, '^https?://[a-z0-9]+\.supabase\.co/storage/v1/object/public/', '/aqar/uploads/')
 WHERE contact_avatar ~ '^https?://[a-z0-9]+\.supabase\.co/storage/v1/object/public/';
UPDATE property_images SET url = regexp_replace(url, '^https?://[a-z0-9]+\.supabase\.co/storage/v1/object/public/', '/aqar/uploads/')
 WHERE url ~ '^https?://[a-z0-9]+\.supabase\.co/storage/v1/object/public/';
UPDATE property_images SET thumbnail_url = regexp_replace(thumbnail_url, '^https?://[a-z0-9]+\.supabase\.co/storage/v1/object/public/', '/aqar/uploads/')
 WHERE thumbnail_url ~ '^https?://[a-z0-9]+\.supabase\.co/storage/v1/object/public/';
UPDATE property_videos SET url = regexp_replace(url, '^https?://[a-z0-9]+\.supabase\.co/storage/v1/object/public/', '/aqar/uploads/')
 WHERE url ~ '^https?://[a-z0-9]+\.supabase\.co/storage/v1/object/public/';
UPDATE user_profiles SET avatar_url = regexp_replace(avatar_url, '^https?://[a-z0-9]+\.supabase\.co/storage/v1/object/public/', '/aqar/uploads/')
 WHERE avatar_url ~ '^https?://[a-z0-9]+\.supabase\.co/storage/v1/object/public/';

-- 2. "العمرانية" was created with its Arabic name only, so 009 copied the Arabic into name_en.
UPDATE areas SET name_en = 'Omraneya', name = 'Omraneya'
 WHERE name_ar = 'العمرانية' AND name_en ~ '[ء-ي]';
UPDATE areas SET slug = 'omraneya'
 WHERE name_en = 'Omraneya' AND slug = 'العمرانية'
   AND NOT EXISTS (SELECT 1 FROM areas WHERE slug = 'omraneya');
UPDATE properties p SET area_en = a.name_en, area = a.name_en
  FROM areas a
 WHERE p.area_id = a.id AND a.name_en = 'Omraneya' AND (p.area_en IS NULL OR p.area_en ~ '[ء-ي]');

-- 3. Land listings: how the land is registered (شهر عقاري، عقد ابتدائي، ...).
ALTER TABLE properties ADD COLUMN IF NOT EXISTS land_registration text;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'properties_land_registration_check') THEN
    ALTER TABLE properties ADD CONSTRAINT properties_land_registration_check CHECK (
      land_registration IS NULL OR land_registration IN
        ('registered', 'preliminary_contract', 'signature_validity', 'validity_enforcement', 'power_of_attorney', 'allocation')
    );
  END IF;
END $$;

COMMIT;
