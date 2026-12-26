import React, { useState, useMemo } from 'react';
import { Search, Plus, ChevronRight, Trash2, Edit, Download, AlertTriangle } from 'lucide-react';
import useStore from '../store/useStore.js';
import { useAuth } from '../hooks/useAuth.js';
import { useToast } from '../components/ui/Toast.jsx';
import Card, { CardHeader } from '../components/ui/Card.jsx';
import Badge from '../components/ui/Badge.jsx';
import Button from '../components/ui/Button.jsx';
import Modal from '../components/ui/Modal.jsx';
import Input, { Select, Textarea } from '../components/ui/Input.jsx';
import { formatDate } from '../utils/dates.js';

const EMPTY_FORM = {
  nombre: '', rut: '', empresa: '', cargo: '', area: '',
  turno: 'DIA/NOCHE', sexo: 'MASCULINO', hc: true,
  telefono: '', observaciones: '',
};

function GuestForm({ initial = EMPTY_FORM, onSave, onCancel, loading }) {
  const [form, setForm] = useState({ ...EMPTY_FORM, ...initial });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  return (
    <form onSubmit={e => { e.preventDefault(); if (form.nombre.trim() && form.rut.trim()) onSave(form); }}
      className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input label="Apellidos y Nombres" required value={form.nombre}
          onChange={e => set('nombre', e.target.value.toUpperCase())} placeholder="PÉREZ GARCÍA JUAN"
          className="sm:col-span-2" />
        <Input label="DNI / RUT" required value={form.rut}
          onChange={e => set('rut', e.target.value)} placeholder="43040144" />
        <Input label="Teléfono" value={form.telefono}
          onChange={e => set('telefono', e.target.value)} placeholder="+51912345678" />
        <Input label="Empresa" value={form.empresa}
          onChange={e => set('empresa', e.target.value.toUpperCase())} placeholder="AESA" />
        <Input label="Puesto de Trabajo" value={form.cargo}
          onChange={e => set('cargo', e.target.value.toUpperCase())} placeholder="TECNICO ELECTRICISTA I" />
        <Input label="Área" value={form.area}
          onChange={e => set('area', e.target.value.toUpperCase())} placeholder="AVANCES" />
        <Select label="Turno" value={form.turno} onChange={e => set('turno', e.target.value)}>
          <option value="DIA">DIA</option>
          <option value="NOCHE">NOCHE</option>
          <option value="DIA/NOCHE">DIA/NOCHE</option>
        </Select>
        <Select label="Sexo" value={form.sexo} onChange={e => set('sexo', e.target.value)}>
          <option value="MASCULINO">MASCULINO</option>
          <option value="FEMENINO">FEMENINO</option>
        </Select>
        <div className="flex items-center gap-3 pt-1">
          <input type="checkbox" id="hc" checked={!!form.hc}
            onChange={e => set('hc', e.target.checked)}
            className="w-4 h-4 rounded text-blue-600" />
          <label htmlFor="hc" className="text-sm font-medium text-gray-700">
            HC (Habilitado con Contrato)
          </label>
        </div>
      </div>
      <Textarea label="Observaciones" value={form.observaciones}
        onChange={e => set('observaciones', e.target.value)} placeholder="Notas..." rows={2} />
      <div className="flex justify-end gap-3 pt-2">
        <Button variant="outline" onClick={onCancel} type="button">Cancelar</Button>
        <Button type="submit" loading={loading}>Guardar</Button>
      </div>
    </form>
  );
}

function DetailModal({ huesped, onClose, onEdit, onRequestDelete, canWrite, isAdmin }) {
  const asignaciones = useStore(s => s.asignaciones);
  const camas = useStore(s => s.camas);

  const historial = asignaciones
    .filter(a => a.idHuesped === huesped.id)
    .sort((a, b) => b.fechaLlegada.localeCompare(a.fechaLlegada));

  const asigActiva = historial.find(a => a.estado === 'activa');
  const camaActual = asigActiva ? camas.find(c => c.id === asigActiva.idCama) : null;

  return (
    <Modal isOpen title={huesped.nombre} onClose={onClose} size="lg"
      footer={
        <>
          {isAdmin && (
            <Button variant="danger" size="sm" onClick={() => onRequestDelete(huesped.id)}>
              <Trash2 size={14} /> Eliminar
            </Button>
          )}
          {canWrite && (
            <Button variant="outline" size="sm" onClick={() => onEdit(huesped)}>
              <Edit size={14} /> Editar
            </Button>
          )}
          <Button variant="secondary" onClick={onClose}>Cerrar</Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-blue-100 flex items-center justify-center flex-shrink-0">
            <span className="text-2xl font-bold text-blue-700">{huesped.nombre.charAt(0)}</span>
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-800">{huesped.nombre}</h3>
            <p className="text-sm text-gray-500">{huesped.cargo} · {huesped.empresa}</p>
            <p className="text-sm text-gray-400">{huesped.rut}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {[
            { label: 'DNI', value: huesped.rut || '—' },
            { label: 'Cama actual', value: camaActual ? camaActual.codigo : 'Sin asignación' },
            { label: 'Área', value: huesped.area || '—' },
            { label: 'Empresa', value: huesped.empresa || '—' },
            { label: 'Turno', value: huesped.turno || '—' },
            { label: 'Sexo', value: huesped.sexo || '—' },
            { label: 'Teléfono', value: huesped.telefono || '—' },
            { label: 'HC', value: huesped.hc ? 'SI' : 'NO' },
          ].map(item => (
            <div key={item.label} className="bg-gray-50 rounded-xl p-3">
              <p className="text-xs text-gray-500">{item.label}</p>
              <p className="text-sm font-semibold text-gray-800">{item.value}</p>
            </div>
          ))}
          {huesped.observaciones && (
            <div className="bg-amber-50 rounded-xl p-3 col-span-2">
              <p className="text-xs text-amber-600 font-medium">Observaciones</p>
              <p className="text-sm text-gray-700">{huesped.observaciones}</p>
            </div>
          )}
        </div>

        <div>
          <h4 className="text-sm font-semibold text-gray-700 mb-2">
            Historial de Estadías ({historial.length})
          </h4>
          {historial.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-4">Sin estadías registradas</p>
          ) : (
            <div className="space-y-2 max-h-52 overflow-y-auto">
              {historial.map(a => {
                const cama = camas.find(c => c.id === a.idCama);
                return (
                  <div key={a.id}
                    className="flex items-center justify-between p-3 border border-gray-100 rounded-xl">
                    <div>
                      <p className="font-medium text-gray-700 text-sm font-mono">{cama?.codigo || '—'}</p>
                      <p className="text-xs text-gray-500">
                        {formatDate(a.fechaLlegada)} → {formatDate(a.fechaSalidaReal || a.fechaSalidaEstimada)}
                      </p>
                    </div>
                    <Badge value={a.estado} />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

function exportCSV(huespedes, asignaciones, camas) {
  const activeIds = new Set(
    asignaciones.filter(a => a.estado === 'activa').map(a => a.idHuesped)
  );
  const rows = [
    ['Nombre', 'RUT', 'Empresa', 'Cargo', 'Teléfono', 'Cama Actual', 'Observaciones'],
    ...huespedes.map(h => {
      const asig = asignaciones.find(a => a.idHuesped === h.id && a.estado === 'activa');
      const cama = asig ? camas.find(c => c.id === asig.idCama) : null;
      return [h.nombre, h.rut, h.empresa || '', h.cargo || '', h.telefono || '', cama?.codigo || '', h.observaciones || ''];
    }),
  ];
  const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `huespedes_${new Date().toISOString().split('T')[0]}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function Guests() {
  const { isAdmin, canWrite } = useAuth();
  const { addToast } = useToast();
  const huespedes = useStore(s => s.huespedes);
  const asignaciones = useStore(s => s.asignaciones);
  const camas = useStore(s => s.camas);
  const addHuesped = useStore(s => s.addHuesped);
  const updateHuesped = useStore(s => s.updateHuesped);
  const deleteHuesped = useStore(s => s.deleteHuesped);

  const [search, setSearch] = useState('');
  const [filterTab, setFilterTab] = useState('todos');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [detail, setDetail] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [loading, setLoading] = useState(false);

  const activeGuestIds = useMemo(
    () => new Set(asignaciones.filter(a => a.estado === 'activa').map(a => a.idHuesped)),
    [asignaciones]
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return huespedes.filter(h => {
      if (!h.activo) return false;
      if (filterTab === 'conCama' && !activeGuestIds.has(h.id)) return false;
      if (filterTab === 'sinCama' && activeGuestIds.has(h.id)) return false;
      return (
        h.nombre.toLowerCase().includes(q) ||
        h.rut.toLowerCase().includes(q) ||
        (h.empresa || '').toLowerCase().includes(q)
      );
    });
  }, [huespedes, search, filterTab, activeGuestIds]);

  function getCurrentBed(huespedId) {
    const asig = asignaciones.find(a => a.idHuesped === huespedId && a.estado === 'activa');
    return asig ? camas.find(c => c.id === asig.idCama) : null;
  }

  async function handleSave(form) {
    setLoading(true);
    try {
      if (editing) {
        await updateHuesped(editing.id, form);
        addToast('Huésped actualizado', 'success');
        setEditing(null);
      } else {
        await addHuesped(form);
        addToast('Huésped registrado', 'success');
        setShowForm(false);
      }
    } catch (err) {
      addToast('Error al guardar: ' + err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  function handleDelete(id) {
    deleteHuesped(id);
    setDetail(null);
    setConfirmDelete(null);
    addToast('Huésped eliminado', 'warning');
  }

  const tabCounts = useMemo(() => {
    const activos = huespedes.filter(h => h.activo);
    return {
      todos: activos.length,
      conCama: activos.filter(h => activeGuestIds.has(h.id)).length,
      sinCama: activos.filter(h => !activeGuestIds.has(h.id)).length,
    };
  }, [huespedes, activeGuestIds]);

  return (
    <div className="space-y-3">
      {/* Search + Add */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Buscar nombre, RUT, empresa..."
            className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white" />
        </div>
        {isAdmin && (
          <Button variant="outline" onClick={() => exportCSV(huespedes.filter(h => h.activo), asignaciones, camas)}
            title="Exportar CSV">
            <Download size={16} />
          </Button>
        )}
        {canWrite && (
          <Button onClick={() => { setShowForm(true); setEditing(null); }}>
            <Plus size={16} />
            <span className="hidden sm:inline">Nuevo</span>
          </Button>
        )}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1">
        {[
          { id: 'todos', label: `Todos (${tabCounts.todos})` },
          { id: 'conCama', label: `Con cama (${tabCounts.conCama})` },
          { id: 'sinCama', label: `Sin cama (${tabCounts.sinCama})` },
        ].map(t => (
          <button key={t.id} onClick={() => setFilterTab(t.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              filterTab === t.id
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Mobile: card list */}
      <div className="md:hidden space-y-2">
        {filtered.length === 0 ? (
          <div className="text-center py-12 text-gray-400 bg-white rounded-2xl border border-gray-100">
            <p className="text-sm">{search ? 'Sin resultados' : 'No hay huéspedes'}</p>
          </div>
        ) : filtered.map(h => {
          const cama = getCurrentBed(h.id);
          return (
            <button key={h.id} onClick={() => setDetail(h)}
              className="mobile-card w-full text-left flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                <span className="font-bold text-blue-700">{h.nombre.charAt(0)}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-800 truncate">{h.nombre}</p>
                <p className="text-xs text-gray-500 truncate">{h.empresa} · {h.cargo}</p>
              </div>
              {cama ? (
                <span className="text-xs font-mono font-semibold bg-red-50 text-red-700 border border-red-200 px-2 py-1 rounded-lg flex-shrink-0">
                  {cama.codigo}
                </span>
              ) : (
                <ChevronRight size={16} className="text-gray-300 flex-shrink-0" />
              )}
            </button>
          );
        })}
        <p className="text-xs text-gray-400 text-center pt-1">
          {filtered.length} huésped{filtered.length !== 1 ? 'es' : ''}
        </p>
      </div>

      {/* Desktop: table */}
      <div className="hidden md:block">
        <Card padding="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Apellidos y Nombres</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">DNI</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase hidden lg:table-cell">Puesto de Trabajo</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase hidden xl:table-cell">Área</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase hidden lg:table-cell">Turno</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Empresa</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Cama</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase hidden xl:table-cell">HC</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-gray-400">
                      <p>{search ? 'Sin resultados' : 'No hay huéspedes registrados'}</p>
                    </td>
                  </tr>
                ) : filtered.map(h => {
                  const cama = getCurrentBed(h.id);
                  return (
                    <tr key={h.id}
                      className="border-b border-gray-50 hover:bg-gray-50 cursor-pointer transition-colors"
                      onClick={() => setDetail(h)}>
                      <td className="px-6 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                            <span className="text-xs font-bold text-blue-700">{h.nombre.charAt(0)}</span>
                          </div>
                          <span className="font-medium text-gray-800 text-xs">{h.nombre}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-500 font-mono text-xs">{h.rut}</td>
                      <td className="px-4 py-3 text-gray-600 text-xs hidden lg:table-cell">{h.cargo}</td>
                      <td className="px-4 py-3 text-gray-500 text-xs hidden xl:table-cell">{h.area || '—'}</td>
                      <td className="px-4 py-3 hidden lg:table-cell">
                        {h.turno && (
                          <span className={`text-xs font-medium px-2 py-0.5 rounded ${h.turno === 'DIA' ? 'bg-yellow-50 text-yellow-700' : h.turno === 'NOCHE' ? 'bg-blue-50 text-blue-700' : 'bg-purple-50 text-purple-700'}`}>
                            {h.turno}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-600 text-xs">{h.empresa}</td>
                      <td className="px-4 py-3">
                        {cama ? (
                          <span className="font-mono text-xs font-semibold bg-red-50 text-red-700 border border-red-200 px-2 py-1 rounded-lg">
                            {cama.codigo}
                          </span>
                        ) : (
                          <span className="text-xs text-gray-400">Sin asignación</span>
                        )}
                      </td>
                      <td className="px-4 py-3 hidden xl:table-cell">
                        <span className={`text-xs font-bold ${h.hc ? 'text-green-600' : 'text-red-400'}`}>
                          {h.hc ? 'SI' : 'NO'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-400">
                        <ChevronRight size={16} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="px-6 py-3 border-t border-gray-100 text-xs text-gray-400">
            {filtered.length} huésped{filtered.length !== 1 ? 'es' : ''} encontrado{filtered.length !== 1 ? 's' : ''}
          </div>
        </Card>
      </div>

      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title="Nuevo Huésped">
        <GuestForm onSave={handleSave} onCancel={() => setShowForm(false)} loading={loading} />
      </Modal>
      <Modal isOpen={!!editing} onClose={() => setEditing(null)} title="Editar Huésped">
        {editing && <GuestForm initial={editing} onSave={handleSave} onCancel={() => setEditing(null)} loading={loading} />}
      </Modal>
      {detail && (
        <DetailModal huesped={detail} onClose={() => setDetail(null)}
          onEdit={h => { setDetail(null); setEditing(h); }}
          onRequestDelete={id => { setDetail(null); setConfirmDelete(id); }}
          canWrite={canWrite} isAdmin={isAdmin} />
      )}

      {/* Confirm Delete Modal */}
      <Modal isOpen={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Eliminar Huésped" size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirmDelete(null)}>Cancelar</Button>
            <Button variant="danger" onClick={() => handleDelete(confirmDelete)}>
              <Trash2 size={14} /> Confirmar Eliminación
            </Button>
          </>
        }
      >
        <div className="flex items-start gap-3 py-2">
          <AlertTriangle size={22} className="text-red-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm text-gray-700 font-medium">¿Eliminar este huésped?</p>
            <p className="text-sm text-gray-500 mt-1">
              El huésped será marcado como inactivo y no aparecerá en la lista. Su historial de estadías se conserva.
            </p>
          </div>
        </div>
      </Modal>
    </div>
  );
}
