export type Lang = 'en' | 'es';

const translations = {
  // ── Nav & Global ──
  'nav.dashboard': { en: 'Dashboard', es: 'Panel' },
  'nav.whatIs': { en: 'What is CarbonChain', es: 'Que es CarbonChain' },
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
    en: '856 sensors · 48,291 readings · every record anchored on BSV',
    es: '856 sensores · 48,291 lecturas · cada registro anclado en BSV',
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
  'about.tagline': { en: 'Verifiable Evidence. Public Proof. Zero Trust Required.', es: 'Evidencia Verificable. Prueba Publica. Sin Confianza Necesaria.' },
  'about.subtitle': { en: 'Infrastructure for verifiable environmental and supply chain data on BSV', es: 'Infraestructura de datos ambientales y de cadena de suministro verificables en BSV' },
  'about.problemTitle': { en: 'The Problem', es: 'El Problema' },
  'about.solutionTitle': { en: 'The Solution', es: 'La Solucion' },
  'about.doubleCounting': { en: 'No Public Proof', es: 'Sin Prueba Publica' },
  'about.doubleCountingDesc': { en: 'Environmental and supply chain claims rely on private databases that can be altered or deleted', es: 'Las afirmaciones ambientales y de cadena de suministro dependen de bases de datos privadas que pueden alterarse o eliminarse' },
  'about.slowVerification': { en: 'Slow Verification', es: 'Verificacion Lenta' },
  'about.slowVerificationDesc': { en: 'Manual audits take weeks. By the time you verify, the data may have changed', es: 'Las auditorias manuales tardan semanas. Cuando verificas, los datos pueden haber cambiado' },
  'about.highCosts': { en: 'Trust Dependencies', es: 'Dependencia de Confianza' },
  'about.highCostsDesc': { en: 'Every verification requires trusting the entity that holds the data. No independent check possible', es: 'Cada verificacion requiere confiar en la entidad que posee los datos. Sin comprobacion independiente posible' },
  'about.immutableRecords': { en: 'Immutable Evidence', es: 'Evidencia Inmutable' },
  'about.immutableRecordsDesc': { en: 'Every record anchored on BSV with Merkle proofs — nobody can alter it after the fact', es: 'Cada registro anclado en BSV con pruebas Merkle — nadie puede alterarlo despues' },
  'about.realTimeVerification': { en: 'Instant Verification', es: 'Verificacion Instantanea' },
  'about.realTimeVerificationDesc': { en: '60+ TPS throughput, sub-second proofs, anyone can verify without an account', es: '60+ TPS de rendimiento, pruebas en menos de un segundo, cualquiera puede verificar sin cuenta' },
  'about.directMarket': { en: 'Zero Trust Architecture', es: 'Arquitectura Zero Trust' },
  'about.directMarketDesc': { en: 'The blockchain is the arbiter. You verify the evidence, not our word', es: 'La blockchain es el arbitro. Verificas la evidencia, no nuestra palabra' },

  // ── Tab: What is CarbonChain ──
  'whatIs.title': { en: 'What is CarbonChain?', es: 'Que es CarbonChain?' },
  'whatIs.subtitle': {
    en: 'Verifiable environmental evidence infrastructure on the BSV blockchain',
    es: 'Infraestructura de evidencia ambiental verificable en la blockchain BSV',
  },
  'whatIs.intro': {
    en: 'CarbonChain is a protocol that records environmental data — CO2, temperature, humidity — as immutable evidence on a public blockchain. Every record is independently verifiable by anyone, anywhere, without trusting us.',
    es: 'CarbonChain es un protocolo que registra datos ambientales — CO2, temperatura, humedad — como evidencia inmutable en una blockchain publica. Cada registro es verificable de forma independiente por cualquier persona, en cualquier lugar, sin confiar en nosotros.',
  },
  'whatIs.prooftagTitle': { en: 'ProofTag: Supply Chain Verification', es: 'ProofTag: Verificacion de Cadena de Suministro' },
  'whatIs.prooftagDesc': {
    en: 'The same infrastructure powers ProofTag — a product verification system for pharmaceuticals, food, chemicals, and luxury goods. A QR scan verifies the entire cold chain in under 2 seconds. No apps, no accounts, no blockchain knowledge required.',
    es: 'La misma infraestructura impulsa ProofTag — un sistema de verificacion de productos para farmaceuticos, alimentos, quimicos y bienes de lujo. Un escaneo QR verifica toda la cadena de frio en menos de 2 segundos. Sin apps, sin cuentas, sin conocimiento de blockchain.',
  },
  'whatIs.howTitle': { en: 'How it works', es: 'Como funciona' },
  'whatIs.step1': { en: 'Sensors capture data', es: 'Sensores capturan datos' },
  'whatIs.step1Desc': { en: 'IoT sensors record CO2, temperature, humidity and location in real time.', es: 'Sensores IoT registran CO2, temperatura, humedad y ubicacion en tiempo real.' },
  'whatIs.step2': { en: 'Data is anchored on-chain', es: 'Datos se anclan on-chain' },
  'whatIs.step2Desc': { en: 'Readings are compressed into Merkle trees and broadcast to BSV mainnet via OP_RETURN. Cost: ~0.001 USD per record.', es: 'Las lecturas se comprimen en arboles Merkle y se emiten a BSV mainnet via OP_RETURN. Coste: ~0.001 USD por registro.' },
  'whatIs.step3': { en: 'Anyone can verify', es: 'Cualquiera puede verificar' },
  'whatIs.step3Desc': { en: 'Take any TXID, query WhatsOnChain, confirm the data. No CarbonChain account needed. The blockchain is the arbiter.', es: 'Toma cualquier TXID, consulta WhatsOnChain, confirma los datos. Sin cuenta CarbonChain. La blockchain es el arbitro.' },
  'whatIs.faqTitle': { en: 'Frequently Asked Questions', es: 'Preguntas Frecuentes' },
  'whatIs.q1': { en: 'Can this be faked?', es: 'Se puede falsificar?' },
  'whatIs.a1': {
    en: 'Data already written to the blockchain cannot be modified. CarbonChain guarantees the record exists and is verifiable. The quality of the input depends on the sensor — we are honest about what on-chain presence proves and what it does not.',
    es: 'Los datos ya escritos en la blockchain no se pueden modificar. CarbonChain garantiza que el registro existe y es verificable. La calidad del dato de entrada depende del sensor — somos honestos sobre lo que la presencia on-chain demuestra y lo que no.',
  },
  'whatIs.q2': { en: 'Why blockchain and not a database?', es: 'Por que blockchain y no una base de datos?' },
  'whatIs.a2': {
    en: 'A database is controlled by whoever operates it. If we delete it, it disappears. On the blockchain, records are public, we do not control them, and anyone can verify without asking us. That is the difference: you do not need to trust us.',
    es: 'Una base de datos la controla quien la opera. Si nosotros la borramos, desaparece. En la blockchain, los registros son publicos, no los controlamos nosotros, y cualquiera puede verificar sin pedirnos permiso. Esa es la diferencia: no necesitas confiar en nosotros.',
  },
  'whatIs.q3': { en: 'Where is the economic value?', es: 'Donde esta el valor economico?' },
  'whatIs.a3': {
    en: 'Three layers: verifiable evidence infrastructure for carbon credits ($100B market with trust problems), supply chain verification (pharma, food, chemicals), and verification as a service at less than $0.001 per record.',
    es: 'Tres capas: infraestructura de evidencia verificable para creditos de carbono (mercado de $100B con problemas de confianza), verificacion de cadena de suministro (farma, alimentos, quimicos), y servicio de verificacion a menos de $0.001 por registro.',
  },
  'whatIs.q4': { en: 'What prevents you from manipulating data before uploading?', es: 'Que impide que manipuleis los datos antes de subirlos?' },
  'whatIs.a4': {
    en: 'Honest answer: the chain of custody starts at the sensor. We cannot guarantee that the sensor does not lie. What we guarantee is that once recorded, nobody can alter or erase the record. The complete solution requires certified sensors or physical audits — just like any measurement system.',
    es: 'Respuesta honesta: la cadena de custodia empieza en el sensor. No podemos garantizar que el sensor no mienta. Lo que garantizamos es que una vez registrado, nadie puede alterar ni borrar el registro. La solucion completa requiere sensores certificados o auditorias fisicas — igual que en cualquier sistema de medicion.',
  },
  'whatIs.q5': { en: 'Does this scale?', es: 'Esto escala?' },
  'whatIs.a5': {
    en: 'BSV is designed to scale. We have validated 60+ TPS in real conditions and 13M+ transactions in a 24h stress test. Each transaction costs fractions of a cent.',
    es: 'BSV esta disenado para escalar. Hemos validado 60+ TPS en condiciones reales y 13M+ transacciones en un stress test de 24h. Cada transaccion cuesta fracciones de centimo.',
  },
  'whatIs.q6': { en: 'Is this in production or just a demo?', es: 'Esto esta en produccion o es solo una demo?' },
  'whatIs.a6': {
    en: 'The TXIDs you see on this dashboard are real transactions on the BSV blockchain. Not a mockup. What we do not have yet is a production client with physical sensors — that is the next step.',
    es: 'Los TXIDs que ves en este dashboard son transacciones reales en la blockchain BSV. No es un mockup. Lo que aun no tenemos es un cliente en produccion con sensores fisicos — ese es el siguiente paso.',
  },
  'whatIs.q7': { en: 'Why not show the internal architecture?', es: 'Por que no ensenais la parte interna?' },
  'whatIs.a7': {
    en: 'For the same reason a bank does not show you its server room: system security depends on infrastructure being private. What we show you is the public evidence, which is what matters for verifying the system works.',
    es: 'Por la misma razon que un banco no te ensena su sala de servidores: la seguridad del sistema depende de que la infraestructura sea privada. Lo que te ensenamos es la evidencia publica, que es lo que importa para verificar que el sistema funciona.',
  },
  'whatIs.q8': { en: 'Why BSV and not Ethereum, Bitcoin or Solana?', es: 'Por que BSV y no Ethereum, Bitcoin o Solana?' },
  'whatIs.a8': {
    en: 'We need three things: cheap transactions, capacity to scale to thousands per second, and a data model that supports OP_RETURN for evidence storage. BSV is the only blockchain that offers all three today.',
    es: 'Necesitamos tres cosas: transacciones baratas, capacidad de escalar a miles por segundo, y un modelo de datos que soporte OP_RETURN para almacenar evidencia. BSV es la unica blockchain que ofrece las tres cosas a dia de hoy.',
  },
  'whatIs.q9': { en: 'What happens if BSV disappears?', es: 'Que pasa si BSV desaparece?' },
  'whatIs.a9': {
    en: 'Already recorded data remains verifiable as long as there are nodes maintaining the chain. The protocol is designed so that evidence is independent of any entity. If the landscape changed, the abstraction layer allows migration.',
    es: 'Los datos ya registrados seguirian siendo verificables mientras haya nodos que mantengan la cadena. El protocolo esta disenado para que la evidencia sea independiente de cualquier entidad. Si el panorama cambiara, la capa de abstraccion permite migrar.',
  },
  'whatIs.q10': { en: 'How much does it cost to operate?', es: 'Cuanto cuesta operar?' },
  'whatIs.a10': {
    en: 'Each transaction costs fractions of a cent. We do not disclose operational balances. The operating cost is a fraction of what traditional certification systems charge.',
    es: 'Cada transaccion cuesta fracciones de centimo. No revelamos saldos operativos. El coste operativo es una fraccion de lo que cobran los sistemas de certificacion tradicionales.',
  },
} as const;

export type TranslationKey = keyof typeof translations;

export function t(key: TranslationKey, lang: Lang): string {
  const entry = translations[key];
  return entry?.[lang] ?? key;
}

export default translations;
