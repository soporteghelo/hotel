import { create } from 'zustand';
import { api, getScriptUrl } from '../services/sheetsApi.js';
import { generateSeedData } from '../utils/seedData.js';
import { nowISO } from '../utils/dates.js';

// Nombres de pestañas para operaciones simples
const SHEET = {
  hotels:        'Campamentos',
  pabellones:    'Pabellones',
  cuartos:       'Cuartos',
  camas:         'Camas',
  huespedes:     'Huespedes',
  asignaciones:  'Asignaciones',
  usuarios:      'Usuarios',
  logAuditoria:  'LogAuditoria',
  mantenimiento: 'Mantenimiento',
};

function generateId(prefix = 'id') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function loadSavedUser() {
  try { return JSON.parse(localStorage.getItem('mining-user') || 'null'); }
  catch { return null; }
}

const useStore = create((set, get) => ({
  // ========== STATE ==========
  hotels:        [],
  pabellones:    [],
  cuartos:       [],
  camas:         [],
  huespedes:     [],
  asignaciones:  [],
  usuarios:      [],
  logAuditoria:  [],
  mantenimiento: [],
  currentUser:   loadSavedUser(),

  isLoading: false,
  isSaving:  false,
  syncError: null,
  lastSync:  null,
  initialized: false,

  // ========== CARGA DE DATOS ==========
  loadData: async () => {
    const url = getScriptUrl();
    if (!url) {
      // Sin URL configurada → modo demo con seed data
      const seed = generateSeedData();
      set({ ...seed, initialized: true, syncError: null, lastSync: null });
      return;
    }
    set({ isLoading: true, syncError: null });
    try {
      const data = await api.getAll();
      set({
        hotels:        data.campamentos   || [],
        pabellones:    data.pabellones    || [],
        cuartos:       data.cuartos       || [],
        camas:         data.camas         || [],
        huespedes:     data.huespedes     || [],
        asignaciones:  data.asignaciones  || [],
        usuarios:      data.usuarios      || [],
        logAuditoria:  data.logAuditoria  || [],
        mantenimiento: data.mantenimiento || [],
        initialized: true,
        lastSync:    new Date().toISOString(),
        syncError:   null,
      });
    } catch (err) {
      set({ syncError: err.message });
      // Fallback a seed data para no dejar la app vacía
      if (!get().initialized) {
        const seed = generateSeedData();
        set({ ...seed, initialized: true });
      }
    } finally {
      set({ isLoading: false });
    }
  },

  // ========== AUTH ==========
  login: (dni, password) => {
    const { usuarios } = get();
    const user = usuarios.find(
      u => String(u.dni).trim() === String(dni).trim() && String(u.password) === String(password) && u.activo
    );
    if (user) {
      set({ currentUser: user });
      localStorage.setItem('mining-user', JSON.stringify(user));
      get().addLog('LOGIN', 'Usuario', user.id, null, { dni: user.dni });
      return { success: true, user };
    }
    return { success: false, error: 'DNI o contraseña incorrectos' };
  },

  logout: () => {
    const { currentUser } = get();
    if (currentUser) get().addLog('LOGOUT', 'Usuario', currentUser.id, null, { dni: currentUser.dni });
    set({ currentUser: null });
    localStorage.removeItem('mining-user');
  },

  // ========== PERFIL ==========
  updatePerfil: (id, data) => {
    const prev = get().usuarios.find(u => u.id === id);
    const updated = { ...prev, ...data };
    const isCurrentUser = get().currentUser?.id === id;
    set(s => ({
      usuarios:    s.usuarios.map(u => u.id === id ? updated : u),
      currentUser: isCurrentUser ? updated : s.currentUser,
    }));
    if (isCurrentUser) localStorage.setItem('mining-user', JSON.stringify(updated));
    get().addLog('EDITAR_PERFIL', 'Usuario', id, { nombre: prev?.nombre }, { nombre: data.nombre });
    if (getScriptUrl()) api.update(SHEET.usuarios, id, data).catch(() => {});
  },

  // ========== AUDIT LOG ==========
  addLog: (accion, entidad, idAfectado, valorAnterior, valorNuevo) => {
    const { currentUser } = get();
    const entry = {
      id:            generateId('log'),
      timestamp:     nowISO(),
      usuario:       currentUser?.dni || 'sistema',
      accion,
      entidad,
      idAfectado:    idAfectado    || '',
      valorAnterior: valorAnterior || null,
      valorNuevo:    valorNuevo    || null,
    };
    set(s => ({ logAuditoria: [entry, ...s.logAuditoria] }));
    // Fire and forget — los logs no bloquean la UI
    if (getScriptUrl()) api.addLog(entry).catch(() => {});
  },

  // ========== CAMPAMENTOS ==========
  addHotel: async (data) => {
    const hotel = { id: generateId('h'), ...data };
    set(s => ({ hotels: [...s.hotels, hotel] }));
    get().addLog('CREAR_CAMPAMENTO', 'Campamento', hotel.id, null, data);
    if (getScriptUrl()) await api.add(SHEET.hotels, hotel);
    return hotel;
  },

  updateHotel: async (id, data) => {
    const prev = get().hotels.find(h => h.id === id);
    set(s => ({ hotels: s.hotels.map(h => h.id === id ? { ...h, ...data } : h) }));
    get().addLog('EDITAR_CAMPAMENTO', 'Campamento', id, prev, data);
    if (getScriptUrl()) await api.update(SHEET.hotels, id, data);
  },

  // ========== PABELLONES ==========
  addPabellon: async (data) => {
    const pabellon = { id: generateId('p'), ...data };
    set(s => ({ pabellones: [...s.pabellones, pabellon] }));
    get().addLog('CREAR_PABELLON', 'Pabellon', pabellon.id, null, data);
    if (getScriptUrl()) await api.add(SHEET.pabellones, pabellon);
    return pabellon;
  },

  updatePabellon: async (id, data) => {
    const prev = get().pabellones.find(p => p.id === id);
    set(s => ({ pabellones: s.pabellones.map(p => p.id === id ? { ...p, ...data } : p) }));
    get().addLog('EDITAR_PABELLON', 'Pabellon', id, prev, data);
    if (getScriptUrl()) await api.update(SHEET.pabellones, id, data);
  },

  // ========== CUARTOS ==========
  addCuarto: async (data) => {
    const cuarto = { id: generateId('c'), ...data };
    set(s => ({ cuartos: [...s.cuartos, cuarto] }));
    get().addLog('CREAR_CUARTO', 'Cuarto', cuarto.id, null, data);
    if (getScriptUrl()) await api.add(SHEET.cuartos, cuarto);
    return cuarto;
  },

  updateCuarto: async (id, data) => {
    const prev = get().cuartos.find(c => c.id === id);
    set(s => ({ cuartos: s.cuartos.map(c => c.id === id ? { ...c, ...data } : c) }));
    get().addLog('EDITAR_CUARTO', 'Cuarto', id, prev, data);
    if (getScriptUrl()) await api.update(SHEET.cuartos, id, data);
  },

  // ========== CAMAS ==========
  updateCama: async (id, data) => {
    const prev = get().camas.find(c => c.id === id);
    set(s => ({ camas: s.camas.map(c => c.id === id ? { ...c, ...data } : c) }));
    get().addLog('EDITAR_CAMA', 'Cama', id, prev, data);
    if (getScriptUrl()) await api.update(SHEET.camas, id, data);
  },

  addCama: async (data) => {
    const cama = { id: generateId('cama'), ...data };
    set(s => ({ camas: [...s.camas, cama] }));
    if (getScriptUrl()) await api.add(SHEET.camas, cama);
    return cama;
  },

  // ========== ELIMINAR ESTRUCTURAS ==========
  deletePabellon: async (id) => {
    const { cuartos, camas } = get();
    const cuartoIds = cuartos.filter(c => c.idPabellon === id).map(c => c.id);
    const camasAfectadas = camas.filter(c => cuartoIds.includes(c.idCuarto));
    if (camasAfectadas.some(c => c.estado === 'ocupada')) {
      return { success: false, error: 'Hay camas ocupadas en este pabellón' };
    }
    const camaIds = camasAfectadas.map(c => c.id);
    set(s => ({
      pabellones: s.pabellones.filter(p => p.id !== id),
      cuartos:    s.cuartos.filter(c => !cuartoIds.includes(c.id)),
      camas:      s.camas.filter(c => !camaIds.includes(c.id)),
    }));
    get().addLog('ELIMINAR_PABELLON', 'Pabellon', id, null, null);
    if (getScriptUrl()) {
      api.delete(SHEET.pabellones, id).catch(() => {});
      cuartoIds.forEach(cid => api.delete(SHEET.cuartos, cid).catch(() => {}));
      camaIds.forEach(cid => api.delete(SHEET.camas, cid).catch(() => {}));
    }
    return { success: true };
  },

  deleteCuarto: async (id) => {
    const { camas } = get();
    const camasDelCuarto = camas.filter(c => c.idCuarto === id);
    if (camasDelCuarto.some(c => c.estado === 'ocupada')) {
      return { success: false, error: 'Hay camas ocupadas en esta habitación' };
    }
    const camaIds = camasDelCuarto.map(c => c.id);
    set(s => ({
      cuartos: s.cuartos.filter(c => c.id !== id),
      camas:   s.camas.filter(c => c.idCuarto !== id),
    }));
    get().addLog('ELIMINAR_CUARTO', 'Cuarto', id, null, null);
    if (getScriptUrl()) {
      api.delete(SHEET.cuartos, id).catch(() => {});
      camaIds.forEach(cid => api.delete(SHEET.camas, cid).catch(() => {}));
    }
    return { success: true };
  },

  // ========== HUESPEDES ==========
  addHuesped: async (data) => {
    const huesped = { id: generateId('hsp'), activo: true, ...data };
    set(s => ({ huespedes: [...s.huespedes, huesped] }));
    get().addLog('CREAR_HUESPED', 'Huesped', huesped.id, null, data);
    if (getScriptUrl()) await api.add(SHEET.huespedes, huesped);
    return huesped;
  },

  updateHuesped: async (id, data) => {
    const prev = get().huespedes.find(h => h.id === id);
    set(s => ({ huespedes: s.huespedes.map(h => h.id === id ? { ...h, ...data } : h) }));
    get().addLog('EDITAR_HUESPED', 'Huesped', id, prev, data);
    if (getScriptUrl()) await api.update(SHEET.huespedes, id, data);
  },

  deleteHuesped: async (id) => {
    const prev = get().huespedes.find(h => h.id === id);
    set(s => ({ huespedes: s.huespedes.map(h => h.id === id ? { ...h, activo: false } : h) }));
    get().addLog('ELIMINAR_HUESPED', 'Huesped', id, prev, { activo: false });
    if (getScriptUrl()) await api.update(SHEET.huespedes, id, { activo: false });
  },

  // ========== CHECK-IN ==========
  checkIn: async ({ idHuesped, idCama, fechaLlegada, fechaSalidaEstimada }) => {
    const { camas, cuartos, huespedes } = get();
    const cama    = camas.find(c => c.id === idCama);
    const huesped = huespedes.find(h => h.id === idHuesped);
    if (!cama || !huesped) return { success: false, error: 'Cama o huésped no encontrado' };
    if (cama.estado !== 'libre' && cama.estado !== 'reservada') {
      return { success: false, error: 'La cama no está disponible' };
    }

    const asignacionId = generateId('asig');
    const asignacion = {
      id: asignacionId, idHuesped, idCama,
      fechaLlegada, fechaSalidaEstimada,
      fechaSalidaReal: null, estado: 'activa',
    };

    if (getScriptUrl()) {
      set({ isSaving: true });
      try {
        const res = await api.checkIn({ id: asignacionId, idHuesped, idCama, fechaLlegada, fechaSalidaEstimada });
        if (!res.ok) return { success: false, error: res.error };
      } catch (err) {
        set({ isSaving: false });
        return { success: false, error: err.message };
      }
      set({ isSaving: false });
    }

    // Actualizar estado local
    set(s => ({
      camas:       s.camas.map(c =>
        c.id === idCama ? { ...c, estado: 'ocupada', idHuespedActual: idHuesped } : c
      ),
      cuartos:     s.cuartos.map(c =>
        c.id === cama.idCuarto ? { ...c, estado: 'ocupado' } : c
      ),
      asignaciones: [...s.asignaciones, asignacion],
    }));

    get().addLog('CHECK_IN', 'Asignacion', asignacionId, null, {
      huesped: huesped.nombre, cama: cama.codigo, fechaLlegada, fechaSalidaEstimada,
    });

    return { success: true, asignacion };
  },

  // ========== CHECK-OUT ==========
  checkOut: async ({ idAsignacion, fechaSalidaReal }) => {
    const { asignaciones, camas, cuartos, huespedes } = get();
    const asignacion = asignaciones.find(a => a.id === idAsignacion);
    if (!asignacion) return { success: false, error: 'Asignación no encontrada' };

    const cama    = camas.find(c => c.id === asignacion.idCama);
    const huesped = huespedes.find(h => h.id === asignacion.idHuesped);

    if (getScriptUrl()) {
      set({ isSaving: true });
      try {
        const res = await api.checkOut({
          idAsignacion,
          fechaSalidaReal,
          idCama:   asignacion.idCama,
          idCuarto: cama?.idCuarto,
        });
        if (!res.ok) return { success: false, error: res.error };
      } catch (err) {
        set({ isSaving: false });
        return { success: false, error: err.message };
      }
      set({ isSaving: false });
    }

    // Actualizar estado local
    const updatedCamas = camas.map(c =>
      c.id === asignacion.idCama ? { ...c, estado: 'limpieza', idHuespedActual: null } : c
    );
    let updatedCuartos = cuartos;
    if (cama) {
      const camasEnCuarto = updatedCamas.filter(c => c.idCuarto === cama.idCuarto);
      const allFree = camasEnCuarto.every(c => c.estado === 'libre' || c.estado === 'limpieza');
      if (allFree) {
        updatedCuartos = cuartos.map(c =>
          c.id === cama.idCuarto ? { ...c, estado: 'limpieza' } : c
        );
      }
    }
    set({
      asignaciones: asignaciones.map(a =>
        a.id === idAsignacion ? { ...a, fechaSalidaReal, estado: 'cerrada' } : a
      ),
      camas:    updatedCamas,
      cuartos:  updatedCuartos,
    });

    get().addLog('CHECK_OUT', 'Asignacion', idAsignacion, { estado: 'activa' }, {
      estado: 'cerrada', huesped: huesped?.nombre, fechaSalidaReal,
    });

    return { success: true };
  },

  // ========== MANTENIMIENTO ==========
  addMantenimiento: async (data) => {
    const ticket = { id: generateId('mant'), ...data };
    const { camas, cuartos } = get();
    const camasEnCuarto = camas.filter(c => c.idCuarto === data.idCuarto);

    // Actualizar local inmediatamente (optimista)
    set(s => ({
      mantenimiento: [...s.mantenimiento, ticket],
      camas:   s.camas.map(c =>
        c.idCuarto === data.idCuarto ? { ...c, estado: 'mantenimiento' } : c
      ),
      cuartos: s.cuartos.map(c =>
        c.id === data.idCuarto ? { ...c, estado: 'mantenimiento' } : c
      ),
    }));

    get().addLog('CREAR_TICKET', 'Mantenimiento', ticket.id, null, data);

    if (getScriptUrl()) {
      set({ isSaving: true });
      try {
        await api.addMaintenance({
          ticket,
          camaIds: camasEnCuarto.map(c => c.id),
          idCuarto: data.idCuarto,
        });
      } finally {
        set({ isSaving: false });
      }
    }

    return ticket;
  },

  updateMantenimiento: async (id, data) => {
    const prev = get().mantenimiento.find(m => m.id === id);
    set(s => ({ mantenimiento: s.mantenimiento.map(m => m.id === id ? { ...m, ...data } : m) }));

    if (data.estado === 'cerrado' && prev) {
      const { camas, cuartos } = get();
      const ticket = { ...prev, ...data };
      const camasEnMant = camas.filter(
        c => c.idCuarto === ticket.idCuarto && c.estado === 'mantenimiento'
      );
      set(s => ({
        camas: s.camas.map(c =>
          c.idCuarto === ticket.idCuarto && c.estado === 'mantenimiento'
            ? { ...c, estado: 'limpieza' }
            : c
        ),
        cuartos: s.cuartos.map(c =>
          c.id === ticket.idCuarto ? { ...c, estado: 'limpieza' } : c
        ),
      }));

      if (getScriptUrl()) {
        set({ isSaving: true });
        try {
          await api.closeMaintenance({
            id,
            idCuarto: ticket.idCuarto,
            camaIds:  camasEnMant.map(c => c.id),
          });
        } finally {
          set({ isSaving: false });
        }
      }
    } else if (getScriptUrl()) {
      api.update(SHEET.mantenimiento, id, data).catch(() => {});
    }

    get().addLog('EDITAR_TICKET', 'Mantenimiento', id, prev, data);
  },

  // ========== USUARIOS ==========
  addUsuario: async (data) => {
    const usuario = { id: generateId('u'), activo: true, ...data };
    set(s => ({ usuarios: [...s.usuarios, usuario] }));
    get().addLog('CREAR_USUARIO', 'Usuario', usuario.id, null, { dni: data.dni, rol: data.rol });
    if (getScriptUrl()) await api.add(SHEET.usuarios, usuario);
    return usuario;
  },

  updateUsuario: async (id, data) => {
    const prev = get().usuarios.find(u => u.id === id);
    const updated = { ...prev, ...data };
    const isCurrentUser = get().currentUser?.id === id;
    set(s => ({
      usuarios:    s.usuarios.map(u => u.id === id ? updated : u),
      currentUser: isCurrentUser ? updated : s.currentUser,
    }));
    if (isCurrentUser) localStorage.setItem('mining-user', JSON.stringify(updated));
    get().addLog('EDITAR_USUARIO', 'Usuario', id, { dni: prev?.dni }, data);
    if (getScriptUrl()) await api.update(SHEET.usuarios, id, data);
  },

  // ========== ESTADO DE CAMA MANUAL ==========
  updateCamaEstado: async (idCama, nuevoEstado) => {
    const prev = get().camas.find(c => c.id === idCama);
    set(s => ({
      camas: s.camas.map(c =>
        c.id === idCama
          ? { ...c, estado: nuevoEstado, idHuespedActual: nuevoEstado === 'libre' ? null : c.idHuespedActual }
          : c
      ),
    }));
    get().addLog('CAMBIAR_ESTADO_CAMA', 'Cama', idCama, { estado: prev?.estado }, { estado: nuevoEstado });
    if (getScriptUrl()) {
      await api.update(SHEET.camas, idCama, {
        estado: nuevoEstado,
        idHuespedActual: nuevoEstado === 'libre' ? null : prev?.idHuespedActual,
      });
    }
  },

  // ========== INICIALIZAR SHEETS CON SEED DATA ==========
  initializeSheets: async () => {
    const seed = generateSeedData();
    set({ isSaving: true });
    try {
      const result = await api.initData({
        campamentos:  seed.hotels,
        pabellones:   seed.pabellones,
        cuartos:      seed.cuartos,
        camas:        seed.camas,
        huespedes:    seed.huespedes,
        asignaciones: seed.asignaciones,
        usuarios:     seed.usuarios,
        logAuditoria: seed.logAuditoria,
        mantenimiento:seed.mantenimiento,
      });
      if (result.ok) await get().loadData();
      return result;
    } finally {
      set({ isSaving: false });
    }
  },

  // ========== LIMPIAR TODOS LOS DATOS EN SHEETS ==========
  clearSheets: async () => {
    set({ isSaving: true });
    try {
      const result = await api.clearData();
      if (result.ok) await get().loadData();
      return result;
    } finally {
      set({ isSaving: false });
    }
  },
}));

export default useStore;
