// Interface: liga o estado às telas. Regras ficam em engine.js.
{
  const E = MA.engine;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtMin = (m) => m >= 60 ? `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, '0')}` : `${Math.round(m)} min`;
  const fmtClock = (ms) => {
    const t = Math.floor(ms / 1000), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = t % 60;
    const mm = String(m).padStart(2, '0'), ss = String(s).padStart(2, '0');
    return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
  };

  let state = MA.store.load();
  let lastSave = 0;
  const save = (force) => {
    const now = Date.now();
    if (force || now - lastSave > 4000) { MA.store.save(state); lastSave = now; }
  };
  const fx = () => E.ownedEffects(state);
  const stage = () => E.stageIndex(state.totalMin);
  const found = () => MA.SPECIES.filter(s => state.album[s.id]).map(s => s.id);

  // ---------- utilidades de interface ----------
  let toastTimer;
  const toast = (msg) => {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 3800);
  };

  const modal = (html, onReady) => {
    $('modalBody').innerHTML = `<div class="modal">${html}</div>`;
    const d = $('modal');
    if (!d.open) d.showModal();
    if (onReady) onReady(d);
  };
  const closeModal = () => { const d = $('modal'); if (d.open) d.close(); };

  const chime = () => {
    if (!state.settings.sound) return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      [523, 659, 784].forEach((f, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = f; o.type = 'sine';
        g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.15);
        g.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + i * 0.15 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.15 + 0.5);
        o.connect(g).connect(ctx.destination);
        o.start(ctx.currentTime + i * 0.15); o.stop(ctx.currentTime + i * 0.15 + 0.6);
      });
    } catch (e) { /* sem áudio, tudo bem */ }
  };

  const renderWallet = (bump) => {
    $('wallet').textContent = Math.floor(state.wallet);
    if (bump) { const w = $('wallet').parentElement; w.classList.remove('bump'); void w.offsetWidth; w.classList.add('bump'); }
  };

  // ---------- Foco ----------
  const renderStageLine = () => {
    const i = stage(), st = MA.STAGES[i], nx = MA.STAGES[i + 1];
    $('miniScene').innerHTML = MA.scene.landscape(i, { species: found() });
    $('stageName').textContent = st.name;
    if (nx) {
      const pct = (state.totalMin - st.min) / (nx.min - st.min) * 100;
      $('stageBar').style.width = `${Math.min(100, pct)}%`;
      $('stageNext').textContent = `faltam ${fmtMin(nx.min - state.totalMin)}`;
    } else {
      $('stageBar').style.width = '100%';
      $('stageNext').textContent = 'área restaurada';
    }
  };

  const renderGoals = () => {
    const g = state.session ? state.session.goalMin : state.settings.goal;
    document.querySelectorAll('#goals button').forEach(b => {
      b.classList.toggle('on', Number(b.dataset.goal) === g);
      b.disabled = !!state.session;
    });
  };

  const renderTimer = () => {
    const s = state.session;
    const card = $('timerCard');
    $('startBtn').hidden = !!s;
    $('pauseBtn').hidden = !s;
    $('stopBtn').hidden = !s;
    card.classList.toggle('paused', !!(s && s.paused));
    card.classList.toggle('away', !!(s && s.awayStart));
    if (!s) {
      $('time').textContent = state.settings.goal ? fmtClock(state.settings.goal * E.MIN) : '00:00';
      $('combo').textContent = 'Combo x1';
      $('combo').classList.remove('hot');
      $('sessionSeeds').textContent = `${Math.floor(state.wallet)} sementes no bolso`;
      $('timerHint').textContent = `Escolha uma meta e comece. Fora da aba por mais de ${state.settings.penalty.grace} s, o combo zera.`;
      document.title = MA.APP_NAME;
      return;
    }
    // Com meta: contagem regressiva até a meta, depois conta o extra.
    let shown = s.focusedMs;
    let label = '';
    if (s.goalMin && !s.goalHit) shown = s.goalMin * E.MIN - s.focusedMs;
    else if (s.goalMin) label = 'meta cumprida, seguindo: ';
    $('time').textContent = fmtClock(Math.max(0, shown));
    const c = E.comboFor(s.comboMs), n = E.nextCombo(s.comboMs);
    $('combo').textContent = `Combo ${c.label}`;
    $('combo').classList.toggle('hot', c.mult >= 1.5);
    $('sessionSeeds').textContent = `+${Math.floor(s.seeds)} sementes`;
    $('pauseBtn').textContent = s.paused ? 'Continuar' : 'Pausar';
    let hint;
    if (s.paused) hint = 'Pausado. Sem penalidade, mas o combo recomeça.';
    else if (n) hint = `${label}Próximo combo ${n.label} em ${Math.ceil(n.min - s.comboMs / E.MIN)} min. Distrações: ${s.distractions.length}.`;
    else hint = `${label}Combo máximo. Distrações: ${s.distractions.length}.`;
    $('timerHint').textContent = hint;
    document.title = `${$('time').textContent} · ${MA.APP_NAME}`;
  };

  const startSession = () => {
    state.session = E.newSession(Date.now(), state.settings.goal);
    save(true);
    renderGoals(); renderTimer();
  };

  const stopSession = () => {
    const s = state.session;
    if (!s) return;
    E.tick(s, Date.now(), fx());
    if (s.focusedMs < E.MIN) {
      state.session = null; save(true);
      renderGoals(); renderTimer();
      toast('Sessão com menos de 1 minuto: descartada.');
      return;
    }
    s.paused = true; // congela enquanto o resumo está aberto
    const preview = E.finish(s, '');
    modal(`
      <h2>Bom trabalho!</h2>
      <dl class="sum">
        <dt>Tempo focado</dt><dd>${fmtMin(preview.minutes)}</dd>
        <dt>Sementes do foco</dt><dd>${Math.floor(preview.base)}</dd>
        ${s.lost ? `<dt>Perdidas por distração</dt><dd>-${Math.floor(s.lost)}</dd>` : ''}
        ${preview.goalBonus ? `<dt>Meta cumprida (+10%)</dt><dd>+${Math.floor(preview.goalBonus)}</dd>` : ''}
        <dt>Distrações</dt><dd>${s.distractions.length}</dd>
        ${s.pages ? `<dt>Páginas lidas</dt><dd>${s.pages}</dd>` : ''}
      </dl>
      <label for="learned"><b>O que você aprendeu?</b> <span class="hint">Uma frase vale +15% de sementes.</span></label>
      <textarea id="learned" maxlength="400" placeholder="Ex.: espécies pioneiras toleram sol pleno e preparam o solo para as secundárias."></textarea>
      <div class="actions"><button class="ghost" id="mBack" type="button">Voltar ao foco</button><button class="primary" id="mDone" type="button">Guardar sementes</button></div>
    `, () => {
      $('mBack').onclick = () => { s.paused = false; s.lastTick = Date.now(); closeModal(); renderTimer(); };
      $('mDone').onclick = () => completeSession($('learned').value);
    });
  };

  const completeSession = (learned) => {
    const s = state.session;
    const r = E.finish(s, learned);
    const before = stage();
    const st = state.stats;
    const k = E.dayKey();
    const now = new Date();
    // Sequência e volta depois de dias parado (antes de somar o dia de hoje)
    if (r.minutes >= 10 && st.lastFocusDay && st.lastFocusDay !== k) {
      const gap = (new Date(k) - new Date(st.lastFocusDay)) / 864e5;
      if (gap >= 7) st.comeback = true;
    }
    state.wallet += r.total;
    state.totalMin += r.minutes;
    state.days[k] = (state.days[k] || 0) + r.minutes;
    if (r.minutes >= 10) {
      st.sessions++;
      st.lastFocusDay = k;
      if (now.getHours() >= 4 && now.getHours() < 7) st.early = true;
    }
    const clean = r.minutes >= 25 && r.distractions === 0;
    if (clean) {
      st.cleanSessions++;
      st.cleanByDay[k] = (st.cleanByDay[k] || 0) + 1;
      if (st.cleanByDay[k] >= 3) st.tripleDay = true;
    }
    st.bestComboMin = Math.max(st.bestComboMin, s.bestComboMs / E.MIN);
    st.bestStreak = Math.max(st.bestStreak, E.streak(state.days));
    const text = learned.trim();
    if (text.split(/\s+/).length >= 4) {
      const h = MA.achievements.hash(text);
      if (!st.learnedHashes.includes(h)) { st.learnedHashes.push(h); st.learnedHashes = st.learnedHashes.slice(-300); st.learnedCount++; }
    }
    state.history.unshift({ at: Date.now(), min: r.minutes, seeds: r.total, distr: r.distractions, pages: r.pages, learned: text.slice(0, 400) });
    state.history = state.history.slice(0, 200);
    state.session = null;
    save(true);
    closeModal();
    renderAll(true);
    const after = stage();
    if (after > before) toast(`A área avançou: ${MA.STAGES[after].name}!`);
    else toast(`+${r.total} sementes guardadas.`);
    setTimeout(checkAchievements, 1500);
    // Achado grátis em sessões longas.
    if (r.minutes >= 15) {
      const odds = r.minutes >= 45 ? MA.EXPEDITIONS[1].odds : MA.EXPEDITIONS[0].odds;
      setTimeout(() => discover(E.roll(odds, stage(), fx()), 5, 'Achado do foco'), 600);
    }
  };

  // ---------- Distração (troca de aba) ----------
  const onVisibility = () => {
    const s = state.session;
    if (!s) return;
    const now = Date.now();
    if (document.hidden) { E.tick(s, now, fx()); E.leave(s, now); save(true); return; }
    const r = E.comeBack(s, now, state.settings.penalty);
    save(true);
    renderTimer();
    const g = state.settings.penalty.grace;
    if (r && g >= 10 && r.awaySec >= g - 5 && r.awaySec < g) { state.stats.nearMisses++; checkAchievements(); }
    if (!r || r.awaySec < g) return;
    const t = fmtMin(r.awaySec / 60);
    if (r.lost) toast(`Você ficou ${t} fora e perdeu ${Math.floor(r.lost)} sementes. Bora voltar!`);
    else if (r.comboLost) toast(`Você ficou ${Math.round(r.awaySec)} s fora. O combo recomeçou.`);
  };

  // ---------- Pra depois ----------
  const renderTodos = () => {
    renderTodosInto($('todos'));
    $('clearDone').hidden = !state.todos.some(t => t.done);
  };
  const renderTodosInto = (ul) => {
    if (!state.todos.length) {
      ul.innerHTML = '<li class="empty">Nada anotado. Quando bater a vontade de sair do estudo, escreva aqui.</li>';
    } else {
      ul.innerHTML = state.todos.map(t => `
        <li class="${t.done ? 'done' : ''}" data-id="${esc(t.id)}">
          <label><input type="checkbox" ${t.done ? 'checked' : ''}> <span>${esc(t.text)}</span></label>
          <button class="del" type="button" aria-label="Apagar">✕</button>
        </li>`).join('');
    }
  };

  const addTodo = (text) => {
    state.todos.unshift({ id: String(Date.now()), text, done: false, at: Date.now() });
    state.stats.todosAdded++;
    save(true); renderTodos(); checkAchievements();
  };

  // ---------- Conquistas ----------
  const checkAchievements = () => {
    const got = MA.achievements.check(state);
    if (!got.length) return;
    save(true);
    renderWallet(true); renderYou(); renderShop();
    if (got.length > 2) {
      const total = got.reduce((n, a) => n + MA.TIERS[a.tier].seeds, 0);
      toast(`${got.length} conquistas desbloqueadas (+${total} sementes). Veja em Você.`);
      return;
    }
    got.forEach((a, i) => setTimeout(() => toast(`Conquista: ${a.name} (+${MA.TIERS[a.tier].seeds} sementes)${a.title ? ` · título "${a.title}"` : ''}`), i * 4000));
  };

  // ---------- Leitura: PDFs recentes ----------
  const renderRecent = () => {
    const list = Object.entries(state.pdfs).sort((a, b) => (b[1].opened || 0) - (a[1].opened || 0)).slice(0, 3);
    $('recent').innerHTML = list.length ? list.map(([k, d]) => {
      const p = d.numPages ? Math.round(d.seen.length / d.numPages * 100) : 0;
      return `<li data-key="${esc(k)}"><div><b>${esc(d.name)}</b><span class="hint">${d.done ? 'Concluído' : `pág. ${d.last || 1} de ${d.numPages}`} · ${p}% lido</span><span class="bar"><i style="width:${p}%"></i></span></div>
        <button class="ghost small" type="button" data-cont>${d.done ? 'Abrir' : 'Continuar'}</button></li>`;
    }).join('') : '<li class="hint">Nenhum PDF ainda.</li>';
  };

  // ---------- Área ----------
  const renderArea = () => {
    const i = stage();
    $('bigScene').innerHTML = MA.scene.landscape(i, { species: found() });
    $('areaTitle').textContent = MA.STAGES[i].name;
    $('areaLead').textContent = `${MA.STAGES[i].text} Você já dedicou ${fmtMin(state.totalMin)} de foco a esta área.`;
    $('stages').innerHTML = MA.STAGES.map((s, k) => `
      <li class="${k < i ? 'done' : ''} ${k === i ? 'now done' : ''}">
        <span class="dot"></span>
        <div><b>${s.name}</b><small>${s.text}</small></div>
        <span class="min">${k === 0 ? 'início' : fmtMin(s.min)}</span>
      </li>`).join('');
    const colors = ['#7f9a3e', '#2f8fb0', '#c0571f', '#c42f7a'];
    const names = ['Comum', 'Incomum', 'Rara', 'Lendária'];
    $('expeditions').innerHTML = MA.EXPEDITIONS.map(x => `
      <div class="card exp">
        <h3>${x.name}</h3>
        <p class="hint">${x.text}</p>
        <div class="odds">${x.odds.map((o, k) => `<i style="width:${o}%;background:${colors[k]}"></i>`).join('')}</div>
        <div class="legend">${x.odds.map((o, k) => o ? `<span><b style="background:${colors[k]}"></b>${names[k]} ${o}%</span>` : '').join('')}</div>
        <button class="primary" type="button" data-exp="${x.id}" ${state.wallet < x.price ? 'disabled' : ''}>Explorar · ${x.price} sementes</button>
      </div>`).join('');
  };

  const discover = ({ species, blocked }, refund, title) => {
    const had = state.album[species.id] || 0;
    state.album[species.id] = had + 1;
    if (had) state.wallet += refund;
    save(true);
    renderAll();
    const r = MA.RARITY[species.rarity];
    modal(`
      <h2>${esc(title)}</h2>
      <div class="reveal r-${species.rarity}">
        ${MA.scene.sprite(species.id)}
        <b style="font-size:22px">${species.name}</b>
        <i>${species.sci}</i>
        <span class="tag">${r.label}${species.iucn ? ' · IUCN ' + species.iucn : ''}</span>
        <p>${species.fact}</p>
      </div>
      ${had ? `<p class="hint">Já estava no álbum: +${refund} sementes de volta.</p>` : '<p class="hint">Nova espécie no álbum!</p>'}
      ${blocked ? `<p class="hint">Você quase achou algo ${MA.RARITY[blocked].label.toLowerCase()}, mas a área ainda não tem habitat. Continue restaurando.</p>` : ''}
      <div class="actions"><button class="primary" id="mOk" type="button">Legal!</button></div>
    `, () => { $('mOk').onclick = closeModal; });
  };

  // ---------- Álbum ----------
  let albumFilter = 'all';
  const renderAlbum = () => {
    const found = MA.SPECIES.filter(s => state.album[s.id]).length;
    $('albumLead').textContent = `${found} de ${MA.SPECIES.length} espécies registradas. Faça expedições na aba Área.`;
    const list = MA.SPECIES.filter(s => albumFilter === 'all' || s.rarity === albumFilter);
    $('albumGrid').innerHTML = list.map(s => {
      const n = state.album[s.id] || 0;
      const r = MA.RARITY[s.rarity];
      if (!n) return `<div class="sp locked r-${s.rarity}">${MA.scene.icon(s.kind)}<h3>???</h3><span class="sci">${r.label}</span><div class="tags"><span class="tag">${MA.STAGES[s.minStage].name}+</span></div></div>`;
      return `<div class="sp r-${s.rarity}">${n > 1 ? `<span class="count">x${n}</span>` : ''}${`<span class="spr">${MA.scene.sprite(s.id)}</span>`}
        <h3>${s.name}</h3><span class="sci">${s.sci}</span><p class="fact">${s.fact}</p>
        <div class="tags"><span class="tag">${r.label}</span>${s.iucn ? `<span class="tag">IUCN ${s.iucn}</span>` : ''}</div></div>`;
    }).join('');
  };

  // ---------- Loja ----------
  const renderShop = () => {
    $('avatar').innerHTML = MA.scene.character(state) + (state.title ? `<span class="avatar-title">${esc(state.title)}</span>` : '');
    $('skins').innerHTML = MA.SKINS.map(c => `<button type="button" data-skin="${c}" class="${c === state.skin ? 'on' : ''}" style="background:${c}" aria-label="Tom de pele"></button>`).join('');
    $('shirts').innerHTML = MA.SHIRTS.map(c => `<button type="button" data-shirt="${c}" class="${c === state.shirt ? 'on' : ''}" style="background:${c}" aria-label="Cor da camisa"></button>`).join('');
    $('items').innerHTML = MA.ITEMS.map(it => {
      const own = state.owned.includes(it.id), on = state.equipped[it.slot] === it.id;
      const btn = !own
        ? `<button class="primary" type="button" data-buy="${it.id}" ${state.wallet < it.price ? 'disabled' : ''}>Comprar</button>`
        : `<button class="ghost" type="button" data-equip="${it.id}">${on ? 'Tirar' : 'Usar'}</button>`;
      return `<div class="card item ${on ? 'equipped' : ''}" style="--c:${it.color}">
        <div class="sw">${MA.scene.character({ skin: state.skin, shirt: state.shirt, equipped: { [it.slot]: it.id } })}</div><h3>${it.name}</h3>
        ${it.hint ? `<span class="fx">${it.hint}${own ? ' (ativo)' : ''}</span>` : ''}
        <span class="price">${own ? 'Seu' : it.price + ' sementes'}</span>${btn}</div>`;
    }).join('');
  };

  // ---------- Você ----------
  const renderYou = () => {
    const today = state.days[E.dayKey()] || 0;
    const found = MA.SPECIES.filter(s => state.album[s.id]).length;
    const last = state.history.slice(0, 10);
    const avgD = last.length ? (last.reduce((a, h) => a + h.distr, 0) / last.length).toFixed(1).replace('.', ',') : '0';
    const stats = [
      [fmtMin(today), 'hoje'], [fmtMin(state.totalMin), 'no total'], [`${E.streak(state.days)} dias`, 'sequência'],
      [`${found}/${MA.SPECIES.length}`, 'espécies'], [avgD, 'distrações por sessão']
    ];
    stats.push([String(state.stats.pagesRead), 'páginas lidas'], [String(state.stats.pdfsDone), 'PDFs concluídos']);
    $('stats').innerHTML = stats.map(([b, s]) => `<div class="stat"><b>${b}</b><span>${s}</span></div>`).join('');
    $('titleLine').innerHTML = state.title ? `Título: <b>${esc(state.title)}</b>` : 'Ganhe seu primeiro título com 60 minutos de foco.';
    const ts = MA.achievements.titles(state);
    $('titles').innerHTML = ts.length
      ? ts.map(t => `<button type="button" class="${t === state.title ? 'on' : ''}" data-title="${esc(t)}">${esc(t)}</button>`).join('')
      : '<p class="hint">Nenhum título ainda.</p>';
    const L = MA.achievements.LIST;
    $('achCount').textContent = `${L.filter(a => state.achievements[a.id]).length} de ${L.length}`;
    $('ach').innerHTML = L.map(a => {
      const got = state.achievements[a.id], tier = MA.TIERS[a.tier];
      const hide = a.secret && !got;
      return `<div class="a ${got ? 'got' : ''}" style="--tc:${tier.color}">
        <span class="medal">${a.tier}</span>
        <div><b>${hide ? 'Conquista secreta' : a.name}</b><small>${hide ? '???' : a.desc}</small>
        <small class="rw">${tier.label} · +${tier.seeds}${a.title && !hide ? ` · título "${a.title}"` : ''}</small></div></div>`;
    }).join('');
    const days = [];
    for (let k = 6; k >= 0; k--) { const d = new Date(); d.setDate(d.getDate() - k); days.push(d); }
    const vals = days.map(d => state.days[E.dayKey(d)] || 0);
    const max = Math.max(30, ...vals);
    const wd = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
    $('week').innerHTML = days.map((d, k) => `<div class="${k === 6 ? 'today' : ''}"><em>${vals[k] ? Math.round(vals[k]) : ''}</em><i style="height:${vals[k] / max * 100}%"></i>${wd[d.getDay()]}</div>`).join('');
    $('history').innerHTML = state.history.length ? state.history.slice(0, 15).map(h => {
      const d = new Date(h.at);
      return `<li><span><b>${fmtMin(h.min)}</b> <span class="when">${d.toLocaleDateString('pt-BR')} ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} · ${h.distr} ${h.distr === 1 ? 'distração' : 'distrações'}</span></span><span class="n">+${h.seeds}</span>${h.learned ? `<span class="learn">“${esc(h.learned)}”</span>` : ''}</li>`;
    }).join('') : '<li class="hint">Nenhuma sessão ainda. A primeira é a mais difícil.</li>';
    const p = state.settings.penalty;
    $('setGrace').value = p.grace;
    $('setLoseSome').value = Math.round(p.loseSome / 60);
    $('setLoseMore').value = Math.round(p.loseMore / 60);
    $('setSound').checked = !!state.settings.sound;
  };

  const renderAll = (bump) => {
    renderWallet(bump); renderStageLine(); renderGoals(); renderTimer(); renderTodos(); renderRecent();
    renderArea(); renderAlbum(); renderShop(); renderYou();
  };

  // Texto do cronômetro para a pílula do modo leitura.
  const clock = () => {
    const s = state.session;
    if (!s) {
      const g = state.settings.goal;
      return { mode: 'idle', text: g ? `Começar ${g} min` : 'Começar foco', big: g ? fmtClock(g * E.MIN) : '00:00', combo: 'Combo x1', pages: 'foco desligado' };
    }
    const shown = s.goalMin && !s.goalHit ? s.goalMin * E.MIN - s.focusedMs : s.focusedMs;
    const t = fmtClock(Math.max(0, shown));
    const mode = s.paused ? 'paused' : s.comboMs < E.MIN && s.distractions.length ? 'reset' : s.goalHit ? 'goal' : 'run';
    const pg = s.pages || 0;
    return { mode, text: t, big: t, combo: `Combo ${E.comboFor(s.comboMs).label}`, pages: `${pg} ${pg === 1 ? 'página lida' : 'páginas lidas'} nesta sessão` };
  };

  // ---------- Navegação ----------
  const TABS = ['foco', 'area', 'album', 'loja', 'voce'];
  const route = () => {
    const t = TABS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'foco';
    TABS.forEach(n => { $(`view-${n}`).hidden = n !== t; });
    document.querySelectorAll('.tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === t));
    window.scrollTo(0, 0);
  };

  // ---------- Eventos ----------
  $('goals').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-goal]');
    if (!b || state.session) return;
    state.settings.goal = Number(b.dataset.goal); save(true);
    renderGoals(); renderTimer();
  });
  $('startBtn').onclick = startSession;
  $('pauseBtn').onclick = () => { E.togglePause(state.session, Date.now()); save(true); renderTimer(); };
  $('stopBtn').onclick = stopSession;

  $('todoForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = $('todoInput').value.trim();
    if (!v) return;
    state.todos.unshift({ id: String(Date.now()), text: v, done: false, at: Date.now() });
    $('todoInput').value = '';
    addTodo(v);
    if (state.session) toast('Anotado. De volta ao estudo!');
  });
  [$('todos'), $('rdTodos')].forEach(ul => {
    ul.addEventListener('change', (e) => {
      const li = e.target.closest('li[data-id]');
      const t = li && state.todos.find(x => x.id === li.dataset.id);
      if (!t) return;
      t.done = e.target.checked;
      // conta para conquistas só se o item existe há 2 min ou mais
      if (t.done && !t.counted && Date.now() - (t.at || 0) >= 120000) { t.counted = true; state.stats.todosDone++; checkAchievements(); }
      save(true); renderTodos();
    });
    ul.addEventListener('click', (e) => {
      if (!e.target.closest('.del')) return;
      const id = e.target.closest('li').dataset.id;
      state.todos = state.todos.filter(x => x.id !== id); save(true); renderTodos();
      if (ul.id === 'rdTodos') renderTodosInto(ul);
    });
  });
  $('clearDone').onclick = () => { state.todos = state.todos.filter(t => !t.done); save(true); renderTodos(); };

  document.addEventListener('keydown', (e) => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if (e.key === '/' && !typing && !$('modal').open) {
      e.preventDefault();
      if (location.hash && location.hash !== '#foco') location.hash = '#foco';
      $('todoInput').focus();
    }
  });

  // Leitor simples (visualizador do navegador), usado só se o PDF.js não carregar.
  let pdfUrl = null;
  const fallbackPdf = (blob, name) => {
    if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    pdfUrl = URL.createObjectURL(blob);
    $('pdfFrame').src = pdfUrl;
    $('readerName').textContent = name;
    $('reader').hidden = false;
    $('focusGrid').classList.add('reading');
  };
  $('pdfInput').addEventListener('change', (e) => {
    const f = e.target.files[0];
    if (f) MA.reader.open(f, f.name);
    e.target.value = '';
  });
  $('recent').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-cont]');
    if (!b) return;
    const k = b.closest('li').dataset.key;
    const rec = await MA.reader.loadBlob(k);
    if (rec && rec.blob) { MA.reader.open(rec.blob, rec.name); return; }
    toast(`Escolha o arquivo "${state.pdfs[k].name}" de novo para continuar de onde parou.`);
    $('pdfInput').click();
  });
  $('closePdf').onclick = () => {
    $('reader').hidden = true; $('pdfFrame').src = 'about:blank';
    $('focusGrid').classList.remove('reading');
    if (pdfUrl) { URL.revokeObjectURL(pdfUrl); pdfUrl = null; }
  };

  $('expeditions').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-exp]');
    if (!b) return;
    const x = MA.EXPEDITIONS.find(q => q.id === b.dataset.exp);
    if (state.wallet < x.price) return;
    state.wallet -= x.price;
    const res = E.roll(x.odds, stage(), fx());
    discover(res, Math.floor(x.price * MA.RARITY[res.species.rarity].refund), x.name);
  });

  $('albumFilters').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-f]');
    if (!b) return;
    albumFilter = b.dataset.f;
    document.querySelectorAll('#albumFilters button').forEach(x => x.classList.toggle('on', x === b));
    renderAlbum();
  });

  document.querySelector('.avatar').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.skin) state.skin = b.dataset.skin;
    if (b.dataset.shirt) state.shirt = b.dataset.shirt;
    save(true); renderShop();
  });
  $('items').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.buy) {
      const it = MA.ITEMS.find(i => i.id === b.dataset.buy);
      if (state.wallet < it.price || state.owned.includes(it.id)) return;
      state.wallet -= it.price;
      state.owned.push(it.id);
      state.equipped[it.slot] = it.id;
      toast(`${it.name} é seu!`);
    }
    if (b.dataset.equip) {
      const it = MA.ITEMS.find(i => i.id === b.dataset.equip);
      if (state.equipped[it.slot] === it.id) delete state.equipped[it.slot];
      else state.equipped[it.slot] = it.id;
    }
    save(true); renderWallet(); renderShop(); renderArea();
  });

  $('settingsForm').addEventListener('change', () => {
    const p = state.settings.penalty;
    const num = (id, def) => { const v = Number($(id).value); return Number.isFinite(v) && v >= 0 ? v : def; };
    p.grace = num('setGrace', 30);
    p.comboReset = p.grace;
    p.loseSome = Math.max(1, num('setLoseSome', 3)) * 60;
    p.loseMore = Math.max(p.loseSome / 60 + 1, num('setLoseMore', 10)) * 60;
    state.settings.sound = $('setSound').checked;
    save(true); renderYou(); renderTimer();
  });

  $('exportBtn').onclick = () => {
    const blob = new Blob([MA.store.exportJson(state)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `mata-atenta-${E.dayKey()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $('importInput').addEventListener('change', (e) => {
    const f = e.target.files[0];
    if (!f) return;
    f.text().then(txt => {
      let next;
      try { next = MA.store.importJson(txt); } catch (err) { toast('Arquivo inválido.'); return; }
      modal(`<h2>Importar dados?</h2><p>Isso substitui tudo o que está neste navegador.</p>
        <div class="actions"><button class="ghost" id="mNo" type="button">Cancelar</button><button class="primary" id="mYes" type="button">Substituir</button></div>`, () => {
        $('mNo').onclick = closeModal;
        $('mYes').onclick = () => { state = next; save(true); closeModal(); renderAll(); toast('Dados importados.'); };
      });
    });
    e.target.value = '';
  });

  $('titles').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-title]');
    if (!b) return;
    state.title = b.dataset.title; save(true); renderYou(); renderShop();
  });

  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('hashchange', route);
  window.addEventListener('pagehide', () => save(true));

  // Ponte com o modo leitura (reader.js)
  MA.app = {
    get state() { return state; },
    save, toast, clock, addTodo, renderTodosInto, checkAchievements, fallbackPdf,
    start: () => { if (!state.session) startSession(); },
    togglePause: () => { if (state.session) { E.togglePause(state.session, Date.now()); save(true); renderTimer(); } },
    stop: stopSession,
    afterReader: () => { renderRecent(); renderYou(); }
  };
  MA.reader.init(MA.app);

  // ---------- Início ----------
  $('appName').textContent = MA.store.isDemo ? `${MA.APP_NAME} (demo)` : MA.APP_NAME;
  if (MA.store.isDemo) setTimeout(() => toast('Modo demo: nada aqui é salvo.'), 300);
  // Sessão aberta de uma visita anterior: o tempo com a página fechada conta como fora.
  if (state.session && !state.session.paused) {
    const s = state.session;
    s.awayStart = s.awayStart || s.lastTick;
    const r = E.comeBack(s, Date.now(), state.settings.penalty);
    if (r && r.awaySec >= state.settings.penalty.grace) setTimeout(() => toast(`Sessão retomada. Você ficou ${fmtMin(r.awaySec / 60)} fora.`), 400);
  }
  renderAll();
  route();
  if (location.hash === '#ler') history.replaceState(null, '', '#foco'); // arquivo local não reabre sozinho
  setTimeout(checkAchievements, 800);
  if (MA.store.isDemo && /[?&]pdf\b/.test(location.search)) {
    const q = location.search;
    if (/[?&]focus\b/.test(q)) startSession();
    MA.reader.open(MA.demoPdf(), 'Exemplo - Restauracao.pdf').then(() => {
      if (/[?&]menu\b/.test(q)) $('rdMenu').click();
    });
  }

  setInterval(() => {
    const s = state.session;
    if (!s || document.hidden || $('modal').open) return;
    const ev = E.tick(s, Date.now(), fx());
    if (ev === 'goal') { chime(); toast(`Meta de ${s.goalMin} min cumprida! Pode encerrar ou continuar no embalo.`); }
    renderTimer();
    save();
  }, 500);
}
