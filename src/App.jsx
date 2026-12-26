import React, { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import useStore from './store/useStore.js';
import { getScriptUrl } from './services/sheetsApi.js';
import Layout from './components/Layout/Layout.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import MapView from './pages/MapView.jsx';
import Guests from './pages/Guests.jsx';
import CheckIn from './pages/CheckIn.jsx';
import CheckOut from './pages/CheckOut.jsx';
import Maintenance from './pages/Maintenance.jsx';
import AuditLog from './pages/AuditLog.jsx';
import Settings from './pages/Settings.jsx';
import Profile from './pages/Profile.jsx';

function LoadingScreen() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-4">
      <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      <div className="text-center">
        <p className="text-gray-700 font-semibold">Cargando datos...</p>
        <p className="text-gray-400 text-sm mt-1">
          {getScriptUrl() ? 'Conectando con Google Sheets' : 'Iniciando modo demo'}
        </p>
      </div>
    </div>
  );
}

export default function App() {
  const loadData    = useStore(s => s.loadData);
  const initialized = useStore(s => s.initialized);
  const isLoading   = useStore(s => s.isLoading);

  useEffect(() => {
    loadData();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!initialized || isLoading) return <LoadingScreen />;

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="mapa"          element={<MapView />} />
        <Route path="huespedes"     element={<Guests />} />
        <Route path="checkin"       element={<CheckIn />} />
        <Route path="checkout"      element={<CheckOut />} />
        <Route path="mantenimiento" element={<Maintenance />} />
        <Route path="auditoria"     element={<AuditLog />} />
        <Route path="configuracion" element={<Settings />} />
        <Route path="perfil"        element={<Profile />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
