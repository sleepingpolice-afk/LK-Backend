# 🎯 START HERE - Cara Deploy LintasKode Backend

## Tl;dr - Deploy Sekarang

```bash
# 1. Upload folder ini ke VPS atau clone ke VPS
ssh root@your-vps-ip
cd /opt
git clone YOUR_REPO_URL

# 2. Setup
cd LintasKode-BE
cp .env.production .env
nano .env  # Edit password!

# 3. Deploy
chmod +x deploy.sh
./deploy.sh

# Done! ✅
```

## 📦 Yang Sudah Ready

✅ **Docker Setup** - tinggal run
✅ **Database (PostgreSQL)** - auto setup
✅ **API Endpoints** - sudah jalan
✅ **36 Jobs Data** - auto seed
✅ **Analytics** - klik tracking

## 🔗 Link Eksternal Kamu

Setelah deploy ke VPS:

```
http://YOUR_VPS_IP:3000
```

Contoh:
```
http://123.45.67.89:3000
http://123.45.67.89:3000/api/jobs
http://123.45.67.89:3000/api/analytics
```

## 📚 Dokumentasi

1. **`QUICK-START.md`** ⚡ - Instruksi cepat
2. **`deploy-guide.md`** 📖 - Panduan lengkap
3. **`README.md`** 📋 - Info project

## 🔍 Endpoints yang Tersedia

- `GET /health` - Health check
- `GET /api/jobs` - Semua jobs (36 jobs)
- `GET /api/jobs/:slug` - Job detail
- `POST /api/click` - Track apply clicks
- `GET /api/analytics` - Analytics data

## 📝 Checklist

- [ ] Upload files ke VPS
- [ ] Install Docker di VPS
- [ ] Edit password di .env
- [ ] Run deploy.sh
- [ ] Test: curl http://localhost:3000/health
- [ ] Done!

## 🆘 Masalah?

Cek:
- `docker-compose logs -f`
- `docker-compose ps`
- `QUICK-START.md` untuk troubleshooting

---

**Mulai dari sini → `QUICK-START.md`**

