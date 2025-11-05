# ⚡ Quick Start - LintasKode Backend

## Untuk Deploy ke VPS kamu

### 🚀 Cara Cepat (Copy-Paste)

```bash
# 1. Clone atau upload folder ini ke VPS kamu
cd /opt  # atau folder lain
# Upload files dengan SCP atau clone dari Git

# 2. Setup environment
cd LintasKode-BE
cp .env.production .env
nano .env  # Edit password database di sini!

# 3. Deploy
chmod +x deploy.sh
./deploy.sh

# Done! API jalan di http://your-vps-ip:3000
```

### 📋 File yang Udah Disiapkan

✅ `docker-compose.yml` - Setup container
✅ `Dockerfile` - Build image
✅ `deploy.sh` - Script deployment
✅ `.env.production` - Environment template
✅ `nginx.conf` - Nginx config
✅ `deploy-guide.md` - Panduan lengkap

### 🔧 Sebelum Deploy, Install Docker di VPS

```bash
# Install Docker & Docker Compose
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh
apt install docker-compose -y
```

### 📝 Edit .env

Wajib ubah:
```env
DB_PASSWORD=PasswordYangKuatDisini  # Ganti ini!
CORS_ORIGIN=https://your-frontend.com  # Domain FE kamu
```

### ✅ Test Setelah Deploy

```bash
# Health check
curl http://localhost:3000/health

# Get jobs
curl http://localhost:3000/api/jobs
```

### 🌐 Setup Domain (Optional)

1. Point DNS A record ke IP VPS
2. Setup Nginx:
   ```bash
   cp nginx.conf /etc/nginx/sites-available/lintaskode
   ln -s /etc/nginx/sites-available/lintaskode /etc/nginx/sites-enabled/
   nano /etc/nginx/sites-available/lintaskode  # Edit domain
   nginx -t
   systemctl reload nginx
   ```
3. Setup SSL:
   ```bash
   apt install certbot python3-certbot-nginx -y
   certbot --nginx -d your-domain.com
   ```

### 🔗 Link Eksternal yang Bisa Dipakai

Setelah deploy, kamu punya:

- API Base URL: `http://your-vps-ip:3000`
- With Domain: `http://your-domain.com`
- Health: `http://your-domain.com/health`
- Jobs: `http://your-domain.com/api/jobs`
- Analytics: `http://your-domain.com/api/analytics`

### 🛠️ Command Penting

```bash
# Lihat logs
docker-compose logs -f

# Restart
docker-compose restart

# Stop
docker-compose down

# Start
docker-compose up -d
```

### 📚 Baca Panduan Lengkap

Lihat `deploy-guide.md` untuk detail lengkap tentang:
- Troubleshooting
- Database backup
- Security checklist
- Advanced configuration

---

**Selamat Deploy! 🎉**


