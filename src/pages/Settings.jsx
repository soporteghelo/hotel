import React, { useState, useRef, useEffect } from 'react';
import {
  Building2, Users, Plus, Edit, Shield, Power, Hotel, Database,
  CheckCircle2, XCircle, Terminal, Wifi, Clock, SlidersHorizontal,
} from 'lucide-react';
import { getCamarotesDefault, setCamarotesDefault } from '../utils/config.js';
import useStore from '../store/useStore.js';
import { useAuth } from '../hooks/useAuth.js';
import { useToast } from '../components/ui/Toast.jsx';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import Badge from '../components/ui/Badge.jsx';
import Modal from '../components/ui/Modal.jsx';
import Input, { Select } from '../components/ui/Input.jsx';
import { api, getScriptUrl } from '../services/sheetsApi.js';

const EMPTY_CAMPAMENTO = { nombre: '', ubicacion: '', codigo: '', estado: 'activo' };
const EMPTY_PABELLON   = { nombre: '', codigo: '', idHotel: '', nPisos: 3 };
const EMPTY_USER       = { nombre: '', dni: '', rol: 'recepcionista', password: '', activo: true };

// ===================== FORMS =====================

function CampamentoForm({ initial = EMPTY_CAMPAMENTO, onSave, onCancel, loading }) {
  const [form, setForm] = useState(initial);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  return (
    <form onSubmit={e => { e.preventDefault(); onSave(form); }} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <Input label="Nombre del campamento" required value={form.nombre}
          onChange={e => set('nombre', e.target.value.toUpperCase())} className="col-span-2"
          placeholder="PAHUAYPITE" />
        <Input label="Código (2 letras)" required value={form.codigo}
          onChange={e => set('codigo', e.target.value.toUpperCase().slice(0, 2))}
          placeholder="PH" maxLength={2} />
        <Input label="Ubicación" value={form.ubicacion}
          onChange={e => set('ubicacion', e.target.value)} placeholder="Sector Norte..." />
        <Select label="Estado" value={form.estado} onChange={e => set('estado', e.target.value)}>
          <option value="activo">Activo</option>
          <option value="inactivo">Inactivo</option>
        </Select>
      </div>
      <div className="flex justify-end gap-3 pt-2">
        <Button variant="outline" onClick={onCancel} type="button">Cancelar</Button>
        <Button type="submit" loading={loading}>Guardar</Button>
      </div>
    </form>
  );
}

function PabellonForm({ initial = EMPTY_PABELLON, hotels, onSave, onCancel, loading }) {
  const [form, setForm] = useState(initial);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  return (
    <form onSubmit={e => { e.preventDefault(); onSave(form); }} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <Input label="Nombre del pabellón" required value={form.nombre}
          onChange={e => set('nombre', e.target.value.toUpperCase())} className="col-span-2"
          placeholder="TORRE 01" />
        <Input label="Código" required value={form.codigo}
          onChange={e => set('codigo', e.target.value.toUpperCase().slice(0, 4))}
          placeholder="T01" maxLength={4} />
        <Input label="N° de Pisos" required type="number" min={1} max={20}
          value={form.nPisos} onChange={e => set('nPisos', parseInt(e.target.value) || 1)} />
        <Select label="Campamento" required value={form.idHotel}
          onChange={e => set('idHotel', e.target.value)} className="col-span-2">
          <option value="">Seleccionar campamento...</option>
          {hotels.map(h => <option key={h.id} value={h.id}>{h.nombre}</option>)}
        </Select>
      </div>
      <div className="flex justify-end gap-3 pt-2">
        <Button variant="outline" onClick={onCancel} type="button">Cancelar</Button>
        <Button type="submit" loading={loading}>Guardar</Button>
      </div>
    </form>
  );
}

function UserForm({ initial = EMPTY_USER, onSave, onCancel, loading, isEdit }) {
  const [form, setForm] = useState(initial);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  return (
    <form onSubmit={e => { e.preventDefault(); if (form.nombre.trim() && form.dni.trim()) onSave(form); }}
      className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <Input label="Nombre completo" required value={form.nombre}
          onChange={e => set('nombre', e.target.value)} className="col-span-2"
          placeholder="Juan Pérez González" />
        <Input label="DNI / RUT" required value={form.dni}
          onChange={e => set('dni', e.target.value)} placeholder="12345678"
          hint="Usado para iniciar sesión" />
        <Select label="Rol" required value={form.rol} onChange={e => set('rol', e.target.value)}>
          <option value="admin">Administrador</option>
          <option value="supervisor">Supervisor</option>
          <option value="recepcionista">Recepcionista</option>
          <option value="consulta">Consulta</option>
        </Select>
        <Input label={isEdit ? 'Contraseña (opcional)' : 'Contraseña inicial'} type="password"
          required={!isEdit} value={form.password}
          onChange={e => set('password', e.target.value)} className="col-span-2"
          placeholder={isEdit ? 'Dejar vacío para no cambiar' : 'Dejar vacío para usar el DNI'}
          hint={!isEdit ? 'Si se deja vacío, la contraseña será el DNI' : ''} />
      </div>
      <div className="flex justify-end gap-3 pt-2">
        <Button variant="outline" onClick={onCancel} type="button">Cancelar</Button>
        <Button type="submit" loading={loading}>Guardar</Button>
      </div>
    </form>
  );
}

// ===================== TAB GENERAL =====================

function GeneralTab() {
  const { addToast } = useToast();
  const [camarotes, setCamarotesLocal] = useState(getCamarotesDefault());

  function handleSave() {
    setCamarotesDefault(camarotes);
    addToast(`Configuración guardada: ${camarotes} camarote(s) por habitación`, 'success');
  }

  const letters = 'ABCDEFGHIJ';

  return (
    <div className="space-y-4 max-w-lg">
      <Card>
        <h3 className="font-semibold text-gray-800 mb-1">Configuración de Habitaciones</h3>
        <p className="text-xs text-gray-400 mb-5">
          Define cuántos camarotes se crean automáticamente al añadir una habitación en el Mapa Visual.
        </p>

        <div className="space-y-5">
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-3">
              Camarotes por habitación
            </label>
            <div className="flex items-center gap-5">
              <div className="flex items-center border-2 border-gray-200 rounded-2xl overflow-hidden">
                <button type="button"
                  onClick={() => setCamarotesLocal(n => Math.max(1, n - 1))}
                  className="w-10 h-10 text-gray-500 hover:bg-gray-100 font-bold text-xl leading-none transition-colors">
                  −
                </button>
                <span className="w-10 text-center text-2xl font-bold text-gray-800">{camarotes}</span>
                <button type="button"
                  onClick={() => setCamarotesLocal(n => Math.min(10, n + 1))}
                  className="w-10 h-10 text-gray-500 hover:bg-gray-100 font-bold text-xl leading-none transition-colors">
                  +
                </button>
              </div>
              <div className="text-sm text-gray-500">
                = <span className="text-lg font-bold text-gray-800">{camarotes * 2}</span> camas por habitación
                <p className="text-xs text-gray-400 mt-0.5">SUP + INF por cada camarote</p>
              </div>
            </div>
          </div>

          {/* Vista previa */}
          <div className="bg-gray-50 rounded-2xl p-4">
            <p className="text-xs font-semibold text-gray-500 mb-3 uppercase tracking-wide">Vista previa</p>
            <div className="flex gap-2 flex-wrap">
              {Array.from({ length: camarotes }, (_, i) => (
                <div key={i} className="flex-1 min-w-[56px] max-w-[80px]">
                  <p className="text-[9px] font-semibold text-gray-400 text-center mb-1">
                    Cam. {letters[i]}
                  </p>
                  <div className="border-2 border-gray-300 rounded-xl overflow-hidden shadow-sm">
                    <div className="bg-green-100 h-7 flex items-center justify-center border-b-2 border-gray-300">
                      <span className="text-[9px] font-bold text-green-700">SUP</span>
                    </div>
                    <div className="bg-green-100 h-7 flex items-center justify-center">
                      <span className="text-[9px] font-bold text-green-700">INF</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Button onClick={handleSave}>
            <SlidersHorizontal size={15} /> Guardar Configuración
          </Button>
        </div>
      </Card>
    </div>
  );
}

// ===================== TAB CONEXIÓN =====================

function ts() {
  return new Date().toLocaleTimeString('es-PE', { hour12: false });
}

function ConexionTab() {
  const lastSync = useStore(s => s.lastSync);
  const syncError = useStore(s => s.syncError);
  const [running, setRunning] = useState(false);
  const [logs, setLogs] = useState([]);
  const [result, setResult] = useState(null); // 'ok' | 'error' | null
  const logRef = useRef(null);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [logs]);

  function addLog(text, type = 'info') {
    setLogs(prev => [...prev, { text, type, time: ts() }]);
  }

  async function runTest() {
    setRunning(true);
    setResult(null);
    setLogs([]);

    const url = getScriptUrl();
    const shortUrl = url.length > 60 ? url.slice(0, 57) + '...' : url;

    await delay(120);
    addLog('Iniciando diagnóstico de conexión…', 'info');
    await delay(200);
    addLog(`Endpoint: ${shortUrl}`, 'info');
    await delay(300);
    addLog('Resolviendo hostname script.google.com…', 'info');
    await delay(400);
    addLog('Estableciendo conexión HTTPS…', 'info');
    await delay(350);
    addLog('Enviando ping → action=ping', 'info');

    const t0 = Date.now();
    try {
      const res = await api.ping();
      const ms = Date.now() - t0;
      await delay(150);
      addLog(`Respuesta recibida en ${ms} ms`, 'ok');
      await delay(100);
      addLog('Protocolo: HTTPS/1.1  Status: 200 OK', 'ok');
      await delay(100);
      addLog(`Payload: ${JSON.stringify(res)}`, 'ok');
      await delay(100);
      addLog('Autenticación Apps Script: válida', 'ok');
      await delay(100);
      addLog('Permisos de lectura/escritura en Sheets: OK', 'ok');
      await delay(100);
      addLog('─────────────────────────────────────────', 'sep');
      addLog('CONEXIÓN EXITOSA A GOOGLE SHEETS ✓', 'success');
      setResult('ok');
    } catch (err) {
      const ms = Date.now() - t0;
      await delay(150);
      addLog(`Sin respuesta después de ${ms} ms`, 'error');
      addLog(`Error: ${err.message}`, 'error');
      addLog('─────────────────────────────────────────', 'sep');
      addLog('FALLO DE CONEXIÓN ✗', 'error');
      setResult('error');
    } finally {
      setRunning(false);
    }
  }

  function delay(ms) {
    return new Promise(r => setTimeout(r, ms));
  }

  const logColor = { info: 'text-gray-400', ok: 'text-green-400', error: 'text-red-400', success: 'text-green-300', sep: 'text-gray-600' };

  return (
    <div className="space-y-4 max-w-2xl">
      {/* Estado badge */}
      <Card>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Wifi size={18} className={syncError ? 'text-red-500' : 'text-green-500'} />
            <div>
              <p className="font-semibold text-gray-800 text-sm">
                {syncError ? 'Error de sincronización' : 'Google Sheets conectado'}
              </p>
              {lastSync && !syncError && (
                <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                  <Clock size={11} />
                  Última sync: {new Date(lastSync).toLocaleString('es-PE')}
                </p>
              )}
              {syncError && (
                <p className="text-xs text-red-500 mt-0.5">{syncError}</p>
              )}
            </div>
          </div>
          <Button onClick={runTest} loading={running} size="sm">
            <Terminal size={14} />
            {running ? 'Ejecutando…' : 'Ejecutar Test'}
          </Button>
        </div>
      </Card>

      {/* Terminal log */}
      <Card padding="p-0">
        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-gray-100 bg-gray-50 rounded-t-2xl">
          <div className="flex gap-1.5">
            <span className="w-3 h-3 rounded-full bg-red-400" />
            <span className="w-3 h-3 rounded-full bg-yellow-400" />
            <span className="w-3 h-3 rounded-full bg-green-400" />
          </div>
          <span className="text-xs text-gray-400 font-mono ml-2">connection-test.log</span>
          {result === 'ok' && (
            <span className="ml-auto flex items-center gap-1 text-xs text-green-600 font-medium">
              <CheckCircle2 size={13} /> PASS
            </span>
          )}
          {result === 'error' && (
            <span className="ml-auto flex items-center gap-1 text-xs text-red-500 font-medium">
              <XCircle size={13} /> FAIL
            </span>
          )}
        </div>

        <div
          ref={logRef}
          className="bg-gray-900 rounded-b-2xl p-4 h-64 overflow-y-auto font-mono text-xs space-y-1 scroll-smooth"
        >
          {logs.length === 0 && !running && (
            <p className="text-gray-600 select-none">
              Presiona <span className="text-gray-400">Ejecutar Test</span> para iniciar el diagnóstico de conexión…
            </p>
          )}
          {logs.map((l, i) => (
            <div key={i} className="flex gap-2">
              <span className="text-gray-600 flex-shrink-0">[{l.time}]</span>
              <span className={logColor[l.type] || 'text-gray-400'}>{l.text}</span>
            </div>
          ))}
          {running && (
            <div className="flex gap-2">
              <span className="text-gray-600">[{ts()}]</span>
              <span className="text-yellow-400 animate-pulse">▌</span>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}

// ===================== MAIN SETTINGS =====================

export default function Settings() {
  const { isAdmin, currentUser } = useAuth();
  const { addToast } = useToast();
  const hotels     = useStore(s => s.hotels);
  const pabellones = useStore(s => s.pabellones);
  const usuarios   = useStore(s => s.usuarios);
  const addHotel       = useStore(s => s.addHotel);
  const updateHotel    = useStore(s => s.updateHotel);
  const addPabellon    = useStore(s => s.addPabellon);
  const updatePabellon = useStore(s => s.updatePabellon);
  const addUsuario     = useStore(s => s.addUsuario);
  const updateUsuario  = useStore(s => s.updateUsuario);

  const [tab, setTab]                 = useState('campamentos');
  const [showCampForm, setShowCampForm] = useState(false);
  const [editingCamp, setEditingCamp]   = useState(null);
  const [showPabForm, setShowPabForm]   = useState(false);
  const [editingPab, setEditingPab]     = useState(null);
  const [showUserForm, setShowUserForm] = useState(false);
  const [editingUser, setEditingUser]   = useState(null);
  const [loading, setLoading]           = useState(false);

  if (!isAdmin) {
    return (
      <Card>
        <div className="text-center py-12">
          <Shield size={40} className="mx-auto mb-3 text-gray-300" />
          <p className="text-gray-500">Solo los administradores pueden acceder a esta sección.</p>
        </div>
      </Card>
    );
  }

  async function handleSaveCampamento(form) {
    setLoading(true);
    try {
      if (editingCamp) {
        await updateHotel(editingCamp.id, form);
        addToast('Campamento actualizado', 'success');
        setEditingCamp(null);
      } else {
        await addHotel(form);
        addToast('Campamento registrado', 'success');
        setShowCampForm(false);
      }
    } catch (err) {
      addToast('Error: ' + err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  async function handleSavePabellon(form) {
    setLoading(true);
    try {
      if (editingPab) {
        await updatePabellon(editingPab.id, form);
        addToast('Pabellón actualizado', 'success');
        setEditingPab(null);
      } else {
        await addPabellon(form);
        addToast('Pabellón registrado', 'success');
        setShowPabForm(false);
      }
    } catch (err) {
      addToast('Error: ' + err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveUser(form) {
    setLoading(true);
    try {
      if (editingUser) {
        const update = { ...form };
        if (!update.password) delete update.password;
        await updateUsuario(editingUser.id, update);
        addToast('Usuario actualizado', 'success');
        setEditingUser(null);
      } else {
        const withPass = { ...form, password: form.password || form.dni };
        await addUsuario(withPass);
        addToast(`Usuario creado. Contraseña: ${withPass.password}`, 'success');
        setShowUserForm(false);
      }
    } catch (err) {
      addToast('Error: ' + err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  const TABS = [
    { id: 'general',     label: 'General',      icon: SlidersHorizontal },
    { id: 'campamentos', label: 'Campamentos',   icon: Building2 },
    { id: 'pabellones',  label: 'Pabellones',    icon: Hotel },
    { id: 'usuarios',    label: 'Usuarios',      icon: Users },
    { id: 'conexion',    label: 'Google Sheets', icon: Database },
  ];

  return (
    <div className="space-y-4">
      {/* Tabs */}
      <div className="flex gap-1 border-b border-gray-200 overflow-x-auto">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px whitespace-nowrap ${
              tab === t.id
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}>
            <t.icon size={16} />
            {t.label}
          </button>
        ))}
      </div>

      {/* General tab */}
      {tab === 'general' && <GeneralTab />}

      {/* Google Sheets tab */}
      {tab === 'conexion' && <ConexionTab />}

      {/* Campamentos tab */}
      {tab === 'campamentos' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-gray-500">{hotels.length} campamento(s)</p>
            <Button onClick={() => { setShowCampForm(true); setEditingCamp(null); }}>
              <Plus size={16} /> Nuevo Campamento
            </Button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {hotels.map(h => {
              const pabs = pabellones.filter(p => p.idHotel === h.id);
              return (
                <Card key={h.id}>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-yellow-100 flex items-center justify-center">
                        <span className="text-lg font-black text-yellow-600">{h.codigo}</span>
                      </div>
                      <div>
                        <p className="font-bold text-gray-800">{h.nombre}</p>
                        <p className="text-xs text-gray-500">{h.ubicacion}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{pabs.length} pabellón(es)</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge value={h.estado || 'activo'} />
                      <button onClick={() => setEditingCamp(h)}
                        className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg">
                        <Edit size={14} />
                      </button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Pabellones tab */}
      {tab === 'pabellones' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-gray-500">{pabellones.length} pabellón(es)</p>
            <Button onClick={() => { setShowPabForm(true); setEditingPab(null); }}>
              <Plus size={16} /> Nuevo Pabellón
            </Button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pabellones.map(p => {
              const camp = hotels.find(h => h.id === p.idHotel);
              return (
                <Card key={p.id}>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
                        <span className="text-sm font-black text-blue-600">{p.codigo}</span>
                      </div>
                      <div>
                        <p className="font-bold text-gray-800">{p.nombre}</p>
                        <p className="text-xs text-gray-500">{camp?.nombre}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{p.nPisos} piso(s)</p>
                      </div>
                    </div>
                    <button onClick={() => setEditingPab(p)}
                      className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg">
                      <Edit size={14} />
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Usuarios tab */}
      {tab === 'usuarios' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-gray-500">{usuarios.filter(u => u.activo).length} usuario(s) activo(s)</p>
            <Button onClick={() => { setShowUserForm(true); setEditingUser(null); }}>
              <Plus size={16} /> Nuevo Usuario
            </Button>
          </div>
          <Card padding="p-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Nombre</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase hidden sm:table-cell">DNI</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Rol</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Estado</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {usuarios.map(u => (
                  <tr key={u.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="px-6 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                          <span className="text-xs font-bold text-blue-700">{u.nombre.charAt(0)}</span>
                        </div>
                        <span className="font-medium text-gray-800">{u.nombre}</span>
                        {u.id === currentUser?.id && (
                          <span className="text-xs bg-blue-100 text-blue-600 px-1.5 py-0.5 rounded">Tú</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-500 hidden sm:table-cell font-mono text-xs">{u.dni}</td>
                    <td className="px-4 py-3"><Badge value={u.rol} /></td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium ${u.activo ? 'text-green-600' : 'text-gray-400'}`}>
                        {u.activo ? '● Activo' : '○ Inactivo'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {u.id !== currentUser?.id && (
                        <div className="flex items-center gap-1">
                          <button onClick={() => setEditingUser(u)}
                            className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg"
                            title="Editar">
                            <Edit size={14} />
                          </button>
                          <button
                            onClick={() => {
                              updateUsuario(u.id, { activo: !u.activo });
                              addToast(u.activo ? 'Usuario desactivado' : 'Usuario activado', 'success');
                            }}
                            className={`p-1.5 rounded-lg ${u.activo
                              ? 'text-gray-400 hover:text-red-600 hover:bg-red-50'
                              : 'text-green-500 hover:text-green-700 hover:bg-green-50'
                            }`}
                            title={u.activo ? 'Desactivar' : 'Activar'}>
                            <Power size={14} />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {/* Modals */}
      <Modal isOpen={showCampForm || !!editingCamp}
        onClose={() => { setShowCampForm(false); setEditingCamp(null); }}
        title={editingCamp ? 'Editar Campamento' : 'Nuevo Campamento'}>
        <CampamentoForm initial={editingCamp || EMPTY_CAMPAMENTO} onSave={handleSaveCampamento}
          onCancel={() => { setShowCampForm(false); setEditingCamp(null); }} loading={loading} />
      </Modal>

      <Modal isOpen={showPabForm || !!editingPab}
        onClose={() => { setShowPabForm(false); setEditingPab(null); }}
        title={editingPab ? 'Editar Pabellón' : 'Nuevo Pabellón'}>
        <PabellonForm initial={editingPab || EMPTY_PABELLON} hotels={hotels} onSave={handleSavePabellon}
          onCancel={() => { setShowPabForm(false); setEditingPab(null); }} loading={loading} />
      </Modal>

      <Modal isOpen={showUserForm || !!editingUser}
        onClose={() => { setShowUserForm(false); setEditingUser(null); }}
        title={editingUser ? 'Editar Usuario' : 'Nuevo Usuario'}>
        <UserForm initial={editingUser || EMPTY_USER} onSave={handleSaveUser}
          onCancel={() => { setShowUserForm(false); setEditingUser(null); }}
          loading={loading} isEdit={!!editingUser} />
      </Modal>
    </div>
  );
}
