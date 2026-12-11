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
$('#full').onclick = () => chrome.tabs.create({ url: chrome.runtime.getURL('app.html') });
