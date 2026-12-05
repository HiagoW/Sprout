// Regras do jogo, sem DOM: sessão de foco, combo, penalidade, sorteios.
window.MA = window.MA || {};

MA.engine = (() => {
  const MIN = 60000;

  const comboFor = (comboMs) => {
    const m = comboMs / MIN;
    let c = MA.COMBO[0];
    for (const step of MA.COMBO) if (m >= step.min) c = step;
    return c;
  };

  const nextCombo = (comboMs) => {
    const m = comboMs / MIN;
    return MA.COMBO.find(s => s.min > m) || null;
  };

  const ownedEffects = (state) => {
    const fx = { seeds: 0, rare: 0 };
    for (const id of state.owned) {
      const it = MA.ITEMS.find(i => i.id === id);
      if (it && it.effect) {
        fx.seeds += it.effect.seeds || 0;
        fx.rare += it.effect.rare || 0;
      }
    }
    return fx;
  };

  const stageIndex = (totalMin) => {
    let idx = 0;
    MA.STAGES.forEach((s, i) => { if (totalMin >= s.min) idx = i; });
    return idx;
  };

  const newSession = (now, goalMin) => ({
    start: now, lastTick: now, focusedMs: 0, comboMs: 0, bestComboMs: 0,
    seeds: 0, lost: 0, pages: 0, goalMin: goalMin || 0, goalHit: false,
    paused: false, awayStart: null, distractions: []
  });

  // Avança o relógio. Só conta tempo com a aba visível e sem pausa.
  // dt é limitado para não contar tempo se um evento de visibilidade falhar.
  const tick = (s, now, fx) => {
    if (s.paused || s.awayStart) { s.lastTick = now; return; }
    const dt = Math.max(0, Math.min(now - s.lastTick, 5000));
    s.lastTick = now;
    const mult = comboFor(s.comboMs).mult * (1 + fx.seeds / 100);
    s.focusedMs += dt;
    s.comboMs += dt;
    s.bestComboMs = Math.max(s.bestComboMs, s.comboMs);
    s.seeds += (dt / MIN) * mult;
    if (s.goalMin && !s.goalHit && s.focusedMs >= s.goalMin * MIN) {
      s.goalHit = true;
      return 'goal';
    }
  };

  const leave = (s, now) => {
    if (s.paused || s.awayStart) return;
    s.awayStart = now;
  };

  // Volta para a aba: aplica a penalidade conforme o tempo fora.
  const comeBack = (s, now, p) => {
    if (!s.awayStart) return null;
    const awaySec = (now - s.awayStart) / 1000;
    s.awayStart = null;
    s.lastTick = now;
    const r = { awaySec, comboLost: false, lost: 0 };
    if (awaySec < p.grace) return r;
    if (awaySec >= p.comboReset) { r.comboLost = s.comboMs > 0; s.comboMs = 0; }
    let pct = 0;
    if (p.loseMore && awaySec >= p.loseMore) pct = p.loseMorePct;
    else if (p.loseSome && awaySec >= p.loseSome) pct = p.loseSomePct;
    if (pct) {
      r.lost = s.seeds * pct / 100;
      s.seeds -= r.lost;
      s.lost += r.lost;
    }
    s.distractions.push({ at: now, sec: Math.round(awaySec), lost: r.lost });
    return r;
  };

  const togglePause = (s, now) => {
    s.paused = !s.paused;
    s.lastTick = now;
    if (s.paused) s.comboMs = 0; // pausa é livre, mas zera o combo
  };

  // Fecha a sessão: bônus de meta e de "o que aprendi".
  const finish = (s, learned) => {
    const base = s.seeds;
    const goalBonus = s.goalHit ? base * 0.10 : 0;
    const learnBonus = learned && learned.trim().length >= 10 ? base * 0.15 : 0;
    return {
      minutes: s.focusedMs / MIN,
      base, goalBonus, learnBonus,
      total: Math.floor(base + goalBonus + learnBonus),
      distractions: s.distractions.length,
      pages: s.pages || 0
    };
  };

  // Sorteia uma espécie. Respeita o habitat: se o estágio ainda não comporta
  // a raridade sorteada, rebaixa e avisa.
  const roll = (odds, stage, fx, rnd = Math.random) => {
    const o = odds.slice();
    const shift = Math.min(fx.rare, o[0]);
    o[0] -= shift; o[2] += shift * 0.7; o[3] += shift * 0.3;
    const keys = ['comum', 'incomum', 'rara', 'lendaria'];
    const sum = o.reduce((a, b) => a + b, 0);
    let x = rnd() * sum, k = 0;
    while (k < 3 && x >= o[k]) { x -= o[k]; k++; }
    const rolled = keys[k];
    let pool = [];
    while (k >= 0) {
      pool = MA.SPECIES.filter(sp => sp.rarity === keys[k] && sp.minStage <= stage);
      if (pool.length) break;
      k--;
    }
    const sp = pool[Math.floor(rnd() * pool.length)];
    return { species: sp, blocked: keys[k] !== rolled ? rolled : null };
  };

  const dayKey = (d = new Date()) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  // Sequência: dias com 10 min ou mais. Hoje ainda pode entrar.
  const STREAK_MIN = 10;
  const streak = (days) => {
    let n = 0;
    const d = new Date();
    if (!(days[dayKey(d)] >= STREAK_MIN)) d.setDate(d.getDate() - 1);
    while (days[dayKey(d)] >= STREAK_MIN) { n++; d.setDate(d.getDate() - 1); }
    return n;
  };

  // Uma página conta como lida após PAGE_SEC segundos de exposição com foco ativo,
  // no máximo PAGES_PER_MIN por minuto focado na sessão.
  const PAGE_SEC = 20, PAGES_PER_MIN = 3;
  const canCountPage = (s) => !!s && !s.paused && !s.awayStart &&
    (s.pages || 0) < Math.max(2, Math.ceil(s.focusedMs / MIN) * PAGES_PER_MIN);

  return { comboFor, nextCombo, ownedEffects, stageIndex, newSession, tick, leave, comeBack, togglePause, finish, roll, dayKey, streak, canCountPage, PAGE_SEC, MIN };
})();
