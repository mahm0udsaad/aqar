/** Options and helpers shared by the listing wizard, listing pages and server actions. */

export type Lang = "ar" | "en"
export const tr = (lng: string, ar: string, en: string) => (lng === "ar" ? ar : en)

export const FINISHING = [
  { value: "none", ar: "بدون تشطيب", en: "Not finished" },
  { value: "semi", ar: "نصف تشطيب", en: "Semi-finished" },
  { value: "full", ar: "تشطيب كامل", en: "Fully finished" },
  { value: "super_lux", ar: "سوبر لوكس", en: "Super lux" },
  { value: "ultra_lux", ar: "ألترا سوبر لوكس", en: "Ultra super lux" },
  { value: "furnished", ar: "مفروش", en: "Furnished" },
] as const
export type Finishing = (typeof FINISHING)[number]["value"]

/** How a piece of land is registered (Egypt). */
export const LAND_REGISTRATION = [
  { value: "registered", ar: "مسجلة (شهر عقاري)", en: "Registered (real estate registry)" },
  { value: "preliminary_contract", ar: "عقد ابتدائي", en: "Preliminary contract" },
  { value: "signature_validity", ar: "صحة توقيع", en: "Signature validity ruling" },
  { value: "validity_enforcement", ar: "صحة ونفاذ", en: "Validity and enforcement ruling" },
  { value: "power_of_attorney", ar: "توكيل رسمي", en: "Power of attorney" },
  { value: "allocation", ar: "تخصيص", en: "Allocation" },
] as const
export type LandRegistration = (typeof LAND_REGISTRATION)[number]["value"]

export const PAYMENT_TYPES = [
  { value: "cash", ar: "كاش", en: "Cash" },
  { value: "installments", ar: "تقسيط", en: "Installments" },
  { value: "both", ar: "كاش أو تقسيط", en: "Cash or installments" },
] as const
export type PaymentType = (typeof PAYMENT_TYPES)[number]["value"]

export const REPORT_REASONS = [
  { value: "sold", ar: "العقار تم بيعه أو تأجيره", en: "Already sold or rented" },
  { value: "wrong_price", ar: "السعر غير صحيح", en: "Wrong price" },
  { value: "wrong_info", ar: "بيانات أو صور غير صحيحة", en: "Wrong details or photos" },
  { value: "duplicate", ar: "إعلان مكرر", en: "Duplicate listing" },
  { value: "fake", ar: "إعلان وهمي", en: "Fake listing" },
  { value: "scam", ar: "احتيال", en: "Scam" },
  { value: "other", ar: "سبب آخر", en: "Other" },
] as const
export type ReportReason = (typeof REPORT_REASONS)[number]["value"]

export const MIN_PHOTOS = 3
export const MAX_PHOTOS = 15

export function labelOf<T extends { value: string; ar: string; en: string }>(
  list: readonly T[],
  value: string | null | undefined,
  lng: string,
) {
  const item = list.find((i) => i.value === value)
  return item ? (lng === "ar" ? item.ar : item.en) : null
}

/**
 * Normalize an Egyptian mobile number to +20XXXXXXXXXX.
 * Accepts 01XXXXXXXXX, 1XXXXXXXXX, 201XXXXXXXXX, +201XXXXXXXXX, 00201XXXXXXXXX
 * (with spaces/dashes, Arabic-Indic digits too). Returns null if invalid.
 */
export function normalizeEgyptPhone(input: string | null | undefined): string | null {
  if (!input) return null
  const western = input.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
  let digits = western.replace(/[^\d]/g, "")
  if (digits.startsWith("0020")) digits = digits.slice(4)
  else if (digits.startsWith("20") && digits.length === 12) digits = digits.slice(2)
  if (digits.startsWith("0")) digits = digits.slice(1)
  if (!/^1[0125]\d{8}$/.test(digits)) return null
  return `+20${digits}`
}

/** "+201001234567" -> "201001234567" for wa.me links */
export function whatsappDigits(phone: string | null | undefined) {
  return (phone || "").replace(/[^\d]/g, "")
}

/** Local display: "+201001234567" -> "0100 123 4567" */
export function formatEgyptPhone(phone: string | null | undefined) {
  const n = normalizeEgyptPhone(phone)
  if (!n) return phone || ""
  const local = `0${n.slice(3)}`
  return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`
}

/** Suggested title, e.g. "شقة للبيع في سموحة 120م²" */
export function suggestTitle(opts: {
  lng: string
  categoryName?: string | null
  propertyType?: "sale" | "rent" | null
  place?: string | null
  size?: number | null
}) {
  const { lng, categoryName, propertyType, place, size } = opts
  if (!categoryName) return ""
  if (lng === "ar") {
    const purpose = propertyType === "rent" ? "للإيجار" : "للبيع"
    return [categoryName, purpose, place ? `في ${place}` : "", size ? `${size}م²` : ""].filter(Boolean).join(" ")
  }
  const purpose = propertyType === "rent" ? "for rent" : "for sale"
  return [categoryName, purpose, place ? `in ${place}` : "", size ? `${size}m²` : ""].filter(Boolean).join(" ")
}

/** Singular category nouns for generated titles ("شقة للبيع ..."), keyed by category slug. */
export const CATEGORY_SINGULAR: Record<string, { ar: string; en: string }> = {
  apartments: { ar: "شقة", en: "Apartment" },
  villas: { ar: "فيلا", en: "Villa" },
  townhouses: { ar: "تاون هاوس", en: "Townhouse" },
  penthouses: { ar: "بنتهاوس", en: "Penthouse" },
  land: { ar: "أرض", en: "Land" },
  commercial: { ar: "محل تجاري", en: "Commercial unit" },
}

export function categoryLabel(cat: { name?: string | null; name_ar?: string | null; name_en?: string | null } | null | undefined, lng: string) {
  if (!cat) return null
  return lng === "ar" ? cat.name_ar || cat.name || null : cat.name_en || cat.name || null
}

/** Inside the unit. `value` is the stored key (English, same as the admin form). */
export const FEATURES = [
  { value: "Air Conditioning", ar: "تكييف", en: "Air conditioning" },
  { value: "Balcony", ar: "بلكونة", en: "Balcony" },
  { value: "Built-in Wardrobes", ar: "دواليب حائط", en: "Built-in wardrobes" },
  { value: "Kitchen Appliances", ar: "مطبخ بالأجهزة", en: "Kitchen with appliances" },
  { value: "Dishwasher", ar: "غسالة أطباق", en: "Dishwasher" },
  { value: "Floorboards", ar: "أرضيات خشب", en: "Wooden floors" },
  { value: "Gas Cooking", ar: "غاز طبيعي", en: "Natural gas" },
  { value: "Internal Laundry", ar: "غرفة غسيل", en: "Laundry room" },
  { value: "Maid Room", ar: "غرفة خادمة", en: "Maid's room" },
  { value: "Private Garden", ar: "حديقة خاصة", en: "Private garden" },
  { value: "Private Roof", ar: "روف خاص", en: "Private roof" },
  { value: "View", ar: "إطلالة مميزة", en: "Nice view" },
  { value: "Pets Allowed", ar: "مسموح بالحيوانات الأليفة", en: "Pets allowed" },
  { value: "Parking", ar: "جراج / مكان سيارة", en: "Parking" },
  { value: "Garden", ar: "حديقة", en: "Garden" },
  { value: "Pool Access", ar: "استخدام حمام السباحة", en: "Pool access" },
  { value: "Gym Access", ar: "استخدام الجيم", en: "Gym access" },
] as const

/** In the building or compound. */
export const AMENITIES = [
  { value: "Elevator", ar: "أسانسير", en: "Elevator" },
  { value: "Security", ar: "أمن وحراسة", en: "Security" },
  { value: "Parking", ar: "جراج", en: "Parking" },
  { value: "Swimming Pool", ar: "حمام سباحة", en: "Swimming pool" },
  { value: "Gym", ar: "جيم", en: "Gym" },
  { value: "Garden", ar: "مساحات خضراء", en: "Green areas" },
  { value: "Playground", ar: "منطقة ألعاب أطفال", en: "Kids' playground" },
  { value: "Backup Generator", ar: "مولد كهرباء", en: "Backup generator" },
  { value: "Mosque", ar: "مسجد", en: "Mosque" },
  { value: "Shops", ar: "محلات وخدمات", en: "Shops and services" },
  { value: "Club House", ar: "كلوب هاوس", en: "Club house" },
  { value: "BBQ Area", ar: "منطقة شواء", en: "BBQ area" },
  { value: "Tennis Court", ar: "ملعب تنس", en: "Tennis court" },
  { value: "Sauna", ar: "ساونا", en: "Sauna" },
  { value: "Concierge", ar: "خدمة استقبال", en: "Concierge" },
  { value: "Rooftop Terrace", ar: "تراس على السطح", en: "Rooftop terrace" },
] as const

/** Label of a feature/amenity key in the page language; free text typed by a user is shown as written. */
export function featureLabel(value: string, lng: string) {
  const item = [...FEATURES, ...AMENITIES, ...LEGACY_FEATURE_LABELS].find((i) => i.value === value)
  return item ? (lng === "ar" ? item.ar : item.en) : value
}

/**
 * Names stored by listings added before the shared lists above existed. Display only:
 * they are not offered as choices in the forms.
 */
const LEGACY_FEATURE_LABELS = [
  { value: "Garage", ar: "جراج", en: "Garage" },
  { value: "Roof Terrace", ar: "تراس على السطح", en: "Roof terrace" },
  { value: "Private Terrace", ar: "تراس خاص", en: "Private terrace" },
  { value: "Central AC", ar: "تكييف مركزي", en: "Central AC" },
  { value: "Wifi", ar: "واي فاي", en: "Wi-Fi" },
  { value: "High-Speed Internet", ar: "إنترنت فائق السرعة", en: "High-speed internet" },
  { value: "Furnished", ar: "مفروش", en: "Furnished" },
  { value: "Community Pool", ar: "حمام سباحة مشترك", en: "Community pool" },
  { value: "Concierge Service", ar: "خدمة استقبال", en: "Concierge service" },
  { value: "Conference Rooms", ar: "قاعات اجتماعات", en: "Conference rooms" },
  { value: "Reception Area", ar: "منطقة استقبال", en: "Reception area" },
  { value: "Luxury Finishes", ar: "تشطيبات فاخرة", en: "Luxury finishes" },
  { value: "Near Metro", ar: "قريب من المترو", en: "Near metro" },
  { value: "Nile View", ar: "إطلالة على النيل", en: "Nile view" },
] as const

export const MAX_LISTING_VIDEOS = 3

const COORDS = /(-?\d{1,2}\.\d{3,})\s*,\s*(-?\d{1,3}\.\d{3,})/

/**
 * Turns what a person pastes from Google Maps (an embed <iframe>, a maps link with coordinates,
 * or plain "lat, lng") into a safe embed address. Returns null for anything else.
 */
export function mapEmbedFromInput(input: string | null | undefined): { url: string; lat: number | null; lng: number | null } | null {
  let s = (input || "").trim()
  if (!s) return null
  const src = s.match(/src=["']([^"']+)["']/i)
  if (src) s = src[1]
  s = s.replace(/&amp;/g, "&")

  const coords = s.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) || s.match(/[?&](?:q|ll|query|center)=(-?\d+\.\d+)(?:,|%2C)(-?\d+\.\d+)/i) || s.match(COORDS)
  if (coords) {
    const lat = Number(coords[1])
    const lng = Number(coords[2])
    if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
      return { url: `https://maps.google.com/maps?q=${lat},${lng}&z=16&output=embed`, lat, lng }
    }
  }

  try {
    const u = new URL(s)
    if (u.protocol !== "https:") return null
    const host = u.hostname.replace(/^www\./, "")
    if (host === "google.com" && u.pathname.startsWith("/maps/embed")) return { url: u.toString(), lat: null, lng: null }
    if (host === "maps.google.com" && u.searchParams.get("output") === "embed") return { url: u.toString(), lat: null, lng: null }
  } catch {}
  return null
}

/** Land has no rooms, bathrooms, floors or finishing. */
export function isLandCategory(c: { slug?: string | null; name?: string | null; name_ar?: string | null; name_en?: string | null } | null | undefined) {
  if (!c) return false
  if (c.slug === "land" || c.slug === "lands") return true
  return /\bland\b|أرض|اراضي|أراضي/i.test([c.name, c.name_ar, c.name_en].filter(Boolean).join(" "))
}

/** Shops and offices: rooms are optional. */
export function isCommercialCategory(c: { slug?: string | null; name_en?: string | null } | null | undefined) {
  return !!c && (c.slug === "commercial" || /commercial|shop|office/i.test(c.name_en || ""))
}
