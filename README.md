Projenin güvenlik açıkları gideriliyor.

## Sürümleme ve dal akışı

### Dallar
- `main`: Canlıya çıkan, yayınlanabilir kod. Doğrudan commit atılmaz.
- `development`: Geliştirmenin toplandığı dal.
- `feature/...`, `fix/...`, `docs/...`: Her iş için `development`'tan açılır, PR ile `development`'a girer.
- `hotfix/...`: Canlıdaki acil hata için `main`'den açılır.

### Sürüm numarası ([semver](https://semver.org): `vMAJOR.MINOR.PATCH`)
| Değişiklik | Örnek |
|---|---|
| Hata düzeltmesi (fix) | `v1.0.0` → `v1.0.1` |
| Geriye dönük uyumlu yeni özellik | `v1.0.1` → `v1.1.0` |
| Uyumsuz büyük değişiklik | `v1.1.0` → `v2.0.0` |

Sürümler `main` üzerindeki etiketlerle (tag) işaretlenir. Release dalı kullanılmaz; aynı anda birden fazla sürüm desteklemek gerekirse o zaman `release/1.x` açılır.

### Normal yayın (özellik ve fix'ler)
1. `feature/...` veya `fix/...` dalı açılır, PR ile `development`'a merge edilir.
2. Yayına hazır olunca `development` → `main` merge edilir.
3. `main` üzerinde yeni sürüm etiketi atılır:
   ```bash
   git tag -a v1.0.1 -m "v1.0.1"
   git push origin v1.0.1
   ```

### Canlıda acil hata (hotfix)
1. `main`'den `hotfix/...` dalı açılır ve düzeltilir.
2. Hem `main`'e hem `development`'a merge edilir.
3. `main` üzerinde yama etiketi atılır (ör. `v1.0.2`).

### Faydalı komutlar
```bash
git tag -l                      # etiket listesi
git diff v1.0.0..main           # bir sürümden bu yana değişenler
git checkout v1.0.0             # eski bir sürümü incele
```

### Sürüm geçmişi
- `v1.0.0`: Şirket ayarı (`company.enabled`) ve admin panelinden ayar yönetimi.
