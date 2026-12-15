# Admin Ayarlar Sekmesi — Tasarım

## Amaç
Veritabanındaki `configs` tablosundaki ayarlar şu an yalnızca doğrudan DB'den değiştirilebiliyor. Admin panelinden, teknik bilgi gerektirmeden yönetilebilsin.

## Hedefler
- Admin panelinde "Ayarlar" sekmesi; ayarlar gruplanmış, Türkçe etiket ve kısa açıklamalı.
- `company.enabled` anahtarı her zaman görünür. Kapalıyken şirket alanları görünmez ve kaydedilemez.

## Hedef Dışı
- `site.*`, `locales.*` gibi sistem ayarları (yanlış değer siteyi bozar).
- Ayar geçmişi / geri alma.

## Yaklaşım (seçilen: tek alan listesi)
`src/lib/settings-schema.ts`: her alan için `key`, `label`, `help`, `type` (text | textarea | number | boolean | list | url | time), `group`, `requiresCompany`. UI formu bu listeden çizilir; API aynı listeyi izin listesi ve doğrulama için kullanır.
Reddedilenler: elle yazılmış grup formları (tekrar, çift doğrulama), ham anahtar-değer tablosu (kullanıcı dostu değil).

## Gruplar
İletişim (kişisel telefon/e-posta), Şirket (toggle + logo yolları + ofis adı/telefon/e-posta/adres/saatler/ofisler), Çalışma Saatleri, Sosyal Medya, Haritalar, İş Bilgileri, İstatistik, SEO, Konum, Özellikler, Analitik.

## API
`GET/PUT /api/admin/settings`: `admin_token` çerezi + `db.admin.verifySession` ile korunur (mevcut admin route deseni). PUT yalnızca şemadaki anahtarları kabul eder, türü doğrular, `requiresCompany` alanlarını şirket kapalıyken reddeder, `saveConfigToDB` ile yazar.

## Kısıtlar / Notlar
- `/api/config` 5 dk CDN önbelleği kullanıyor; değişiklik gecikmeli yansıyabilir (panelde not).
- `saveConfigToDB` yalnızca gönderilen anahtarları yazar (upsert).

## Kararlar (builder)
- Kişisel telefon/e-posta her zaman düzenlenebilir.
- Footer adresi şirkete bağlı kabul edildi.
