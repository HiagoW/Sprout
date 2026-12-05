// Modo leitura: PDF em tela cheia (PDF.js), pílula com o cronômetro, gaveta de controles,
// anotação rápida e contagem honesta de páginas lidas.
window.MA = window.MA || {};

MA.reader = (() => {
  const E = MA.engine;
  const $ = (id) => document.getElementById(id);
  const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  const IDLE_MS = 3 * 60000;

  let app;                       // ponte com app.js (MA.app)
  let pdf = null, key = '', doc = null;
  let base = { w: 600, h: 800 }; // tamanho da página 1 em escala 1
  let scale = 1, gen = 0, cur = 1;
  let rendered = new Map();      // página -> canvas
  let dwell = {};                // página -> segundos expostos nesta abertura
  let lastInteract = Date.now(), idleTimer = null, warnedNoSession = false;
  let observer = null;

  // ---------- PDF.js sob demanda ----------
  let libPromise = null;
  const loadLib = () => libPromise || (libPromise = new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = PDFJS + 'pdf.min.js';
    s.onload = async () => {
      try {
        // Worker via Blob: funciona também abrindo o app por file://
        const txt = await (await fetch(PDFJS + 'pdf.worker.min.js')).text();
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([txt], { type: 'text/javascript' }));
      } catch (e) { /* sem worker: PDF.js usa o modo lento, mas funciona */ }
      ok(window.pdfjsLib);
    };
    s.onerror = () => { libPromise = null; fail(new Error('sem conexão')); };
    document.head.appendChild(s);
  }));

  // ---------- IndexedDB: guarda os 3 últimos PDFs para "continuar lendo" ----------
  const idb = (mode, fn) => new Promise((ok, fail) => {
    let req;
    try { req = indexedDB.open('mata-atenta', 1); } catch (e) { fail(e); return; }
    req.onupgradeneeded = () => req.result.createObjectStore('pdfs');
    req.onerror = () => fail(req.error);
    req.onsuccess = () => {
      const tx = req.result.transaction('pdfs', mode);
      const r = fn(tx.objectStore('pdfs'));
      tx.oncomplete = () => ok(r && r.result);
      tx.onerror = () => fail(tx.error);
    };
  });
  const saveBlob = async (k, blob, name) => {
    try {
      await idb('readwrite', st => st.put({ blob, name, at: Date.now() }, k));
      const keys = await idb('readonly', st => st.getAllKeys());
      const all = await idb('readonly', st => st.getAll());
      const order = keys.map((kk, i) => [kk, all[i].at]).sort((a, b) => b[1] - a[1]);
      for (const [old] of order.slice(3)) await idb('readwrite', st => st.delete(old));
    } catch (e) { /* sem IndexedDB: só não lembra o arquivo */ }
  };
  const loadBlob = async (k) => { try { return await idb('readonly', st => st.get(k)); } catch (e) { return null; } };

  // ---------- Abrir / fechar ----------
  const open = async (blob, name) => {
    const k = `${name}|${blob.size}`;
    app.toast('Abrindo PDF…');
    let lib;
    try { lib = await loadLib(); } catch (e) {
      app.toast('Sem internet para o leitor completo. Abrindo o visualizador do navegador (sem contar páginas).');
      app.fallbackPdf(blob, name);
      return;
    }
    try {
      pdf = await lib.getDocument({ data: await blob.arrayBuffer() }).promise;
    } catch (e) { app.toast('Não consegui abrir esse PDF.'); return; }
    saveBlob(k, blob, name);
    const st = app.state;
    key = k;
    doc = st.pdfs[k] = st.pdfs[k] || { name, numPages: pdf.numPages, seen: [], last: 1, zoom: 1, done: false };
    doc.numPages = pdf.numPages; doc.opened = Date.now();
    app.save(true);
    const p1 = await pdf.getPage(1);
    const vp = p1.getViewport({ scale: 1 });
    base = { w: vp.width, h: vp.height };
    dwell = {}; warnedNoSession = false;
    $('rdName').textContent = name;
    $('rd').hidden = false;
    document.body.classList.add('reading-mode');
    if (location.hash !== '#ler') history.pushState(null, '', '#ler');
    build();
    goTo(doc.last || 1);
    $('rdScroll').focus({ preventScroll: true });
    refresh();
    poke();
  };

  const close = () => {
    if ($('rd').hidden) return;
    $('rd').hidden = true;
    document.body.classList.remove('reading-mode');
    hideFloat();
    if (observer) observer.disconnect();
    $('rdPages').innerHTML = '';
    rendered.clear();
    if (pdf) { pdf.destroy(); pdf = null; }
    app.save(true);
    app.afterReader();
  };

  const exit = () => { if (location.hash === '#ler') history.back(); else close(); };

  // ---------- Páginas ----------
  const fitWidth = () => Math.min($('rdScroll').clientWidth - 16, 900);

  const build = () => {
    gen++;
    rendered.clear();
    scale = fitWidth() * (doc.zoom || 1) / base.w;
    const w = Math.round(base.w * scale), h = Math.round(base.h * scale);
    let html = '';
    for (let n = 1; n <= pdf.numPages; n++) html += `<div class="rd-pg" data-n="${n}" style="width:${w}px;height:${h}px"></div>`;
    html += `<div class="rd-end" id="rdEnd"><b>Fim do PDF</b><p id="rdEndText"></p><button class="primary" type="button" data-done>Marcar como concluído</button></div>`;
    $('rdPages').innerHTML = html;
    if (observer) observer.disconnect();
    observer = new IntersectionObserver(onSee, { root: $('rdScroll'), rootMargin: '150% 0px' });
    $('rdPages').querySelectorAll('.rd-pg').forEach(el => observer.observe(el));
    $('rdZoom').textContent = `${Math.round((doc.zoom || 1) * 100)}%`;
  };

  const onSee = (entries) => {
    for (const en of entries) {
      const n = Number(en.target.dataset.n);
      if (en.isIntersecting) draw(n, en.target);
      else if (Math.abs(n - cur) > 4) drop(n, en.target);
    }
  };

  const draw = async (n, el) => {
    if (rendered.has(n) || !pdf) return;
    const g = gen;
    rendered.set(n, null);
    const page = await pdf.getPage(n);
    if (g !== gen) return;
    const vp = page.getViewport({ scale });
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const c = document.createElement('canvas');
    c.width = Math.floor(vp.width * dpr); c.height = Math.floor(vp.height * dpr);
    el.style.width = `${Math.round(vp.width)}px`; el.style.height = `${Math.round(vp.height)}px`;
    await page.render({ canvasContext: c.getContext('2d'), viewport: vp, transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : null }).promise.catch(() => {});
    if (g !== gen) return;
    el.replaceChildren(c);
    rendered.set(n, c);
  };

  const drop = (n, el) => {
    const c = rendered.get(n);
    if (c) { c.width = 0; c.height = 0; }
    rendered.delete(n);
    el.replaceChildren();
  };

  const goTo = (n) => {
    n = Math.max(1, Math.min(pdf.numPages, n));
    const el = $('rdPages').querySelector(`.rd-pg[data-n="${n}"]`);
    if (el) $('rdScroll').scrollTop = el.offsetTop - 8;
    cur = n; refresh();
  };

  const setZoom = (z) => {
    const keep = cur;
    doc.zoom = Math.max(0.6, Math.min(3, Math.round(z * 10) / 10));
    build(); goTo(keep); app.save();
  };

  // Página dominante: a que mais ocupa a área visível.
  let raf = 0;
  const onScroll = () => {
    poke();
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const sc = $('rdScroll'), top = sc.scrollTop, bot = top + sc.clientHeight;
      let best = cur, bestVis = 0;
      for (const el of $('rdPages').children) {
        if (!el.dataset.n) continue;
        const a = el.offsetTop, b = a + el.offsetHeight;
        if (b < top) continue;
        if (a > bot) break;
        const vis = Math.min(b, bot) - Math.max(a, top);
        if (vis > bestVis) { bestVis = vis; best = Number(el.dataset.n); }
      }
      if (best !== cur) { cur = best; doc.last = cur; refresh(); }
    });
  };

  // ---------- Contagem de páginas (1 s) ----------
  const tick = () => {
    if ($('rd').hidden || !doc || document.hidden) return;
    paintPill();
    const s = app.state.session;
    if (Date.now() - lastInteract > IDLE_MS) return;
    if (!s) {
      if (!warnedNoSession && Object.keys(dwell).length === 0) { warnedNoSession = true; app.toast('Páginas só contam com o foco ligado.'); }
      dwell[cur] = 0;
      return;
    }
    if (!E.canCountPage(s) || doc.seen.includes(cur)) return;
    dwell[cur] = (dwell[cur] || 0) + 1;
    if (dwell[cur] < E.PAGE_SEC) return;
    doc.seen.push(cur);
    s.pages = (s.pages || 0) + 1;
    app.state.stats.pagesRead++;
    app.save(true);
    app.checkAchievements();
    refresh(true);
  };

  // ---------- Interface ----------
  const pct = () => doc && doc.numPages ? doc.seen.length / doc.numPages : 0;

  const refresh = (flash) => {
    if (!doc || !pdf) return;
    const ind = $('rdPageInd');
    ind.innerHTML = `${cur} / ${pdf.numPages}${doc.seen.includes(cur) ? ' <span class="ok">✓</span>' : ''}`;
    if (flash) { ind.classList.remove('flash'); void ind.offsetWidth; ind.classList.add('flash'); }
    $('rdGoIn').max = pdf.numPages;
    const p = Math.round(pct() * 100);
    $('rdProgress').textContent = `${doc.seen.length} de ${doc.numPages} páginas lidas aqui (${p}%)`;
    $('rdProgBar').style.width = `${p}%`;
    const doneTxt = doc.done ? 'Concluído ✓' : 'Marcar como concluído';
    document.querySelectorAll('#rd [data-done]').forEach(b => { b.textContent = doneTxt; b.disabled = !!doc.done && !!doc.counted; });
    const end = $('rdEndText');
    if (end) end.textContent = doc.done ? 'PDF concluído. Bom trabalho!' : `Terminou? Você leu ${p}% aqui dentro.`;
    paintPill();
  };

  const paintPill = () => {
    const c = app.clock();
    $('rdClock').textContent = c.text;
    $('rdPill').dataset.mode = c.mode;
    $('rdBigClock').textContent = c.big;
    $('rdCombo').textContent = c.combo;
    $('rdSesPages').textContent = c.pages;
    $('rdStart').hidden = c.mode !== 'idle';
    $('rdPause').hidden = $('rdStop').hidden = c.mode === 'idle';
    $('rdPause').textContent = c.mode === 'paused' ? 'Continuar' : 'Pausar';
  };

  const poke = () => {
    lastInteract = Date.now();
    $('rd').classList.remove('idle');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => $('rd').classList.add('idle'), 3000);
  };

  const hideFloat = () => { $('rdQuick').hidden = true; $('rdGoto').hidden = true; $('rdDrawer').hidden = true; };
  const openQuick = () => { hideFloat(); $('rdQuick').hidden = false; $('rdQuickIn').value = ''; $('rdQuickIn').focus(); };
  const toggleDrawer = (force) => {
    const show = force !== undefined ? force : $('rdDrawer').hidden;
    hideFloat();
    $('rdDrawer').hidden = !show;
    if (show) { app.renderTodosInto($('rdTodos')); refresh(); } else $('rdScroll').focus({ preventScroll: true });
  };

  const markDone = () => {
    if (!doc) return;
    const enough = doc.numPages >= 5 ? pct() >= 0.7 : true;
    if (!doc.done) doc.done = true;
    if (enough && !doc.counted) {
      doc.counted = true;
      app.state.stats.pdfsDone++;
      app.toast('PDF concluído!');
      app.checkAchievements();
    } else if (!enough) {
      app.toast(`Marcado. Para valer conquista, leia ao menos 70% aqui dentro (agora: ${Math.round(pct() * 100)}%).`);
    }
    app.save(true); refresh();
  };

  const init = (bridge) => {
    app = bridge;
    const sc = $('rdScroll');
    sc.addEventListener('scroll', onScroll, { passive: true });
    ['pointermove', 'keydown', 'wheel', 'touchstart'].forEach(ev => $('rd').addEventListener(ev, poke, { passive: true }));
    sc.addEventListener('wheel', (e) => { if (e.ctrlKey && doc) { e.preventDefault(); setZoom(doc.zoom + (e.deltaY < 0 ? 0.1 : -0.1)); } }, { passive: false });
    // toque simples no celular mostra/esconde os controles
    let downAt = 0, downY = 0;
    sc.addEventListener('pointerdown', (e) => { downAt = Date.now(); downY = e.clientY; });
    sc.addEventListener('pointerup', (e) => {
      if (e.pointerType === 'touch' && Date.now() - downAt < 250 && Math.abs(e.clientY - downY) < 8) $('rd').classList.toggle('bare');
    });

    $('rdTimer').onclick = () => { if (!app.state.session) app.start(); else toggleDrawer(true); paintPill(); };
    $('rdNote').onclick = openQuick;
    $('rdMenu').onclick = () => toggleDrawer();
    $('rdCloseDrawer').onclick = () => toggleDrawer(false);
    $('rdPageInd').onclick = () => { hideFloat(); $('rdGoto').hidden = false; $('rdGoIn').value = cur; $('rdGoIn').select(); };
    $('rdGoto').addEventListener('submit', (e) => { e.preventDefault(); goTo(Number($('rdGoIn').value) || cur); hideFloat(); sc.focus({ preventScroll: true }); });
    $('rdQuick').addEventListener('submit', (e) => {
      e.preventDefault();
      const v = $('rdQuickIn').value.trim();
      if (v) { app.addTodo(v); app.toast('Anotado. De volta à leitura!'); }
      hideFloat(); sc.focus({ preventScroll: true });
    });
    $('rdZoomIn').onclick = () => setZoom(doc.zoom + 0.2);
    $('rdZoomOut').onclick = () => setZoom(doc.zoom - 0.2);
    $('rdFit').onclick = () => setZoom(1);
    $('rdStart').onclick = () => { app.start(); paintPill(); };
    $('rdPause').onclick = () => { app.togglePause(); paintPill(); };
    $('rdStop').onclick = () => { toggleDrawer(false); app.stop(); };
    $('rdExit').onclick = exit;
    $('rd').addEventListener('click', (e) => { if (e.target.closest('[data-done]')) markDone(); });
    $('rdTodos').addEventListener('change', () => setTimeout(() => app.renderTodosInto($('rdTodos')), 0));
    $('rdSwap').addEventListener('change', (e) => { const f = e.target.files[0]; if (f) { close(); open(f, f.name); } e.target.value = ''; });

    document.addEventListener('keydown', (e) => {
      if ($('rd').hidden || $('modal').open) return;
      const typing = /INPUT|TEXTAREA/.test(document.activeElement.tagName);
      if (e.key === 'Escape') {
        if (!$('rdQuick').hidden || !$('rdGoto').hidden || !$('rdDrawer').hidden) toggleDrawer(false);
        else if (!document.fullscreenElement) exit();
        return;
      }
      if (typing) return;
      if (e.key === '/') { e.preventDefault(); e.stopImmediatePropagation(); openQuick(); }
      else if ((e.key === '+' || e.key === '=') && doc) setZoom(doc.zoom + 0.1);
      else if (e.key === '-' && doc) setZoom(doc.zoom - 0.1);
    }, true);

    window.addEventListener('hashchange', () => { if (location.hash !== '#ler') close(); });
    let rs;
    window.addEventListener('resize', () => { if (!pdf) return; clearTimeout(rs); rs = setTimeout(() => { const k = cur; build(); goTo(k); }, 200); });
    setInterval(tick, 1000);
  };

  const isOpen = () => !$('rd').hidden;
  return { init, open, close, loadBlob, isOpen };
})();
