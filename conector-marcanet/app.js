const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let RES = null, CONSULTA = '', FICHA = null;

async function copiar(t, st) {
  try { await navigator.clipboard.writeText(t); st.textContent = 'Copiado. Pégalo en AVA IA.'; }
  catch { st.textContent = 'No se pudo copiar automáticamente.'; }
}

$('#go').onclick = async () => {
  const q = $('#q').value.trim(), cl = $('#cl').value, modo = $('#modo').value;
  if (q.length < 3) { $('#st').textContent = 'Escribe al menos 3 letras.'; return; }
  $('#go').disabled = true; $('#st').textContent = 'Consultando Marcanet 2.0…';
  try {
    RES = modo === 'fon' ? await MARCANET.fonetica(q, cl) : await MARCANET.simple(q, cl, { sinonimos: modo === 'sins' });
    CONSULTA = `"${q}" · ${{ fon: 'fonética', sim: 'simple', sins: 'simple con sinónimos' }[modo]} · clases ${cl || 'todas'}`;
    chrome.storage?.local.set({ ultima: { q, cl, modo } });
    pintar(); $('#st').textContent = '';
  } catch (e) { $('#st').textContent = e.message; }
  $('#go').disabled = false;
};

function pintar() {
  $('#rc').hidden = false;
  $('#tot').textContent = `${RES.total} resultados${RES.items.length < RES.total ? ` (se muestran ${RES.items.length})` : ''}`;
  $('#tb').innerHTML = RES.items.map((x, i) => `<tr>
    <td><input type="checkbox" data-i="${i}" checked aria-label="Incluir ${esc(x.signo)}"></td>
    <td>${x.logo ? `<img src="${esc(x.logo)}" alt="" loading="lazy">` : ''}</td>
    <td><b>${esc(x.signo)}</b><br><span class="st">${esc(x.tipo)}</span></td>
    <td>${esc(x.expediente)}${x.registro ? '<br>Reg. ' + esc(x.registro) : ''}</td>
    <td>${esc(x.clases)}</td><td>${esc(x.estatus)}</td><td>${esc(x.titular)}</td><td>${esc(x.vigencia)}</td>
    <td>${x.similitud !== '' ? esc(x.similitud) + '%' : ''}</td>
    <td><button data-f="${i}">Ficha</button></td></tr>`).join('');
}

const marcados = () => [...document.querySelectorAll('#tb input:checked')].map(c => RES.items[+c.dataset.i]);
$('#selall').onclick = () => { const all = document.querySelectorAll('#tb input'); const on = [...all].some(c => !c.checked); all.forEach(c => c.checked = on); };
$('#cpres').onclick = () => copiar(MARCANET.textoParaAVA({ total: RES.total, items: marcados() }, CONSULTA), $('#st'));
$('#csv').onclick = () => {
  const cols = ['signo', 'expediente', 'registro', 'clases', 'tipo', 'estatus', 'titular', 'presentacion', 'registro_fecha', 'vigencia', 'similitud'];
  const csv = [cols.join(','), ...marcados().map(x => cols.map(c => `"${String(x[c] ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' }));
  a.download = `marcanet-${$('#q').value.trim()}.csv`; a.click();
};

async function ficha(tipo, anio, num, st) {
  st.textContent = 'Trayendo ficha…';
  try {
    FICHA = await MARCANET.expediente(tipo, anio, num);
    $('#ficha').textContent = MARCANET.fichaParaAVA(FICHA); $('#vidoc').href = FICHA.vidoc;
    $('#fc').hidden = false; $('#fc').scrollIntoView({ behavior: 'smooth' }); st.textContent = '';
  } catch (e) { st.textContent = e.message; }
}
$('#tb').onclick = e => { const b = e.target.closest('button[data-f]'); if (!b) return; const x = RES.items[+b.dataset.f]; ficha(x._tipo || 1, x._anio || 1985, x.expediente, $('#st')); };
$('#cpf').onclick = () => copiar(MARCANET.fichaParaAVA(FICHA), $('#st'));
$('#goe').onclick = () => { const n = $('#ne').value.replace(/\D/g, ''); if (n) ficha(1, 1985, n, $('#ste')); };
$('#q').onkeydown = $('#cl').onkeydown = e => { if (e.key === 'Enter') $('#go').click(); };

let LOTE = [];
$('#golote').onclick = async () => {
  const nums = $('#lote').value.split(/[\n;]+/).map(s => s.trim()).filter(s => /\d{4,}/.test(s));
  if (!nums.length) { $('#stl').textContent = 'Pega al menos un número.'; return; }
  $('#golote').disabled = true; $('#cplote').disabled = true; LOTE = []; const fallas = [];
  for (const [i, n] of nums.entries()) {
    $('#stl').textContent = `Consultando ${i + 1} de ${nums.length}: ${n}…`;
    try { LOTE.push(await MARCANET.porNumero(n)); } catch (e) { fallas.push(`${n} (${e.message})`); }
    await new Promise(r => setTimeout(r, 500));
  }
  $('#stl').textContent = `${LOTE.length} ficha(s) listas.` + (fallas.length ? ' Sin resultado: ' + fallas.join(' · ') : '');
  $('#golote').disabled = false; $('#cplote').disabled = !LOTE.length;
  if (LOTE.length) { $('#ficha').textContent = LOTE.map(MARCANET.fichaParaAVA).join('\n\n'); $('#vidoc').href = LOTE[0].vidoc; $('#fc').hidden = false; }
};
$('#cplote').onclick = () => copiar(LOTE.map(MARCANET.fichaParaAVA).join('\n\n=====\n\n'), $('#stl'));
chrome.storage?.local.get('ultima').then(r => { if (r?.ultima) { $('#q').value = r.ultima.q; $('#cl').value = r.ultima.cl; $('#modo').value = r.ultima.modo; } });
