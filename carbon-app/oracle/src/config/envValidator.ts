/**
 * envValidator — Central environment variable validation for mission24h.
 *
 * Single source of truth for required and optional env vars.
 * Call validateMissionEnv() at startup to fail-fast on bad config.
 *
 * Usage:
 *   import { validateMissionEnv } from '../config/envValidator';
 *   const config = validateMissionEnv(isConfirmMode);
 *   // If this returns, all critical vars are present and valid.
 *   // If not, process.exit(1) has already been called with a clear error.
 */

// -----------------------------------------------------------
// Schema
// -----------------------------------------------------------

interface EnvVarDef {
  name: string;
  required: 'always' | 'confirm-only' | 'optional';
  type: 'string' | 'wif' | 'url' | 'number';
  description: string;
  default?: string;
}

const MISSION_ENV_SCHEMA: EnvVarDef[] = [
  // -- Blockchain (critical for --confirm)
  {
    name: 'MAINNET_WIF',
    required: 'confirm-only',
    type: 'wif',
    description: 'Private key (WIF format) for signing MainNet transactions',
  },
  {
    name: 'MAINNET_WALLET_ADDRESS',
    required: 'confirm-only',
    type: 'string',
    description: 'BSV MainNet address for balance checks and UTXO fetching',
  },

  // -- Telegram (optional but warn if missing)
  {
    name: 'TELEGRAM_BOT_TOKEN',
    required: 'optional',
    type: 'string',
    description: 'Telegram bot token for Sentinel alerts and Commander',
  },
  {
    name: 'TELEGRAM_CHAT_ID',
    required: 'optional',
    type: 'string',
    description: 'Telegram chat ID for receiving mission alerts',
  },

  // -- Tuning (optional with defaults)
  {
    name: 'FEE_RATE_SAT_BYTE',
    required: 'optional',
    type: 'number',
    description: 'Fee rate in sat/byte. Standard=0.5, Arcade min=0.5. See config/constants.ts',
    default: '0.5',
  },
];

// -----------------------------------------------------------
// Validation
// -----------------------------------------------------------

interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

function validateType(value: string, type: EnvVarDef['type'], name: string): string | null {
  switch (type) {
    case 'wif': {
      // WIF keys start with K, L (compressed) or 5 (uncompressed)
      if (!/^[KL5][1-9A-HJ-NP-Za-km-z]{50,51}$/.test(value)) {
        return `${name}: invalid WIF format (expected base58 starting with K, L, or 5)`;
      }
      return null;
    }
    case 'number': {
      if (isNaN(parseFloat(value))) {
        return `${name}: expected a number, got "${value}"`;
      }
      return null;
    }
    case 'url': {
      try {
        new URL(value);
        return null;
      } catch {
        return `${name}: invalid URL "${value}"`;
      }
    }
    case 'string':
      return null;
  }
}

function validate(confirmMode: boolean): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  for (const def of MISSION_ENV_SCHEMA) {
    const value = process.env[def.name];
    const isEmpty = !value || value.trim() === '';

    // Check presence
    if (isEmpty) {
      if (def.required === 'always') {
        errors.push(`MISSING: ${def.name} — ${def.description}`);
      } else if (def.required === 'confirm-only' && confirmMode) {
        errors.push(`MISSING (required for --confirm): ${def.name} — ${def.description}`);
      } else if (def.required === 'optional' && !def.default) {
        warnings.push(`UNSET: ${def.name} — ${def.description} (functionality will be limited)`);
      }
      continue;
    }

    // Check type
    const typeError = validateType(value, def.type, def.name);
    if (typeError) {
      if (def.required === 'always' || (def.required === 'confirm-only' && confirmMode)) {
        errors.push(typeError);
      } else {
        warnings.push(typeError);
      }
    }
  }

  return { valid: errors.length === 0, errors, warnings };
}

// -----------------------------------------------------------
// Public API
// -----------------------------------------------------------

export interface MissionEnvConfig {
  mainnetWif: string | undefined;
  mainnetWalletAddress: string | undefined;
  telegramBotToken: string | undefined;
  telegramChatId: string | undefined;
  feeRateSatByte: number;
}

/**
 * Validate environment variables for mission24h.
 * In --confirm mode, critical vars are enforced.
 * In dry-run mode, only warns about missing optional vars.
 *
 * Returns a typed config object if validation passes.
 * Calls process.exit(1) if critical vars are missing or invalid.
 */
export function validateMissionEnv(confirmMode: boolean): MissionEnvConfig {
  const result = validate(confirmMode);

  // Print warnings
  if (result.warnings.length > 0) {
    console.log('[EnvValidator] Warnings:');
    result.warnings.forEach((w) => console.log(`  ⚠ ${w}`));
  }

  // Fail-fast on errors
  if (!result.valid) {
    console.error('\n[EnvValidator] FATAL — Environment validation failed:');
    result.errors.forEach((e) => console.error(`  ✗ ${e}`));
    console.error('\nFix the above and restart. See oracle/.env.example for reference.\n');
    process.exit(1);
  }

  if (result.warnings.length === 0 && result.errors.length === 0) {
    console.log('[EnvValidator] All environment variables OK');
  }

  return {
    mainnetWif: process.env.MAINNET_WIF || undefined,
    mainnetWalletAddress: process.env.MAINNET_WALLET_ADDRESS || undefined,
    telegramBotToken: process.env.TELEGRAM_BOT_TOKEN || undefined,
    telegramChatId: process.env.TELEGRAM_CHAT_ID || undefined,
    feeRateSatByte: parseFloat(process.env.FEE_RATE_SAT_BYTE || '0.5'),
  };
}
