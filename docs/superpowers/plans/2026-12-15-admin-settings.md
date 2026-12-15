# Admin Ayarlar Sekmesi Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Admin panelinde, DB'deki uygulama ayarlarını Türkçe etiketli formlarla yönetmek; şirket alanları yalnızca `company.enabled` açıkken görünür/kaydedilir.

**Architecture:** `settings-schema.ts` tek kaynak (alan listesi + doğrulama). `/api/admin/settings` (GET/PUT) şemaya göre okur/yazar. `SettingsTab` bileşeni şemadan form çizer ve `AdminPage`'e yeni sekme olarak eklenir.

**Tech Stack:** Next.js (App Router), TypeScript, Prisma `configs` tablosu, `config-service.ts` (`loadConfigFromDB`, `saveConfigToDB`), mevcut `ui/` bileşenleri. Projede test çerçevesi yok; yeni bağımlılık eklenmez, doğrulama `tsc`, `next lint` ve elle API/UI kontrolüyle yapılır.

**Spec:** `docs/superpowers/specs/2026-12-15-admin-settings-design.md`

## Global Constraints
- Admin route kimlik doğrulaması: `cookies().get('admin_token')` + `db.admin.verifySession(token)` (bkz. `src/app/api/admin/change-password/route.ts`); route `withApiSecurity(handler, SecurityPresets.NONE)` ile sarılır.
- Şemada olmayan anahtar kaydedilmez (izin listesi). `site.*` ve `locales.*` şemaya girmez.
- `requiresCompany` alanları `company.enabled !== true` iken GET'te dönmez, PUT'ta reddedilir (400).
- Arayüz metinleri Türkçe; teknik anahtar adı kullanıcıya gösterilmez.
- Kaydetme `saveConfigToDB` ile yapılır (yalnızca gönderilen anahtarlar upsert edilir).

## Review Focus
- Şirket kapalıyken PUT ile `company.officeName.tr` gönderilmesi → 400, hiçbir şey yazılmaz.
- PUT gövdesinde şemada olmayan anahtar (`site.url`) → 400, hiçbir şey yazılmaz.
- Giriş yapılmamış istek (çerez yok / geçersiz token) → 401.
- Tür hatası (sayı alanına metin, geçersiz URL, `HH:MM` olmayan saat) → 400 ve alan adıyla mesaj.
- Şirket toggle'ı kapatılıp kaydedilince form şirket alanlarını anında gizler; açılınca tekrar gösterir (kayıt öncesi de, yerel durumdan).

---

### Task 1: Ayar şeması ve doğrulama

**Files:**
- Create: `src/lib/settings-schema.ts`

**Interfaces:**
- Produces:
  - `type SettingType = 'text' | 'textarea' | 'number' | 'boolean' | 'url' | 'time' | 'list'`
  - `interface SettingField { key: string; label: string; help?: string; type: SettingType; group: SettingGroupId; requiresCompany?: boolean }`
  - `type SettingGroupId = 'contact' | 'company' | 'workingHours' | 'social' | 'maps' | 'business' | 'stats' | 'seo' | 'location' | 'features' | 'analytics'`
  - `const SETTING_GROUPS: { id: SettingGroupId; title: string; description: string; requiresCompany?: boolean }[]`
  - `const SETTING_FIELDS: SettingField[]`
  - `function getFieldMap(): Map<string, SettingField>`
  - `function validateSettingValue(field: SettingField, value: unknown): string | null` (hata mesajı veya `null`)
  - `function flattenToSettings(config: Record<string, any>): Record<string, unknown>` (iç içe config → şemadaki anahtarlara düz harita)

- [ ] **Step 1:** `SETTING_GROUPS` ve `SETTING_FIELDS` tanımla. Kaynak anahtarlar `DEFAULT_CONFIG` (`src/lib/config-service.ts`): contact = `company.phone`, `company.email`; `company.enabled` (boolean, grup `company`, `requiresCompany` YOK), `company.logoUrl`, `company.logoWhiteUrl`, `company.officeName.{tr,en}`, `company.officePhone`, `company.officeEmail`, `company.address.{tr,en}.{street,city,postalCode,country,full}`, `company.officeWorkingHours.{weekdays,saturday,sunday}.{opens,closes}` (hepsi `requiresCompany: true`); `workingHours.opens/closes`; `social.*Url` + `social.whatsappNumber`; `maps.googleMapsUrl/yandexMapsUrl`; `business.*` (`services`, `areas` list); `stats.*` (number); `seo.*` (`keywords` list); `location.*`; `features.*` (boolean); `analytics.*`. Her alan için Türkçe `label` ve tek cümlelik `help`.
- [ ] **Step 2:** `validateSettingValue`: `number` → sonlu sayı; `boolean` → boolean; `url` → boş veya `http(s)://` ile başlayan geçerli URL; `time` → `^([01]\d|2[0-3]):[0-5]\d$` ya da `Closed`; `list` → string dizisi; `text`/`textarea` → string, en fazla 2000 karakter.
- [ ] **Step 3:** `flattenToSettings`: şemadaki her alan için `key` yolunu nokta ile gez, bulunan değeri haritaya yaz.
- [ ] **Step 4:** Doğrula: `npx tsc --noEmit` — Beklenen: bu dosyada hata yok.
- [ ] **Step 5:** Commit (kullanıcı onayıyla): `git add src/lib/settings-schema.ts`.

### Task 2: Admin ayarlar API'si

**Files:**
- Create: `src/app/api/admin/settings/route.ts`

**Interfaces:**
- Consumes: Task 1 (`SETTING_FIELDS`, `getFieldMap`, `validateSettingValue`, `flattenToSettings`), `loadConfigFromDB`, `saveConfigToDB` (`@/lib/config-service`), `db.admin.verifySession`.
- Produces:
  - `GET /api/admin/settings` → `{ success: true, values: Record<string, unknown>, companyEnabled: boolean }`; `requiresCompany` alanları şirket kapalıyken `values` içinde yer almaz.
  - `PUT /api/admin/settings` gövde `{ values: Record<string, unknown> }` → `{ success: true }` veya `{ success: false, error: string }` (400/401).

- [ ] **Step 1:** Ortak `authenticate()` yardımcısı: çerez yoksa 401 `Oturum bulunamadı`, geçersizse 401 `Geçersiz oturum`.
- [ ] **Step 2:** GET: `loadConfigFromDB` → `flattenToSettings` → şirket kapalıysa `requiresCompany` anahtarlarını çıkar. `Cache-Control: no-store`.
- [ ] **Step 3:** PUT: bilinmeyen anahtar → 400; her değeri `validateSettingValue` ile doğrula (hata → 400, `"<label>: <mesaj>"`); etkin şirket durumu = gelen `company.enabled` varsa o, yoksa mevcut DB değeri; kapalıysa gelen `requiresCompany` anahtarı → 400. Hata yoksa tek `saveConfigToDB` çağrısı için düz haritayı iç içe nesneye çevir (anahtarı `.` ile böl).
- [ ] **Step 4:** Doğrulama (dev sunucu açıkken, admin girişi yapılmış çerezle): `GET` 200; çerezsiz 401; PUT `{values:{"site.url":"x"}}` 400; şirket kapalıyken PUT `{values:{"company.officeName.tr":"x"}}` 400; `{values:{"stats.happyClients":150}}` 200 ve GET'te 150.
- [ ] **Step 5:** Commit (onayla).

### Task 3: Ayarlar sekmesi arayüzü

**Files:**
- Create: `src/components/admin/SettingsTab.tsx`
- Modify: `src/components/admin/AdminPage.tsx` (sekme listesi ve içerik alanı; `activeTab === 'settings'`)

**Interfaces:**
- Consumes: Task 1 şema dışa aktarımları, Task 2 GET/PUT sözleşmesi.
- Produces: `export function SettingsTab(): JSX.Element` (kendi veri çekme/kaydetme durumunu yönetir; prop almaz).

- [ ] **Step 1:** `SettingsTab`: mount'ta GET; `SETTING_GROUPS` sırasıyla kartlar çiz; alan türüne göre `Input`/`Textarea`/onay kutusu/saat girişi; `list` türü virgülle ayrılmış metin olarak düzenlenir. Grup `requiresCompany` ise veya alan `requiresCompany` ise ve yerel `company.enabled` false ise gizle (yerel durumdan, kayıt beklemeden).
- [ ] **Step 2:** Kaydet butonu: yalnızca değişen anahtarları PUT eder; başarıda "Kaydedildi. Değişikliklerin sitede görünmesi birkaç dakika sürebilir." (5 dk önbellek notu); hatada API'nin `error` metnini gösterir.
- [ ] **Step 3:** `AdminPage.tsx`: mevcut sekme düğmeleri desenine "Ayarlar" ekle, `activeTab === 'settings'` iken `<SettingsTab />` render et; mevcut veri çekme `useEffect`'i settings için bir şey çekmez.
- [ ] **Step 4:** Doğrula: `npx tsc --noEmit`, `npx next lint` — Beklenen: yeni hata yok. Elle: `/admin` → Ayarlar; şirket toggle'ını aç/kapat, şirket kartlarının gizlenip göründüğünü; bir sayıyı kaydedip sayfayı yenileyince kalıcı olduğunu kontrol et.
- [ ] **Step 5:** Commit (onayla).
