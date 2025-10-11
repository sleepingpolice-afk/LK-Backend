# LintasKode Backend - Analytics API

Backend API untuk tracking "Apply Now" button clicks di platform LintasKode. Sistem ini mencatat setiap interaksi pengguna untuk keperluan analitik dan monitoring performa job postings.

## 🚀 Features

- ✅ **Click Tracking**: Mencatat setiap klik tombol "Apply Now"
- 📊 **Analytics Dashboard**: API endpoints untuk mendapatkan statistik per job atau keseluruhan
- 🔒 **Rate Limiting**: Perlindungan terhadap spam dan abuse
- 🎯 **Metadata Tracking**: IP address, user agent, referrer untuk analitik mendalam
- ⚡ **Production Ready**: Siap deploy ke VPS menggunakan Dokploy
- 🗄️ **PostgreSQL + Prisma**: Database yang robust dan ORM yang modern

## 📋 Prerequisites

- Node.js 18+ 
- PostgreSQL database
- npm atau yarn

## 🛠️ Installation

1. Clone repository:
```bash
git clone <repository-url>
cd LintasKode-BE
```

2. Install dependencies:
```bash
npm install
```

3. Setup environment variables:
```bash
cp .env.example .env
```

Edit file `.env` dan sesuaikan dengan konfigurasi database Anda:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/lintaskode"
PORT=3000
NODE_ENV=development
CORS_ORIGIN=*
```

4. Generate Prisma Client & Run Migrations:
```bash
npm run prisma:generate
npm run prisma:migrate
```

5. Start server:
```bash
# Development
npm run dev

# Production
npm start
```

## 📡 API Endpoints

### 1. Health Check
```http
GET /health
```
Cek status server.

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### 2. Record Click Event
```http
POST /api/click
Content-Type: application/json

{
  "jobId": "job_123",
  "userId": "user_456" // optional
}
```

**Response:**
```json
{
  "success": true,
  "message": "Click recorded successfully",
  "data": {
    "id": "clx1234567890",
    "jobId": "job_123",
    "timestamp": "2024-01-01T00:00:00.000Z"
  }
}
```

### 3. Get Job Analytics
```http
GET /api/analytics/:jobId
```

**Response:**
```json
{
  "success": true,
  "data": {
    "jobId": "job_123",
    "totalClicks": 150,
    "uniqueUsers": 75,
    "lastClickAt": "2024-01-01T00:00:00.000Z",
    "recentClicks": [...]
  }
}
```

### 4. Get All Analytics
```http
GET /api/analytics?limit=50&sortBy=totalClicks
```

**Response:**
```json
{
  "success": true,
  "data": [...],
  "count": 50
}
```

### 5. Get Raw Click Events
```http
GET /api/clicks/:jobId?limit=50&offset=0
```

**Response:**
```json
{
  "success": true,
  "data": [...],
  "pagination": {
    "total": 150,
    "limit": 50,
    "offset": 0
  }
}
```

## 🔧 Database Schema

### ClickEvent
Menyimpan setiap click event individual:
- `id`: Unique identifier
- `jobId`: ID dari job posting
- `userId`: User ID (optional, untuk authenticated users)
- `ipAddress`: IP address user
- `userAgent`: Browser/device information
- `referrer`: URL sumber traffic
- `createdAt`: Timestamp

### JobAnalytics
Menyimpan agregat analytics per job:
- `id`: Unique identifier
- `jobId`: ID dari job posting (unique)
- `totalClicks`: Total jumlah clicks
- `uniqueUsers`: Jumlah unique users yang click
- `lastClickAt`: Timestamp click terakhir
- `createdAt` & `updatedAt`: Timestamps

## 🚢 Deployment ke Dokploy

### Persiapan

1. Setup PostgreSQL database di VPS Anda
2. Catat connection string database

### Deploy Steps

1. Login ke Dokploy dashboard
2. Create new application
3. Connect repository GitHub/GitLab
4. Set environment variables:
   - `DATABASE_URL`: Connection string PostgreSQL
   - `PORT`: 3000 (atau sesuai keinginan)
   - `NODE_ENV`: production
   - `CORS_ORIGIN`: Domain frontend Anda

5. Configure build settings:
   - Build Command: `npm install && npm run prisma:generate`
   - Start Command: `npm run prisma:deploy && npm start`

6. Deploy!

### Post-Deploy

Test API dengan:
```bash
curl https://your-domain.com/health
```

## 🔗 Integrasi dengan Frontend (Next.js)

### Client-side Implementation

```typescript
// lib/analytics.ts
export async function trackApplyClick(jobId: string, userId?: string) {
  try {
    const response = await fetch('https://your-api-domain.com/api/click', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ jobId, userId }),
    });
    
    if (!response.ok) {
      throw new Error('Failed to track click');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error tracking click:', error);
    // Fail silently untuk tidak mengganggu user experience
  }
}

// Penggunaan di component
function JobCard({ job }) {
  const handleApplyClick = async () => {
    // Track click
    await trackApplyClick(job.id, currentUser?.id);
    
    // Redirect ke apply page
    window.location.href = job.applyUrl;
  };
  
  return (
    <button onClick={handleApplyClick}>
      Apply Now
    </button>
  );
}
```

### Server-side Analytics Fetch

```typescript
// app/dashboard/page.tsx
export async function getAnalytics() {
  const response = await fetch('https://your-api-domain.com/api/analytics', {
    cache: 'no-store', // atau sesuai kebutuhan
  });
  return response.json();
}
```

## 🛡️ Security Features

- ✅ Rate limiting (100 requests per 15 menit)
- ✅ CORS configuration
- ✅ Input validation
- ✅ Error handling yang proper
- ✅ Graceful shutdown untuk database connections

## 📊 Monitoring & Maintenance

### Prisma Studio
Untuk melihat data di database:
```bash
npm run prisma:studio
```

### Logs
Monitor logs di production untuk debugging:
```bash
# Jika menggunakan PM2
pm2 logs

# Atau check logs di Dokploy dashboard
```

## 🔄 Development

```bash
# Install dependencies
npm install

# Generate Prisma Client
npm run prisma:generate

# Create migration
npm run prisma:migrate

# Run in dev mode with auto-reload
npm run dev

# Open Prisma Studio
npm run prisma:studio
```

## 📝 License

MIT

## 👨‍💻 Author

LintasKode Team

---

**Happy Tracking! 🎉**

