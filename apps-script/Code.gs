/**
 * ============================================================
 *  MINING CAMP MANAGEMENT — Google Apps Script REST API
 * ============================================================
 *  CÓMO DESPLEGAR:
 *  1. Abre tu Google Spreadsheet
 *  2. Extensiones → Apps Script
 *  3. Pega todo este código en Code.gs
 *  4. Implementar → Nueva implementación
 *     - Tipo: Aplicación web
 *     - Ejecutar como: Yo
 *     - Quién puede acceder: Cualquier usuario
 *  5. Copia la URL de implementación y pégala en la app
 *     (Configuración → Google Sheets)
 * ============================================================
 */

// Nombres de las pestañas en el Spreadsheet
const SHEETS = {
  campamentos:  'Campamentos',
  pabellones:   'Pabellones',
  cuartos:      'Cuartos',
  camas:        'Camas',
  huespedes:    'Huespedes',
  asignaciones: 'Asignaciones',
  usuarios:     'Usuarios',
  logAuditoria: 'LogAuditoria',
  mantenimiento:'Mantenimiento',
};

// Columnas de cada pestaña (orden exacto)
const HEADERS = {
  Campamentos:  ['id','nombre','ubicacion','estado','codigo'],
  Pabellones:   ['id','idHotel','nombre','codigo','nPisos'],
  Cuartos:      ['id','idPabellon','idHotel','piso','numero','habitacionNum','estado'],
  Camas:        ['id','codigo','idCuarto','camarote','nivel','estado','idHuespedActual'],
  Huespedes:    ['id','nombre','rut','empresa','cargo','area','turno','sexo','hc','telefono','observaciones','activo'],
  Asignaciones: ['id','idHuesped','idCama','fechaLlegada','fechaSalidaEstimada','fechaSalidaReal','estado'],
  Usuarios:     ['id','dni','nombre','rol','activo','password'],
  LogAuditoria: ['id','timestamp','usuario','accion','entidad','idAfectado','valorAnterior','valorNuevo'],
  Mantenimiento:['id','idCuarto','descripcion','prioridad','estado','fecha'],
};

// ===================== ENTRY POINTS ========================

function doGet(e) {
  try {
    const action = (e.parameter && e.parameter.action) || 'all';
    let result;
    if (action === 'all')  result = getAllData();
    else if (action === 'ping') result = { ok: true, ts: new Date().toISOString() };
    else result = { error: 'Acción GET no válida: ' + action };
    return jsonResponse(result);
  } catch (err) {
    return jsonResponse({ error: err.message });
  }
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    const { action, sheet, data, id, rows } = body;
    let result;

    switch (action) {
      case 'add':              result = addRow(sheet, data);               break;
      case 'update':           result = updateRow(sheet, id, data);        break;
      case 'delete':           result = deleteRow(sheet, id);              break;
      case 'updateMany':       result = updateManyRows(sheet, rows);       break;
      case 'checkIn':          result = doCheckIn(data);                   break;
      case 'checkOut':         result = doCheckOut(data);                  break;
      case 'addMaintenance':   result = doAddMaintenance(data);            break;
      case 'closeMaintenance': result = doCloseMaintenance(data);          break;
      case 'addLog':           result = addRow(SHEETS.logAuditoria, data); break;
      case 'initData':         result = initializeData(data);              break;
      case 'clearData':        result = clearAllData();                    break;
      default:                 result = { error: 'Acción no válida: ' + action };
    }

    return jsonResponse(result);
  } catch (err) {
    return jsonResponse({ error: err.message });
  }
}

// ===================== HELPERS =============================

function jsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

function getSheet(sheetName) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) sheet = ss.insertSheet(sheetName);
  return sheet;
}

function ensureHeaders(sheet, sheetName) {
  const headers = HEADERS[sheetName];
  if (!headers) return;
  const lastCol = sheet.getLastColumn();
  const hasHeaders = lastCol > 0 && sheet.getRange(1, 1).getValue() !== '';
  if (!hasHeaders) {
    const range = sheet.getRange(1, 1, 1, headers.length);
    range.setValues([headers]);
    range.setBackground('#1e3a5f');
    range.setFontColor('#ffffff');
    range.setFontWeight('bold');
    sheet.setFrozenRows(1);
    for (let i = 1; i <= headers.length; i++) sheet.autoResizeColumn(i);
  }
}

function sheetToObjects(sheet) {
  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  if (lastRow < 2 || lastCol < 1) return [];
  const data = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  const headers = data[0];
  return data.slice(1).map(function(row) {
    var obj = {};
    headers.forEach(function(h, i) {
      var val = row[i];
      // Parse JSON objects/arrays stored as strings
      if (typeof val === 'string' && val.length > 0 && (val[0] === '{' || val[0] === '[')) {
        try { val = JSON.parse(val); } catch(e) {}
      }
      // Normalize booleans
      if (val === 'TRUE')  val = true;
      if (val === 'FALSE') val = false;
      // Empty string → null
      obj[h] = (val === '') ? null : val;
    });
    return obj;
  });
}

function serializeValue(val) {
  if (val === null || val === undefined) return '';
  if (typeof val === 'boolean') return val;
  if (typeof val === 'object') return JSON.stringify(val);
  return val;
}

function addRow(sheetName, data) {
  const sheet = getSheet(sheetName);
  ensureHeaders(sheet, sheetName);
  const headers = HEADERS[sheetName];
  if (!headers) return { error: 'Sheet no reconocida: ' + sheetName };
  const row = headers.map(function(h) { return serializeValue(data[h]); });
  sheet.appendRow(row);
  return { ok: true };
}

function findRowIndex(sheet, id) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return -1;
  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === String(id)) return i + 2; // 1-indexed
  }
  return -1;
}

function updateRow(sheetName, id, data) {
  const sheet = getSheet(sheetName);
  const headers = HEADERS[sheetName];
  if (!headers) return { error: 'Sheet no reconocida: ' + sheetName };
  const rowIdx = findRowIndex(sheet, id);
  if (rowIdx < 0) return { error: 'ID no encontrado: ' + id + ' en ' + sheetName };
  const current = sheet.getRange(rowIdx, 1, 1, headers.length).getValues()[0];
  const updated = headers.map(function(h, i) {
    return data.hasOwnProperty(h) ? serializeValue(data[h]) : current[i];
  });
  sheet.getRange(rowIdx, 1, 1, headers.length).setValues([updated]);
  return { ok: true };
}

function deleteRow(sheetName, id) {
  const sheet = getSheet(sheetName);
  const rowIdx = findRowIndex(sheet, id);
  if (rowIdx < 0) return { error: 'ID no encontrado: ' + id };
  sheet.deleteRow(rowIdx);
  return { ok: true };
}

function updateManyRows(sheetName, rows) {
  // rows = [{ id, data }, ...]
  const sheet = getSheet(sheetName);
  const headers = HEADERS[sheetName];
  if (!headers) return { error: 'Sheet no reconocida: ' + sheetName };
  const lastRow = sheet.getLastRow();
  if (lastRow < 2 || !rows || rows.length === 0) return { ok: true };

  const allData = sheet.getRange(1, 1, lastRow, headers.length).getValues();

  // Build id→rowIndex map
  var idMap = {};
  for (var i = 1; i < allData.length; i++) {
    idMap[String(allData[i][0])] = i;
  }

  rows.forEach(function(item) {
    var idx = idMap[String(item.id)];
    if (idx === undefined) return;
    headers.forEach(function(h, j) {
      if (item.data.hasOwnProperty(h)) allData[idx][j] = serializeValue(item.data[h]);
    });
  });

  sheet.getRange(1, 1, allData.length, headers.length).setValues(allData);
  return { ok: true };
}

// =================== FETCH ALL DATA ========================

function getAllData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  var result = {};
  Object.entries(SHEETS).forEach(function(entry) {
    var key = entry[0], name = entry[1];
    var sheet = ss.getSheetByName(name);
    result[key] = sheet ? sheetToObjects(sheet) : [];
  });
  return result;
}

// =================== OPERACIONES COMPLEJAS =================

function doCheckIn(data) {
  var id = data.id, idHuesped = data.idHuesped, idCama = data.idCama;
  var fechaLlegada = data.fechaLlegada, fechaSalidaEstimada = data.fechaSalidaEstimada;

  // Verificar cama
  var camas = sheetToObjects(getSheet(SHEETS.camas));
  var cama = camas.filter(function(c) { return c.id === idCama; })[0];
  if (!cama) return { ok: false, error: 'Cama no encontrada' };
  if (cama.estado !== 'libre' && cama.estado !== 'reservada') {
    return { ok: false, error: 'La cama no está disponible (estado: ' + cama.estado + ')' };
  }

  // Actualizar cama
  updateRow(SHEETS.camas, idCama, { estado: 'ocupada', idHuespedActual: idHuesped });
  // Actualizar cuarto
  updateRow(SHEETS.cuartos, cama.idCuarto, { estado: 'ocupado' });

  // Crear asignación
  var asignacion = {
    id: id, idHuesped: idHuesped, idCama: idCama,
    fechaLlegada: fechaLlegada, fechaSalidaEstimada: fechaSalidaEstimada,
    fechaSalidaReal: null, estado: 'activa'
  };
  addRow(SHEETS.asignaciones, asignacion);

  return { ok: true, asignacion: asignacion };
}

function doCheckOut(data) {
  var idAsignacion = data.idAsignacion, fechaSalidaReal = data.fechaSalidaReal;
  var idCama = data.idCama, idCuarto = data.idCuarto;

  updateRow(SHEETS.asignaciones, idAsignacion, { fechaSalidaReal: fechaSalidaReal, estado: 'cerrada' });
  updateRow(SHEETS.camas, idCama, { estado: 'limpieza', idHuespedActual: null });

  // Si todas las camas del cuarto están libres/limpieza → cuarto en limpieza
  var camas = sheetToObjects(getSheet(SHEETS.camas));
  var camasEnCuarto = camas.filter(function(c) { return c.idCuarto === idCuarto; });
  var allFree = camasEnCuarto.every(function(c) {
    return c.estado === 'libre' || c.estado === 'limpieza';
  });
  if (allFree) updateRow(SHEETS.cuartos, idCuarto, { estado: 'limpieza' });

  return { ok: true };
}

function doAddMaintenance(data) {
  var ticket = data.ticket, camaIds = data.camaIds, idCuarto = data.idCuarto;

  addRow(SHEETS.mantenimiento, ticket);

  if (camaIds && camaIds.length > 0) {
    updateManyRows(SHEETS.camas, camaIds.map(function(cid) {
      return { id: cid, data: { estado: 'mantenimiento' } };
    }));
  }
  updateRow(SHEETS.cuartos, idCuarto, { estado: 'mantenimiento' });

  return { ok: true };
}

function doCloseMaintenance(data) {
  var id = data.id, idCuarto = data.idCuarto, camaIds = data.camaIds;

  updateRow(SHEETS.mantenimiento, id, { estado: 'cerrado' });

  if (camaIds && camaIds.length > 0) {
    updateManyRows(SHEETS.camas, camaIds.map(function(cid) {
      return { id: cid, data: { estado: 'limpieza' } };
    }));
  }
  updateRow(SHEETS.cuartos, idCuarto, { estado: 'limpieza' });

  return { ok: true };
}

// =================== INICIALIZACIÓN ========================

function initializeData(allData) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var camasSheet = ss.getSheetByName(SHEETS.camas);
  if (camasSheet && camasSheet.getLastRow() > 1) {
    return { ok: false, error: 'Los datos ya existen. Usa "Limpiar datos" primero.' };
  }

  Object.entries(SHEETS).forEach(function(entry) {
    var key = entry[0], sheetName = entry[1];
    var records = allData[key];
    if (!records || records.length === 0) return;
    var headers = HEADERS[sheetName];
    if (!headers) return;
    var sheet = getSheet(sheetName);
    ensureHeaders(sheet, sheetName);
    var rows = records.map(function(obj) {
      return headers.map(function(h) { return serializeValue(obj[h]); });
    });
    sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
  });

  return { ok: true, message: 'Datos inicializados correctamente' };
}

function clearAllData() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.values(SHEETS).forEach(function(sheetName) {
    var sheet = ss.getSheetByName(sheetName);
    if (!sheet || sheet.getLastRow() < 2) return;
    sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).clearContent();
  });
  return { ok: true };
}
