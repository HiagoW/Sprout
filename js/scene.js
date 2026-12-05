// Desenhos em SVG: a área em restauração (por estágio), o personagem e as espécies.
// Estilo flat/geométrico: cada forma = base + plano de sombra (esquerda/baixo)
// + borda de luz (direita/cima). O sol fica sempre à direita.
window.MA = window.MA || {};

MA.scene = (() => {
  // ---------- utilitários ----------
  const rng = (seed) => () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const f = (v) => +v.toFixed(1);
  const op = (v) => ` opacity="${v}"`;
  const P = (d, c, o = '') => `<path d="${d}" fill="${c}"${o}/>`;
  const E = (cx, cy, rx, ry, c, o = '') => `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="${c}"${o}/>`;
  const C = (cx, cy, r, c, o = '') => `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${c}"${o}/>`;
  const R = (x, y, w, h, rx, c, o = '') => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${rx}" fill="${c}"${o}/>`;
  const L = (d, c, w, o = '') => `<path d="${d}" stroke="${c}" stroke-width="${f(w)}" fill="none" stroke-linecap="round" stroke-linejoin="round"${o}/>`;
  const G = (t, s, o = '') => `<g transform="${t}"${o}>${s}</g>`;

  const rgb = (c) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, t) => {
    const A = rgb(a), B = rgb(b);
    return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
  };
  const dk = (c, t = .25) => mix(c, '#24170c', t);   // sombra quente
  const lt = (c, t = .3) => mix(c, '#fff6d8', t);    // luz dourada

  // Forma com volume: sombra deslocada à esquerda/baixo, base, luz à direita/cima.
  const blob = (cx, cy, rx, ry, c, k = 1) =>
    E(cx - 1.4 * k, cy + 1.4 * k, rx, ry, dk(c, .3)) + E(cx, cy, rx * .92, ry * .9, c) +
    E(cx + rx * .3, cy - ry * .35, rx * .45, ry * .4, lt(c, .3));
  // Membro (braço, perna): traço escuro + traço base deslocado para a luz.
  const limb = (d, c, w) => L(d, dk(c, .3), w) + G('translate(1 -.4)', L(d, c, w - 2.6));
  const shadow = (cx, cy, rx, o = .18) => E(cx, cy, rx, rx * .16, '#1d1206', op(o));
  const tuft = (x, y, s, c1, c2) =>
    L(`M${f(x)} ${f(y)}q${f(-2 * s)} ${f(-6 * s)} ${f(-6 * s)} ${f(-10 * s)}M${f(x)} ${f(y)}q${f(s)} ${f(-8 * s)} ${f(-1 * s)} ${f(-13 * s)}`, c1, 1.3 * s) +
    L(`M${f(x)} ${f(y)}q${f(s)} ${f(-7 * s)} ${f(5 * s)} ${f(-11 * s)}M${f(x)} ${f(y)}q${f(3 * s)} ${f(-4 * s)} ${f(8 * s)} ${f(-6 * s)}`, c2, 1.3 * s);
  // Folha em leque (buriti): cunha com nervuras.
  const fan = (cx, cy, a, len, w, c) => {
    const r = a * Math.PI / 180, cs = Math.cos(r), sn = Math.sin(r);
    const ex = cx + cs * len, ey = cy + sn * len + Math.abs(cs) * len * .28;
    const px = -sn * w, py = cs * w;
    let o = P(`M${f(cx)} ${f(cy)}L${f(ex + px)} ${f(ey + py)}Q${f(ex + cs * w)} ${f(ey + sn * w)} ${f(ex - px)} ${f(ey - py)}Z`, c);
    for (const t of [-.6, 0, .6]) o += L(`M${f(cx)} ${f(cy)}L${f(ex + px * t + cs * w * .5)} ${f(ey + py * t + sn * w * .5)}`, dk(c, .3), .5);
    return o;
  };

  // ---------- espécies (sprites 64x64, chão em y≈59, olhando para a luz) ----------
  const BR = '#6b4a2e';
  const branch = (y) => L(`M2 ${y + 1}q30-4 60 1`, BR, 3.2) + L(`M6 ${y}q26-3 52 0`, lt(BR, .35), .9);
  const rosette = (x, y) => C(x, y, 2, 'none', ` stroke="#3a2410" stroke-width="1"`) + C(x, y, .8, '#9a5a14');

  const SP = {
    pequi: () => shadow(32, 59, 20) +
      P('M29 59q2-10-2-17q-2-4 1-9l3 1q-2 4 0 8q3 8 2 17z', BR) + P('M32 59q2-9-1-17l2 0q3 8 1 17z', lt(BR, .3)) +
      L('M30 38q-6-3-9-10M31 36q6-4 10-11', BR, 2.2) +
      blob(20, 27, 10, 8, '#4f6e2a') + blob(44, 27, 10, 8, '#4f6e2a') + blob(32, 31, 10, 7, '#4a6827') + blob(32, 19, 12, 9, '#58782f') +
      C(24, 33, 2.8, '#93ab3c') + C(40, 34, 2.8, '#93ab3c') + C(33, 37, 2.5, '#a3b947') + C(25, 32, .9, '#d8e08a') + C(41, 33, .9, '#d8e08a'),
    barbatimao: () => {
      let o = shadow(32, 59, 18) + P('M30 59q-2-9 1-15q-3-5-9-8l2-2q5 3 7 6q2-6 8-9l1 2q-6 3-6 10q2 7 0 16z', '#5b3f28');
      o += L('M30 56h3M29.5 52h3M30 48h3M31 44h2', '#3a2818', .9);
      o += blob(20, 32, 13, 6, '#6b8a36') + blob(44, 30, 14, 6, '#6b8a36') + blob(32, 23, 13, 6, '#7a9a3e');
      for (let i = 0; i < 18; i++) { const x = 10 + (i * 37) % 44, y = 21 + (i * 13) % 14; o += L(`M${x} ${y}l2.5-1.2`, i % 2 ? '#a8c060' : '#4e6a28', 1.1); }
      return o + L('M17 37q2 5 0 10M46 35q1 5-1 9', '#7a3f1a', 1.8);
    },
    cagaita: () => {
      let o = shadow(32, 59, 17) + P('M30 59q1-8 0-14l4 0q-1 7 0 14z', BR) + L('M32 46q-6-3-8-8M32 46q5-3 7-8', BR, 1.8);
      o += blob(22, 33, 10, 9, '#3f6b33') + blob(42, 33, 10, 9, '#3f6b33') + blob(32, 24, 13, 11, '#467538');
      [[24, 22], [36, 18], [42, 28], [20, 32], [30, 30], [46, 36]].forEach(([x, y]) => { o += C(x, y, 2.2, '#f7f3e3') + C(x, y, .8, '#e8c040'); });
      [[27, 38], [38, 37], [17, 27]].forEach(([x, y]) => { o += C(x, y, 2.6, '#d9cf62') + C(x + .8, y - .8, .9, '#f6eeaa'); });
      return o;
    },
    murici: () => {
      let o = shadow(32, 59, 18) + blob(24, 50, 11, 8, '#5f7d34') + blob(40, 50, 11, 8, '#5f7d34') + blob(32, 46, 10, 8, '#6a8a3a');
      [[16, 44, 20], [24, 40, 26], [33, 38, 28], [42, 40, 25], [49, 45, 18]].forEach(([x, y, h], k) => {
        o += L(`M${x} ${y}l${(k - 2) * 1.5} ${-h}`, '#6b7a2c', 1);
        for (let j = 2; j < h; j += 3) o += C(x + (k - 2) * 1.5 * j / h, y - j, 1.5, j > h - 6 ? '#e07a2a' : '#f2c230');
      });
      return o;
    },
    cupim: () => {
      let o = shadow(32, 59, 22, .22) + P('M12 59q3-16 9-29q4-10 11-13q7 3 11 14q6 14 9 28z', '#c07a44');
      o += P('M12 59q3-16 9-29q4-10 11-13q-5 10-6 22q-1 12 0 20z', '#9a5a30') + P('M43 31q6 14 9 28h-4q-2-14-7-27z', '#dca066');
      [[28, 30], [36, 40], [24, 46], [40, 52], [31, 22]].forEach(([x, y]) => { o += E(x, y, 2, 1.3, '#5e3418') + E(x + .5, y - .7, 1.4, .6, '#e2b07a'); });
      for (let i = 0; i < 6; i++) o += L(`M${16 + i * 6} ${57 - (i % 2) * 6}q2-1 4 0`, '#8a4e28', .8);
      return o + tuft(14, 59, .8, '#7a8a3a', '#a8b050') + tuft(50, 59, .7, '#7a8a3a', '#a8b050');
    },
    seriema: () => shadow(30, 59, 14) +
      L('M27 40l-1 18M31 40l3 18', '#c9582a', 1.7) + L('M23 58h5M31 58h5', '#c9582a', 1.2) +
      P('M6 38q8-8 16-5l-1 7q-9 2-15-2z', '#6e604f') + L('M8 37l3 2M11 35l3 2', '#d8ccb6', 1) +
      E(25, 35, 12, 7.5, '#857158') + E(26, 34, 11, 6.5, '#a89276') + P('M20 30q8-4 16 0q-8 0-16 3z', '#c7b596') +
      L('M17 35q6 2 12 1M18 38q6 2 11 1', '#857158', .8) +
      P('M33 31q4-6 6-15l5 1q0 9-6 16z', '#b3a084') + P('M33 31q4-6 6-15l1 0q0 9-4 16z', '#8f7e66') +
      C(43, 15, 4.6, '#c2b092') + E(45, 14, 2, 1.6, '#3d6e9a') + C(45, 14, .9, '#111') + P('M47 15l7 1.5-7 2z', '#c8402a') +
      L('M41 11q-1-5 1-9M43 11q1-5 4-7M40 12q-3-4-4-7', '#5e5244', 1.1),
    queroquero: () => shadow(30, 59, 12) +
      L('M28 44l-1 14M32 44l1 14', '#d08a80', 1.4) +
      E(30, 39, 13, 7, '#7e7c70') + P('M18 38q10-6 22-3q-10 0-22 6z', '#9c8f62') + P('M22 34q8-4 14-2l-6 4z', '#7a6a8a', op(.7)) +
      P('M18 42q12 6 24 0q-4 5-12 6q-8 0-12-6z', '#f2efe6') + P('M36 34q6 0 8 4q-2 4-8 4z', '#1d1d1d') +
      P('M6 40l12-3v4z', '#2a2a2a') + C(42, 27, 5.5, '#c9c7bc') + P('M37 27q3 6 8 6l-1 3q-6-1-8-6z', '#1d1d1d') +
      E(41, 24, 5, 2, '#1d1d1d') + L('M38 24q-6-3-10-1', '#1d1d1d', 1.1) + C(44, 26, 1.4, '#c8302a') + C(44.3, 26, .6, '#111') +
      L('M47 27l5 1', '#2a2a2a', 1.5) + L('M47 27l1.5 .3', '#d84a3a', 1.5),
    tatupeba: () => shadow(32, 58, 22) +
      E(18, 55, 3, 4, '#7a5a34') + E(44, 55, 3, 4, '#7a5a34') + L('M11 47q-5 3-8 7', '#a8884e', 2.6) +
      P('M9 50q1-20 23-20t23 20z', '#a07e44') + P('M12 49q2-17 21-17t20 17z', '#c9a464') + P('M33 32q16 1 19 14l-5 0q-3-10-14-12z', '#e2c486') +
      [16, 22, 28, 34, 40, 46].map(x => L(`M${x} 49q${(x - 31) * .2} -9 ${(x - 31) * .3} -16`, '#8a6a36', .9)).join('') +
      [18, 24, 30, 36, 42].map(x => C(x + 1, 44, .8, '#8a6a36') + C(x, 39, .7, '#8a6a36')).join('') +
      P('M51 44q7-2 11 4l-2 2-9-1z', '#cfae72') + P('M52 43l1-5 3 4z', '#a88a54') + C(56, 45, .8, '#111'),
    ipe: () => {
      let o = shadow(32, 59, 20) + P('M30 59q2-12 0-20l4 0q2 9 1 20z', '#4a3426') + P('M33 59q2-10 1-20l1 0q2 9 1 20z', '#6e5040');
      o += L('M32 40q-4-6-12-9M32 40q3-8 1-16M33 39q5-4 12-8M20 31q-4-1-6-4M45 31l4-4', '#4a3426', 2);
      [[16, 26, 8], [27, 18, 9], [39, 18, 9], [48, 26, 8], [32, 28, 9], [22, 31, 6], [42, 31, 6]].forEach(([x, y, r]) => { o += C(x - 1, y + 1.4, r, '#c48f12'); });
      [[16, 26, 8], [27, 18, 9], [39, 18, 9], [48, 26, 8], [32, 28, 9], [22, 31, 6], [42, 31, 6]].forEach(([x, y, r]) => { o += C(x, y, r * .85, '#e8b923') + C(x + r * .35, y - r * .35, r * .4, '#f8dc5a'); });
      for (let i = 0; i < 14; i++) o += C(12 + (i * 23) % 40, 14 + (i * 17) % 20, .8, '#fff2a8');
      return o + [[20, 58], [41, 59], [46, 57], [15, 59]].map(([x, y]) => E(x, y, 1.6, .7, '#e8b923')).join('');
    },
    jatoba: () => {
      let o = shadow(32, 59, 22) + P('M28 59q1-12 1-22l7 0q-1 11 1 22z', '#6b4a2e') + P('M33 59q-1-11 0-22l3 0q-1 11 1 22z', '#8a6440');
      o += L('M30 38q-6-4-10-10M35 38q5-4 10-10', '#6b4a2e', 2.6);
      o += blob(16, 28, 11, 8, '#40632a') + blob(48, 28, 11, 8, '#40632a') + blob(32, 30, 13, 8, '#3c5e27') + blob(24, 18, 11, 9, '#4b7030') + blob(41, 17, 11, 9, '#4b7030');
      [[20, 36], [27, 38], [42, 37], [47, 34]].forEach(([x, y]) => { o += R(x - 1.8, y, 3.6, 8, 1.8, '#5a3018') + R(x, y + 1, 1, 5, .5, '#8a5a34'); });
      return o;
    },
    gralha: () => branch(48) +
      P('M20 40l-12 13 4 3 11-12z', '#2c3778') + P('M8 53l4 3 1.5-1.6-4-3z', '#f2ead2') +
      E(30, 36, 10, 10, '#2c3778') + E(31.5, 35, 8.5, 9, '#3e4a9a') + P('M30 40q6-1 10-6q1 8-4 12q-5 2-8-1z', '#efe6cf') +
      P('M22 32q6-6 10-2q-4 2-6 8z', '#5a68b8') + L('M24 40q3 2 6 1', '#252f66', .8) +
      C(39, 24, 6.8, '#2a2f6a') + P('M37 18q0-7 4-10q0 6-1 10z', '#1d2150') + P('M41 19q2-6 6-7q-2 5-4 8z', '#1d2150') +
      P('M38 26q4 6 8 2l0-4q-4 2-8 2z', '#101020') + C(42, 23, 1.6, '#f4f1e6') + C(42.3, 23, .8, '#111') + P('M45 24l5 1-5 2z', '#1a1a1a') +
      L('M29 46l-1 3M33 46l1 3', '#2a2a2a', 1.2),
    arara: () => branch(36) +
      P('M26 38l-8 24 4 1 9-23z', '#1f5a98') + P('M24 40l-3 20 2 .5 4-20z', '#3f8ad0') +
      P('M22 37q-3-12 5-20q8-5 12 3q3 9 0 17q-6 5-17 0z', '#2f7ac0') + P('M32 22q7 2 7 9q0 6-3 9q-4 1-6-4q-2-8 2-14z', '#f2b81f') +
      P('M35 26q3 4 3 9q-1 3-2 4z', '#f8d65a') + P('M20 26q4-6 10-6q-6 6-8 18q-3-4-2-12z', '#1f5a98') +
      L('M22 30l6 1M21 34l6 0', '#174a80', .8) +
      C(36, 14, 7.2, '#2f7ac0') + P('M30 11q4-6 10-4q-4 1-6 4z', '#5aa040') + E(39.5, 16, 3.6, 4.2, '#f4f1e6') +
      L('M38 15h3M38 17.5h3', '#222', .6) + C(38.6, 13.6, 1.2, '#111') + C(39, 13.3, .4, '#fff') +
      P('M41 13q7-1 8 6q-1 4-4 4q1-4-4-6z', '#1a1a1a') + P('M42 21q2 1 4 0l-1 2z', '#333') + P('M31 20q4 3 9 2l-1 2q-5 0-8-2z', '#1a1a1a') +
      L('M28 39l-1 2M33 39l1 2', '#4a4a4a', 1.4),
    ema: () => shadow(30, 59, 16) +
      L('M26 40l-2 18M33 40l2 18', '#7d7464', 2.4) + L('M20 58h6M33 58h7', '#7d7464', 1.6) +
      P('M8 34q4-14 22-14t22 12q-2 10-20 12q-18 0-24-10z', '#7a7468') + P('M11 33q5-11 20-11t19 10q-4 7-19 9q-14 0-20-8z', '#9a9488') +
      P('M26 22q14-2 22 8q-8-4-22-5z', '#bab4a6') +
      [10, 16, 22, 28, 34, 40, 46].map(x => P(`M${x} ${38 + (x > 26 ? -1 : 1)}l3 7 3-6z`, '#7a7468')).join('') +
      L('M45 26q5-8 3-19', '#3a3632', 5.4) + L('M45.5 25q4.5-8 2.5-18', '#9a9488', 3.4) + L('M48 18q1-6 0-11', '#b4ae9f', 1.1) +
      E(49, 6, 4.2, 3, '#9a9488') + P('M52 6l6 1.2-6 1.6z', '#c0b49a') + C(50, 5, .9, '#111'),
    tamandua: () => shadow(32, 59, 24) +
      P('M20 36q-16 2-18-14q0-10 7-14q3 12 13 16q7 4 4 13z', '#4a4038') + P('M9 8q2 12 13 16q5 3 4 9q-4-8-10-10q-7-5-7-15z', '#6a5e52') +
      [4, 7, 10, 13, 16].map(x => L(`M${x} ${14 + (x - 4)}q1 4 3 6`, '#7d7266', .7)).join('') +
      L('M22 42l-1 15M27 42l0 15', '#2a2420', 3.2) +
      E(32, 37, 14, 9, '#7a7468') + E(33, 36, 13, 8, '#948c80') + P('M28 30q8-2 14 4q-6-3-14-2z', '#b0a898') +
      P('M27 28q9 2 15 11l-4 4q-6-8-15-11z', '#1a1714') + L('M26 27q10 2 17 12', '#efe8da', 1.1) + L('M22 32q9 3 16 11', '#efe8da', 1) +
      L('M40 42l1 15M45 41l2 16', '#d8d2c4', 3.4) + L('M40 49h3M45 49h3', '#1a1714', 1.4) + L('M40 57l-2 1M46 57l-2 1', '#1a1714', 1) +
      P('M42 30q7-1 12 6l9 6-1 2-11-4q-6-1-10-5z', '#948c80') + P('M44 31q6 0 9 5l-9-2z', '#b0a898') + E(44, 29, 2, 1.4, '#6a6258') + C(48, 33, .8, '#111'),
    lobo: () => shadow(32, 59, 18) +
      L('M21 37l-2 21M41 37l2 21', '#1d120c', 3) +
      P('M16 30q-8 4-10 16q1 3 4 1q2-9 8-12z', '#b44a18') + P('M6 46q1 3 4 1l-.5-4z', '#f3ead8') +
      L('M25 38l0 20M44 37l3 21', '#2a1a12', 3.2) +
      E(30, 31, 15, 8, '#a8461a') + E(31, 30, 14, 7, '#d0611f') + P('M24 24q10-2 18 3q-8-1-18 0z', '#ef8a3e') + P('M20 35q8 4 20 2q-8 4-20 0z', '#f0d0a0', op(.6)) +
      P('M38 27l8-10 6 3-6 13z', '#d0611f') + P('M18 25q12-6 22-2l6-8 3 2-7 10q-10-4-24 0z', '#231610') +
      P('M44 15q5-3 9 1l6 4q1 2-1 3l-6 1q-5 0-8-3z', '#d8692a') + P('M51 17l7 3q1 2-1 3l-5 0z', '#f0e2c8') +
      P('M45 15l-1-10 5 7z', '#a84418') + P('M49 13l2-9 3 9z', '#d8692a') + P('M50 12l1.5-6 1.6 6z', '#231610') +
      C(51.5, 16.5, .9, '#1a100a') + C(59, 20.6, 1.1, '#1a100a') + P('M49 23q-1 4-4 6l3-1q3-2 3-5z', '#f3ead8'),
    veado: () => shadow(32, 59, 16) +
      L('M21 36l-1 21M40 36l1 21', '#7a5a34', 2) + L('M25 37l0 20M44 36l2 21', '#9a7448', 2.2) + L('M24 57h2M45 57h2', '#2a1a10', 1.6) +
      P('M16 28q-4-3-3-7q3 2 5 5z', '#f4eee0') + E(30, 31, 14, 7.5, '#9a6c3a') + E(31, 30, 13, 6.5, '#c08a50') + P('M24 24q10-2 17 3q-8-1-17 0z', '#d8a868') +
      P('M20 35q10 4 20 1q-8 4-20 0z', '#f4eee0') + P('M38 28l5-12 5 1-3 13z', '#c08a50') + P('M41 30l2-12h1l-1 12z', '#9a6c3a') +
      E(47, 15, 5.5, 3.6, '#c08a50') + P('M50 14l6 2-1 2-5 0z', '#b07a44') + C(55.5, 16, .9, '#1a100a') +
      E(42, 11, 1.6, 3.6, '#b07a44', ' transform="rotate(-30 42 11)"') + C(47, 13.6, 1.5, '#f4eee0') + C(47.2, 13.6, .8, '#1a100a') +
      L('M45 11l-2-9M44 6l-3-1M46 11l3-8M48 6l3-1', '#e4d6b8', 1),
    canastra: () => shadow(32, 59, 25, .22) +
      L('M5 50q-3 2-4 6', '#5c544a', 3) + E(17, 55, 4, 4, '#4a4238') + E(45, 55, 4, 4, '#4a4238') +
      P('M6 51q0-24 26-24t26 24z', '#433c34') + P('M9 50q1-21 23-21t23 21z', '#5c544a') + P('M34 30q18 2 21 18l-5 0q-3-13-16-15z', '#7a7064') +
      [13, 19, 25, 31, 37, 43, 49].map(x => L(`M${x} 50q${(x - 31) * .2} -10 ${(x - 31) * .35} -19`, '#3a332c', .9)).join('') +
      P('M8 50q24 4 48 0l-1 3q-23 4-46 0z', '#d8c69a') +
      P('M55 44q7-3 9 3l-2 2-7-1z', '#8a7a60') + P('M56 43l0-4 3 3z', '#6a5c48') + C(60, 45, .7, '#111') +
      L('M48 57l-2 2M50 57l0 2M52 57l2 2', '#d8c69a', 1),
    buriti: () => {
      let o = shadow(32, 60, 14) + P('M29.5 60l1.2-38h3.6l1.2 38z', '#8a8274') + P('M32.6 60l.6-38h1.1l1.2 38z', '#aaa294');
      for (let y = 26; y < 58; y += 3.5) o += L(`M30.5 ${y}h4`, '#6a6458', .6);
      o += P('M30 24q-6 8-8 18l2 0q3-9 7-16z', '#a8823a') + P('M35 24q6 8 8 18l-2 0q-3-9-7-16z', '#b8924a');
      [-170, -150, -128, -106, -84].forEach(a => { o += fan(32, 22, a, 22, 6, '#3f6b28'); });
      [-62, -40, -18, -2].forEach(a => { o += fan(32, 22, a, 22, 6, '#5a8a36'); });
      o += fan(32, 22, -95, 18, 5, '#6a9a40') + fan(32, 22, -70, 18, 5, '#7aaa4a');
      return o + C(28, 26, 3, '#7a3218') + C(36, 26, 3, '#8a3a1e') + C(32, 28, 3, '#6a2a14') + C(37, 25, 1, '#c86a3a') + C(29, 25, 1, '#b05a30');
    },
    onca: () => {
      let o = shadow(32, 59, 22) + L('M20 38l-1 19M42 38l2 19', '#b07a24', 3.6) + L('M15 32q-10 2-12 14q0 4 3 2', '#c88a2a', 3.4) + C(4.5, 47, 1.8, '#1d140c');
      o += L('M25 39l0 18M46 37l3 20', '#d9962e', 4) + E(30, 34, 16, 9, '#b8781e') + E(31, 33, 15, 8, '#d9962e') + P('M24 26q12-3 20 2q-10-1-20 1z', '#f0b850');
      o += P('M17 38q12 5 26 2q-8 5-26 0z', '#f4e6c6');
      [[20, 30], [26, 29], [32, 28], [38, 30], [23, 35], [30, 34], [36, 35], [17, 34], [42, 34]].forEach(([x, y]) => { o += rosette(x, y); });
      o += C(10, 37, .9, '#1d140c') + C(7, 41, .9, '#1d140c') + C(48, 56, 2, '#e8b04a') + C(25, 56, 2, '#e8b04a');
      o += C(49, 27, 7.5, '#d9962e') + P('M43 30q3 5 9 4q-6 2-9-4z', '#b8781e') + C(44, 21, 2.4, '#1d140c') + C(51, 20.5, 2.4, '#1d140c') + C(51, 20.8, 1.1, '#e8b04a');
      o += E(54, 30, 4, 3, '#f4e6c6') + P('M56 27l2.6 .6-1 1.6z', '#5a2a1a') + C(52, 25, 1.1, '#e8c24a') + C(52.3, 25, .5, '#111') + C(46, 26, .7, '#3a2410') + C(48, 31, .7, '#3a2410');
      return o;
    },
    vinagre: () => shadow(32, 59, 20) +
      L('M8 36q-5 0-6 4', '#3a2618', 3.4) + L('M20 44l0 13M41 44l1 13', '#21150d', 3.4) + L('M24 44l0 13M45 43l1 14', '#2e1e14', 3.6) +
      E(29, 39, 16, 8, '#3a2618') + E(30, 38, 15, 7, '#5a3a22') + P('M34 31q10-1 14 5q2 6-5 9l-10 0z', '#a8682c') + P('M22 32q10-3 22 0q-10 0-22 3z', '#c88a48', op(.8)) +
      C(48, 33, 6.5, '#b8763a') + P('M43 35q3 5 8 4q-6 2-8-4z', '#8a5022') + E(55, 35, 3.4, 2.4, '#a0602a') + C(57.5, 34.2, 1, '#1a100a') +
      C(45, 27.5, 2.4, '#8a5022') + C(45, 27.5, 1.2, '#4a2a16') + C(51, 30.5, .9, '#1a100a'),
    tatubola: () => {
      let o = shadow(32, 59, 18, .22) + C(32, 41, 17, '#a07a3a') + C(33, 40, 15.5, '#c8a058') + P('M34 25q14 1 15 15q-4-8-15-11z', '#e4c482');
      for (let a = 0; a < 360; a += 30) for (const rr of [5, 10, 14]) {
        const t = (a + rr * 9) * Math.PI / 180;
        o += C(33 + Math.cos(t) * rr, 40 + Math.sin(t) * rr * .95, rr > 12 ? 1.6 : 2.1, 'none', ` stroke="#8a6630" stroke-width=".7"`);
      }
      return o + P('M40 50q8 0 10-7l-5 1q-2 4-6 4z', '#8a6630') + P('M42 49q5-1 7-5l-3 0z', '#d8b46a') + E(25, 56, 3, 2, '#7a5a2a');
    },
    lobeira: () => {
      let o = shadow(32, 59, 18) + L('M32 59q-1-8 0-16M32 50q-6-3-9-8M32 48q6-3 9-9', '#7a6a4a', 2) +
        blob(21, 40, 11, 9, '#7f9a6a') + blob(43, 40, 11, 9, '#7f9a6a') + blob(32, 29, 13, 10, '#8eaa78');
      for (let i = 0; i < 8; i++) o += L(`M${14 + i * 5} ${34 + (i % 3) * 3}l2-2.5`, '#c8d8b4', .8);
      [[22, 30], [37, 22], [47, 35], [28, 21], [16, 38]].forEach(([x, y]) => { o += P(`M${x} ${y - 2.6}l.9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3z`, '#8a5ab8') + C(x, y, .7, '#f2c230'); });
      return o + C(25, 48, 5.2, '#5e8a32') + C(26.5, 46.5, 2, '#9cc25a') + C(40, 49, 4.6, '#6a9638') + C(41.4, 47.6, 1.6, '#a8cc66') + L('M25 43v-2M40 44.5v-2', '#4a3a24', 1);
    },
    pauterra: () => {
      let o = shadow(32, 59, 18) + P('M29 59q3-8-1-14q-4-6 0-12l3 1q-3 5 1 10q4 7 1 15z', '#5e4430') + P('M32 59q3-8 0-14l1-1q3 7 1 15z', '#8a6a4e');
      o += L('M30 34q-8-2-12-9M31 33q4-8 12-11M33 36q6 0 10 5', '#5e4430', 1.8);
      o += blob(17, 24, 8, 6, '#7a9a46') + blob(44, 21, 9, 6, '#7a9a46') + blob(30, 17, 9, 6, '#86a64e') + blob(45, 38, 6, 4, '#7a9a46');
      [[14, 20], [22, 22], [30, 12], [36, 17], [46, 16], [50, 22], [44, 35], [27, 21]].forEach(([x, y]) => { o += C(x, y, 2.5, '#f2c230') + C(x + .8, y - .8, 1, '#fbe58a') + C(x - .6, y + .6, .7, '#e07a2a'); });
      return o;
    },
    tucano: () => branch(46) +
      P('M22 42l-6 16 4 1 7-15z', '#141414') + E(28, 34, 9, 11, '#141414') + E(29.5, 33, 7.5, 10, '#262626') + P('M30 24q6 2 6 10q-1 4-3 5q2-8-3-15z', '#3e3e3e') +
      P('M30 21q8 0 8 8q-2 6-8 6q-3-6 0-14z', '#f6f2e4') + P('M30 33q5 0 8-4q-1 5-8 6z', '#f2d04a') + P('M21 42q4 2 8 0l-1 3q-4 1-7-1z', '#d83a2a') + P('M30 24l6-2v3z', '#ffffff', op(.6)) +
      C(32, 20, 6, '#141414') + E(35.5, 19, 3, 2.6, '#e8922a') + C(35.5, 19, 1.4, '#3a7ac0') + C(35.5, 19, .7, '#111') +
      P('M37 15q14-3 22 6q-2 3-8 2q-8-1-14-3z', '#e8781a') + P('M38 15q12-3 19 4q-8-2-19-1z', '#f8b44a') + P('M53 19q5 1 6 2q-2 3-7 2z', '#141414') + L('M37.5 15v6', '#141414', 1.2) +
      L('M27 45l-1 3M31 45l1 3', '#3a4a6a', 1.2),
    anta: () => shadow(32, 59, 22) +
      L('M18 42l-1 15M40 42l1 15', '#241c16', 4) + L('M5 34l-2 3', '#2a221c', 2) +
      E(26, 36, 20, 12, '#2a221c') + E(27, 35, 19, 11, '#463c34') + P('M14 26q14-6 28-1q-14-2-28 4z', '#6a5e52') + P('M10 42q16 6 32 2q-14 5-32 0z', '#2a221c') +
      L('M22 44l0 14M44 42l1 15', '#3a3028', 4.4) + L('M20 58h4M43 58h4', '#18120e', 1.6) +
      P('M40 26q8-5 14 1q4 4 6 10l-2 2q-4-2-8-2q-6 0-10-5z', '#463c34') + P('M44 25q6-2 10 3q-6-1-10 1z', '#6a5e52') +
      P('M57 37q3 1 5 4l-2 1q-2-1-4-3z', '#2a221c') + P('M36 24q3-6 9-7l-2 6z', '#1e1814') +
      E(44, 22, 2.4, 3.6, '#2a221c') + L('M42 20q2-3 4 0', '#e8e0d0', .8) + C(50, 29, .9, '#0e0a08') + C(50.3, 28.7, .3, '#fff'),
    mergulhao: () => {
      let o = E(32, 53, 28, 4.5, '#4f96b8', op(.55)) + L('M8 54q6-2 12 0M40 55q6-2 14 0', '#d6eef6', .9);
      o += P('M8 48q4-11 20-11t26 6q-2 7-22 9q-17 0-24-4z', '#4e4a44') + P('M11 47q5-8 18-8t22 5q-3 5-20 6q-14 0-20-3z', '#6e6a62');
      for (let x = 16; x < 46; x += 4) o += L(`M${x} 45q1 2 0 4`, '#a8a498', .6);
      o += P('M14 42q8-3 16-2q-6 2-10 5z', '#e8e6de') + P('M36 41q4-12 8-16q6-4 9 1q1 4-3 6q-3 3-5 10z', '#1e2a22');
      o += P('M44 25q-8-2-11 4q4-1 7 0q-3 3-3 6z', '#1e2a22') + P('M46 26q4-2 6 0q-2 1-6 3z', '#3a6048') + C(49, 27, 1, '#8a2a1a') + L('M53 28l9 2', '#141414', 1.5);
      return o;
    }
  };
  const sprite = (id) => `<svg viewBox="0 0 64 64" aria-hidden="true">${SP[id] ? SP[id]() : ''}</svg>`;
  // Encaixa o sprite na paisagem: ponto (32, ay) do sprite vai para (x, y).
  const place = (id, x, y, s, ay = 59) => G(`translate(${f(x - 32 * s)} ${f(y - ay * s)}) scale(${s})`, SP[id]());

  // ---------- elementos de paisagem ----------
  const PAL = [
    { sky: ['#c9b08e', '#e6cfa6', '#f3dcb0'], far: '#d4bd98', hill: '#c39d6e', plain: '#c08f5a', front: '#a87444', g: ['#a8894f', '#d2ba7c'] },
    { sky: ['#a9c3c6', '#dcd8b8', '#f4dfae'], far: '#c9c3a0', hill: '#b4a46a', plain: '#b69c5e', front: '#9c844c', g: ['#8f8a3c', '#c4b85c'] },
    { sky: ['#8fbcd4', '#d4dcc0', '#f6dfa8'], far: '#bcc4a2', hill: '#9ea25e', plain: '#a39b56', front: '#8a8646', g: ['#748a36', '#aaae4c'] },
    { sky: ['#78b0d6', '#cfdcc4', '#f8dc9c'], far: '#adbea0', hill: '#879a52', plain: '#93974c', front: '#7c8240', g: ['#647f32', '#9cab48'] },
    { sky: ['#62a4d8', '#c6dccc', '#f8d890'], far: '#9db89a', hill: '#6f8c46', plain: '#7e8c44', front: '#68783a', g: ['#557a30', '#8aa844'] },
    { sky: ['#4e9ad6', '#c0dcd0', '#fad58a'], far: '#92b496', hill: '#5f8642', plain: '#6f8c42', front: '#5a7838', g: ['#4a7a30', '#80ac48'] }
  ];
  const hillY = (x) => 252 - 9 * Math.sin(x / 90) - 6 * Math.sin(x / 37 + 1);
  const plainY = (x) => 280 + 4 * Math.sin(x / 120 + 2);
  const frontY = (x) => 348 + 5 * Math.sin(x / 70) + 3 * Math.sin(x / 23);
  const ridge = (fn, top, bottom) => {
    let d = `M0 ${bottom}`;
    for (let x = 0; x <= 800; x += 20) d += `L${x} ${f(fn(x) + top)}`;
    return d + `L800 ${bottom}Z`;
  };

  const shrub = (x, y, s, c) => shadow(x, y, 11 * s, .14) + blob(x - 5 * s, y - 6 * s, 7 * s, 6 * s, c, s) +
    blob(x + 4 * s, y - 7 * s, 8 * s, 7 * s, c, s) + blob(x, y - 12 * s, 6 * s, 5 * s, lt(c, .08), s);
  // Árvore tortuosa do Cerrado; fl = cor de floração.
  const ctree = (x, y, s, c, fl) => {
    const k = (v) => f(v * s), col = fl || c;
    let o = shadow(x, y, 16 * s, .14) + L(`M${x} ${y}c${k(-2)} ${k(-9)} ${k(4)} ${k(-13)} ${k(1)} ${k(-22)}M${f(x + s)} ${f(y - 18 * s)}c${k(-5)} ${k(-2)} ${k(-9)} ${k(-6)} ${k(-11)} ${k(-12)}M${f(x + 2 * s)} ${f(y - 16 * s)}c${k(5)} ${k(-2)} ${k(9)} ${k(-6)} ${k(11)} ${k(-12)}`, '#56402c', k(2.6));
    for (const [dx, dy, rx, ry] of [[-10, -30, 10, 7], [11, -31, 10, 7], [0, -38, 11, 8]]) o += blob(x + dx * s, y + dy * s, rx * s, ry * s, col, s);
    return o;
  };
  const palm = (x, y, s, c) => {
    let o = L(`M${x} ${y}L${f(x + s)} ${f(y - 50 * s)}`, '#8a8274', 2.6 * s);
    for (let a = -165; a <= -15; a += 25) o += fan(x + s, y - 50 * s, a, 14 * s, 3.4 * s, a > -90 ? lt(c, .15) : c);
    return o;
  };
  const rock = (x, y, s, c) => P(`M${f(x - 9 * s)} ${y}q${f(1 * s)} ${f(-8 * s)} ${f(8 * s)} ${f(-9 * s)}q${f(8 * s)} ${f(1 * s)} ${f(10 * s)} ${f(9 * s)}z`, dk(c, .2)) +
    P(`M${f(x - 1 * s)} ${f(y - 9 * s)}q${f(8 * s)} ${f(1 * s)} ${f(10 * s)} ${f(9 * s)}h${f(-6 * s)}q${f(-1 * s)} ${f(-6 * s)} ${f(-4 * s)} ${f(-9 * s)}z`, lt(c, .25));
  const cloud = (x, y, s, c) => E(x, y + 3 * s, 30 * s, 5 * s, dk(c, .12)) + C(x - 14 * s, y, 10 * s, c) + C(x + 2 * s, y - 6 * s, 15 * s, c) +
    C(x + 18 * s, y, 9 * s, c) + E(x, y + 2 * s, 30 * s, 6 * s, c) + C(x + 6 * s, y - 10 * s, 7 * s, lt(c, .4));
  // Árvore morta (poleiro das aves e ninho da arara).
  const snag = (x, y) => shadow(x, y, 14, .16) +
    P(`M${x - 5} ${y}q2-40 1-100l4-8 3 7q2 50 4 101z`, '#7d7062') + P(`M${x + 1} ${y}q1-50 0-102l2-6q2 50 4 108z`, '#a89a86') +
    L(`M${x} ${y - 66}q-18-2-36-10M${x + 2} ${y - 82}q14-2 32-14M${x - 16} ${y - 69}l-4-8`, '#7d7062', 3) + E(x, y - 48, 2.2, 3.2, '#3a2e24');

  // Lugar fixo de cada espécie (camada, x, y do chão, escala, âncora y do sprite).
  // p: plantas | b: poleiro na árvore morta | w: água | m: meio | f: primeiro plano
  const SLOTS = {
    buriti: ['p', 92, 316, 1.95], barbatimao: ['p', 170, 298, 1.35], pequi: ['p', 285, 300, 1.6], pauterra: ['p', 352, 290, 1.15],
    ipe: ['p', 432, 298, 1.9], murici: ['p', 508, 310, 1], jatoba: ['p', 565, 294, 1.75], cagaita: ['p', 772, 302, 1.3],
    gralha: ['b', 660, 228, .62, 48], tucano: ['b', 718, 211, .62, 46], arara: ['b', 690, 196, .62, 36], mergulhao: ['w', 168, 330, .72, 52],
    anta: ['m', 330, 338, .95], tatubola: ['m', 405, 328, .6], seriema: ['m', 470, 328, .85], queroquero: ['m', 545, 330, .7],
    ema: ['m', 625, 332, 1.05], veado: ['m', 738, 334, .95],
    cupim: ['f', 55, 388, 1.05], tatupeba: ['f', 150, 384, 1.05], tamandua: ['f', 250, 388, 1.2], lobeira: ['f', 338, 370, .95],
    lobo: ['f', 418, 388, 1.3], onca: ['f', 535, 388, 1.3], canastra: ['f', 642, 386, 1.1], vinagre: ['f', 738, 388, 1.05]
  };
  const minStage = (sp) => sp.minStage != null ? sp.minStage : ((MA.RARITY[sp.rarity] || {}).minStage || 0);

  let uid = 0;
  const landscape = (stage, opts = {}) => {
    stage = Math.max(0, Math.min(5, stage | 0));
    const id = `ma${++uid}`, r = rng(11 + stage * 97), p = PAL[stage], night = !!opts.night;
    const have = new Set(opts.species || []), water = stage >= 5;
    const sky = p.sky, haze = sky[2];
    const far = (c, t) => mix(c, haze, t);   // atmosfera: mistura com o horizonte
    let s = '';

    // Céu, sol, nuvens
    s += `<defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${night ? '#0d1530' : sky[0]}"/><stop offset=".55" stop-color="${night ? '#22305a' : sky[1]}"/><stop offset=".72" stop-color="${night ? '#3c4670' : sky[2]}"/></linearGradient>` +
      `<radialGradient id="${id}g"><stop offset="0" stop-color="#fff2c0" stop-opacity=".9"/><stop offset=".25" stop-color="#ffe49a" stop-opacity=".45"/><stop offset="1" stop-color="#ffe49a" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe0e6"/><stop offset=".5" stop-color="#5fa8c4"/><stop offset="1" stop-color="#3a7a9a"/></linearGradient>` +
      `<linearGradient id="${id}p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${far(p.plain, .3)}"/><stop offset="1" stop-color="${p.plain}"/></linearGradient>` +
      `<linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.front}"/><stop offset="1" stop-color="${dk(p.front, .18)}"/></linearGradient></defs>`;
    s += `<rect width="800" height="400" fill="url(#${id}s)"/>`;
    if (!night) s += C(630, 178, 130, `url(#${id}g)`) + C(630, 178, 24, '#fff0b8') + C(633, 175, 17, '#fffbe6');
    for (let i = 0; i < 3 + (stage > 2 ? 1 : 0); i++) s += cloud(80 + i * 210 + r() * 60, 70 + r() * 90, .7 + r() * .5, night ? '#4a5680' : lt(sky[1], .55));
    // Camada 1: chapadas ao fundo (topo plano, escarpas)
    const fc = far(p.far, .25), mesa = 'M0 262V220L28 210H150L176 228Q240 238 300 230L330 214L356 204H476L498 222Q560 232 616 226L646 210L662 207H772L800 222V262Z';
    s += `<clipPath id="${id}c"><path d="${mesa}"/></clipPath>` + P(mesa, fc);
    s += P('M0 220L28 210H36L12 230zM330 214L356 204H364L338 226zM646 210L662 207H670L652 224z', dk(fc, .08)) +
      P('M150 210L176 228L166 229L144 213zM476 204L498 222L488 223L468 207zM772 207L800 222V228L766 210z', lt(fc, .3)) +
      P('M28 210H150V213H28zM356 204H476V207H356zM662 207H772V210H662z', lt(fc, .2));
    let strata = '';
    for (let y = 216; y < 250; y += 5) strata += `M0 ${y}H800`;
    s += `<g clip-path="url(#${id}c)">${L(strata, dk(fc, .1), .7, op(.45))}</g>`;
    if (stage >= 3) for (let i = 0; i < 60; i++) { const x = r() * 800; s += C(x, 226 + r() * 22, 2 + r() * 2, far(p.hill, .45)); }

    // Camada 2: morros
    const hc = far(p.hill, .12);
    s += P(ridge(hillY, 0, 300), hc) + P(ridge(x => hillY(x) + 6 + 3 * Math.sin(x / 50), 0, 300), dk(hc, .07));
    const nDots = [10, 30, 60, 110, 170, 200][stage];
    for (let i = 0; i < nDots; i++) {
      const x = r() * 800, y = hillY(x) + 4 + r() * 26, rr = 2.5 + r() * (stage >= 4 ? 5 : 3);
      s += C(x - .8, y + .8, rr, dk(far(p.g[0], .2), .2)) + C(x + .4, y - .4, rr * .7, far(p.g[0], .15));
    }
    if (stage >= 4) {
      let d = 'M0 270';
      for (let x = 0; x <= 800; x += 14) d += `Q${x + 7} ${f(hillY(x + 7) + 2 - r() * 8)} ${x + 14} ${f(hillY(x + 14) + 12)}`;
      s += P(d + 'L800 300H0Z', dk(far(p.g[0], .18), .1)) + L(d, lt(far(p.g[0], .18), .25), 1.4);
    }

    // Camada 3: planície do meio
    s += P(ridge(plainY, 0, 400), `url(#${id}p)`);
    for (let i = 0; i < 70; i++) { const x = r() * 800, y = plainY(x) + 4 + r() * 70; s += L(`M${f(x)} ${f(y)}h${f(4 + r() * 8)}`, i % 2 ? dk(p.plain, .12) : lt(p.plain, .15), 1, op(.7)); }
    if (stage === 0) for (let i = 0; i < 6; i++) { const x = 40 + r() * 720, y = plainY(x) + 8 + r() * 40; s += E(x, y, 20 + r() * 30, 3 + r() * 3, lt(p.plain, .25), op(.8)); }
    if (stage <= 1) { // cerca do pasto
      let posts = '';
      for (let x = 10; x < 800; x += 46) { const y = plainY(x) + 14, lean = stage && x % 3 ? 3 : 0; posts += L(`M${x} ${f(y)}l${lean} -15`, '#6a5038', 2.2) + L(`M${x + 1} ${f(y - 1)}l${lean} -13`, '#9a8060', .8); }
      s += L(`M0 ${f(plainY(0) + 3)}${[...Array(18)].map((_, i) => `L${i * 46 + 10} ${f(plainY(i * 46 + 10) + 3 + (stage ? (i % 4) * 1.5 : 0))}`).join('')}`, '#5a4a3a', .6) +
        L(`M0 ${f(plainY(0) + 8)}${[...Array(18)].map((_, i) => `L${i * 46 + 10} ${f(plainY(i * 46 + 10) + 8)}`).join('')}`, '#5a4a3a', .6) + posts;
    }
    // Vegetação de fundo, mais pálida
    const back = [];
    if (stage >= 1) for (let i = 0; i < stage * 4; i++) back.push(['s', 20 + r() * 760, 0, .5 + r() * .3]);
    if (stage >= 3) for (let i = 0; i < [0, 0, 0, 6, 8, 7][stage]; i++) back.push(['t', 260 + r() * 540, 0, .55 + r() * .25, r() < .25]);
    if (stage === 3) for (let i = 0; i < 3; i++) back.push(['t', 20 + r() * 240, 0, .6, false]);
    // mancha de cerradão (4) e mata de galeria com buritis (5), à esquerda
    if (stage >= 4) for (let i = 0; i < (stage === 5 ? 16 : 10); i++) back.push(['t', 10 + i * (stage === 5 ? 26 : 26) + r() * 10, 0, .85 + r() * .35, false, stage === 5 ? '#3f6a2e' : '#4f7030']);
    if (stage === 5) for (let i = 0; i < 6; i++) back.push(['p', 40 + i * 62 + r() * 20, 0, .8 + r() * .25]);
    back.forEach(b => { b[2] = plainY(b[1]) + 4 + r() * 10; });
    back.sort((a, b) => a[2] - b[2]).forEach(([t, x, y, sc, fl, col]) => {
      const g = far(col || p.g[0], col ? .15 : .3);
      s += t === 's' ? shrub(x, y, sc, g) : t === 't' ? ctree(x, y, sc, g, fl && far('#e8b923', .2)) : palm(x, y + 6, sc, far('#4a7a30', .12));
    });

    // Água: vereda e rio limpo com corredeira (estágio 5)
    if (water) {
      const d = 'M10 312Q110 300 240 305T410 318Q350 342 200 344T10 336Z';
      s += P(d, dk(p.plain, .35)) + G('translate(0 2.5)', P(d, `url(#${id}w)`));
      for (let i = 0; i < 10; i++) { const x = 70 + r() * 300, y = 312 + r() * 24; s += L(`M${f(x)} ${f(y)}h${f(8 + r() * 14)}`, '#e8f6f8', .9, op(.8)); }
      s += rock(30, 322, .9, '#8a8478') + rock(62, 330, .7, '#8a8478') + rock(14, 334, .8, '#8a8478') +
        L('M38 320q6 3 12 1M44 327q8 3 14 0M20 330q6 3 14 1M70 334q6 2 12 0', '#ffffff', 1.4, op(.85));
      for (let x = 14; x < 410; x += 9 + r() * 10) s += tuft(x, 318 + r() * 3 - (x > 220 ? 4 : 0), .6 + r() * .4, p.g[0], p.g[1]);
    }

    // Plantas descobertas, poleiro, árvore central genérica
    const vis = MA.SPECIES.filter(sp => SLOTS[sp.id] && SP[sp.id] && have.has(sp.id) && stage >= minStage(sp) &&
      (!['vereda', 'rio'].includes(sp.zone) || water)).map(sp => sp.id);
    const at = (zone) => vis.filter(id => SLOTS[id][0] === zone).map(id => { const [, x, y, sc, ay] = SLOTS[id]; return place(id, x, y, sc, ay); }).join('');

    if (stage >= 2 && !vis.includes('ipe')) s += stage >= 3 ? ctree(430, 298, 1.35, '#557a2e', stage >= 3 && '#e8b923') : shrub(430, 300, 1.4, '#5f7a32');
    s += snag(690, 300) + at('p') + at('b') + at('w') + at('m');

    // Camada 4: primeiro plano
    s += P(ridge(frontY, 0, 400), `url(#${id}f)`) + L(ridge(frontY, 0, 400).replace(/L800 400Z$/, '').replace(/^M0 400L/, 'M'), lt(p.front, .25), 1.2, op(.8));
    if (stage <= 1) { // voçoroca: parede iluminada à esquerda, sombra à direita, fundo escuro
      const k = stage ? .55 : 1;
      let g = E(-20, 24, 130, 20, '#d49a64', op(.45)) +
        P('M-124 48L-102 20Q-60 6-10 4Q40 0 78 6L52 48Z', '#4a2614') +
        P('M-102 20Q-60 6-10 4Q40 0 78 6L72 19Q40 12-10 16Q-60 18-94 31Z', '#a45e34') +
        P('M-124 48L-102 20L-94 31L-86 48Z', '#d08a54') + P('M78 6L72 19L46 48H52Z', '#6a361c');
      for (let i = 1; i < 3; i++) g += L(`M${-98 + i * 3} ${21 + i * 3.5}Q-60 ${8 + i * 4} -10 ${6 + i * 3.5}Q40 ${2 + i * 3.5} ${76 - i * 2} ${8 + i * 3.5}`, '#c27a48', .8, op(.8));
      g += L('M-124 48L-102 20Q-60 6-10 4Q40 0 78 6', '#ecc08e', 1.6) + rock(-30, 44, .6, '#8a6a50') + rock(16, 38, .45, '#8a6a50');
      s += G(`translate(400 352) scale(${k})`, g);
    } else { // trilha de campo que leva o olhar ao centro
      const tc = lt(p.front, .28);
      s += P('M352 400Q392 378 430 362Q452 354 470 350L478 351Q462 360 452 372Q436 388 440 400Z', dk(p.front, .1)) +
        P('M358 400Q396 378 432 362Q452 354 472 350Q460 360 448 372Q432 388 434 400Z', tc) + L('M395 386q10-5 18-6M420 370q6-3 12-4', lt(tc, .3), .8);
    }
    for (let i = 0; i < 9; i++) { const x = r() * 800, y = frontY(x) + 8 + r() * 40; s += L(`M${f(x)} ${f(y)}h${f(6 + r() * 14)}`, dk(p.front, .2), 1.2, op(.6)); }
    if (stage <= 2) for (let i = 0; i < 4; i++) { const x = 60 + r() * 680; s += rock(x, frontY(x) + 20 + r() * 25, .7 + r() * .6, '#a08a72'); }
    const tufts = [];
    for (let i = 0; i < [26, 50, 70, 85, 95, 110][stage]; i++) { const x = r() * 800; tufts.push([x, frontY(x) + 4 + r() * 50, .8 + r() * .7]); }
    for (let i = 0; i < [0, 20, 35, 45, 55, 60][stage]; i++) { const x = r() * 800; tufts.push([x, plainY(x) + 14 + r() * 48, .5 + r() * .4]); }
    tufts.sort((a, b) => a[1] - b[1]).forEach(([x, y, sc]) => { s += tuft(x, y, sc, p.g[0], p.g[1]); });
    if (stage >= 3) for (let i = 0; i < stage * 6; i++) { // flores: canela-de-ema, sempre-vivas
      const x = r() * 800, y = frontY(x) + 6 + r() * 44, c = ['#f2c230', '#f6f2e4', '#9a6ac0', '#e8742a'][i % 4];
      s += L(`M${f(x)} ${f(y)}v-6`, p.g[0], .8) + C(x, y - 7, 1.8, c) + C(x + .5, y - 7.5, .6, lt(c, .6));
    }
    s += at('f');
    // Moldura: capim escuro bem perto da câmera
    for (const x of [6, 22, 778, 794]) s += tuft(x, 402, 2.4, dk(p.g[0], .35), dk(p.g[1], .3));

    if (night) {
      s += `<rect width="800" height="400" fill="#0a1434"${op(.42)}/>`;
      for (let i = 0; i < 70; i++) s += C(r() * 800, r() * 195, .5 + r() * 1.1, '#fff8dc', op(.5 + r() * .5));
      s += C(600, 172, 34, '#f8f0c8', op(.1)) + C(600, 172, 16, '#f6eec8') + C(607, 168, 13.5, '#162146') + C(594, 176, 2, '#e0d6a8');
      if (stage >= 3) for (let i = 0; i < stage * 5; i++) { const x = r() * 800, y = 270 + r() * 110; s += C(x, y, 4, '#f8e870', op(.25)) + C(x, y, 1.3, '#fffbe0'); }
    }
    return `<svg viewBox="0 0 800 400" preserveAspectRatio="xMidYMax slice" role="img" aria-label="${MA.STAGES[stage].name}">${s}</svg>`;
  };

  // ---------- personagem ----------
  const character = (state = {}) => {
    const eq = state.equipped || {};
    const it = (slot) => MA.ITEMS.find(i => i.id === eq[slot]);
    const head = it('cabeca'), neck = it('pescoco'), body = it('corpo'), back = it('costas'), feet = it('pes'), hand = it('mao'), extra = it('extra');
    const sk = state.skin || MA.SKINS[0], shirt = state.shirt || MA.SHIRTS[0];
    const skD = dk(sk, .22), hair = '#3b2618', hairD = '#24160d', pants = '#6f5f45';
    const id = `mc${++uid}`;
    const sleeve = body && body.id === 'jaqueta' ? body.color : shirt;
    let o = E(70, 190, 40, 5.5, '#1d1206', op(.18));

    if (extra && extra.id === 'armadilha') { // armadilha fotográfica numa estaca, ao lado
      const c = extra.color;
      o += E(20, 191, 10, 2, '#1d1206', op(.2)) + L('M20 191V160', '#6b4a2e', 3) + R(6, 136, 28, 32, 5, dk(c, .25)) + R(8, 136, 26, 30, 4, c) +
        P('M10 140q6-3 10 2q-4 4-10 2zM22 152q6-2 8 3q-5 3-8 0zM12 158q4 0 5 4q-4 2-6-1z', lt(c, .25)) + P('M24 139q5 0 7 4q-4 2-7-1zM10 149q3 1 2 5q-3 0-3-3z', dk(c, .35)) +
        R(3, 146, 4, 8, 1, '#2a2a2a') + R(35, 146, 3, 8, 1, '#2a2a2a') + C(21, 151, 6.5, '#2a2a2a') + C(21, 151, 4.5, '#141414') + C(21, 151, 2.4, '#3a5a7a') + C(22.4, 149.6, 1, '#cfe6f6') +
        R(13, 159, 16, 4, 1, '#5a1e1e') + C(30, 140, 1.1, '#e83a2a');
    }
    if (back) { // mochila atrás do corpo, com isolante enrolado no topo
      const c = back.color;
      o += P('M36 100q0-12 12-12h44q12 0 12 12v42q0 7-7 7H43q-7 0-7-7z', dk(c, .25)) + P('M40 98q0-10 10-10h42q10 0 10 10v42q0 6-6 6H46q-6 0-6-6z', c) +
        P('M96 92q6 2 6 10v36q0 6-4 7z', lt(c, .25)) + R(33, 112, 7, 22, 3, dk(c, .1)) + R(100, 112, 7, 22, 3, lt(c, .1)) +
        R(40, 76, 60, 14, 7, '#55703a') + R(40, 76, 60, 5, 3, '#6d8a48') + E(98, 83, 3.5, 7, '#7d9a58') + E(98, 83, 1.6, 3.6, '#3f5a2a') + L('M54 76v14M86 76v14', '#3a2a1a', 1.6);
    }
    // pernas e calçados
    o += P('M56 144h14l-1 36h-12z', pants) + P('M70 144h14l0 36h-13z', pants) + P('M56 144h5l-1 36h-3z', dk(pants, .25)) +
      P('M81 146h3v34h-3z', lt(pants, .2)) + L('M70 148v16', dk(pants, .3), .8);
    o += feet
      ? [[57, 1], [71, 0]].map(([x, l]) => { const c = feet.color; return P(`M${x - 1} 164h14v16q4 1 4 6h-${l ? 20 : 17}q-1-5 ${l ? 3 : 0}-6z`, c) + R(x - 1, 164, 14, 4, 1.5, lt(c, .2)) +
          P(`M${x - 4 + 3 * (1 - l)} 184h${l ? 21 : 21}v3h-${l ? 21 : 21}z`, '#1e140c') + L(`M${x + 3} 170h6M${x + 3} 173h6M${x + 3} 176h6`, '#d8b46a', .9) + P(`M${x + 11} 166h2v14h-2z`, lt(c, .3)); }).join('')
      : P('M53 180h17v7h-19q-1-5 2-7z', '#efe8da') + P('M70 180h17q3 2 2 7h-19z', '#efe8da') + P('M51 185h19v2h-19zM70 185h19v2h-19z', '#b8ad98') + L('M57 182h6M74 182h6', '#c84a3a', 1.2);
    // tronco
    o += P('M50 100Q70 93 90 100L95 112L93 148H47L45 112Z', shirt) + P('M50 100L45 112L47 148H56L54 108Z', dk(shirt, .25)) + P('M88 100L93 110L91 146H88L88 104Z', lt(shirt, .25));
    o += P('M63 98l7 9 7-9z', skD) + R(47, 143, 46, 6, 2, '#4a3424') + R(66, 142.5, 8, 7, 1.5, '#d8b46a') + R(68, 144.5, 4, 3, .5, '#4a3424');
    // braço esquerdo (nosso lado esquerdo) sempre caído
    o += limb('M51 106L45 122', sleeve, 11) + (sleeve === shirt ? limb('M45 122L42 138', sk, 9.5) : limb('M45 122L42 136', sleeve, 11));
    if (body && body.id === 'colete') {
      const c = body.color;
      o += P('M50 100q5-3 11-3l3 51H47l-2-36z', dk(c, .2)) + P('M90 100q-5-3-11-3l-3 51h17l2-36z', c) + P('M52 101q4-2 9-3l3 50h-9z', c) +
        L('M61 98l3 50M79 98l-3 50', lt(c, .35), 1) + P('M90 100l4 12-1 34-3 0z', lt(c, .25)) +
        [[50, 114], [79, 114], [51, 130], [79, 130]].map(([x, y]) => R(x, y, 10, 10, 1.5, dk(c, .22)) + R(x, y, 10, 3.5, 1.2, lt(c, .15)) + C(x + 5, y + 2, .8, '#d8b46a')).join('') +
        R(66, 103, 3, 5, 1, '#c8c0a8');
    }
    if (body && body.id === 'jaqueta') {
      const c = body.color;
      o += P('M48 100Q70 92 92 100L96 112L94 149H46L44 112Z', c) + P('M48 100L44 112L46 149H56L54 107Z', dk(c, .25)) + P('M88 100L95 110L93 148H89L89 104Z', lt(c, .3)) +
        P('M46 116h48v7H46z', lt(c, .45)) + P('M46 116h10v7H46z', lt(c, .2)) + L('M70 99v50', dk(c, .45), 1.2) + R(68.5, 112, 3, 6, 1, '#d8d8d0') +
        E(70, 96, 16, 5, dk(c, .3)) + P('M60 94q10 6 20 0l2 6q-12 7-24 0z', lt(c, .1)) + E(48, 128, 3, 1.4, dk(c, .35));
    }
    if (back) { const c = dk(back.color, .2); o += P('M55 99q-3 22-3 42h5q0-20 3-41z', c) + P('M85 99q3 22 3 42h-5q0-20-3-41z', c) + R(56, 118, 29, 3, 1.4, '#2a2a2a') + R(68, 116.5, 5, 6, 1.5, '#d8b46a'); }
    // pescoço e cabeça
    o += R(63, 82, 14, 18, 5, sk) + R(63, 82, 5, 18, 2.5, skD);
    if (neck) {
      const c = neck.color;
      o += P('M58 92q12 7 24 0l2 5q-14 8-28 0z', dk(c, .15)) + P('M60 96l10 22l10-22q-10 5-20 0z', c) + P('M60 96l10 22l-2-20z', dk(c, .2)) +
        C(70, 98, 3.6, dk(c, .1)) + [[66, 101], [74, 101], [70, 106], [68, 112], [72, 109], [77, 98], [63, 98]].map(([x, y]) => C(x, y, .9, lt(c, .6))).join('');
    }
    o += P('M42 66q-3-36 28-38q31 2 28 38q0 12-6 18H48q-6-6-6-18z', hairD); // cabelo de trás
    o += C(45, 67, 5, sk) + C(95, 67, 5, sk) + C(45, 67, 2.4, skD) + C(95, 67, 2.4, skD);
    o += E(70, 62, 25, 24, sk) + P('M46 58q-2 24 24 28q-16-7-20-16q-3-6-4-12z', skD) + E(86, 56, 5, 7, lt(sk, .3), op(.5));
    o += E(57, 73, 4.6, 2.6, '#e8786a', op(.4)) + E(83, 73, 4.6, 2.6, '#e8786a', op(.4));
    o += E(60, 66, 3.3, 4.2, '#2a1a10') + E(80, 66, 3.3, 4.2, '#2a1a10') + C(61.3, 64.4, 1.3, '#fff') + C(81.3, 64.4, 1.3, '#fff') + C(59, 68, .6, '#fff', op(.7)) + C(79, 68, .6, '#fff', op(.7));
    o += L('M55 58q4-2 8-1M77 57q4-1 8 1', hairD, 1.8) + L('M70 69q1.5 1.6 0 3', skD, 1.2) + P('M64 76q6 6 12 0q-6 2-12 0z', '#8a3a2a') + P('M66.5 78q3.5 2 7 0q-3.5 2.6-7 0z', '#e07a6a');
    if (!head || head.id !== 'bone') o += P('M44 60q1-32 27-32q26 1 26 30q-6-12-15-14q-2 6-11 8q3-6 1-10q-8 10-22 11q-4 2-6 7z', hair) + L('M80 34q8 3 12 12', '#6a4630', 1.6);
    if (head) {
      const c = head.color;
      if (head.id === 'bone') {
        o += P('M45 60q0-6 4-10h42q4 4 4 10q-4-8-25-8t-25 8z', hair) + P('M44 54q0-30 26-30t26 30q-26-7-52 0z', c) + P('M44 54q0-30 26-30q-14 6-16 28z', dk(c, .25)) +
          P('M80 27q14 6 15 24l-4 0q-2-16-11-24z', lt(c, .25)) + L('M70 24v28M57 27q-4 12-3 25M83 27q4 12 3 25', dk(c, .3), .6) + C(70, 24.5, 2, dk(c, .3)) +
          P('M46 53q24-8 48 0q5 3 1 8q-25-8-50 0q-4-5 1-8z', dk(c, .12)) + P('M47 58q23-6 46 0q-23-3-46 0z', dk(c, .45)) + P('M70 34q4 4 0 10q-4-6 0-10z', '#f2c230');
      } else {
        const palha = head.id === 'chapeu-palha', rx = palha ? 46 : 40;
        o += E(70, 52, 24, 4, '#1d1206', op(.18));
        o += `<clipPath id="${id}h"><ellipse cx="70" cy="46" rx="${rx}" ry="9"/><path d="M50 46q0-25 20-25t20 25z"/></clipPath>`;
        o += E(70, 47, rx, 9, dk(c, .3)) + E(70, 45.5, rx - 1, 8, c) + E(86, 43, rx * .45, 4, lt(c, .25));
        o += palha ? P('M50 44q0-24 20-24t20 24z', c) : P('M50 44q-2-22 8-24q6 4 12 0q6 4 12 0q10 2 8 24z', c);
        o += P('M50 44q0-24 18-24q-10 8-12 24z', dk(c, .22)) + P('M78 22q11 6 12 22h-3q-1-14-9-22z', lt(c, .3));
        o += P('M50 39q20 6 40 0v5q-20 6-40 0z', palha ? '#b8402a' : dk(c, .45));
        if (palha) {
          let w = '';
          for (let x = 20; x < 124; x += 4) w += `M${x} 14l14 40M${x + 14} 14l-14 40`;
          o += `<g clip-path="url(#${id}h)">${L(w, dk(c, .3), .5, op(.55))}</g>`;
          for (let a = 0; a < 360; a += 12) { const t = a * Math.PI / 180; o += L(`M${f(70 + Math.cos(t) * rx)} ${f(46 + Math.sin(t) * 9)}l${f(Math.cos(t) * 2.5)} ${f(Math.sin(t) * 1.5)}`, dk(c, .1), .7); }
        } else {
          o += L('M47 50Q46 82 70 88Q94 82 93 50', dk(c, .45), .8) + P('M86 41q4-12 12-16q-4 8-10 17z', '#e8b923') + L('M87 41q4-9 10-15', '#b8890c', .6) +
            L('M52 37q18 5 36 0', lt(c, .35), .6, op(.8));
        }
      }
    }
    // braço direito: dobrado segurando o item da mão, ou caído
    if (hand) {
      o += limb('M89 106L97 122', sleeve, 11) + limb('M97 122L90 132', sleeve === shirt ? sk : sleeve, sleeve === shirt ? 9.5 : 11);
      const c = hand.color;
      if (hand.id === 'binoculo') {
        o += L('M62 94q8 20 20 24M78 94q6 16 12 22', '#2a2a2a', .9) +
          R(79, 116, 10, 20, 3.5, c) + R(91, 116, 10, 20, 3.5, c) + R(80, 116, 4, 20, 2, lt(c, .25)) + R(92, 116, 4, 20, 2, lt(c, .25)) + R(87, 121, 6, 6, 1, dk(c, .2)) +
          E(84, 116.5, 4, 1.8, '#5f8eb0') + E(96, 116.5, 4, 1.8, '#5f8eb0') + E(85.5, 116, 1.4, .6, '#e6f4fa') + E(97.5, 116, 1.4, .6, '#e6f4fa');
      } else {
        o += G('rotate(-10 92 128)', R(80, 112, 22, 28, 2.5, dk(c, .25)) + R(81, 112, 20, 27, 2, c) + R(99, 113, 3, 25, 1, '#f2ead6') +
          L('M95 112v28', '#c8402a', 1.4) + R(84, 117, 9, 5, 1, lt(c, .35)) + L('M85 128h8M85 131h6', lt(c, .25), .8));
        o += L('M102 118l6-18', '#e8b923', 2) + L('M108 100l.6-2', '#3a2a1a', 1.4);
      }
      o += C(90, 133, 5.4, skD) + C(90.8, 132.4, 4.4, sk);
    } else {
      o += limb('M89 106L95 122', sleeve, 11) + (sleeve === shirt ? limb('M95 122L98 138', sk, 9.5) : limb('M95 122L98 136', sleeve, 11));
      o += C(98, 141, 5.4, skD) + C(98.8, 140.4, 4.4, sk);
    }
    if (extra && extra.id === 'gps') { // GPS na mão esquerda
      const c = extra.color;
      o += G('rotate(12 42 138)', R(43, 118, 3, 10, 1, '#2a2a2a') + R(35, 126, 14, 24, 3, dk(c, .3)) + R(36, 126, 13, 23, 3, c) + R(38, 129, 9, 9, 1, '#a8d8a0') +
        L('M39 135l3-2 2 2 3-3', '#3a6a3a', .8) + C(40, 142, 1.2, dk(c, .4)) + C(45, 142, 1.2, dk(c, .4)) + R(47, 128, 1.4, 18, .6, lt(c, .35)));
    }
    o += C(42, 141, 5.4, skD) + C(42.8, 140.4, 4.4, sk);
    return `<svg viewBox="0 0 140 200" role="img" aria-label="Seu personagem">${o}</svg>`;
  };

  // ---------- ícones por grupo ----------
  const KIND_ICON = {
    planta: '<path d="M20 35V18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M20 23q-9-1-12-11q9-1 12 11zM20 19q9-2 12-12q-9 0-12 12z" fill="currentColor"/><path d="M20 19q6-3 9-9" stroke="#fff" stroke-opacity=".5" stroke-width="1.2" fill="none"/>',
    ave: '<path d="M7 23q6-11 16-9q6 1 9-4q2 8-4 12l-4 6q-8 4-17-5z" fill="currentColor"/><path d="M12 22q6-2 11 1" stroke="#fff" stroke-opacity=".5" stroke-width="1.4" fill="none"/><circle cx="27" cy="13" r="1.5" fill="#fff"/><path d="M32 12l5 1-5 2z" fill="currentColor"/>',
    mamifero: '<path d="M6 26q2-10 14-10q10 0 13 6l3-2v6q-2 2-6 2v6h-3v-5H15v5h-3v-6q-6 0-6-2z" fill="currentColor"/><path d="M14 19q8-3 16 2" stroke="#fff" stroke-opacity=".5" stroke-width="1.4" fill="none"/>',
    inseto: '<path d="M20 7q13 3 13 29H7Q7 10 20 7z" fill="currentColor"/><circle cx="17" cy="20" r="2" fill="#fff" fill-opacity=".5"/><circle cx="23" cy="28" r="2" fill="#fff" fill-opacity=".5"/>'
  };
  KIND_ICON['ave-aquatica'] = KIND_ICON.ave;
  const icon = (kind) => `<svg viewBox="0 0 40 40" aria-hidden="true">${KIND_ICON[kind] || KIND_ICON.planta}</svg>`;

  return { landscape, character, icon, sprite };
})();
