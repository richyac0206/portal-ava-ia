// Cliente de la API pública de Marcanet 2.0 (IMPI).
// Usa los mismos servicios que la página https://marcanet2.impi.gob.mx/
// Nota: es una API interna no documentada; si el IMPI la cambia, aquí se ajusta.
const MARCANET = (() => {
  const BASE = 'https://marcanet2.impi.gob.mx';
  const API = BASE + '/ApiBusquedaMarcas/api/';
  let token = '';

  async function getToken(force) {
    if (token && !force) return token;
    await fetch(BASE + '/ApiBusquedaMarcas/antiforgery/token', { credentials: 'include' });
    if (typeof chrome !== 'undefined' && chrome.cookies) {
      const c = await chrome.cookies.get({ url: BASE + '/', name: 'XSRF-TOKEN' });
      token = c ? decodeURIComponent(c.value) : '';
    } else {
      const c = document.cookie.split(';').map(s => s.trim()).find(s => s.startsWith('XSRF-TOKEN='));
      token = c ? decodeURIComponent(c.slice(11)) : '';
    }
    if (!token) throw new Error('No se obtuvo el token de Marcanet. Abre marcanet2.impi.gob.mx una vez y reintenta.');
    return token;
  }

  async function post(path, body, retry = true) {
    const r = await fetch(API + path, {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'X-XSRF-TOKEN': await getToken() },
      body: JSON.stringify(body)
    });
    if (r.status === 400) {
      const t = await r.text();
      if (/validation errors/i.test(t)) throw new Error('Marcanet rechazó la consulta: ' + (t.match(/"errors":\{[^}]*\}/)?.[0] || t.slice(0, 200)));
      if (retry) { await getToken(true); return post(path, body, false); }
    }
    if (r.status === 403 && retry) { await getToken(true); return post(path, body, false); }
    if (!r.ok) throw new Error('Marcanet respondió ' + r.status);
    const j = await r.json();
    if (j?.Result && !j.Result.Status) throw new Error(j.Result.Error || 'Marcanet no pudo completar la búsqueda');
    return j.Data;
  }

  const clasesNum = c => String(c || '').split(/[\s,;]+/).map(Number).filter(n => Number.isInteger(n) && n >= 1 && n <= 45);

  // Búsqueda simple: texto en denominación (y otros campos opcionales), filtrando por clases.
  // Marcanet acepta máximo 100 por página: se recorren hasta `max` resultados, con pausa entre páginas.
  async function simple(texto, clases = [], { similares = false, sinonimos = false, campos = ['NOM_DENOMINACION'], max = 500 } = {}) {
    const subs = [{ GroupOperator: 1, SubGroups: [], Conditions: campos.map(f => ({ Type: 0, Field: f, Operator: similares && f === 'NOM_DENOMINACION' ? 6 : 0, Value: texto })) }];
    const cl = clasesNum(clases);
    if (cl.length) subs.push({ GroupOperator: 1, SubGroups: [], Conditions: cl.map(c => ({ Type: 0, Field: 'COD_CLASE', Operator: 0, Value: String(c) })) });
    const items = []; let total = 0;
    for (let pagina = 1; ; pagina++) {
      const d = await post('search/simple', { UseNameSimilarity: similares, UseSynonyms: sinonimos, SearchGroup: { SubGroups: subs, GroupOperator: 0, Conditions: [] }, OrderBy: null, NumeroPagina: pagina, LargoPagina: 100 });
      total = d.TotalRecords; items.push(...(d.Results || []).map(norm));
      if (!d.HasNextPage || items.length >= max) break;
      await new Promise(r => setTimeout(r, 600));
    }
    return { total, items };
  }

  // Búsqueda fonética: requiere al menos una clase. Umbral 75 es el valor por defecto del IMPI.
  async function fonetica(texto, clases, umbral = 75) {
    const cl = clasesNum(clases);
    if (!cl.length) throw new Error('La búsqueda fonética requiere al menos una clase.');
    const d = await post('search/phonetic', { NomDenominacion: texto.trim(), Umbral: umbral, Ids: null, CodigosViena: null, ClaseNiza: cl.map(String) });
    return { total: d.TotalRecords, items: (d.Results || []).map(norm) };
  }

  // Ficha completa del expediente.
  async function expediente(tipo, anio, numero) {
    const d = await post('Expediente', { Type: +tipo, Year: +anio, Expediente: +numero });
    const p = a => (a || []).map(x => x.Nombre).filter(Boolean).join('; ');
    return {
      expediente: d.ExpedienteNumero, registro: d.NumRegistro > 0 ? d.NumRegistro : '',
      registro_internacional: d.NumRegistroInternacional && d.NumRegistroInternacional !== '-1' ? d.NumRegistroInternacional : '',
      signo: d.Denominacion?.Texto || '', tipo: d.TipoComposicionDescripcion || '', clases: d.TextoClases || '',
      tipo_solicitud: d.TipoSolicitudDescripcion || '', estatus: d.Estatus || '',
      fecha_presentacion: f(d.FechaPresentacion), fecha_registro: f(d.FechaRegistro), vigencia: f(d.FechaVigencia), primer_uso: f(d.FechaPrimerUso),
      titular: p(d.Titulares), apoderado: p(d.Apoderados), licenciatarios: p(d.Licenciatarios),
      productos: (d.ProductosServicios || []).map(x => `Cl. ${x.Clase}: ${x.Producto}`).join(' / '),
      viena: (d.CodigoViena || []).map(x => x.Codigo || x.Descripcion || '').filter(Boolean).join(', '),
      tramites: (d.Tramites || []).flatMap(t => [...(t.Dictamenes || []), ...(t.Promociones || [])]).map(x => [f(x.Fecha || x.FechaOficio || x.FechaPromocion), x.Descripcion || x.Tipo || '', x.Folio || ''].filter(Boolean).join(' · ')).filter(Boolean),
      vidoc: `https://vidoc.impi.gob.mx/ViDoc/visormarcas.do?usr=VIDOC&texp=MA&tdoc=E&id=MA/${{1:'M',2:'N',3:'A',4:'MC'}[d.TipoSolicitud] || 'M'}/${d.AnoSolicitud}/${String(d.ExpedienteNumero).padStart(7, '0')}`,
      _raw: d
    };
  }

  // Ficha por número: "Reg. 1234567" busca por número de registro; "Exp. 1234567" o un número solo, por expediente.
  async function porNumero(txt) {
    const s = String(txt).trim(), num = s.replace(/\D/g, '');
    if (!num) throw new Error('Número vacío');
    const esReg = /^\s*(reg|r\b|registro)/i.test(s);
    const d = await post('search/simple', { UseNameSimilarity: false, UseSynonyms: false, SearchGroup: { SubGroups: [{ GroupOperator: 1, SubGroups: [], Conditions: [{ Type: 0, Field: esReg ? 'REGISTRO' : 'EXPEDIENTE', Operator: 0, Value: num }] }], GroupOperator: 0, Conditions: [] }, OrderBy: null, NumeroPagina: 1, LargoPagina: 5 });
    const g = (d.Results || []).map(r => r.DatosGenerales || {}).find(g => String(esReg ? g.Registro : g.Expediente) === num);
    if (!g) throw new Error(`${esReg ? 'registro' : 'expediente'} no encontrado`);
    const e = await expediente(g.IdTipoSolicitud || 1, g.AnoSolicitud || 1985, g.Expediente);
    e.consulta = (esReg ? 'Reg. ' : 'Exp. ') + num;
    if (!e.estatus) e.estatus = g.Estatus || '';
    if (!e.signo) e.signo = g.Denominacion || '(diseño sin denominación)';
    return e;
  }

  const f = s => (s ? String(s).slice(0, 10) : '');
  function norm(r) {
    const g = r.DatosGenerales || {};
    return {
      signo: g.Denominacion || r.SignoDistintivo?.Denominacion || '', expediente: g.Expediente, registro: g.Registro || '',
      clases: g.TxtClases || '', tipo: g.TipoMarca || '', estatus: g.Estatus || '',
      titular: (r.Interesado || []).filter(i => /TITULAR/i.test(i.RelacionDescripcion)).map(i => i.NombreInteresado.replace(/\s+/g, ' ')).join('; '),
      presentacion: f(g.FechaRecepcion), registro_fecha: f(g.FechaRegistro), vigencia: f(g.FechaVigencia),
      similitud: r.Coincidencia?.Score ?? '', _tipo: g.IdTipoSolicitud, _anio: g.AnoSolicitud,
      logo: g.Expediente ? `${API}Logo?Type=${g.IdTipoSolicitud}&Year=${g.AnoSolicitud}&Number=${g.Expediente}` : ''
    };
  }

  // Texto listo para pegar en AVA IA (Búsqueda → "pega aquí el texto de los resultados").
  function textoParaAVA(res, consulta) {
    const head = `RESULTADOS MARCANET 2.0 (IMPI) · ${consulta} · ${res.total} registros · consultado ${new Date().toLocaleString('es-MX')}`;
    const rows = res.items.map((x, i) => `${i + 1}. ${x.signo} | Exp. ${x.expediente}${x.registro ? ' | Reg. ' + x.registro : ''} | Cl. ${x.clases} | ${x.tipo} | ${x.estatus || 's/estatus'} | Titular: ${x.titular}${x.vigencia ? ' | Vigencia: ' + x.vigencia : ''}${x.similitud !== '' ? ' | Similitud fonética: ' + x.similitud + '%' : ''}`);
    return [head, ...rows].join('\n');
  }
  function fichaParaAVA(e) {
    return `FICHA MARCANET 2.0 (IMPI)${e.consulta ? ' · consultado como ' + e.consulta : ''}
Expediente: ${e.expediente}
Registro: ${e.registro}
Registro internacional: ${e.registro_internacional}
Signo: ${e.signo} (${e.tipo})
Tipo de solicitud: ${e.tipo_solicitud}
Clase(s): ${e.clases}
Estatus: ${e.estatus}
Fecha de presentación: ${e.fecha_presentacion}
Fecha de registro: ${e.fecha_registro}
Vigencia: ${e.vigencia}
Fecha de primer uso: ${e.primer_uso}
Titular: ${e.titular}
Apoderado: ${e.apoderado}
Licenciatarios: ${e.licenciatarios}
Productos/servicios: ${e.productos}
Códigos de Viena: ${e.viena}
Oficios y promociones: ${e.tramites.length ? '\n- ' + e.tramites.join('\n- ') : '(sin datos públicos)'}`;
  }

  return { simple, fonetica, expediente, porNumero, textoParaAVA, fichaParaAVA };
})();
if (typeof window !== 'undefined') window.MARCANET = MARCANET;
