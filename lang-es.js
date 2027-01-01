// Spanish site (es) for lifefitnesssupply.com — original Spanish content for
// South America / Spanish-speaking Latin America buyers (Abner 2027-01-01:
// English site targets USA, Spanish site targets South America). Not a translation of the
// English pages: topics, keywords and market notes are written for the
// Spanish-speaking market. Product data reuses the 335-model catalog.
const ES_VIDEOS = require('./es-videos.json');
const { productSeoEs, productSubtitleEs, clampTitle, clampDescription } = require('./product-seo.js');

const WA = 'https://wa.me/8613616427825';
const waText = (t) => `${WA}?text=${encodeURIComponent(t)}`;

const CATEGORIES = {
  fuerza: { en: 'Strength Machines', label: 'Máquinas de fuerza', desc: 'Press de pecho, remo, jalón, hombro y brazos: la línea guiada y de carga con discos que llena la sala.' },
  racks: { en: 'Racks & Smith Machines', label: 'Racks y Smith', desc: 'Power racks, medias jaulas y Smith multifunción para sentadilla, press y entrenamiento funcional.' },
  pierna: { en: 'Lower Body Strength', label: 'Pierna y glúteo', desc: 'Prensa, hack squat, hip thrust y máquinas de tren inferior: la zona con más demanda hoy.' },
  bancos: { en: 'Benches & Free Weights', label: 'Bancos y peso libre', desc: 'Bancos regulables y estaciones de peso libre para completar cada zona.' },
  accesorios: { en: 'Strength & Accessories', label: 'Fuerza y accesorios', desc: 'Poleas, estaciones multifunción y accesorios que multiplican el uso de cada metro.' },
};
const catKeyByEn = Object.fromEntries(Object.entries(CATEGORIES).map(([k, v]) => [v.en, k]));
const catLabel = (en) => (CATEGORIES[catKeyByEn[en]] || {}).label || en;

// Catalog names are English; translate the recurring equipment terms so cards
// and detail pages read naturally in Spanish. Model codes stay untouched.
const NAME_TERMS = [
  [/Multi[- ]?Functional Smith/i, 'Smith multifunción'], [/Functional Trainer/i, 'Entrenador funcional'],
  [/Smith Machine/i, 'Máquina Smith'], [/Power Rack/i, 'Power rack'], [/Half Rack/i, 'Media jaula'],
  [/Squat Rack/i, 'Rack de sentadilla'], [/Leg Press/i, 'Prensa de piernas'], [/Hack Squat/i, 'Hack squat'],
  [/Hip Thrust/i, 'Hip thrust (empuje de cadera)'], [/Belt Squat/i, 'Belt squat'], [/Pendulum Squat/i, 'Sentadilla pendular'],
  [/Chest Press/i, 'Press de pecho'], [/Incline Chest/i, 'Press inclinado'], [/Shoulder Press/i, 'Press de hombro'],
  [/Lat Pulldown/i, 'Jalón al pecho'], [/Seated Row/i, 'Remo sentado'], [/Iso[- ]?Lateral Row/i, 'Remo isolateral'],
  [/Pec Fly/i, 'Aperturas (pec fly)'], [/Pec Deck/i, 'Pec deck'], [/Leg Extension/i, 'Extensión de cuádriceps'],
  [/Leg Curl/i, 'Curl femoral'], [/Calf Raise/i, 'Elevación de gemelos'], [/Biceps Curl/i, 'Curl de bíceps'],
  [/Triceps/i, 'Tríceps'], [/Abdominal/i, 'Abdominales'], [/Adjustable Bench/i, 'Banco regulable'],
  [/Flat Bench/i, 'Banco plano'], [/Incline Bench/i, 'Banco inclinado'], [/Bench/i, 'Banco'],
  [/Dumbbell Rack/i, 'Mancuerniero'], [/Plate Tree/i, 'Soporte de discos'], [/Cable/i, 'Polea'],
  [/High Row/i, 'Remo alto'], [/Low Row/i, 'Remo bajo'], [/Pull ?Up/i, 'Dominadas'],
  [/Glute/i, 'Glúteo'], [/Inner\/Outer Thigh/i, 'Aductor/abductor'], [/Multi[- ]?Station/i, 'Estación multifunción'],
  [/Plate Loaded/i, 'carga con discos'], [/Selectorized/i, 'con lastre'], [/Machine/i, 'máquina'],
];
function nameEs(product) {
  let name = product.name || '';
  for (const [re, es] of NAME_TERMS) name = name.replace(re, es);
  return name;
}

const FRAME_ES = {
  TSB: 'Titanio tormenta', SLG: 'Gris plateado', BG: 'Gris bicicleta', LLB: 'Negro láser', BW: 'Negro arrugado',
  BS: 'Negro arena', BPL: 'Negro perla', DL: 'Negro brillo', GD: 'Dorado', SGO: 'Gris plateado martillado',
  WL: 'Blanco brillo', DGR: 'Verde sueño', VL: 'Violeta', DBL: 'Azul zafiro', SBL: 'Azul galvanizado',
  LY: 'Amarillo', GFL: 'Verde fluorescente', AGR: 'Verde manzana', HSO: 'Naranja', GR: 'Rojo vivo',
  SR: 'Rojo galvanizado', TBL: 'Azul Tiffany', MB: 'Negro mate', BFS: 'Negro plateado brillante', SMF: 'Plateado estrellado',
};
const CUSHION_ES = [
  'Negro lichi grande', 'Negro nódulos', 'Negro piel de elefante', 'Negro líneas finas', 'Negro lichi pequeño',
  'Negro tejido', 'Negro hoyuelos', 'Rojo piel de elefante', 'Burdeos piel de elefante', 'Amarillo-marrón piel de elefante',
  'Amarillo-marrón lichi pequeño', 'Marrón piel de elefante', 'Marrón nódulos', 'Naranja líneas finas', 'Amarillo líneas finas',
  'Rosa líneas finas', 'Verde líneas finas', 'Azul piel de elefante', 'Gris piel de elefante',
];

const ES_FAQS = [
  { question: '¿WDER vende a gimnasios pequeños y estudios boutique?', answer: 'Sí. El catálogo de 335 modelos cubre desde estudios de 100 m² hasta clubes grandes e importadores. La cantidad mínima depende del modelo y de la personalización, y se confirma al cotizar tu lista.' },
  { question: '¿Los precios de la web son el precio final?', answer: 'No. Son precios de referencia de catálogo en USD. El presupuesto final se confirma con cantidades, colores, embalaje, transporte y destino. Suma el flete hasta tu puerto (Manzanillo, Buenaventura, Callao, San Antonio, Buenos Aires…), la aduana y los impuestos de importación de tu país.' },
  { question: '¿Puedo personalizar colores y poner mi marca?', answer: 'Puedes elegir 25 colores de chasis con pintura electrostática y 19 tapicerías de microfibra, indicando el código de cada color junto al modelo. La marca propia y el logo se pueden discutir según cantidad; confírmalo en tu consulta.' },
  { question: '¿Cuánto tarda la entrega a mi país en Latinoamérica?', answer: 'El plazo depende de producción, personalización y destino (puerto y transporte terrestre). Lo cerramos por escrito con tu pedido confirmado; no publicamos plazos genéricos porque varían por proyecto.' },
  { question: '¿Qué garantía y repuestos incluye el equipamiento?', answer: 'La cobertura se confirma por modelo y pedido. Recomendamos pedir de reserva las piezas de desgaste habituales (cables, poleas, tapicería) en el mismo envío para evitar paradas.' },
  { question: '¿Cómo pido presupuesto en español?', answer: 'Usa el formulario de consulta, el recomendador en línea, el correo wderfitness@gmail.com o WhatsApp +86 136 1642 7825. Envía país y ciudad, puerto de destino, metros de sala, modelos y cantidades para una respuesta rápida.' },
  { question: '¿Puedo mezclar modelos y series en un contenedor?', answer: 'Sí, mezclar modelos de las series W1 a W5 en un mismo envío es habitual. Al cerrar la lista confirmamos volumen, peso y embalaje de exportación.' },
  { question: '¿El recomendador en línea sustituye al presupuesto?', answer: 'No. Genera una lista de planificación por zonas con precios de referencia y te la envía en PDF. Después ajustas modelos y cantidades y te confirmamos el presupuesto final.' },
];

const ES_POSTS = [
  {
    slug: 'mercado-fitness-espana-2026',
    title: 'El mercado fitness en España en 2026: crecimiento, cadenas y qué equipamiento se vende',
    category: 'Noticias del sector',
    excerpt: 'España está entre los mercados europeos que más crecen: más socios, más aperturas y una zona de fuerza que decide la captación. Datos recientes y lectura práctica para propietarios e importadores.',
    heroImage: '/assets/blog-ai/es-blog-madrid-gym.webp',
    heroAlt: 'Gimnasio boutique de fuerza en Madrid con racks y máquinas de pierna (imagen ilustrativa generada)',
    readingMinutes: 6, publishedAt: '2027-01-01', updatedAt: '2027-01-01', videoSlug: 'mercado-fitness-espana-crecimiento',
    answerBox: 'España cerró 2025 con unos 7,1 millones de socios y una facturación del sector en torno a 1.650 millones de euros, con crecimientos de dos dígitos según datos sectoriales publicados en 2025, y las previsiones de mercado sitúan el equipamiento fitness español entre los de mayor crecimiento de Europa (en torno al 5,6% anual hasta 2036). Para quien abre o renueva, la lectura es clara: la inversión se concentra en fuerza, pierna-glúteo y racks, y el socio compara equipamiento antes de apuntarse.',
    keyTakeaways: [
      'España crece por encima de la media europea en socios y facturación (datos sectoriales 2025).',
      'Cadenas internacionales y estudios boutique empujan las aperturas en grandes ciudades.',
      'La zona de fuerza y de pierna-glúteo concentra la inversión en equipamiento.',
      'Importadores y distribuidores locales ganan peso: hay demanda de series completas y marca propia.',
    ],
    sections: [
      { heading: 'Un mercado que crece en socios, centros y facturación', paragraphs: [
        'Los datos publicados por el sector en 2025 dibujan un mercado español en expansión: alrededor de 7,1 millones de socios, unos 4.600 gimnasios y una facturación cercana a 1.650 millones de euros, con un crecimiento anual de dos dígitos. Madrid, Cataluña y Andalucía concentran buena parte de los centros, y las cadenas internacionales anuncian planes de apertura ambiciosos para los próximos años.',
        'En equipamiento, los informes de mercado publicados en 2026 sitúan a España como uno de los países europeos de mayor crecimiento, con ventas que pasarían de unos 505 millones de dólares en 2026 a unos 870 millones en 2036. Son previsiones, no certezas, pero coinciden con lo que se ve en la calle: aperturas, reformas y ampliaciones de zona de fuerza.',
      ], table: { caption: 'Tabla 1. Indicadores recientes del fitness en España (fuentes sectoriales y de mercado publicadas en 2025-2026; cifras orientativas)', headers: ['Indicador', 'Dato reciente', 'Lectura para el comprador'], rows: [
        ['Socios', '≈7,1 millones (2025)', 'Demanda amplia y creciente'],
        ['Gimnasios', '≈4.600 centros', 'Competencia local intensa'],
        ['Facturación del sector', '≈1.650 M€ (2025)', 'Capacidad de inversión en equipamiento'],
        ['Equipamiento fitness', '≈505 M$ en 2026 → ≈870 M$ en 2036 (previsión)', 'Mercado de equipos en expansión'],
      ] } },
      { heading: 'Qué se está comprando: fuerza, glúteo y racks', paragraphs: [
        'El crecimiento no se reparte por igual. La demanda de entrenamiento de fuerza, el público femenino que busca zona de pierna y glúteo, y los estudios boutique de grupos reducidos han cambiado la lista de la compra: menos filas de cardio y más prensa de piernas, hack squat, hip thrust, racks y poleas. En hora punta, la cola en una máquina es el argumento comercial de la competencia.',
        'Para el propietario independiente, la consecuencia práctica es priorizar estaciones duplicadas de alta rotación antes que máquinas exóticas. Para el importador, la oportunidad está en ofrecer series completas con colores de marca y repuestos, porque el cliente español ya compara acabados y servicio, no solo precio.',
      ] },
      { heading: 'Y Latinoamérica: el mismo idioma, otro ritmo', paragraphs: [
        'El mercado hispanohablante no termina en España. México, Colombia, Chile, Perú y Argentina suman decenas de millones de usuarios potenciales y una cultura de gimnasio muy arraigada, con cadenas regionales en expansión. Los presupuestos suelen ser más ajustados y el transporte pesa más en el coste final, por lo que las listas eficientes por metro cuadrado y los contenedores mixtos bien calculados marcan la diferencia.',
        'Por eso esta web en español atiende a ambos lados del Atlántico: mismos modelos y códigos de color, con presupuesto confirmado según destino, impuestos locales y transporte hasta tu ciudad.',
      ] },
    ],
    faqs: [
      { question: '¿Es buen momento para abrir un gimnasio en España?', answer: 'La demanda crece, pero también la competencia de cadenas. Una buena ubicación y un equipamiento de fuerza completo siguen siendo los factores decisivos.' },
      { question: '¿Qué zona conviene equipar primero?', answer: 'Fuerza y pierna-glúteo: es donde se concentran socios nuevos y horas punta.' },
      { question: '¿De dónde salen las cifras del artículo?', answer: 'De datos sectoriales y previsiones de mercado publicados en 2025-2026, citados como rangos orientativos. Confirma siempre tu plan con presupuesto real de tu lista.' },
    ],
    relatedLinks: [
      { href: '/es/blog/cuanto-cuesta-abrir-un-gimnasio-en-espana', label: 'Cuánto cuesta abrir un gimnasio en España' },
      { href: '/es/recomendador', label: 'Genera tu lista de equipamiento' },
      { href: '/es/productos?categoria=pierna', label: 'Máquinas de pierna y glúteo' },
    ],
  },
  {
    slug: 'cuanto-cuesta-abrir-un-gimnasio-en-espana',
    title: 'Cuánto cuesta abrir un gimnasio en España: equipamiento por tamaño y costes que se olvidan',
    category: 'Abrir un gimnasio',
    excerpt: 'Bandas de presupuesto de equipamiento para estudios boutique y clubes en España, con el suelo de caucho, la importación y la contingencia que casi nadie suma al principio.',
    heroImage: '/assets/blog-ai/es-alex-gym.webp',
    heroAlt: 'Alex, presentador de WDER, en un gimnasio comercial en España (imagen ilustrativa generada)',
    readingMinutes: 7, publishedAt: '2027-01-01', updatedAt: '2027-01-01', videoSlug: 'cuanto-cuesta-abrir-gimnasio-espana',
    answerBox: 'Como bandas orientativas de mercado en España, el equipamiento de un estudio boutique de 100-250 m² suele moverse entre 35.000 y 120.000 €, un club mediano de 400-800 m² entre 120.000 y 350.000 €, y un club grande supera esa cifra antes de obra y licencias. Son rangos de planificación publicados por consultores y proveedores, no presupuestos: tu cifra real sale de tu lista de modelos, el transporte con aduana y el suelo.',
    keyTakeaways: [
      'Presupuesta por metros de sala y formato antes que por máquinas sueltas.',
      'Suma suelo de caucho, transporte, arancel e IVA de importación al precio de fábrica.',
      'Deja una contingencia del 10-15% y presupuesta la estación completa (barra, discos, banco).',
      'Genera tu lista con precios de referencia y luego pide presupuesto confirmado.',
    ],
    sections: [
      { heading: 'Tres formatos, tres presupuestos', paragraphs: [
        'La pregunta "¿cuánto cuesta abrir un gimnasio?" no tiene una respuesta única: un estudio de entrenamiento personal en Valencia, un club de barrio en Sevilla y una instalación de 1.000 m² en Madrid compran listas completamente distintas. La tabla siguiente resume bandas habituales de planificación en el mercado español; úsalas para tu estudio de viabilidad y sustituye cada línea por precios cotizados de tu lista.',
      ], table: { caption: 'Tabla 1. Bandas orientativas de equipamiento por formato en España (rangos de mercado; confirmar por proyecto)', headers: ['Formato', 'Sala', 'Equipamiento orientativo', 'Mezcla típica'], rows: [
        ['Estudio boutique / PT', '100-250 m²', '35.000-120.000 €', '2-4 racks o Smith, polea, pierna-glúteo, mancuernas'],
        ['Club mediano independiente', '400-800 m²', '120.000-350.000 €', 'Zona de fuerza completa, racks duplicados, cardio básico'],
        ['Club grande', '1.000 m² o más', '350.000 € o más', 'Varias zonas, línea de carga con discos, funcional y recuperación'],
      ] } },
      { heading: 'Los costes que se olvidan (y aparecen después)', paragraphs: [
        'El error más común es comparar solo el precio de las máquinas. El suelo de caucho de una sala de fuerza, el transporte internacional con seguro, el arancel y el IVA de importación en España, la descarga e instalación y los repuestos de reserva pueden añadir un porcentaje importante sobre el precio de fábrica. Si importas, calcula siempre el coste puesto en tu local.',
        'El segundo olvido es la estación incompleta: un rack sin barra, discos, banco y almacenaje no es una estación. Y el tercero, la contingencia: obra, licencias municipales y adecuación acústica rara vez cuestan lo previsto. Un 10-15% de margen evita recortar equipamiento a última hora.',
      ] },
      { heading: 'Cómo bajar la factura sin bajar el nivel', paragraphs: [
        'Tres palancas funcionan en Latinoamérica: estaciones multifunción en locales pequeños (un Smith con poleas sustituye varias máquinas), duplicar solo las estaciones con cola en hora punta, y comprar la lista completa a un fabricante con colores de marca en lugar de mezclar marcas premium en cada zona. La comparación justa es coste por estación y por socio en hora punta, no precio por máquina.',
        'Con el recomendador en línea puedes generar tu lista por zonas según tus metros y ver el total de referencia en dólares; después te confirmamos el presupuesto con transporte a tu ciudad.',
      ] },
    ],
    faqs: [
      { question: '¿Cuánto cuesta equipar un estudio de 200 m² en España?', answer: 'Como banda orientativa, entre 35.000 y 120.000 € en equipamiento según gama y mezcla; tu lista concreta manda.' },
      { question: '¿El IVA de importación se puede deducir?', answer: 'En España el IVA de importación es en general deducible para empresas sujetas a IVA, pero afecta a tu tesorería; confírmalo con tu asesor fiscal.' },
      { question: '¿Compensa comprar equipamiento de segunda mano?', answer: 'Puede compensar en cardio, pero en fuerza revisa estructura, cables y tapicería: el coste de parada y repuestos suele comerse el ahorro.' },
    ],
    relatedLinks: [
      { href: '/es/recomendador', label: 'Recomendador de equipamiento por metros' },
      { href: '/es/blog/importar-equipamiento-de-gimnasio-desde-china', label: 'Importar desde China sin sorpresas' },
      { href: '/es/soluciones', label: 'Soluciones por tipo de proyecto' },
    ],
  },
  {
    slug: 'importar-equipamiento-de-gimnasio-desde-china',
    title: 'Importar equipamiento de gimnasio desde China a España y Latinoamérica, paso a paso',
    category: 'Importación',
    excerpt: 'Incoterms, arancel e IVA en España, impuestos en Latinoamérica, embalaje y las confirmaciones que debes cerrar antes de pagar la producción.',
    heroImage: '/assets/blog-ai/es-alex-warehouse.webp',
    heroAlt: 'Alex junto a cajas de exportación y un contenedor de equipamiento (imagen ilustrativa generada)',
    readingMinutes: 7, publishedAt: '2027-01-01', updatedAt: '2027-01-01', videoSlug: 'importar-equipamiento-gimnasio-desde-china',
    answerBox: 'Importar bien es cerrar por escrito cinco cosas antes de producir: lista de modelos con cantidades y colores, Incoterm y puerto de destino, coste total puesto en tu local (flete, seguro, arancel e impuestos locales), embalaje con lista de bultos y fotos, y plazo con repuestos de reserva. En España suma arancel según partida e IVA de importación del 21%; en Latinoamérica, los tributos de tu país y el transporte interno desde puerto.',
    keyTakeaways: [
      'Compara coste puesto en tu puerta, no precio de fábrica.',
      'En España: arancel por partida + IVA de importación del 21% sobre valor en aduana.',
      'Pide lista de bultos, pesos, medidas y fotos de embalaje antes del embarque.',
      'Cierra plazo, colores y repuestos por escrito antes de pagar.',
    ],
    sections: [
      { heading: 'El precio que importa es el de tu puerta', paragraphs: [
        'Dos presupuestos con el mismo precio de fábrica pueden diferir miles de euros al llegar a tu local. El Incoterm define quién paga flete internacional, seguro, despacho y transporte terrestre: no es lo mismo recoger en fábrica (EXW) que recibir en tu almacén. Pide siempre la comparación en igualdad de condiciones y con tu ciudad de destino.',
        'En España, como importador, el coste aduanero incluye el arancel según la partida arancelaria del equipamiento (el material de ejercicio se clasifica habitualmente en el capítulo 95) y el IVA de importación del 21% sobre el valor en aduana. Un agente de aduanas te confirma la partida exacta de cada modelo antes de embarcar.',
      ], table: { caption: 'Tabla 1. Componentes del coste puesto en tu local (ejemplo de estructura, sin cifras cerradas)', headers: ['Componente', 'Qué incluye', 'Quién lo confirma'], rows: [
        ['Equipamiento', 'Modelos, cantidades, colores y marca', 'Fabricante, por escrito'],
        ['Flete y seguro', 'Transporte internacional hasta puerto', 'Según Incoterm acordado'],
        ['Aduana', 'Arancel por partida + IVA/tributos locales', 'Tu agente de aduanas'],
        ['Transporte interno', 'Puerto a tu ciudad, descarga e instalación', 'Transportista local'],
        ['Reserva', 'Repuestos de desgaste y contingencia', 'Tu presupuesto'],
      ] } },
      { heading: 'Latinoamérica: impuestos y distancias distintas', paragraphs: [
        'En México, Colombia, Chile, Perú o Argentina cambian los tributos de importación, los tiempos de puerto y el coste del transporte interno, que puede ser largo si tu gimnasio no está en la capital. La ventaja es que el equipamiento de fuerza viaja bien en contenedores mixtos: mezclar series y modelos en un solo envío reparte el flete entre muchas estaciones.',
        'Sea cual sea el país, pide lo mismo: lista de bultos con pesos y medidas, fotos del embalaje de exportación, manuales de montaje y confirmación de repuestos. La mayoría de problemas de importación nacen de no cerrar estos puntos antes de producir.',
      ] },
      { heading: 'Checklist antes de pagar la producción', paragraphs: [
        'Antes de transferir, verifica: modelos y cantidades con códigos de color, precio y moneda, Incoterm y destino, plazo de producción y embarque, embalaje y lista de bultos, garantía y repuestos incluidos, y qué pasa si algo llega dañado. Con eso cerrado, importar deja de ser una aventura y pasa a ser un proceso.',
      ] },
    ],
    faqs: [
      { question: '¿Qué Incoterm me conviene si es mi primera importación?', answer: 'Uno que deje el transporte internacional y el seguro en manos del vendedor hasta tu puerto, para reducir sorpresas; compáralo siempre a igual destino.' },
      { question: '¿Puedo importar un contenedor mixto?', answer: 'Sí, es lo habitual en equipamiento de fuerza. Se confirma volumen y peso al cerrar la lista.' },
      { question: '¿WDER ayuda con el despacho en mi país?', answer: 'Te entregamos la documentación de exportación y la lista de bultos; el despacho local lo realiza tu agente de aduanas.' },
    ],
    relatedLinks: [
      { href: '/es/consulta', label: 'Pedir presupuesto con destino' },
      { href: '/es/personalizacion', label: 'Colores y códigos de pedido' },
      { href: '/es/blog/marcas-premium-o-equipamiento-oem', label: 'Marcas premium u OEM' },
    ],
  },
  {
    slug: 'marcas-premium-o-equipamiento-oem',
    title: 'Marcas premium europeas o equipamiento OEM con tu marca: cómo decidir con números',
    category: 'Guía de compra',
    excerpt: 'Qué aportan fabricantes como Technogym, Panatta o Gym80, cuándo rinde más un OEM con tus colores y la comparación de coste total que deberías hacer.',
    heroImage: '/assets/blog-ai/es-custom-colors.webp',
    heroAlt: 'Chasis de máquinas de fuerza en varios colores con tapicerías a juego (imagen ilustrativa generada)',
    readingMinutes: 6, publishedAt: '2027-01-01', updatedAt: '2027-01-01', videoSlug: 'marcas-premium-frente-a-oem',
    answerBox: 'Las marcas premium europeas aportan reconocimiento, red de servicio y financiación; el equipamiento OEM de un fabricante te da más estaciones por el mismo presupuesto y refuerza tu propia marca con colores y logo. La decisión correcta sale de cotizar la misma lista en ambas opciones y comparar coste total: compra, repuestos, mantenimiento y tiempo de parada.',
    keyTakeaways: [
      'La marca premium vende servicio y nombre; el OEM vende estaciones y marca propia.',
      'Compara la misma lista, con las mismas zonas y cantidades.',
      'Revisa estructura, rodamientos, tapicería y repuestos modelo a modelo.',
      'En estudios boutique, el diseño con tus colores puede captar más que un logo ajeno.',
    ],
    sections: [
      { heading: 'Qué compras cuando compras una marca premium', paragraphs: [
        'Fabricantes europeos y americanos muy conocidos en España —como Technogym o Panatta en Italia, Gym80 en Alemania, o Life Fitness, Precor y Matrix en Estados Unidos— venden algo más que acero: diseño reconocido por el socio, servicio técnico local, financiación y valor de reventa. En clubes grandes y cadenas, ese paquete puede justificar el sobreprecio. Este artículo menciona las marcas solo con fines informativos; WDER no está afiliada a ellas ni usa sus logotipos.',
        'El coste de ese paquete es conocido: menos estaciones por euro invertido y una sala que se parece a la de cualquier competidor con la misma marca. Si tu diferenciación es tu propia marca, tu comunidad y tu diseño, pagar por el logo de otro puede no ser la mejor inversión.',
      ] },
      { heading: 'Qué ganas con un fabricante OEM', paragraphs: [
        'Con un fabricante OEM eliges modelos de un catálogo amplio, aplicas tus colores de chasis y tapicería y, según cantidad, tu marca. El ahorro por estación se convierte en más racks, una segunda prensa o la zona de glúteo completa: exactamente lo que el socio nota en hora punta. El riesgo a gestionar es el servicio: exige repuestos de desgaste en el primer envío y confirma garantía por escrito.',
      ], table: { caption: 'Tabla 1. Comparación práctica para un gimnasio independiente', headers: ['Criterio', 'Marca premium', 'Fabricante OEM'], rows: [
        ['Coste por estación', 'Alto', 'Menor; más estaciones por presupuesto'],
        ['Reconocimiento', 'Logo conocido por el socio', 'Tu marca y tus colores'],
        ['Servicio', 'Red local y financiación', 'Repuestos en el envío; confirmar garantía'],
        ['Diferenciación', 'Sala similar a competidores', 'Diseño propio fotografiable'],
      ] } },
      { heading: 'La comparación que deberías hacer', paragraphs: [
        'Cotiza la misma lista —mismas zonas, mismas cantidades— en ambas opciones, puesta en tu local con impuestos y transporte. Suma repuestos y mantenimiento de tres años. Si la opción OEM te da dos estaciones más y tu marca en cada máquina, la decisión suele ser clara para un independiente; si necesitas financiación y servicio inmediato en varias ciudades, la marca premium puede ganar.',
      ] },
    ],
    faqs: [
      { question: '¿El equipamiento OEM es de peor calidad?', answer: 'Depende del fabricante y del modelo. Compara estructura, guías, rodamientos, tapicería y disponibilidad de repuestos antes de decidir.' },
      { question: '¿Puedo mezclar marca premium y OEM?', answer: 'Sí, muchos clubes combinan cardio de marca con fuerza OEM de marca propia.' },
      { question: '¿WDER está afiliada a las marcas citadas?', answer: 'No. Se mencionan solo con fines informativos y comparativos.' },
    ],
    relatedLinks: [
      { href: '/es/personalizacion', label: 'Personalización y colores' },
      { href: '/es/productos', label: 'Catálogo de 335 modelos' },
      { href: '/es/soluciones/importadores', label: 'Solución para importadores' },
    ],
  },
];

// ---------- render helpers (ctx: { data, escapeHtml, siteUrl, CUSTOMIZATION }) ----------
function helpers(ctx) {
  const e = ctx.escapeHtml;
  const money = (v) => `$${Number(v || 0).toLocaleString('es-ES')} USD`;
  const videoBySlug = (slug) => ES_VIDEOS.find((v) => v.slug === slug);
  const videoBlock = (video, heading) => video ? `<section class="section es-video-section"><div class="section-heading"><div><span class="section-overline">VÍDEO EN ESPAÑOL</span><h2>${e(heading || video.title)}</h2></div><a class="text-link" href="/es/videos/${e(video.slug)}">Ver transcripción y preguntas <span>↗</span></a></div><div class="video-detail-media"><video class="video-player" controls playsinline preload="none" poster="/assets/blog-ai/${e(video.poster)}" src="/uploads/videos/${e(video.file)}">Tu navegador no admite vídeo HTML.</video></div><p class="custom-note">${e(video.summary)}</p></section>` : '';
  const addBtn = (p, extra = '') => `<button type="button" class="add-inquiry-btn ${extra}" data-add-inquiry data-model="${e(p.model)}" data-name="${e(nameEs(p))}" data-slug="${e(p.slug)}" data-image="${e(p.image || '/assets/illustrative-gym.png')}" data-series="${e(p.series)}" aria-pressed="false"><span class="add-inquiry-icon" aria-hidden="true">+</span><span class="add-inquiry-label">Añadir a la consulta</span></button>`;
  const productCard = (p) => `<article class="product-card"><a class="product-image" href="/es/productos/${e(p.slug)}" aria-label="Ver ${e(nameEs(p))} ${e(p.model)}"><img src="${e(p.image || '/assets/illustrative-gym.png')}" alt="${e(nameEs(p))} ${e(p.model)}" loading="lazy"></a><div class="product-card-copy"><div class="product-card-top"><span>Serie ${e(p.series)}</span><span>${e(catLabel(p.category))}</span></div><h3><a href="/es/productos/${e(p.slug)}">${e(nameEs(p))}</a></h3><p class="model">Modelo ${e(p.model)}</p><p class="maker-badge">Fabricante directo · Colores a medida</p><div class="product-price">${money(p.priceUsd)} <small>referencia de catálogo</small></div><a class="text-link" href="/es/productos/${e(p.slug)}">Ver especificaciones <span>↗</span></a>${addBtn(p)}</div></article>`;
  const faqList = (faqs) => `<div class="faq-list">${faqs.map((f) => `<details class="faq-item"><summary>${e(f.question)}</summary><p>${e(f.answer)}</p></details>`).join('')}</div>`;
  const blogCard = (post) => `<article class="blog-card"><a class="blog-card-media" href="/es/blog/${e(post.slug)}"><img src="${e(post.heroImage)}" alt="${e(post.heroAlt)}" loading="lazy"></a><div class="blog-card-copy"><span class="section-overline">${e(post.category)}</span><h2><a href="/es/blog/${e(post.slug)}">${e(post.title)}</a></h2><p>${e(post.excerpt)}</p><span class="blog-meta">${e(post.publishedAt)} · ${post.readingMinutes} min de lectura</span><a class="text-link" href="/es/blog/${e(post.slug)}">Leer la guía <span>↗</span></a></div></article>`;
  const videoCard = (v) => `<article class="home-video-card"><div class="home-video-media"><video controls playsinline preload="none" poster="/assets/blog-ai/${e(v.poster)}" src="/uploads/videos/${e(v.file)}">Tu navegador no admite vídeo HTML.</video><span class="home-video-badge">VÍDEO EN ESPAÑOL</span></div><div class="home-video-card-copy"><span class="home-video-kind">WDER EN ESPAÑOL</span><h3><a href="/es/videos/${e(v.slug)}">${e(v.title)}</a></h3><p>${e(v.summary)}</p><a class="home-video-link" href="/es/videos/${e(v.slug)}">Transcripción y detalles <span>↗</span></a></div></article>`;
  const ctaBand = (source) => `<section class="quote-band"><div><span class="section-overline">SIGUIENTE PASO</span><h2>Envíanos tu proyecto por WhatsApp.</h2><p>País y ciudad, puerto de destino, metros de sala y lista de modelos. Te confirmamos presupuesto en USD por escrito.</p></div><div class="cta-band-actions"><a class="button button-whatsapp" href="${waText('Hola WDER, quiero precio de distribuidor / presupuesto para mi gimnasio en Latinoamérica.')}" target="_blank" rel="noopener">WhatsApp directo ↗</a><a class="button button-light" href="/es/consulta?sourcePage=${encodeURIComponent(source)}">Pedir presupuesto <span>↗</span></a></div></section>`;
  return { e, money, videoBySlug, videoBlock, addBtn, productCard, faqList, blogCard, videoCard, ctaBand };
}


function relatedEs(ctx, product, count = 4) {
  const sameCat = ctx.data.products.filter((item) => item.category === product.category);
  const idx = sameCat.findIndex((item) => item.id === product.id);
  const picks = []; const seen = new Set([product.id]);
  const push = (item) => { if (item && !seen.has(item.id)) { seen.add(item.id); picks.push(item); } };
  ctx.data.products.filter((item) => item.name === product.name && item.id !== product.id).slice(0, 2).forEach(push);
  for (const offset of [1, 3, 7, 13, 29, 53]) {
    if (picks.length >= count) break;
    if (idx >= 0 && sameCat.length > 1) push(sameCat[(idx + offset) % sameCat.length]);
  }
  return picks.slice(0, count);
}
const CONTENT_TERMS_ES = [
  [/smith|rack|jaula/i, 'Racks & Smith Machines'],
  [/prensa|hack|hip thrust|belt squat|pendular|cuádriceps|femoral|glúteo|pierna/i, 'Lower Body Strength'],
  [/mancuerna|banco|peso libre/i, 'Benches & Free Weights'],
  [/polea|funcional/i, 'Strength & Accessories'],
  [/press|jalón|remo|hombro|pecho|fuerza/i, 'Strength Machines'],
];
function productsForContentEs(ctx, text, count = 4) {
  const hay = String(text || '').toLowerCase();
  const scored = ctx.data.products.map((product) => {
    let score = 0;
    const name = nameEs(product).toLowerCase();
    if (hay.includes(name)) score += 10;
    for (const word of name.split(/[^a-záéíóúñ]+/).filter((w) => w.length > 3)) if (hay.includes(word)) score += 1;
    for (const [re, cat] of CONTENT_TERMS_ES) if (re.test(hay) && product.category === cat) score += 3;
    return { product, score };
  }).filter((x) => x.score > 3).sort((a, b) => b.score - a.score);
  const picks = []; const names = new Set();
  for (const { product } of scored) {
    if (names.has(product.name)) continue;
    names.add(product.name); picks.push(product);
    if (picks.length >= count) break;
  }
  if (picks.length < count) {
    for (const model of ['WDER-W1-001', 'WDER-W2-054', 'WDER-W5-002', 'WDER-W1-045']) {
      const prod = ctx.data.products.find((item) => item.model === model);
      if (prod && !picks.includes(prod)) picks.push(prod);
      if (picks.length >= count) break;
    }
  }
  return picks;
}
function contentProductLinksEs(ctx, products, heading) {
  const h = helpers(ctx); const { e } = h;
  if (!products.length) return '';
  const inline = products.map((prod) => `<a href="/es/productos/${e(prod.slug)}">${e(nameEs(prod))} ${e(prod.model)}</a>`).join(', ');
  return `<section class="section content-product-links"><div class="section-heading"><div><span class="section-overline">DEL CATÁLOGO</span><h2>${e(heading)}</h2></div><a class="text-link" href="/es/productos">Ver los 335 modelos <span>↗</span></a></div><p>Modelos de esta guía: ${inline}. Cada ficha trae especificaciones, precio de referencia en USD y consulta de distribuidor.</p><div class="product-grid">${products.map(h.productCard).join('')}</div></section>`;
}
function allModelsIndexEs(ctx) {
  const { e } = helpers(ctx);
  const groups = ['W1', 'W2', 'W3', 'W4', 'W5'].map((serie) => {
    const items = ctx.data.products.filter((prod) => prod.series === serie);
    return `<details class="model-index-group"><summary>Serie ${serie} — ${items.length} modelos</summary><ul>${items.map((prod) => `<li><a href="/es/productos/${e(prod.slug)}">${e(nameEs(prod))} ${e(prod.model)}</a></li>`).join('')}</ul></details>`;
  }).join('');
  return `<section class="section model-index"><div class="section-heading"><div><span class="section-overline">ÍNDICE COMPLETO</span><h2>Todos los modelos, a un clic.</h2></div></div>${groups}</section>`;
}

function inquiryFormEs(ctx, params = {}) {
  const { e } = helpers(ctx);
  const products = ctx.data.products.map((p) => `<option value="${e(p.id)}" ${p.id === params.productId ? 'selected' : ''}>${e(p.model)} · ${e(nameEs(p))}</option>`).join('');
  return `<section class="inquiry-panel" id="consulta"><div class="inquiry-copy"><span class="section-overline">CONSULTA DE PROYECTO</span><h2>Precio para distribuidores y gimnasios de Latinoamérica.</h2><p>Indica si eres distribuidor, mayorista, dueño de gimnasio o agente, tu país y puerto de destino. Te confirmamos presupuesto en USD, flete y plazo por escrito. ¿Prefieres rápido? Escríbenos por WhatsApp.</p><div class="contact-lines"><div><span>Correo</span><b>wderfitness@gmail.com</b></div><div><span>WhatsApp</span><b><a href="${WA}" target="_blank" rel="noopener">+86 136 1642 7825</a></b></div></div><p><a class="button button-dark" href="${waText('Hola WDER, quiero un presupuesto de equipamiento para mi gimnasio.')}" target="_blank" rel="noopener">Hablar por WhatsApp ↗</a></p></div><form class="inquiry-form" data-form="public-inquiry"><input type="hidden" name="sourcePage" value="${e(params.sourcePage || '/es/consulta')}"><input type="hidden" name="sourceVideoId" value=""><label>Nombre<input name="name" autocomplete="name" required maxlength="100" placeholder="Tu nombre"></label><label>Empresa<input name="company" autocomplete="organization" required maxlength="160" placeholder="Nombre de la empresa"></label><label>Correo electrónico<input name="email" type="email" autocomplete="email" maxlength="200" placeholder="nombre@empresa.com"></label><label>WhatsApp (respuesta rápida)<input name="whatsapp" autocomplete="tel" maxlength="80" placeholder="Ej.: +52 / +57 / +56 / +51 + número"></label><p class="form-hint full-span">En Latinoamérica atendemos primero por WhatsApp: deja tu número con código de país. Correo opcional si dejas WhatsApp.</p><label>País<select name="country" required><option value="">Selecciona tu país</option><option value="México">México</option><option value="Colombia">Colombia</option><option value="Chile">Chile</option><option value="Perú">Perú</option><option value="Argentina">Argentina</option><option value="Ecuador">Ecuador</option><option value="Bolivia">Bolivia</option><option value="Paraguay">Paraguay</option><option value="Uruguay">Uruguay</option><option value="Venezuela">Venezuela</option><option value="Guatemala">Guatemala</option><option value="República Dominicana">República Dominicana</option><option value="Panamá">Panamá</option><option value="Costa Rica">Costa Rica</option><option value="Honduras">Honduras</option><option value="El Salvador">El Salvador</option><option value="Nicaragua">Nicaragua</option><option value="Puerto Rico">Puerto Rico</option><option value="Otro país">Otro país</option></select></label><label>Ciudad / puerto de destino<input name="city" maxlength="120" placeholder="Ej.: Bogotá · puerto Buenaventura"></label><label>Producto<select name="productId"><option value="">Selecciona un modelo</option>${products}</select></label><label>Cantidad<input name="quantity" required maxlength="100" placeholder="Ej.: 2 unidades"></label><label class="full-span">Requisitos del proyecto<textarea name="message" rows="4" maxlength="4000" required placeholder="Metros de sala, fecha de apertura, colores de marca, dudas a confirmar…"></textarea></label><div class="inquiry-cart full-span" data-inquiry-cart hidden></div><button class="button button-dark full-span" type="submit">Enviar consulta <span>↗</span></button><p class="form-response full-span" aria-live="polite"></p><p class="form-hint full-span">Al enviar, tu consulta llega por correo al equipo de WDER (wderfitness@gmail.com).</p></form></section>`;
}

function customizationCardsEs(ctx) {
  const { e } = helpers(ctx);
  const frame = ctx.CUSTOMIZATION.frameColors.map((c) => `<article class="custom-card"><img src="/assets/blog-ai/frame-${c.code.toLowerCase()}.webp" alt="Muestra de pintura ${e(FRAME_ES[c.code] || c.name)}" loading="lazy"><div><strong>${e(FRAME_ES[c.code] || c.name)} · ${c.code}${c.recommended ? '<span class="custom-badge">Recomendado</span>' : ''}</strong><span>Brazo móvil / chasis principal</span><span>Capa transparente: ${c.clearCoat ? 'disponible' : 'no aplicada'}</span></div></article>`).join('');
  const cushion = ctx.CUSTOMIZATION.cushionColors.map((c) => `<article class="custom-card"><img src="/assets/blog-ai/cushion-${String(c.n).padStart(2, '0')}.webp" alt="Muestra de tapicería ${e(CUSHION_ES[c.n - 1] || c.name)}" loading="lazy"><div><strong>${e(CUSHION_ES[c.n - 1] || c.name)}${c.recommended ? '<span class="custom-badge">Recomendado</span>' : ''}</strong><span>Piel de microfibra reforzada</span></div></article>`).join('');
  return { frame, cushion };
}
const CUSTOM_STYLE_ES = `<style>.custom-section{margin:3rem 0}.custom-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:14px;margin:1rem 0 2rem}.custom-card{border:1px solid #e3e6e1;border-radius:12px;overflow:hidden;background:#fff}.custom-card img{width:100%;height:84px;object-fit:cover;display:block}.custom-card div{padding:10px 12px}.custom-card strong{display:block;font-size:.92rem}.custom-card span{font-size:.8rem;color:#5b665e;display:block;margin-top:2px}.custom-badge{display:inline-block;background:#14532d;color:#fff;border-radius:999px;padding:1px 8px;font-size:.7rem;margin-left:6px;vertical-align:middle}.custom-note{color:#5b665e;max-width:820px}</style>`;

function homeEs(ctx) {
  const h = helpers(ctx); const { e } = h;
  const featuredModels = ['WDER-W1-001', 'WDER-W2-018', 'WDER-W3-003', 'WDER-W2-054', 'WDER-W4-004', 'WDER-W5-002', 'WDER-W1-045', 'WDER-W5-112'];
  const products = featuredModels.map((m) => ctx.data.products.find((p) => p.model === m)).filter(Boolean);
  if (products.length < 8) products.push(...ctx.data.products.filter((p) => !products.includes(p)).slice(0, 8 - products.length));
  const series = ['W1', 'W2', 'W3', 'W4', 'W5'];
  return `<main><section class="hero hero-us hero-latam"><div class="hero-media"><img src="/assets/blog-ai/es-latam-hero.webp" alt="Dueños de gimnasio latinoamericanos en una sala de fuerza moderna (imagen ilustrativa generada)" fetchpriority="high"><span class="image-caption">Imagen ilustrativa generada</span><div class="hero-media-note"><span>PARA LATINOAMÉRICA</span><strong>Distribuidores · Gimnasios · Marca propia</strong></div></div><div class="hero-copy"><span class="hero-kicker">PARA DISTRIBUIDORES, MAYORISTAS Y DUEÑOS DE GIMNASIO</span><h1>EQUIPA TU GIMNASIO.<br><em>VENDE MÁS.</em></h1><p>335 modelos de fuerza directo de fábrica para México, Colombia, Chile, Perú, Argentina, Ecuador y toda Latinoamérica. Precio por contenedor, OEM / marca propia y 25 colores de chasis + 19 tapicerías en cada línea.</p><div class="hero-actions"><a class="button button-whatsapp" href="${waText('Hola WDER, quiero precio de distribuidor para Latinoamérica.')}" target="_blank" rel="noopener">WhatsApp directo ↗</a><a class="button button-dark" href="/es/consulta">Precio de distribuidor <span>↗</span></a><a class="button button-quiet" href="/es/recomendador">Generar mi lista</a></div><div class="hero-stats"><div><strong>335</strong><span>Modelos de catálogo</span></div><div><strong>W1–W5</strong><span>Series</span></div><div><strong>25 + 19</strong><span>Colores y tapicerías</span></div><div><strong>USD</strong><span>Precios de referencia</span></div></div><div class="hero-facts"><span>Envío a puertos de LatAm</span><i></i><span>Marca propia / OEM</span><i></i><span>Paquetes por m²</span></div></div></section>
  <section class="segment-section"><div class="segment-inner"><div class="section-heading"><div><span class="section-overline">A QUIÉN SUMINISTRAMOS</span><h2>Elige tu camino.</h2></div><a class="text-link" href="/es/soluciones">Todas las soluciones <span>↗</span></a></div><div class="segment-grid"><article class="segment-card"><img src="/assets/blog-ai/us-dealer-warehouse.webp" alt="Almacén de distribuidor cargando equipamiento en un contenedor (imagen ilustrativa generada)" loading="lazy"><div class="segment-copy"><span>01 · DISTRIBUIDORES Y MAYORISTAS</span><h3>Compra contenedor. Vende todo el año.</h3><p>Precio por contenedor en 335 modelos, marca propia y códigos de color para cotizar rápido por WhatsApp. Mezcla modelos en un solo envío y cuida tu flujo de caja.</p><ul><li>Precio de distribuidor / mayorista a pedido</li><li>Marca propia, logo y empaque</li><li>Contenedor mixto planificado por puerto</li></ul><a class="button button-dark button-small" href="/es/soluciones/importadores">Programa distribuidor <span>↗</span></a></div></article><article class="segment-card"><img src="/assets/blog-ai/es-latam-hero.webp" alt="Dueños de gimnasio en Latinoamérica en su sala de fuerza (imagen ilustrativa generada)" loading="lazy"><div class="segment-copy"><span>02 · DUEÑOS DE GIMNASIO</span><h3>Abre fuerte. Llena la sala.</h3><p>Paquetes completos según tus m²: de un estudio de 200 m² a un club de 1.000 m². Prensa, hack squat, hip thrust, racks y poleas: lo que tus socios hacen fila por usar.</p><ul><li>Paquetes por m² con lista en PDF</li><li>Colores de tu marca en chasis y tapicería</li><li>Cotización con flete a tu puerto</li></ul><a class="button button-dark button-small" href="/es/recomendador">Generar mi lista <span>↗</span></a></div></article><article class="segment-card segment-card-text"><div class="segment-copy"><span>03 · AGENTES POR PAÍS</span><h3>Representa WDER en tu país.</h3><p>Tú traes los gimnasios y distribuidores de tu ciudad o país; nosotros el catálogo de 335 modelos, la personalización y el precio de fábrica.</p><ul><li>Conversación por país / ciudad</li><li>Catálogo, vídeos y guías en español</li><li>Apoyo directo de cotización</li></ul><a class="button button-dark button-small" href="/es/consulta?sourcePage=%2Fes%2Fagente">Ser agente <span>↗</span></a></div><div class="segment-agent-stats"><div><strong>18+</strong><span>Países hispanohablantes</span></div><div><strong>335</strong><span>Modelos para vender</span></div><div><strong>44</strong><span>Opciones de color</span></div></div></article></div></div></section>
  <section class="section us-packages"><div class="section-heading"><div><span class="section-overline">PAQUETES COMPLETOS · POR M²</span><h2>Según el tamaño de tu sala.</h2></div><a class="text-link" href="/es/recomendador">Mi lista exacta <span>↗</span></a></div><div class="package-grid"><article><span>ESTUDIO</span><strong>200 m²</strong><small>Boutique / PT</small><p>Smith multifunción + polea funcional, línea de pierna compacta, mancuernas hasta 40 kg, 2–3 bancos.</p><a href="/es/recomendador">Armar este paquete ↗</a></article><article class="package-hot"><span>CLUB COMERCIAL</span><strong>500 m²</strong><small>El formato que más vende</small><p>Racks, línea de carga con discos y con lastre, zona de pierna-glúteo completa, mancuernas hasta 50 kg.</p><a href="/es/recomendador">Armar este paquete ↗</a></article><article><span>CLUB GRANDE / CADENA</span><strong>1.000 m²</strong><small>o más</small><p>Prensa y poleas duplicadas, 6+ racks, mancuernas hasta 60 kg, zonas de glúteo y funcional dedicadas.</p><a href="/es/recomendador">Armar este paquete ↗</a></article><article><span>CONTENEDOR DISTRIBUIDOR</span><strong>40HQ mixto</strong><small>Modelos mezclados</small><p>Los más vendidos W1–W5 en una carga: Smith, prensa, hack squat, poleas, bancos y peso libre. Cotiza a tu puerto: Manzanillo, Buenaventura, Callao, San Antonio, Buenos Aires.</p><a href="/es/consulta">Cotizar contenedor ↗</a></article></div><p class="catalog-note">Paquetes orientativos de planificación. La mezcla final, cantidades, flete a tu puerto, aduana e impuestos locales se confirman en tu cotización.</p></section>
  ${h.videoBlock(h.videoBySlug('bienvenido-wder-equipamiento-gimnasios'), 'Bienvenido a WDER en español')}
  <section class="section series-section"><div class="section-heading"><div><span class="section-overline">GAMA DE PRODUCTO</span><h2>Explora por serie.</h2></div><a class="text-link" href="/es/productos">Ver todos los modelos <span>↗</span></a></div><div class="series-grid">${series.map((s, i) => { const p = ctx.data.products.find((x) => x.series === s); return `<a class="series-tile series-tile-${i + 1}" href="/es/productos?serie=${s}"><span class="series-visual"><img src="${e(p?.image || '/assets/illustrative-gym.png')}" alt="Serie ${s}" loading="lazy"></span><span class="series-index">0${i + 1}</span><span class="series-arrow" aria-hidden="true">↗</span><span class="series-copy"><strong>${s}</strong><small>${ctx.data.products.filter((x) => x.series === s).length} modelos</small></span></a>`; }).join('')}</div></section>
  <section class="section buyer-section"><div class="buyer-intro"><span class="section-overline">POR ZONA DE ENTRENAMIENTO</span><h2>Equipa cada rincón<br>de tu sala.</h2><p>Elige por zona según tu formato: club comercial, estudio boutique, hotel o distribución. Cada ficha trae medidas, peso y precio de referencia.</p></div><div class="buyer-list">${Object.entries(CATEGORIES).map(([k, c], i) => `<a href="/es/productos?categoria=${k}"><span>0${i + 1}</span><div><h3>${e(c.label)}</h3><p>${e(c.desc)}</p></div><b>↗</b></a>`).join('')}</div></section>
  <section class="featured-section"><div class="section-heading"><div><span class="section-overline">DEL CATÁLOGO</span><h2>Empieza con estos modelos.</h2></div><a class="text-link" href="/es/productos">Ver los 335 modelos <span>↗</span></a></div><div class="product-grid">${products.map(h.productCard).join('')}</div></section>
  <section class="home-video-section"><div class="home-video-inner"><div class="home-video-heading"><div><span class="section-overline">VÍDEOS EN ESPAÑOL</span><h2>Guías de compra con Alex.</h2><p>Costes de apertura, importación, marcas y personalización, explicados en menos de un minuto.</p></div><a class="text-link" href="/es/videos">Ver todos los vídeos <span>↗</span></a></div><div class="home-video-grid count-6">${ES_VIDEOS.slice(6, 12).map(h.videoCard).join('')}</div></div></section>
  <section class="section"><div class="section-heading"><div><span class="section-overline">BLOG EN ESPAÑOL</span><h2>Decisiones con datos.</h2></div><a class="text-link" href="/es/blog">Ir al blog <span>↗</span></a></div><div class="blog-grid">${ES_POSTS.map(h.blogCard).join('')}</div></section>
  <section class="section"><span class="section-overline">PREGUNTAS FRECUENTES</span><h2>Lo que más nos preguntan.</h2>${h.faqList(ES_FAQS.slice(0, 4))}<p><a class="text-link" href="/es/preguntas-frecuentes">Todas las preguntas <span>↗</span></a></p></section>
  ${h.ctaBand('/es/')}</main>`;
}

function productsEs(ctx, url) {
  const h = helpers(ctx); const { e } = h;
  const q = (url.searchParams.get('q') || '').toLowerCase();
  const serie = url.searchParams.get('serie') || '';
  const categoria = url.searchParams.get('categoria') || '';
  let products = ctx.data.products.filter((p) => (!serie || p.series === serie) && (!categoria || p.category === (CATEGORIES[categoria] || {}).en));
  if (q) products = products.filter((p) => `${p.name} ${nameEs(p)} ${p.model} ${p.series} ${catLabel(p.category)}`.toLowerCase().includes(q));
  const visible = products.slice(0, 72);
  const cat = CATEGORIES[categoria];
  return `<main class="page-main"><section class="page-intro"><div class="breadcrumbs"><a href="/es/">Inicio</a><span>/</span><span>Productos</span></div><span class="section-overline">CATÁLOGO WDER EN ESPAÑOL</span><h1>${cat ? e(cat.label) : 'Encuentra el modelo para tu proyecto.'}</h1><p>${cat ? e(cat.desc) : '335 modelos en las series W1 a W5: máquinas de fuerza, racks y Smith, pierna y glúteo, bancos y peso libre.'} Precios de catálogo en USD como referencia; condiciones finales a confirmar.</p><div class="catalog-count"><strong>${products.length}</strong><span>modelos en esta selección</span></div></section>
  <form class="catalog-toolbar" action="/es/productos"><label class="search-field"><span>Buscar por modelo o tipo</span><input name="q" value="${e(q)}" placeholder="Ej.: WDER-W1-001 o prensa"></label><label><span>Serie</span><select name="serie"><option value="">Todas las series</option>${['W1', 'W2', 'W3', 'W4', 'W5'].map((s) => `<option value="${s}" ${serie === s ? 'selected' : ''}>Serie ${s}</option>`).join('')}</select></label><label><span>Categoría</span><select name="categoria"><option value="">Todas</option>${Object.entries(CATEGORIES).map(([k, c]) => `<option value="${k}" ${categoria === k ? 'selected' : ''}>${e(c.label)}</option>`).join('')}</select></label><button class="button button-dark" type="submit">Buscar</button></form>
  <div class="catalog-results-head"><p><strong>${products.length}</strong> modelos coincidentes</p><span>Precio de catálogo USD · condiciones a confirmar</span></div>
  ${visible.length ? `<div class="product-grid catalog-grid">${visible.map(h.productCard).join('')}</div>` : '<div class="empty-state"><h2>Sin resultados.</h2><p>Prueba con un modelo o quita filtros.</p><a class="button button-dark" href="/es/productos">Limpiar filtros</a></div>'}
  ${products.length > visible.length ? `<p class="catalog-more">Mostrando los primeros ${visible.length}. Afina la búsqueda para ver un modelo concreto.</p>` : ''}
  ${h.videoBlock(h.videoBySlug(categoria === 'racks' ? 'racks-smith-entrenamiento-funcional' : categoria === 'pierna' || categoria === 'fuerza' ? 'maquinas-fuerza-pierna-gluteo' : 'catalogo-335-modelos-series-w1-w5'))}
  ${allModelsIndexEs(ctx)}<section class="catalog-help"><div><span class="section-overline">¿NECESITAS UNA LISTA COMPLETA?</span><h2>Genera tu lista según tus metros.</h2><p>El recomendador crea tu lista por zonas y te la envía en PDF.</p></div><a class="button button-dark" href="/es/recomendador">Usar el recomendador <span>↗</span></a></section></main>`;
}

const SPEC_ES = { Size: 'Medidas', Stack: 'Lastre', 'N.W/G.W': 'Peso neto/bruto', Weight: 'Peso', Color: 'Color' };
function productDetailEs(ctx, product) {
  const h = helpers(ctx); const { e } = h;
  if (!product) return notFoundEs(ctx);
  const specRows = (product.specifications || []).map((spec) => {
    const i = spec.indexOf(':');
    const label = i >= 0 ? spec.slice(0, i).trim() : 'Especificación';
    const value = i >= 0 ? spec.slice(i + 1).trim() : spec;
    return `<div class="spec-row"><dt>${e(SPEC_ES[label] || label)}</dt><dd>${e(value)}</dd></div>`;
  }).join('');
  const related = relatedEs(ctx, product, 4);
  const cards = customizationCardsEs(ctx);
  const videoSlug = product.category === 'Racks & Smith Machines' ? 'racks-smith-entrenamiento-funcional' : product.category === 'Lower Body Strength' || product.category === 'Strength Machines' ? 'maquinas-fuerza-pierna-gluteo' : 'catalogo-335-modelos-series-w1-w5';
  return `<main class="page-main"><div class="breadcrumbs"><a href="/es/">Inicio</a><span>/</span><a href="/es/productos">Productos</a><span>/</span><span>${e(product.model)}</span></div>
  <section class="product-detail"><div class="product-detail-image"><img src="${e(product.image || '/assets/illustrative-gym.png')}" alt="${e(nameEs(product))} modelo ${e(product.model)}" fetchpriority="high"><span>Imagen de catálogo · modelo ${e(product.model)}</span></div>
  <div class="product-detail-copy"><span class="section-overline">SERIE ${e(product.series)} · MODELO ${e(product.model)}</span><h1>${e(productSeoEs(product, nameEs(product)).h1)}</h1><h2 class="product-subtitle">${e(productSubtitleEs(product))}</h2><ul class="maker-strip"><li><strong>Directo de fábrica</strong><span>Precio de fabricante, sin intermediarios</span></li><li><strong>100% personalizable</strong><span>25 colores · 19 tapicerías · tu logo</span></li><li><strong>Marca propia / OEM</strong><span>Crea tu propia marca de equipos</span></li><li><strong>Precio por contenedor</strong><span>Distribuidor, mayorista y carga mixta</span></li></ul><p class="detail-description">${e(nameEs(product))} de la serie ${e(product.series)} de WDER, dentro de ${e(catLabel(product.category))}. Especificaciones y precio de referencia según catálogo; confirma encaje en tu sala y condiciones finales en tu consulta.</p>
  <div class="price-box"><span>Precio de referencia de catálogo</span><strong>${h.money(product.priceUsd)}</strong><small>En USD, según catálogo. Presupuesto, transporte e impuestos según destino, a confirmar.</small></div>
  <div class="detail-actions"><a class="button button-dark" href="/es/consulta?product=${encodeURIComponent(product.slug)}&sourcePage=${encodeURIComponent(`/es/productos/${product.slug}`)}">Pedir presupuesto <span>↗</span></a><a class="button button-quiet" href="${waText(`Hola WDER, quiero presupuesto del modelo ${product.model} para mi gimnasio.`)}" target="_blank" rel="noopener">WhatsApp</a>${h.addBtn(product, 'add-inquiry-btn-large')}</div>
  <p class="detail-disclaimer">Cantidad mínima, stock, validez del precio, transporte, plazo y personalización se confirman por pedido.</p></div></section>
  <section class="detail-data"><div><span class="section-overline">DETALLES DEL PRODUCTO</span><h2>Especificaciones del catálogo.</h2><dl class="spec-list">${specRows || '<div class="spec-row"><dt>Especificaciones</dt><dd>Por confirmar</dd></div>'}</dl></div>
  <div class="detail-side"><h3>Datos del proyecto</h3><div class="spec-row"><dt>Categoría</dt><dd>${e(catLabel(product.category))}</dd></div><div class="spec-row"><dt>Serie</dt><dd>${e(product.series)}</dd></div><div class="spec-row"><dt>Personalización</dt><dd>25 colores de chasis y 19 tapicerías con código</dd></div><div class="spec-row"><dt>Cantidad mínima</dt><dd>Por confirmar según pedido</dd></div></div></section>
  ${h.videoBlock(h.videoBySlug(videoSlug), 'Vídeo relacionado en español')}
  ${CUSTOM_STYLE_ES}<section class="custom-section" id="personalizacion"><span class="section-overline">PERSONALIZACIÓN DEL FABRICANTE</span><h2>Hecho a medida por el fabricante: colores, tapicería y logo para ${e(product.model)}.</h2><p class="custom-note">Pintura electrostática en 25 colores (indica el código al pedir) y piel de microfibra en 19 colores y texturas, resistente y fácil de limpiar. El color en pantalla puede variar; para un tono exacto de marca confirma con muestra física. Cantidad mínima y plazo de personalización: por confirmar. Ver la <a href="/es/personalizacion">guía completa de colores</a>.</p><h3>Colores de chasis (25)</h3><div class="custom-grid">${cards.frame}</div><h3>Tapicería de microfibra (19)</h3><div class="custom-grid">${cards.cushion}</div></section>
  ${related.length ? `<section class="related-products"><div class="section-heading"><div><span class="section-overline">MÁS DE LA SERIE ${e(product.series)}</span><h2>Modelos relacionados.</h2></div><a class="text-link" href="/es/productos?serie=${e(product.series)}">Ver la serie <span>↗</span></a></div><div class="product-grid">${related.map(h.productCard).join('')}</div></section>` : ''}
  ${h.ctaBand(`/es/productos/${product.slug}`)}</main>`;
}

function customizationEs(ctx) {
  const h = helpers(ctx);
  const cards = customizationCardsEs(ctx);
  return `<main class="page-main">${CUSTOM_STYLE_ES}<div class="breadcrumbs"><a href="/es/">Inicio</a><span>/</span><span>Personalización</span></div>
  <section class="page-intro"><span class="section-overline">PERSONALIZACIÓN</span><h1>Colores de chasis y tapicería con tu marca.</h1><p>Todo el catálogo WDER se puede personalizar: 25 colores de pintura electrostática y 19 tapicerías de microfibra. Indica el código de color junto a cada modelo en tu consulta.</p></section>
  ${h.videoBlock(h.videoBySlug('personalizacion-colores-chasis-tapiceria'))}
  <section class="custom-section"><h2>Colores de chasis (25)</h2><p class="custom-note">Pintura electrostática para brazo móvil y chasis principal. El negro arena (BS) es el acabado más pedido por compradores internacionales y el más fácil de mantener. Los colores se pueden igualar al sistema PANTONE; la pantalla puede variar, pide muestra física para un tono exacto.</p><div class="custom-grid">${cards.frame}</div></section>
  <section class="custom-section"><h2>Tapicería de microfibra (19)</h2><p class="custom-note">Piel de microfibra reforzada: resistente al desgaste, fácil de limpiar y con buena solidez del color. El negro clásico es el estándar; los marrones cálidos y colores de acento encajan en estudios boutique y salas con marca propia.</p><div class="custom-grid">${cards.cushion}</div></section>
  <figure class="blog-hero"><img src="/assets/blog-ai/es-custom-colors.webp" alt="Chasis en varios colores con tapicerías a juego (imagen ilustrativa generada)"><figcaption>Imagen ilustrativa generada de opciones de color.</figcaption></figure>
  ${h.ctaBand('/es/personalizacion')}</main>`;
}

function recommendEs(ctx) {
  const h = helpers(ctx);
  const focusOptions = [['balanced', 'Equilibrado cuerpo completo'], ['strength', 'Máquinas de fuerza'], ['lower', 'Pierna y glúteo'], ['functional', 'Funcional y poleas'], ['freeweights', 'Peso libre']]
    .map(([v, l]) => `<label class="recommend-check"><input type="checkbox" name="focus" value="${v}" ${v === 'balanced' ? 'checked' : ''}><span>${l}</span></label>`).join('');
  return `<main class="page-main recommend-page"><section class="page-intro"><div class="breadcrumbs"><a href="/es/">Inicio</a><span>/</span><span>Recomendador</span></div><span class="section-overline">RECOMENDADOR EN LÍNEA</span><h1>Cuéntanos tu espacio.<br>Recibe tu lista.</h1><p>Tipo de gimnasio, metros, enfoque y presupuesto: generamos al instante tu lista por zonas desde los 335 modelos del catálogo, con cantidades y precios de referencia, y te la enviamos en PDF a tu correo.</p></section>
  <section class="recommend-steps"><div><strong>1</strong><span>Describe tu gimnasio</span><p>Comercial, estudio, hotel o casa, y tus metros.</p></div><div><strong>2</strong><span>Ve tu lista al instante</span><p>Modelos reales por zona, con cantidades.</p></div><div><strong>3</strong><span>PDF en tu correo</span><p>La misma lista en PDF para compartir o cotizar.</p></div></section>
  ${h.videoBlock(h.videoBySlug('recomendador-equipamiento-por-metros'), 'Cómo funciona el recomendador')}
  <section class="inquiry-panel recommend-panel"><div class="inquiry-copy"><span class="section-overline">TUS REQUISITOS</span><h2>Crea mi lista.</h2><p>La lista se ajusta a tus metros, usuarios y presupuesto. Precios de referencia de catálogo en USD; presupuesto final, transporte y plazo a confirmar.</p><div class="contact-lines"><div><span>Correo</span><b>wderfitness@gmail.com</b></div><div><span>WhatsApp</span><b><a href="${WA}" target="_blank" rel="noopener">+86 136 1642 7825</a></b></div></div></div>
  <form class="inquiry-form recommend-form" data-form="recommend">
  <label>Tipo de gimnasio<select name="gymType" required><option value="home">Gimnasio en casa</option><option value="commercial" selected>Gimnasio comercial</option><option value="hotel">Hotel / alojamiento</option><option value="studio">Estudio de entrenamiento</option></select></label>
  <label>Superficie<span class="recommend-area"><input name="area" type="number" min="5" max="100000" step="1" required placeholder="Ej.: 300"><select name="areaUnit" aria-label="Unidad"><option value="m2" selected>m²</option><option value="ft2">ft²</option></select></span></label>
  <fieldset class="full-span recommend-focus"><legend>Enfoque principal (elige los que quieras)</legend><div class="recommend-checks">${focusOptions}</div></fieldset>
  <label>Usuarios / socios previstos<input name="users" type="number" min="0" max="10000" placeholder="Ej.: 300"></label>
  <label>Presupuesto (USD)<select name="budget"><option value="">Sin especificar</option><option value="under-5k">Menos de $5.000</option><option value="5k-15k">$5.000-$15.000</option><option value="15k-30k">$15.000-$30.000</option><option value="30k-60k">$30.000-$60.000</option><option value="60k-plus">Más de $60.000</option></select></label>
  <label>Serie preferida<select name="series"><option value="">Cualquiera (W1-W5)</option><option value="W1">Serie W1</option><option value="W2">Serie W2</option><option value="W3">Serie W3</option><option value="W4">Serie W4</option><option value="W5">Serie W5</option></select></label>
  <label>País<select name="country"><option value="">Selecciona tu país</option><option value="México">México</option><option value="Colombia">Colombia</option><option value="Chile">Chile</option><option value="Perú">Perú</option><option value="Argentina">Argentina</option><option value="Ecuador">Ecuador</option><option value="Bolivia">Bolivia</option><option value="Paraguay">Paraguay</option><option value="Uruguay">Uruguay</option><option value="Venezuela">Venezuela</option><option value="Guatemala">Guatemala</option><option value="República Dominicana">República Dominicana</option><option value="Panamá">Panamá</option><option value="Costa Rica">Costa Rica</option><option value="Honduras">Honduras</option><option value="El Salvador">El Salvador</option><option value="Nicaragua">Nicaragua</option><option value="Puerto Rico">Puerto Rico</option><option value="Otro país">Otro país</option></select></label><label>Ciudad / puerto<input name="city" maxlength="120" placeholder="Ej.: Lima · puerto Callao"></label>
  <label>Tu nombre<input name="name" autocomplete="name" maxlength="100" placeholder="Tu nombre"></label>
  <label>Correo para el PDF<input name="email" type="email" autocomplete="email" required maxlength="200" placeholder="nombre@empresa.com"></label>
  <label>WhatsApp (te enviamos la lista también por ahí)<input name="whatsapp" autocomplete="tel" maxlength="80" placeholder="Prefijo + número"></label>
  <label class="recommend-check recommend-custom"><input type="checkbox" name="customization" value="1"><span>Quiero personalización (colores de chasis y tapicería)</span></label>
  <label class="full-span">Notas (opcional)<textarea name="notes" rows="3" maxlength="1000" placeholder="Altura de techo, fecha de apertura, marcas que te gustan…"></textarea></label>
  <label class="recommend-honeypot" aria-hidden="true">Web<input name="website_url" tabindex="-1" autocomplete="off"></label>
  <button class="button button-dark full-span" type="submit">Generar mi lista de equipamiento <span>↗</span></button>
  <p class="form-response full-span" aria-live="polite"></p>
  <p class="form-hint full-span">Tu lista aparece aquí al instante y recibes el PDF por correo. Sin spam: un correo con tu lista y posible seguimiento de tu proyecto.</p>
  </form></section>
  <section class="recommend-result" data-recommend-result hidden></section>
  <section class="recommend-guide"><div class="section-heading"><div><span class="section-overline">GUÍA DE PLANIFICACIÓN</span><h2>Qué necesita cada espacio.</h2></div><a class="text-link" href="/es/blog/cuanto-cuesta-abrir-un-gimnasio-en-espana">Costes por tamaño <span>↗</span></a></div>
  <div class="table-wrap"><table class="recommend-table"><thead><tr><th>Espacio</th><th>Estaciones típicas</th><th>Nota</th></tr></thead><tbody>
  <tr><td>Casa 20-40 m²</td><td>Smith multifunción, polea funcional, banco regulable</td><td>Las estaciones multifunción ahorran metros.</td></tr>
  <tr><td>Hotel 50-120 m²</td><td>Polea funcional, prensa, pecho/espalda/hombro, bancos</td><td>Máquinas guiadas y silenciosas para huéspedes.</td></tr>
  <tr><td>Estudio 100-250 m²</td><td>2 racks, Smith, polea, hip thrust, hack squat, bancos</td><td>Duplica las estaciones con cola en clase.</td></tr>
  <tr><td>Comercial 300-500 m²</td><td>Smith y racks, 2 poleas, línea de fuerza, zona de pierna</td><td>Calcula 4-8 m² por estación con circulación.</td></tr>
  <tr><td>Comercial 700 m² o más</td><td>Racks, poleas y bancos duplicados; 3-5 modelos por grupo</td><td>Zonifica: racks, máquinas, pierna, peso libre.</td></tr>
  </tbody></table></div></section>
  <section class="recommend-faq"><span class="section-overline">PREGUNTAS</span><h2>Antes de generar tu lista.</h2>${h.faqList(ES_FAQS.slice(0, 4))}</section>
  ${h.ctaBand('/es/recomendador')}</main>`;
}

function blogListEs(ctx) {
  const h = helpers(ctx);
  return `<main class="page-main"><section class="page-intro"><div class="breadcrumbs"><a href="/es/">Inicio</a><span>/</span><span>Blog</span></div><span class="section-overline">BLOG WDER EN ESPAÑOL</span><h1>Decisiones de equipamiento con datos.</h1><p>Mercado fitness en Latinoamérica, costos de apertura, importación desde China y comparación de marcas. Cifras de mercado orientativas; confirma tu presupuesto por proyecto.</p></section>
  ${h.videoBlock(h.videoBySlug('mercado-fitness-espana-crecimiento'), 'Vídeo destacado del blog')}
  <div class="blog-grid">${ES_POSTS.map(h.blogCard).join('')}</div></main>`;
}

function blogTableEs(ctx, table) {
  const { e } = helpers(ctx);
  if (!table) return '';
  return `<div class="blog-table-wrap"><table class="blog-table">${table.caption ? `<caption>${e(table.caption)}</caption>` : ''}<thead><tr>${table.headers.map((x) => `<th>${e(x)}</th>`).join('')}</tr></thead><tbody>${table.rows.map((row) => `<tr>${row.map((cell) => `<td>${e(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

function blogPostEs(ctx, post) {
  const h = helpers(ctx); const { e } = h;
  if (!post) return notFoundEs(ctx);
  const related = ES_POSTS.filter((p) => p.slug !== post.slug);
  const body = post.sections.map((s, i) => `<section id="seccion-${i + 1}"><h2>${e(s.heading)}</h2>${s.paragraphs.map((p) => `<p>${e(p)}</p>`).join('')}${blogTableEs(ctx, s.table)}</section>`).join('');
  return `<main class="page-main"><div class="breadcrumbs"><a href="/es/">Inicio</a><span>/</span><a href="/es/blog">Blog</a><span>/</span><span>${e(post.title)}</span></div>
  <article><header class="page-intro"><span class="section-overline">${e(post.category)}</span><h1>${e(post.title)}</h1><p>${e(post.excerpt)}</p><span class="blog-meta">WDER Fitness Equipment · Publicado ${e(post.publishedAt)} · ${post.readingMinutes} min de lectura</span></header>
  <figure class="blog-hero"><img src="${e(post.heroImage)}" alt="${e(post.heroAlt)}"><figcaption>${e(post.heroAlt)}</figcaption></figure>
  ${h.videoBlock(h.videoBySlug(post.videoSlug), 'Vídeo de este tema en español')}
  <div class="blog-layout"><div class="blog-body"><div class="blog-answer"><strong>Respuesta breve:</strong> ${e(post.answerBox)}</div>
  <div class="blog-takeaways"><strong>Idea clave</strong><ul>${post.keyTakeaways.map((x) => `<li>${e(x)}</li>`).join('')}</ul></div>
  ${body}<section><h2>Preguntas frecuentes</h2>${h.faqList(post.faqs)}</section></div>
  <aside class="blog-sidebar"><nav class="blog-toc"><strong>En esta página</strong>${post.sections.map((s, i) => `<a href="#seccion-${i + 1}">${i + 1}. ${e(s.heading)}</a>`).join('')}</nav>
  <div class="sidebar-panel sidebar-cta"><span class="section-overline">CONSULTA</span><h3>¿Planeas un gimnasio o una importación?</h3><p>Envía tu plano, lista de modelos y ciudad de destino.</p><a class="button button-dark" href="/es/consulta?sourcePage=${encodeURIComponent(`/es/blog/${post.slug}`)}">Pedir presupuesto <span>↗</span></a></div>
  ${post.relatedLinks?.length ? `<nav class="blog-toc"><strong>Páginas relacionadas</strong>${post.relatedLinks.map((l) => `<a href="${e(l.href)}">${e(l.label)} ↗</a>`).join('')}</nav>` : ''}</aside></div></article>
  ${contentProductLinksEs(ctx, productsForContentEs(ctx, `${post.title} ${post.category} ${post.sections.map((x) => x.heading).join(' ')}`, 4), 'Equipamiento para esta guía.')}<section><h2>Más del blog</h2><div class="blog-grid">${related.map(h.blogCard).join('')}</div></section></main>`;
}

function videosEs(ctx) {
  const h = helpers(ctx);
  return `<main class="page-main"><section class="page-intro"><div class="breadcrumbs"><a href="/es/">Inicio</a><span>/</span><span>Vídeos</span></div><span class="section-overline">VÍDEOS EN ESPAÑOL</span><h1>Guías de compra en vídeo, en tu idioma.</h1><p>Alex explica costes, importación, marcas, personalización y cómo equipar cada zona. Cada vídeo tiene su página con transcripción completa en español.</p></section>
  <div class="home-video-grid count-6">${ES_VIDEOS.map(h.videoCard).join('')}</div></main>`;
}

function videoDetailEs(ctx, video) {
  const h = helpers(ctx); const { e } = h;
  if (!video) return notFoundEs(ctx);
  const points = video.keyPoints.map((p, i) => `<li><span>0${i + 1}</span>${e(p)}</li>`).join('');
  return `<main class="page-main video-detail-page"><div class="breadcrumbs"><a href="/es/">Inicio</a><span>/</span><a href="/es/videos">Vídeos</a><span>/</span><span>${e(video.title)}</span></div>
  <section class="video-detail-heading"><span class="section-overline">VÍDEO WDER EN ESPAÑOL</span><h1>${e(video.title)}</h1><p>${e(video.summary)}</p></section>
  <section class="video-detail-media"><video class="video-player" controls playsinline preload="none" poster="/assets/blog-ai/${e(video.poster)}" src="/uploads/videos/${e(video.file)}">Tu navegador no admite vídeo HTML.</video></section>
  <div class="video-reading-grid"><div class="video-main-copy">
  <section class="article-section"><span class="section-overline">IDEAS CLAVE</span><h2>Qué cubre esta guía.</h2><ul class="takeaway-list">${points}</ul></section>
  <section class="article-section"><span class="section-overline">TRANSCRIPCIÓN EN ESPAÑOL</span><h2>Lee el texto completo.</h2><div class="transcript-box"><p>${e(video.transcript)}</p></div></section>
  <section class="article-section"><span class="section-overline">PREGUNTAS DE COMPRADORES</span><h2>Respuestas claras.</h2>${h.faqList(video.faqs)}</section></div>
  <aside class="video-sidebar"><div class="sidebar-panel"><span class="section-overline">PÁGINA RELACIONADA</span><h3>${e(video.relatedLabel)}</h3><a class="text-link" href="${e(video.related)}">Ir a la página <span>↗</span></a></div>
  <div class="sidebar-panel sidebar-cta"><span class="section-overline">CONSULTA</span><h3>Pide tu presupuesto en español.</h3><p>Ciudad, metros y lista de modelos.</p><a class="button button-dark" href="/es/consulta?sourcePage=${encodeURIComponent(`/es/videos/${video.slug}`)}">Pedir presupuesto <span>↗</span></a></div></aside></div>
  ${contentProductLinksEs(ctx, productsForContentEs(ctx, `${video.title} ${video.summary || ''}`, 4), 'Modelos de esta guía.')}${inquiryFormEs(ctx, { sourcePage: `/es/videos/${video.slug}` })}</main>`;
}

const SOLUTIONS_ES = {
  '': { title: 'Soluciones por tipo de proyecto', intro: 'Cada formato compra una lista distinta. Elige tu proyecto y parte de una mezcla probada de estaciones, luego ajusta con el recomendador.' },
  'gimnasios-comerciales': { title: 'Gimnasios comerciales y clubes', intro: 'De 300 a 1.000 m² o más: racks y Smith duplicados, línea de fuerza completa, zona de pierna-glúteo y poleas suficientes para la hora punta.', points: ['300 m²: 1 Smith multifunción, 1 rack, 8-10 máquinas de fuerza y mancuernas hasta 40 kg.', '500 m²: 2 racks y Smith, 10-14 máquinas, zona de pierna completa y mancuernas hasta 50 kg.', '1.000 m²: 4-6 racks, 18-26 máquinas y zona funcional dedicada.'] },
  'estudios': { title: 'Estudios boutique y entrenamiento personal', intro: 'En 100-250 m² gana la estación multifunción y un diseño con tus colores que se fotografíe bien para captar en redes.', points: ['Smith multifunción y polea funcional como base.', 'Hip thrust y hack squat para el público de glúteo.', 'Colores de marca en chasis y tapicería desde la primera lista.'] },
  'importadores': { title: 'Importadores y distribuidores', intro: 'Series completas W1-W5, marca propia, colores por código y embalaje de exportación para contenedores mixtos.', points: ['335 modelos para construir tu gama por precio y zona.', 'Personalización de colores y marca según cantidad.', 'Lista de bultos, pesos y medidas para tu agente de aduanas.'] },
  'hoteles': { title: 'Hoteles y proyectos de alojamiento', intro: 'Máquinas guiadas, silenciosas y de bajo mantenimiento para huéspedes que entrenan sin supervisión.', points: ['50 m²: Smith multifunción o polea, mancuernas hasta 30 kg y banco regulable.', '100 m²: añade pecho, jalón y pierna guiados.', '200 m²: rincón de fuerza completo con prensa de piernas.'] },
};
function solutionsEs(ctx, slug) {
  const h = helpers(ctx); const { e } = h;
  const sol = SOLUTIONS_ES[slug || ''];
  if (!sol) return notFoundEs(ctx);
  const cards = Object.entries(SOLUTIONS_ES).filter(([k]) => k).map(([k, s]) => `<article class="solution-card"><h3><a href="/es/soluciones/${k}">${e(s.title)}</a></h3><p>${e(s.intro)}</p><a class="text-link" href="/es/soluciones/${k}">Ver solución <span>↗</span></a></article>`).join('');
  return `<main class="page-main"><section class="page-intro"><div class="breadcrumbs"><a href="/es/">Inicio</a><span>/</span><a href="/es/soluciones">Soluciones</a>${slug ? `<span>/</span><span>${e(sol.title)}</span>` : ''}</div><span class="section-overline">SOLUCIONES WDER</span><h1>${e(sol.title)}.</h1><p>${e(sol.intro)}</p></section>
  ${h.videoBlock(h.videoBySlug('soluciones-gimnasios-estudios-importadores'))}
  ${sol.points ? `<section class="section"><span class="section-overline">PUNTO DE PARTIDA</span><h2>Mezcla orientativa por tamaño.</h2><ul class="takeaway-list">${sol.points.map((p, i) => `<li><span>0${i + 1}</span>${e(p)}</li>`).join('')}</ul><p class="custom-note">Cantidades orientativas de planificación; la lista final se confirma con tu plano, altura libre y acceso de entrega.</p></section>` : `<div class="solution-grid">${cards}</div>`}
  <section class="section"><div class="section-heading"><div><span class="section-overline">DEL CATÁLOGO</span><h2>Modelos para empezar.</h2></div><a class="text-link" href="/es/productos">Ver catálogo <span>↗</span></a></div><div class="product-grid">${ctx.data.products.slice(0, 8).map(h.productCard).join('')}</div></section>
  ${h.ctaBand(slug ? `/es/soluciones/${slug}` : '/es/soluciones')}</main>`;
}

function aboutEs(ctx) {
  const h = helpers(ctx);
  return `<main class="page-main"><section class="page-intro"><div class="breadcrumbs"><a href="/es/">Inicio</a><span>/</span><span>Sobre WDER</span></div><span class="section-overline">SOBRE WDER</span><h1>Fabricante de equipamiento profesional de fuerza.</h1><p>WDER suministra máquinas de fuerza, racks, equipamiento de pierna y peso libre a gimnasios, estudios, hoteles, importadores y marcas propias. En español, para distribuidores y gimnasios de Latinoamérica.</p></section>
  <figure class="blog-hero"><img src="/assets/blog-ai/es-alex-warehouse.webp" alt="Alex en el almacén de exportación de WDER (imagen ilustrativa generada)"><figcaption>Imagen ilustrativa generada.</figcaption></figure>
  ${h.videoBlock(h.videoBySlug('sobre-wder-fabricante'))}
  <section class="section"><div class="home-company-metrics"><div><strong>335</strong><span>Modelos de catálogo</span></div><div><strong>W1-W5</strong><span>Series de equipamiento</span></div><div><strong>25 + 19</strong><span>Colores de chasis y tapicerías</span></div></div>
  <p>La base de fabricación está en Ningjin, Dezhou, Shandong (China), según el perfil publicado de la empresa, con servicio OEM/ODM, inspección de calidad y embalaje de exportación. En esta web mostramos especificaciones y precios de referencia del catálogo; lo no publicado —cantidad mínima, stock, plazo, garantía— se confirma por pedido, sin inventar datos.</p>
  <p>Atención en español: correo <a href="mailto:wderfitness@gmail.com">wderfitness@gmail.com</a> y WhatsApp <a href="${WA}" target="_blank" rel="noopener">+86 136 1642 7825</a>.</p></section>
  <section class="section"><span class="section-overline">PREGUNTAS</span><h2>Antes de escribirnos.</h2>${h.faqList(ES_FAQS.slice(0, 4))}</section>
  ${h.ctaBand('/es/sobre-wder')}</main>`;
}

function faqEs(ctx) {
  const h = helpers(ctx);
  return `<main class="page-main"><section class="page-intro"><div class="breadcrumbs"><a href="/es/">Inicio</a><span>/</span><span>Preguntas frecuentes</span></div><span class="section-overline">PREGUNTAS FRECUENTES</span><h1>Respuestas claras para compradores.</h1><p>Precios, personalización, importación a Latinoamérica, plazos y cómo pedir presupuesto en español.</p></section>
  ${h.videoBlock(h.videoBySlug('preguntas-frecuentes-compradores'))}
  ${h.faqList(ES_FAQS)}
  ${inquiryFormEs(ctx, { sourcePage: '/es/preguntas-frecuentes' })}</main>`;
}

function inquiryEs(ctx, url) {
  const h = helpers(ctx);
  const slug = url.searchParams.get('product') || '';
  const product = ctx.data.products.find((p) => p.slug === slug);
  return `<main class="page-main"><section class="page-intro inquiry-intro"><div class="breadcrumbs"><a href="/es/">Inicio</a><span>/</span><span>Consulta</span></div><span class="section-overline">CONTACTO WDER EN ESPAÑOL</span><h1>Pide tu presupuesto de proyecto.</h1><p>Empresa, ciudad de destino, modelos y cantidades. Te respondemos con presupuesto y siguientes pasos.</p></section>
  ${h.videoBlock(h.videoBySlug('recomendador-equipamiento-por-metros'), 'Antes de escribir: genera tu lista en 1 minuto')}
  ${inquiryFormEs(ctx, { productId: product?.id || '', sourcePage: url.searchParams.get('sourcePage') || '/es/consulta' })}</main>`;
}

function notFoundEs(ctx) {
  const h = helpers(ctx);
  return `<main class="page-main"><section class="page-intro"><span class="section-overline">404 · PÁGINA NO ENCONTRADA</span><h1>Página no encontrada.</h1><p>La página que buscas no existe en la versión en español. Explora el catálogo de 335 modelos, genera tu lista por metros o escríbenos por WhatsApp.</p><p><a class="button button-dark" href="/es/productos">Ver productos <span>↗</span></a> <a class="button button-quiet" href="/es/recomendador">Generar mi lista</a> <a class="button button-quiet" href="/es/blog">Blog en español</a> <a class="button button-quiet" href="${waText('Hola WDER, quiero un presupuesto de equipamiento.')}" target="_blank" rel="noopener">WhatsApp WDER</a></p></section>
  ${h.videoBlock(h.videoBySlug('bienvenido-wder-equipamiento-gimnasios'))}</main>`;
}

function renderEs(pathname, url, ctx) {
  const seg = pathname.split('/').filter(Boolean); // ['es', ...]
  const rest = seg.slice(1);
  if (rest.length === 0) return homeEs(ctx);
  if (rest[0] === 'productos' && !rest[1]) return productsEs(ctx, url);
  if (rest[0] === 'productos' && rest[1]) return productDetailEs(ctx, ctx.data.products.find((p) => p.slug === rest[1]));
  if (rest[0] === 'personalizacion') return customizationEs(ctx);
  if (rest[0] === 'recomendador') return recommendEs(ctx);
  if (rest[0] === 'consulta' || rest[0] === 'contacto') return inquiryEs(ctx, url);
  if (rest[0] === 'blog' && !rest[1]) return blogListEs(ctx);
  if (rest[0] === 'blog' && rest[1]) return blogPostEs(ctx, ES_POSTS.find((p) => p.slug === rest[1]));
  if (rest[0] === 'videos' && !rest[1]) return videosEs(ctx);
  if (rest[0] === 'videos' && rest[1]) return videoDetailEs(ctx, ES_VIDEOS.find((v) => v.slug === rest[1]));
  if (rest[0] === 'soluciones') return solutionsEs(ctx, rest[1] || '');
  if (rest[0] === 'sobre-wder') return aboutEs(ctx);
  if (rest[0] === 'preguntas-frecuentes') return faqEs(ctx);
  return notFoundEs(ctx);
}

function seoEs(pathname, ctx) {
  const site = ctx.siteUrl();
  const org = { '@context': 'https://schema.org', '@type': 'Organization', name: 'WDER Fitness Equipment', url: `${site}/es/`, inLanguage: 'es', email: 'wderfitness@gmail.com', contactPoint: { '@type': 'ContactPoint', contactType: 'sales', telephone: '+86 136 1642 7825', availableLanguage: ['es', 'en'] } };
  const schema = [org];
  let title = 'Equipamiento para gimnasios en Latinoamérica | WDER';
  let description = '335 modelos de fuerza para distribuidores y gimnasios en México, Colombia, Chile, Perú y Argentina. Contenedor, marca propia, USD y WhatsApp.';
  let image = '/assets/blog-ai/es-latam-hero.webp';
  let ogType = 'website';
  const seg = pathname.split('/').filter(Boolean);
  const rest = seg.slice(1);
  const faqSchema = (faqs) => ({ '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: 'es', mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })) });
  if (rest[0] === 'productos' && rest[1]) {
    const p = ctx.data.products.find((x) => x.slug === rest[1]);
    if (p) {
      const generated = productSeoEs(p, nameEs(p));
      title = generated.title;
      description = generated.description;
      image = p.image || image;
      schema.push({ '@context': 'https://schema.org', '@type': 'Product', name: `${nameEs(p)} ${p.model}`, sku: p.model, category: catLabel(p.category), inLanguage: 'es', brand: { '@type': 'Brand', name: 'WDER Fitness Equipment' }, image: p.image ? `${site}${p.image}` : undefined, offers: { '@type': 'Offer', url: `${site}/es/productos/${p.slug}`, priceCurrency: 'USD', price: Number(p.priceUsd || 0), itemCondition: 'https://schema.org/NewCondition', seller: { '@type': 'Organization', name: 'WDER Fitness Equipment' } } });
    }
  } else if (rest[0] === 'productos') {
    title = 'Catálogo de equipamiento profesional: 335 modelos | WDER';
    description = 'Catálogo WDER en español: máquinas de fuerza, racks y Smith, pierna y glúteo, bancos y peso libre en las series W1-W5, con precios de referencia en USD.';
  } else if (rest[0] === 'personalizacion') {
    title = 'Personalización: 25 colores de chasis y 19 tapicerías | WDER';
    description = 'Personaliza tu equipamiento WDER con 25 colores de pintura electrostática y 19 tapicerías de microfibra, con códigos de pedido para tu marca.';
    image = '/assets/blog-ai/es-custom-colors.webp';
  } else if (rest[0] === 'recomendador') {
    title = 'Recomendador de equipamiento por metros cuadrados | WDER';
    description = 'Genera tu lista de equipamiento por zonas según tipo de gimnasio, metros y presupuesto, con PDF a tu correo. En español, para Latinoamérica.';
    schema.push({ '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Recomendador WDER', url: `${site}/es/recomendador`, inLanguage: 'es', applicationCategory: 'BusinessApplication', operatingSystem: 'Web', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } });
    schema.push(faqSchema(ES_FAQS.slice(0, 4)));
  } else if (rest[0] === 'blog' && rest[1]) {
    const post = ES_POSTS.find((p) => p.slug === rest[1]);
    if (post) {
      title = `${post.title} | WDER`;
      description = post.excerpt;
      image = post.heroImage;
      ogType = 'article';
      schema.push({ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.title, description: post.excerpt, inLanguage: 'es', image: `${site}${post.heroImage}`, datePublished: post.publishedAt, dateModified: post.updatedAt, author: { '@type': 'Organization', name: 'WDER Fitness Equipment', url: site }, mainEntityOfPage: `${site}/es/blog/${post.slug}`, articleSection: post.category });
      schema.push(faqSchema(post.faqs));
    }
  } else if (rest[0] === 'blog') {
    title = 'Blog de equipamiento para gimnasios en español | WDER';
    description = 'Mercado fitness en Latinoamérica, costos de apertura, importación desde China y marcas premium frente a OEM, con datos y vídeos en español.';
    schema.push({ '@context': 'https://schema.org', '@type': 'Blog', name: 'Blog WDER en español', url: `${site}/es/blog`, inLanguage: 'es', blogPost: ES_POSTS.map((p) => ({ '@type': 'BlogPosting', headline: p.title, url: `${site}/es/blog/${p.slug}`, datePublished: p.publishedAt })) });
  } else if (rest[0] === 'videos' && rest[1]) {
    const v = ES_VIDEOS.find((x) => x.slug === rest[1]);
    if (v) {
      title = `${v.title} | Vídeo WDER`;
      description = v.summary;
      image = `/assets/blog-ai/${v.poster}`;
      ogType = 'video.other';
      schema.push({ '@context': 'https://schema.org', '@type': 'VideoObject', name: v.title, description: v.summary, transcript: v.transcript, inLanguage: 'es', contentUrl: `${site}/uploads/videos/${v.file}`, thumbnailUrl: `${site}/assets/blog-ai/${v.poster}`, uploadDate: '2027-01-01' });
      schema.push(faqSchema(v.faqs));
    }
  } else if (rest[0] === 'videos') {
    title = 'Vídeos de equipamiento para gimnasios en español | WDER';
    description = 'Guías en vídeo en español con Alex: costes de apertura, importación, marcas, personalización y equipamiento por zona.';
  } else if (rest[0] === 'soluciones') {
    const sol = SOLUTIONS_ES[rest[1] || ''];
    title = `${sol ? sol.title : 'Soluciones'} | WDER en español`;
    description = sol ? sol.intro : description;
  } else if (rest[0] === 'sobre-wder') {
    title = 'Sobre WDER: fabricante de equipamiento profesional | WDER';
    description = 'WDER fabrica equipamiento profesional de fuerza: 335 modelos, series W1-W5, personalización de colores y atención en español para Latinoamérica.';
    schema.push({ '@context': 'https://schema.org', '@type': 'AboutPage', name: 'Sobre WDER', url: `${site}/es/sobre-wder`, inLanguage: 'es' });
  } else if (rest[0] === 'preguntas-frecuentes') {
    title = 'Preguntas frecuentes de compradores | WDER en español';
    description = 'Precios de catálogo, personalización, importación a Latinoamérica, plazos y presupuesto en español.';
    schema.push(faqSchema(ES_FAQS));
  } else if (rest[0] === 'consulta' || rest[0] === 'contacto') {
    title = 'Pedir presupuesto de equipamiento | WDER en español';
    description = 'Envía tu proyecto en español: ciudad de destino, metros, modelos y cantidades. Respuesta con presupuesto confirmado.';
  }
  return { title: clampTitle(title), description: clampDescription(description), schema, image, ogType };
}

// hreflang counterparts: only return a URL when a true equivalent page
// exists in the other language (audit S2). Null = omit that alternate.
const SOLUTION_PAIRS = {
  'commercial-gyms': 'gimnasios-comerciales',
  'training-studios': 'estudios',
  'importers-distributors': 'importadores',
  'hospitality-projects': 'hoteles',
};
const STATIC_PAIRS = {
  '/': '/es/',
  '/products': '/es/productos',
  '/customization': '/es/personalizacion',
  '/recommend': '/es/recomendador',
  '/inquiry': '/es/consulta',
  '/blog': '/es/blog',
  '/videos': '/es/videos',
  '/solutions': '/es/soluciones',
  '/about': '/es/sobre-wder',
  '/faq': '/es/preguntas-frecuentes',
};
function esCounterpart(enPath) {
  if (STATIC_PAIRS[enPath]) return STATIC_PAIRS[enPath];
  const seg = enPath.split('/').filter(Boolean);
  if (seg[0] === 'products' && seg[1] && seg.length === 2) return `/es/productos/${seg[1]}`;
  if (seg[0] === 'solutions' && SOLUTION_PAIRS[seg[1]]) return `/es/soluciones/${SOLUTION_PAIRS[seg[1]]}`;
  return null;
}
function enCounterpart(pathname) {
  const seg = pathname.split('/').filter(Boolean);
  const rest = seg.slice(1);
  if (!rest.length) return '/';
  for (const [en, es] of Object.entries(STATIC_PAIRS)) if (es === pathname) return en;
  if (rest[0] === 'productos' && rest[1] && rest.length === 2) return `/products/${rest[1]}`;
  if (rest[0] === 'soluciones' && rest[1]) {
    const en = Object.keys(SOLUTION_PAIRS).find((k) => SOLUTION_PAIRS[k] === rest[1]);
    return en ? `/solutions/${en}` : null;
  }
  if (rest[0] === 'contacto') return '/contact';
  return null;
}
function isValidEs(pathname, ctx) {
  const seg = pathname.split('/').filter(Boolean);
  const rest = seg.slice(1);
  if (!rest.length) return true;
  if (rest[0] === 'productos') return rest.length === 1 || (rest.length === 2 && ctx.data.products.some((p) => p.slug === rest[1]));
  if (rest[0] === 'blog') return rest.length === 1 || (rest.length === 2 && ES_POSTS.some((p) => p.slug === rest[1]));
  if (rest[0] === 'videos') return rest.length === 1 || (rest.length === 2 && ES_VIDEOS.some((v) => v.slug === rest[1]));
  if (rest[0] === 'soluciones') return rest.length === 1 || (rest.length === 2 && Boolean(SOLUTIONS_ES[rest[1]]));
  return rest.length === 1 && ['personalizacion', 'recomendador', 'consulta', 'contacto', 'sobre-wder', 'preguntas-frecuentes'].includes(rest[0]);
}

const ES_STATIC_ROUTES = ['/es/', '/es/productos', '/es/personalizacion', '/es/recomendador', '/es/consulta', '/es/blog', '/es/videos', '/es/soluciones', '/es/soluciones/gimnasios-comerciales', '/es/soluciones/estudios', '/es/soluciones/importadores', '/es/soluciones/hoteles', '/es/sobre-wder', '/es/preguntas-frecuentes'];

module.exports = { ES_VIDEOS, ES_POSTS, ES_FAQS, ES_STATIC_ROUTES, renderEs, seoEs, enCounterpart, esCounterpart, isValidEs, notFoundEs, nameEs, catLabel };
