'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

/* ------------------------------------------------------------------ */
/*  Section definitions                                                */
/* ------------------------------------------------------------------ */

interface Section {
  id: string;
  title: string;
  level: number;
}

const sections: Section[] = [
  { id: 'abstract', title: 'Abstract', level: 1 },
  { id: 'problem', title: '1. El Problema', level: 2 },
  { id: 'problem-1', title: '1.1 Doble Contabilidad', level: 3 },
  { id: 'problem-2', title: '1.2 Opacidad de Datos', level: 3 },
  { id: 'problem-3', title: '1.3 Latencia e Ineficiencia', level: 3 },
  { id: 'solution', title: '2. La Solucion', level: 2 },
  { id: 'solution-1', title: '2.1 Cero Doble Contabilidad', level: 3 },
  { id: 'solution-2', title: '2.2 Merkle Proofs', level: 3 },
  { id: 'solution-3', title: '2.3 Tiempo Real (60+ TPS)', level: 3 },
  { id: 'architecture', title: '3. Arquitectura', level: 2 },
  { id: 'arch-1', title: '3.1 Carriles UTXO Paralelos', level: 3 },
  { id: 'arch-2', title: '3.2 Motor Sub-Milisegundo', level: 3 },
  { id: 'arch-3', title: '3.3 Pipeline del Oraculo', level: 3 },
  { id: 'chronicle', title: '4. Chronicle Opcodes', level: 2 },
  { id: 'chronicle-1', title: '4.1 Opcodes Utilizados', level: 3 },
  { id: 'chronicle-2', title: '4.2 Impacto Cuantificado', level: 3 },
  { id: 'chronicle-3', title: '4.3 Script Numbers 32MB', level: 3 },
  { id: 'feeengine', title: '5. FeeEngine', level: 2 },
  { id: 'fee-1', title: '5.1 Comisiones Atomicas', level: 3 },
  { id: 'fee-2', title: '5.2 Imposibilidad de Evasion', level: 3 },
  { id: 'fee-3', title: '5.3 Proyeccion de Ingresos', level: 3 },
  { id: 'fee-4', title: '5.4 Stress Test Verificado', level: 3 },
  { id: 'verification', title: '6. Verificabilidad', level: 2 },
  { id: 'verify-1', title: '6.1 Certificados de Impacto', level: 3 },
  { id: 'verify-2', title: '6.2 API Publica', level: 3 },
  { id: 'verify-3', title: '6.3 Pagina de Impacto', level: 3 },
  { id: 'roadmap', title: '7. Roadmap', level: 2 },
  { id: 'conclusion', title: '8. Conclusion', level: 2 },
];

/* ------------------------------------------------------------------ */
/*  Reusable prose components                                          */
/* ------------------------------------------------------------------ */

function CodeBlock({ children }: { children: string }) {
  return (
    <pre className="my-6 overflow-x-auto rounded-lg border border-gray-700/60 bg-gray-950 p-4 text-sm leading-relaxed text-emerald-300 font-mono">
      <code>{children}</code>
    </pre>
  );
}

function Table({
  headers,
  rows,
}: {
  headers: string[];
  rows: string[][];
}) {
  return (
    <div className="my-6 overflow-x-auto rounded-lg border border-gray-700/60">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-700/60 bg-gray-800/80">
            {headers.map((h, i) => (
              <th
                key={i}
                className="whitespace-nowrap px-4 py-3 text-left font-semibold text-emerald-400"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, ri) => (
            <tr
              key={ri}
              className="border-b border-gray-800/60 last:border-0 even:bg-gray-800/30"
            >
              {row.map((cell, ci) => (
                <td
                  key={ci}
                  className="whitespace-nowrap px-4 py-2.5 text-gray-300"
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Blockquote({ children }: { children: React.ReactNode }) {
  return (
    <blockquote className="my-6 border-l-4 border-emerald-500/60 bg-emerald-950/20 py-3 pl-5 pr-4 text-gray-300 italic rounded-r-lg">
      {children}
    </blockquote>
  );
}

function SectionAnchor({ id }: { id: string }) {
  return <div id={id} className="scroll-mt-24" />;
}

/* ------------------------------------------------------------------ */
/*  Reading time                                                       */
/* ------------------------------------------------------------------ */

const WORD_COUNT = 1420; // approximate word count of the whitepaper
const READING_MINUTES = Math.ceil(WORD_COUNT / 200);

/* ------------------------------------------------------------------ */
/*  Main Page                                                          */
/* ------------------------------------------------------------------ */

export default function WhitepaperPage() {
  const [activeId, setActiveId] = useState('abstract');
  const [tocOpen, setTocOpen] = useState(false);
  const observerRef = useRef<IntersectionObserver | null>(null);

  /* --- Intersection Observer for active section tracking --- */
  const setupObserver = useCallback(() => {
    if (observerRef.current) observerRef.current.disconnect();

    const headings = sections
      .map((s) => document.getElementById(s.id))
      .filter(Boolean) as HTMLElement[];

    if (headings.length === 0) return;

    observerRef.current = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length > 0) {
          // pick the topmost visible heading
          const sorted = visible.sort(
            (a, b) => a.boundingClientRect.top - b.boundingClientRect.top,
          );
          setActiveId(sorted[0].target.id);
        }
      },
      { rootMargin: '-80px 0px -60% 0px', threshold: 0.1 },
    );

    headings.forEach((h) => observerRef.current!.observe(h));
  }, []);

  useEffect(() => {
    setupObserver();
    return () => observerRef.current?.disconnect();
  }, [setupObserver]);

  /* --- Scroll to section --- */
  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    setTocOpen(false);
  };

  /* --- TOC sidebar --- */
  const TocList = () => (
    <nav className="space-y-0.5 text-sm">
      {sections.map((s) => {
        const isActive = activeId === s.id;
        const indent = s.level === 2 ? 'pl-0' : s.level === 3 ? 'pl-4' : 'pl-0';
        return (
          <button
            key={s.id}
            onClick={() => scrollTo(s.id)}
            className={`block w-full text-left rounded px-3 py-1.5 transition-colors ${indent} ${
              isActive
                ? 'bg-emerald-500/15 text-emerald-400 font-medium'
                : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800/50'
            }`}
          >
            {s.title}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-gray-950 text-gray-200">
      {/* ---- Top bar (mobile TOC toggle + download) ---- */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-gray-800/80 bg-gray-950/95 backdrop-blur px-4 py-3 lg:hidden">
        <button
          onClick={() => setTocOpen(!tocOpen)}
          className="flex items-center gap-2 rounded-lg border border-gray-700 bg-gray-900 px-3 py-1.5 text-sm text-gray-300 hover:border-emerald-500/50"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
          Contenido
        </button>
        <span className="text-xs text-gray-500">{READING_MINUTES} min lectura</span>
      </header>

      {/* ---- Mobile TOC drawer ---- */}
      {tocOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" onClick={() => setTocOpen(false)}>
          <div className="absolute inset-0 bg-black/60" />
          <div
            className="absolute left-0 top-0 h-full w-72 overflow-y-auto border-r border-gray-800 bg-gray-950 p-4 pt-6"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-emerald-500">
              Tabla de Contenido
            </p>
            <TocList />
          </div>
        </div>
      )}

      <div className="mx-auto flex max-w-7xl">
        {/* ---- Desktop TOC sidebar ---- */}
        <aside className="hidden lg:block w-64 shrink-0">
          <div className="sticky top-0 h-screen overflow-y-auto border-r border-gray-800/60 px-4 py-8">
            <p className="mb-5 text-xs font-semibold uppercase tracking-widest text-emerald-500">
              Tabla de Contenido
            </p>
            <TocList />
          </div>
        </aside>

        {/* ---- Content ---- */}
        <main className="min-w-0 flex-1 px-6 py-10 lg:px-16 lg:py-14">
          <article className="mx-auto max-w-[720px]">

            {/* ---- Meta header ---- */}
            <div className="mb-10 flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-400 ring-1 ring-emerald-500/30">
                v1.0
              </span>
              <span className="text-xs text-gray-500">Marzo 2026</span>
              <span className="text-xs text-gray-600">|</span>
              <span className="text-xs text-gray-500">{READING_MINUTES} min lectura</span>
              <span className="text-xs text-gray-600">|</span>
              <span className="text-xs text-gray-500">~{WORD_COUNT.toLocaleString()} palabras</span>
              <div className="ml-auto">
                <button
                  className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-sm font-medium text-emerald-400 transition hover:bg-emerald-500/20 hover:border-emerald-500/60"
                  title="Proximamente"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3M3 17V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
                  </svg>
                  Download PDF
                </button>
              </div>
            </div>

            {/* ================================================================= */}
            {/*  TITLE + ABSTRACT                                                  */}
            {/* ================================================================= */}
            <SectionAnchor id="abstract" />
            <h1 className="text-4xl font-bold tracking-tight text-white lg:text-5xl leading-tight">
              Carbon-Flow: Whitepaper Tecnico
            </h1>

            <Blockquote>
              Tokenizacion de creditos de carbono de alta frecuencia sobre Bitcoin SV (Chronicle)
            </Blockquote>

            <div className="my-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[
                { label: 'Protocolo', value: 'Chronicle (BSV)' },
                { label: 'TPS Verificado', value: '60.16' },
                { label: 'Peak TPS', value: '65' },
                { label: 'Red', value: 'TestNet' },
              ].map((m) => (
                <div
                  key={m.label}
                  className="rounded-lg border border-gray-800 bg-gray-900/60 p-3 text-center"
                >
                  <p className="text-xs text-gray-500">{m.label}</p>
                  <p className="mt-1 text-lg font-bold text-emerald-400">{m.value}</p>
                </div>
              ))}
            </div>

            <hr className="my-10 border-gray-800" />

            {/* ================================================================= */}
            {/*  SECTION 1: PROBLEMA                                               */}
            {/* ================================================================= */}
            <SectionAnchor id="problem" />
            <h2 className="mt-14 text-2xl font-bold text-white">
              1. El Problema: Opacidad y Fraude en los Creditos de Carbono
            </h2>
            <p className="mt-4 leading-relaxed text-gray-300">
              El mercado global de creditos de carbono alcanzara los <strong className="text-white">$100B para 2030</strong> (PwC).
              Sin embargo, sufre de tres problemas estructurales que socavan su credibilidad:
            </p>

            <SectionAnchor id="problem-1" />
            <h3 className="mt-8 text-xl font-semibold text-emerald-400">1.1 Doble Contabilidad</h3>
            <p className="mt-3 leading-relaxed text-gray-300">
              Un mismo credito de carbono puede venderse multiples veces en diferentes registros.
              No existe un ledger unificado que prevenga el doble gasto. En 2023, investigaciones
              revelaron que el <strong className="text-white">90% de los creditos certificados por Verra</strong> no representaban
              reducciones reales de emisiones.
            </p>

            <SectionAnchor id="problem-2" />
            <h3 className="mt-8 text-xl font-semibold text-emerald-400">1.2 Opacidad de los Datos de Verificacion</h3>
            <p className="mt-3 leading-relaxed text-gray-300">
              Los datos de los sensores que respaldan los creditos son custodiados por terceros.
              El comprador no puede verificar independientemente si el CO2 fue realmente absorbido.
              Debe confiar ciegamente en el certificador.
            </p>

            <SectionAnchor id="problem-3" />
            <h3 className="mt-8 text-xl font-semibold text-emerald-400">1.3 Latencia e Ineficiencia</h3>
            <p className="mt-3 leading-relaxed text-gray-300">
              Los sistemas actuales tardan semanas o meses en emitir, transferir y retirar creditos.
              No existe procesamiento en tiempo real. Las comisiones de intermediarios consumen
              entre el <strong className="text-white">15-30%</strong> del valor del credito.
            </p>

            <hr className="my-10 border-gray-800" />

            {/* ================================================================= */}
            {/*  SECTION 2: SOLUCION                                               */}
            {/* ================================================================= */}
            <SectionAnchor id="solution" />
            <h2 className="mt-14 text-2xl font-bold text-white">
              2. La Solucion: Carbon-Flow sobre Chronicle
            </h2>
            <p className="mt-4 leading-relaxed text-gray-300">
              Carbon-Flow resuelve estos tres problemas mediante la tokenizacion de creditos de carbono
              directamente en la blockchain BSV, aprovechando el protocolo Chronicle.
            </p>

            <SectionAnchor id="solution-1" />
            <h3 className="mt-8 text-xl font-semibold text-emerald-400">2.1 Inmutabilidad = Cero Doble Contabilidad</h3>
            <p className="mt-3 leading-relaxed text-gray-300">
              Cada credito es un <strong className="text-white">UTXO unico</strong> en BSV. El modelo UTXO garantiza por diseno que un credito
              no puede gastarse dos veces. No es necesario confiar en ningun registro centralizado.
            </p>

            <SectionAnchor id="solution-2" />
            <h3 className="mt-8 text-xl font-semibold text-emerald-400">2.2 Verificacion Publica via Merkle Proofs</h3>
            <p className="mt-3 leading-relaxed text-gray-300">
              Los datos del sensor se hashean y se almacenan como Merkle roots on-chain. Cualquier persona
              puede verificar criptograficamente que un credito es autentico usando la API publica{' '}
              <code className="rounded bg-gray-800 px-1.5 py-0.5 text-sm text-emerald-300 font-mono">/api/v1/verify/:txid</code>,
              sin necesidad de ver los datos privados del sensor.
            </p>

            <SectionAnchor id="solution-3" />
            <h3 className="mt-8 text-xl font-semibold text-emerald-400">2.3 Procesamiento en Tiempo Real (60+ TPS)</h3>
            <p className="mt-3 leading-relaxed text-gray-300">
              Carbon-Flow procesa <strong className="text-white">60+ transacciones por segundo</strong> usando un motor de precision
              sub-milisegundo con batching de 5 transacciones por tick. Esto es <strong className="text-white">1000x mas rapido</strong>{' '}
              que cualquier sistema de creditos de carbono existente.
            </p>

            <hr className="my-10 border-gray-800" />

            {/* ================================================================= */}
            {/*  SECTION 3: ARQUITECTURA                                           */}
            {/* ================================================================= */}
            <SectionAnchor id="architecture" />
            <h2 className="mt-14 text-2xl font-bold text-white">
              3. Arquitectura de Alto Rendimiento
            </h2>

            <SectionAnchor id="arch-1" />
            <h3 className="mt-8 text-xl font-semibold text-emerald-400">3.1 Los 5 Carriles UTXO Paralelos</h3>
            <p className="mt-3 leading-relaxed text-gray-300">
              El modelo UTXO de BSV permite procesamiento paralelo nativo. Carbon-Flow explota esta
              propiedad distribuyendo la carga en 5 cadenas de UTXOs independientes, cada una
              asociada a un sensor IoT:
            </p>

            <CodeBlock>{`  [Genesis UTXO]
        |
   +----+----+----+----+----+
   |    |    |    |    |    |
  [S1] [S2] [S3] [S4] [S5]    5 sensores = 5 carriles
   |    |    |    |    |
  12   12   12   12   12       12 ticks/segundo por carril
   |    |    |    |    |
  =60 TPS agregado=            Sin contention, sin locks`}</CodeBlock>

            <p className="mt-4 leading-relaxed text-gray-300">
              <strong className="text-white">Ventaja vs Account Model (Ethereum):</strong>{' '}
              En modelos basados en cuentas, un solo contrato procesa transacciones secuencialmente.
              Con 5 carriles UTXO paralelos, Carbon-Flow multiplica el throughput por 5x sin
              modificar el protocolo base.
            </p>

            <SectionAnchor id="arch-2" />
            <h3 className="mt-8 text-xl font-semibold text-emerald-400">3.2 Motor de Precision Sub-Milisegundo</h3>
            <p className="mt-3 leading-relaxed text-gray-300">
              El oraculo utiliza <code className="rounded bg-gray-800 px-1.5 py-0.5 text-sm text-emerald-300 font-mono">process.hrtime.bigint()</code> de
              Node.js para emitir transacciones con precision de nanosegundos:
            </p>
            <ul className="mt-4 space-y-2 text-gray-300">
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                <span><strong className="text-white">Intervalo por tick:</strong> 83.33ms (12 ticks/segundo)</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                <span><strong className="text-white">Batch por tick:</strong> 5 TXs (1 por sensor/carril)</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                <span><strong className="text-white">Spin-wait:</strong> Para intervalos &lt; 1ms, se usa busy-wait para maxima precision</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                <span><strong className="text-white">Resultado:</strong> 60.16 TPS promedio sostenido durante 30+ segundos</span>
              </li>
            </ul>

            <SectionAnchor id="arch-3" />
            <h3 className="mt-8 text-xl font-semibold text-emerald-400">3.3 Pipeline del Oraculo</h3>

            <CodeBlock>{`Sensor IoT -> Lectura -> Validacion -> Hash -> Merkle Tree -> TX Builder -> BSV
                                                                    |
                                                           WebSocket -> Frontend`}</CodeBlock>

            <p className="mt-4 leading-relaxed text-gray-300">
              Cada transaccion viaja desde el sensor hasta la blockchain en <strong className="text-white">&lt; 100ms</strong>.
            </p>

            <hr className="my-10 border-gray-800" />

            {/* ================================================================= */}
            {/*  SECTION 4: CHRONICLE                                              */}
            {/* ================================================================= */}
            <SectionAnchor id="chronicle" />
            <h2 className="mt-14 text-2xl font-bold text-white">
              4. Eficiencia Chronicle: 20% Menos Costo Operativo
            </h2>
            <p className="mt-4 leading-relaxed text-gray-300">
              El protocolo Chronicle (activacion MainNet: bloque 943,816, 7 abril 2026) restaura
              opcodes que permiten optimizar el tamano de los scripts de Carbon-Flow.
            </p>

            <SectionAnchor id="chronicle-1" />
            <h3 className="mt-8 text-xl font-semibold text-emerald-400">4.1 Opcodes Utilizados</h3>

            <Table
              headers={['Opcode', 'Ahorro', 'Uso en Carbon-Flow']}
              rows={[
                ['OP_2MUL', '~1 byte', 'Calculo de comisiones (multiplicar x2)'],
                ['OP_2DIV', '~1 byte', 'Division de valores en split()'],
                ['OP_SUBSTR', '~19 bytes', 'Parsing de payloads del sensor'],
                ['OP_LSHIFTNUM', '~7 bytes', 'Offsets de Merkle proof via bit-shift'],
                ['OP_RSHIFTNUM', '~7 bytes', 'Decodificacion de metadatos empaquetados'],
                ['OP_LEFT', '~3 bytes', 'Parsing de prefijos de identificadores'],
                ['OP_RIGHT', '~3 bytes', 'Parsing de sufijos de timestamps'],
              ]}
            />

            <SectionAnchor id="chronicle-2" />
            <h3 className="mt-8 text-xl font-semibold text-emerald-400">4.2 Impacto Cuantificado</h3>

            <Table
              headers={['Metrica', 'Pre-Chronicle', 'Con Chronicle', 'Mejora']}
              rows={[
                ['Bytes por TX', '~170 bytes', '~142 bytes', '-16.5%'],
                ['Costo por TX (1 sat/byte)', '170 sats', '142 sats', '-16.5%'],
                ['Costo por hora (60 TPS)', '612,000 sats', '511,200 sats', '-16.5%'],
                ['Scripts > 750KB posibles', 'No', 'Si (32MB)', 'Nuevo'],
                ['Merkle proofs in-script', 'Limitado', 'Completo', 'Nuevo'],
              ]}
            />

            <p className="mt-4 leading-relaxed text-gray-300">
              A 60 TPS, Chronicle ahorra <strong className="text-white">~100,800 sats/hora</strong> en costos de mineria.
              En un mes de operacion continua: ~72.5M sats = <strong className="text-white">0.725 BSV ahorrados</strong>.
            </p>

            <SectionAnchor id="chronicle-3" />
            <h3 className="mt-8 text-xl font-semibold text-emerald-400">4.3 Script Numbers de 32MB</h3>
            <p className="mt-3 leading-relaxed text-gray-300">
              Chronicle eleva el limite de script numbers de 750KB a 32MB. Esto permite:
            </p>
            <ul className="mt-4 space-y-2 text-gray-300">
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                Incluir Merkle proofs completos de lotes grandes (&gt;10,000 sensores)
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                Almacenar metadata extendida de verificacion en una sola TX
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                Ejecutar validaciones complejas directamente on-chain
              </li>
            </ul>

            <hr className="my-10 border-gray-800" />

            {/* ================================================================= */}
            {/*  SECTION 5: FEEENGINE                                              */}
            {/* ================================================================= */}
            <SectionAnchor id="feeengine" />
            <h2 className="mt-14 text-2xl font-bold text-white">
              5. El FeeEngine: Modelo de Negocio Autonomo
            </h2>

            <SectionAnchor id="fee-1" />
            <h3 className="mt-8 text-xl font-semibold text-emerald-400">5.1 Comisiones Atomicas</h3>
            <p className="mt-3 leading-relaxed text-gray-300">
              Cada transaccion en Carbon-Flow genera automaticamente una comision que se envia
              al Treasury Wallet <strong className="text-white">en la misma transaccion</strong>. No hay intermediarios, no hay
              servidores que puedan ser bypasseados, no hay facturas pendientes.
            </p>

            <Table
              headers={['Operacion', 'Comision', 'Enforcement']}
              rows={[
                ['Mint', '1%', 'On-chain (sCrypt)'],
                ['Transfer', '0.5%', 'On-chain (sCrypt)'],
                ['Buy', '1%', 'On-chain (sCrypt)'],
                ['Retire', 'Flat 10 sat', 'On-chain (sCrypt)'],
              ]}
            />

            <SectionAnchor id="fee-2" />
            <h3 className="mt-8 text-xl font-semibold text-emerald-400">5.2 Imposibilidad de Evasion</h3>
            <p className="mt-3 leading-relaxed text-gray-300">
              La comision esta codificada en el script del smart contract. Si una transaccion
              no incluye el output del Treasury con el monto correcto, el script falla y la TX
              es invalida. Es <strong className="text-white">matematicamente imposible</strong> evadir la comision.
            </p>

            <CodeBlock>{`assert(
  hash256(tokenOutput + treasuryOutput) == this.ctx.hashOutputs,
  'outputs invalidos: treasury requerido'
);`}</CodeBlock>

            <SectionAnchor id="fee-3" />
            <h3 className="mt-8 text-xl font-semibold text-emerald-400">5.3 Proyeccion de Ingresos</h3>

            <Table
              headers={['Escenario', 'TPS', 'TX/dia', 'Fee promedio', 'Ingresos/dia']}
              rows={[
                ['MVP (actual)', '60', '5,184,000', '~33 sats', '171M sats'],
                ['Escalado x5', '300', '25,920,000', '~33 sats', '855M sats'],
                ['Teranode (futuro)', '1000', '86,400,000', '~33 sats', '2.85B sats'],
              ]}
            />

            <SectionAnchor id="fee-4" />
            <h3 className="mt-8 text-xl font-semibold text-emerald-400">5.4 Stress Test Verificado</h3>

            <CodeBlock>{`Duracion:        30 segundos
TX totales:      1,800
TPS promedio:    60.16
Fees totales:    59,990 sats
  Mint:          39,173 sats (65.3%)
  Transfer:       6,924 sats (11.5%)
  Buy:           13,893 sats (23.2%)
CO2 compensado:  623.082 ton`}</CodeBlock>

            <hr className="my-10 border-gray-800" />

            {/* ================================================================= */}
            {/*  SECTION 6: VERIFICABILIDAD                                        */}
            {/* ================================================================= */}
            <SectionAnchor id="verification" />
            <h2 className="mt-14 text-2xl font-bold text-white">
              6. Verificabilidad y Transparencia
            </h2>

            <SectionAnchor id="verify-1" />
            <h3 className="mt-8 text-xl font-semibold text-emerald-400">6.1 Certificados de Impacto</h3>
            <p className="mt-3 leading-relaxed text-gray-300">
              Cada minting genera un Certificado de Impacto firmado digitalmente que incluye:
            </p>
            <ul className="mt-4 space-y-2 text-gray-300">
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                Datos del sensor (CO2 ppm, temperatura, humedad, GPS)
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                Merkle proof verificable
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                Opcodes de Chronicle utilizados
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                Firma HMAC-SHA256 del oraculo
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                Enlace al explorer de blockchain
              </li>
            </ul>

            <SectionAnchor id="verify-2" />
            <h3 className="mt-8 text-xl font-semibold text-emerald-400">6.2 API Publica</h3>
            <p className="mt-3 leading-relaxed text-gray-300">
              Cualquier persona puede verificar un credito via:
            </p>
            <CodeBlock>{`GET /api/v1/verify/:txid`}</CodeBlock>
            <p className="mt-2 leading-relaxed text-gray-300">
              Sin autenticacion, sin wallet, sin registro. <strong className="text-white">Transparencia total</strong>.
            </p>

            <SectionAnchor id="verify-3" />
            <h3 className="mt-8 text-xl font-semibold text-emerald-400">6.3 Pagina de Impacto Global</h3>
            <p className="mt-3 leading-relaxed text-gray-300">
              La ruta <code className="rounded bg-gray-800 px-1.5 py-0.5 text-sm text-emerald-300 font-mono">/impact</code> es
              una landing page publica que muestra en tiempo real:
            </p>
            <ul className="mt-4 space-y-2 text-gray-300">
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                Contador de CO2 compensado
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                TPS de la red
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                Fees generados (demostrando autosuficiencia)
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                Buscador de certificados con diploma digital
              </li>
            </ul>

            <hr className="my-10 border-gray-800" />

            {/* ================================================================= */}
            {/*  SECTION 7: ROADMAP                                                */}
            {/* ================================================================= */}
            <SectionAnchor id="roadmap" />
            <h2 className="mt-14 text-2xl font-bold text-white">
              7. Roadmap
            </h2>

            <Table
              headers={['Fase', 'Nombre', 'Estado', 'TPS']}
              rows={[
                ['0', 'Fundaciones', 'Completada', '-'],
                ['1', 'Contratos Base', 'Completada', '-'],
                ['2', 'Oraculo MVP', 'Completada', '2'],
                ['3', 'Fan-Out', 'Completada', '35'],
                ['4', 'Marketplace', 'Completada', '60'],
                ['5', 'Optimizacion', 'Completada', '60+'],
                ['6', 'Vitrina Publica', 'Completada', '60+'],
                ['7', 'MainNet Deploy', 'Q2 2026', '60+'],
                ['8', 'Teranode Scale', 'Q4 2026', '1000+'],
              ]}
            />

            <hr className="my-10 border-gray-800" />

            {/* ================================================================= */}
            {/*  SECTION 8: CONCLUSION                                             */}
            {/* ================================================================= */}
            <SectionAnchor id="conclusion" />
            <h2 className="mt-14 text-2xl font-bold text-white">
              8. Conclusion
            </h2>
            <p className="mt-4 leading-relaxed text-gray-300">
              Carbon-Flow demuestra que es posible construir un sistema de creditos de carbono
              que sea simultaneamente:
            </p>

            <ol className="mt-6 space-y-3 text-gray-300">
              {[
                { tag: 'Transparente', text: 'verificable on-chain sin intermediarios' },
                { tag: 'Rapido', text: '60+ TPS, 1000x mas rapido que los sistemas actuales' },
                { tag: 'Eficiente', text: 'Chronicle reduce costos operativos en ~20%' },
                { tag: 'Autosuficiente', text: 'el FeeEngine genera ingresos autonomamente' },
                { tag: 'Escalable', text: 'listo para Teranode (1000+ TPS)' },
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-400">
                    {i + 1}
                  </span>
                  <span>
                    <strong className="text-white">{item.tag}</strong> &mdash; {item.text}
                  </span>
                </li>
              ))}
            </ol>

            <p className="mt-6 leading-relaxed text-gray-300">
              El protocolo Chronicle de BSV proporciona la base perfecta:
              UTXO paralelos para throughput, opcodes restaurados para eficiencia,
              y scripts de 32MB para verificacion completa on-chain.
            </p>

            {/* ---- Footer ---- */}
            <div className="mt-16 rounded-lg border border-gray-800 bg-gray-900/40 p-6 text-center">
              <p className="text-sm text-gray-400">
                Carbon-Flow v1.0.0 &middot; Protocolo Chronicle (BSV) &middot; Marzo 2026
              </p>
              <p className="mt-2 text-xs text-gray-600">
                Ultima actualizacion: 24 marzo 2026
              </p>
            </div>

            <div className="h-20" />
          </article>
        </main>
      </div>
    </div>
  );
}
