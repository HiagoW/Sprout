// Conquistas e títulos. Cada condição lê state.stats (contadores) e o estado.
// Tiers: B bronze, P prata, O ouro, D diamante.
window.MA = window.MA || {};

MA.TIERS = {
  B: { label: 'Bronze',   seeds: 15,  color: '#b0703a' },
  P: { label: 'Prata',    seeds: 50,  color: '#8a9aa6' },
  O: { label: 'Ouro',     seeds: 150, color: '#d4a017' },
  D: { label: 'Diamante', seeds: 300, color: '#3fb6c8' }
};

MA.achievements = (() => {
  const uniq = (st) => MA.SPECIES.filter(s => st.album[s.id]).length;
  const hasRarity = (st, r) => MA.SPECIES.some(s => s.rarity === r && st.album[s.id]);
  const maxSame = (st) => Math.max(0, ...Object.values(st.album));

  // [id, nome, descrição, tier, título, condição(stats, state), secreta?]
  const A = (id, name, desc, tier, title, test, secret = false) => ({ id, name, desc, tier, title, test, secret });
  const LIST = [
    A('min60',   'Primeira rebrota',     '60 minutos de foco no total',        'B', 'Muda Teimosa',            (x, s) => s.totalMin >= 60),
    A('min200',  'Capim nativo',         '200 minutos de foco',                'P', 'Broto de Foco',           (x, s) => s.totalMin >= 200),
    A('min600',  'Sombra boa',           '600 minutos de foco',                'P', 'Raiz Profunda',           (x, s) => s.totalMin >= 600),
    A('min2k',   'Floração na seca',     '2.000 minutos de foco',              'O', 'Ipê na Seca',             (x, s) => s.totalMin >= 2000),
    A('min5k',   'Dossel fechado',       '5.000 minutos de foco',              'O', 'Alma de Buriti',          (x, s) => s.totalMin >= 5000),
    A('min10k',  'Bioma inteiro',        '10.000 minutos de foco',             'D', 'Lenda do Cerrado',        (x, s) => s.totalMin >= 10000),
    A('ses1',    'Primeira muda',        'Concluir 1 sessão de 10 min ou mais', 'B', null,                     (x) => x.sessions >= 1),
    A('ses25',   'Rotina de campo',      '25 sessões',                         'P', null,                      (x) => x.sessions >= 25),
    A('ses150',  'Diário de bordo',      '150 sessões',                        'O', 'Gente de Campo',          (x) => x.sessions >= 150),
    A('clean1',  'Sem rasantes',         '1 sessão de 25 min sem distrações',  'B', null,                      (x) => x.cleanSessions >= 1),
    A('clean20', 'Foco de seriema',      '20 sessões de 25 min sem distrações','O', 'Foco Inabalável',         (x) => x.cleanSessions >= 20),
    A('combo45', 'Combo x2',             'Chegar a 45 min seguidos de combo',  'B', null,                      (x) => x.bestComboMin >= 45),
    A('combo90', 'Casca fechada',        '90 min seguidos de combo',           'P', 'Tatu-bola Blindado',      (x) => x.bestComboMin >= 90),
    A('pg50',    'Primeiras folhas',     'Ler 50 páginas aqui dentro',         'B', null,                      (x) => x.pagesRead >= 50),
    A('pg100',   'Traça do Cerrado',     'Ler 100 páginas',                    'B', 'Cupim de Biblioteca',     (x) => x.pagesRead >= 100),
    A('pg500',   'Língua comprida',      'Ler 500 páginas',                    'P', 'Tamanduá de Texto',       (x) => x.pagesRead >= 500),
    A('pg2k',    'Toca funda',           'Ler 2.000 páginas',                  'O', 'Tatu-canastra da Leitura',(x) => x.pagesRead >= 2000),
    A('pg10k',   'Serrapilheira',        'Ler 10.000 páginas',                 'D', 'Bioma de Papel',          (x) => x.pagesRead >= 10000),
    A('pdf1',    'Ciclo fechado',        'Concluir 1 PDF',                     'B', null,                      (x) => x.pdfsDone >= 1),
    A('pdf10',   'Fichário cheio',       'Concluir 10 PDFs',                   'P', 'Fichamento Vivo',         (x) => x.pdfsDone >= 10),
    A('pdf100',  'Biblioteca viva',      'Concluir 100 PDFs',                  'D', 'Herbário Ambulante',      (x) => x.pdfsDone >= 100),
    A('stk3',    'Pegou raiz',           '3 dias seguidos com 10 min ou mais', 'B', null,                      (x) => x.bestStreak >= 3),
    A('stk7',    'Semana de chuva',      '7 dias seguidos',                    'P', null,                      (x) => x.bestStreak >= 7),
    A('stk30',   'Resiste ao fogo',      '30 dias seguidos',                   'O', 'Casca Grossa',            (x) => x.bestStreak >= 30),
    A('stk100',  'Centenária',           '100 dias seguidos',                  'D', 'Pequizeiro Centenário',   (x) => x.bestStreak >= 100),
    A('alb5',    'Caderneta aberta',     'Registrar 5 espécies',               'B', null,                      (x, s) => uniq(s) >= 5),
    A('albR',    'Pegada grande',        'Registrar uma espécie rara',         'P', null,                      (x, s) => hasRarity(s, 'rara')),
    A('albL',    'Avistamento histórico','Registrar uma espécie lendária',     'O', 'Olho de Onça',            (x, s) => hasRarity(s, 'lendaria')),
    A('albAll',  'Inventário completo',  'Registrar todas as espécies',        'D', 'Naturalista do Cerrado',  (x, s) => uniq(s) === MA.SPECIES.length),
    A('st4',     'Mosaico',              'Chegar ao estágio Mosaico de fisionomias', 'P', null,                (x, s) => MA.engine.stageIndex(s.totalMin) >= 4),
    A('st5',     'Vereda viva',          'Restaurar a área por completo',      'O', 'Mão de Vereda',           (x, s) => MA.engine.stageIndex(s.totalMin) >= 5),
    A('todo10',  'Anotei e voltei',      'Anotar 10 itens no Pra depois',      'B', null,                      (x) => x.todosAdded >= 10),
    A('todo50',  'Ninho defendido',      'Concluir 50 itens do Pra depois',    'P', 'Quero-quero do Foco',     (x) => x.todosDone >= 50),
    A('learn10', 'Caderneta de campo',   'Escrever 10 "o que aprendi"',        'B', null,                      (x) => x.learnedCount >= 10),
    A('learn100','Memória de cupinzeiro','Escrever 100 "o que aprendi"',       'O', 'Caderneta Viva',          (x) => x.learnedCount >= 100),
    A('sx_fogo', 'Rebrota pós-fogo',     'Voltar a focar depois de 7 dias parado', 'P', 'Rebrota',            (x) => !!x.comeback, true),
    A('sx_quase','Quase saí',            'Voltar à aba no último segundo, 3 vezes', 'B', 'Gralha Curiosa',     (x) => x.nearMisses >= 3, true),
    A('sx_cupim','Cupinzeiro',           'Registrar a mesma espécie 5 vezes',  'B', null,                      (x, s) => maxSame(s) >= 5, true),
    A('sx_aurora','Canto da seriema',    'Concluir uma sessão antes das 7h',   'B', 'Madrugada Seriema',       (x) => !!x.early, true),
    A('sx_triplo','Dia de mutirão',      '3 sessões limpas no mesmo dia',      'P', null,                      (x) => !!x.tripleDay, true)
  ];

  const defaultStats = () => ({
    sessions: 0, cleanSessions: 0, bestComboMin: 0, bestStreak: 0, lastFocusDay: '',
    pagesRead: 0, pdfsDone: 0, learnedCount: 0, learnedHashes: [],
    todosAdded: 0, todosDone: 0, nearMisses: 0, cleanByDay: {},
    comeback: false, early: false, tripleDay: false
  });

  // Desbloqueia o que ficou verdadeiro. Devolve a lista de novas conquistas.
  const check = (state) => {
    const got = [];
    for (const a of LIST) {
      if (state.achievements[a.id]) continue;
      let ok = false;
      try { ok = a.test(state.stats, state); } catch (e) { ok = false; }
      if (!ok) continue;
      state.achievements[a.id] = Date.now();
      state.wallet += MA.TIERS[a.tier].seeds;
      got.push(a);
    }
    if (got.length && !state.title) {
      const t = got.find(a => a.title);
      if (t) state.title = t.title; // o primeiro título é equipado sozinho
    }
    return got;
  };

  const titles = (state) => LIST.filter(a => a.title && state.achievements[a.id]).map(a => a.title);

  // hash simples para recusar "o que aprendi" repetido
  const hash = (txt) => {
    let h = 0;
    for (const c of txt.toLowerCase().replace(/\s+/g, ' ').trim()) h = (h * 31 + c.charCodeAt(0)) | 0;
    return h;
  };

  return { LIST, defaultStats, check, titles, hash };
})();
