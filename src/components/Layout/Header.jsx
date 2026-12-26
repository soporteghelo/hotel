import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { RefreshCw, Cloud, CloudOff, Loader2 } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import useStore from '../../store/useStore.js';
import { getScriptUrl } from '../../services/sheetsApi.js';
import Badge from '../ui/Badge.jsx';

const pageTitles = {
  '/':              'Dashboard',
  '/mapa':          'Mapa Visual',
  '/huespedes':     'Huéspedes',
  '/checkin':       'Check-In',
  '/checkout':      'Check-Out',
  '/mantenimiento': 'Mantenimiento',
  '/auditoria':     'Auditoría',
  '/configuracion': 'Configuración',
  '/perfil':        'Mi Perfil',
};

function SyncBadge({ lastSync, syncError, isSaving, onRefresh, refreshing }) {
  const hasUrl = !!getScriptUrl();

  if (!hasUrl) {
    return (
      <button
        onClick={() => window.location.assign('/configuracion')}
        className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-yellow-50 text-yellow-700 text-xs font-medium hover:bg-yellow-100 transition-colors"
        title="Configurar Google Sheets"
      >
        <CloudOff size={13} />
        <span className="hidden sm:inline">Modo demo</span>
      </button>
    );
  }

  if (syncError) {
    return (
      <button
        onClick={onRefresh}
        disabled={refreshing}
        className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-red-50 text-red-600 text-xs font-medium hover:bg-red-100 transition-colors"
        title={`Error: ${syncError}`}
      >
        <CloudOff size={13} />
        <span className="hidden sm:inline">Sin conexión</span>
      </button>
    );
  }

  if (isSaving || refreshing) {
    return (
      <span className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-blue-50 text-blue-600 text-xs font-medium">
        <Loader2 size={13} className="animate-spin" />
        <span className="hidden sm:inline">{refreshing ? 'Cargando...' : 'Guardando...'}</span>
      </span>
    );
  }

  const lastSyncText = lastSync
    ? new Date(lastSync).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })
    : null;

  return (
    <button
      onClick={onRefresh}
      disabled={refreshing}
      className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-green-50 text-green-700 text-xs font-medium hover:bg-green-100 transition-colors"
      title={lastSync ? `Última sincronización: ${new Date(lastSync).toLocaleString('es-PE')}` : 'Sincronizado'}
    >
      <Cloud size={13} />
      <span className="hidden sm:inline">
        {lastSyncText ? `Sync ${lastSyncText}` : 'Conectado'}
      </span>
      <RefreshCw size={11} className={refreshing ? 'animate-spin' : ''} />
    </button>
  );
}

export default function Header() {
  const { currentUser } = useAuth();
  const navigate        = useNavigate();
  const location        = useLocation();
  const title           = pageTitles[location.pathname] || 'Campamento';

  const loadData  = useStore(s => s.loadData);
  const lastSync  = useStore(s => s.lastSync);
  const syncError = useStore(s => s.syncError);
  const isSaving  = useStore(s => s.isSaving);

  const [refreshing, setRefreshing] = useState(false);

  const today = new Date().toLocaleDateString('es-PE', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  async function handleRefresh() {
    setRefreshing(true);
    try { await loadData(); }
    finally { setRefreshing(false); }
  }

  return (
    <header className="bg-white border-b border-gray-200 px-4 md:px-6 py-3 flex items-center justify-between flex-shrink-0 gap-3">
      <div className="min-w-0">
        <h1 className="text-lg md:text-xl font-bold text-gray-800 leading-tight truncate">{title}</h1>
        <p className="text-xs text-gray-500 capitalize hidden sm:block">{today}</p>
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        {/* Sync status */}
        <SyncBadge
          lastSync={lastSync}
          syncError={syncError}
          isSaving={isSaving}
          onRefresh={handleRefresh}
          refreshing={refreshing}
        />

        {/* User avatar */}
        <button
          onClick={() => navigate('/perfil')}
          className="flex items-center gap-2 hover:bg-gray-100 rounded-xl px-2 py-1 transition-colors"
          title="Mi perfil"
        >
          <div className="w-8 h-8 bg-yellow-100 rounded-full flex items-center justify-center flex-shrink-0">
            <span className="text-xs font-bold text-yellow-700">
              {currentUser?.nombre?.charAt(0)?.toUpperCase()}
            </span>
          </div>
          <div className="hidden sm:block text-left">
            <p className="text-sm font-medium text-gray-700 leading-none">
              {currentUser?.nombre?.split(' ')[0]}
            </p>
            <Badge value={currentUser?.rol} size="xs" />
          </div>
        </button>
      </div>
    </header>
  );
}
