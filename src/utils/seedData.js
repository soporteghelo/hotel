import { generateBedCode } from './bedCodes.js';

export function generateSeedData() {
  const today = new Date().toISOString().split('T')[0];

  // ========== USUARIOS ==========
  const usuarios = [
    { id: 'u1', dni: '11111111', nombre: 'Administrador del Sistema', rol: 'admin',         activo: true, password: '11111111' },
    { id: 'u2', dni: '22222222', nombre: 'María González',            rol: 'recepcionista', activo: true, password: '22222222' },
    { id: 'u3', dni: '33333333', nombre: 'Carlos Rodríguez',          rol: 'supervisor',    activo: true, password: '33333333' },
    { id: 'u4', dni: '44444444', nombre: 'Ana Martínez',              rol: 'consulta',      activo: true, password: '44444444' },
  ];

  // ========== CAMPAMENTO (hotel) ==========
  const hotels = [
    {
      id: 'h1',
      nombre: 'PAHUAYPITE',
      ubicacion: 'Sector Norte, Campamento Pahuaypite',
      estado: 'activo',
      codigo: 'PH',
    },
  ];

  // ========== PABELLONES ==========
  const pabellones = [
    { id: 'p1', idHotel: 'h1', nombre: 'TORRE 01', codigo: 'T01', nPisos: 3 },
    { id: 'p2', idHotel: 'h1', nombre: 'TORRE 02', codigo: 'T02', nPisos: 3 },
  ];

  // ========== HABITACIONES (cuartos) ==========
  // 2 pabellones × 3 pisos × 6 habitaciones = 36 habitaciones
  const cuartos = [];
  for (const pabellon of pabellones) {
    for (let piso = 1; piso <= pabellon.nPisos; piso++) {
      for (let num = 1; num <= 6; num++) {
        const habitacionNum = String(piso * 100 + num); // "101", "102" ... "306"
        cuartos.push({
          id: `c_${pabellon.codigo}_${habitacionNum}`,
          idPabellon: pabellon.id,
          idHotel: pabellon.idHotel,
          piso,
          numero: habitacionNum,
          habitacionNum,
          estado: 'libre',
        });
      }
    }
  }

  // ========== CAMAS ==========
  // 36 habitaciones × 3 guards (A/B/C) × 2 niveles (INF/SUP) = 216 camas
  const GUARDS = ['A', 'B', 'C'];
  const NIVELES = ['INF', 'SUP'];
  const camas = [];

  for (const cuarto of cuartos) {
    const pabellon = pabellones.find(p => p.id === cuarto.idPabellon);
    for (const guard of GUARDS) {
      for (const nivel of NIVELES) {
        const codigo = generateBedCode(pabellon.codigo, cuarto.piso, cuarto.numero, guard, nivel);
        camas.push({
          id: `b_${cuarto.id}_${guard}_${nivel}`,
          codigo,
          idCuarto: cuarto.id,
          camarote: guard,   // 'A', 'B', 'C'
          nivel,             // 'INF', 'SUP'
          estado: 'libre',
          idHuespedActual: null,
        });
      }
    }
  }

  // ========== HUESPEDES (con campos nuevos) ==========
  const huespedes = [
    {
      id: 'hsp1', nombre: 'MATAMOROS CASQUI JUAN DE DIOS',  rut: '43040144',
      empresa: 'AESA', cargo: 'TECNICO ELECTRICISTA I',  area: 'AVANCES',
      turno: 'DIA/NOCHE', sexo: 'MASCULINO', hc: true, telefono: '', observaciones: '', activo: true,
    },
    {
      id: 'hsp2', nombre: 'ESPINOZA BRAÑES JUAN CARLOS',    rut: '75578483',
      empresa: 'AESA', cargo: 'TECNICO MECANICO DE FLOTA LIVIANA', area: 'AVANCES',
      turno: 'DIA/NOCHE', sexo: 'MASCULINO', hc: true, telefono: '', observaciones: '', activo: true,
    },
    {
      id: 'hsp3', nombre: 'SAGASTEGUI DIAZ LUIS ALEXANDER', rut: '41849903',
      empresa: 'AESA', cargo: 'TECNICO ELECTRICISTA I',  area: 'AVANCES',
      turno: 'DIA/NOCHE', sexo: 'MASCULINO', hc: true, telefono: '', observaciones: '', activo: true,
    },
    {
      id: 'hsp4', nombre: 'ARCE FULGENCIO TAINE ANDERSON',  rut: '70678154',
      empresa: 'AESA', cargo: 'TECNICO ELECTRICISTA I',  area: 'AVANCES',
      turno: 'DIA/NOCHE', sexo: 'MASCULINO', hc: true, telefono: '', observaciones: '', activo: true,
    },
    {
      id: 'hsp5', nombre: 'HUAMANLAZO MARIN RICHARD URBANO', rut: '43272375',
      empresa: 'AESA', cargo: 'TECNICO ELECTRICISTA',    area: 'AVANCES',
      turno: 'DIA/NOCHE', sexo: 'MASCULINO', hc: true, telefono: '', observaciones: '', activo: true,
    },
    {
      id: 'hsp6', nombre: 'ALCEDO ROBLES ISAIAS',           rut: '71228121',
      empresa: 'AESA', cargo: 'TECNICO MECANICO II',     area: 'AVANCES',
      turno: 'DIA/NOCHE', sexo: 'MASCULINO', hc: true, telefono: '', observaciones: '', activo: true,
    },
    {
      id: 'hsp7', nombre: 'DUEÑAS SANCHEZ CARLOS MANUEL',   rut: '46312995',
      empresa: 'AESA', cargo: 'MECANICO GENERAL II',     area: 'AVANCES',
      turno: 'DIA/NOCHE', sexo: 'MASCULINO', hc: true, telefono: '', observaciones: '', activo: true,
    },
    {
      id: 'hsp8', nombre: 'TOLEDO PAUKAI HIPOLITO',         rut: '45547097',
      empresa: 'AESA', cargo: 'MECANICO GENERAL II',     area: 'AVANCES',
      turno: 'DIA/NOCHE', sexo: 'MASCULINO', hc: true, telefono: '', observaciones: '', activo: true,
    },
    {
      id: 'hsp9', nombre: 'CUYUTUPAC PORRAS MOISES FERNANDO', rut: '47405308',
      empresa: 'AESA', cargo: 'TECNICO ELECTRICISTA I',  area: 'AVANCES',
      turno: 'DIA/NOCHE', sexo: 'MASCULINO', hc: true, telefono: '', observaciones: '', activo: true,
    },
    {
      id: 'hsp10', nombre: 'ROJAS CASTAÑEDA BERKELEY LEWIN', rut: '45767959',
      empresa: 'AESA', cargo: 'TECNICO ELECTRICISTA I',  area: 'AVANCES',
      turno: 'DIA/NOCHE', sexo: 'MASCULINO', hc: true, telefono: '', observaciones: '', activo: true,
    },
    {
      id: 'hsp11', nombre: 'SIMON VICENTE YACU EMOS',       rut: '45026356',
      empresa: 'AESA', cargo: 'TECNICO ELECTRICISTA I',  area: 'AVANCES',
      turno: 'DIA/NOCHE', sexo: 'MASCULINO', hc: true, telefono: '', observaciones: '', activo: true,
    },
    {
      id: 'hsp12', nombre: 'CORONEL TOLENTINO MOISES',      rut: '77093517',
      empresa: 'AESA', cargo: 'TECNICO ELECTRICISTA I',  area: 'AVANCES',
      turno: 'DIA/NOCHE', sexo: 'MASCULINO', hc: true, telefono: '', observaciones: '', activo: true,
    },
  ];

  // ========== ASIGNACIONES ==========
  const llegadaBase = new Date();
  llegadaBase.setDate(llegadaBase.getDate() - 5);
  const llegadaStr = llegadaBase.toISOString().split('T')[0];
  const salidaEst = new Date();
  salidaEst.setDate(salidaEst.getDate() + 9);
  const salidaEstStr = salidaEst.toISOString().split('T')[0];

  // Assign first 12 guests to T01 Piso 1 Hab 101 and 102 (6 beds each)
  const ocupaciones = [
    // Hab 101 T01: Guard A INF, Guard A SUP, Guard B INF, Guard B SUP, Guard C INF, Guard C SUP
    { bedCode: 'T01-101-A-INF', huespedId: 'hsp1'  },
    { bedCode: 'T01-101-A-SUP', huespedId: 'hsp2'  },
    { bedCode: 'T01-101-B-INF', huespedId: 'hsp3'  },
    { bedCode: 'T01-101-B-SUP', huespedId: 'hsp4'  },
    { bedCode: 'T01-101-C-INF', huespedId: 'hsp5'  },
    { bedCode: 'T01-101-C-SUP', huespedId: 'hsp6'  },
    // Hab 102 T01
    { bedCode: 'T01-102-A-INF', huespedId: 'hsp7'  },
    { bedCode: 'T01-102-A-SUP', huespedId: 'hsp8'  },
    { bedCode: 'T01-102-B-INF', huespedId: 'hsp9'  },
    { bedCode: 'T01-102-B-SUP', huespedId: 'hsp10' },
    { bedCode: 'T01-102-C-INF', huespedId: 'hsp11' },
    { bedCode: 'T01-102-C-SUP', huespedId: 'hsp12' },
  ];

  ocupaciones.forEach(({ bedCode, huespedId }) => {
    const bed = camas.find(b => b.codigo === bedCode);
    if (bed) {
      bed.estado = 'ocupada';
      bed.idHuespedActual = huespedId;
    }
  });

  // Mark hab 103 T01 guard A as reservada
  ['T01-103-A-INF', 'T01-103-A-SUP'].forEach(code => {
    const bed = camas.find(b => b.codigo === code);
    if (bed) bed.estado = 'reservada';
  });

  // Mark hab 203 T01 as mantenimiento
  ['T01-203-A-INF','T01-203-A-SUP','T01-203-B-INF','T01-203-B-SUP','T01-203-C-INF','T01-203-C-SUP'].forEach(code => {
    const bed = camas.find(b => b.codigo === code);
    if (bed) bed.estado = 'mantenimiento';
  });

  // Mark some beds as limpieza
  ['T01-104-A-INF','T01-104-A-SUP'].forEach(code => {
    const bed = camas.find(b => b.codigo === code);
    if (bed) bed.estado = 'limpieza';
  });

  // Update cuarto states
  cuartos.forEach(cuarto => {
    const camasCuarto = camas.filter(c => c.idCuarto === cuarto.id);
    const hasOcupada = camasCuarto.some(c => c.estado === 'ocupada');
    const hasMant = camasCuarto.every(c => c.estado === 'mantenimiento');
    const hasLimpieza = camasCuarto.some(c => c.estado === 'limpieza') && !hasOcupada;
    const hasReservada = camasCuarto.some(c => c.estado === 'reservada') && !hasOcupada;
    if (hasMant) cuarto.estado = 'mantenimiento';
    else if (hasOcupada) cuarto.estado = 'ocupado';
    else if (hasLimpieza) cuarto.estado = 'limpieza';
    else if (hasReservada) cuarto.estado = 'reservada';
    else cuarto.estado = 'libre';
  });

  const asignaciones = ocupaciones.map((ocp, i) => ({
    id: `asig${i + 1}`,
    idHuesped: ocp.huespedId,
    idCama: camas.find(b => b.codigo === ocp.bedCode)?.id,
    fechaLlegada: llegadaStr,
    fechaSalidaEstimada: salidaEstStr,
    fechaSalidaReal: null,
    estado: 'activa',
  }));

  // Reserva
  asignaciones.push({
    id: 'asig_res1',
    idHuesped: 'hsp1',
    idCama: camas.find(b => b.codigo === 'T01-103-A-INF')?.id,
    fechaLlegada: today,
    fechaSalidaEstimada: salidaEstStr,
    fechaSalidaReal: null,
    estado: 'reservada',
  });

  // ========== MANTENIMIENTO ==========
  const mantCuarto = cuartos.find(c => c.id === 'c_T01_203');
  const mantenimiento = [
    {
      id: 'mant1',
      idCuarto: mantCuarto?.id || 'c_T01_203',
      descripcion: 'Fuga de agua en baño compartido, humedad en paredes',
      prioridad: 'alta',
      estado: 'abierto',
      fecha: today,
    },
    {
      id: 'mant2',
      idCuarto: cuartos.find(c => c.id === 'c_T01_106')?.id || 'c_T01_106',
      descripcion: 'Ventana con sellado deficiente, entrada de frío',
      prioridad: 'media',
      estado: 'en_proceso',
      fecha: new Date(Date.now() - 2 * 86400000).toISOString().split('T')[0],
    },
  ];

  // ========== LOG AUDITORIA ==========
  const logAuditoria = [
    {
      id: 'log1',
      timestamp: new Date(Date.now() - 5 * 86400000).toISOString(),
      usuario: 'recepcion',
      accion: 'CHECK_IN',
      entidad: 'Asignacion',
      idAfectado: 'asig1',
      valorAnterior: null,
      valorNuevo: { huesped: 'MATAMOROS CASQUI JUAN DE DIOS', cama: 'T01-101-A-INF' },
    },
    {
      id: 'log2',
      timestamp: new Date(Date.now() - 5 * 86400000).toISOString(),
      usuario: 'recepcion',
      accion: 'CHECK_IN',
      entidad: 'Asignacion',
      idAfectado: 'asig2',
      valorAnterior: null,
      valorNuevo: { huesped: 'ESPINOZA BRAÑES JUAN CARLOS', cama: 'T01-101-A-SUP' },
    },
  ];

  return { hotels, pabellones, cuartos, camas, huespedes, asignaciones, usuarios, logAuditoria, mantenimiento };
}
