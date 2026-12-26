import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User, Calendar, Wrench, CheckCircle, LogIn, LogOut, AlertTriangle,
  Plus, Pencil, Trash2,
} from 'lucide-react';
import useStore from '../store/useStore.js';
import { useAuth } from '../hooks/useAuth.js';
import { useToast } from '../components/ui/Toast.jsx';
import Button from '../components/ui/Button.jsx';
import Badge from '../components/ui/Badge.jsx';
import Modal from '../components/ui/Modal.jsx';
import Input from '../components/ui/Input.jsx';
import { formatDate } from '../utils/dates.js';
import { getFullBedDescription } from '../utils/bedCodes.js';
import { getCamarotesDefault } from '../utils/config.js';

const BED_COLORS = {
  libre:         'bg-green-500 hover:bg-green-400',
  ocupada:       'bg-red-500   hover:bg-red-400',
  reservada:     'bg-yellow-400 hover:bg-yellow-300',
  mantenimiento: 'bg-gray-400  hover:bg-gray-300',
  limpieza:      'bg-blue-400  hover:bg-blue-300',
};
const BED_LABELS = {
  libre: 'Libre', ocupada: 'Ocup.', reservada: 'Res.', mantenimiento: 'Mant.', limpieza: 'Limp.',
};
const ALL_GUARDS = ['A','B','C','D','E','F','G','H','I','J'];

// ─── BedSlot ────────────────────────────────────────────────
function BedSlot({ cama, onClick }) {
  return (
    <button
      onClick={() => onClick(cama)}
      className={`${BED_COLORS[cama.estado] || 'bg-gray-400'} w-full text-white
        flex flex-col items-center justify-center h-9 gap-0.5
        transition-colors duration-150 focus:outline-none active:opacity-80 cursor-pointer select-none touch-manipulation`}
      title={`${cama.codigo} — ${BED_LABELS[cama.estado]}`}
    >
      <span className="text-[7px] opacity-70 leading-none font-medium">{cama.nivel}</span>
      <span className="text-[9px] font-bold leading-none">{BED_LABELS[cama.estado]}</span>
    </button>
  );
}

// ─── CamaroteCard ────────────────────────────────────────────
function CamaroteCard({ guard, camas, onBedClick }) {
  const sup = camas.find(c => c.nivel === 'SUP');
  const inf = camas.find(c => c.nivel === 'INF');
  return (
    <div className="flex-1 min-w-0">
      <p className="text-[9px] font-semibold text-gray-400 text-center mb-0.5">Cam. {guard}</p>
      <div className="border-2 border-gray-200 rounded-xl overflow-hidden shadow-sm">
        <div className="border-b-2 border-gray-200">
          {sup
            ? <BedSlot cama={sup} onClick={onBedClick} />
            : <div className="h-9 bg-gray-100 flex items-center justify-center text-[8px] text-gray-300">SUP</div>
          }
        </div>
        <div>
          {inf
            ? <BedSlot cama={inf} onClick={onBedClick} />
            : <div className="h-9 bg-gray-100 flex items-center justify-center text-[8px] text-gray-300">INF</div>
          }
        </div>
      </div>
    </div>
  );
}

// ─── RoomCard ────────────────────────────────────────────────
function RoomCard({ cuarto, camas, onBedClick, onEdit, onDelete, canWrite }) {
  const numLabel    = cuarto.habitacionNum || cuarto.numero;
  const numOcupadas = camas.filter(c => c.estado === 'ocupada').length;
  const hasOcupada  = numOcupadas > 0;
  const hasLibre    = camas.some(c => c.estado === 'libre');
  const allMant     = camas.length > 0 && camas.every(c => c.estado === 'mantenimiento');
  const hasLimp     = camas.some(c => c.estado === 'limpieza');

  const border = allMant ? 'border-gray-300'
    : hasOcupada ? 'border-red-200'
    : hasLimp    ? 'border-blue-200'
    : hasLibre   ? 'border-green-200'
    :              'border-yellow-200';

  const guards = [...new Set(camas.map(c => c.camarote))].sort();

  return (
    <div className={`bg-white rounded-xl border-2 p-2 shadow-sm ${border} group relative`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-bold text-gray-700">Hab. {numLabel}</span>
        <div className="flex items-center gap-1">
          <span className={`text-[9px] font-semibold ${numOcupadas === camas.length && camas.length > 0 ? 'text-red-500' : numOcupadas > 0 ? 'text-orange-500' : 'text-gray-400'}`}>
            {numOcupadas}/{camas.length}
          </span>
          {canWrite && (
            <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity ml-0.5">
              <button onClick={e => { e.stopPropagation(); onEdit(); }}
                className="p-0.5 rounded text-gray-400 hover:text-blue-500 hover:bg-blue-50">
                <Pencil size={10} />
              </button>
              <button onClick={e => { e.stopPropagation(); onDelete(); }}
                className="p-0.5 rounded text-gray-400 hover:text-red-500 hover:bg-red-50">
                <Trash2 size={10} />
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="flex gap-1.5">
        {guards.map(guard => (
          <CamaroteCard
            key={guard}
            guard={guard}
            camas={camas.filter(c => c.camarote === guard)}
            onBedClick={onBedClick}
          />
        ))}
      </div>
    </div>
  );
}

// ─── Main ────────────────────────────────────────────────────
export default function MapView() {
  const navigate = useNavigate();
  const { canWrite } = useAuth();
  const { addToast } = useToast();

  const hotels         = useStore(s => s.hotels);
  const pabellones     = useStore(s => s.pabellones);
  const cuartos        = useStore(s => s.cuartos);
  const camas          = useStore(s => s.camas);
  const asignaciones   = useStore(s => s.asignaciones);
  const huespedes      = useStore(s => s.huespedes);
  const updateCamaEstado = useStore(s => s.updateCamaEstado);
  const addPabellon    = useStore(s => s.addPabellon);
  const updatePabellon = useStore(s => s.updatePabellon);
  const deletePabellon = useStore(s => s.deletePabellon);
  const addCuarto      = useStore(s => s.addCuarto);
  const updateCuarto   = useStore(s => s.updateCuarto);
  const deleteCuarto   = useStore(s => s.deleteCuarto);
  const addCama        = useStore(s => s.addCama);

  const [selectedHotel,    setSelectedHotel]    = useState(hotels[0]?.id || '');
  const [selectedPabellon, setSelectedPabellon] = useState('');
  const [selectedPiso,     setSelectedPiso]     = useState(1);

  // modal: null | { type, ...extra }
  const [modal,    setModal]    = useState(null);
  const [formData, setFormData] = useState({});
  const [saving,   setSaving]   = useState(false);

  const pabsDelCamp = useMemo(
    () => pabellones.filter(p => p.idHotel === selectedHotel),
    [pabellones, selectedHotel]
  );

  const currentPab = useMemo(
    () => pabellones.find(p => p.id === selectedPabellon) || pabsDelCamp[0],
    [pabellones, selectedPabellon, pabsDelCamp]
  );

  const pisos = currentPab
    ? Array.from({ length: currentPab.nPisos || 1 }, (_, i) => i + 1)
    : [];

  const cuartosEnPiso = useMemo(() => {
    if (!currentPab) return [];
    return cuartos
      .filter(c => c.idPabellon === currentPab.id && Number(c.piso) === selectedPiso)
      .sort((a, b) => Number(a.numero) - Number(b.numero));
  }, [cuartos, currentPab, selectedPiso]);

  const camasEnPiso = useMemo(() => {
    const ids = new Set(cuartosEnPiso.map(c => c.id));
    return camas.filter(c => ids.has(c.idCuarto));
  }, [camas, cuartosEnPiso]);

  const stats = {
    libre:         camasEnPiso.filter(c => c.estado === 'libre').length,
    ocupada:       camasEnPiso.filter(c => c.estado === 'ocupada').length,
    reservada:     camasEnPiso.filter(c => c.estado === 'reservada').length,
    limpieza:      camasEnPiso.filter(c => c.estado === 'limpieza').length,
    mantenimiento: camasEnPiso.filter(c => c.estado === 'mantenimiento').length,
  };

  // ── Pabellón handlers ──────────────────────────────────────
  function openAddPabellon() {
    setFormData({ nombre: '', codigo: '', nPisos: 2 });
    setModal({ type: 'pabellon' });
  }

  function openEditPabellon() {
    if (!currentPab) return;
    setFormData({ nombre: currentPab.nombre, codigo: currentPab.codigo, nPisos: currentPab.nPisos });
    setModal({ type: 'pabellon', editing: currentPab.id });
  }

  async function handleSavePabellon() {
    if (!formData.nombre?.trim() || !formData.codigo?.trim()) {
      addToast('Nombre y código son obligatorios', 'error'); return;
    }
    setSaving(true);
    try {
      const d = { nombre: formData.nombre.trim(), codigo: formData.codigo.trim().toUpperCase(), nPisos: Number(formData.nPisos) || 2 };
      if (modal.editing) {
        await updatePabellon(modal.editing, d);
        addToast('Pabellón actualizado', 'success');
      } else {
        const pab = await addPabellon({ idHotel: selectedHotel, estado: 'activo', ...d });
        setSelectedPabellon(pab.id);
        setSelectedPiso(1);
        addToast('Pabellón creado', 'success');
      }
      setModal(null);
    } catch (e) { addToast('Error: ' + e.message, 'error'); }
    finally { setSaving(false); }
  }

  async function handleDeletePabellon() {
    if (!currentPab) return;
    setSaving(true);
    const res = await deletePabellon(currentPab.id);
    setSaving(false);
    setModal(null);
    if (res.success) {
      setSelectedPabellon('');
      setSelectedPiso(1);
      addToast('Pabellón eliminado', 'success');
    } else {
      addToast(res.error, 'error');
    }
  }

  // ── Piso handlers ──────────────────────────────────────────
  async function handleAddPiso() {
    if (!currentPab) return;
    const newN = (currentPab.nPisos || 1) + 1;
    await updatePabellon(currentPab.id, { nPisos: newN });
    setSelectedPiso(newN);
    addToast(`Piso ${newN} añadido`, 'success');
  }

  async function handleDeletePiso() {
    if (!currentPab || cuartosEnPiso.length > 0) return;
    const newN = Math.max(1, (currentPab.nPisos || 1) - 1);
    await updatePabellon(currentPab.id, { nPisos: newN });
    setSelectedPiso(Math.min(selectedPiso, newN));
    addToast('Piso eliminado', 'success');
  }

  // ── Cuarto handlers ────────────────────────────────────────
  function openAddCuarto() {
    const existing = cuartos.filter(c => c.idPabellon === currentPab?.id && Number(c.piso) === selectedPiso);
    const maxHabN = existing.length > 0 ? Math.max(...existing.map(c => Number(c.habitacionNum || c.numero))) : selectedPiso * 100;
    setFormData({ numero: maxHabN + 1, camarotes: getCamarotesDefault() });
    setModal({ type: 'cuarto' });
  }

  function openEditCuarto(cuarto) {
    const habN = cuarto.habitacionNum || cuarto.numero;
    setFormData({ numero: habN });
    setModal({ type: 'cuarto', editing: cuarto });
  }

  async function handleSaveCuarto() {
    if (!formData.numero) { addToast('Ingresa un número de habitación', 'error'); return; }
    setSaving(true);
    try {
      const habN = String(formData.numero);
      if (modal.editing) {
        await updateCuarto(modal.editing.id, { numero: habN, habitacionNum: habN });
        addToast('Habitación actualizada', 'success');
      } else {
        const nCamarotes = Number(formData.camarotes) || getCamarotesDefault();
        const guards = ALL_GUARDS.slice(0, nCamarotes);
        const cuarto = await addCuarto({
          idPabellon: currentPab.id, idHotel: selectedHotel,
          piso: selectedPiso, numero: habN, habitacionNum: habN, estado: 'libre',
        });
        for (const guard of guards) {
          for (const nivel of ['INF', 'SUP']) {
            await addCama({
              codigo: `${currentPab.codigo}-${habN}-${guard}-${nivel}`,
              idCuarto: cuarto.id, camarote: guard, nivel,
              estado: 'libre', idHuespedActual: null,
            });
          }
        }
        addToast(`Habitación creada con ${guards.length * 2} camas (${guards.length} camarote(s))`, 'success');
      }
      setModal(null);
    } catch (e) { addToast('Error: ' + e.message, 'error'); }
    finally { setSaving(false); }
  }

  function openDeleteCuarto(cuarto) {
    setModal({ type: 'delCuarto', cuarto });
  }

  async function handleDeleteCuarto() {
    setSaving(true);
    const res = await deleteCuarto(modal.cuarto.id);
    setSaving(false);
    setModal(null);
    if (res.success) addToast('Habitación eliminada', 'success');
    else addToast(res.error, 'error');
  }

  // ── Cama (bed) handlers ─────────────────────────────────────
  function handleBedClick(cama) { setModal({ type: 'bed', cama }); }

  async function handleSetBedEstado(estado) {
    if (!modal?.cama) return;
    await updateCamaEstado(modal.cama.id, estado);
    addToast(`Cama → ${estado}`, 'success');
    setModal(null);
  }

  const activaAsig = modal?.cama
    ? asignaciones.find(a => a.idCama === modal.cama.id && (a.estado === 'activa' || a.estado === 'reservada'))
    : null;
  const huesped = activaAsig
    ? huespedes.find(h => h.id === activaAsig.idHuesped)
    : modal?.cama?.idHuespedActual
    ? huespedes.find(h => h.id === modal.cama.idHuespedActual)
    : null;

  // ── Form field helper ──────────────────────────────────────
  const setField = (k, v) => setFormData(d => ({ ...d, [k]: v }));

  // ── Render ─────────────────────────────────────────────────
  return (
    <div className="space-y-3">

      {/* ── Controls ── */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 space-y-4">

        {/* Campamento */}
        {hotels.length > 1 && (
          <div>
            <label className="text-xs font-medium text-gray-500 block mb-1">Campamento</label>
            <select value={selectedHotel}
              onChange={e => { setSelectedHotel(e.target.value); setSelectedPabellon(''); setSelectedPiso(1); }}
              className="px-3 py-2 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500">
              {hotels.map(h => <option key={h.id} value={h.id}>{h.nombre}</option>)}
            </select>
          </div>
        )}

        {/* Pabellón */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-medium text-gray-500">Pabellón</label>
            {canWrite && currentPab && (
              <div className="flex items-center gap-2">
                <button onClick={openEditPabellon}
                  className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800">
                  <Pencil size={11} /> Editar
                </button>
                <span className="text-gray-300 text-xs">·</span>
                <button onClick={() => setModal({ type: 'delPabellon' })}
                  className="flex items-center gap-1 text-xs text-red-500 hover:text-red-700">
                  <Trash2 size={11} /> Eliminar
                </button>
              </div>
            )}
          </div>
          <div className="flex gap-2 flex-wrap">
            {pabsDelCamp.map(p => (
              <button key={p.id} onClick={() => { setSelectedPabellon(p.id); setSelectedPiso(1); }}
                className={`px-4 py-2 text-sm font-medium rounded-xl border transition-colors ${
                  currentPab?.id === p.id
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-gray-700 border-gray-300 hover:border-blue-300'
                }`}>
                {p.nombre}
              </button>
            ))}
            {canWrite && (
              <button onClick={openAddPabellon}
                className="px-3 py-2 text-sm font-medium rounded-xl border border-dashed border-gray-300 text-gray-400 hover:border-blue-400 hover:text-blue-500 transition-colors flex items-center gap-1">
                <Plus size={14} /> Añadir
              </button>
            )}
            {pabsDelCamp.length === 0 && !canWrite && (
              <p className="text-sm text-gray-400">Sin pabellones configurados</p>
            )}
          </div>
        </div>

        {/* Piso */}
        {currentPab && (
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-gray-500">Piso</label>
              {canWrite && (
                <div className="flex items-center gap-2">
                  <button onClick={handleAddPiso}
                    className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800">
                    <Plus size={11} /> Añadir piso
                  </button>
                  {pisos.length > 1 && cuartosEnPiso.length === 0 && selectedPiso === pisos[pisos.length - 1] && (
                    <>
                      <span className="text-gray-300 text-xs">·</span>
                      <button onClick={handleDeletePiso}
                        className="flex items-center gap-1 text-xs text-red-500 hover:text-red-700">
                        <Trash2 size={11} /> Este piso
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
            <div className="flex gap-2 flex-wrap">
              {pisos.map(p => (
                <button key={p} onClick={() => setSelectedPiso(p)}
                  className={`px-4 py-2 text-sm font-medium rounded-xl border transition-colors min-w-[64px] ${
                    selectedPiso === p
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white text-gray-700 border-gray-300 hover:border-indigo-300'
                  }`}>
                  Piso {p}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── Stats ── */}
      {currentPab && (
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
          {[
            { label: 'Libres',    value: stats.libre,         color: 'bg-green-500' },
            { label: 'Ocupadas',  value: stats.ocupada,       color: 'bg-red-500' },
            { label: 'Reservadas',value: stats.reservada,     color: 'bg-yellow-400' },
            { label: 'Limpieza',  value: stats.limpieza,      color: 'bg-blue-400' },
            { label: 'Mant.',     value: stats.mantenimiento, color: 'bg-gray-400' },
          ].map(s => (
            <div key={s.label} className="bg-white rounded-xl border border-gray-100 shadow-sm p-3 flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${s.color} flex-shrink-0`} />
              <div>
                <p className="text-lg font-bold text-gray-800">{s.value}</p>
                <p className="text-xs text-gray-400">{s.label}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Room grid ── */}
      {currentPab && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
          <h3 className="font-semibold text-gray-800 mb-4">
            {currentPab.nombre} — Piso {selectedPiso}
            <span className="text-gray-500 font-normal text-sm ml-2">{cuartosEnPiso.length} habitaciones</span>
          </h3>

          {cuartosEnPiso.length === 0 && !canWrite ? (
            <p className="text-gray-400 text-sm text-center py-10">No hay habitaciones en este piso</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 md:gap-3">
              {cuartosEnPiso.map(cuarto => (
                <RoomCard
                  key={cuarto.id}
                  cuarto={cuarto}
                  camas={camas.filter(c => c.idCuarto === cuarto.id)}
                  onBedClick={handleBedClick}
                  onEdit={() => openEditCuarto(cuarto)}
                  onDelete={() => openDeleteCuarto(cuarto)}
                  canWrite={canWrite}
                />
              ))}
              {canWrite && (
                <button onClick={openAddCuarto}
                  className="border-2 border-dashed border-gray-200 rounded-xl flex flex-col items-center justify-center min-h-[110px] text-gray-300 hover:border-blue-300 hover:text-blue-400 transition-colors gap-1">
                  <Plus size={20} />
                  <span className="text-[11px]">Nueva hab.</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {!currentPab && pabsDelCamp.length === 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-10 text-center">
          <p className="text-gray-400 text-sm mb-3">No hay pabellones configurados</p>
          {canWrite && (
            <Button onClick={openAddPabellon} size="sm">
              <Plus size={14} /> Crear primer pabellón
            </Button>
          )}
        </div>
      )}

      {/* ── Leyenda ── */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
        <p className="text-xs font-medium text-gray-500 mb-3">Leyenda</p>
        <div className="flex flex-wrap gap-4">
          {[
            { color: 'bg-green-500',  label: 'Libre' },
            { color: 'bg-red-500',    label: 'Ocupada' },
            { color: 'bg-yellow-400', label: 'Reservada' },
            { color: 'bg-blue-400',   label: 'Limpieza' },
            { color: 'bg-gray-400',   label: 'Mantenimiento' },
          ].map(item => (
            <div key={item.label} className="flex items-center gap-2">
              <div className={`w-4 h-4 rounded ${item.color}`} />
              <span className="text-sm text-gray-600">{item.label}</span>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2">
          <span className="text-xs text-gray-500 font-medium">Cam. A, B, C… = Camarote (litera)</span>
          <span className="text-xs text-gray-400">· SUP = Litera superior · INF = Litera inferior</span>
        </div>
      </div>

      {/* ══════════════ MODALES ══════════════ */}

      {/* Pabellón — Agregar / Editar */}
      <Modal
        isOpen={modal?.type === 'pabellon'}
        onClose={() => setModal(null)}
        title={modal?.editing ? 'Editar Pabellón' : 'Nuevo Pabellón'}
        footer={
          <>
            <Button variant="outline" onClick={() => setModal(null)}>Cancelar</Button>
            <Button loading={saving} onClick={handleSavePabellon}>Guardar</Button>
          </>
        }
      >
        <div className="space-y-3">
          <Input label="Nombre del pabellón" required
            value={formData.nombre || ''} onChange={e => setField('nombre', e.target.value)}
            placeholder="Ej: Pabellón T01" />
          <Input label="Código (máx. 5 caracteres)" required
            value={formData.codigo || ''} maxLength={5}
            onChange={e => setField('codigo', e.target.value.toUpperCase())}
            placeholder="Ej: T01" />
          <Input label="Número de pisos" type="number" min={1} max={20} required
            value={formData.nPisos || 2} onChange={e => setField('nPisos', Number(e.target.value))} />
        </div>
      </Modal>

      {/* Pabellón — Confirmar eliminación */}
      <Modal
        isOpen={modal?.type === 'delPabellon'}
        onClose={() => setModal(null)}
        title="Eliminar Pabellón"
        footer={
          <>
            <Button variant="outline" onClick={() => setModal(null)}>Cancelar</Button>
            <Button variant="danger" loading={saving} onClick={handleDeletePabellon}>Eliminar</Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-sm text-gray-600">
            ¿Eliminar <strong>{currentPab?.nombre}</strong>? Se eliminarán todas sus habitaciones y camas.
          </p>
          <div className="bg-red-50 border border-red-200 rounded-xl px-3 py-2 text-xs text-red-600">
            Esta acción no se puede deshacer. Las camas ocupadas bloquean la eliminación.
          </div>
        </div>
      </Modal>

      {/* Cuarto — Agregar / Editar */}
      <Modal
        isOpen={modal?.type === 'cuarto'}
        onClose={() => setModal(null)}
        title={modal?.editing ? 'Editar Habitación' : 'Nueva Habitación'}
        footer={
          <>
            <Button variant="outline" onClick={() => setModal(null)}>Cancelar</Button>
            <Button loading={saving} onClick={handleSaveCuarto}>
              {modal?.editing ? 'Guardar' : 'Crear Habitación'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="Número de habitación"
            type="number" min={1} max={9999} required
            value={formData.numero || ''}
            onChange={e => setField('numero', e.target.value)}
            placeholder="Ej: 101, 204, 312…"
          />
          {!modal?.editing && (
            <>
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-2">Camarotes</label>
                <div className="flex items-center gap-4">
                  <div className="flex items-center border-2 border-gray-200 rounded-xl overflow-hidden">
                    <button type="button"
                      onClick={() => setField('camarotes', Math.max(1, (formData.camarotes || 2) - 1))}
                      className="w-9 h-9 text-gray-500 hover:bg-gray-100 font-bold text-lg transition-colors">
                      −
                    </button>
                    <span className="w-10 text-center font-bold text-gray-800 text-lg">
                      {formData.camarotes || 2}
                    </span>
                    <button type="button"
                      onClick={() => setField('camarotes', Math.min(10, (formData.camarotes || 2) + 1))}
                      className="w-9 h-9 text-gray-500 hover:bg-gray-100 font-bold text-lg transition-colors">
                      +
                    </button>
                  </div>
                  <p className="text-sm text-gray-500">
                    = <strong className="text-gray-800">{(formData.camarotes || 2) * 2} camas</strong>
                    <span className="text-xs text-gray-400 block">SUP + INF por camarote</span>
                  </p>
                </div>
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded-xl px-3 py-2 text-xs text-blue-700">
                Se crearán <strong>{(formData.camarotes || 2) * 2} camas</strong> automáticamente
                · Camarotes: {ALL_GUARDS.slice(0, formData.camarotes || 2).join(', ')}
              </div>
            </>
          )}
        </div>
      </Modal>

      {/* Cuarto — Confirmar eliminación */}
      <Modal
        isOpen={modal?.type === 'delCuarto'}
        onClose={() => setModal(null)}
        title="Eliminar Habitación"
        footer={
          <>
            <Button variant="outline" onClick={() => setModal(null)}>Cancelar</Button>
            <Button variant="danger" loading={saving} onClick={handleDeleteCuarto}>Eliminar</Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-sm text-gray-600">
            ¿Eliminar <strong>Hab. {modal?.cuarto?.habitacionNum || (modal?.cuarto ? modal.cuarto.piso * 100 + modal.cuarto.numero : '')}</strong> y todas sus camas?
          </p>
          <div className="bg-red-50 border border-red-200 rounded-xl px-3 py-2 text-xs text-red-600">
            Las camas ocupadas bloquean la eliminación.
          </div>
        </div>
      </Modal>

      {/* Cama — Detalle */}
      <Modal
        isOpen={modal?.type === 'bed'}
        onClose={() => setModal(null)}
        title={modal?.cama ? `Cama ${modal.cama.codigo}` : 'Detalle de Cama'}
        size="sm"
        footer={
          <div className="flex flex-wrap gap-2 w-full">
            {canWrite && modal?.cama && (() => {
              const est = modal.cama.estado;
              return (
                <>
                  {est !== 'mantenimiento' && est !== 'ocupada' && (
                    <Button variant="warning" size="sm" onClick={() => handleSetBedEstado('mantenimiento')}>
                      <Wrench size={14} /> Mantenimiento
                    </Button>
                  )}
                  {(est === 'mantenimiento' || est === 'limpieza') && (
                    <Button variant="success" size="sm" onClick={() => handleSetBedEstado('libre')}>
                      <CheckCircle size={14} /> Marcar Libre
                    </Button>
                  )}
                  {est === 'limpieza' && (
                    <Button variant="warning" size="sm" onClick={() => handleSetBedEstado('mantenimiento')}>
                      <Wrench size={14} /> Mantenimiento
                    </Button>
                  )}
                  {est === 'libre' && (
                    <>
                      <Button variant="primary" size="sm" onClick={() => { setModal(null); navigate('/checkin'); }}>
                        <LogIn size={14} /> Check-In
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleSetBedEstado('reservada')}>
                        Reservar
                      </Button>
                    </>
                  )}
                  {est === 'reservada' && (
                    <>
                      <Button variant="primary" size="sm" onClick={() => { setModal(null); navigate('/checkin'); }}>
                        <LogIn size={14} /> Check-In
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleSetBedEstado('libre')}>
                        <CheckCircle size={14} /> Liberar
                      </Button>
                    </>
                  )}
                  {est === 'ocupada' && (
                    <Button variant="outline" size="sm" onClick={() => { setModal(null); navigate('/checkout'); }}>
                      <LogOut size={14} /> Check-Out
                    </Button>
                  )}
                </>
              );
            })()}
            <Button variant="secondary" size="sm" onClick={() => setModal(null)} className="ml-auto">Cerrar</Button>
          </div>
        }
      >
        {modal?.cama && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className={`w-5 h-5 rounded ${BED_COLORS[modal.cama.estado]?.split(' ')[0] || 'bg-gray-400'}`} />
              <div>
                <p className="font-semibold text-gray-800 font-mono">{modal.cama.codigo}</p>
                <p className="text-sm text-gray-500">{getFullBedDescription(modal.cama.codigo)}</p>
              </div>
              <Badge value={modal.cama.estado} className="ml-auto" />
            </div>

            {huesped ? (
              <div className="bg-gray-50 rounded-xl p-4 space-y-2">
                <div className="flex items-center gap-2 text-gray-700">
                  <User size={16} />
                  <p className="font-medium text-sm">{huesped.nombre}</p>
                </div>
                <p className="text-xs text-gray-500 pl-6">{huesped.cargo}</p>
                <p className="text-xs text-gray-500 pl-6">{huesped.empresa} · Área: {huesped.area || '—'}</p>
                {huesped.turno && (
                  <p className="text-xs text-gray-500 pl-6">Turno: {huesped.turno} · {huesped.sexo}</p>
                )}
                {huesped.telefono && (
                  <p className="text-xs text-gray-500 pl-6">{huesped.telefono}</p>
                )}
                {activaAsig && (
                  <div className="flex items-center gap-2 text-gray-500 pl-6">
                    <Calendar size={14} />
                    <p className="text-xs">
                      {formatDate(activaAsig.fechaLlegada)} → {formatDate(activaAsig.fechaSalidaEstimada)}
                    </p>
                  </div>
                )}
                {huesped.observaciones && (
                  <div className="flex items-start gap-2 text-gray-500 pl-6">
                    <AlertTriangle size={14} className="flex-shrink-0 mt-0.5" />
                    <p className="text-xs">{huesped.observaciones}</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-gray-50 rounded-xl p-4 text-center text-gray-400 text-sm">
                {modal.cama.estado === 'libre' ? 'Cama disponible para asignación' : 'Sin trabajador asignado'}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
