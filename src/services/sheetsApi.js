// Clave donde se guarda la URL del Apps Script en localStorage
const URL_KEY = 'mining-script-url';

const DEFAULT_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxMAhWOQRTF9UVpsPyOrazKiEGirNz1CX9A4GTb3eaipP_9WMVllXNhrk4URRBcJEW3/exec';

export function getScriptUrl() {
  return localStorage.getItem(URL_KEY) || DEFAULT_SCRIPT_URL;
}

export function setScriptUrl(url) {
  if (url) localStorage.setItem(URL_KEY, url.trim());
  else localStorage.removeItem(URL_KEY);
}

// ----------------------------------------------------------------
// Fetch genérico
// IMPORTANTE: No se envía Content-Type: application/json en POST
// para evitar el preflight CORS que Apps Script no puede manejar.
// El body es text/plain con JSON embebido.
// ----------------------------------------------------------------
async function request(method, params = {}) {
  const url = getScriptUrl();
  if (!url) throw new Error('URL del script no configurada');

  let fetchUrl = url;
  const options = { method, redirect: 'follow' };

  if (method === 'GET') {
    const qs = new URLSearchParams(params).toString();
    if (qs) fetchUrl += '?' + qs;
  } else {
    options.body = JSON.stringify(params);
    // Sin Content-Type para evitar preflight CORS en Apps Script
  }

  const res = await fetch(fetchUrl, options);
  if (!res.ok) throw new Error(`Error HTTP ${res.status}`);

  const text = await res.text();
  let data;
  try { data = JSON.parse(text); }
  catch { throw new Error('Respuesta inválida del servidor'); }

  if (data && data.error) throw new Error(data.error);
  return data;
}

export const api = {
  ping:             ()               => request('GET',  { action: 'ping' }),
  getAll:           ()               => request('GET',  { action: 'all' }),
  add:              (sheet, data)    => request('POST', { action: 'add',              sheet, data }),
  update:           (sheet, id, data)=> request('POST', { action: 'update',           sheet, id, data }),
  delete:           (sheet, id)      => request('POST', { action: 'delete',           sheet, id }),
  updateMany:       (sheet, rows)    => request('POST', { action: 'updateMany',       sheet, rows }),
  checkIn:          (data)           => request('POST', { action: 'checkIn',          data }),
  checkOut:         (data)           => request('POST', { action: 'checkOut',         data }),
  addMaintenance:   (data)           => request('POST', { action: 'addMaintenance',   data }),
  closeMaintenance: (data)           => request('POST', { action: 'closeMaintenance', data }),
  addLog:           (data)           => request('POST', { action: 'addLog',           data }),
  initData:         (data)           => request('POST', { action: 'initData',         data }),
  clearData:        ()               => request('POST', { action: 'clearData' }),
};
