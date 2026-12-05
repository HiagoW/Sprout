// Gera um PDF de exemplo (texto simples) para o modo demo: index.html?demo&pdf
window.MA = window.MA || {};

MA.demoPdf = (pages = 12) => {
  const esc = (s) => s.replace(/[\\()]/g, c => '\\' + c);
  const lines = (n) => [
    `Capitulo ${Math.ceil(n / 4)} - Restauracao ecologica (pagina ${n})`,
    '',
    'A sucessao secundaria ocorre em areas onde a vegetacao foi removida,',
    'mas o solo e o banco de sementes permanecem. Especies pioneiras,',
    'tolerantes a sol pleno, colonizam primeiro e criam condicoes para',
    'as especies secundarias e climax.',
    '',
    'No Cerrado, o fogo, o solo e a disponibilidade de agua definem as',
    'fisionomias: campo limpo, campo sujo, cerrado sentido restrito,',
    'cerradao, veredas e matas de galeria.',
    '',
    'Texto de exemplo gerado pelo modo demo do Sprout.'
  ];
  const objs = [];
  const add = (s) => { objs.push(s); return objs.length; };
  const catalog = add(''), pagesObj = add(''), font = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const kids = [];
  for (let n = 1; n <= pages; n++) {
    let y = 760, stream = 'BT /F1 13 Tf ';
    for (const l of lines(n)) { stream += `1 0 0 1 60 ${y} Tm (${esc(l)}) Tj `; y -= 22; }
    stream += 'ET';
    const c = add(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    kids.push(add(`<< /Type /Page /Parent ${pagesObj} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${font} 0 R >> >> /Contents ${c} 0 R >>`));
  }
  objs[catalog - 1] = `<< /Type /Catalog /Pages ${pagesObj} 0 R >>`;
  objs[pagesObj - 1] = `<< /Type /Pages /Kids [${kids.map(k => k + ' 0 R').join(' ')}] /Count ${kids.length} >>`;
  let out = '%PDF-1.4\n';
  const offs = [];
  objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('');
  out += `trailer\n<< /Size ${objs.length + 1} /Root ${catalog} 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([out], { type: 'application/pdf' });
};
