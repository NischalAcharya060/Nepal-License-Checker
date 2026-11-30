# Nepal License Checker 🇳🇵

[![Next.js](https://img.shields.io/badge/Next.js-16.2-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-blue?style=flat-square&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0+-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC?style=flat-square&logo=tailwind-css)](https://tailwindcss.com/)
[![Turso Database](https://img.shields.io/badge/Database-Turso_(LibSQL)-00EB88?style=flat-square&logo=sqlite)](https://turso.tech/)
[![PWA Ready](https://img.shields.io/badge/PWA-Installable-purple?style=flat-square&logo=pwa)](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](LICENSE.txt)

> **Fast, free, and bilingual smart card driving license print verification for Nepal.**  
> Instantly check whether your **Nepal smart card driving license** has been printed by the **Department of Transport Management (DOTM)** and is ready for collection at your local Yatayat office.

---

## 📸 Product Overview

![Nepal License Checker product screenshot](public/og-image.png)

> **Disclaimer:** This project is an independent public utility designed to assist Nepali citizens. Data is mirrored and indexed directly from public notices and printed lists published by [dotm.gov.np](https://dotm.gov.np).

---

## 📺 Video Tutorial (25-Second Walkthrough)

Watch how fast and simple it is to check your smart card print status, read the result, and set up automated email notifications:

<video src="public/tutorial/tutorial.mp4" poster="public/tutorial/tutorial-poster.jpg" controls width="100%"></video>


https://github.com/user-attachments/assets/58cce5be-d689-43db-af01-6afe31b6a8c5


---

## ✨ Key Features

### 🔍 Search & Verification
- **Instant Status Lookup** — Enter your driving license number (`XX-XX-XXXXXXXX`) and verify whether your smart card is printed in seconds.
- **Bilingual Numerals & Auto-Formatting** — Seamlessly paste or type in English digits (`0-9`) or Nepali Devanagari numerals (`०-९`); hyphens are inserted automatically.
- **Regional Transport Office (TMO) Detection** — Automatically detects the issuing Yatayat Karyalaya (e.g., Ekantakuna, Thulo Bharyang, Chabahil, Radhe Radhe, Pokhara, Butwal, Janakpur) from the first two digits.
- **Vehicle Category Breakdown** — Automatically interprets authorized vehicle categories (`A`, `B`, `C`, `K`, etc.) with visual badges and descriptions.
- **Printable Verification Slip** — Generate a clean, official-style printable receipt containing collection instructions and required documents (Citizenship card, payment receipt, old card).

### 🔔 Automated Alerts & Accessibility
- **Email Notifications for Backlog Licenses** — If your card is still printing, subscribe with your email to receive an instant automated notification the moment DOTM publishes your record.
- **Offline PWA Support** — Install on Android, iOS, or Desktop. Works completely offline with cached recent searches and service worker fallback.
- **Local History** — Quickly re-check previous searches stored safely in local storage with zero server-side tracking.
- **SMS Query Guide (33001)** — Built-in modal instructions for checking via NTC, Ncell, or Smart Cell SMS.
- **Full Bilingual UI (English ⇄ नेपाली)** — Toggle between English and Nepali with localized date/time formatting.

---

## 🏗️ Architecture & How It Works

```
┌────────────────────────────────────────────────────────┐
│                      Client User                       │
│           (Web Browser / Installable PWA)              │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼
┌────────────────────────────────────────────────────────┐
│                   Next.js API Layer                    │
│                  (/api/license?number=)                │
└─────────────┬────────────────────────────┬─────────────┘
              │ (1. Fast Path)             │ (2. Fallback Scrape)
              ▼                            ▼
┌───────────────────────────┐  ┌─────────────────────────┐
│     Turso Database        │  │     DOTM Live Scraper   │
│   (Indexed LibSQL DB)     │  │  (PDF Text Extraction)  │
└───────────────────────────┘  └───────────┬─────────────┘
                                           │
                                           ▼ (Upsert cache)
                               ┌─────────────────────────┐
                               │  Email Alert Dispatcher │
                               │  (Resend / SMTP Queue)  │
                               └─────────────────────────┘
```

1. **Fast Path:** User query is matched in milliseconds against indexed DOTM printed records stored in Turso.
2. **Live Fallback:** If not present in the local database, the API dynamically inspects the latest official DOTM published PDFs, extracts the text, and searches for the number.
3. **Smart Cache Upsert:** Newly discovered records are automatically stored back into Turso for instant subsequent lookups.
4. **Automated Cron Sync:** An automated GitHub Actions scheduled cron runs every 1st and 15th of the month to scrape and sync the newest transport batches.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | [Next.js 16](https://nextjs.org/) (App Router), [React 19](https://react.dev/), [TypeScript](https://www.typescriptlang.org/) |
| **Styling** | [Tailwind CSS v4](https://tailwindcss.com/) with native CSS variables & dark mode |
| **Database** | [Turso](https://turso.tech/) (Distributed LibSQL / SQLite) via `@libsql/client` |
| **Offline / PWA** | Custom Service Worker (`sw.js`), Web App Manifest, Cache Storage API |
| **Email Dispatch** | [Resend API](https://resend.com/) & [Nodemailer SMTP](https://nodemailer.com/) |
| **Scraper** | Node.js, Axios, Cheerio, PDF Text Parser (`scripts/scraper.js`) |
| **Hosting** | [Vercel](https://vercel.com/) with Edge Caching & Extended Serverless Execution |

---

## 🚀 Getting Started

### Prerequisites
- Node.js 20+ installed
- A [Turso Database](https://turso.tech/) account (Free tier supported)

### 1. Clone the repository
```bash
git clone https://github.com/NischalAcharya060/Nepal-License-Checker.git
cd Nepal-License-Checker
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment variables
Create a `.env` file in the root directory (refer to `.env.example`):

```env
# Database Credentials
TURSO_DATABASE_URL=libsql://your-database-name.turso.io
TURSO_AUTH_TOKEN=your-turso-auth-token

# Cron Security
CRON_SECRET=your-random-cron-secret-key

# Public App URL
NEXT_PUBLIC_SITE_URL=https://license-checker.acharyanischal.com.np

# Email Notifications (Resend or SMTP)
RESEND_API_KEY=re_your_api_key
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
SMTP_FROM="Nepal License Checker <nepallicensechecker@gmail.com>"
```

### 4. Run the development server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🔄 Syncing License Data

To manually trigger the DOTM scraper and upsert new batches into Turso:

```bash
npm run cron:scrape
```

### Scheduled GitHub Actions Cron
The repository includes `.github/workflows/dotm-scraper-cron.yml` which executes automatically on a schedule (`15 15 1,15 * *` — 9:00 PM NPT on the 1st and 15th of every month).

Make sure to set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` in your GitHub Repository Secrets.

---

## 🔌 API Reference

### 1. License Lookup Endpoint
```http
GET /api/license?number=01-01-12345678
```

#### Successful Response (`200 OK`)
```json
{
  "status": "success",
  "source": "database",
  "data": {
    "license_number": "01-01-12345678",
    "holder_name": "RAM BAHADUR THAPA",
    "office": "Transport Management Office (Driver's License), Ekantakuna",
    "category": "A, B",
    "createdAt": "2026-03-15T00:00:00.000Z",
    "updatedAt": "2026-03-15T00:00:00.000Z"
  }
}
```

#### Not Printed Yet (`200 OK`)
```json
{
  "status": "success",
  "data": null,
  "message": "License number was not found in the latest published printed lists."
}
```

### 2. Metadata Endpoint
```http
GET /api/meta
```
Returns total indexed records count, last scraper synchronization timestamp, and upcoming sync schedule.

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!  
Feel free to check the [issues page](https://github.com/NischalAcharya060/Nepal-License-Checker/issues).

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📄 License

Distributed under the **MIT License**. See [`LICENSE.txt`](LICENSE.txt) for more information.

---

<p align="center">
  Crafted with ❤️ for Nepal by <a href="https://acharyanischal.com.np/"><strong>Nischal Acharya</strong></a>
</p>
