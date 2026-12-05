// Dados fixos do jogo: estágios da restauração, espécies, loja, expedições.
// Tudo aqui é conteúdo; a lógica fica em engine.js. Revisão ecológica: dez/2026.
window.MA = window.MA || {};

MA.APP_NAME = 'Sprout';
MA.CURRENCY = 'sementes';

// Restauração do Cerrado. min = minutos de foco acumulados.
// Os dois últimos estágios são fisionomias (solo, fogo e água), não "mais sucessão".
MA.STAGES = [
  { min: 0,    name: 'Pasto degradado',          text: 'Solo exposto, braquiária e erosão. Tudo começa aqui.' },
  { min: 60,   name: 'Gramíneas nativas',        text: 'O capim nativo volta a cobrir o solo e segura a água.' },
  { min: 180,  name: 'Pioneiras',                text: 'Arbustos e árvores pioneiras sombreiam o chão.' },
  { min: 420,  name: 'Cerrado sentido restrito', text: 'Árvores tortuosas, casca grossa, flores de ipê.' },
  { min: 900,  name: 'Mosaico de fisionomias',   text: 'Campo, cerrado típico e manchas de cerradão convivem. A fauna grande volta a circular.' },
  { min: 1500, name: 'Veredas e matas de galeria', text: 'A água volta: buritis, rio limpo e o mosaico completo.' }
];

// Raridade define só a chance no sorteio. O habitat vem de cada espécie (minStage).
MA.RARITY = {
  comum:    { label: 'Comum',    refund: 0.3 },
  incomum:  { label: 'Incomum',  refund: 0.3 },
  rara:     { label: 'Rara',     refund: 0.35 },
  lendaria: { label: 'Lendária', refund: 0.4 }
};

// kind: planta | ave | mamifero | inseto
// zone: campo | cerrado | toca | galeria | vereda | rio | ceu
// minStage: estágio a partir do qual a espécie tem habitat na área.
// iucn: status global quando conhecido com segurança; vazio caso contrário.
MA.SPECIES = [
  { id: 'cupim',     name: 'Cupim-de-montículo',     sci: 'Cornitermes cumulans',        kind: 'inseto',   rarity: 'comum',    zone: 'campo',   minStage: 0, iucn: '',   fact: 'Engenheiro do solo: seus montes abrigam outras espécies, até larvas de vaga-lume que fazem o cupinzeiro brilhar.' },
  { id: 'queroquero',name: 'Quero-quero',            sci: 'Vanellus chilensis',          kind: 'ave',      rarity: 'comum',    zone: 'campo',   minStage: 0, iucn: 'LC', fact: 'Defende o ninho no chão com voos rasantes e esporões nas asas.' },
  { id: 'seriema',   name: 'Seriema',                sci: 'Cariama cristata',            kind: 'ave',      rarity: 'comum',    zone: 'campo',   minStage: 0, iucn: 'LC', fact: 'Canto que se ouve de longe. Come de gafanhotos a lagartos e cobras, sempre caçando no chão.' },
  { id: 'tatupeba',  name: 'Tatu-peba',              sci: 'Euphractus sexcinctus',       kind: 'mamifero', rarity: 'comum',    zone: 'toca',    minStage: 0, iucn: 'LC', fact: 'Onívoro e escavador; suas tocas são reaproveitadas por outros animais.' },
  { id: 'lobeira',   name: 'Lobeira',                sci: 'Solanum lycocarpum',          kind: 'planta',   rarity: 'comum',    zone: 'campo',   minStage: 1, iucn: '',   fact: 'Pioneira de áreas abertas. O fruto pode passar de meio quilo e é o prato principal do lobo-guará.' },
  { id: 'murici',    name: 'Murici',                 sci: 'Byrsonima crassifolia',       kind: 'planta',   rarity: 'comum',    zone: 'campo',   minStage: 1, iucn: '',   fact: 'Flores amarelas que oferecem óleo, não néctar, às abelhas Centris.' },
  { id: 'pequi',     name: 'Pequizeiro',             sci: 'Caryocar brasiliense',        kind: 'planta',   rarity: 'comum',    zone: 'cerrado', minStage: 2, iucn: '',   fact: 'Fruto símbolo do Cerrado. Polinizado à noite por morcegos. Protegido contra corte em vários estados.' },
  { id: 'barbatimao',name: 'Barbatimão',             sci: 'Stryphnodendron adstringens', kind: 'planta',   rarity: 'comum',    zone: 'cerrado', minStage: 2, iucn: '',   fact: 'Casca rica em taninos, usada tradicionalmente como cicatrizante.' },
  { id: 'cagaita',   name: 'Cagaiteira',             sci: 'Eugenia dysenterica',         kind: 'planta',   rarity: 'comum',    zone: 'cerrado', minStage: 2, iucn: '',   fact: 'Floresce no fim da seca; o fruto é doce e laxativo se comido em excesso.' },
  { id: 'pauterra',  name: 'Pau-terra',              sci: 'Qualea grandiflora',          kind: 'planta',   rarity: 'comum',    zone: 'cerrado', minStage: 2, iucn: '',   fact: 'Acumula alumínio nas folhas, uma adaptação ao solo ácido do Cerrado.' },

  { id: 'ema',       name: 'Ema',                    sci: 'Rhea americana',              kind: 'ave',      rarity: 'incomum',  zone: 'campo',   minStage: 1, iucn: 'NT', fact: 'Maior ave das Américas em peso. O macho choca ovos de várias fêmeas e cuida dos filhotes.' },
  { id: 'tamandua',  name: 'Tamanduá-bandeira',      sci: 'Myrmecophaga tridactyla',     kind: 'mamifero', rarity: 'incomum',  zone: 'campo',   minStage: 1, iucn: 'VU', fact: 'Come até 30 mil formigas e cupins por dia. Sofre com fogo e atropelamento.' },
  { id: 'gralha',    name: 'Gralha-do-campo',        sci: 'Cyanocorax cristatellus',     kind: 'ave',      rarity: 'incomum',  zone: 'ceu',     minStage: 2, iucn: 'LC', fact: 'Vive em bandos barulhentos e dispersa sementes pelo Cerrado.' },
  { id: 'ipe',       name: 'Ipê-amarelo-do-cerrado', sci: 'Handroanthus ochraceus',      kind: 'planta',   rarity: 'incomum',  zone: 'cerrado', minStage: 3, iucn: '',   fact: 'Perde as folhas e floresce em pleno auge da seca.' },
  { id: 'jatoba',    name: 'Jatobá-do-cerrado',      sci: 'Hymenaea stigonocarpa',       kind: 'planta',   rarity: 'incomum',  zone: 'cerrado', minStage: 3, iucn: '',   fact: 'A farinha do fruto alimenta gente e fauna há milhares de anos.' },
  { id: 'tucano',    name: 'Tucano-toco',            sci: 'Ramphastos toco',             kind: 'ave',      rarity: 'incomum',  zone: 'ceu',     minStage: 3, iucn: 'LC', fact: 'O bico enorme ajuda a dissipar calor, como um radiador.' },
  { id: 'buriti',    name: 'Buriti',                 sci: 'Mauritia flexuosa',           kind: 'planta',   rarity: 'incomum',  zone: 'vereda',  minStage: 5, iucn: '',   fact: 'Cresce onde o lençol freático aflora: onde há vereda, há buriti. Alimenta araras e antas.' },
  { id: 'arara',     name: 'Arara-canindé',          sci: 'Ara ararauna',                kind: 'ave',      rarity: 'incomum',  zone: 'vereda',  minStage: 5, iucn: 'LC', fact: 'Faz ninho em buritis mortos nas veredas.' },

  { id: 'veado',     name: 'Veado-campeiro',         sci: 'Ozotoceros bezoarticus',      kind: 'mamifero', rarity: 'rara',     zone: 'campo',   minStage: 1, iucn: 'NT', fact: 'Depende de campos abertos nativos, que viraram lavoura em grande parte.' },
  { id: 'lobo',      name: 'Lobo-guará',             sci: 'Chrysocyon brachyurus',       kind: 'mamifero', rarity: 'rara',     zone: 'campo',   minStage: 2, iucn: 'NT', fact: 'Metade da dieta é fruta, sobretudo a lobeira, que ele dispersa. Na lista brasileira está como Vulnerável.' },
  { id: 'canastra',  name: 'Tatu-canastra',          sci: 'Priodontes maximus',          kind: 'mamifero', rarity: 'rara',     zone: 'toca',    minStage: 3, iucn: 'VU', fact: 'Maior tatu vivo. Suas tocas abrigam dezenas de outras espécies.' },
  { id: 'anta',      name: 'Anta',                   sci: 'Tapirus terrestris',          kind: 'mamifero', rarity: 'rara',     zone: 'galeria', minStage: 5, iucn: 'VU', fact: 'Maior mamífero terrestre do Brasil, "jardineira" que dispersa sementes de buriti.' },

  { id: 'tatubola',  name: 'Tatu-bola',              sci: 'Tolypeutes tricinctus',       kind: 'mamifero', rarity: 'lendaria', zone: 'cerrado', minStage: 3, iucn: 'VU', fact: 'Um dos dois únicos tatus capazes de se fechar numa bola completa. Endêmico do Brasil (Caatinga e Cerrado).' },
  { id: 'onca',      name: 'Onça-pintada',           sci: 'Panthera onca',               kind: 'mamifero', rarity: 'lendaria', zone: 'galeria', minStage: 4, iucn: 'NT', fact: 'Predador de topo. Sua presença indica um ecossistema funcional.' },
  { id: 'vinagre',   name: 'Cachorro-vinagre',       sci: 'Speothos venaticus',          kind: 'mamifero', rarity: 'lendaria', zone: 'galeria', minStage: 4, iucn: 'NT', fact: 'Caça em matilha e é raríssimo de ver. Avistamentos viram notícia.' },
  { id: 'mergulhao', name: 'Pato-mergulhão',         sci: 'Mergus octosetaceus',         kind: 'ave',      rarity: 'lendaria', zone: 'rio',     minStage: 5, iucn: 'CR', fact: 'Uma das aves mais ameaçadas do mundo. Vive em rios encachoeirados de água limpa, como na Serra da Canastra.' }
];

// Expedições compradas com sementes: quanto mais caras, mais chance de raros.
// odds em %: comum, incomum, rara, lendaria
MA.EXPEDITIONS = [
  { id: 'trilha',  name: 'Trilha curta',      price: 15,  odds: [75, 22, 3, 0],   text: 'Uma volta rápida pela área.' },
  { id: 'campo',   name: 'Dia de campo',      price: 50,  odds: [40, 40, 17, 3],  text: 'Transecto completo com anotações.' },
  { id: 'noturna', name: 'Expedição noturna', price: 120, odds: [10, 35, 40, 15], text: 'Os bichos raros saem à noite.' }
];

// Loja do personagem. slot define onde o item aparece; effect é opcional.
// effect: seeds (+% sementes no foco), rare (+pontos de % em rara/lendária)
MA.ITEMS = [
  { id: 'chapeu-palha', slot: 'cabeca',  name: 'Chapéu de palha',        price: 30,  color: '#d9b45a' },
  { id: 'chapeu-campo', slot: 'cabeca',  name: 'Chapéu de campo',        price: 70,  color: '#7a6a3a' },
  { id: 'bone',         slot: 'cabeca',  name: 'Boné da brigada',        price: 45,  color: '#c8462b' },
  { id: 'lenco',        slot: 'pescoco', name: 'Lenço de ipê',           price: 35,  color: '#e8b923' },
  { id: 'colete',       slot: 'corpo',   name: 'Colete de campo',        price: 80,  color: '#6b7a3a' },
  { id: 'jaqueta',      slot: 'corpo',   name: 'Corta-vento',            price: 110, color: '#2f6f8f' },
  { id: 'mochila',      slot: 'costas',  name: 'Mochila cargueira',      price: 90,  color: '#8a4b2a' },
  { id: 'botas',        slot: 'pes',     name: 'Botas de trilha',        price: 50,  color: '#4a3424' },
  { id: 'caderneta',    slot: 'mao',     name: 'Caderneta de campo',     price: 40,  color: '#2f5d3a', effect: { seeds: 5 },  hint: '+5% sementes por foco' },
  { id: 'binoculo',     slot: 'mao',     name: 'Binóculo',               price: 140, color: '#2a2a2a', effect: { rare: 5 },   hint: '+5 pontos de chance em raras' },
  { id: 'armadilha',    slot: 'extra',   name: 'Armadilha fotográfica',  price: 260, color: '#3d4a2a', effect: { rare: 8 },   hint: '+8 pontos em raras e lendárias' },
  { id: 'gps',          slot: 'extra',   name: 'GPS de campo',           price: 180, color: '#c8462b', effect: { seeds: 10 }, hint: '+10% sementes por foco' }
];

MA.SKINS = ['#f2c9a0', '#d9a273', '#a86b42', '#6e4428', '#47291a'];
MA.SHIRTS = ['#3f7d3a', '#d6337f', '#2f6f8f', '#e8b923', '#8a4b2a'];

// Multiplicador de combo por minutos contínuos de foco.
MA.COMBO = [
  { min: 0,  mult: 1.0, label: 'x1' },
  { min: 10, mult: 1.2, label: 'x1,2' },
  { min: 25, mult: 1.5, label: 'x1,5' },
  { min: 45, mult: 2.0, label: 'x2' }
];

// Penalidade por tempo fora da aba (segundos). Ajustável nas configurações.
MA.PENALTY_DEFAULT = { grace: 30, comboReset: 30, loseSome: 180, loseSomePct: 25, loseMore: 600, loseMorePct: 50 };
