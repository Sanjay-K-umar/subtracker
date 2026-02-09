# 💳 SubTracker - AI-Powered Subscription Management

Track all your subscriptions automatically. Get reminders before renewals and save money.

![SubTracker Dashboard](https://via.placeholder.com/800x400?text=SubTracker+Dashboard)

## 🚀 Features

- **Automatic Detection**: Connect your email and AI automatically finds all your subscriptions
- **Smart Reminders**: Get notified 3 days before renewals (configurable)
- **Spending Insights**: See your total monthly/yearly subscription costs
- **Category Tracking**: Organize subscriptions by category (streaming, software, etc.)
- **Privacy First**: Read-only email access, encrypted data, no selling data

## 🛠️ Tech Stack

### Backend
- **Node.js** with Express
- **PostgreSQL** (via Supabase)
- **Google OAuth 2.0** for authentication
- **Gmail API** for email access
- **OpenAI GPT-4o-mini** for AI classification
- **Nodemailer** for email notifications

### Frontend
- **Next.js 14** (App Router)
- **React 18**
- **Tailwind CSS**
- **TypeScript**

## 📦 Project Structure

```
├── backend/
│   ├── src/
│   │   ├── index.js           # Express server
│   │   ├── routes/
│   │   │   ├── auth.js        # Google OAuth
│   │   │   ├── emails.js      # Email sync
│   │   │   ├── subscriptions.js
│   │   │   └── reminders.js
│   │   ├── services/
│   │   │   ├── googleAuth.js  # OAuth service
│   │   │   ├── gmailService.js # Gmail API
│   │   │   └── aiClassification.js # OpenAI
│   │   ├── middleware/
│   │   │   └── auth.js        # JWT middleware
│   │   ├── jobs/
│   │   │   └── reminderJob.js # Cron job for reminders
│   │   └── utils/
│   │       ├── database.js
│   │       └── schema.sql
│   ├── package.json
│   └── Dockerfile
│
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx       # Landing page
│   │   │   ├── dashboard/     # Main dashboard
│   │   │   ├── settings/      # User settings
│   │   │   └── (auth)/        # Auth callbacks
│   │   ├── components/
│   │   ├── hooks/
│   │   │   └── useAuth.tsx    # Auth context
│   │   └── lib/
│   │       └── api.ts         # API client
│   ├── package.json
│   └── Dockerfile
│
└── docker-compose.yml
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL database (or use Supabase)
- Google Cloud Console project with OAuth + Gmail API
- OpenAI API key

### 1. Clone and Install

```bash
# Clone the repo
git clone https://github.com/yourusername/subtracker.git
cd subtracker

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Setup Google OAuth

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable the **Gmail API**
4. Go to **Credentials** → **Create Credentials** → **OAuth 2.0 Client ID**
5. Set authorized redirect URI: `http://localhost:3001/api/auth/google/callback`
6. Copy the Client ID and Client Secret

### 3. Setup Database

#### Option A: Use Supabase (Recommended)
1. Create a free account at [Supabase](https://supabase.com)
2. Create a new project
3. Go to SQL Editor and run the contents of `backend/src/utils/schema.sql`
4. Copy the database URL from Settings → Database

#### Option B: Local PostgreSQL
```bash
# Create database
createdb subtracker

# Run schema
psql -d subtracker -f backend/src/utils/schema.sql
```

### 4. Configure Environment

```bash
# Backend
cd backend
cp .env.example .env
# Edit .env with your credentials

# Frontend
cd ../frontend
cp .env.example .env.local
```

### 5. Start Development

```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

Visit `http://localhost:3000`

### 🐳 Docker Deployment

```bash
# Set environment variables
export GOOGLE_CLIENT_ID=your-client-id
export GOOGLE_CLIENT_SECRET=your-client-secret
export OPENAI_API_KEY=your-openai-key
export JWT_SECRET=your-jwt-secret

# Start all services
docker-compose up -d
```

## 📊 API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/auth/google` | Redirect to Google OAuth |
| GET | `/api/auth/google/callback` | OAuth callback |
| GET | `/api/auth/me` | Get current user |
| PUT | `/api/auth/preferences` | Update preferences |

### Subscriptions
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/subscriptions` | List all subscriptions |
| GET | `/api/subscriptions/summary` | Get spending summary |
| POST | `/api/subscriptions` | Add subscription manually |
| PUT | `/api/subscriptions/:id` | Update subscription |
| DELETE | `/api/subscriptions/:id` | Delete subscription |
| POST | `/api/subscriptions/:id/cancel` | Mark as cancelled |

### Emails
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/emails/sync` | Sync emails from Gmail |
| GET | `/api/emails/status` | Get sync status |
| GET | `/api/emails/history` | Get scan history |

### Reminders
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/reminders` | List reminders |
| GET | `/api/reminders/upcoming` | Get upcoming reminders |
| POST | `/api/reminders` | Create reminder |
| DELETE | `/api/reminders/:id` | Delete reminder |
| POST | `/api/reminders/:id/dismiss` | Dismiss reminder |

## 🔒 Security

- **Read-only Gmail access**: We only request `gmail.readonly` scope
- **JWT authentication**: Secure token-based auth
- **HTTPS everywhere**: Encrypt all data in transit
- **Token encryption**: OAuth tokens stored securely
- **Rate limiting**: Prevent abuse
- **No email storage**: We don't store full email content

## 📈 Scaling Roadmap

### Phase 1 - MVP ✅
- [x] Email detection
- [x] Dashboard
- [x] Reminders
- [x] Manual entry

### Phase 2 - Growth
- [x] Free trial detection
- [x] Price increase alerts
- [x] Android app (PWA)
- [ ] Browser extension

### Phase 3 - More Features
- [ ] Cancellation templates
- [ ] Refund request generator
- [ ] Bill negotiation AI

### Phase 4 - Platform
- [ ] Bank integration (Plaid)
- [ ] Spending analytics
- [ ] Family sharing
- [ ] API for developers

## 💰 Pricing

**100% Free — No Limits**
- Unlimited subscriptions
- AI-powered detection
- Smart reminders & alerts
- Price change detection
- Monthly summary emails
- Available on web + Android app

## 📝 License

MIT License - see [LICENSE](LICENSE)

## 🤝 Contributing

1. Fork the repo
2. Create a feature branch
3. Commit changes
4. Push to branch
5. Open a Pull Request

## 📧 Support

- Email: support@subtracker.io
- Twitter: @subtracker
- Discord: discord.gg/subtracker

---

Built with ❤️ to help you save money on forgotten subscriptions.
