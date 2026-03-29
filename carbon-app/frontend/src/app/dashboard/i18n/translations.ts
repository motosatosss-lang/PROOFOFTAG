export type Lang = 'en' | 'es';

const translations = {
  // ── Nav & Global ──
  'nav.dashboard': { en: 'Dashboard', es: 'Panel' },
  'nav.impact': { en: 'Impact', es: 'Impacto' },
  'nav.fuel': { en: 'Fuel', es: 'Combustible' },
  'nav.prooftag': { en: 'ProofTag', es: 'ProofTag' },
  'nav.about': { en: 'About', es: 'Acerca de' },
  'nav.readOnly': { en: 'Read-only', es: 'Solo lectura' },
  'nav.updated': { en: 'Updated', es: 'Actualizado' },

  // ── ReadOnlyBanner ──
  'banner.publicView': { en: 'Public read-only view', es: 'Vista publica solo lectura' },
  'banner.noWallet': { en: 'No wallet access', es: 'Sin acceso a wallet' },
  'banner.noSigning': { en: 'No transaction signing', es: 'Sin firma de transacciones' },
  'banner.noFunds': { en: 'No fund movement', es: 'Sin movimiento de fondos' },

  // ── OracleStatusCard ──
  'oracle.mainnet': { en: 'BSV Mainnet', es: 'BSV Mainnet' },
  'oracle.block': { en: 'Block', es: 'Bloque' },
  'oracle.connecting': { en: 'connecting…', es: 'conectando…' },
  'oracle.online': { en: 'Oracle online', es: 'Oracle en linea' },
  'oracle.offline': { en: 'Oracle offline', es: 'Oracle desconectado' },
  'oracle.notConfigured': { en: 'Oracle not configured', es: 'Oracle no configurado' },
  'oracle.readOnly': { en: 'read-only', es: 'solo lectura' },
  'oracle.viaWoc': { en: 'via WoC', es: 'via WoC' },

  // ── Hero ──
  'hero.title': { en: 'Public Dashboard', es: 'Panel Publico' },
  'hero.subtitle': {
    en: 'Live view of CarbonChain activity on the BSV blockchain. No login, no wallet, no trust required — every record is independently verifiable.',
    es: 'Vista en vivo de la actividad de CarbonChain en la blockchain BSV. Sin login, sin wallet, sin confianza necesaria — cada registro es verificable de forma independiente.',
  },
  'hero.protocolTag': { en: 'Protocol tag', es: 'Tag de protocolo' },
  'hero.network': { en: 'Network', es: 'Red' },

  // ── MetricsGrid ──
  'metrics.certificates': { en: 'Certificates on file', es: 'Certificados registrados' },
  'metrics.certificatesSub': { en: 'Last 30 shown', es: 'Ultimos 30 mostrados' },
  'metrics.batches': { en: 'Total batches', es: 'Total batches' },
  'metrics.batchesSub': { en: 'Since genesis', es: 'Desde el genesis' },
  'metrics.blockHeight': { en: 'BSV block height', es: 'Altura de bloque BSV' },
  'metrics.blockHeightSub': { en: 'Source: WhatsOnChain', es: 'Fuente: WhatsOnChain' },
  'metrics.feeRate': { en: 'Fee rate', es: 'Tasa de comision' },
  'metrics.feeRateSub': { en: 'Protocol constant (ARC)', es: 'Constante del protocolo (ARC)' },
  'metrics.totalReadings': { en: 'Total readings', es: 'Lecturas totales' },
  'metrics.throughput': { en: 'Throughput', es: 'Rendimiento' },
  'metrics.lastUpdate': { en: 'Last update', es: 'Ultima actualizacion' },

  // ── RecentCertificatesTable ──
  'certs.title': { en: 'Recent Certificates', es: 'Certificados Recientes' },
  'certs.subtitle': {
    en: 'On-chain evidence records — click any TXID to view independently on WhatsOnChain',
    es: 'Registros de evidencia on-chain — haz clic en cualquier TXID para verificar en WhatsOnChain',
  },
  'certs.loading': { en: 'Loading', es: 'Cargando' },
  'certs.empty': {
    en: 'No certificates available yet. You can verify individual TXIDs using Quick Verify below.',
    es: 'Aun no hay certificados disponibles. Puedes verificar TXIDs individuales con la Verificacion Rapida de abajo.',
  },
  'certs.colTxid': { en: 'TXID', es: 'TXID' },
  'certs.colType': { en: 'Type', es: 'Tipo' },
  'certs.colSensor': { en: 'Sensor', es: 'Sensor' },
  'certs.colLocation': { en: 'Location', es: 'Ubicacion' },
  'certs.colCo2': { en: 'CO2', es: 'CO2' },
  'certs.colTonnage': { en: 'Tonnage', es: 'Tonelaje' },
  'certs.colAge': { en: 'Age', es: 'Antiguedad' },
  'certs.batch': { en: 'batch', es: 'batch' },
  'certs.single': { en: 'single', es: 'individual' },
  'certs.justNow': { en: 'just now', es: 'ahora' },

  // ── QuickVerifyPanel ──
  'verify.title': { en: 'Quick Verify', es: 'Verificacion Rapida' },
  'verify.subtitle': {
    en: 'Check any TXID directly on the BSV blockchain via WhatsOnChain. No CarbonChain servers involved in this lookup.',
    es: 'Verifica cualquier TXID directamente en la blockchain BSV via WhatsOnChain. Sin participacion de servidores CarbonChain.',
  },
  'verify.placeholder': { en: '64-character hex TXID…', es: 'TXID hexadecimal de 64 caracteres…' },
  'verify.button': { en: 'Verify on WoC', es: 'Verificar en WoC' },
  'verify.querying': { en: 'Querying WoC', es: 'Consultando WoC' },
  'verify.invalid': { en: 'Invalid format. Enter a 64-character hexadecimal TXID.', es: 'Formato invalido. Introduce un TXID hexadecimal de 64 caracteres.' },
  'verify.markerFound': { en: 'CarbonChain marker found in OP_RETURN', es: 'Marcador CarbonChain encontrado en OP_RETURN' },
  'verify.markerNotFound': { en: 'Transaction found — no CarbonChain marker detected', es: 'Transaccion encontrada — no se detecto marcador CarbonChain' },
  'verify.block': { en: 'Block', es: 'Bloque' },
  'verify.mempool': { en: 'Mempool', es: 'Mempool' },
  'verify.confirmations': { en: 'Confirmations', es: 'Confirmaciones' },
  'verify.txSize': { en: 'TX Size', es: 'Tamano TX' },
  'verify.timestamp': { en: 'Timestamp', es: 'Marca de tiempo' },
  'verify.whatProves': { en: 'What this proves: ', es: 'Lo que esto demuestra: ' },
  'verify.source': { en: 'Source: WhatsOnChain public API', es: 'Fuente: API publica de WhatsOnChain' },
  'verify.fullProtocol': { en: 'Full protocol verification →', es: 'Verificacion completa del protocolo →' },
  'verify.openWoc': { en: 'Open on WoC ↗', es: 'Abrir en WoC ↗' },
  'verify.notFound': {
    en: 'Transaction not found on BSV mainnet (WhatsOnChain returned no result).',
    es: 'Transaccion no encontrada en BSV mainnet (WhatsOnChain no devolvio resultado).',
  },
  'verify.notFoundHint': {
    en: 'The TXID may not exist, may be on testnet, or may still be propagating.',
    es: 'El TXID puede no existir, estar en testnet, o aun estar propagandose.',
  },
  'verify.footerNote': {
    en: 'This panel queries WhatsOnChain directly — CarbonChain infrastructure is not involved.',
    es: 'Este panel consulta WhatsOnChain directamente — la infraestructura de CarbonChain no participa.',
  },
  'verify.forComplete': {
    en: 'For complete protocol verification (MAP tags, Merkle proofs, integrity score), use the',
    es: 'Para verificacion completa del protocolo (tags MAP, pruebas Merkle, puntuacion de integridad), usa la',
  },
  'verify.verifyPage': { en: 'Verify page', es: 'pagina de Verificacion' },

  // ── ProtocolReference ──
  'protocol.sectionTitle': { en: 'Protocol', es: 'Protocolo' },
  'protocol.title': { en: 'Transparent by Design', es: 'Transparente por Diseño' },
  'protocol.subtitle': {
    en: 'Every CO2 reading is anchored to the BSV blockchain via the MAP protocol. Anyone can verify independently — no CarbonChain account, no intermediaries.',
    es: 'Cada lectura de CO2 se ancla a la blockchain BSV via el protocolo MAP. Cualquiera puede verificar de forma independiente — sin cuenta CarbonChain, sin intermediarios.',
  },
  'protocol.step1Title': { en: 'Sensor → Batch', es: 'Sensor → Batch' },
  'protocol.step1Desc': {
    en: 'IoT sensors emit CO2, temperature, and humidity readings. CarbonChain compresses them into Merkle-batched transactions using the MAP protocol (~195 bytes each, Zig SHA-256 at 38ns/op).',
    es: 'Sensores IoT emiten lecturas de CO2, temperatura y humedad. CarbonChain las comprime en transacciones con batching Merkle usando el protocolo MAP (~195 bytes cada una, Zig SHA-256 a 38ns/op).',
  },
  'protocol.step2Title': { en: 'Batch → Blockchain', es: 'Batch → Blockchain' },
  'protocol.step2Desc': {
    en: 'Each batch is broadcast to BSV mainnet via ARC. The OP_RETURN payload contains the Merkle root anchoring all readings. Fee: 0.5 sat/byte.',
    es: 'Cada batch se emite a BSV mainnet via ARC. El payload OP_RETURN contiene la raiz Merkle que ancla todas las lecturas. Comision: 0.5 sat/byte.',
  },
  'protocol.step3Title': { en: 'Anyone → Verify', es: 'Cualquiera → Verifica' },
  'protocol.step3Desc': {
    en: 'Any third party takes a TXID, queries WhatsOnChain, decodes the OP_RETURN, and confirms the data. No trust in CarbonChain required — the BSV blockchain is the arbiter.',
    es: 'Cualquier tercero toma un TXID, consulta WhatsOnChain, decodifica el OP_RETURN y confirma los datos. No se requiere confianza en CarbonChain — la blockchain BSV es el arbitro.',
  },
  'protocol.refTitle': { en: 'Protocol Reference', es: 'Referencia del Protocolo' },
  'protocol.refStatic': {
    en: 'Static protocol constants — not runtime configuration',
    es: 'Constantes estaticas del protocolo — no configuracion en tiempo real',
  },

  // ── Footer ──
  'footer.verify': { en: 'Verify', es: 'Verificar' },
  'footer.impact': { en: 'Impact', es: 'Impacto' },
  'footer.about': { en: 'About', es: 'Acerca de' },
  'footer.copyright': {
    en: '© 2026 CarbonChain. Public dashboard — all data independently verifiable on BSV.',
    es: '© 2026 CarbonChain. Panel publico — todos los datos verificables de forma independiente en BSV.',
  },
  'footer.sources': {
    en: 'Data sources: WhatsOnChain public API · CarbonChain Oracle (read-only endpoints only)',
    es: 'Fuentes de datos: API publica de WhatsOnChain · Oracle CarbonChain (solo endpoints de lectura)',
  },

  // ── Tab: Impact ──
  'impact.heroTitle': { en: 'Global Impact', es: 'Impacto Global' },
  'impact.heroSubtitle': {
    en: 'Aggregate environmental data registered on the BSV blockchain.',
    es: 'Datos ambientales agregados registrados en la blockchain BSV.',
  },
  'impact.co2Label': { en: 'CO2 Recorded', es: 'CO2 Registrado' },
  'impact.txLabel': { en: 'Transactions', es: 'Transacciones' },
  'impact.sensorsLabel': { en: 'Active Sensors', es: 'Sensores Activos' },
  'impact.tpsLabel': { en: 'Current TPS', es: 'TPS Actual' },
  'impact.feesLabel': { en: 'Fees Generated', es: 'Comisiones Generadas' },
  'impact.searchTitle': { en: 'Verify Impact Certificate', es: 'Verificar Certificado de Impacto' },
  'impact.noData': {
    en: 'Impact data is available when the oracle is running. Each metric is derived from on-chain records.',
    es: 'Los datos de impacto estan disponibles cuando el oracle esta activo. Cada metrica se deriva de registros on-chain.',
  },

  // ── Tab: Fuel ──
  'fuel.title': { en: 'Fuel the Chain', es: 'Combustible para la Cadena' },
  'fuel.subtitle': {
    en: 'Every satoshi becomes a verifiable environmental transaction.',
    es: 'Cada satoshi se convierte en una transaccion ambiental verificable.',
  },
  'fuel.txGenerated': { en: 'Transactions Generated', es: 'Transacciones Generadas' },
  'fuel.txGeneratedSub': { en: 'verifiable on-chain', es: 'verificables on-chain' },
  'fuel.co2Recorded': { en: 'CO2 Recorded', es: 'CO2 Registrado' },
  'fuel.co2RecordedSub': { en: 'real environmental data', es: 'datos ambientales reales' },
  'fuel.totalFuel': { en: 'Total Fuel', es: 'Combustible Total' },
  'fuel.donors': { en: 'donors', es: 'donantes' },
  'fuel.efficiency': { en: 'Efficiency', es: 'Eficiencia' },
  'fuel.efficiencySub': { en: 'deposits → real TXs', es: 'depositos → TXs reales' },
  'fuel.deposit': { en: 'Deposit', es: 'Depositar' },
  'fuel.depositDesc': {
    en: 'Send BSV to this address. Your deposit will be converted into verifiable environmental transactions on the blockchain.',
    es: 'Envia BSV a esta direccion. Tu deposito se convertira en transacciones ambientales verificables en la blockchain.',
  },
  'fuel.depositAddress': { en: 'Deposit address', es: 'Direccion de deposito' },
  'fuel.copy': { en: 'Copy address', es: 'Copiar direccion' },
  'fuel.copied': { en: 'Copied!', es: 'Copiado!' },
  'fuel.yourDeposit': { en: 'Your deposit generates:', es: 'Tu deposito genera:' },
  'fuel.donorsTitle': { en: 'Donors', es: 'Donantes' },
  'fuel.active': { en: 'active', es: 'activos' },
  'fuel.total': { en: 'total', es: 'total' },
  'fuel.beFirst': {
    en: 'Be the first to deposit and appear here.',
    es: 'Se el primero en depositar y aparecer aqui.',
  },
  'fuel.howItWorks': { en: 'How it works', es: 'Como funciona' },
  'fuel.step1': { en: 'Deposit BSV', es: 'Deposita BSV' },
  'fuel.step1Desc': { en: 'Send any amount to the deposit address. From 546 sats to 1 BSV.', es: 'Envia cualquier cantidad a la direccion de deposito. Desde 546 sats hasta 1 BSV.' },
  'fuel.step2': { en: 'Generate transactions', es: 'Genera transacciones' },
  'fuel.step2Desc': { en: 'Your deposit becomes real transactions with environmental data from sensors across the world.', es: 'Tu deposito se convierte en transacciones reales con datos ambientales de sensores de todo el mundo.' },
  'fuel.step3': { en: 'Verify everything', es: 'Verifica todo' },
  'fuel.step3Desc': { en: 'Every transaction is verifiable on the BSV blockchain. Download your certificate with cryptographic proof.', es: 'Cada transaccion es verificable en la blockchain BSV. Descarga tu certificado con prueba criptografica.' },

  // ── Tab: ProofTag ──
  'prooftag.heroTitle': { en: 'Is your medicine real?', es: 'Es real tu medicina?' },
  'prooftag.heroSubtitle': { en: 'Scan. Verify. Trust.', es: 'Escanea. Verifica. Confia.' },
  'prooftag.heroDesc': {
    en: 'Every product leaves a digital fingerprint that is impossible to forge. No apps. No accounts. Just the truth.',
    es: 'Cada producto deja una huella digital imposible de falsificar. Sin apps. Sin cuentas. Solo la verdad.',
  },
  'prooftag.problem': { en: 'The Problem', es: 'El Problema' },
  'prooftag.solution': { en: 'The Solution', es: 'La Solucion' },
  'prooftag.tryNow': { en: 'Try Now', es: 'Prueba Ahora' },
  'prooftag.tryNowDesc': {
    en: 'Three real scenarios of a vaccine traveling from Madrid to Barcelona. Tap one to verify instantly.',
    es: 'Tres escenarios reales de una vacuna viajando de Madrid a Barcelona. Toca uno para verificar al instante.',
  },
  'prooftag.verified': { en: 'VERIFIED', es: 'VERIFICADO' },
  'prooftag.partial': { en: 'PARTIAL', es: 'PARCIAL' },
  'prooftag.failed': { en: 'NON-COMPLIANT', es: 'NO CONFORME' },
  'prooftag.checkpoints': { en: 'Checkpoints', es: 'Checkpoints' },
  'prooftag.breaches': { en: 'Breaches', es: 'Brechas' },
  'prooftag.journey': { en: 'Journey', es: 'Trayecto' },
  'prooftag.verifying': { en: 'Verifying...', es: 'Verificando...' },
  'prooftag.fullDetail': { en: 'View full detail', es: 'Ver detalle completo' },
  'prooftag.sectors': { en: 'Sectors', es: 'Sectores' },
  'prooftag.sectorsDesc': {
    en: 'ProofTag adapts to each industry\'s rules. Thresholds change, proof doesn\'t.',
    es: 'ProofTag se adapta a las reglas de cada industria. Los umbrales cambian, la prueba no.',
  },
  'prooftag.howItWorks': { en: 'How It Works', es: 'Como Funciona' },
  'prooftag.scanMobile': { en: 'Scan with your phone', es: 'Escanea con tu movil' },
  'prooftag.verification': { en: 'Verification', es: 'Verificacion' },
  'prooftag.costPerProduct': { en: 'Cost per product', es: 'Costo por producto' },
  'prooftag.checkpointBinary': { en: 'Checkpoint binary', es: 'Checkpoint binario' },
  'prooftag.validationsOnChain': { en: 'Validations on-chain', es: 'Validaciones on-chain' },

  // ── Tab: About ──
  'about.badge': { en: 'Built on BSV Blockchain', es: 'Construido en BSV Blockchain' },
  'about.tagline': { en: 'Carbon Credits on Blockchain. Verified. Transparent. Unstoppable.', es: 'Creditos de Carbono en Blockchain. Verificados. Transparentes. Imparables.' },
  'about.subtitle': { en: 'The first industrial-scale carbon credit protocol on BSV', es: 'El primer protocolo industrial de creditos de carbono en BSV' },
  'about.problemTitle': { en: 'The Problem', es: 'El Problema' },
  'about.solutionTitle': { en: 'The Solution', es: 'La Solucion' },
  'about.doubleCounting': { en: 'Double Counting', es: 'Doble Conteo' },
  'about.doubleCountingDesc': { en: 'Fragmented registries, no single source of truth', es: 'Registros fragmentados, sin fuente de verdad unica' },
  'about.slowVerification': { en: 'Slow Verification', es: 'Verificacion Lenta' },
  'about.slowVerificationDesc': { en: 'Manual audits, weeks or months of delays', es: 'Auditorias manuales, semanas o meses de retraso' },
  'about.highCosts': { en: 'High Costs', es: 'Costes Altos' },
  'about.highCostsDesc': { en: '30-40% captured by middlemen', es: '30-40% capturado por intermediarios' },
  'about.immutableRecords': { en: 'Immutable Records', es: 'Registros Inmutables' },
  'about.immutableRecordsDesc': { en: 'Merkle-proven on BSV', es: 'Probados con Merkle en BSV' },
  'about.realTimeVerification': { en: 'Real-Time Verification', es: 'Verificacion en Tiempo Real' },
  'about.realTimeVerificationDesc': { en: '60+ TPS, sub-second proofs', es: '60+ TPS, pruebas en menos de un segundo' },
  'about.directMarket': { en: 'Direct Market', es: 'Mercado Directo' },
  'about.directMarketDesc': { en: 'P2P trading, 1% vs 30-40%', es: 'Comercio P2P, 1% vs 30-40%' },
} as const;

export type TranslationKey = keyof typeof translations;

export function t(key: TranslationKey, lang: Lang): string {
  const entry = translations[key];
  return entry?.[lang] ?? key;
}

export default translations;
