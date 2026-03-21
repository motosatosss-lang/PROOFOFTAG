# Digital Footprint Scanner (OSINT)

A cyberpunk-themed Open Source Intelligence (OSINT) web application that scans public digital footprints across the internet. Built with Next.js 15, TypeScript, and Tailwind CSS.

![Digital Footprint Scanner](https://img.shields.io/badge/OSINT-Digital_Footprint_Scanner-00ff41?style=for-the-badge&labelColor=0a0a0a)

## Features

- **Social Media Scanner** — Checks 15+ platforms (GitHub, Twitter/X, Reddit, LinkedIn, Instagram, TikTok, etc.)
- **Data Breach Checker** — Queries Have I Been Pwned and public breach databases
- **Web Mentions** — Searches DuckDuckGo, Wayback Machine, and optionally Google via SerpAPI
- **Metadata Resolver** — Gravatar profiles, PGP key lookups, OpenCorporates, WHOIS
- **Username Enumerator** — Generates and checks probable username variations from a real name
- **Exposure Score** — Calculates a 0-100 risk score based on findings
- **Connection Map** — Visual graph showing digital footprint connections
- **Export** — Download results as JSON
- **Demo Mode** — Pre-loaded sample data to explore the app without real searches

## Quick Start

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Open http://localhost:3000
```

## Demo Mode

To use the app without making real API calls, set the environment variable:

```bash
NEXT_PUBLIC_DEMO_MODE=true npm run dev
```

Or create a `.env.local` file:

```
NEXT_PUBLIC_DEMO_MODE=true
```

## Configuration

Copy `.env.example` to `.env.local` and configure optional API keys:

```bash
cp .env.example .env.local
```

| Variable | Required | Description |
|----------|----------|-------------|
| `HIBP_API_KEY` | No | Have I Been Pwned API key ($3.50/month) |
| `SERP_API_KEY` | No | SerpAPI for Google search results |
| `WHOIS_API_KEY` | No | WhoisXML API for WHOIS lookups |
| `OPENCORPORATES_API_KEY` | No | OpenCorporates for company records |
| `HUNTER_IO_API_KEY` | No | Hunter.io for email verification |
| `RATE_LIMIT_MAX` | No | Max searches per hour per IP (default: 10) |
| `CACHE_TTL` | No | Cache TTL in seconds (default: 3600) |
| `SCAN_TIMEOUT` | No | Timeout per module in ms (default: 30000) |

The app works without any API keys using free public APIs (GitHub, Reddit, DuckDuckGo, Wayback Machine, Gravatar, PGP keyservers).

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4
- **Animations**: Framer Motion
- **Icons**: Lucide React
- **Charts**: Recharts

## API Endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /api/search?q={query}&depth={quick\|standard\|deep}` | Full OSINT scan |
| `GET /api/search/social?q={username}&depth={depth}` | Social media check only |
| `GET /api/search/breaches?q={query}` | Breach check only |
| `GET /api/search/web?q={query}&depth={depth}` | Web mentions only |
| `GET /api/search/metadata?q={query}` | Metadata resolution only |

## Ethical Use

This tool is designed for:
- Auditing your own digital footprint
- Security research and education
- Authorized penetration testing

**Do not** use this tool to stalk, harass, or violate anyone's privacy. Always comply with applicable laws (GDPR, CCPA, etc.).

## License

MIT
