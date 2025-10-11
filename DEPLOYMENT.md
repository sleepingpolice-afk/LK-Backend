# 🚀 Deployment Guide - LintasKode Backend

Panduan lengkap untuk deploy backend LintasKode ke VPS menggunakan Dokploy.

## 📋 Pre-requisites

- VPS dengan Docker installed
- Dokploy sudah terinstall di VPS
- PostgreSQL database (bisa di VPS yang sama atau external)
- Domain/subdomain untuk API (opsional tapi recommended)

## 🎯 Deployment ke Dokploy

### Step 1: Persiapan Repository

1. Push code ke GitHub/GitLab:
```bash
git init
git add .
git commit -m "Initial commit - LintasKode Backend"
git remote add origin <your-repo-url>
git push -u origin main
```

### Step 2: Setup Database

#### Option A: Menggunakan Dokploy Database
1. Di Dokploy dashboard, buat PostgreSQL database baru
2. Catat connection string yang diberikan

#### Option B: Menggunakan Docker Compose (di VPS langsung)
```bash
# Buat file .env
cp .env.example .env

# Edit .env dengan credentials database
nano .env

# Start database
docker-compose up -d postgres
```

### Step 3: Deploy di Dokploy

1. **Login ke Dokploy Dashboard**
   - Akses: `http://your-vps-ip:3000` atau domain Dokploy Anda

2. **Create New Application**
   - Klik "Create Application"
   - Pilih "Git Provider" (GitHub/GitLab)
   - Authorize dan pilih repository LintasKode-BE

3. **Configure Application**
   
   **General Settings:**
   - Name: `lintaskode-backend`
   - Branch: `main`
   - Port: `3000`

   **Build Settings:**
   - Build Method: `Dockerfile` atau `Nixpacks`
   - Build Command (jika Nixpacks): 
     ```
     npm install && npx prisma generate
     ```
   - Start Command (jika Nixpacks):
     ```
     npx prisma migrate deploy && node index.js
     ```

4. **Environment Variables**
   
   Add semua environment variables berikut:
   
   ```env
   DATABASE_URL=postgresql://user:password@host:5432/lintaskode?schema=public
   PORT=3000
   NODE_ENV=production
   CORS_ORIGIN=https://your-frontend-domain.com
   ```

   **Important Notes:**
   - `DATABASE_URL`: Gunakan internal Docker network jika database di Docker
     - Contoh: `postgresql://user:pass@postgres:5432/lintaskode`
   - `CORS_ORIGIN`: Ganti dengan domain frontend production Anda
   - Untuk multiple origins: `https://domain1.com,https://domain2.com`

5. **Domain Configuration (Optional)**
   - Add custom domain di Dokploy
   - Point A record domain Anda ke IP VPS
   - Enable SSL/HTTPS (Dokploy auto-provision dengan Let's Encrypt)

6. **Deploy!**
   - Klik "Deploy"
   - Wait for build & deployment process
   - Check logs untuk memastikan tidak ada error

### Step 4: Verify Deployment

Test API endpoints:

```bash
# Health check
curl https://your-api-domain.com/health

# Test click tracking
curl -X POST https://your-api-domain.com/api/click \
  -H "Content-Type: application/json" \
  -d '{"jobId":"test_123","userId":"user_456"}'

# Get analytics
curl https://your-api-domain.com/api/analytics/test_123
```

## 🔧 Manual Deployment (Alternative)

Jika tidak menggunakan Dokploy, deploy manual dengan Docker:

### 1. SSH ke VPS
```bash
ssh user@your-vps-ip
```

### 2. Clone Repository
```bash
git clone https://github.com/your-username/LintasKode-BE.git
cd LintasKode-BE
```

### 3. Setup Environment
```bash
cp .env.example .env
nano .env  # Edit dengan credentials production
```

### 4. Deploy dengan Docker Compose
```bash
# Build & start semua services
docker-compose up -d

# Check logs
docker-compose logs -f api

# Check status
docker-compose ps
```

### 5. Setup Nginx Reverse Proxy (Recommended)

```nginx
# /etc/nginx/sites-available/lintaskode-api
server {
    listen 80;
    server_name api.lintaskode.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable dan reload Nginx:
```bash
sudo ln -s /etc/nginx/sites-available/lintaskode-api /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### 6. SSL dengan Certbot
```bash
sudo certbot --nginx -d api.lintaskode.com
```

## 🔄 Updates & Maintenance

### Update Application
```bash
# Di VPS
cd LintasKode-BE
git pull origin main
docker-compose down
docker-compose up -d --build
```

### Dengan Dokploy
- Push ke GitHub/GitLab
- Dokploy auto-deploy (jika auto-deploy enabled)
- Atau manual trigger deploy di dashboard

### Database Migrations
```bash
# Run migrations manually
docker-compose exec api npx prisma migrate deploy

# Rollback migration
docker-compose exec api npx prisma migrate resolve --rolled-back <migration-name>
```

### Backup Database
```bash
# Manual backup
docker-compose exec postgres pg_dump -U lintaskode lintaskode > backup_$(date +%Y%m%d).sql

# Restore backup
docker-compose exec -T postgres psql -U lintaskode lintaskode < backup_20240101.sql
```

## 📊 Monitoring

### Check Logs
```bash
# Dokploy: View in dashboard

# Docker Compose:
docker-compose logs -f api

# Last 100 lines
docker-compose logs --tail=100 api
```

### Health Monitoring

Setup monitoring dengan Uptime Kuma atau similar tools:
- Endpoint: `https://your-api-domain.com/health`
- Interval: 60 seconds
- Alert on: Status code != 200

## 🔐 Security Checklist

- [ ] Change default PostgreSQL password
- [ ] Enable SSL/HTTPS
- [ ] Configure proper CORS_ORIGIN (tidak menggunakan `*`)
- [ ] Setup rate limiting (sudah included di code)
- [ ] Regular database backups
- [ ] Monitor logs untuk suspicious activity
- [ ] Keep dependencies updated
- [ ] Use secrets management (Dokploy secrets atau environment variables)

## 🐛 Troubleshooting

### Issue: Database connection error

**Solution:**
```bash
# Check DATABASE_URL format
# Untuk Docker internal network: postgresql://user:pass@postgres:5432/db
# Untuk external DB: postgresql://user:pass@external-host:5432/db

# Test connection
docker-compose exec api npx prisma db pull
```

### Issue: Prisma Client not generated

**Solution:**
```bash
# Re-generate Prisma Client
docker-compose exec api npx prisma generate

# Atau rebuild container
docker-compose up -d --build api
```

### Issue: Port already in use

**Solution:**
```bash
# Check apa yang menggunakan port 3000
sudo lsof -i :3000

# Kill process
sudo kill -9 <PID>

# Atau change PORT di .env
```

### Issue: CORS errors

**Solution:**
- Pastikan `CORS_ORIGIN` di environment variables sesuai dengan domain frontend
- Format: `https://yourdomain.com` (tanpa trailing slash)
- Multiple origins: `https://domain1.com,https://domain2.com`

## 📞 Support

Jika ada masalah:
1. Check logs di Dokploy dashboard
2. Verify environment variables
3. Test database connection
4. Check Prisma migrations status: `npx prisma migrate status`

---

**Happy Deploying! 🎉**

