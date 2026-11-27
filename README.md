# KrishiMitra (कृषिमित्र / ਕ੍ਰਿਸ਼ੀਮਿੱਤਰ)
**Smart APMC Mandi Price Analytics, Agronomic Advisory & Crop Prediction Platform**

An academic full-stack platform engineered to empower Indian farmers, agricultural cooperatives, and APMC market participants with authentic market intelligence, scientific crop advisory, and honest data-gated predictive analytics.

> 🎓 **College Evaluators & Demo Guide:** See the concise 5–7 minute presentation sequence and examiner Q&A in [`DEMO_GUIDE.md`](./DEMO_GUIDE.md).

---

## 🌾 Core Features & Capabilities

- **Official APMC Mandi Data Integration**: Direct synchronization and snapshot ingestion from official Agmarknet (`data.gov.in`) daily bulletins across Punjab, Haryana, Rajasthan, Uttar Pradesh, and Madhya Pradesh.
- **Multilingual Support (EN, HI, PA)**: 100% key parity (539 keys) across English, Hindi (Devanagari), and Punjabi (Gurmukhi), with browser detection and database user persistence.
- **Farmer Profile & Personalization**: Dedicated farm profile capturing agro-climatic state, district, village, land area, soil category, irrigation infrastructure, and active cropping patterns.
- **Agronomic Crop Advisory Engine**: Multi-factor crop suitability scoring based on ICAR and Punjab Agricultural University (PAU) guidelines (soil compatibility, season matching, water-source constraints, pulse rotation benefits) cross-referenced with latest APMC modal rates.
- **Nearby Mandi Discovery & Selling Insights**: District-level matching with transparent regional fallbacks, displaying market spreads, highest available reported rates, and date-accurate pricing.
- **Data Sufficiency Gated Time-Series Modeling**: Strict statistical integrity gate ($N \ge 30$ consecutive market arrivals required for baseline evaluation; zero synthetic data fabricated; chronological evaluation with zero forward leakage).
- **Secure Administrator Panel (`/admin`)**: System analytics, data quality audit (detecting missing fields, negative prices, bounds anomalies $min \le modal \le max$), and safe, idempotent batch ingestion.

---

## 🏗️ 3-Tier System Architecture

```text
krishimitra/
├── DEMO_GUIDE.md           # 5–7 min college project demonstration script & examiner Q&A
├── ml-service/             # Standalone Python Machine Learning Service
│   ├── pipeline.py         # Chronological time-series & agronomic pipelines
│   ├── requirements.txt    # ML dependencies (FastAPI, scikit-learn, pandas)
│   └── README.md
├── scripts/                # Administrative & maintenance CLI scripts
│   └── promote-admin.js    # Secure role promotion CLI for system administrators
├── src/
│   ├── app/                # Next.js App Router (Pages, Layouts, Server API Routes)
│   │   ├── admin/          # Admin dashboard & data quality inspector
│   │   ├── api/            # REST API endpoints (Auth, Mandi, Farm, Crops, Admin)
│   │   ├── crop-suggestions/# Farmer crop advisory view
│   │   ├── dashboard/      # Farmer home overview
│   │   ├── mandi-prices/   # APMC rates directory & search
│   │   ├── my-farm/        # Farm profile management
│   │   ├── nearby-mandis/  # Regional mandi discovery & selling insights
│   │   ├── price-prediction/# Forecasting readiness & statistical models
│   │   ├── price-trends/   # Historical price charts & multi-market comparison
│   │   └── layout.js       # Root layout with multilingual provider
│   ├── components/         # Modular React UI components
│   │   ├── AdminDashboardView.jsx
│   │   ├── FarmerDashboardView.jsx
│   │   ├── NearbyMandisView.jsx
│   │   ├── Navbar.jsx & Footer.jsx
│   │   └── LanguageSwitcher.jsx
│   ├── data/               # Agronomic knowledge bases (ICAR/PAU crop taxonomy)
│   ├── i18n/               # Multilingual dictionaries (en.json, hi.json, pa.json)
│   ├── lib/                # Core utilities & database connections
│   │   ├── auth.js         # JWT signing, cookie management, role authorization
│   │   ├── db.js           # Mongoose singleton connection handler
│   │   └── utils.js        # Formatting, currency, ReDoS regex escaping
│   ├── models/             # Mongoose schemas (User, MandiPrice, FarmProfile)
│   └── services/           # Decoupled business logic & data operations
│       ├── adminService.js
│       ├── cropSuggestionService.js
│       ├── mandiService.js
│       ├── nearbyMandiService.js
│       └── predictionService.js
└── tests/                  # Automated verification test suites
    ├── test-admin.js       # Phase 12 Admin panel & authorization tests
    ├── test-auth.js        # Authentication & bcrypt tests
    ├── test-crop-suggestions.js # Phase 9 Agronomic advisory tests
    ├── test-e2e-audit.js   # Phase 13 Comprehensive end-to-end audit suite
    ├── test-farm-profile.js# Phase 7 Farm profile isolation tests
    ├── test-mandi-prices.js# Phase 3-4 Mandi price queries & sync tests
    ├── test-mandi-trends.js# Phase 8 Trends & comparison tests
    ├── test-multilingual.js# Phase 6 Internationalization tests
    ├── test-nearby-mandis.js # Phase 11 Nearby mandis & proximity tests
    └── test-price-prediction.js # Phase 10 Time-series readiness gate tests
```

---

## 🛠️ Technology Stack

| Layer | Technology | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **Framework** | Next.js (App Router) | `16.4.4` | Full-stack SSR, Server Actions, & Route Handlers |
| **UI Library** | React | `19.3.1` | Declarative UI rendering & hooks |
| **Styling** | Tailwind CSS & PostCSS | `v4.3.4` | Modern responsive styling & CSS variables |
| **Charts** | Recharts | `3.10.1` | Accessible interactive mandi trend charts |
| **Database** | MongoDB Atlas / Mongoose | `9.11.4` | Document store with compound unique indexes |
| **Authentication** | Jose & BcryptJS | `6.2.15` / `3.0.3` | JWT sessions in HTTP-only cookies, password hashing |
| **Language** | Node.js (ESM) | `v24.x` | Modern ECMAScript module runtime |

---

## 🚀 Getting Started (Local Development)

### Prerequisites
- **Node.js**: v18.18+ (tested on Node v24.13.0)
- **npm**: v9+
- **MongoDB Atlas**: Cluster URI with read/write permissions

### 1. Environment Configuration
Create a `.env.local` file in the project root:

```env
# MongoDB Atlas Connection URI
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-address>.mongodb.net/krishimitra?retryWrites=true&w=majority

# JWT Signing Secret (minimum 32 characters)
JWT_SECRET=krishimitra_production_grade_jwt_secret_token_2026_secure!

# Data.gov.in Agmarknet API Key (Optional for offline bulletin fallback)
DATAGOV_API_KEY=your_datagov_api_key_here
```

### 2. Dependency Installation
```bash
npm install
```

### 3. Creating an Administrator Account
Ordinary farmer signups default strictly to `role: 'farmer'`. To promote an account to administrator, run the secure administrative CLI tool:

```bash
npm run admin:promote admin@example.com
```

### 4. Running the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 5. Production Build
```bash
npm run build
npm run start
```

---

## ☁️ Deployment Guide (Vercel)

The platform is optimized for seamless deployment on [Vercel](https://vercel.com):

### Step 1: MongoDB Atlas Network Access
1. Log in to [MongoDB Atlas](https://cloud.mongodb.com).
2. Go to **Network Access** → **IP Access List**.
3. Add `0.0.0.0/0` (Allow access from anywhere) so Vercel's serverless lambdas can securely connect to your database cluster with your database credentials.

### Step 2: Push Repository to GitHub
```bash
# Initialize and stage clean project files
git add .
git commit -m "feat: complete KrishiMitra production readiness"

# Push to your personal GitHub repository
git branch -M main
git remote add origin https://github.com/<your-username>/krishimitra.git
git push -u origin main
```

### Step 3: Import Project in Vercel
1. Log in to your [Vercel Dashboard](https://vercel.com).
2. Click **Add New** → **Project** and select your `krishimitra` repository.
3. In **Environment Variables**, add:
   * `MONGODB_URI`: Your MongoDB Atlas connection string.
   * `JWT_SECRET`: A secure 32+ character secret string.
   * `DATAGOV_API_KEY`: *(Optional)* Your data.gov.in API key.
4. Click **Deploy**. Vercel will run `npm run build` and provision your production deployment URL.

---

## 🧪 Automated Test Suites

KrishiMitra includes a comprehensive suite of automated verification scripts located in `tests/`:

```bash
# Run the complete Phase 13 End-to-End Quality & Security Audit (12/12 suites)
npm run test:audit

# Run targeted module test suites:
npm run test:admin        # Admin RBAC, quality audit, and preview/import safety
npm run test:nearby       # District matching tiers & selling insights
npm run test:crops        # Agronomic scoring & water-need heuristics
npm run test:prediction   # Data sufficiency gate & zero-leakage baselines
npm run test:trends       # Historical trend aggregation & comparison
npm run test:i18n         # 539-key multilingual parity across EN, HI, PA
npm run test:farm         # Farm profile CRUD & user data isolation
npm run test:auth         # Bcrypt hashing & duplicate user rejection
npm run test:db           # MongoDB connection & index health
```

> **Note on Testing Methodology:** All test scripts are automated Node.js unit and integration tests verifying database transactions, API route protection, business logic algorithms, and data bounds. They are distinct from browser-based UI automation (e.g. Cypress/Playwright).

---

## 🛡️ Security & Integrity Highlights

1. **Zero Self-Promotion**: The user schema strictly enforces `role: 'farmer'` by default and strips elevated role parameters during registration and profile updates. Admin elevation is only possible via server-side CLI (`npm run admin:promote`).
2. **ReDoS Attack Protection**: All user search inputs (`commodity`, `market`, `state`, `district`) are sanitized using `escapeRegex` prior to executing MongoDB regex queries, preventing catastrophic backtracking and injection attacks.
3. **Compound Key Idempotency**: Ingested mandi records are indexed on `(state, district, market, commodity, variety, arrivalDate)`. Repeated imports or network retries update existing records safely with zero duplicates.
4. **Data Honesty & Zero Fabrication**:
   - Agmarknet bulletins are clearly identified with the specific reported market arrival date and retrieval timestamp.
   - When historical observations are insufficient ($N < 30$), the price prediction engine **blocks forecasting** rather than inventing synthetic predictions.
   - Quality checks verify $\text{minPrice} \le \text{modalPrice} \le \text{maxPrice}$, flagging anomalies for human administrative review with a non-destructive audit guarantee.

---

## 📄 Academic License & Disclaimer
Developed as a Semester 5 Academic Project. Real-time market prices depend on daily Agmarknet bulletin publication schedules by state agricultural marketing boards.
