# ReviewSense Backend API

AI-powered e-commerce review analysis SaaS backend.

---

## Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js 18+ |
| Framework | Express.js |
| Language | TypeScript (strict) |
| ORM | Prisma v5 |
| Database | PostgreSQL (Neon) |
| AI | OpenAI GPT-4o Mini |
| Queue | Bull + Redis (Upstash) |
| Auth | JWT + bcrypt |
| Validation | Zod |
| Logs | Winston |

---

## Installation

### Prerequisites
- Node.js 18+
- PostgreSQL database (free: [neon.tech](https://neon.tech))
- Redis instance (free: [upstash.com](https://upstash.com))
- OpenAI API key ([platform.openai.com](https://platform.openai.com))

### Steps
```bash
# 1. Clone and install
git clone https://github.com/your-username/reviewsense-backend
cd reviewsense-backend
npm install

# 2. Environment setup
cp .env.example .env
# Edit .env with your values

# 3. Database setup
npx prisma generate
npx prisma db push

# 4. Seed test data
npm run prisma:seed

# 5. Start development server
npm run dev
```

---

## Environment Variables

| Variable | Description | Example |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://user:pass@host/db` |
| `JWT_SECRET` | Secret key for JWT signing (min 32 chars) | `your-secret-key` |
| `JWT_EXPIRES_IN` | JWT expiration time | `7d` |
| `OPENAI_API_KEY` | OpenAI API key | `sk-...` |
| `REDIS_URL` | Redis connection URL | `redis://localhost:6379` |
| `SMTP_HOST` | SMTP server host | `smtp.gmail.com` |
| `SMTP_PORT` | SMTP server port | `587` |
| `SMTP_USER` | SMTP email address | `your@gmail.com` |
| `SMTP_PASS` | SMTP app password | `xxxx xxxx xxxx xxxx` |
| `FRONTEND_URL` | Frontend URL for CORS | `http://localhost:3000` |
| `PORT` | API server port | `3001` |
| `NODE_ENV` | Environment | `development` |
| `BCRYPT_ROUNDS` | bcrypt hashing rounds | `12` |

---

## API Routes

### Authentication
```
POST /api/auth/register     — Create account
POST /api/auth/login        — Login
GET  /api/auth/me           — Get profile (auth)
PUT  /api/auth/profile      — Update profile (auth)
```

### Analyses
```
GET    /api/analyses            — List analyses (auth, paginated)
POST   /api/analyses            — Start new analysis (auth)
GET    /api/analyses/dashboard  — Dashboard metrics (auth)
GET    /api/analyses/:id        — Get analysis detail (auth)
DELETE /api/analyses/:id        — Delete analysis (auth)
GET    /api/analyses/:id/reviews — Get reviews (auth)
```

### Reports
```
GET    /api/reports              — List reports (auth)
POST   /api/reports              — Generate report (auth)
GET    /api/reports/:id          — Get report (auth)
GET    /api/reports/:id/download — Download PDF (auth)
DELETE /api/reports/:id          — Delete report (auth)
```

### Notifications
```
GET    /api/notifications           — List notifications (auth)
PUT    /api/notifications/read-all  — Mark all read (auth)
PUT    /api/notifications/:id/read  — Mark one read (auth)
DELETE /api/notifications/:id       — Delete notification (auth)
```

### Alerts
```
GET    /api/alerts     — List alert rules (auth)
POST   /api/alerts     — Create alert rule (auth)
PUT    /api/alerts/:id — Update alert rule (auth)
DELETE /api/alerts/:id — Delete alert rule (auth)
```

### Settings
```
GET    /api/settings         — Get settings (auth)
PUT    /api/settings         — Update settings (auth)
DELETE /api/settings/account — Delete account (auth)
```

---

## Project Structure
```
src/
├── app.ts                  # Express app setup
├── server.ts               # HTTP server + graceful shutdown
├── controllers/            # Route handlers
├── services/               # Business logic
│   ├── openai.service.ts   # AI analysis
│   ├── scraper.service.ts  # Review scraping
│   ├── sentiment.service.ts# Sentiment classification
│   ├── keyword.service.ts  # Keyword extraction
│   ├── pdf.service.ts      # PDF generation
│   └── email.service.ts    # Email sending
├── jobs/                   # Bull queue processors
│   ├── analysis.job.ts     # Analysis pipeline
│   └── email.job.ts        # Email queue
├── routes/                 # Express routers
├── middleware/             # Auth, validation, errors
├── lib/                    # Prisma, OpenAI, Redis, Logger
├── utils/                  # Response helpers, validators
├── types/                  # TypeScript types
└── prisma/
    ├── schema.prisma        # Database schema
    └── seed.ts              # Test data seeder
```

---

## Test Account

After running `npm run prisma:seed`:
```
Email:    test@reviewsense.com
Password: Test1234!
```

---

## Deployment (Railway)

1. Push code to GitHub
2. Create new project on [railway.app](https://railway.app)
3. Connect GitHub repository
4. Add PostgreSQL and Redis plugins
5. Set all environment variables
6. Deploy automatically on push

---

## Health Check
```
GET /health
→ { success: true, status: "ok", timestamp: "...", environment: "..." }
```