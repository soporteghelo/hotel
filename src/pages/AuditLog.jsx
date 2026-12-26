import React, { useState, useMemo } from 'react';
import { ClipboardList, ChevronLeft, ChevronRight as ChevRight } from 'lucide-react';
import useStore from '../store/useStore.js';
import Card from '../components/ui/Card.jsx';
import { formatDateTime, formatRelative } from '../utils/dates.js';

const PAGE_SIZE = 20;

const ACTION_LABELS = {
  CHECK_IN:             'Check-In',
  CHECK_OUT:            'Check-Out',
  CREAR_HUESPED:        'Nuevo Trabajador',
  EDITAR_HUESPED:       'Editar Trabajador',
  ELIMINAR_HUESPED:     'Eliminar Trabajador',
  CREAR_TICKET:         'Ticket Creado',
  EDITAR_TICKET:        'Ticket Actualizado',
  CAMBIAR_ESTADO_CAMA:  'Estado de Cama',
  EDITAR_PERFIL:        'Perfil Editado',
  LOGIN:                'Inicio de Sesión',
  LOGOUT:               'Cierre de Sesión',
  CREAR_CAMPAMENTO:     'Campamento Creado',
  CREAR_CUARTO:         'Cuarto Creado',
  EDITAR_CAMA:          'Cama Editada',
  CREAR_USUARIO:        'Usuario Creado',
  EDITAR_USUARIO:       'Usuario Editado',
};

const ACTION_COLORS = {
  CHECK_IN:             'bg-green-100 text-green-700',
  CHECK_OUT:            'bg-blue-100 text-blue-700',
  CREAR_HUESPED:        'bg-purple-100 text-purple-700',
  EDITAR_HUESPED:       'bg-yellow-100 text-yellow-700',
  ELIMINAR_HUESPED:     'bg-red-100 text-red-700',
  CREAR_TICKET:         'bg-orange-100 text-orange-700',
  EDITAR_TICKET:        'bg-orange-100 text-orange-600',
  CAMBIAR_ESTADO_CAMA:  'bg-teal-100 text-teal-700',
  EDITAR_PERFIL:        'bg-indigo-100 text-indigo-700',
  LOGIN:                'bg-gray-100 text-gray-600',
  LOGOUT:               'bg-gray-100 text-gray-500',
};

const DATE_FILTERS = [
  { key: 'todo',   label: 'Todo' },
  { key: 'hoy',    label: 'Hoy' },
  { key: 'semana', label: 'Esta semana' },
];

function getDateRange(key) {
  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];
  if (key === 'hoy') return { from: todayStr, to: todayStr };
  if (key === 'semana') {
    const day = now.getDay();
    const diffToMon = (day === 0 ? -6 : 1 - day);
    const mon = new Date(now);
    mon.setDate(now.getDate() + diffToMon);
    return { from: mon.toISOString().split('T')[0], to: todayStr };
  }
  return null;
}

function formatDetail(val) {
  if (!val) return null;
  if (typeof val === 'object') {
    const parts = [];
    if (val.huesped) parts.push(val.huesped);
    if (val.cama)    parts.push(val.cama);
    if (parts.length) return parts.join(' · ');
    const str = JSON.stringify(val);
    return str.length > 55 ? str.slice(0, 53) + '…' : str;
  }
  const s = String(val);
  return s.length > 60 ? s.slice(0, 58) + '…' : s;
}

export default function AuditLog() {
  const logAuditoria = useStore(s => s.logAuditoria);
  const usuarios      = useStore(s => s.usuarios);

  const [search,        setSearch]        = useState('');
  const [filterUser,    setFilterUser]    = useState('todos');
  const [filterEntidad, setFilterEntidad] = useState('todos');
  const [filterFecha,   setFilterFecha]   = useState('todo');
  const [page,          setPage]          = useState(1);

  const usuarioPorDni = useMemo(() => {
    const m = {};
    usuarios.forEach(u => { m[u.dni] = u.nombre; });
    return m;
  }, [usuarios]);

  const uniqueUsers = useMemo(() => {
    const set = new Set(logAuditoria.map(l => l.usuario));
    return Array.from(set).sort();
  }, [logAuditoria]);

  const uniqueEntidades = useMemo(() => {
    const set = new Set(logAuditoria.map(l => l.entidad));
    return Array.from(set).sort();
  }, [logAuditoria]);

  const filtered = useMemo(() => {
    const range = getDateRange(filterFecha);
    return logAuditoria.filter(l => {
      if (filterUser !== 'todos' && l.usuario !== filterUser) return false;
      if (filterEntidad !== 'todos' && l.entidad !== filterEntidad) return false;
      if (range) {
        const dateStr = l.timestamp?.split('T')[0] ?? '';
        if (dateStr < range.from || dateStr > range.to) return false;
      }
      if (search) {
        const q = search.toLowerCase();
        const label = (ACTION_LABELS[l.accion] || l.accion).toLowerCase();
        const nombre = (usuarioPorDni[l.usuario] || l.usuario).toLowerCase();
        if (!label.includes(q) && !nombre.includes(q) && !l.entidad.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [logAuditoria, filterUser, filterEntidad, filterFecha, search, usuarioPorDni]);

  const totalPages  = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated   = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const hasFilters = search || filterUser !== 'todos' || filterEntidad !== 'todos' || filterFecha !== 'todo';

  function clearFilters() {
    setSearch(''); setFilterUser('todos'); setFilterEntidad('todos'); setFilterFecha('todo'); setPage(1);
  }

  return (
    <div className="space-y-3">

      {/* Filter panel */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-3">

        {/* Date quick-filter pills */}
        <div className="flex gap-1.5">
          {DATE_FILTERS.map(f => (
            <button key={f.key} onClick={() => { setFilterFecha(f.key); setPage(1); }}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                filterFecha === f.key
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}>
              {f.label}
            </button>
          ))}
        </div>

        {/* Search */}
        <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
          placeholder="Buscar acción, usuario o entidad..."
          className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500" />

        {/* User + entity selects */}
        <div className="grid grid-cols-2 gap-2">
          <select value={filterUser} onChange={e => { setFilterUser(e.target.value); setPage(1); }}
            className="px-3 py-2 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="todos">Todos los usuarios</option>
            {uniqueUsers.map(u => (
              <option key={u} value={u}>{usuarioPorDni[u] || u}</option>
            ))}
          </select>
          <select value={filterEntidad} onChange={e => { setFilterEntidad(e.target.value); setPage(1); }}
            className="px-3 py-2 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="todos">Todas las entidades</option>
            {uniqueEntidades.map(e => <option key={e} value={e}>{e}</option>)}
          </select>
        </div>

        <div className="flex justify-between items-center">
          <p className="text-xs text-gray-500">{filtered.length} registro{filtered.length !== 1 ? 's' : ''}</p>
          {hasFilters && (
            <button onClick={clearFilters} className="text-xs text-blue-600 hover:text-blue-800">
              Limpiar filtros
            </button>
          )}
        </div>
      </div>

      {/* Mobile: card feed */}
      <div className="md:hidden space-y-2">
        {paginated.length === 0 ? (
          <div className="text-center py-12 text-gray-400 bg-white rounded-2xl border border-gray-100">
            <ClipboardList size={28} className="mx-auto mb-2 opacity-40" />
            <p className="text-sm">{hasFilters ? 'Sin resultados' : 'Sin registros'}</p>
          </div>
        ) : paginated.map(entry => {
          const label   = ACTION_LABELS[entry.accion] || entry.accion.replace(/_/g, ' ');
          const nombre  = usuarioPorDni[entry.usuario] || entry.usuario;
          const detalle = formatDetail(entry.valorNuevo);
          const colorCls = ACTION_COLORS[entry.accion] || 'bg-gray-100 text-gray-600';
          return (
            <div key={entry.id} className="bg-white border border-gray-100 rounded-2xl shadow-sm p-3.5">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${colorCls}`}>
                  {label}
                </span>
                <span className="text-xs text-gray-400 flex-shrink-0">{formatRelative(entry.timestamp)}</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <span className="text-[10px] font-bold text-gray-500">{nombre?.charAt(0)?.toUpperCase()}</span>
                </div>
                <p className="text-sm font-medium text-gray-700 truncate">{nombre}</p>
                <span className="text-gray-300 text-xs">·</span>
                <p className="text-xs text-gray-400 truncate">{entry.entidad}</p>
              </div>
              {detalle && (
                <p className="text-xs text-gray-400 mt-1.5 truncate pl-8">{detalle}</p>
              )}
            </div>
          );
        })}
      </div>

      {/* Desktop: table */}
      <div className="hidden md:block">
        <Card padding="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Fecha/Hora</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Usuario</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Acción</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Entidad</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Detalle</th>
                </tr>
              </thead>
              <tbody>
                {paginated.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-12 text-gray-400">
                      <ClipboardList size={28} className="mx-auto mb-2 opacity-40" />
                      <p>{hasFilters ? 'Sin resultados con los filtros seleccionados' : 'Sin registros'}</p>
                    </td>
                  </tr>
                ) : paginated.map(entry => {
                  const label   = ACTION_LABELS[entry.accion] || entry.accion.replace(/_/g, ' ');
                  const nombre  = usuarioPorDni[entry.usuario] || entry.usuario;
                  const detalle = formatDetail(entry.valorNuevo);
                  return (
                    <tr key={entry.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                      <td className="px-6 py-3 text-xs text-gray-500 whitespace-nowrap">{formatDateTime(entry.timestamp)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                            <span className="text-[10px] font-bold text-gray-500">{nombre?.charAt(0)?.toUpperCase()}</span>
                          </div>
                          <span className="text-xs font-medium text-gray-700 max-w-[120px] truncate">{nombre}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${ACTION_COLORS[entry.accion] || 'bg-gray-100 text-gray-600'}`}>
                          {label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500">{entry.entidad}</td>
                      <td className="px-4 py-3 text-xs text-gray-400 max-w-[200px] truncate">
                        {detalle || '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="px-6 py-3 border-t border-gray-100 flex items-center justify-between">
              <p className="text-xs text-gray-500">Pág. {currentPage} de {totalPages}</p>
              <div className="flex gap-1">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}
                  className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-40">
                  <ChevronLeft size={16} />
                </button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const pg = Math.max(1, Math.min(totalPages - 4, currentPage - 2)) + i;
                  return (
                    <button key={pg} onClick={() => setPage(pg)}
                      className={`w-7 h-7 rounded-lg text-xs font-medium ${pg === currentPage ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
                      {pg}
                    </button>
                  );
                })}
                <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}
                  className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-40">
                  <ChevRight size={16} />
                </button>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Mobile pagination */}
      {totalPages > 1 && (
        <div className="md:hidden flex items-center justify-between bg-white rounded-2xl border border-gray-100 shadow-sm px-4 py-3">
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}
            className="flex items-center gap-1 text-sm text-gray-600 disabled:opacity-40">
            <ChevronLeft size={16} /> Anterior
          </button>
          <span className="text-sm text-gray-500">Pág. {currentPage}/{totalPages}</span>
          <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}
            className="flex items-center gap-1 text-sm text-gray-600 disabled:opacity-40">
            Siguiente <ChevRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
