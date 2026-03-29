# Prompt Marketplace MVP

BSV-native marketplace for AI prompts. Sellers inscribe prompts as 1Sat Ordinals; buyers pay via OrdinalLock split or HTTP 402 (BRC-29/31) for agent-to-agent commerce.

## Architecture

```
marketplace/
  src/
    index.ts              # Fastify server entry + buildApp() factory
    config/env.ts         # Environment validation
    db/                   # SQLite via better-sqlite3
    models/               # listing, nonce, purchase CRUD
    routes/               # catalog, listings, agent (402 flow)
    plugins/              # rate-limit, error-handler
    services/             # payment-verifier, broadcast-adapter, inscription
    contracts/            # sCrypt PromptSale + deploy helpers
    types/                # TypeScript interfaces + Zod schemas
  scripts/                # migrate, seed, deploy-contract, inscribe
  tests/                  # unit, integration, e2e
```

## Quick Start

```bash
cd marketplace
npm install
cp .env.example .env
# Edit .env with your WIF and platform address

# Run migrations
npm run migrate

# Seed sample data
npm run seed

# Start dev server
npm run dev
```

Server starts on `http://localhost:3001`.

## API Endpoints

### Catalog

```
GET /v1/prompts?tag=security&model=claude-opus-4&limit=20&offset=0
```

Returns listings metadata (no prompt text). Headers: `X-Total-Count`.

### Create Listing

```
POST /v1/listings
Content-Type: application/json

{
  "promptText": "You are an expert...",
  "model": "claude-opus-4",
  "tags": ["code-review", "security"],
  "priceSats": 500,
  "royaltyBps": 500,
  "sellerAddress": "1SellerAddress..."
}
```

### Agent Purchase (402 Flow)

**Step 1 — Request prompt:**
```
GET /v1/agent/prompts/:id
```

**Response (402):**
```
HTTP/1.1 402 Payment Required
X-Amount-Sats: 500
X-Pay-To: 1SellerAddress...
X-Nonce: <64-char-hex>

{"error":"payment_required","amountSats":500,"payTo":"1Seller...","nonce":"..."}
```

**Step 2 — Pay and retry:**
```
GET /v1/agent/prompts/:id
X-Nonce: <nonce-from-step-1>
X-BRC29-TX: <signed-tx-hex>
X-BRC31-Auth: <auth-token>
```

**Response (200):**
```json
{
  "promptText": "You are an expert...",
  "receipt": {
    "txid": "abc123...",
    "amountSats": 500
  }
}
```

### Health Check

```
GET /health
```

## Payment Split

The platform takes a royalty fee from each sale:

```
platformFee = floor(price * royaltyBps / 10000)
sellerAmount = price - platformFee
```

Example: price=500 sats, royaltyBps=500 (5%) -> seller=475, platform=25.

## Smart Contract

The `PromptSale` sCrypt contract enforces the payment split on-chain:

```typescript
// Locking script asserts correct outputs:
// Output 0: seller receives (price - fee)
// Output 1: platform receives fee
```

For MVP, split verification runs server-side. The sCrypt source is in `src/contracts/promptSale.ts` ready for compilation.

## Testing

```bash
# Run all tests
npm test

# Watch mode
npm run test:watch

# Coverage
npm run test:coverage
```

### Test Coverage

| Suite | Tests |
|-------|-------|
| Unit: listing model | CRUD, search, pagination, status transitions |
| Unit: nonce model | Create, validate, consume, expiry cleanup |
| Unit: payment split | price=500/bps=500 -> 475/25, edge cases |
| Unit: contract logic | Split computation, output validation |
| Integration: catalog API | Search, filter, pagination, headers |
| Integration: listing API | Create, validation, defaults |
| Integration: 402 flow | 402 -> nonce -> payment -> error handling |
| E2E: purchase flow | Create -> search -> 402 -> verify lifecycle |

## Scripts

| Command | Description |
|---------|-------------|
| `npm run migrate` | Apply SQLite migrations |
| `npm run seed` | Seed catalog with sample prompts |
| `npm run deploy:contract` | Build contract deploy TX |
| `npm run inscribe` | Build 1Sat inscription TX |

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `MAINNET_WIF` | Yes | - | BSV private key (WIF format) |
| `PLATFORM_ADDRESS` | Yes | - | Platform fee collection address |
| `MARKETPLACE_PORT` | No | 3001 | API server port |
| `SQLITE_PATH` | No | ./data/marketplace.db | SQLite database path |
| `PLATFORM_FEE_BPS` | No | 500 | Platform fee (basis points) |
| `RATE_LIMIT_MAX` | No | 60 | Requests/minute per IP |
| `NONCE_TTL_SECONDS` | No | 600 | Nonce expiry (seconds) |
| `USE_REAL_BROADCASTER` | No | false | Use SmartBroadcaster for real broadcasts |

## Data Model

```
PromptAsset {
  p: "prompt-v1"     // protocol identifier
  model: string      // target AI model
  tags: string[]     // searchable categories
  price: number      // sats
  royalty: number     // basis points (bps)
}
```

## Security

- Non-custodial: payments go directly buyer -> seller + platform
- Prompt text never on-chain (only SHA-256 hash inscribed)
- Nonce-based replay protection (10-min TTL, single-use)
- Rate limiting per IP
- Input validation via Zod schemas
