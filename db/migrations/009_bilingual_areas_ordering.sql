-- Aqar: bilingual area names, admin-pinned listing order, and "listing removed" notices.
-- Idempotent and PostgreSQL 10 compatible.
BEGIN;

-- 1. Areas get a separate Arabic and English name. `name` stays as the stable key (= English name).
ALTER TABLE areas ADD COLUMN IF NOT EXISTS name_ar text;
ALTER TABLE areas ADD COLUMN IF NOT EXISTS name_en text;

UPDATE areas SET name_en = name WHERE name_en IS NULL OR name_en = '';

-- Fill Arabic names from the Egypt locations list where the English name or slug matches.
UPDATE areas a
   SET name_ar = l.name_ar
  FROM locations l
 WHERE (a.name_ar IS NULL OR a.name_ar = '')
   AND (lower(l.name_en) = lower(a.name_en) OR l.slug = a.slug);

UPDATE areas SET name_ar = name WHERE name_ar IS NULL OR name_ar = '';

-- 2. Every listing carries its area name in both languages, so each site shows its own language.
ALTER TABLE properties ADD COLUMN IF NOT EXISTS area_ar text;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS area_en text;

-- Listings linked to an admin-managed area
UPDATE properties p
   SET area_ar = a.name_ar, area_en = a.name_en
  FROM areas a
 WHERE p.area_id = a.id AND p.area_ar IS NULL;

-- Owner listings: the area is the chosen city/governorate when the stored name matches it
UPDATE properties p
   SET area_ar = l.name_ar, area_en = l.name_en
  FROM locations l
 WHERE p.area_ar IS NULL AND p.location_id = l.id AND p.area IN (l.name_ar, l.name_en);

-- Any other name matching a known location
UPDATE properties p
   SET area_ar = l.name_ar, area_en = l.name_en
  FROM locations l
 WHERE p.area_ar IS NULL AND p.area IN (l.name_ar, l.name_en);

-- Free text typed by the owner: same text in both languages
UPDATE properties SET area_ar = area, area_en = area WHERE area_ar IS NULL;

-- 3. Admin-pinned order. NULL = not pinned; unpinned listings sort by first upload date (newest first).
ALTER TABLE properties ADD COLUMN IF NOT EXISTS pin_rank integer;
CREATE INDEX IF NOT EXISTS properties_public_order_idx ON properties (pin_rank, created_at DESC);

-- 4. Owners are told when an admin removes their listing.
ALTER TABLE user_notifications DROP CONSTRAINT IF EXISTS user_notifications_kind_check;
ALTER TABLE user_notifications ADD CONSTRAINT user_notifications_kind_check
  CHECK (kind IN ('message', 'listing_approved', 'listing_rejected', 'listing_reported', 'listing_removed', 'account'));

COMMIT;
