// ============================================================
// CENTRALIZED API CONFIG — Single source of truth for URLs
// ============================================================
// Política: NINGÚN fallback a localhost en producción.
// Si la variable de entorno no está definida, el valor es '' (vacío).
// El componente que lo usa debe degradar gracefully.
// Esto evita que puertos internos aparezcan en el bundle JS público.
// ============================================================

// --- Public Dashboard (read-only) ---
export const PUBLIC_ORACLE_URL = process.env.NEXT_PUBLIC_ORACLE_URL ?? '';

// --- Oracle principal (wsEngine/sensorSim) ---
export const ORACLE_WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? '';
export const ORACLE_API_URL = process.env.NEXT_PUBLIC_API_URL ?? '';

// --- Mission Eagle Eye — SERVICIO INTERNO ---
export const MISSION_WS_URL = process.env.NEXT_PUBLIC_MISSION_WS_URL ?? '';
export const MISSION_API_URL = process.env.NEXT_PUBLIC_MISSION_API_URL ?? '';

// --- Control Daemon — SERVICIO INTERNO ---
export const DAEMON_URL = process.env.NEXT_PUBLIC_DAEMON_URL ?? '';

// --- Minting Pipeline / Strategy Agent — SERVICIO INTERNO ---
export const PIPELINE_API_URL = process.env.NEXT_PUBLIC_PIPELINE_API_URL ?? '';

// --- Verify Service ---
export const VERIFY_API_URL = process.env.NEXT_PUBLIC_VERIFY_API_URL ?? '';

// --- Evidence Pack ---
export const EVIDENCE_PACK_API_URL = process.env.NEXT_PUBLIC_EP_API_URL ?? '';

// --- Fuel ---
export const FUEL_WS_URL = process.env.NEXT_PUBLIC_FUEL_WS_URL ?? '';
export const FUEL_API_URL = process.env.NEXT_PUBLIC_FUEL_API_URL ?? '';

// --- ProofTag Verify ---
export const PROOFTAG_API_URL = process.env.NEXT_PUBLIC_PROOFTAG_API_URL ?? '';

// --- Stress Test (Terranode) — SERVICIO INTERNO ---
export const TERRANODE_WS_URL = process.env.NEXT_PUBLIC_TERRANODE_WS_URL ?? '';
export const TERRANODE_API_URL = process.env.NEXT_PUBLIC_TERRANODE_API_URL ?? '';
