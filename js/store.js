// Persistência local (localStorage). Tudo fica no navegador deste aparelho.
window.MA = window.MA || {};

MA.store = (() => {
  const KEY = 'mata-atenta:v1';

  const defaults = () => ({
    v: 1,
    wallet: 20,              // sementes de boas-vindas
    totalMin: 0,             // minutos de foco acumulados (movem a restauração)
    owned: [],
    equipped: {},            // slot -> id do item
    skin: MA.SKINS[1],
    shirt: MA.SHIRTS[0],
    album: {},               // id da espécie -> quantas vezes registrada
    todos: [],               // lista "Pra depois"
    days: {},                // 'AAAA-MM-DD' -> minutos
    history: [],             // sessões encerradas
    settings: { penalty: { ...MA.PENALTY_DEFAULT }, sound: true, goal: 25 },
    stats: MA.achievements.defaultStats(),
    achievements: {},        // id -> data de desbloqueio
    title: null,             // título exibido
    pdfs: {},                // chave do arquivo -> { name, numPages, seen: [], last, zoom, done }
    session: null
  });

  // Modo demonstração (index.html?demo): estado de exemplo que nunca é salvo.
  const isDemo = /[?&]demo\b/.test(location.search);
  const demo = () => {
    const d = defaults();
    const today = new Date();
    const key = (k) => { const x = new Date(today); x.setDate(x.getDate() - k); return MA.engine.dayKey(x); };
    const stage = Number((location.search.match(/demo=(\d)/) || [])[1]);
    d.totalMin = Number.isFinite(stage) && MA.STAGES[stage] ? MA.STAGES[stage].min + 20 : 470;
    d.wallet = 320;
    d.owned = ['chapeu-campo', 'colete', 'caderneta', 'lenco'];
    d.equipped = { cabeca: 'chapeu-campo', corpo: 'colete', mao: 'caderneta', pescoco: 'lenco' };
    d.album = { pequi: 2, seriema: 1, tatupeba: 1, cupim: 3, ipe: 1, gralha: 1, tamandua: 1, lobo: 1, lobeira: 1, ema: 1, murici: 1, buriti: 1, arara: 1 };
    Object.assign(d.stats, { sessions: 14, cleanSessions: 4, bestComboMin: 52, bestStreak: 5, pagesRead: 132, pdfsDone: 2, learnedCount: 6, todosAdded: 12, todosDone: 7 });
    d.pdfs = { 'demo': { name: 'Ecologia da Restauração - cap 3.pdf', numPages: 48, seen: Array.from({ length: 33 }, (_, i) => i + 1), last: 34, zoom: 1, done: false } };
    d.todos = [
      { id: 'a', text: 'Pesquisar diferença entre sucessão primária e secundária', done: false, at: 0 },
      { id: 'b', text: 'Pagar conta de luz', done: false, at: 0 },
      { id: 'c', text: 'Responder grupo do estágio', done: true, at: 0 }
    ];
    [52, 0, 75, 40, 95, 30, 60].forEach((m, k) => { if (m) d.days[key(6 - k)] = m; });
    d.history = [
      { at: Date.now() - 3600e3, min: 60, seeds: 78, distr: 1, learned: 'Espécies pioneiras toleram sol pleno e preparam o solo para as secundárias.' },
      { at: Date.now() - 26 * 3600e3, min: 30, seeds: 31, distr: 3, learned: '' }
    ];
    return d;
  };

  const load = () => {
    if (isDemo) return demo();
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaults();
      const d = defaults();
      const s = JSON.parse(raw);
      return { ...d, ...s, stats: { ...d.stats, ...s.stats }, settings: { ...d.settings, ...s.settings, penalty: { ...d.settings.penalty, ...(s.settings || {}).penalty } } };
    } catch (e) {
      return defaults();
    }
  };

  let warned = false;
  const save = (state) => {
    if (isDemo) return;
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { if (!warned) { warned = true; console.warn('Não foi possível salvar', e); } }
  };

  const exportJson = (state) => JSON.stringify({ ...state, session: null }, null, 2);

  const importJson = (text) => {
    const s = JSON.parse(text);
    if (typeof s !== 'object' || s === null || typeof s.wallet !== 'number') throw new Error('Arquivo inválido');
    const d = defaults();
    return { ...d, ...s, session: null };
  };

  return { load, save, defaults, exportJson, importJson, isDemo };
})();
