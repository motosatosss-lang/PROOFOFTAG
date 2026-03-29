// ============================================================
// CENTRALIZED API CONFIG — Single source of truth for URLs
// ============================================================
// All components MUST import from here. No inline localhost.
//
// Política de fallbacks:
//   - Servicios PÚBLICOS (demo): fallback a localhost para desarrollo.
//     En producción, la env var debe estar explícitamente configurada.
//   - Servicios INTERNOS (ops, mission, daemon): fallback a '' (vacío).
//     Si la var no está, el componente que los usa debe degradar
//     gracefully (mostrar "no disponible"), no intentar conectarse a
//     un puerto interno que en producción no existe.
//     Esto evita que puertos internos (3005, 3006, 8008...) aparezcan
//     en el bundle JS público como fallbacks activos.
// ============================================================

// --- Public Dashboard (read-only) ---
// No localhost default: si no está configurado, degrada a WoC-only mode.
export const PUBLIC_ORACLE_URL = process.env.NEXT_PUBLIC_ORACLE_URL ?? '';

// --- Oracle principal (wsEngine/sensorSim) ---
// Fallback a localhost sólo para desarrollo local.
export const ORACLE_WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3001';
export const ORACLE_API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

// --- Mission Eagle Eye (mission24h) — SERVICIO INTERNO ---
// Sin fallback a localhost: mission24h no se expone en producción.
// Si no está configurado → el componente que lo usa muestra "no disponible".
export const MISSION_WS_URL = process.env.NEXT_PUBLIC_MISSION_WS_URL ?? '';
export const MISSION_API_URL = process.env.NEXT_PUBLIC_MISSION_API_URL ?? '';

// --- Control Daemon — SERVICIO INTERNO ---
export const DAEMON_URL = process.env.NEXT_PUBLIC_DAEMON_URL ?? '';

// --- Minting Pipeline / Strategy Agent — SERVICIO INTERNO ---
export const PIPELINE_API_URL = process.env.NEXT_PUBLIC_PIPELINE_API_URL ?? '';

// --- Verify Service ---
// Fallback a localhost para desarrollo. En producción: ruteado por Nginx.
export const VERIFY_API_URL = process.env.NEXT_PUBLIC_VERIFY_API_URL || 'http://localhost:3007/api/verify';

// --- Evidence Pack ---
export const EVIDENCE_PACK_API_URL = process.env.NEXT_PUBLIC_EP_API_URL ?? '';

// --- Fuel ---
export const FUEL_WS_URL = process.env.NEXT_PUBLIC_FUEL_WS_URL || 'ws://localhost:8011';
export const FUEL_API_URL = process.env.NEXT_PUBLIC_FUEL_API_URL || 'http://localhost:8011';

// --- ProofTag Verify ---
export const PROOFTAG_API_URL = process.env.NEXT_PUBLIC_PROOFTAG_API_URL || 'http://localhost:8012';

// --- Stress Test (Terranode) — SERVICIO INTERNO ---
export const TERRANODE_WS_URL = process.env.NEXT_PUBLIC_TERRANODE_WS_URL ?? '';
export const TERRANODE_API_URL = process.env.NEXT_PUBLIC_TERRANODE_API_URL ?? '';
