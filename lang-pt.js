// Portuguese (pt-BR) site for lifefitnesssupply.com — original Brazilian
// Portuguese content for Brazil buyers (Abner 2027-01-01/02: English targets
// USA, Spanish targets South America/LatAm, Portuguese targets Brazil, the
// largest South American market). Not a translation of the English or Spanish
// pages: topics, keywords, ports, taxes and market notes are written for
// Brazil. Product data reuses the 335-model catalog.
const PT_VIDEOS = require('./pt-videos.json');
const { productSeoPt, productSubtitlePt, clampTitle, clampDescription } = require('./product-seo.js');

const WA = 'https://wa.me/8613616427825';
const waText = (t) => `${WA}?text=${encodeURIComponent(t)}`;

// GSC 2027-01-02: schema.org datetime values (uploadDate, datePublished,
// dateModified) must be full ISO 8601 with a timezone. Date-only values get
// 10:00 Asia/Shanghai on their real publish date; values that already carry
// a timezone are re-expressed in +08:00, preserving the instant.
const isoDateTime = (value) => {
  if (!value) return value;
  const s = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return `${s}T10:00:00+08:00`;
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(s)) return `${s.length === 16 ? `${s}:00` : s}+08:00`;
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return s;
  return `${new Date(d.getTime() + 8 * 3600 * 1000).toISOString().slice(0, 19)}+08:00`;
};

const CATEGORIES = {
  musculacao: { en: 'Strength Machines', label: 'Máquinas de musculação', desc: 'Supino, remada, puxada, ombro e braços: a linha guiada e articulada que enche o salão.' },
  racks: { en: 'Racks & Smith Machines', label: 'Racks e Smith', desc: 'Power racks, meias gaiolas e Smith multifuncional para agachamento, supino e treino funcional.' },
  pernas: { en: 'Lower Body Strength', label: 'Pernas e glúteos', desc: 'Leg press, hack squat, elevação pélvica e máquinas de membros inferiores: a área mais disputada hoje.' },
  bancos: { en: 'Benches & Free Weights', label: 'Bancos e peso livre', desc: 'Bancos reguláveis e estações de peso livre para completar cada área.' },
  acessorios: { en: 'Strength & Accessories', label: 'Força e acessórios', desc: 'Polias, estações multifuncionais e acessórios que multiplicam o uso de cada metro.' },
};
const catKeyByEn = Object.fromEntries(Object.entries(CATEGORIES).map(([k, v]) => [v.en, k]));
const catLabel = (en) => (CATEGORIES[catKeyByEn[en]] || {}).label || en;

// Catalog names are English; translate the recurring equipment terms so cards
// and detail pages read naturally in Brazilian Portuguese. Model codes stay.
const NAME_TERMS = [
  [/Multi[- ]?Functional Smith/i, 'Smith multifuncional'], [/Functional Trainer/i, 'Cross over funcional'],
  [/Smith Machine/i, 'Máquina Smith'], [/Power Rack/i, 'Power rack'], [/Half Rack/i, 'Meia gaiola'],
  [/Squat Rack/i, 'Rack de agachamento'], [/Leg Press/i, 'Leg press'], [/Hack Squat/i, 'Hack squat'],
  [/Hip Thrust/i, 'Elevação pélvica (hip thrust)'], [/Belt Squat/i, 'Belt squat'], [/Pendulum Squat/i, 'Agachamento pendular'],
  [/Chest Press/i, 'Supino máquina'], [/Incline Chest/i, 'Supino inclinado'], [/Shoulder Press/i, 'Desenvolvimento de ombro'],
  [/Lat Pulldown/i, 'Puxada alta'], [/Seated Row/i, 'Remada sentada'], [/Iso[- ]?Lateral Row/i, 'Remada articulada'],
  [/Pec Fly/i, 'Voador (pec fly)'], [/Pec Deck/i, 'Voador'], [/Leg Extension/i, 'Cadeira extensora'],
  [/Leg Curl/i, 'Mesa flexora'], [/Calf Raise/i, 'Panturrilha'], [/Biceps Curl/i, 'Rosca bíceps'],
  [/Triceps/i, 'Tríceps'], [/Abdominal/i, 'Abdominal'], [/Adjustable Bench/i, 'Banco regulável'],
  [/Flat Bench/i, 'Banco reto'], [/Incline Bench/i, 'Banco inclinado'], [/Bench/i, 'Banco'],
  [/Dumbbell Rack/i, 'Suporte de halteres'], [/Plate Tree/i, 'Suporte de anilhas'], [/Cable/i, 'Polia'],
  [/High Row/i, 'Remada alta'], [/Low Row/i, 'Remada baixa'], [/Pull ?Up/i, 'Barra fixa'],
  [/Glute/i, 'Glúteo'], [/Inner\/Outer Thigh/i, 'Adutora/abdutora'], [/Multi[- ]?Station/i, 'Estação multifuncional'],
  [/Plate Loaded/i, 'articulada'], [/Selectorized/i, 'com bateria de pesos'], [/Machine/i, 'máquina'],
];
function namePt(product) {
  let name = product.name || '';
  for (const [re, pt] of NAME_TERMS) name = name.replace(re, pt);
  return name;
}

const FRAME_PT = {
  TSB: 'Titânio tempestade', SLG: 'Cinza prateado', BG: 'Cinza bicicleta', LLB: 'Preto laser', BW: 'Preto enrugado',
  BS: 'Preto areia', BPL: 'Preto pérola', DL: 'Preto brilhante', GD: 'Dourado', SGO: 'Cinza prateado martelado',
  WL: 'Branco brilhante', DGR: 'Verde sonho', VL: 'Violeta', DBL: 'Azul safira', SBL: 'Azul galvanizado',
  LY: 'Amarelo', GFL: 'Verde fluorescente', AGR: 'Verde maçã', HSO: 'Laranja', GR: 'Vermelho vivo',
  SR: 'Vermelho galvanizado', TBL: 'Azul Tiffany', MB: 'Preto fosco', BFS: 'Preto prata brilhante', SMF: 'Prata estrelado',
};
const CUSHION_PT = [
  'Preto lichia grande', 'Preto nódulos', 'Preto pele de elefante', 'Preto linhas finas', 'Preto lichia pequena',
  'Preto tecido', 'Preto covinhas', 'Vermelho pele de elefante', 'Bordô pele de elefante', 'Amarelo-marrom pele de elefante',
  'Amarelo-marrom lichia pequena', 'Marrom pele de elefante', 'Marrom nódulos', 'Laranja linhas finas', 'Amarelo linhas finas',
  'Rosa linhas finas', 'Verde linhas finas', 'Azul pele de elefante', 'Cinza pele de elefante',
];

const PT_FAQS = [
  { question: 'A WDER vende para academias pequenas e studios boutique?', answer: 'Sim. O catálogo de 335 modelos atende de studios de 100 m² a grandes redes e importadores. A quantidade mínima depende do modelo e da personalização, e é confirmada no orçamento da sua lista.' },
  { question: 'Os preços do site são o preço final no Brasil?', answer: 'Não. São preços de referência de catálogo em USD. O orçamento final é confirmado com quantidades, cores, embalagem, frete e destino. Some o frete até seu porto (Santos, Paranaguá, Itajaí, Rio de Janeiro…), o desembaraço e os impostos de importação (imposto de importação, contribuições federais e ICMS do seu estado).' },
  { question: 'Posso personalizar cores e colocar minha marca?', answer: 'Você pode escolher 25 cores de estrutura com pintura eletrostática e 19 estofados de couro de microfibra, informando o código de cada cor junto ao modelo. Marca própria e logotipo podem ser discutidos conforme a quantidade; confirme no orçamento.' },
  { question: 'Quanto tempo leva a entrega até o Brasil?', answer: 'O prazo depende de produção, personalização, frete marítimo e desembaraço no porto de destino. Fechamos por escrito com o pedido confirmado; não publicamos prazos genéricos porque variam por projeto e por porto.' },
  { question: 'Que garantia e peças de reposição acompanham o equipamento?', answer: 'A cobertura é confirmada por modelo e pedido. Recomendamos pedir peças de desgaste habituais (cabos, polias, estofados) no mesmo embarque para evitar paradas e importação avulsa depois.' },
  { question: 'Como peço orçamento em português?', answer: 'Use o formulário de orçamento, o recomendador online, o e-mail wderfitness@gmail.com ou o WhatsApp +86 136 1642 7825. Envie cidade e estado, porto de destino, metragem do salão, modelos e quantidades para uma resposta rápida.' },
  { question: 'Posso misturar modelos e séries num contêiner?', answer: 'Sim, misturar modelos das séries W1 a W5 no mesmo embarque é comum. Ao fechar a lista, confirmamos volume, peso e embalagem de exportação para montar bem o contêiner misto.' },
  { question: 'O recomendador online substitui o orçamento?', answer: 'Não. Ele gera uma lista de planejamento por áreas, com preços de referência, e envia em PDF para o seu e-mail. Depois você ajusta modelos e quantidades e confirmamos o orçamento final.' },
];

const PT_POSTS = [
  {
    slug: 'mercado-fitness-brasil-2026-62-mil-academias',
    title: 'Mercado fitness no Brasil em 2026: 62 mil academias, redes em expansão e onde investir',
    category: 'Notícias do setor',
    excerpt: 'O Brasil quase triplicou o número de centros de atividade física em dez anos e as grandes redes seguem abrindo unidades em ritmo recorde. Dados recentes e leitura prática para donos de academia, distribuidores e importadores.',
    heroImage: '/assets/blog-ai/pt-hero-academia.webp',
    heroAlt: 'Academia comercial de musculação em São Paulo no horário de pico (imagem ilustrativa gerada)',
    readingMinutes: 6, publishedAt: '2027-01-02', updatedAt: '2027-01-02', videoSlug: 'mercado-fitness-brasil-62-mil-academias',
    answerBox: 'O Brasil saltou de 22.581 centros de atividade física em 2015 para 62.718 em 2025, segundo o Panorama Setorial Fitness Brasil (4ª edição, dados de 2025), com cerca de 15 milhões de alunos. A maior rede do país, o Grupo Smart Fit, fechou 2025 com 984 unidades no Brasil, após adicionar 161 no ano, conforme comunicado oficial da companhia de 7 de janeiro de 2026. Para quem abre, reforma ou distribui equipamento, a leitura é clara: a concorrência subiu o padrão, e a área de musculação — sobretudo pernas e glúteos — decide a matrícula e a retenção.',
    keyTakeaways: [
      '62.718 centros ativos em 2025, quase o triplo de 2015 (Panorama Setorial Fitness Brasil).',
      'Cerca de 15 milhões de alunos e penetração ainda baixa: espaço para crescer fora das capitais.',
      'Redes low cost expandem rápido (Smart Fit: +161 unidades no Brasil em 2025) e pressionam o independente.',
      'Musculação bem equipada virou argumento de venda: duplicar estação de pico retém mais que variar modelo exótico.',
    ],
    sections: [
      { heading: 'Um mercado que quase triplicou em dez anos', paragraphs: [
        'Os números do Panorama Setorial Fitness Brasil, divulgados a partir de registros oficiais e bases governamentais, mostram uma expansão rara no varejo brasileiro: de 22.581 centros de atividade física com CNPJ ativo em 2015 para 62.718 em julho de 2025, alta de cerca de 178% na década. O estudo aponta ainda mais de 1,27 milhão de profissionais registrados nos conselhos federais ligados ao setor e uma estrutura dominada por pequenos operadores: a maioria tem uma única unidade e equipe enxuta.',
        'Do lado das redes, o ritmo é outro. Em comunicado oficial de 7 de janeiro de 2026, o Grupo Smart Fit informou ter adicionado 341 clubes em 2025 em todos os países, recorde histórico, dos quais 161 no Brasil, fechando o ano com 984 unidades brasileiras e 2.084 no total. É esse contraste — milhares de independentes de um lado, redes capitalizadas do outro — que define a compra de equipamento no Brasil hoje.',
      ], table: { caption: 'Tabela 1. Indicadores recentes do fitness no Brasil (fontes setoriais e oficiais publicadas em 2025-2026; cifras orientativas)', headers: ['Indicador', 'Dado recente', 'Leitura para o comprador'], rows: [
        ['Centros de atividade física', '62.718 em 2025 (22.581 em 2015)', 'Demanda ampla, concorrência local intensa'],
        ['Alunos', '≈15 milhões', 'Base grande, penetração ainda baixa'],
        ['Maior rede (Smart Fit, Brasil)', '984 unidades no fim de 2025, +161 no ano', 'Padrão de equipamento subindo'],
        ['Estrutura do setor', 'Maioria de unidade única, equipe pequena', 'Compra eficiente por m² decide a margem'],
      ] } },
      { heading: 'O que está sendo comprado: musculação, pernas e racks', paragraphs: [
        'O crescimento não se distribui por igual pelo salão. A demanda por treino de força, o público feminino que busca área de pernas e glúteos completa e os studios boutique de turmas reduzidas mudaram a lista de compras: menos fileiras de esteiras e mais leg press, hack squat, elevação pélvica, racks, Smith e polias. No horário de pico, a fila numa máquina é o argumento comercial da academia da esquina — e dos agregadores de treino, que facilitam a troca de academia pelo aluno.',
        'Para o dono independente, a consequência prática é priorizar estações duplicadas de alta rotatividade antes de máquinas exóticas. Para o distribuidor e o importador, a oportunidade está em oferecer séries completas com cores de marca, peças de reposição e contêiner misto bem calculado, porque o cliente brasileiro já compara acabamento, prazo e serviço, não só preço.',
      ] },
      { heading: 'Saturação nas capitais, oportunidade no interior', paragraphs: [
        'Nas grandes cidades, várias redes disputam o mesmo bairro e unidades antigas perdem alunos para a inauguração vizinha. Ao mesmo tempo, a penetração do fitness no Brasil segue na casa de um dígito da população, e o próprio Panorama projeta o país passando de 70 mil estabelecimentos até 2027, com avanço puxado por estados e cidades menos representados. Quem monta academia fora do eixo saturado, com equipamento no padrão das redes e custo controlado, captura essa demanda.',
        'É aí que a compra direta do fabricante muda a conta: o mesmo orçamento que compraria poucas máquinas premium importadas monta a área completa de musculação com identidade própria. O próximo passo é dimensionar a lista pela metragem — e somar frete e impostos brasileiros antes de fechar, como mostramos nos guias de custo e importação deste blog.',
      ] },
    ],
    faqs: [
      { question: 'É bom momento para abrir academia no Brasil?', answer: 'A demanda cresce, mas a concorrência das redes também. Boa localização, área de musculação completa e custo de equipamento controlado são os fatores decisivos.' },
      { question: 'Qual área equipar primeiro?', answer: 'Musculação e pernas/glúteos: é onde se concentram alunos novos, horário de pico e a comparação com a concorrência.' },
      { question: 'De onde vêm as cifras do artigo?', answer: 'Do Panorama Setorial Fitness Brasil (dados de 2025) e de comunicado oficial do Grupo Smart Fit de janeiro de 2026, citados como referências orientativas. Confirme seu plano com orçamento real da sua lista.' },
    ],
    relatedLinks: [
      { href: '/pt/blog/quanto-custa-montar-academia-no-brasil', label: 'Quanto custa montar uma academia no Brasil' },
      { href: '/pt/recomendador', label: 'Monte sua lista de equipamentos' },
      { href: '/pt/produtos?categoria=pernas', label: 'Máquinas de pernas e glúteos' },
    ],
  },
  {
    slug: 'quanto-custa-montar-academia-no-brasil',
    title: 'Quanto custa montar uma academia no Brasil: equipamentos por tamanho e custos esquecidos',
    category: 'Montar academia',
    excerpt: 'Studio de 200 m², comercial de 500 m² ou rede de 1.000 m²: como orçar equipamentos por metragem, quais faixas de planejamento usar e os custos que todo mundo esquece — frete, impostos, piso e capital de giro.',
    heroImage: '/assets/blog-ai/pt-studio-rio.webp',
    heroAlt: 'Studio boutique de força no Rio de Janeiro com elevação pélvica e bancos (imagem ilustrativa gerada)',
    readingMinutes: 7, publishedAt: '2027-01-02', updatedAt: '2027-01-02', videoSlug: 'quanto-custa-montar-academia-brasil',
    answerBox: 'Orce equipamentos por metragem do salão, não por máquina avulsa: como regra de planejamento, reserve de 4 a 8 m² por estação de força incluindo circulação, priorize estações de alta rotatividade e some ao preço das máquinas o frete internacional, os impostos de importação brasileiros, piso, espelhos, climatização e capital de giro. Os preços deste site são referências de catálogo em USD; o orçamento final é confirmado por projeto, com destino e quantidades.',
    keyTakeaways: [
      'Planeje por m²: 4-8 m² por estação de força, com circulação, é a régua inicial.',
      'Studio enxuto pede multifuncional; comercial de 500 m² pede estações duplicadas.',
      'Custo total = máquinas + frete + impostos + instalação + capital de giro.',
      'Use o recomendador para gerar a lista com preços de referência antes de negociar.',
    ],
    sections: [
      { heading: 'A régua certa: metragem, estações e horário de pico', paragraphs: [
        'O erro mais comum de quem monta a primeira academia é montar a lista pelo catálogo dos sonhos e só depois medir o salão. O caminho inverso funciona melhor: defina a metragem útil de treino, estime quantas estações cabem com circulação segura (4 a 8 m² por estação de força é uma faixa de planejamento comum) e distribua por áreas — racks e Smith, máquinas guiadas e articuladas, pernas e glúteos, polias e peso livre.',
        'Depois, ajuste pelo horário de pico, não pela média do dia. É entre 18h e 21h que o aluno decide se renova: se forma fila no leg press, no supino e na polia, a lista está curta justamente onde importa. Duplicar três estações críticas costuma valer mais que adicionar cinco modelos diferentes de baixo uso.',
      ], table: { caption: 'Tabela 1. Planejamento de equipamentos por tamanho de salão (faixas orientativas de planejamento; confirme por projeto)', headers: ['Formato', 'Estações típicas', 'Prioridade da lista'], rows: [
        ['Studio 100-250 m²', 'Smith multifuncional, 1-2 racks, polia, elevação pélvica, bancos', 'Multifuncional e identidade visual'],
        ['Comercial 300-500 m²', 'Racks e Smith, 2 polias, linha de musculação, área de pernas completa', 'Duplicar estações de pico'],
        ['Comercial 700-1.000 m²', 'Áreas completas e duplicadas, 3-5 modelos por grupo muscular', 'Zoneamento e fluxo de pico'],
        ['Rede / importador', 'Contêiner misto 40HQ com modelos de alto giro', 'Margem, marca própria e reposição'],
      ] } },
      { heading: 'Os custos que todo mundo esquece', paragraphs: [
        'Equipamento é só uma parte do investimento. No Brasil, some ao preço das máquinas: frete marítimo internacional, seguro, imposto de importação e contribuições federais sobre o valor aduaneiro, ICMS do estado calculado por dentro, AFRMM sobre o frete, desembaraço, armazenagem e transporte rodoviário até sua cidade. Depois vêm piso emborrachado, espelhos, iluminação, ar-condicionado, vestiários, sistema de acesso e a obra em si.',
        'E há o custo invisível: capital de giro. Academia nova leva meses para encher; aluguel, equipe e marketing correm desde o primeiro dia. Quem gasta todo o caixa em máquina premium importada e fica sem fôlego para operar troca o problema de lugar. Controlar o custo por estação — comprando direto do fabricante, com cores da sua marca — libera orçamento para o que traz aluno: localização, equipe e divulgação.',
      ] },
      { heading: 'Como transformar a faixa em número fechado', paragraphs: [
        'Com a metragem e o formato definidos, gere a lista no recomendador online: ele monta as áreas a partir dos 335 modelos do catálogo, com quantidades e preços de referência em USD, e envia o PDF para o seu e-mail. Essa lista é a base da conversa — ajuste modelos, troque séries W1 a W5 conforme o posicionamento e peça o orçamento final informando cidade, estado e porto de destino.',
        'Na hora de comparar propostas, compare custo total posto na sua porta, não preço de máquina isolado: frete, impostos estimados, peças de desgaste incluídas, personalização e condições de pagamento mudam o resultado. E desconfie de prazo e preço fechados sem destino definido — no Brasil, o estado de destino muda o ICMS e, portanto, a conta.',
      ] },
    ],
    faqs: [
      { question: 'Quanto custa equipar um studio de 200 m²?', answer: 'Depende da lista: studios enxutos priorizam Smith multifuncional, polia, elevação pélvica e bancos. Gere a lista no recomendador com sua metragem para ver modelos, quantidades e referência em USD.' },
      { question: 'Vale comprar equipamento usado para economizar?', answer: 'Usado pode servir para completar áreas, mas confira estrutura, cabos, rolamentos e estofado; máquina parada no pico custa aluno. Para a base do salão, equipamento novo com peças de reposição tende a sair mais barato no ciclo.' },
      { question: 'Os preços do site já incluem impostos brasileiros?', answer: 'Não. São referências de catálogo em USD. Frete, desembaraço e impostos são calculados conforme destino e confirmados no orçamento.' },
    ],
    relatedLinks: [
      { href: '/pt/recomendador', label: 'Gerar minha lista por metragem' },
      { href: '/pt/blog/importar-equipamentos-academia-china-brasil-impostos', label: 'Importar da China: impostos sem surpresa' },
      { href: '/pt/produtos', label: 'Ver os 335 modelos do catálogo' },
    ],
  },
  {
    slug: 'importar-equipamentos-academia-china-brasil-impostos',
    title: 'Importar equipamentos de academia da China para o Brasil: impostos, portos e desembaraço',
    category: 'Importação',
    excerpt: 'Imposto de importação, ICMS por dentro, AFRMM, DUIMP e escolha do porto: o passo a passo para calcular o custo total da importação de equipamentos fitness sem surpresa.',
    heroImage: '/assets/blog-ai/pt-alex-container.webp',
    heroAlt: 'Alex ao lado de contêiner de exportação com equipamentos de academia encaixotados (imagem ilustrativa gerada)',
    readingMinutes: 7, publishedAt: '2027-01-02', updatedAt: '2027-01-02', videoSlug: 'importar-equipamentos-china-impostos',
    answerBox: 'No Brasil, o custo de importar equipamento não é um imposto só: é uma pilha — imposto de importação sobre o valor CIF, contribuições federais, AFRMM sobre o frete marítimo e ICMS estadual calculado por dentro, além de desembaraço, armazenagem e transporte interno. Antes de pagar qualquer fornecedor, confirme classificação fiscal dos itens, porto de destino, quem faz o desembaraço e o custo total posto na sua cidade, com despachante aduaneiro.',
    keyTakeaways: [
      'A base é o valor CIF (mercadoria + frete + seguro); cada imposto incide sobre a anterior.',
      'ICMS por dentro: a alíquota nominal subestima o peso real no custo.',
      'Porto e estado de destino mudam a conta: Santos, Paranaguá, Itajaí e Rio são rotas comuns.',
      'Reforma tributária altera contribuições federais a partir de 2027: confirme alíquotas vigentes no embarque.',
    ],
    sections: [
      { heading: 'A pilha de impostos, camada por camada', paragraphs: [
        'Quem importa equipamento de academia da China para o Brasil precisa pensar em camadas. Primeiro, o imposto de importação, cuja alíquota depende da classificação fiscal (NCM) de cada item e incide sobre o valor aduaneiro, em geral o CIF. Sobre essa base ampliada incidem as contribuições federais; a reforma tributária brasileira redesenha essa camada a partir de 2027, substituindo PIS/Cofins de importação pela CBS e zerando o IPI para a maioria dos produtos, com transição longa — por isso, alíquota boa é a vigente na data do desembaraço, confirmada pelo despachante.',
        'Depois vem o ICMS do estado de destino, calculado por dentro: ele integra a própria base de cálculo, de modo que uma alíquota nominal de 18% pesa efetivamente mais sobre o custo. Some ainda o AFRMM, adicional sobre o frete marítimo, taxas de utilização do sistema de comércio exterior, armazenagem portuária, honorários de despachante e o frete rodoviário até a academia ou o centro de distribuição. Em exemplos de planejamento, a pilha completa pode adicionar dezenas de pontos percentuais sobre o CIF — é exatamente por isso que preço de máquina sem destino não significa nada.',
      ], table: { caption: 'Tabela 1. Camadas típicas do custo de importação para o Brasil (estrutura orientativa; alíquotas variam por NCM, estado e data — confirme com despachante)', headers: ['Camada', 'Base de cálculo', 'Observação'], rows: [
        ['Valor CIF', 'Mercadoria + frete internacional + seguro', 'Ponto de partida do custo'],
        ['Imposto de importação', 'Sobre o valor aduaneiro (CIF)', 'Alíquota pela classificação fiscal (NCM)'],
        ['Contribuições federais', 'Sobre base ampliada', 'Reforma tributária muda a camada a partir de 2027'],
        ['AFRMM', 'Sobre o frete marítimo', 'Adicional ao frete, fácil de esquecer'],
        ['ICMS estadual', 'Por dentro (integra a própria base)', 'Varia por estado de destino'],
        ['Desembaraço e interno', 'Armazenagem, despachante, rodoviário', 'Depende de porto e distância'],
      ] } },
      { heading: 'Porto, desembaraço e documentos: onde o prazo mora', paragraphs: [
        'A escolha do porto deve seguir sua região e a estrutura do seu despachante: Santos concentra volume e opções de rota; Paranaguá e Itajaí/Navegantes atendem bem o Sul e parte do Sudeste; Rio de Janeiro e outros portos entram conforme a praça. O trânsito marítimo da China ao Brasil costuma levar várias semanas, e o relógio do projeto inclui produção, consolidação do contêiner, viagem, desembaraço e transporte interno — planeje a inauguração com folga, não com a data otimista.',
        'Na documentação, a importação comercial exige empresa habilitada no comércio exterior e registro correto da operação, hoje centrado na DUIMP, que substituiu a antiga declaração de importação para a maioria das cargas marítimas. Classificação fiscal errada, packing list divergente ou peso declarado inconsistente geram canal de conferência, multa e armazenagem extra. Do lado do fornecedor, exija lista de embalagem detalhada, fotos do carregamento e documentos comerciais consistentes antes do embarque.',
      ] },
      { heading: 'Como a WDER entra nessa conta', paragraphs: [
        'Nosso trabalho é entregar a parte que controlamos com precisão: lista de modelos com medidas e pesos de catálogo, cores e códigos de personalização fechados, embalagem de exportação, contêiner misto planejado por volume e peso e orçamento por escrito com as condições do pedido. Com esses dados, seu despachante calcula a pilha de impostos do seu estado e porto sem chute.',
        'Para distribuidores e redes, o contêiner misto 40HQ com modelos de alto giro dilui frete e custos fixos de importação por unidade e constrói margem com marca própria. Para a academia independente, o mesmo raciocínio vale em escala menor: comprar direto do fabricante, mesmo pagando a pilha completa de impostos, frequentemente monta o salão inteiro pelo custo de poucas máquinas premium — desde que a conta seja feita inteira, antes do pagamento.',
      ] },
    ],
    faqs: [
      { question: 'Preciso de empresa e despachante para importar?', answer: 'Na prática, sim: importação comercial exige empresa habilitada no comércio exterior, e o despachante aduaneiro confirma classificação, alíquotas e documentos do seu caso.' },
      { question: 'A reforma tributária muda minha importação em 2027?', answer: 'Muda a camada federal: PIS/Cofins de importação são substituídos pela CBS e o IPI tende a zero para a maioria dos produtos, com transição. Confirme as alíquotas vigentes na data prevista do desembaraço.' },
      { question: 'Vocês calculam os impostos brasileiros para mim?', answer: 'Fornecemos modelos, pesos, medidas e valores do pedido para seu despachante calcular com precisão por NCM, estado e porto. Não substituímos a assessoria aduaneira local.' },
    ],
    relatedLinks: [
      { href: '/pt/blog/quanto-custa-montar-academia-no-brasil', label: 'Quanto custa montar uma academia no Brasil' },
      { href: '/pt/solucoes/importadores-distribuidores', label: 'Soluções para importadores e distribuidores' },
      { href: '/pt/orcamento', label: 'Pedir orçamento com meu porto de destino' },
    ],
  },
  {
    slug: 'marcas-premium-ou-equipamento-oem-brasil',
    title: 'Marcas premium ou equipamento OEM no Brasil: o que as grandes marcas entregam e quando a marca própria rende mais',
    category: 'Marcas e OEM',
    excerpt: 'Technogym, Life Fitness e outras marcas internacionais vendem reconhecimento e assistência. No Brasil, o imposto amplia a diferença de preço — e o fabricante direto com sua marca pode montar o salão inteiro. Comparação honesta para decidir.',
    heroImage: '/assets/blog-ai/pt-alex-academia.webp',
    heroAlt: 'Alex apresentando máquinas de musculação novas numa academia brasileira (imagem ilustrativa gerada)',
    readingMinutes: 6, publishedAt: '2027-01-02', updatedAt: '2027-01-02', videoSlug: 'marcas-premium-ou-oem-academia',
    answerBox: 'Marcas premium internacionais como Technogym e Life Fitness entregam reconhecimento, design, rede de assistência e valor de revenda — por um custo por estação muito maior, ampliado no Brasil pela pilha de impostos de importação. O modelo OEM direto do fabricante entrega a função de treino com suas cores e logotipo, liberando orçamento para duplicar estações de pico e investir em captação. A escolha certa depende do posicionamento: premium de bairro nobre ou volume com margem.',
    keyTakeaways: [
      'Premium: marca, assistência e revenda — a custo por estação bem maior.',
      'No Brasil, imposto de importação incide sobre valor maior e amplia a diferença.',
      'OEM: sua marca, suas cores, mais estações pelo mesmo orçamento.',
      'Compare custo total posto na porta e disponibilidade de peças, não só a placa da máquina.',
    ],
    sections: [
      { heading: 'O que a marca premium realmente vende', paragraphs: [
        'Seria desonesto fingir que marca não importa. Fabricantes internacionais consagrados, como Technogym e Life Fitness, construíram reputação com design, ergonomia refinada, eletrônica integrada em algumas linhas, rede de assistência técnica e valor de revenda no mercado de usados. Para uma academia premium em bairro nobre, um clube social ou um hotel cinco estrelas, essa placa na máquina faz parte do produto que o aluno compra — e pode sustentar mensalidade maior.',
        'O custo dessa escolha, porém, precisa ser olhado inteiro. Equipamento premium importado paga a mesma pilha de impostos brasileira sobre um valor CIF muito maior, então a diferença em reais na porta da academia é ainda maior que a diferença de catálogo. Some contrato de manutenção, peças importadas e prazos de reposição: o custo de propriedade de cinco anos é o número que decide, não o da inauguração.',
      ], table: { caption: 'Tabela 1. Marca premium importada x OEM direto do fabricante (comparação orientativa de posicionamento)', headers: ['Critério', 'Marca premium', 'OEM / marca própria'], rows: [
        ['Reconhecimento do aluno', 'Alto, placa conhecida', 'Construído pela sua marca'],
        ['Custo por estação no Brasil', 'Muito maior (imposto sobre valor maior)', 'Menor, libera orçamento p/ duplicar estações'],
        ['Cores e identidade', 'Padrão do fabricante', '25 cores de estrutura, 19 estofados, seu logo'],
        ['Assistência e peças', 'Rede da marca, peças importadas', 'Peças de desgaste no embarque, a confirmar'],
        ['Melhor para', 'Premium, clubes, hotéis de luxo', 'Volume, redes, distribuidores, independentes'],
      ] } },
      { heading: 'Quando o OEM rende mais: o Brasil das redes e do volume', paragraphs: [
        'Olhe para quem mais abre academia no Brasil: redes low cost e franquias padronizam equipamento com identidade própria para controlar custo por unidade, imagem e reposição. O aluno dessas redes não escolhe pela placa da máquina; escolhe por preço, localização, limpeza e fila curta no pico. Nesse jogo, cada real economizado por estação vira outra estação, outra unidade ou verba de marketing.',
        'Para o independente e o distribuidor, a lógica é parecida. Com fabricante direto, o orçamento monta a área completa de musculação — racks, Smith, pernas e glúteos, polias e bancos — nas cores da sua marca, em vez de meia dúzia de máquinas premium cercadas de espaço vazio. E para quem distribui, marca própria constrói ativo: o cliente volta pela sua marca, não pela do fabricante estrangeiro.',
      ] },
      { heading: 'Como decidir sem cair em armadilha', paragraphs: [
        'Compare os dois caminhos com a mesma régua: custo total posto na sua porta por estação, incluindo frete e impostos estimados; disponibilidade e preço de peças de desgaste; prazo de reposição; e o que o seu aluno realmente valoriza no seu bairro e faixa de mensalidade. Exija ficha técnica com medidas e pesos, fotos reais de acabamento e condições por escrito, seja qual for o fornecedor.',
        'Um caminho intermediário comum é misturar: estações vitrine e áreas premium com acabamento caprichado nas suas cores, e o restante do salão em linhas de melhor custo por estação das séries W1 a W5. O importante é que a decisão seja de posicionamento e margem — não de vaidade com placa de máquina enquanto o concorrente duplica o leg press.',
      ] },
    ],
    faqs: [
      { question: 'Equipamento OEM tem qualidade comparável?', answer: 'Depende do fabricante: compare estrutura, rolamentos, cabos, estofado, pintura e disponibilidade de peças. Peça fichas com medidas e pesos e condições por escrito antes de decidir.' },
      { question: 'Aluno percebe a marca da máquina?', answer: 'Em posicionamento premium, sim. Em volume e low cost, preço, localização, limpeza e fila curta pesam mais na escolha e na retenção.' },
      { question: 'Posso colocar meu logotipo nas máquinas WDER?', answer: 'Marca própria e logotipo podem ser discutidos conforme a quantidade, junto com as 25 cores de estrutura e 19 estofados. Confirme as condições no orçamento.' },
    ],
    relatedLinks: [
      { href: '/pt/personalizacao', label: 'Personalização: cores e marca própria' },
      { href: '/pt/blog/mercado-fitness-brasil-2026-62-mil-academias', label: 'Mercado fitness no Brasil em 2026' },
      { href: '/pt/solucoes/importadores-distribuidores', label: 'Para importadores e distribuidores' },
    ],
  },
];

function helpers(ctx) {
  const e = ctx.escapeHtml;
  const money = (v) => `$${Number(v || 0).toLocaleString('pt-BR')} USD`;
  const videoBySlug = (slug) => PT_VIDEOS.find((v) => v.slug === slug);
  const videoBlock = (video, heading) => video ? `<section class="section es-video-section"><div class="section-heading"><div><span class="section-overline">VÍDEO EM PORTUGUÊS</span><h2>${e(heading || video.title)}</h2></div><a class="text-link" href="/pt/videos/${e(video.slug)}">Ver transcrição e perguntas <span>↗</span></a></div><div class="video-detail-media"><video class="video-player" controls playsinline preload="none" poster="/assets/blog-ai/${e(video.poster)}" src="/uploads/videos/${e(video.file)}">Seu navegador não suporta vídeo HTML.</video></div><p class="custom-note">${e(video.summary)}</p></section>` : '';
  const addBtn = (p, extra = '') => `<button type="button" class="add-inquiry-btn ${extra}" data-add-inquiry data-model="${e(p.model)}" data-name="${e(namePt(p))}" data-slug="${e(p.slug)}" data-image="${e(p.image || '/assets/illustrative-gym.png')}" data-series="${e(p.series)}" aria-pressed="false"><span class="add-inquiry-icon" aria-hidden="true">+</span><span class="add-inquiry-label">Adicionar ao orçamento</span></button>`;
  const productCard = (p) => `<article class="product-card"><a class="product-image" href="/pt/produtos/${e(p.slug)}" aria-label="Ver ${e(namePt(p))} ${e(p.model)}"><img src="${e(p.image || '/assets/illustrative-gym.png')}" alt="${e(namePt(p))} ${e(p.model)}" loading="lazy"></a><div class="product-card-copy"><div class="product-card-top"><span>Série ${e(p.series)}</span><span>${e(catLabel(p.category))}</span></div><h3><a href="/pt/produtos/${e(p.slug)}">${e(namePt(p))}</a></h3><p class="model">Modelo ${e(p.model)}</p><p class="maker-badge">Fabricante direto · Cores sob medida</p><div class="product-price">${money(p.priceUsd)} <small>referência de catálogo</small></div><a class="text-link" href="/pt/produtos/${e(p.slug)}">Ver especificações <span>↗</span></a>${addBtn(p)}</div></article>`;
  const faqList = (faqs) => `<div class="faq-list">${faqs.map((f) => `<details class="faq-item"><summary>${e(f.question)}</summary><p>${e(f.answer)}</p></details>`).join('')}</div>`;
  const blogCard = (post) => `<article class="blog-card"><a class="blog-card-media" href="/pt/blog/${e(post.slug)}"><img src="${e(post.heroImage)}" alt="${e(post.heroAlt)}" loading="lazy"></a><div class="blog-card-copy"><span class="section-overline">${e(post.category)}</span><h2><a href="/pt/blog/${e(post.slug)}">${e(post.title)}</a></h2><p>${e(post.excerpt)}</p><span class="blog-meta">${e(post.publishedAt)} · ${post.readingMinutes} min de leitura</span><a class="text-link" href="/pt/blog/${e(post.slug)}">Ler o guia <span>↗</span></a></div></article>`;
  const videoCard = (v) => `<article class="home-video-card"><div class="home-video-media"><video controls playsinline preload="none" poster="/assets/blog-ai/${e(v.poster)}" src="/uploads/videos/${e(v.file)}">Seu navegador não suporta vídeo HTML.</video><span class="home-video-badge">VÍDEO EM PORTUGUÊS</span></div><div class="home-video-card-copy"><span class="home-video-kind">WDER EM PORTUGUÊS</span><h3><a href="/pt/videos/${e(v.slug)}">${e(v.title)}</a></h3><p>${e(v.summary)}</p><a class="home-video-link" href="/pt/videos/${e(v.slug)}">Transcrição e detalhes <span>↗</span></a></div></article>`;
  const ctaBand = (source) => `<section class="quote-band"><div><span class="section-overline">PRÓXIMO PASSO</span><h2>Envie seu projeto pelo WhatsApp.</h2><p>Cidade e estado, porto de destino, metragem do salão e lista de modelos. Confirmamos o orçamento em USD por escrito.</p></div><div class="cta-band-actions"><a class="button button-whatsapp" href="${waText('Olá WDER, quero preço de distribuidor / orçamento para minha academia no Brasil.')}" target="_blank" rel="noopener">WhatsApp direto ↗</a><a class="button button-light" href="/pt/orcamento?sourcePage=${encodeURIComponent(source)}">Pedir orçamento <span>↗</span></a></div></section>`;
  return { e, money, videoBySlug, videoBlock, addBtn, productCard, faqList, blogCard, videoCard, ctaBand };
}
function relatedPt(ctx, product, count = 4) {
  const sameSeries = ctx.data.products.filter((p) => p.slug !== product.slug && p.series === product.series);
  const sameCat = sameSeries.filter((p) => p.category === product.category);
  const picks = [];
  for (const p of [...sameCat, ...sameSeries]) {
    if (picks.length >= count) break;
    if (!picks.includes(p)) picks.push(p);
  }
  return picks;
}
const CONTENT_TERMS_PT = [
  [/smith|rack|gaiola/i, 'Racks & Smith Machines'],
  [/leg press|hack|elevação pélvica|belt squat|pendular|extensora|flexora|glúteo|perna/i, 'Lower Body Strength'],
  [/halter|banco|peso livre/i, 'Benches & Free Weights'],
  [/polia|funcional|cross/i, 'Strength & Accessories'],
  [/supino|puxada|remada|ombro|musculação|força/i, 'Strength Machines'],
];
function productsForContentPt(ctx, text, count = 4) {
  const hay = String(text || '').toLowerCase();
  const scored = ctx.data.products.map((product) => {
    let score = 0;
    const name = namePt(product).toLowerCase();
    if (hay.includes(name)) score += 10;
    for (const word of name.split(/[^a-zà-ÿ]+/).filter((w) => w.length > 3)) if (hay.includes(word)) score += 1;
    for (const [re, cat] of CONTENT_TERMS_PT) if (re.test(hay) && product.category === cat) score += 3;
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
function contentProductLinksPt(ctx, products, heading) {
  const h = helpers(ctx); const { e } = h;
  if (!products.length) return '';
  const inline = products.map((prod) => `<a href="/pt/produtos/${e(prod.slug)}">${e(namePt(prod))} ${e(prod.model)}</a>`).join(', ');
  return `<section class="section content-product-links"><div class="section-heading"><div><span class="section-overline">DO CATÁLOGO</span><h2>${e(heading)}</h2></div><a class="text-link" href="/pt/produtos">Ver os 335 modelos <span>↗</span></a></div><p>Modelos citados neste conteúdo: ${inline}. Adicione à lista e peça o orçamento com sua cidade e porto de destino.</p><div class="product-grid">${products.map(h.productCard).join('')}</div></section>`;
}
function allModelsIndexPt(ctx) {
  const { e } = helpers(ctx);
  const groups = ['W1', 'W2', 'W3', 'W4', 'W5'].map((serie) => {
    const items = ctx.data.products.filter((prod) => prod.series === serie);
    return `<details class="model-index-group"><summary>Série ${serie} — ${items.length} modelos</summary><ul>${items.map((prod) => `<li><a href="/pt/produtos/${e(prod.slug)}">${e(namePt(prod))} ${e(prod.model)}</a></li>`).join('')}</ul></details>`;
  }).join('');
  return `<section class="section model-index"><div class="section-heading"><div><span class="section-overline">ÍNDICE COMPLETO</span><h2>Todos os modelos, a um clique.</h2></div></div>${groups}</section>`;
}
const UF_OPTIONS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];
function inquiryFormPt(ctx, params = {}) {
  const { e } = helpers(ctx);
  const products = ctx.data.products.map((p) => `<option value="${e(p.id)}" ${p.id === params.productId ? 'selected' : ''}>${e(p.model)} · ${e(namePt(p))}</option>`).join('');
  const ufs = UF_OPTIONS.map((uf) => `<option value="Brasil · ${uf}">${uf}</option>`).join('');
  return `<section class="inquiry-panel" id="orcamento"><div class="inquiry-copy"><span class="section-overline">ORÇAMENTO DE PROJETO</span><h2>Preço para distribuidores e academias do Brasil.</h2><p>Informe se você é distribuidor, atacadista, dono de academia ou representante, sua cidade/estado e porto de destino. Confirmamos orçamento em USD, frete e prazo por escrito. Prefere rápido? Fale no WhatsApp.</p><div class="contact-lines"><div><span>E-mail</span><b>wderfitness@gmail.com</b></div><div><span>WhatsApp</span><b><a href="${WA}" target="_blank" rel="noopener">+86 136 1642 7825</a></b></div></div><p><a class="button button-dark" href="${waText('Olá WDER, quero um orçamento de equipamentos para minha academia no Brasil.')}" target="_blank" rel="noopener">Falar no WhatsApp ↗</a></p></div><form class="inquiry-form" data-form="public-inquiry"><input type="hidden" name="sourcePage" value="${e(params.sourcePage || '/pt/orcamento')}"><input type="hidden" name="sourceVideoId" value=""><label>Nome<input name="name" autocomplete="name" required maxlength="100" placeholder="Seu nome"></label><label>Empresa<input name="company" autocomplete="organization" required maxlength="160" placeholder="Nome da empresa"></label><label>E-mail<input name="email" type="email" autocomplete="email" maxlength="200" placeholder="nome@empresa.com.br"></label><label>WhatsApp (resposta rápida)<input name="whatsapp" autocomplete="tel" maxlength="80" placeholder="Ex.: +55 11 9xxxx-xxxx"></label><p class="form-hint full-span">No Brasil atendemos primeiro pelo WhatsApp: deixe seu número com DDD. E-mail é opcional se deixar o WhatsApp.</p><label>Estado (UF)<select name="country" required><option value="">Selecione seu estado</option>${ufs}<option value="Outro país">Outro país</option></select></label><label>Cidade / porto de destino<input name="city" maxlength="120" placeholder="Ex.: São Paulo · porto de Santos"></label><label>Produto<select name="productId"><option value="">Selecione um modelo</option>${products}</select></label><label>Quantidade<input name="quantity" required maxlength="100" placeholder="Ex.: 2 unidades"></label><label class="full-span">Detalhes do projeto<textarea name="message" rows="4" maxlength="4000" required placeholder="Metragem do salão, data de inauguração, cores da marca, dúvidas a confirmar…"></textarea></label><div class="inquiry-cart full-span" data-inquiry-cart hidden></div><button class="button button-dark full-span" type="submit">Enviar pedido de orçamento <span>↗</span></button><p class="form-response full-span" aria-live="polite"></p><p class="form-hint full-span">Ao enviar, seu pedido chega por e-mail à equipe WDER (wderfitness@gmail.com).</p></form></section>`;
}
function customizationCardsPt(ctx) {
  const { e } = helpers(ctx);
  const frame = ctx.CUSTOMIZATION.frameColors.map((c) => `<article class="custom-card"><img src="/assets/blog-ai/frame-${c.code.toLowerCase()}.webp" alt="Amostra de pintura ${e(FRAME_PT[c.code] || c.name)}" loading="lazy"><div><strong>${e(FRAME_PT[c.code] || c.name)} · ${c.code}${c.recommended ? '<span class="custom-badge">Recomendado</span>' : ''}</strong><span>Braço móvel / estrutura principal</span><span>Verniz transparente: ${c.clearCoat ? 'disponível' : 'não aplicado'}</span></div></article>`).join('');
  const cushion = ctx.CUSTOMIZATION.cushionColors.map((c) => `<article class="custom-card"><img src="/assets/blog-ai/cushion-${String(c.n).padStart(2, '0')}.webp" alt="Amostra de estofado ${e(CUSHION_PT[c.n - 1] || c.name)}" loading="lazy"><div><strong>${e(CUSHION_PT[c.n - 1] || c.name)}${c.recommended ? '<span class="custom-badge">Recomendado</span>' : ''}</strong><span>Couro de microfibra reforçado</span></div></article>`).join('');
  return { frame, cushion };
}
const CUSTOM_STYLE_PT = `<style>.custom-section{margin:3rem 0}.custom-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:14px;margin:1rem 0 2rem}.custom-card{border:1px solid #2a3a32;border-radius:12px;overflow:hidden;background:#12211a}.custom-card img{width:100%;height:84px;object-fit:cover;display:block}.custom-card div{padding:10px 12px}.custom-card strong{display:block;font-size:.92rem;color:#f2f7f3}.custom-card span{font-size:.8rem;color:#c8d8cc;display:block;margin-top:2px}.custom-badge{display:inline-block;background:#009739;color:#fff;border-radius:999px;padding:1px 8px;font-size:.7rem;margin-left:6px;vertical-align:middle}.custom-note{color:#c8d8cc;max-width:820px}</style>`;

function homePt(ctx) {
  const h = helpers(ctx); const { e } = h;
  const featuredModels = ['WDER-W1-001', 'WDER-W2-018', 'WDER-W3-003', 'WDER-W2-054', 'WDER-W4-004', 'WDER-W5-002', 'WDER-W1-045', 'WDER-W5-112'];
  const products = featuredModels.map((m) => ctx.data.products.find((p) => p.model === m)).filter(Boolean);
  if (products.length < 8) products.push(...ctx.data.products.filter((p) => !products.includes(p)).slice(0, 8 - products.length));
  const series = ['W1', 'W2', 'W3', 'W4', 'W5'];
  return `<main><section class="hero hero-us hero-latam"><div class="hero-media"><img src="/assets/blog-ai/pt-hero-academia.webp" alt="Academia comercial de musculação em São Paulo no horário de pico (imagem ilustrativa gerada)" fetchpriority="high"><span class="image-caption">Imagem ilustrativa gerada</span><div class="hero-media-note"><span>PARA O BRASIL</span><strong>Distribuidores · Atacadistas · Academias · Representantes</strong></div></div><div class="hero-copy"><span class="hero-kicker">EQUIPAMENTOS PROFISSIONAIS · DIRETO DA FÁBRICA</span><h1>Monte sua academia. <em>Proteja sua margem.</em></h1><p>335 modelos de musculação, racks, pernas e peso livre para distribuidores, donos de academia, atacadistas e representantes no Brasil. Contêiner misto, marca própria, cores sob medida e orçamento em USD confirmado por escrito.</p><div class="hero-actions"><a class="button button-dark" href="/pt/recomendador">Montar minha lista <span>↗</span></a><a class="button button-whatsapp" href="${waText('Olá WDER, quero preço de distribuidor para o Brasil.')}" target="_blank" rel="noopener">WhatsApp direto ↗</a></div><div class="hero-facts"><span><i></i>62 mil academias no Brasil</span><span><i></i>Portos: Santos · Paranaguá · Itajaí</span><span><i></i>Atendimento em português</span></div><div class="hero-stats"><div><strong>335</strong><span>Modelos de catálogo</span></div><div><strong>W1–W5</strong><span>Séries de equipamentos</span></div><div><strong>25 + 19</strong><span>Cores e estofados</span></div></div></div></section>
  <section class="segment-section"><div class="segment-inner"><div class="section-heading"><div><span class="section-overline">PARA QUEM FORNECEMOS</span><h2>Escolha seu caminho.</h2></div><a class="text-link" href="/pt/solucoes">Todas as soluções <span>↗</span></a></div><div class="segment-grid"><article class="segment-card"><img src="/assets/blog-ai/us-dealer-warehouse.webp" alt="Armazém de distribuidor de equipamentos de academia (imagem ilustrativa gerada)" loading="lazy"><div class="segment-copy"><span>01 · DISTRIBUIDORES E ATACADISTAS</span><h3>Contêiner misto, margem de verdade</h3><p>Séries completas W1-W5, marca própria e cores por código para girar estoque nas capitais e no interior.</p><ul><li>Preço de distribuidor / atacado sob consulta</li><li>Marca própria, logo e embalagem</li><li>Contêiner misto planejado por porto</li></ul><a class="button button-dark button-small" href="/pt/solucoes/importadores-distribuidores">Programa distribuidor <span>↗</span></a></div></article><article class="segment-card"><img src="/assets/blog-ai/pt-hero-academia.webp" alt="Academia comercial brasileira no horário de pico (imagem ilustrativa gerada)" loading="lazy"><div class="segment-copy"><span>02 · DONOS DE ACADEMIA</span><h3>Salão completo, sem fila no pico</h3><p>Área de pernas e glúteos completa, racks duplicados e identidade visual própria pelo custo de poucas máquinas premium.</p><ul><li>Pacotes por m² com lista em PDF</li><li>Cores da sua marca em estrutura e estofado</li><li>Orçamento com frete ao seu porto</li></ul><a class="button button-dark button-small" href="/pt/solucoes/academias-comerciais">Para academias <span>↗</span></a></div></article><article class="segment-card"><img src="/assets/blog-ai/pt-studio-rio.webp" alt="Studio boutique de força no Rio de Janeiro (imagem ilustrativa gerada)" loading="lazy"><div class="segment-copy"><span>03 · STUDIOS E REPRESENTANTES</span><h3>Compacto, bonito e vendável</h3><p>Estações multifuncionais que fotografam bem e representantes regionais com linha completa para revender.</p><ul><li>Smith multifuncional como estação central</li><li>Estofados coloridos para identidade</li><li>Linha completa para revenda regional</li></ul><a class="button button-dark button-small" href="/pt/solucoes/studios">Para studios <span>↗</span></a></div></article></div></div></section>
  <section class="section us-packages"><div class="section-heading"><div><span class="section-overline">PACOTES COMPLETOS · POR M²</span><h2>Conforme o tamanho do seu salão.</h2></div><a class="text-link" href="/pt/recomendador">Minha lista exata <span>↗</span></a></div><div class="package-grid"><article><span>STUDIO</span><strong>200 m²</strong><small>Boutique / personal</small><p>Smith multifuncional, polia, elevação pélvica, hack squat e bancos reguláveis.</p><a class="text-link" href="/pt/recomendador">Gerar lista <span>↗</span></a></article><article class="package-hot"><span>COMERCIAL</span><strong>500 m²</strong><small>Academia de bairro forte</small><p>Racks e Smith duplicados, linha de musculação completa e área de pernas sem fila.</p><a class="text-link" href="/pt/recomendador">Gerar lista <span>↗</span></a></article><article><span>REDE / CLUBE</span><strong>1.000 m²+</strong><small>Grande porte</small><p>Áreas completas e duplicadas, 3-5 modelos por grupo muscular, identidade de rede.</p><a class="text-link" href="/pt/recomendador">Gerar lista <span>↗</span></a></article><article><span>DISTRIBUIDOR</span><strong>40HQ</strong><small>Contêiner misto</small><p>Modelos de alto giro W1-W5, marca própria e embalagem de exportação planejada.</p><a class="text-link" href="/pt/solucoes/importadores-distribuidores">Falar de distribuição <span>↗</span></a></article></div></section>
  ${h.videoBlock(h.videoBySlug('equipamentos-academia-brasil-wder'), 'Bem-vindo à WDER em português')}
  <section class="section series-section"><div class="section-heading"><div><span class="section-overline">LINHA DE PRODUTOS</span><h2>Explore por série.</h2></div><a class="text-link" href="/pt/produtos">Ver todos os modelos <span>↗</span></a></div><div class="series-grid">${series.map((s, i) => { const p = ctx.data.products.find((x) => x.series === s); return `<a class="series-tile series-tile-${i + 1}" href="/pt/produtos?serie=${s}"><span class="series-visual"><img src="${e(p?.image || '/assets/illustrative-gym.png')}" alt="Série ${s}" loading="lazy"></span><span class="series-index">0${i + 1}</span><span class="series-arrow" aria-hidden="true">↗</span><span class="series-copy"><strong>${s}</strong><small>${ctx.data.products.filter((x) => x.series === s).length} modelos</small></span></a>`; }).join('')}</div></section>
  <section class="section buyer-section"><div class="buyer-intro"><span class="section-overline">POR ÁREA DE TREINO</span><h2>Equipe cada canto<br>do seu salão.</h2><p>Escolha por área conforme seu formato: academia comercial, studio boutique, hotel ou distribuição. Cada ficha traz medidas, peso e preço de referência.</p></div><div class="buyer-list">${Object.entries(CATEGORIES).map(([k, c], i) => `<a href="/pt/produtos?categoria=${k}"><span>0${i + 1}</span><div><h3>${e(c.label)}</h3><p>${e(c.desc)}</p></div><b>↗</b></a>`).join('')}</div></section>
  <section class="featured-section"><div class="section-heading"><div><span class="section-overline">DO CATÁLOGO</span><h2>Comece por estes modelos.</h2></div><a class="text-link" href="/pt/produtos">Ver os 335 modelos <span>↗</span></a></div><div class="product-grid">${products.map(h.productCard).join('')}</div></section>
  <section class="home-video-section"><div class="home-video-inner"><div class="home-video-heading"><div><span class="section-overline">VÍDEOS EM PORTUGUÊS</span><h2>Guias de compra com o Alex.</h2><p>Custo de montagem, importação e impostos, marcas e personalização, explicados em menos de um minuto.</p></div><a class="text-link" href="/pt/videos">Ver todos os vídeos <span>↗</span></a></div><div class="home-video-grid count-6">${PT_VIDEOS.slice(0, 6).map(h.videoCard).join('')}</div></div></section>
  <section class="section"><div class="section-heading"><div><span class="section-overline">BLOG EM PORTUGUÊS</span><h2>Decisões com dados do Brasil.</h2></div><a class="text-link" href="/pt/blog">Ir ao blog <span>↗</span></a></div><div class="blog-grid">${PT_POSTS.map(h.blogCard).join('')}</div></section>
  <section class="section"><span class="section-overline">PERGUNTAS FREQUENTES</span><h2>O que mais nos perguntam.</h2>${h.faqList(PT_FAQS.slice(0, 4))}<p><a class="text-link" href="/pt/perguntas-frequentes">Todas as perguntas <span>↗</span></a></p></section>
  ${h.ctaBand('/pt/')}</main>`;
}

function productsPt(ctx, url) {
  const h = helpers(ctx); const { e } = h;
  const q = (url.searchParams.get('q') || '').toLowerCase();
  const serie = url.searchParams.get('serie') || '';
  const categoria = url.searchParams.get('categoria') || '';
  let products = ctx.data.products.filter((p) => (!serie || p.series === serie) && (!categoria || p.category === (CATEGORIES[categoria] || {}).en));
  if (q) products = products.filter((p) => `${p.name} ${namePt(p)} ${p.model} ${p.series} ${catLabel(p.category)}`.toLowerCase().includes(q));
  const visible = products.slice(0, 72);
  const cat = CATEGORIES[categoria];
  return `<main class="page-main"><section class="page-intro"><div class="breadcrumbs"><a href="/pt/">Início</a><span>/</span><span>Produtos</span></div><span class="section-overline">CATÁLOGO WDER EM PORTUGUÊS</span><h1>${cat ? e(cat.label) : 'Equipamentos profissionais para academias'}</h1><p>${cat ? e(cat.desc) : '335 modelos nas séries W1 a W5: musculação, racks e Smith, pernas e glúteos, bancos e peso livre. Preços de referência de catálogo em USD; orçamento final, frete e impostos confirmados por destino.'}</p></section>
  <form class="catalog-toolbar" action="/pt/produtos"><label class="search-field"><span>Buscar por modelo ou tipo</span><input name="q" value="${e(q)}" placeholder="Ex.: WDER-W1-001 ou leg press"></label><label><span>Série</span><select name="serie"><option value="">Todas (W1-W5)</option>${['W1', 'W2', 'W3', 'W4', 'W5'].map((s) => `<option value="${s}" ${serie === s ? 'selected' : ''}>Série ${s}</option>`).join('')}</select></label><label><span>Categoria</span><select name="categoria"><option value="">Todas</option>${Object.entries(CATEGORIES).map(([k, c]) => `<option value="${k}" ${categoria === k ? 'selected' : ''}>${e(c.label)}</option>`).join('')}</select></label><button class="button button-dark" type="submit">Filtrar <span>↗</span></button></form>
  <div class="catalog-results-head"><p><strong>${products.length}</strong> modelos encontrados</p><span>Preço de catálogo USD · condições a confirmar</span></div>
  ${visible.length ? `<div class="product-grid catalog-grid">${visible.map(h.productCard).join('')}</div>` : '<div class="empty-state"><h2>Sem resultados.</h2><p>Tente um código de modelo ou limpe os filtros.</p><a class="button button-dark" href="/pt/produtos">Ver todo o catálogo</a></div>'}
  ${products.length > visible.length ? `<p class="catalog-more">Mostrando os primeiros ${visible.length}. Refine a busca para ver um modelo específico ou use o índice completo abaixo.</p>` : ''}
  ${h.videoBlock(h.videoBySlug(categoria === 'racks' ? 'racks-smith-area-funcional' : categoria === 'pernas' || categoria === 'musculacao' ? 'maquinas-pernas-gluteos-mais-vendidas' : 'catalogo-335-modelos-series-w1-w5'))}
  ${allModelsIndexPt(ctx)}<section class="catalog-help"><div><span class="section-overline">PRECISA DA LISTA COMPLETA?</span><h2>Gere sua lista pela metragem.</h2><p>O recomendador monta sua lista por áreas e envia o PDF para o seu e-mail, em português.</p></div><a class="button button-dark" href="/pt/recomendador">Montar minha lista <span>↗</span></a></section></main>`;
}

const SPEC_PT = { Size: 'Medidas', Stack: 'Bateria de pesos', 'N.W/G.W': 'Peso líquido/bruto', Weight: 'Peso', Color: 'Cor' };
function productDetailPt(ctx, product) {
  const h = helpers(ctx); const { e } = h;
  if (!product) return notFoundPt(ctx);
  const specRows = (product.specifications || []).map((spec) => {
    const i = spec.indexOf(':');
    const label = i >= 0 ? spec.slice(0, i).trim() : 'Especificação';
    const value = i >= 0 ? spec.slice(i + 1).trim() : spec;
    return `<div class="spec-row"><dt>${e(SPEC_PT[label] || label)}</dt><dd>${e(value)}</dd></div>`;
  }).join('');
  const related = relatedPt(ctx, product, 4);
  const cards = customizationCardsPt(ctx);
  const videoSlug = product.category === 'Racks & Smith Machines' ? 'racks-smith-area-funcional' : product.category === 'Lower Body Strength' || product.category === 'Strength Machines' ? 'maquinas-pernas-gluteos-mais-vendidas' : 'catalogo-335-modelos-series-w1-w5';
  return `<main class="page-main"><div class="breadcrumbs"><a href="/pt/">Início</a><span>/</span><a href="/pt/produtos">Produtos</a><span>/</span><span>${e(product.model)}</span></div>
  <section class="product-detail"><div class="product-detail-image"><img src="${e(product.image || '/assets/illustrative-gym.png')}" alt="${e(namePt(product))} modelo ${e(product.model)}" fetchpriority="high"><span>Imagem do catálogo</span></div>
  <div class="product-detail-copy"><span class="section-overline">SÉRIE ${e(product.series)} · MODELO ${e(product.model)}</span><h1>${e(productSeoPt(product, namePt(product)).h1)}</h1><h2 class="product-subtitle">${e(productSubtitlePt(product))}</h2>
  <p class="detail-description">${e(namePt(product))} ${e(product.model)}, da série ${e(product.series)}, na categoria ${e(catLabel(product.category))}. Especificações e preço de referência conforme catálogo WDER. Confirme adequação ao seu projeto, cores e condições finais no orçamento.</p>
  <div class="price-box"><span>Preço de referência de catálogo</span><strong>${h.money(product.priceUsd)}</strong><small>Em USD, conforme catálogo. Orçamento, frete e impostos conforme destino, a confirmar.</small></div>
  <div class="detail-actions"><a class="button button-dark" href="/pt/orcamento?product=${encodeURIComponent(product.slug)}&sourcePage=${encodeURIComponent(`/pt/produtos/${product.slug}`)}">Pedir orçamento <span>↗</span></a>${h.addBtn(product)}<a class="button button-whatsapp" href="${waText(`Olá WDER, quero orçamento do modelo ${product.model} para o Brasil.`)}" target="_blank" rel="noopener">WhatsApp ↗</a></div>
  <p class="detail-disclaimer">Quantidade mínima, estoque, validade do preço, frete, prazo e personalização são confirmados por pedido.</p></div></section>
  <section class="detail-data"><div><span class="section-overline">DETALHES DO PRODUTO</span><h2>Especificações do catálogo.</h2><dl class="spec-list">${specRows || '<div class="spec-row"><dt>Especificações</dt><dd>A confirmar no orçamento</dd></div>'}</dl></div>
  <div class="detail-side"><h3>Dados do projeto</h3><div class="spec-row"><dt>Categoria</dt><dd>${e(catLabel(product.category))}</dd></div><div class="spec-row"><dt>Série</dt><dd>${e(product.series)}</dd></div><div class="spec-row"><dt>Modelo</dt><dd>${e(product.model)}</dd></div><div class="spec-row"><dt>Aplicação</dt><dd>Academias comerciais, studios, hotéis e projetos fitness</dd></div><div class="spec-row"><dt>Personalização</dt><dd>25 cores de estrutura + 19 estofados</dd></div></div></section>
  ${h.videoBlock(h.videoBySlug(videoSlug), 'Vídeo relacionado em português')}
  ${CUSTOM_STYLE_PT}<section class="custom-section" id="personalizacao"><span class="section-overline">PERSONALIZAÇÃO DO FABRICANTE</span><h2>Feito sob medida pelo fabricante: cores, estofado e logo para ${e(product.model)}.</h2><p class="custom-note">Escolha a cor da estrutura e do estofado pelos códigos abaixo e informe junto ao modelo no orçamento. O preto areia (BS) é o acabamento mais pedido no comércio internacional.</p><h3>Cores de estrutura (25)</h3><div class="custom-grid">${cards.frame}</div><h3>Estofados de microfibra (19)</h3><div class="custom-grid">${cards.cushion}</div><p><a class="text-link" href="/pt/personalizacao">Ver página completa de personalização <span>↗</span></a></p></section>
  ${related.length ? `<section class="related-products"><div class="section-heading"><div><span class="section-overline">MAIS DA SÉRIE ${e(product.series)}</span><h2>Modelos relacionados.</h2></div><a class="text-link" href="/pt/produtos?serie=${e(product.series)}">Ver série ${e(product.series)} <span>↗</span></a></div><div class="product-grid">${related.map(h.productCard).join('')}</div></section>` : ''}
  ${h.ctaBand(`/pt/produtos/${product.slug}`)}</main>`;
}

function customizationPt(ctx) {
  const h = helpers(ctx);
  const cards = customizationCardsPt(ctx);
  return `<main class="page-main">${CUSTOM_STYLE_PT}<div class="breadcrumbs"><a href="/pt/">Início</a><span>/</span><span>Personalização</span></div>
  <section class="page-intro"><span class="section-overline">PERSONALIZAÇÃO</span><h1>Cores de estrutura e estofado com a sua marca.</h1><p>Todo o catálogo WDER pode ser personalizado: 25 cores de pintura eletrostática para a estrutura e 19 estofados de couro de microfibra, cada um com código de pedido. Para redes e distribuidores, marca própria e logotipo conforme quantidade.</p></section>
  ${h.videoBlock(h.videoBySlug('personalizacao-cores-marca-propria'))}
  <section class="custom-section"><h2>Cores de estrutura (25)</h2><p class="custom-note">Pintura eletrostática para braço móvel e estrutura principal. O preto areia (BS) é o acabamento mais pedido por compradores internacionais; cores claras e vibrantes funcionam bem em studios e áreas femininas.</p><div class="custom-grid">${cards.frame}</div></section>
  <section class="custom-section"><h2>Estofados de microfibra (19)</h2><p class="custom-note">Couro de microfibra reforçado: resistente ao desgaste, fácil de limpar e com boa solidez de cor. O preto clássico é o padrão; marrom e amarelo-marrom aquecem ambientes premium; rosa combina com studios femininos; cinza, com visual industrial.</p><div class="custom-grid">${cards.cushion}</div></section>
  <figure class="blog-hero"><img src="/assets/blog-ai/pt-studio-rio.webp" alt="Studio boutique com equipamentos nas cores da marca (imagem ilustrativa gerada)"><figcaption>Imagem ilustrativa gerada de opções de cores em studio.</figcaption></figure>
  ${h.ctaBand('/pt/personalizacao')}</main>`;
}

function recommendPt(ctx) {
  const h = helpers(ctx);
  const focusOptions = [['balanced', 'Equilibrado corpo todo'], ['strength', 'Máquinas de musculação'], ['lower', 'Pernas e glúteos'], ['functional', 'Funcional e polias'], ['freeweights', 'Peso livre']]
    .map(([v, l]) => `<label class="recommend-check"><input type="checkbox" name="focus" value="${v}" ${v === 'balanced' ? 'checked' : ''}><span>${l}</span></label>`).join('');
  const ufs = UF_OPTIONS.map((uf) => `<option value="Brasil · ${uf}">${uf}</option>`).join('');
  return `<main class="page-main recommend-page"><section class="page-intro"><div class="breadcrumbs"><a href="/pt/">Início</a><span>/</span><span>Recomendador</span></div><span class="section-overline">RECOMENDADOR ONLINE</span><h1>Conte seu espaço.<br>Receba sua lista.</h1><p>Tipo de academia, metragem, foco e orçamento: geramos na hora sua lista por áreas a partir dos 335 modelos do catálogo, com quantidades e preços de referência, e enviamos o PDF para o seu e-mail.</p></section>
  <section class="recommend-steps"><div><strong>1</strong><span>Descreva sua academia</span><p>Comercial, studio, hotel ou casa, e a metragem.</p></div><div><strong>2</strong><span>Veja a lista na hora</span><p>Modelos reais por área, com quantidades.</p></div><div><strong>3</strong><span>PDF no seu e-mail</span><p>A mesma lista em PDF para compartilhar ou orçar.</p></div></section>
  ${h.videoBlock(h.videoBySlug('lista-equipamentos-por-metragem'), 'Como funciona o recomendador')}
  <section class="inquiry-panel recommend-panel"><div class="inquiry-copy"><span class="section-overline">SEUS REQUISITOS</span><h2>Criar minha lista.</h2><p>A lista se ajusta à metragem, alunos e orçamento. Preços de referência de catálogo em USD; orçamento final, frete e prazo a confirmar.</p><div class="contact-lines"><div><span>E-mail</span><b>wderfitness@gmail.com</b></div><div><span>WhatsApp</span><b><a href="${WA}" target="_blank" rel="noopener">+86 136 1642 7825</a></b></div></div></div>
  <form class="inquiry-form recommend-form" data-form="recommend">
  <label>Tipo de academia<select name="gymType" required><option value="home">Academia em casa</option><option value="commercial" selected>Academia comercial</option><option value="hotel">Hotel / hospedagem</option><option value="studio">Studio de treinamento</option></select></label>
  <label>Metragem<span class="recommend-area"><input name="area" type="number" min="5" max="100000" step="1" required placeholder="Ex.: 300"><select name="areaUnit" aria-label="Unidade"><option value="m2" selected>m²</option><option value="ft2">ft²</option></select></span></label>
  <fieldset class="full-span recommend-focus"><legend>Foco principal (marque quantos quiser)</legend><div class="recommend-checks">${focusOptions}</div></fieldset>
  <label>Alunos previstos<input name="users" type="number" min="0" max="10000" placeholder="Ex.: 300"></label>
  <label>Orçamento (USD)<select name="budget"><option value="">Não especificado</option><option value="under-5k">Menos de $5.000</option><option value="5k-15k">$5.000-$15.000</option><option value="15k-30k">$15.000-$30.000</option><option value="30k-60k">$30.000-$60.000</option><option value="60k-plus">Mais de $60.000</option></select></label>
  <label>Série preferida<select name="series"><option value="">Qualquer (W1-W5)</option><option value="W1">Série W1</option><option value="W2">Série W2</option><option value="W3">Série W3</option><option value="W4">Série W4</option><option value="W5">Série W5</option></select></label>
  <label>Estado (UF)<select name="country"><option value="">Selecione seu estado</option>${ufs}<option value="Outro país">Outro país</option></select></label><label>Cidade / porto<input name="city" maxlength="120" placeholder="Ex.: Curitiba · porto de Paranaguá"></label>
  <label>Seu nome<input name="name" autocomplete="name" maxlength="100" placeholder="Seu nome"></label>
  <label>E-mail para o PDF<input name="email" type="email" autocomplete="email" required maxlength="200" placeholder="nome@empresa.com.br"></label>
  <label>WhatsApp (enviamos a lista por lá também)<input name="whatsapp" autocomplete="tel" maxlength="80" placeholder="+55 + DDD + número"></label>
  <label class="recommend-check recommend-custom"><input type="checkbox" name="customization" value="1"><span>Quero personalização (cores de estrutura e estofado)</span></label>
  <label class="full-span">Observações (opcional)<textarea name="notes" rows="3" maxlength="1000" placeholder="Altura do teto, data de inauguração, marcas que você gosta…"></textarea></label>
  <label class="recommend-honeypot" aria-hidden="true">Site<input name="website_url" tabindex="-1" autocomplete="off"></label>
  <button class="button button-dark full-span" type="submit">Gerar minha lista de equipamentos <span>↗</span></button>
  <p class="form-response full-span" aria-live="polite"></p>
  <p class="form-hint full-span">Sua lista aparece aqui na hora e o PDF chega por e-mail. Sem spam: um e-mail com sua lista e possível contato sobre o projeto.</p>
  </form></section>
  <section class="recommend-result" data-recommend-result hidden></section>
  <section class="recommend-guide"><div class="section-heading"><div><span class="section-overline">GUIA DE PLANEJAMENTO</span><h2>O que cada espaço pede.</h2></div><a class="text-link" href="/pt/blog/quanto-custa-montar-academia-no-brasil">Custo por tamanho <span>↗</span></a></div>
  <div class="table-wrap"><table class="recommend-table"><thead><tr><th>Espaço</th><th>Estações típicas</th><th>Observação</th></tr></thead><tbody>
  <tr><td>Casa 20-40 m²</td><td>Smith multifuncional, polia funcional, banco regulável</td><td>Estações multifuncionais economizam espaço.</td></tr>
  <tr><td>Hotel 50-120 m²</td><td>Polia funcional, leg press, peito/costas/ombro, bancos</td><td>Máquinas guiadas e silenciosas para hóspedes.</td></tr>
  <tr><td>Studio 100-250 m²</td><td>2 racks, Smith, polia, elevação pélvica, hack squat, bancos</td><td>Duplique as estações com fila na aula.</td></tr>
  <tr><td>Comercial 300-500 m²</td><td>Smith e racks, 2 polias, linha de musculação, área de pernas</td><td>Calcule 4-8 m² por estação com circulação.</td></tr>
  <tr><td>Comercial 700 m² ou mais</td><td>Racks, polias e bancos duplicados; 3-5 modelos por grupo</td><td>Zoneie: racks, máquinas, pernas, peso livre.</td></tr>
  </tbody></table></div></section>
  <section class="recommend-faq"><span class="section-overline">PERGUNTAS</span><h2>Antes de gerar sua lista.</h2>${h.faqList(PT_FAQS.slice(0, 4))}</section>
  ${h.ctaBand('/pt/recomendador')}</main>`;
}

function blogListPt(ctx) {
  const h = helpers(ctx);
  return `<main class="page-main"><section class="page-intro"><div class="breadcrumbs"><a href="/pt/">Início</a><span>/</span><span>Blog</span></div><span class="section-overline">BLOG WDER EM PORTUGUÊS</span><h1>Decisões de equipamento com dados do Brasil.</h1><p>Mercado fitness brasileiro, custo de montagem, importação da China com impostos e marcas premium x OEM. Cifras de mercado orientativas; confirme seu orçamento por projeto.</p></section>
  ${h.videoBlock(h.videoBySlug('mercado-fitness-brasil-62-mil-academias'), 'Vídeo em destaque do blog')}
  <div class="blog-grid">${PT_POSTS.map(h.blogCard).join('')}</div></main>`;
}
function blogTablePt(ctx, table) {
  const { e } = helpers(ctx);
  if (!table) return '';
  return `<div class="blog-table-wrap"><table class="blog-table">${table.caption ? `<caption>${e(table.caption)}</caption>` : ''}<thead><tr>${table.headers.map((x) => `<th>${e(x)}</th>`).join('')}</tr></thead><tbody>${table.rows.map((row) => `<tr>${row.map((cell) => `<td>${e(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function blogPostPt(ctx, post) {
  const h = helpers(ctx); const { e } = h;
  if (!post) return notFoundPt(ctx);
  const related = PT_POSTS.filter((p) => p.slug !== post.slug);
  const body = post.sections.map((s, i) => `<section id="secao-${i + 1}"><h2>${e(s.heading)}</h2>${s.paragraphs.map((p) => `<p>${e(p)}</p>`).join('')}${s.list ? `<ul>${s.list.map((x) => `<li>${e(x)}</li>`).join('')}</ul>` : ''}${blogTablePt(ctx, s.table)}</section>`).join('');
  return `<main class="page-main"><div class="breadcrumbs"><a href="/pt/">Início</a><span>/</span><a href="/pt/blog">Blog</a><span>/</span><span>${e(post.title)}</span></div>
  <article><header class="page-intro"><span class="section-overline">${e(post.category)}</span><h1>${e(post.title)}</h1><p>${e(post.excerpt)}</p><span class="blog-meta">WDER Fitness Equipment · Publicado ${e(post.publishedAt)} · ${post.readingMinutes} min de leitura</span></header>
  <figure class="blog-hero"><img src="${e(post.heroImage)}" alt="${e(post.heroAlt)}"><figcaption>${e(post.heroAlt)}</figcaption></figure>
  ${h.videoBlock(h.videoBySlug(post.videoSlug), 'Vídeo deste tema em português')}
  <div class="blog-layout"><div class="blog-body"><div class="blog-answer"><strong>Resposta breve:</strong> ${e(post.answerBox)}</div>
  <div class="blog-takeaways"><strong>Pontos-chave</strong><ul>${post.keyTakeaways.map((x) => `<li>${e(x)}</li>`).join('')}</ul></div>
  ${body}<section><h2>Perguntas frequentes</h2>${h.faqList(post.faqs)}</section></div>
  <aside class="blog-sidebar"><nav class="blog-toc"><strong>Nesta página</strong>${post.sections.map((s, i) => `<a href="#secao-${i + 1}">${i + 1}. ${e(s.heading)}</a>`).join('')}</nav>
  <div class="sidebar-panel sidebar-cta"><span class="section-overline">ORÇAMENTO</span><h3>Planejando academia ou importação?</h3><p>Envie metragem, lista de modelos e cidade de destino.</p><a class="button button-dark" href="/pt/orcamento?sourcePage=${encodeURIComponent(`/pt/blog/${post.slug}`)}">Pedir orçamento <span>↗</span></a></div>
  ${post.relatedLinks?.length ? `<nav class="blog-toc"><strong>Páginas relacionadas</strong>${post.relatedLinks.map((l) => `<a href="${e(l.href)}">${e(l.label)} ↗</a>`).join('')}</nav>` : ''}</aside></div></article>
  ${contentProductLinksPt(ctx, productsForContentPt(ctx, `${post.title} ${post.category} ${post.sections.map((x) => x.heading).join(' ')}`, 4), 'Equipamentos para este guia.')}<section><h2>Mais do blog</h2><div class="blog-grid">${related.map(h.blogCard).join('')}</div></section></main>`;
}

function videosPt(ctx) {
  const h = helpers(ctx);
  return `<main class="page-main"><section class="page-intro"><div class="breadcrumbs"><a href="/pt/">Início</a><span>/</span><span>Vídeos</span></div><span class="section-overline">VÍDEOS EM PORTUGUÊS</span><h1>Guias de compra em vídeo, com o Alex.</h1><p>Mercado brasileiro, custo de montagem, importação e impostos, marcas, personalização e equipamentos por área — em menos de um minuto cada, com transcrição completa.</p></section>
  <div class="home-video-grid count-6">${PT_VIDEOS.map(h.videoCard).join('')}</div></main>`;
}
function videoDetailPt(ctx, video) {
  const h = helpers(ctx); const { e } = h;
  if (!video) return notFoundPt(ctx);
  const points = video.keyPoints.map((p, i) => `<li><span>0${i + 1}</span>${e(p)}</li>`).join('');
  return `<main class="page-main video-detail-page"><div class="breadcrumbs"><a href="/pt/">Início</a><span>/</span><a href="/pt/videos">Vídeos</a><span>/</span><span>${e(video.title)}</span></div>
  <section class="video-detail-heading"><span class="section-overline">VÍDEO WDER EM PORTUGUÊS</span><h1>${e(video.title)}</h1><p>${e(video.summary)}</p></section>
  <section class="video-detail-media"><video class="video-player" controls playsinline preload="none" poster="/assets/blog-ai/${e(video.poster)}" src="/uploads/videos/${e(video.file)}">Seu navegador não suporta vídeo HTML.</video></section>
  <div class="video-reading-grid"><div class="video-main-copy">
  <section class="article-section"><span class="section-overline">PONTOS-CHAVE</span><h2>O que este guia cobre.</h2><ul class="takeaway-list">${points}</ul></section>
  <section class="article-section"><span class="section-overline">TRANSCRIÇÃO EM PORTUGUÊS</span><h2>Leia o texto completo.</h2><div class="transcript-box"><p>${e(video.transcript)}</p></div></section>
  <section class="article-section"><span class="section-overline">PERGUNTAS DE COMPRADORES</span><h2>Respostas diretas.</h2>${h.faqList(video.faqs)}</section></div>
  <aside class="video-sidebar"><div class="sidebar-panel"><span class="section-overline">PÁGINA RELACIONADA</span><h3>${e(video.relatedLabel)}</h3><a class="text-link" href="${e(video.related)}">Ir à página <span>↗</span></a></div>
  <div class="sidebar-panel sidebar-cta"><span class="section-overline">ORÇAMENTO</span><h3>Peça seu orçamento em português.</h3><p>Cidade, metragem e lista de modelos.</p><a class="button button-dark" href="/pt/orcamento?sourcePage=${encodeURIComponent(`/pt/videos/${video.slug}`)}">Pedir orçamento <span>↗</span></a></div></aside></div>
  ${contentProductLinksPt(ctx, productsForContentPt(ctx, `${video.title} ${video.summary || ''}`, 4), 'Modelos deste guia.')}${inquiryFormPt(ctx, { sourcePage: `/pt/videos/${video.slug}` })}</main>`;
}

const SOLUTIONS_PT = {
  '': { title: 'Soluções por tipo de projeto', intro: 'Cada formato compra uma lista diferente. Escolha seu projeto e parta de uma mistura testada de estações; depois ajuste no recomendador.' },
  'academias-comerciais': { title: 'Academias comerciais e clubes', intro: 'De 300 a 1.000 m² ou mais: racks e Smith duplicados, linha de musculação completa, área de pernas e glúteos e polias suficientes para o horário de pico.', points: ['300-500 m²: Smith e racks, 2 polias, área de pernas completa', '700 m²+: áreas duplicadas e 3-5 modelos por grupo muscular', 'Cores da sua rede em toda a linha, com códigos de pedido', 'Peças de desgaste no mesmo embarque para não parar'] },
  'studios': { title: 'Studios boutique e personal trainer', intro: 'Em 100-250 m² vence a estação multifuncional e um visual com suas cores que fotografe bem para captar alunos nas redes sociais.', points: ['Smith multifuncional como estação central', 'Elevação pélvica e hack squat para o treino feminino', 'Estofados coloridos para identidade do studio', 'Lista enxuta, giro rápido de turma'] },
  'importadores-distribuidores': { title: 'Importadores e distribuidores', intro: 'Séries completas W1-W5, marca própria, cores por código e embalagem de exportação para contêineres mistos bem montados.', points: ['335 modelos para construir sua linha e sua margem', 'Contêiner misto 40HQ planejado por volume e peso', 'Marca própria e logotipo conforme quantidade', 'Atendimento em português e orçamento por escrito'] },
  'hoteis': { title: 'Hotéis e projetos de hospedagem', intro: 'Máquinas guiadas, silenciosas e de baixa manutenção para hóspedes que treinam sem supervisão.', points: ['50 m²: Smith multifuncional ou polia, halteres e banco', '120 m²: linha guiada completa e área de pernas', 'Acabamento discreto nas cores do hotel', 'Manutenção simples e peças de desgaste previstas'] },
};
function solutionsPt(ctx, slug) {
  const h = helpers(ctx); const { e } = h;
  const sol = SOLUTIONS_PT[slug || ''];
  if (!sol) return notFoundPt(ctx);
  const cards = Object.entries(SOLUTIONS_PT).filter(([k]) => k).map(([k, s]) => `<article class="solution-card"><h3><a href="/pt/solucoes/${k}">${e(s.title)}</a></h3><p>${e(s.intro)}</p><a class="text-link" href="/pt/solucoes/${k}">Ver solução <span>↗</span></a></article>`).join('');
  const featured = ['WDER-W1-001', 'WDER-W2-054', 'WDER-W5-002', 'WDER-W1-045'].map((m) => ctx.data.products.find((p) => p.model === m)).filter(Boolean);
  return `<main class="page-main"><section class="page-intro"><div class="breadcrumbs"><a href="/pt/">Início</a><span>/</span><a href="/pt/solucoes">Soluções</a>${slug ? `<span>/</span><span>${e(sol.title)}</span>` : ''}</div><span class="section-overline">SOLUÇÕES WDER</span><h1>${e(sol.title)}</h1><p>${e(sol.intro)}</p></section>
  ${h.videoBlock(h.videoBySlug('solucoes-academias-studios-importadores'))}
  ${sol.points ? `<section class="section"><span class="section-overline">PONTO DE PARTIDA</span><h2>Mistura orientativa por tamanho.</h2><ul class="takeaway-list">${sol.points.map((p, i) => `<li><span>0${i + 1}</span>${e(p)}</li>`).join('')}</ul></section>` : `<section class="section"><div class="solution-grid">${cards}</div></section>`}
  <section class="section"><div class="section-heading"><div><span class="section-overline">DO CATÁLOGO</span><h2>Modelos para começar.</h2></div><a class="text-link" href="/pt/produtos">Ver catálogo <span>↗</span></a></div><div class="product-grid">${featured.map(h.productCard).join('')}</div></section>
  ${h.ctaBand(slug ? `/pt/solucoes/${slug}` : '/pt/solucoes')}</main>`;
}

function aboutPt(ctx) {
  const h = helpers(ctx);
  return `<main class="page-main"><section class="page-intro"><div class="breadcrumbs"><a href="/pt/">Início</a><span>/</span><span>Sobre a WDER</span></div><span class="section-overline">SOBRE A WDER</span><h1>Fabricante de equipamentos profissionais de musculação.</h1><p>Fornecemos direto da fábrica para distribuidores, atacadistas, donos de academia e representantes — agora com atendimento e conteúdo em português brasileiro.</p></section>
  <figure class="blog-hero"><img src="/assets/blog-ai/pt-alex-container.webp" alt="Alex no armazém de exportação da WDER ao lado de contêiner (imagem ilustrativa gerada)"><figcaption>Imagem ilustrativa gerada.</figcaption></figure>
  ${h.videoBlock(h.videoBySlug('sobre-wder-fabricante'))}
  <section class="section"><div class="home-company-metrics"><div><strong>335</strong><span>Modelos de catálogo</span></div><div><strong>W1-W5</strong><span>Séries de equipamentos</span></div><div><strong>25 + 19</strong><span>Cores e estofados</span></div></div>
  <p>A base de fabricação fica em Ningjin, Dezhou, Shandong (China), conforme o perfil publicado da empresa, com serviço OEM/ODM, inspeção de qualidade e embalagem de exportação. Neste site mostramos especificações e preços de referência de catálogo; condições finais, prazos e personalização são confirmados por pedido, por escrito.</p>
  <p>Atendimento em português: e-mail <a href="mailto:wderfitness@gmail.com">wderfitness@gmail.com</a> e WhatsApp <a href="${WA}" target="_blank" rel="noopener">+86 136 1642 7825</a>.</p></section>
  <section class="section"><span class="section-overline">PERGUNTAS</span><h2>Antes de escrever para a gente.</h2>${h.faqList(PT_FAQS.slice(0, 4))}</section>
  ${h.ctaBand('/pt/sobre-wder')}</main>`;
}

function faqPt(ctx) {
  const h = helpers(ctx);
  return `<main class="page-main"><section class="page-intro"><div class="breadcrumbs"><a href="/pt/">Início</a><span>/</span><span>Perguntas frequentes</span></div><span class="section-overline">PERGUNTAS FREQUENTES</span><h1>Respostas diretas para compradores brasileiros.</h1><p>Preços de catálogo, personalização, importação, prazos e orçamento em português.</p></section>
  ${h.videoBlock(h.videoBySlug('perguntas-frequentes-compradores'))}
  ${h.faqList(PT_FAQS)}
  ${inquiryFormPt(ctx, { sourcePage: '/pt/perguntas-frequentes' })}</main>`;
}

function inquiryPt(ctx, url) {
  const h = helpers(ctx);
  const slug = url.searchParams.get('product') || '';
  const product = ctx.data.products.find((p) => p.slug === slug);
  return `<main class="page-main"><section class="page-intro inquiry-intro"><div class="breadcrumbs"><a href="/pt/">Início</a><span>/</span><span>Orçamento</span></div><span class="section-overline">CONTATO WDER EM PORTUGUÊS</span><h1>Peça o orçamento do seu projeto.</h1><p>Empresa, cidade e porto de destino, modelos e quantidades. Respondemos com orçamento e próximos passos.</p></section>
  ${h.videoBlock(h.videoBySlug('lista-equipamentos-por-metragem'), 'Antes de escrever: monte sua lista em 1 minuto')}
  ${inquiryFormPt(ctx, { productId: product?.id || '', sourcePage: url.searchParams.get('sourcePage') || '/pt/orcamento' })}</main>`;
}

function notFoundPt(ctx) {
  const h = helpers(ctx);
  return `<main class="page-main"><section class="page-intro"><span class="section-overline">404 · PÁGINA NÃO ENCONTRADA</span><h1>Página não encontrada.</h1><p>A página que você procura não existe na versão em português. Explore o catálogo de 335 modelos, monte sua lista por metragem ou fale no WhatsApp.</p><p><a class="button button-dark" href="/pt/produtos">Ver produtos <span>↗</span></a> <a class="button button-quiet" href="/pt/recomendador">Montar minha lista</a> <a class="button button-quiet" href="/pt/blog">Blog em português</a> <a class="button button-quiet" href="${waText('Olá WDER, quero um orçamento de equipamentos.')}" target="_blank" rel="noopener">WhatsApp WDER</a></p></section>
  ${h.videoBlock(h.videoBySlug('equipamentos-academia-brasil-wder'))}</main>`;
}

function renderPt(pathname, url, ctx) {
  const seg = pathname.split('/').filter(Boolean); // ['pt', ...]
  const rest = seg.slice(1);
  if (rest.length === 0) return homePt(ctx);
  if (rest[0] === 'produtos' && !rest[1]) return productsPt(ctx, url);
  if (rest[0] === 'produtos' && rest[1]) return productDetailPt(ctx, ctx.data.products.find((p) => p.slug === rest[1]));
  if (rest[0] === 'personalizacao') return customizationPt(ctx);
  if (rest[0] === 'recomendador') return recommendPt(ctx);
  if (rest[0] === 'orcamento' || rest[0] === 'contato') return inquiryPt(ctx, url);
  if (rest[0] === 'blog' && !rest[1]) return blogListPt(ctx);
  if (rest[0] === 'blog' && rest[1]) return blogPostPt(ctx, PT_POSTS.find((p) => p.slug === rest[1]));
  if (rest[0] === 'videos' && !rest[1]) return videosPt(ctx);
  if (rest[0] === 'videos' && rest[1]) return videoDetailPt(ctx, PT_VIDEOS.find((v) => v.slug === rest[1]));
  if (rest[0] === 'solucoes') return solutionsPt(ctx, rest[1] || '');
  if (rest[0] === 'sobre-wder') return aboutPt(ctx);
  if (rest[0] === 'perguntas-frequentes') return faqPt(ctx);
  return notFoundPt(ctx);
}

function seoPt(pathname, ctx) {
  const site = ctx.siteUrl();
  const org = { '@context': 'https://schema.org', '@type': 'Organization', sameAs: ['https://www.instagram.com/lifefitnessssupply/','https://www.youtube.com/@lifefitnesssupply','https://www.tiktok.com/@wderfitnessmanufacturer','https://www.pinterest.com/lifefitnesssupply/','https://www.linkedin.com/company/wder-fitness-equipment-manufacturer','https://x.com/Abnerlikefitnes'],  name: 'WDER Fitness Equipment', url: `${site}/pt/`, inLanguage: 'pt-BR', email: 'wderfitness@gmail.com', contactPoint: { '@type': 'ContactPoint', contactType: 'sales', telephone: '+86 136 1642 7825', availableLanguage: ['pt-BR', 'es', 'en'] } };
  const schema = [org];
  let title = 'Equipamentos para academias no Brasil | WDER';
  let description = '335 modelos de musculação para distribuidores e academias no Brasil. Contêiner misto, marca própria, preço em USD e WhatsApp em português.';
  let image = '/assets/blog-ai/pt-hero-academia.webp';
  let ogType = 'website';
  const seg = pathname.split('/').filter(Boolean);
  const rest = seg.slice(1);
  const faqSchema = (faqs) => ({ '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: 'pt-BR', mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })) });
  if (rest[0] === 'produtos' && rest[1]) {
    const p = ctx.data.products.find((x) => x.slug === rest[1]);
    if (p) {
      const generated = productSeoPt(p, namePt(p));
      title = generated.title;
      description = generated.description;
      image = p.image || image;
      schema.push({ '@context': 'https://schema.org', '@type': 'Product', name: `${namePt(p)} ${p.model}`, sku: p.model, description: generated.description, category: catLabel(p.category), inLanguage: 'pt-BR', brand: { '@type': 'Brand', name: 'WDER Fitness Equipment' }, image: p.image ? `${site}${p.image}` : undefined, offers: { '@type': 'Offer', url: `${site}/pt/produtos/${p.slug}`, priceCurrency: 'USD', price: Number(p.priceUsd || 0), itemCondition: 'https://schema.org/NewCondition', availability: 'https://schema.org/PreOrder', shippingDetails: ["BR"].map((cc) => ({ '@type': 'OfferShippingDetails', shippingDestination: { '@type': 'DefinedRegion', addressCountry: cc }, deliveryTime: { '@type': 'ShippingDeliveryTime', handlingTime: { '@type': 'QuantitativeValue', minValue: 15, maxValue: 45, unitCode: 'DAY' }, transitTime: { '@type': 'QuantitativeValue', minValue: 30, maxValue: 75, unitCode: 'DAY' } } })), hasMerchantReturnPolicy: { '@type': 'MerchantReturnPolicy', applicableCountry: ["BR"], returnPolicyCategory: 'https://schema.org/MerchantReturnNotPermitted' }, seller: { '@type': 'Organization', name: 'WDER Fitness Equipment' } } });
    }
  } else if (rest[0] === 'produtos') {
    title = 'Catálogo de equipamentos profissionais: 335 modelos | WDER';
    description = 'Catálogo WDER em português: máquinas de musculação, racks e Smith, pernas e glúteos, bancos e peso livre nas séries W1-W5, com preços de referência em USD.';
  } else if (rest[0] === 'personalizacao') {
    title = 'Personalização: 25 cores de estrutura e 19 estofados | WDER';
    description = 'Personalize seus equipamentos WDER com 25 cores de pintura eletrostática e 19 estofados de microfibra, com códigos de pedido para sua marca.';
    image = '/assets/blog-ai/pt-studio-rio.webp';
  } else if (rest[0] === 'recomendador') {
    title = 'Recomendador de equipamentos por metragem | WDER';
    description = 'Monte sua lista de equipamentos por áreas conforme tipo de academia, metragem e orçamento, com PDF no e-mail. Em português, para o Brasil.';
    schema.push({ '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Recomendador WDER', url: `${site}/pt/recomendador`, inLanguage: 'pt-BR', applicationCategory: 'BusinessApplication', operatingSystem: 'Web', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } });
    schema.push(faqSchema(PT_FAQS.slice(0, 4)));
  } else if (rest[0] === 'blog' && rest[1]) {
    const post = PT_POSTS.find((p) => p.slug === rest[1]);
    if (post) {
      const blogSeoTitles = {
        'mercado-fitness-brasil-2026-62-mil-academias': 'Mercado fitness no Brasil: 62 mil academias | Blog WDER',
        'quanto-custa-montar-academia-no-brasil': 'Quanto custa montar uma academia no Brasil | Blog WDER',
        'importar-equipamentos-academia-china-brasil-impostos': 'Importar equipamentos da China: impostos | Blog WDER',
        'marcas-premium-ou-equipamento-oem-brasil': 'Marcas premium ou OEM no Brasil | Blog WDER',
      };
      title = blogSeoTitles[post.slug] || `${post.title} | WDER`;
      description = post.excerpt;
      image = post.heroImage;
      ogType = 'article';
      schema.push({ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.title, description: post.excerpt, inLanguage: 'pt-BR', image: `${site}${post.heroImage}`, datePublished: isoDateTime(post.publishedAt), dateModified: isoDateTime(post.updatedAt), author: { '@type': 'Organization', name: 'WDER Fitness Equipment', url: site }, mainEntityOfPage: `${site}/pt/blog/${post.slug}`, articleSection: post.category });
      schema.push(faqSchema(post.faqs));
    }
  } else if (rest[0] === 'blog') {
    title = 'Blog de equipamentos para academias em português | WDER';
    description = 'Mercado fitness no Brasil, custo de montagem, importação da China com impostos e marcas premium x OEM, com dados e vídeos em português.';
    schema.push({ '@context': 'https://schema.org', '@type': 'Blog', name: 'Blog WDER em português', url: `${site}/pt/blog`, inLanguage: 'pt-BR', blogPost: PT_POSTS.map((p) => ({ '@type': 'BlogPosting', headline: p.title, url: `${site}/pt/blog/${p.slug}`, datePublished: isoDateTime(p.publishedAt) })) });
  } else if (rest[0] === 'videos' && rest[1]) {
    const v = PT_VIDEOS.find((x) => x.slug === rest[1]);
    if (v) {
      title = `${v.title} | Vídeo WDER`;
      description = v.summary;
      image = `/assets/blog-ai/${v.poster}`;
      ogType = 'video.other';
      schema.push({ '@context': 'https://schema.org', '@type': 'VideoObject', name: v.title, description: v.summary, transcript: v.transcript, inLanguage: 'pt-BR', contentUrl: `${site}/uploads/videos/${v.file}`, thumbnailUrl: `${site}/assets/blog-ai/${v.poster}`, uploadDate: isoDateTime(v.publishedAt || '2027-01-02') });
      schema.push(faqSchema(v.faqs));
    }
  } else if (rest[0] === 'videos') {
    title = 'Vídeos de equipamentos para academias em português | WDER';
    description = 'Guias em vídeo em português com o Alex: custo de montagem, importação e impostos, marcas, personalização e equipamentos por área.';
  } else if (rest[0] === 'solucoes') {
    const sol = SOLUTIONS_PT[rest[1] || ''];
    title = `${sol ? sol.title : 'Soluções'} | WDER em português`;
    description = sol ? sol.intro : description;
  } else if (rest[0] === 'sobre-wder') {
    title = 'Sobre a WDER: fabricante de equipamentos profissionais | WDER';
    description = 'A WDER fabrica equipamentos profissionais de musculação: 335 modelos, séries W1-W5, personalização de cores e atendimento em português para o Brasil.';
    schema.push({ '@context': 'https://schema.org', '@type': 'AboutPage', name: 'Sobre a WDER', url: `${site}/pt/sobre-wder`, inLanguage: 'pt-BR' });
  } else if (rest[0] === 'perguntas-frequentes') {
    title = 'Perguntas frequentes de compradores | WDER em português';
    description = 'Preços de catálogo, personalização, importação para o Brasil, prazos e orçamento em português.';
    schema.push(faqSchema(PT_FAQS));
  } else if (rest[0] === 'orcamento' || rest[0] === 'contato') {
    title = 'Pedir orçamento de equipamentos | WDER em português';
    description = 'Envie seu projeto em português: cidade e porto de destino, metragem, modelos e quantidades. Resposta com orçamento confirmado.';
  }
  return { title: clampTitle(title), description: clampDescription(description), schema, image, ogType };
}

// hreflang counterparts: only return a URL when a true equivalent page
// exists in the other language (audit S2). Null = omit that alternate.
const SOLUTION_PAIRS_EN_PT = {
  'commercial-gyms': 'academias-comerciais',
  'training-studios': 'studios',
  'importers-distributors': 'importadores-distribuidores',
  'hospitality-projects': 'hoteis',
};
const SOLUTION_PAIRS_ES_PT = {
  'gimnasios-comerciales': 'academias-comerciais',
  'estudios': 'studios',
  'importadores': 'importadores-distribuidores',
  'hoteles': 'hoteis',
};
const STATIC_PAIRS_EN_PT = {
  '/': '/pt/',
  '/products': '/pt/produtos',
  '/customization': '/pt/personalizacao',
  '/recommend': '/pt/recomendador',
  '/inquiry': '/pt/orcamento',
  '/blog': '/pt/blog',
  '/videos': '/pt/videos',
  '/solutions': '/pt/solucoes',
  '/about': '/pt/sobre-wder',
  '/faq': '/pt/perguntas-frequentes',
};
const STATIC_PAIRS_ES_PT = {
  '/es/': '/pt/',
  '/es/productos': '/pt/produtos',
  '/es/personalizacion': '/pt/personalizacao',
  '/es/recomendador': '/pt/recomendador',
  '/es/consulta': '/pt/orcamento',
  '/es/blog': '/pt/blog',
  '/es/videos': '/pt/videos',
  '/es/soluciones': '/pt/solucoes',
  '/es/sobre-wder': '/pt/sobre-wder',
  '/es/preguntas-frecuentes': '/pt/perguntas-frequentes',
};
function ptCounterpart(otherPath) {
  if (STATIC_PAIRS_EN_PT[otherPath]) return STATIC_PAIRS_EN_PT[otherPath];
  if (STATIC_PAIRS_ES_PT[otherPath]) return STATIC_PAIRS_ES_PT[otherPath];
  const seg = otherPath.split('/').filter(Boolean);
  if (seg[0] === 'products' && seg[1] && seg.length === 2) return `/pt/produtos/${seg[1]}`;
  if (seg[0] === 'es' && seg[1] === 'productos' && seg[2] && seg.length === 3) return `/pt/produtos/${seg[2]}`;
  if (seg[0] === 'solutions' && SOLUTION_PAIRS_EN_PT[seg[1]]) return `/pt/solucoes/${SOLUTION_PAIRS_EN_PT[seg[1]]}`;
  if (seg[0] === 'es' && seg[1] === 'soluciones' && SOLUTION_PAIRS_ES_PT[seg[2]]) return `/pt/solucoes/${SOLUTION_PAIRS_ES_PT[seg[2]]}`;
  return null;
}
function enCounterpart(pathname) {
  const seg = pathname.split('/').filter(Boolean);
  const rest = seg.slice(1);
  if (!rest.length) return '/';
  for (const [en, pt] of Object.entries(STATIC_PAIRS_EN_PT)) if (pt === pathname) return en;
  if (rest[0] === 'produtos' && rest[1] && rest.length === 2) return `/products/${rest[1]}`;
  if (rest[0] === 'solucoes' && rest[1]) {
    const en = Object.keys(SOLUTION_PAIRS_EN_PT).find((k) => SOLUTION_PAIRS_EN_PT[k] === rest[1]);
    return en ? `/solutions/${en}` : null;
  }
  if (rest[0] === 'contato') return '/contact';
  return null;
}
function esCounterpart(pathname) {
  const seg = pathname.split('/').filter(Boolean);
  const rest = seg.slice(1);
  if (!rest.length) return '/es/';
  for (const [es, pt] of Object.entries(STATIC_PAIRS_ES_PT)) if (pt === pathname) return es;
  if (rest[0] === 'produtos' && rest[1] && rest.length === 2) return `/es/productos/${rest[1]}`;
  if (rest[0] === 'solucoes' && rest[1]) {
    const es = Object.keys(SOLUTION_PAIRS_ES_PT).find((k) => SOLUTION_PAIRS_ES_PT[k] === rest[1]);
    return es ? `/es/soluciones/${es}` : null;
  }
  if (rest[0] === 'contato') return '/es/contacto';
  return null;
}
function isValidPt(pathname, ctx) {
  const seg = pathname.split('/').filter(Boolean);
  const rest = seg.slice(1);
  if (!rest.length) return true;
  if (rest[0] === 'produtos') return rest.length === 1 || (rest.length === 2 && ctx.data.products.some((p) => p.slug === rest[1]));
  if (rest[0] === 'blog') return rest.length === 1 || (rest.length === 2 && PT_POSTS.some((p) => p.slug === rest[1]));
  if (rest[0] === 'videos') return rest.length === 1 || (rest.length === 2 && PT_VIDEOS.some((v) => v.slug === rest[1]));
  if (rest[0] === 'solucoes') return rest.length === 1 || (rest.length === 2 && Boolean(SOLUTIONS_PT[rest[1]]));
  return rest.length === 1 && ['personalizacao', 'recomendador', 'orcamento', 'contato', 'sobre-wder', 'perguntas-frequentes'].includes(rest[0]);
}

const PT_STATIC_ROUTES = ['/pt/', '/pt/produtos', '/pt/personalizacao', '/pt/recomendador', '/pt/orcamento', '/pt/blog', '/pt/videos', '/pt/solucoes', '/pt/solucoes/academias-comerciais', '/pt/solucoes/studios', '/pt/solucoes/importadores-distribuidores', '/pt/solucoes/hoteis', '/pt/sobre-wder', '/pt/perguntas-frequentes'];

module.exports = { PT_VIDEOS, PT_POSTS, PT_FAQS, PT_STATIC_ROUTES, renderPt, seoPt, enCounterpart, esCounterpart, ptCounterpart, isValidPt, notFoundPt, namePt, catLabel };
