'use client';

import { useState, useCallback, useEffect, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { PROOFTAG_API_URL } from '@/config/api';

/**
 * /prooftag/verify — Public Product Verification Page
 *
 * QR-scan flow:  /prooftag/verify?id=VAX-2026-CLEAN  → auto-verify on load
 * Manual flow:   user types product ID + hits Verificar
 * Camera flow:   tap camera icon → scan QR → auto-verify
 *
 * Calls ProofTag Verify API at PROOFTAG_API_URL (default :8012).
 */

const API_URL = PROOFTAG_API_URL;

// ─── Types ──────────────────────────────────────────────────────

interface CheckpointInfo {
  index: number;
  typeLabel: string;
  statusLabel: string;
  temperatureC: number;
  humidityPct: number;
  location: { lat: number; lng: number; name: string };
  timestamp: string;
  withinThreshold: boolean;
}

interface AgenticPayInfo {
  orderId: string;
  invoiceRef: string;
  invoiceDescription: string;
  amountSats: number;
  invoiceAmountDisplay: string;
  buyer: { name: string; role: string; bsvAddress: string };
  supplier: { name: string; role: string; bsvAddress: string };
  status: 'PENDING' | 'RELEASED' | 'BLOCKED' | 'DISPUTED';
  releasedAt?: string;
  releaseTxid?: string;
  blockReason?: string;
  justResolved: boolean;
  resolvedBy: string;
}

interface VerificationResult {
  verdict: 'VERIFIED' | 'FAILED' | 'PARTIAL' | 'UNKNOWN';
  summary: string;
  product: { id: string; batchId: string; vertical: string; verticalLabel: string };
  checkpoints: CheckpointInfo[];
  chain: {
    totalCheckpoints: number;
    firstSeen: string;
    lastSeen: string;
    durationHours: number;
    allWithinThreshold: boolean;
    breachCount: number;
    warningCount: number;
  };
  proof: {
    txid: string;
    merkleRoot: string;
    blockHeight: number;
    confirmations: number;
    evidenceState: string;
    explorerUrl: string;
  };
  signedAt: string;
  agenticPay: AgenticPayInfo | null;
}

// ─── Verdict Badge ───────────────────────────────────────────────

function VerdictBadge({ verdict }: { verdict: string }) {
  const styles: Record<string, string> = {
    VERIFIED: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40',
    PARTIAL:  'bg-yellow-500/20 text-yellow-400 border-yellow-500/40',
    FAILED:   'bg-red-500/20 text-red-400 border-red-500/40',
    UNKNOWN:  'bg-gray-500/20 text-gray-400 border-gray-500/40',
  };
  const icons: Record<string, string> = {
    VERIFIED: '✓', PARTIAL: '⚠', FAILED: '✗', UNKNOWN: '?',
  };
  const labels: Record<string, string> = {
    VERIFIED: 'VERIFICADO', PARTIAL: 'PARCIAL', FAILED: 'NO CONFORME', UNKNOWN: 'INSUFICIENTE',
  };
  return (
    <div className={`inline-flex items-center gap-3 px-6 py-3 rounded-xl border text-2xl font-bold ${styles[verdict] || styles.UNKNOWN}`}>
      <span className="text-3xl">{icons[verdict] || '?'}</span>
      <span>{labels[verdict] || verdict}</span>
    </div>
  );
}

// ─── Temperature Sparkline ────────────────────────────────────────

function TempSparkline({ checkpoints }: { checkpoints: CheckpointInfo[] }) {
  const W = 320;
  const H = 52;
  const PAD = 6;

  const temps = checkpoints.map(c => c.temperatureC);
  const min = Math.min(...temps) - 1;
  const max = Math.max(...temps) + 1;
  const range = max - min || 1;

  const pts = temps.map((t, i) => {
    const x = PAD + (i / Math.max(temps.length - 1, 1)) * (W - PAD * 2);
    const y = H - PAD - ((t - min) / range) * (H - PAD * 2);
    return [x, y] as [number, number];
  });

  const polyline = pts.map(([x, y]) => `${x},${y}`).join(' ');

  // Filled area
  const area = [
    `${pts[0][0]},${H - PAD}`,
    ...pts.map(([x, y]) => `${x},${y}`),
    `${pts[pts.length - 1][0]},${H - PAD}`,
  ].join(' ');

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: H }}>
      {/* Area fill */}
      <polygon points={area} fill="rgba(16,185,129,0.08)" />
      {/* Line */}
      <polyline points={polyline} fill="none" stroke="#10b981" strokeWidth="1.5" strokeLinejoin="round" />
      {/* Dots */}
      {pts.map(([x, y], i) => (
        <circle
          key={i}
          cx={x} cy={y} r="3"
          fill={checkpoints[i].withinThreshold ? '#10b981' : checkpoints[i].statusLabel === 'Warning' ? '#eab308' : '#ef4444'}
          stroke="#111827"
          strokeWidth="1"
        />
      ))}
    </svg>
  );
}

// ─── Journey Timeline ─────────────────────────────────────────────

function JourneyTimeline({ checkpoints }: { checkpoints: CheckpointInfo[] }) {
  return (
    <div className="relative">
      {/* Vertical connector line */}
      <div className="absolute left-[19px] top-5 bottom-5 w-px bg-gray-700" />

      <div className="space-y-3">
        {checkpoints.map((cp, i) => {
          const isOk      = cp.statusLabel === 'OK';
          const isWarning = cp.statusLabel === 'Warning';
          const isBreach  = !isOk && !isWarning;
          const isLast    = i === checkpoints.length - 1;

          const dotColor  = isOk ? 'bg-emerald-500' : isWarning ? 'bg-yellow-500' : 'bg-red-500';
          const cardBorder = isOk
            ? 'border-emerald-500/20 hover:border-emerald-500/40'
            : isWarning
              ? 'border-yellow-500/20 hover:border-yellow-500/40'
              : 'border-red-500/30 hover:border-red-500/50';
          const tempColor = cp.withinThreshold ? 'text-emerald-400' : isWarning ? 'text-yellow-400' : 'text-red-400';

          return (
            <div key={cp.index} className="flex gap-4">
              {/* Dot + connector */}
              <div className="flex-shrink-0 flex flex-col items-center">
                <div className={`w-[10px] h-[10px] rounded-full mt-3 z-10 ring-2 ring-gray-900 ${dotColor}`} />
                {!isLast && <div className="w-px flex-1 bg-transparent" />}
              </div>

              {/* Card */}
              <div className={`flex-1 mb-1 rounded-lg border bg-gray-900/40 p-3 transition ${cardBorder}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-xs font-semibold text-gray-300">{cp.typeLabel}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
                        isOk
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : isWarning
                            ? 'bg-yellow-500/15 text-yellow-400'
                            : 'bg-red-500/15 text-red-400'
                      }`}>
                        {cp.statusLabel}
                      </span>
                    </div>
                    <div className="text-xs text-gray-500 truncate">{cp.location.name}</div>
                  </div>

                  <div className="text-right flex-shrink-0">
                    <div className={`text-sm font-semibold tabular-nums ${tempColor}`}>
                      {cp.temperatureC.toFixed(1)}°C
                    </div>
                    <div className="text-[10px] text-gray-600">{cp.humidityPct}% hum</div>
                  </div>
                </div>

                <div className="mt-2 flex items-center justify-between text-[10px] text-gray-600">
                  <span>
                    {new Date(cp.timestamp).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' })}
                    {' '}
                    {new Date(cp.timestamp).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <span className="font-mono opacity-60">
                    #{String(cp.index + 1).padStart(2, '0')}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── AgenticPay Card ──────────────────────────────────────────────

function AgenticPayCard({ pay }: { pay: AgenticPayInfo }) {
  const isReleased = pay.status === 'RELEASED';
  const isBlocked  = pay.status === 'BLOCKED';
  const isPending  = pay.status === 'PENDING';

  const containerStyle = isReleased
    ? 'border-emerald-500/30 bg-emerald-500/5'
    : isBlocked
      ? 'border-red-500/30 bg-red-500/5'
      : 'border-gray-700 bg-gray-900/40';

  const headerColor = isReleased ? 'text-emerald-400' : isBlocked ? 'text-red-400' : 'text-gray-400';

  const statusLabel = isReleased ? 'PAGO LIBERADO' : isBlocked ? 'PAGO BLOQUEADO' : 'PAGO PENDIENTE';
  const statusIcon  = isReleased ? '✓' : isBlocked ? '✗' : '⏳';

  // Format sats → BSV
  const bsvAmount = (pay.amountSats / 1e8).toFixed(6);

  return (
    <div className={`rounded-xl border p-5 ${containerStyle}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold tracking-widest text-gray-500 uppercase">
            Pago Agéntico
          </span>
          <span className="text-[10px] px-2 py-0.5 rounded bg-gray-800 text-gray-500 border border-gray-700">
            BSV Association Hackathon
          </span>
        </div>
        <div className={`flex items-center gap-1.5 text-sm font-bold ${headerColor}`}>
          <span>{statusIcon}</span>
          <span>{statusLabel}</span>
        </div>
      </div>

      {/* Key narrative: the agent acted automatically */}
      {pay.justResolved && (
        <div className={`text-xs rounded-lg px-3 py-2 mb-4 ${
          isReleased
            ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
            : isBlocked
              ? 'bg-red-500/10 text-red-300 border border-red-500/20'
              : 'bg-gray-800 text-gray-400'
        }`}>
          {isReleased
            ? '⚡ El agente acaba de liberar el pago automáticamente al detectar VERIFICADO — sin intervención humana.'
            : isBlocked
              ? '🛑 El agente bloqueó el pago automáticamente al detectar una brecha en la cadena de frío.'
              : 'Pago en espera de resolución de verificación.'}
        </div>
      )}

      {/* Amount */}
      <div className="flex items-end justify-between mb-4">
        <div>
          <div className="text-[10px] text-gray-500 uppercase tracking-wide mb-1">Importe escrow</div>
          <div className={`text-2xl font-black tabular-nums ${headerColor}`}>
            {isReleased ? `${bsvAmount} BSV` : isBlocked ? '0 BSV' : `${bsvAmount} BSV`}
          </div>
          <div className="text-[10px] text-gray-600 mt-0.5">
            {isBlocked ? 'retenido' : 'liberado al proveedor'} · factura {pay.invoiceAmountDisplay}
          </div>
        </div>
        <div className="text-right">
          <div className="text-[10px] text-gray-500 mb-0.5">Referencia</div>
          <div className="text-xs font-mono text-gray-400">{pay.invoiceRef}</div>
        </div>
      </div>

      {/* Parties */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-gray-900/60 rounded-lg p-3 border border-gray-800">
          <div className="text-[10px] text-gray-500 uppercase mb-1">Comprador</div>
          <div className="text-xs font-semibold text-gray-200 leading-tight">{pay.buyer.name}</div>
          <div className="text-[10px] text-gray-600 font-mono mt-0.5 truncate">{pay.buyer.bsvAddress.slice(0, 18)}…</div>
        </div>
        <div className="bg-gray-900/60 rounded-lg p-3 border border-gray-800">
          <div className="text-[10px] text-gray-500 uppercase mb-1">Proveedor</div>
          <div className="text-xs font-semibold text-gray-200 leading-tight">{pay.supplier.name}</div>
          <div className="text-[10px] text-gray-600 font-mono mt-0.5 truncate">{pay.supplier.bsvAddress.slice(0, 18)}…</div>
        </div>
      </div>

      {/* Resolution details */}
      {isReleased && pay.releaseTxid && (
        <div className="space-y-2 text-xs">
          <div className="flex justify-between items-center">
            <span className="text-gray-500">TX de liberación</span>
            <span className="font-mono text-emerald-400/80 text-[10px]">
              {pay.releaseTxid.startsWith('DEMO-')
                ? pay.releaseTxid
                : `${pay.releaseTxid.slice(0, 12)}…${pay.releaseTxid.slice(-8)}`}
            </span>
          </div>
          {pay.releasedAt && (
            <div className="flex justify-between items-center">
              <span className="text-gray-500">Liberado a las</span>
              <span className="text-gray-300">
                {new Date(pay.releasedAt).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            </div>
          )}
        </div>
      )}

      {isBlocked && pay.blockReason && (
        <div className="text-[11px] text-red-400/80 bg-red-500/5 border border-red-500/15 rounded-lg px-3 py-2">
          {pay.blockReason}
        </div>
      )}

      {/* Agent attribution */}
      <div className="mt-4 pt-3 border-t border-gray-800 flex items-center justify-between">
        <span className="text-[10px] text-gray-600">Resuelto por</span>
        <span className="text-[10px] text-gray-500 font-mono">{pay.resolvedBy}</span>
      </div>
    </div>
  );
}

// ─── QR Camera Scanner ──────────────────────────────────────────

function QrScanner({ onScan, onClose }: { onScan: (value: string) => void; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let animId: number;

    async function startCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } },
        });
        if (cancelled) { stream.getTracks().forEach(t => t.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        // Use BarcodeDetector if available (Chrome/Edge)
        if ('BarcodeDetector' in window) {
          const detector = new (window as any).BarcodeDetector({ formats: ['qr_code'] });
          const scan = async () => {
            if (cancelled || !videoRef.current) return;
            try {
              const barcodes = await detector.detect(videoRef.current);
              if (barcodes.length > 0) {
                const raw = barcodes[0].rawValue;
                // Extract product ID from URL or use raw value
                const match = raw.match(/[?&]id=([^&]+)/);
                onScan(match ? decodeURIComponent(match[1]) : raw);
                return;
              }
            } catch { /* ignore frame errors */ }
            animId = requestAnimationFrame(scan);
          };
          animId = requestAnimationFrame(scan);
        } else {
          setScanError('Tu navegador no soporta escaneo QR nativo. Usa Chrome o Edge, o introduce el ID manualmente.');
        }
      } catch {
        setScanError('No se pudo acceder a la camara. Permite el acceso o introduce el ID manualmente.');
      }
    }

    startCamera();

    return () => {
      cancelled = true;
      if (animId) cancelAnimationFrame(animId);
      streamRef.current?.getTracks().forEach(t => t.stop());
    };
  }, [onScan]);

  return (
    <div className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-4">
      <div className="relative w-full max-w-sm">
        <button
          onClick={onClose}
          className="absolute -top-10 right-0 text-gray-400 hover:text-white text-sm transition"
        >
          Cerrar
        </button>

        <div className="relative rounded-2xl overflow-hidden border border-gray-700 bg-black">
          <video
            ref={videoRef}
            className="w-full aspect-square object-cover"
            playsInline
            muted
          />
          {/* Scanning overlay */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-48 h-48 border-2 border-emerald-500/60 rounded-2xl">
              <div className="w-full h-0.5 bg-emerald-500/40 animate-pulse mt-[50%]" />
            </div>
          </div>
        </div>

        {scanError && (
          <div className="mt-4 text-center text-sm text-yellow-400 bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-3">
            {scanError}
          </div>
        )}

        <p className="text-center text-xs text-gray-500 mt-4">
          Apunta la camara al codigo QR del producto
        </p>
      </div>
    </div>
  );
}

// ─── Share Result ────────────────────────────────────────────────

function ShareButton({ productId, verdict }: { productId: string; verdict: string }) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const url = `${window.location.origin}/prooftag/verify?id=${encodeURIComponent(productId)}`;
    const text = `ProofTag: ${productId} — ${verdict}`;

    if (navigator.share) {
      try {
        await navigator.share({ title: 'ProofTag Verificacion', text, url });
        return;
      } catch { /* user cancelled or unsupported */ }
    }

    // Fallback: copy to clipboard
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard not available */ }
  };

  return (
    <button
      onClick={handleShare}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-gray-400 hover:text-emerald-400 bg-gray-800 hover:bg-gray-700 rounded-lg border border-gray-700 transition"
    >
      {copied ? (
        <>
          <span>{'\u2713'}</span>
          <span>Copiado</span>
        </>
      ) : (
        <>
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
          </svg>
          <span>Compartir</span>
        </>
      )}
    </button>
  );
}

// ─── Main Page ───────────────────────────────────────────────────

export default function ProofTagVerifyPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-gray-500 text-sm">Cargando verificador...</div>
      </div>
    }>
      <ProofTagVerifyInner />
    </Suspense>
  );
}

function ProofTagVerifyInner() {
  const searchParams = useSearchParams();
  const [query, setQuery]   = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult]   = useState<VerificationResult | null>(null);
  const [error, setError]     = useState<string | null>(null);
  const [showScanner, setShowScanner] = useState(false);
  const didAutoVerify = useRef(false);

  const handleVerify = useCallback(async (productId?: string) => {
    const q = (productId ?? query).trim();
    if (!q) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch(`${API_URL}/api/v1/prooftag/verify/${encodeURIComponent(q)}`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: 'Error de conexion' }));
        setError(err.message || `Error ${res.status}`);
        return;
      }
      setResult(await res.json());
    } catch {
      setError('No se pudo conectar con el servicio de verificacion. Asegurate de que el servidor esta corriendo en el puerto 8012.');
    } finally {
      setLoading(false);
    }
  }, [query]);

  // Auto-verify from ?id= URL param (QR scan flow)
  useEffect(() => {
    if (didAutoVerify.current) return;
    const id = searchParams.get('id');
    if (id) {
      didAutoVerify.current = true;
      setQuery(id);
      handleVerify(id);
    }
  }, [searchParams, handleVerify]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleVerify();
  };

  const handleScanResult = useCallback((value: string) => {
    setShowScanner(false);
    setQuery(value);
    handleVerify(value);
  }, [handleVerify]);

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* QR Scanner Overlay */}
      {showScanner && (
        <QrScanner
          onScan={handleScanResult}
          onClose={() => setShowScanner(false)}
        />
      )}

      {/* Header */}
      <header className="border-b border-gray-800 px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Link href="/prooftag" className="flex items-center gap-2 hover:opacity-80 transition">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center">
              <span className="text-emerald-400 font-bold text-sm">PT</span>
            </div>
            <span className="font-semibold text-gray-200">ProofTag</span>
          </Link>
          <span className="text-xs text-gray-600">Verificacion independiente</span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12">
        {/* Search */}
        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold mb-2">Verificar Producto</h1>
          <p className="text-gray-400 mb-8 text-sm">
            Introduce el ID del producto o escanea el QR para verificar su cadena de custodia.
          </p>

          <div className="flex gap-2 max-w-xl mx-auto">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="ID de producto (ej: VAX-2026-CLEAN)"
              className="flex-1 px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 transition text-sm"
            />
            <button
              onClick={() => setShowScanner(true)}
              className="px-3 py-3 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-lg transition"
              title="Escanear QR con camara"
            >
              <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 7V5a2 2 0 012-2h2m10 0h2a2 2 0 012 2v2m0 10v2a2 2 0 01-2 2h-2M5 21H3a2 2 0 01-2-2v-2m5-4H4m16-2h-2m-6-6V4m0 16v-2" />
              </svg>
            </button>
            <button
              onClick={() => handleVerify()}
              disabled={loading || !query.trim()}
              className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:bg-gray-700 disabled:text-gray-500 rounded-lg font-medium transition text-sm"
            >
              {loading ? 'Verificando...' : 'Verificar'}
            </button>
          </div>

          {/* Quick demo links */}
          <div className="mt-3 flex gap-3 justify-center flex-wrap">
            <span className="text-xs text-gray-600">Demo:</span>
            {[
              { id: 'VAX-2026-CLEAN',  label: 'OK' },
              { id: 'VAX-2026-WARN',   label: 'Advertencia' },
              { id: 'VAX-2026-BREACH', label: 'Breach' },
            ].map(({ id, label }) => (
              <button
                key={id}
                onClick={() => { setQuery(id); handleVerify(id); }}
                className="text-xs text-emerald-500/60 hover:text-emerald-400 transition underline underline-offset-2"
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Loading skeleton */}
        {loading && (
          <div className="max-w-2xl mx-auto space-y-4 animate-pulse">
            <div className="h-12 bg-gray-800 rounded-xl w-48 mx-auto" />
            <div className="h-4 bg-gray-800 rounded w-64 mx-auto" />
            <div className="h-32 bg-gray-800 rounded-lg" />
            <div className="h-48 bg-gray-800 rounded-lg" />
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <div className="max-w-xl mx-auto mb-8 p-4 rounded-lg border border-red-500/30 bg-red-500/10 text-red-400 text-sm">
            {error}
          </div>
        )}

        {/* Result */}
        {result && !loading && (
          <div className="space-y-8 max-w-2xl mx-auto">

            {/* ── Verdict ── */}
            <div className="text-center">
              <VerdictBadge verdict={result.verdict} />
              <p className="mt-4 text-gray-400 text-sm max-w-md mx-auto">{result.summary}</p>
              <div className="mt-3">
                <ShareButton productId={result.product.id} verdict={result.verdict} />
              </div>
            </div>

            {/* ── Product header ── */}
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-gray-900/50 border border-gray-800 rounded-lg p-3">
                <div className="text-[10px] text-gray-500 mb-1 uppercase tracking-wide">Producto</div>
                <div className="text-xs font-semibold truncate">{result.product.id}</div>
                <div className="text-[10px] text-gray-600 mt-0.5">Lote: {result.product.batchId}</div>
              </div>
              <div className="bg-gray-900/50 border border-gray-800 rounded-lg p-3">
                <div className="text-[10px] text-gray-500 mb-1 uppercase tracking-wide">Sector</div>
                <div className="text-xs font-semibold">{result.product.verticalLabel}</div>
              </div>
              <div className="bg-gray-900/50 border border-gray-800 rounded-lg p-3">
                <div className="text-[10px] text-gray-500 mb-1 uppercase tracking-wide">Trayecto</div>
                <div className="text-xs font-semibold">{result.chain.durationHours}h</div>
                <div className="text-[10px] text-gray-600 mt-0.5">{result.chain.totalCheckpoints} checkpoints</div>
              </div>
            </div>

            {/* ── Stats bar ── */}
            <div className="flex gap-4 justify-center text-xs">
              <span className="flex items-center gap-1.5 text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                {result.chain.totalCheckpoints - result.chain.breachCount - result.chain.warningCount} OK
              </span>
              {result.chain.warningCount > 0 && (
                <span className="flex items-center gap-1.5 text-yellow-400">
                  <span className="w-2 h-2 rounded-full bg-yellow-500" />
                  {result.chain.warningCount} Advertencia{result.chain.warningCount > 1 ? 's' : ''}
                </span>
              )}
              {result.chain.breachCount > 0 && (
                <span className="flex items-center gap-1.5 text-red-400">
                  <span className="w-2 h-2 rounded-full bg-red-500" />
                  {result.chain.breachCount} Violacion{result.chain.breachCount > 1 ? 'es' : ''}
                </span>
              )}
            </div>

            {/* ── Temperature trend ── */}
            {result.checkpoints.length > 0 && (
              <div className="bg-gray-900/50 border border-gray-800 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-medium text-gray-400 uppercase tracking-wide">Temperatura</span>
                  <span className="text-[10px] text-gray-600">
                    {Math.min(...result.checkpoints.map(c => c.temperatureC)).toFixed(1)}°C —{' '}
                    {Math.max(...result.checkpoints.map(c => c.temperatureC)).toFixed(1)}°C
                  </span>
                </div>
                <TempSparkline checkpoints={result.checkpoints} />
                <div className="flex justify-between text-[10px] text-gray-600 mt-1 px-1">
                  <span>{result.checkpoints[0]?.typeLabel}</span>
                  <span>{result.checkpoints[result.checkpoints.length - 1]?.typeLabel}</span>
                </div>
              </div>
            )}

            {/* ── Journey timeline ── */}
            <div>
              <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wide mb-4">
                Cadena de Custodia
              </h2>
              <JourneyTimeline checkpoints={result.checkpoints} />
            </div>

            {/* ── On-chain proof ── */}
            <div className="bg-gray-900/50 border border-gray-800 rounded-lg p-5">
              <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-4">
                Prueba Criptografica
              </h2>
              <div className="space-y-3 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">Merkle Root</span>
                  <span className="text-gray-300 font-mono opacity-70 truncate max-w-[220px] text-[10px]">
                    {result.proof.merkleRoot}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">Estado</span>
                  <span className="text-emerald-400 capitalize">{result.proof.evidenceState}</span>
                </div>
                {result.proof.confirmations > 0 && (
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500">Confirmaciones</span>
                    <span className="text-gray-300">{result.proof.confirmations.toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">Sellado</span>
                  <span className="text-gray-300">{new Date(result.signedAt).toLocaleString('es-ES')}</span>
                </div>
                {result.proof.txid !== '0'.repeat(64) && (
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500">TXID</span>
                    <a
                      href={result.proof.explorerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-400 hover:text-emerald-300 font-mono text-[10px] truncate max-w-[200px]"
                    >
                      {result.proof.txid.slice(0, 12)}...{result.proof.txid.slice(-8)}
                    </a>
                  </div>
                )}
              </div>
            </div>

            {/* ── AgenticPay ── */}
            {result.agenticPay && (
              <AgenticPayCard pay={result.agenticPay} />
            )}

            {/* ── Route timestamps ── */}
            <div className="text-center text-[10px] text-gray-600 pb-4">
              Primera lectura: {new Date(result.chain.firstSeen).toLocaleString('es-ES')} —
              Ultima lectura: {new Date(result.chain.lastSeen).toLocaleString('es-ES')}
            </div>

          </div>
        )}
      </main>

      <footer className="border-t border-gray-800 py-6 text-center text-xs text-gray-600">
        <p>ProofTag — Verificacion de realidad fisica sobre BSV Chronicle</p>
        <p className="mt-1">Cada dato es verificable. Cada prueba es publica.</p>
      </footer>
    </div>
  );
}
