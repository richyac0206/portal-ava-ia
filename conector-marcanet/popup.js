/* Toolbar pop-up: fetch the fichas for the numbers copied from the portal and copy them back, ready to paste. */
const $ = s => document.querySelector(s);
let TXT = '';

const st = (t, ok) => { $('#st').textContent = t; $('#st').className = ok ? 'ok' : ''; };
async function copiar(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch { return false; }
}

/* the pop-up closes when it loses focus: keep the last numbers and result */
chrome.storage.session.get(['lote', 'txt', 'msg']).then(s => {
  if (s.lote) $('#lote').value = s.lote;
  if (s.txt) { TXT = s.txt; $('#copy').disabled = false; $('#bar').style.width = '100%'; st(s.msg || 'Fichas listas.', true); }
});
$('#lote').addEventListener('input', () => chrome.storage.session.set({ lote: $('#lote').value }));

$('#pegar').onclick = async () => {
  try {
    const t = await navigator.clipboard.readText();
    if (!/\d{4,}/.test(t)) { st('El portapapeles no tiene números de expediente o registro.'); return; }
    $('#lote').value = t.trim(); chrome.storage.session.set({ lote: $('#lote').value }); st('');
  } catch { st('No se pudo leer el portapapeles: pega con Ctrl+V.'); }
};

$('#go').onclick = async () => {
  const nums = $('#lote').value.split(/[\n;]+/).map(s => s.trim()).filter(s => /\d{4,}/.test(s));
  if (!nums.length) { st('Pega al menos un número.'); return; }
  $('#go').disabled = $('#copy').disabled = true; $('#bar').style.width = '0';
  const fichas = [], fallas = [];
  for (let i = 0; i < nums.length; i++) {
    st(`Consultando ${i + 1} de ${nums.length}: ${nums[i]}… (no cierres esta ventanita)`);
    try { fichas.push(await MARCANET.porNumero(nums[i])); } catch (e) { fallas.push(nums[i]); }
    $('#bar').style.width = Math.round((i + 1) / nums.length * 100) + '%';
    if (i < nums.length - 1) await new Promise(r => setTimeout(r, 500));
  }
  $('#go').disabled = false;
  if (!fichas.length) { st('No se encontró ninguna ficha. Revisa los números.'); return; }
  TXT = fichas.map(MARCANET.fichaParaAVA).join('\n\n=====\n\n');
  const ok = await copiar(TXT);
  const msg = `${fichas.length} ficha(s) ${ok ? 'copiadas: pégalas en el portal' : 'listas: presiona "Copiar otra vez"'}.` + (fallas.length ? ` Sin resultado: ${fallas.join(', ')}.` : '');
  chrome.storage.session.set({ txt: TXT, msg });
  $('#copy').disabled = false; st(msg, true);
};

$('#copy').onclick = async () => st((await copiar(TXT)) ? 'Copiadas otra vez. Pégalas en el portal.' : 'No se pudo copiar.', true);
/* tabs */
const tab = t => { document.querySelectorAll('.tb').forEach(b => b.classList.toggle('on', b.dataset.t === t)); $('#t-buscar').hidden = t !== 'buscar'; $('#t-fichas').hidden = t !== 'fichas'; chrome.storage.session.set({ tab: t }); };
document.querySelectorAll('.tb').forEach(b => b.onclick = () => tab(b.dataset.t));

/* search by mark name (Búsqueda module, step 2) */
let TXTB = '';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const stb = (t, ok) => { $('#stb').textContent = t; $('#stb').className = ok ? 'ok' : ''; };
const pinta = items => { $('#lista').innerHTML = items.slice(0, 40).map(x => `<li><b>${esc(x.signo)}</b><span>${esc(x.registro ? 'Reg. ' + x.registro : x.expediente)} · cl. ${esc(x.clases)}</span></li>`).join(''); };
chrome.storage.session.get(['tab', 'q', 'cl', 'modo', 'txtb', 'msgb', 'items']).then(s => {
  if (s.tab) tab(s.tab);
  if (s.q) $('#q').value = s.q; if (s.cl) $('#cl').value = s.cl; if (s.modo) $('#modo').value = s.modo;
  if (s.txtb) { TXTB = s.txtb; $('#copyb').disabled = false; stb(s.msgb || 'Resultados listos.', true); pinta(s.items || []); }
});
$('#buscar').onclick = async () => {
  const q = $('#q').value.trim(), cl = $('#cl').value.trim(), modo = $('#modo').value;
  if (q.length < 3) { stb('Escribe al menos 3 letras.'); return; }
  if (modo === 'fon' && !cl) { stb('La búsqueda fonética necesita la clase.'); return; }
  chrome.storage.session.set({ q, cl, modo });
  $('#buscar').disabled = $('#copyb').disabled = true; $('#lista').innerHTML = ''; stb('Consultando Marcanet 2.0… (no cierres esta ventanita)');
  try {
    const res = modo === 'fon' ? await MARCANET.fonetica(q, cl) : await MARCANET.simple(q, cl, { sinonimos: modo === 'sins' });
    const consulta = `"${q}" · ${{ fon: 'fonética', sim: 'simple', sins: 'simple con sinónimos' }[modo]} · clases ${cl || 'todas'}`;
    TXTB = MARCANET.textoParaAVA(res, consulta);
    const ok = await copiar(TXTB);
    const msg = `${res.items.length} resultado(s) ${ok ? 'copiados: pégalos en el portal → Búsqueda, paso 2' : 'listos: presiona "Copiar otra vez"'}.`;
    const items = res.items.map(x => ({ signo: x.signo, registro: x.registro, expediente: x.expediente, clases: x.clases }));
    chrome.storage.session.set({ txtb: TXTB, msgb: msg, items });
    pinta(items); stb(msg, true); $('#copyb').disabled = false;
  } catch (e) { stb(e.message || 'No se pudo consultar Marcanet.'); }
  $('#buscar').disabled = false;
};
$('#copyb').onclick = async () => stb((await copiar(TXTB)) ? 'Copiados otra vez. Pégalos en el portal.' : 'No se pudo copiar.', true);
$('#q').addEventListener('keydown', e => { if (e.key === 'Enter') $('#buscar').click(); });

$('#full').onclick = () => chrome.tabs.create({ url: chrome.runtime.getURL('app.html') });
