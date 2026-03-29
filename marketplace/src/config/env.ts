import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '../../.env') });

export interface EnvConfig {
  PORT: number;
  SQLITE_PATH: string;
  MAINNET_WIF: string;
  PLATFORM_ADDRESS: string;
  PLATFORM_FEE_BPS: number;
  RATE_LIMIT_MAX: number;
  USE_REAL_BROADCASTER: boolean;
  NONCE_TTL_SECONDS: number;
  /**
   * Server identity key: compressed secp256k1 public key (33 bytes hex).
   * Derived from MAINNET_WIF. Used in BRC-105 402 responses and .well-known/x402-info.
   * Clients use this to verify server identity and derive payment scripts.
   */
  IDENTITY_KEY: string;
}

function requireEnv(key: string): string {
  const val = process.env[key];
  if (!val) {
    console.error(`[ENV] Missing required: ${key}`);
    process.exit(1);
  }
  return val;
}

function optionalEnv(key: string, fallback: string): string {
  return process.env[key] ?? fallback;
}

/**
 * Derive compressed secp256k1 public key hex from WIF.
 * This is the server's identityKey per BRC-105.
 * Falls back to a clearly-marked test key if derivation fails.
 */
function deriveIdentityKey(wif: string): string {
  try {
    // Dynamic import to avoid failing at module load time in tests
    // @bsv/sdk PrivateKey.fromWif() -> .toPublicKey() -> .toString()
    const { PrivateKey } = require('@bsv/sdk');
    const privKey = PrivateKey.fromWif(wif);
    const pubKey = privKey.toPublicKey();
    const hex = pubKey.toString() as string;

    // Validate: must be 66 chars (33 bytes), start with 02 or 03
    if (hex.length === 66 && (hex.startsWith('02') || hex.startsWith('03'))) {
      return hex;
    }
    console.warn('[ENV] identityKey derived but unexpected format, using raw');
    return hex;
  } catch (e: any) {
    console.warn(`[ENV] Could not derive identityKey from WIF: ${e.message}`);
    // Return a clearly-marked placeholder for test environments
    return 'IDENTITY_KEY_DERIVATION_FAILED';
  }
}

export function loadEnv(): EnvConfig {
  const wif = requireEnv('MAINNET_WIF');
  return {
    PORT: parseInt(optionalEnv('MARKETPLACE_PORT', '3001'), 10),
    SQLITE_PATH: optionalEnv('SQLITE_PATH', resolve(__dirname, '../../data/marketplace.db')),
    MAINNET_WIF: wif,
    PLATFORM_ADDRESS: requireEnv('PLATFORM_ADDRESS'),
    PLATFORM_FEE_BPS: parseInt(optionalEnv('PLATFORM_FEE_BPS', '500'), 10),
    RATE_LIMIT_MAX: parseInt(optionalEnv('RATE_LIMIT_MAX', '60'), 10),
    USE_REAL_BROADCASTER: optionalEnv('USE_REAL_BROADCASTER', 'false') === 'true',
    NONCE_TTL_SECONDS: parseInt(optionalEnv('NONCE_TTL_SECONDS', '600'), 10),
    IDENTITY_KEY: deriveIdentityKey(wif),
  };
}

/**
 * Testable env with defaults — no process.exit, no WIF derivation.
 * Uses a deterministic test identity key (valid compressed pubkey format).
 */
export function loadTestEnv(overrides: Partial<EnvConfig> = {}): EnvConfig {
  return {
    PORT: 0,
    SQLITE_PATH: ':memory:',
    MAINNET_WIF: 'L1Rx...testkey',
    PLATFORM_ADDRESS: '1TestPlatformAddress',
    PLATFORM_FEE_BPS: 500,
    RATE_LIMIT_MAX: 1000,
    USE_REAL_BROADCASTER: false,
    NONCE_TTL_SECONDS: 600,
    // Deterministic test identity key (valid format: 02 + 32 bytes hex)
    IDENTITY_KEY: '02' + 'ab'.repeat(32),
    ...overrides,
  };
}
