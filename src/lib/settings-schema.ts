/**
 * Single source of truth for settings editable from the admin panel.
 * The form (SettingsTab) renders from this list and the API
 * (/api/admin/settings) uses it as an allow-list + validator.
 */

export type SettingType = 'text' | 'textarea' | 'number' | 'boolean' | 'url' | 'time' | 'list'

export type SettingGroupId =
  | 'contact'
  | 'company'
  | 'workingHours'
  | 'social'
  | 'business'
  | 'stats'
  | 'seo'
  | 'location'

export interface SettingField {
  key: string
  label: string
  help?: string
  type: SettingType
  group: SettingGroupId
  /** Only visible/editable while company.enabled is true */
  requiresCompany?: boolean
}

export interface SettingGroup {
  id: SettingGroupId
  title: string
  description: string
}

export const SETTING_GROUPS: SettingGroup[] = [
  { id: 'contact', title: 'İletişim (Danışman)', description: 'Danışmanın kişisel telefon ve e-posta bilgileri.' },
  { id: 'company', title: 'Şirket', description: 'Şirket varsa logo ve ofis bilgileri. Şirket kapalıyken ofis alanları sitede ve burada görünmez.' },
  { id: 'workingHours', title: 'Çalışma Saatleri', description: 'Sitenin altında gösterilen genel çalışma saatleri.' },
  { id: 'social', title: 'Sosyal Medya', description: 'Sosyal medya hesap adresleri. Boş bırakılan hesap sitede gösterilmez.' },
  { id: 'business', title: 'İş Bilgileri', description: 'Arama motorları için işletme kategorisi bilgileri.' },
  { id: 'stats', title: 'İstatistikler', description: 'Ana sayfada gösterilen rakamlar.' },
  { id: 'seo', title: 'SEO', description: 'Arama motorları için bilgiler.' },
  { id: 'location', title: 'Konum', description: 'Arama motorları için konum bilgileri.' },
]

const f = (
  group: SettingGroupId,
  key: string,
  label: string,
  type: SettingType,
  help?: string,
  requiresCompany?: boolean
): SettingField => ({ key, label, type, group, help, ...(requiresCompany ? { requiresCompany } : {}) })

const co = (key: string, label: string, type: SettingType, help?: string) =>
  f('company', key, label, type, help, true)

const addressFields = (lang: 'tr' | 'en', name: string): SettingField[] => [
  co(`company.address.${lang}.street`, `Sokak / Cadde (${name})`, 'text'),
  co(`company.address.${lang}.city`, `Şehir (${name})`, 'text'),
  co(`company.address.${lang}.postalCode`, `Posta kodu (${name})`, 'text'),
  co(`company.address.${lang}.country`, `Ülke (${name})`, 'text'),
  co(`company.address.${lang}.full`, `Tam adres (${name})`, 'textarea', 'Sitede görünen adres metni.'),
]

export const SETTING_FIELDS: SettingField[] = [
  // İletişim
  f('contact', 'company.phone', 'Telefon', 'text', 'Danışmanın telefon numarası.'),
  f('contact', 'company.email', 'E-posta', 'text', 'İletişim formu ve sitede görünen e-posta adresi.'),

  // Şirket
  f('company', 'company.enabled', 'Şirket var', 'boolean', 'Açıksa şirket logosu ve ofis bilgileri sitede gösterilir.'),
  co('company.logoUrl', 'Logo (açık zemin)', 'text', 'Örn: /images/logo.png veya tam adres.'),
  co('company.logoWhiteUrl', 'Logo (koyu zemin)', 'text', 'Beyaz logo. Örn: /images/logo-beyaz.png'),
  co('company.officeName.tr', 'Ofis adı (Türkçe)', 'text'),
  co('company.officeName.en', 'Ofis adı (İngilizce)', 'text'),
  co('company.officePhone', 'Ofis telefonu', 'text'),
  co('company.officeEmail', 'Ofis e-postası', 'text'),
  ...addressFields('tr', 'Türkçe'),
  ...addressFields('en', 'İngilizce'),
  co('company.officeWorkingHours.weekdays.opens', 'Hafta içi açılış', 'time', 'SS:DD biçiminde, örn. 09:00'),
  co('company.officeWorkingHours.weekdays.closes', 'Hafta içi kapanış', 'time', 'SS:DD biçiminde, örn. 18:00'),
  co('company.officeWorkingHours.saturday.opens', 'Cumartesi açılış', 'time', 'Kapalıysa Closed yazın.'),
  co('company.officeWorkingHours.saturday.closes', 'Cumartesi kapanış', 'time', 'Kapalıysa Closed yazın.'),
  co('company.officeWorkingHours.sunday.opens', 'Pazar açılış', 'time', 'Kapalıysa Closed yazın.'),
  co('company.officeWorkingHours.sunday.closes', 'Pazar kapanış', 'time', 'Kapalıysa Closed yazın.'),

  // Çalışma saatleri
  f('workingHours', 'workingHours.opens', 'Açılış saati', 'time', 'SS:DD biçiminde, örn. 09:00'),
  f('workingHours', 'workingHours.closes', 'Kapanış saati', 'time', 'SS:DD biçiminde, örn. 18:00'),

  // Sosyal medya
  f('social', 'social.instagramUrl', 'Instagram', 'url'),
  f('social', 'social.youtubeUrl', 'YouTube', 'url'),
  f('social', 'social.facebookUrl', 'Facebook', 'url'),
  f('social', 'social.twitterUrl', 'X (Twitter)', 'url'),
  f('social', 'social.linkedinUrl', 'LinkedIn', 'url'),
  f('social', 'social.whatsappNumber', 'WhatsApp numarası', 'text', 'Ülke koduyla, örn. +905551234567'),


  // İş bilgileri
  f('business', 'business.classification', 'Sınıflandırma', 'text'),
  f('business', 'business.category', 'Kategori', 'text'),

  // İstatistikler
  f('stats', 'stats.yearsOfExperience', 'Deneyim yılı', 'number'),
  f('stats', 'stats.happyClients', 'Mutlu müşteri sayısı', 'number'),

  // SEO
  f('seo', 'seo.twitterHandle', 'X (Twitter) kullanıcı adı', 'text', 'Örn: @kullanici'),
  f('seo', 'seo.googleVerification', 'Google doğrulama kodu', 'text'),

  // Konum
  f('location', 'location.region', 'Bölge kodu', 'text', 'Örn: TR-10'),
  f('location', 'location.placename', 'Yer adı', 'text'),
  f('location', 'location.position', 'Koordinat', 'text', 'Örn: 39.6484, 27.8826'),
  f('location', 'location.icbm', 'ICBM koordinatı', 'text', 'Örn: 39.6484, 27.8826'),


]

const FIELD_MAP = new Map(SETTING_FIELDS.map((field) => [field.key, field]))

export function getFieldMap(): Map<string, SettingField> {
  return FIELD_MAP
}

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/
const MAX_TEXT = 2000

/** Returns an error message (Turkish) or null when the value is valid. */
export function validateSettingValue(field: SettingField, value: unknown): string | null {
  switch (field.type) {
    case 'number':
      return typeof value === 'number' && Number.isFinite(value) && value >= 0
        ? null
        : 'Geçerli bir sayı girin.'
    case 'boolean':
      return typeof value === 'boolean' ? null : 'Açık veya kapalı olmalı.'
    case 'url': {
      if (typeof value !== 'string' || value.length > MAX_TEXT) return 'Geçerli bir adres girin.'
      if (value === '') return null
      try {
        const u = new URL(value)
        return u.protocol === 'http:' || u.protocol === 'https:' ? null : 'Adres http:// veya https:// ile başlamalı.'
      } catch {
        return 'Geçerli bir adres girin.'
      }
    }
    case 'time':
      return typeof value === 'string' && (value === 'Closed' || TIME_RE.test(value))
        ? null
        : 'SS:DD biçiminde (örn. 09:00) veya Closed yazın.'
    case 'list':
      return Array.isArray(value) && value.length <= 100 && value.every((v) => typeof v === 'string' && v.length <= 200)
        ? null
        : 'Virgülle ayrılmış bir liste girin.'
    case 'text':
    case 'textarea':
      return typeof value === 'string' && value.length <= MAX_TEXT
        ? null
        : `En fazla ${MAX_TEXT} karakter girin.`
  }
}

/** Nested config object -> flat map limited to schema keys that exist in it. */
export function flattenToSettings(config: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const field of SETTING_FIELDS) {
    let current: unknown = config
    for (const part of field.key.split('.')) {
      if (current && typeof current === 'object' && part in current) {
        current = (current as Record<string, unknown>)[part]
      } else {
        current = undefined
        break
      }
    }
    if (current !== undefined) out[field.key] = current
  }
  return out
}

/** Flat dotted-key map -> nested object (for saveConfigToDB). */
export function nestSettings(flat: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(flat)) {
    const parts = key.split('.')
    let current: Record<string, unknown> = result
    for (let i = 0; i < parts.length - 1; i++) {
      current = (current[parts[i]] ??= {}) as Record<string, unknown>
    }
    current[parts[parts.length - 1]] = value
  }
  return result
}
