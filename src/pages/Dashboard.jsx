import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users, BedDouble, LogIn, LogOut, Wrench, Activity,
  ArrowRight, CheckCircle, AlertTriangle, CloudOff,
} from 'lucide-react';
import useStore from '../store/useStore.js';
import Card, { StatCard } from '../components/ui/Card.jsx';
import Badge from '../components/ui/Badge.jsx';
import Button from '../components/ui/Button.jsx';
import { formatRelative } from '../utils/dates.js';
import { getScriptUrl } from '../services/sheetsApi.js';

const ACTION_LABELS = {
  CHECK_IN:            'Check-In',
  CHECK_OUT:           'Check-Out',
  CREAR_HUESPED:       'Nuevo Huésped',
  EDITAR_HUESPED:      'Editar Huésped',
  ELIMINAR_HUESPED:    'Eliminar Huésped',
  CREAR_TICKET:        'Ticket Creado',
  EDITAR_TICKET:       'Ticket Actualizado',
  LOGIN:               'Inicio de Sesión',
  LOGOUT:              'Cierre de Sesión',
  CREAR_CAMPAMENTO:    'Campamento Creado',
  CREAR_CUARTO:        'Cuarto Creado',
  EDITAR_CAMA:         'Cama Editada',
  CAMBIAR_ESTADO_CAMA: 'Estado de Cama',
  CREAR_USUARIO:       'Usuario Creado',
  EDITAR_USUARIO:      'Usuario Editado',
};

export default function Dashboard() {
  const navigate = useNavigate();

  const pabellones   = useStore(s => s.pabellones);
  const cuartos      = useStore(s => s.cuartos);
  const camas        = useStore(s => s.camas);
  const asignaciones = useStore(s => s.asignaciones);
  const logAuditoria = useStore(s => s.logAuditoria);
  const mantenimiento= useStore(s => s.mantenimiento);
  const huespedes    = useStore(s => s.huespedes);
  const usuarios     = useStore(s => s.usuarios);

  // Lookup DNI → primer nombre del usuario
  const usuarioPorDni = React.useMemo(() => {
    const m = {};
    usuarios.forEach(u => { m[u.dni] = u.nombre.split(' ')[0]; });
    return m;
  }, [usuarios]);

  // Stats globales
  const totalCamas    = camas.length;
  const camasLibres   = camas.filter(c => c.estado === 'libre').length;
  const camasOcupadas = camas.filter(c => c.estado === 'ocupada').length;
  const camasReserv   = camas.filter(c => c.estado === 'reservada').length;
  const camasMant     = camas.filter(c => c.estado === 'mantenimiento').length;
  const camasLimp     = camas.filter(c => c.estado === 'limpieza').length;
  const ocupacionPct  = totalCamas > 0 ? Math.round((camasOcupadas / totalCamas) * 100) : 0;

  const hoy          = new Date().toISOString().split('T')[0];
  const llegadasHoy  = asignaciones.filter(a => a.fechaLlegada === hoy && a.estado !== 'cerrada').length;
  const salidasHoy   = asignaciones.filter(a => a.estado === 'activa' && a.fechaSalidaEstimada === hoy).length;
  const vencidos     = asignaciones.filter(a => a.estado === 'activa' && a.fechaSalidaEstimada < hoy);
  const ticketsAbiertos = mantenimiento.filter(m => m.estado !== 'cerrado').length;

  // Ocupación por pabellón
  const pabelonStats = React.useMemo(() => pabellones.map(p => {
    const ids   = new Set(cuartos.filter(c => c.idPabellon === p.id).map(c => c.id));
    const pCamas = camas.filter(c => ids.has(c.idCuarto));
    const ocp   = pCamas.filter(c => c.estado === 'ocupada').length;
    const tot   = pCamas.length;
    const pct   = tot > 0 ? Math.round((ocp / tot) * 100) : 0;
    return { ...p, ocupadas: ocp, total: tot, pct };
  }), [pabellones, cuartos, camas]);

  const recentLog = logAuditoria.slice(0, 6);
  const isDemo    = !getScriptUrl();

  return (
    <div className="space-y-5">

      {/* Banner modo demo */}
      {isDemo && (
        <div
          className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 cursor-pointer hover:bg-amber-100 transition-colors"
          onClick={() => navigate('/configuracion')}
        >
          <CloudOff size={17} className="text-amber-600 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-amber-800">Modo demo activo</p>
            <p className="text-xs text-amber-600">Los datos no se guardan. Configura Google Sheets para persistencia.</p>
          </div>
          <span className="text-xs text-amber-600 font-medium whitespace-nowrap">Configurar →</span>
        </div>
      )}

      {/* Alerta vencidos */}
      {vencidos.length > 0 && (
        <div
          className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-2xl px-4 py-3 cursor-pointer hover:bg-red-100 transition-colors"
          onClick={() => navigate('/checkout')}
        >
          <AlertTriangle size={17} className="text-red-600 flex-shrink-0" />
          <p className="text-sm font-medium text-red-700 flex-1">
            {vencidos.length} hospedaje{vencidos.length > 1 ? 's' : ''} con fecha de salida vencida
          </p>
          <span className="text-xs text-red-500 font-medium">Ver →</span>
        </div>
      )}

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<BedDouble size={22} />}
          label="Camas Ocupadas"
          value={camasOcupadas}
          sub={`${ocupacionPct}% del total`}
          color="red"
        />
        <StatCard
          icon={<CheckCircle size={22} />}
          label="Camas Libres"
          value={camasLibres}
          sub={`de ${totalCamas} totales`}
          color="green"
        />
        <StatCard
          icon={<LogIn size={22} />}
          label="Llegadas Hoy"
          value={llegadasHoy}
          sub="check-ins del día"
          color="blue"
        />
        <StatCard
          icon={<LogOut size={22} />}
          label="Salidas Hoy"
          value={salidasHoy}
          sub={vencidos.length > 0 ? `+${vencidos.length} vencidos` : 'check-outs del día'}
          color={vencidos.length > 0 ? 'yellow' : 'gray'}
          onClick={() => navigate('/checkout')}
        />
      </div>

      {/* Middle row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-5">

        {/* Ocupación por pabellón */}
        <div className="lg:col-span-2 order-2 lg:order-1">
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-800">Ocupación por Pabellón</h3>
              <Button variant="ghost" size="sm" onClick={() => navigate('/mapa')}>
                Ver Mapa <ArrowRight size={14} />
              </Button>
            </div>

            {pabelonStats.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-4">Sin pabellones configurados</p>
            ) : (
              pabelonStats.map(p => (
                <div key={p.id} className="mb-4 last:mb-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-gray-700">{p.nombre}</span>
                    <span className="text-sm text-gray-500">{p.ocupadas}/{p.total} camas</span>
                  </div>
                  <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${p.pct}%`,
                        backgroundColor: p.pct > 80 ? '#ef4444' : p.pct > 50 ? '#eab308' : '#22c55e',
                      }}
                    />
                  </div>
                  <p className="text-xs text-gray-400 mt-1">{p.pct}% ocupado</p>
                </div>
              ))
            )}

            {/* Resumen de estados */}
            <div className="mt-5 pt-4 border-t border-gray-100">
              <p className="text-xs font-medium text-gray-500 mb-3">Estado global de camas</p>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {[
                  { label: 'Libre',       value: camasLibres,  color: 'bg-green-500' },
                  { label: 'Ocupada',     value: camasOcupadas,color: 'bg-red-500' },
                  { label: 'Reservada',   value: camasReserv,  color: 'bg-yellow-500' },
                  { label: 'Limpieza',    value: camasLimp,    color: 'bg-blue-400' },
                  { label: 'Mant.',       value: camasMant,    color: 'bg-gray-400' },
                ].map(item => (
                  <div key={item.label} className="flex items-center gap-2">
                    <div className={`w-3 h-3 rounded-full ${item.color} flex-shrink-0`} />
                    <div>
                      <p className="text-sm font-bold text-gray-700">{item.value}</p>
                      <p className="text-xs text-gray-400">{item.label}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>

        {/* Acciones rápidas */}
        <Card className="order-1 lg:order-2">
          <h3 className="font-semibold text-gray-800 mb-4">Acciones Rápidas</h3>
          <div className="space-y-2.5">
            {[
              {
                path: '/checkin', label: 'Nuevo Check-In', sub: 'Asignar cama a trabajador',
                icon: <LogIn size={18} className="text-green-600" />, bg: 'bg-green-50 hover:bg-green-100', ib: 'bg-green-100',
              },
              {
                path: '/checkout', label: 'Registrar Check-Out', sub: 'Liberar cama de trabajador',
                icon: <LogOut size={18} className="text-blue-600" />, bg: 'bg-blue-50 hover:bg-blue-100', ib: 'bg-blue-100',
              },
              {
                path: '/mapa', label: 'Ver Mapa de Camas', sub: 'Vista visual por piso',
                icon: <Activity size={18} className="text-purple-600" />, bg: 'bg-purple-50 hover:bg-purple-100', ib: 'bg-purple-100',
              },
              {
                path: '/huespedes', label: 'Gestionar Trabajadores',
                sub: `${huespedes.filter(h => h.activo).length} registrados`,
                icon: <Users size={18} className="text-orange-600" />, bg: 'bg-orange-50 hover:bg-orange-100', ib: 'bg-orange-100',
              },
              {
                path: '/mantenimiento', label: 'Mantenimiento',
                sub: ticketsAbiertos > 0 ? `${ticketsAbiertos} ticket${ticketsAbiertos !== 1 ? 's' : ''} activo${ticketsAbiertos !== 1 ? 's' : ''}` : 'Sin tickets abiertos',
                icon: <Wrench size={18} className={ticketsAbiertos > 0 ? 'text-yellow-600' : 'text-gray-500'} />,
                bg: ticketsAbiertos > 0 ? 'bg-yellow-50 hover:bg-yellow-100' : 'bg-gray-50 hover:bg-gray-100',
                ib: ticketsAbiertos > 0 ? 'bg-yellow-100' : 'bg-gray-100',
              },
            ].map(a => (
              <button key={a.path} onClick={() => navigate(a.path)}
                className={`w-full flex items-center gap-3 p-2.5 ${a.bg} rounded-xl transition-colors text-left`}>
                <div className={`p-2 ${a.ib} rounded-lg`}>{a.icon}</div>
                <div>
                  <p className="text-sm font-medium text-gray-800">{a.label}</p>
                  <p className="text-xs text-gray-500">{a.sub}</p>
                </div>
              </button>
            ))}
          </div>
        </Card>
      </div>

      {/* Actividad reciente */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-800">Actividad Reciente</h3>
          <Button variant="ghost" size="sm" onClick={() => navigate('/auditoria')}>
            Ver todo <ArrowRight size={14} />
          </Button>
        </div>
        {recentLog.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-6">No hay actividad registrada</p>
        ) : (
          <div className="space-y-2.5">
            {recentLog.map(entry => {
              const nombreUsuario = usuarioPorDni[entry.usuario] || entry.usuario;
              return (
                <div key={entry.id} className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-blue-50 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Activity size={13} className="text-blue-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-700">
                      <span className="font-medium">{ACTION_LABELS[entry.accion] || entry.accion.replace(/_/g, ' ')}</span>
                      {entry.valorNuevo?.huesped && (
                        <span className="text-gray-500"> — {entry.valorNuevo.huesped}</span>
                      )}
                      {entry.valorNuevo?.cama && (
                        <span className="text-gray-400 font-mono text-xs"> ({entry.valorNuevo.cama})</span>
                      )}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {nombreUsuario} · {formatRelative(entry.timestamp)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
