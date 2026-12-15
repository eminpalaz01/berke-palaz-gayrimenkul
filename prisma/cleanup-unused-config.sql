-- Kullanılmayan ayar anahtarlarını `configs` tablosundan siler.
-- Kodda (src/) hiçbir yerde okunmayan anahtarlar tespit edildi (2026-12-15).
-- ÇALIŞTIRMADAN ÖNCE: veritabanı yedeği alın, önce 1. adımdaki SELECT ile silinecek satırlara bakın.
--
-- Silinenler:
--   analytics.*                       -> kodda hiçbir yerde okunmuyor
--   features.*                        -> kodda hiçbir yerde okunmuyor
--   maps.*                            -> kodda hiçbir yerde okunmuyor
--   site.*, locales.*                 -> değerler .env'den okunuyor (NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_SUPPORTED_LOCALES ...)
--   business.type/services/areas/established/licenseNumber/priceRange
--                                     -> okunmuyor (yalnızca business.category ve business.classification kullanılıyor)
--   seo.keywords/author/robots        -> okunmuyor (metadata anahtar kelimeleri messages/ dosyalarından geliyor;
--                                        yalnızca seo.googleVerification ve seo.twitterHandle kullanılıyor)
--   company.personalWorkingHours.*    -> okunmuyor
--   company.offices.*                 -> okunmuyor
--   media.concretePlants.*, media.contactMaps.*  -> okunmuyor (yalnızca media.heroVideoId kullanılıyor)
--
-- Tüm anahtar adları 'configs' tablosunun `key` sütunundadır.
-- Aşağıda SQL Server (schema.prisma / schema.mssql.prisma) ve MySQL (schema.mysql.prisma) için ayrı bölümler var;
-- kullandığınız veritabanının bölümünü çalıştırın.


/* ============================================================
   SQL SERVER
   ============================================================ */

-- 1) Önizleme: silinecek satırlar
SELECT [key], [value]
FROM configs
WHERE [key] LIKE 'analytics.%'
   OR [key] LIKE 'features.%'
   OR [key] LIKE 'maps.%'
   OR [key] LIKE 'site.%'
   OR [key] LIKE 'locales.%'
   OR [key] IN (
        'business.type', 'business.services', 'business.areas',
        'business.established', 'business.licenseNumber', 'business.priceRange',
        'seo.keywords', 'seo.author', 'seo.robots'
      )
   OR [key] LIKE 'company.personalWorkingHours.%'
   OR [key] LIKE 'company.offices.%'
   OR [key] LIKE 'media.concretePlants.%'
   OR [key] LIKE 'media.contactMaps.%'
ORDER BY [key];

-- 2) Silme
BEGIN TRANSACTION;

DELETE FROM configs
WHERE [key] LIKE 'analytics.%'
   OR [key] LIKE 'features.%'
   OR [key] LIKE 'maps.%'
   OR [key] LIKE 'site.%'
   OR [key] LIKE 'locales.%'
   OR [key] IN (
        'business.type', 'business.services', 'business.areas',
        'business.established', 'business.licenseNumber', 'business.priceRange',
        'seo.keywords', 'seo.author', 'seo.robots'
      )
   OR [key] LIKE 'company.personalWorkingHours.%'
   OR [key] LIKE 'company.offices.%'
   OR [key] LIKE 'media.concretePlants.%'
   OR [key] LIKE 'media.contactMaps.%';

-- Silinen satır sayısı beklediğiniz gibiyse:
COMMIT TRANSACTION;
-- Beklenmedik bir sonuç varsa COMMIT yerine: ROLLBACK TRANSACTION;


/* ============================================================
   MYSQL
   ============================================================ */

-- 1) Önizleme: silinecek satırlar
-- SELECT `key`, `value`
-- FROM configs
-- WHERE `key` LIKE 'analytics.%'
--    OR `key` LIKE 'features.%'
--    OR `key` LIKE 'maps.%'
--    OR `key` LIKE 'site.%'
--    OR `key` LIKE 'locales.%'
--    OR `key` IN (
--         'business.type', 'business.services', 'business.areas',
--         'business.established', 'business.licenseNumber', 'business.priceRange',
--         'seo.keywords', 'seo.author', 'seo.robots'
--       )
--    OR `key` LIKE 'company.personalWorkingHours.%'
--    OR `key` LIKE 'company.offices.%'
--    OR `key` LIKE 'media.concretePlants.%'
--    OR `key` LIKE 'media.contactMaps.%'
-- ORDER BY `key`;

-- 2) Silme
-- START TRANSACTION;
--
-- DELETE FROM configs
-- WHERE `key` LIKE 'analytics.%'
--    OR `key` LIKE 'features.%'
--    OR `key` LIKE 'maps.%'
--    OR `key` LIKE 'site.%'
--    OR `key` LIKE 'locales.%'
--    OR `key` IN (
--         'business.type', 'business.services', 'business.areas',
--         'business.established', 'business.licenseNumber', 'business.priceRange',
--         'seo.keywords', 'seo.author', 'seo.robots'
--       )
--    OR `key` LIKE 'company.personalWorkingHours.%'
--    OR `key` LIKE 'company.offices.%'
--    OR `key` LIKE 'media.concretePlants.%'
--    OR `key` LIKE 'media.contactMaps.%';
--
-- COMMIT;   -- sorun varsa: ROLLBACK;
