/**
 * Bed code format: {PabellonCodigo}-{HabitacionNum}-{Guard}-{INF|SUP}
 * Example: T01-101-A-INF
 * HabitacionNum = piso * 100 + cuartoNum (e.g., floor 1, room 3 → 103)
 */

export function generateBedCode(pabellonCodigo, piso, cuartoNum, guard, nivel) {
  const habitacion = piso * 100 + cuartoNum;
  return `${pabellonCodigo}-${habitacion}-${guard}-${nivel}`;
}

export function parseBedCode(code) {
  if (!code) return null;
  const parts = code.split('-');
  if (parts.length < 4) return null;
  const habitacion = parseInt(parts[1], 10);
  return {
    pabellon: parts[0],
    habitacion,
    piso: Math.floor(habitacion / 100),
    cuarto: habitacion % 100,
    guard: parts[2],
    nivel: parts[3],
  };
}

export function getBedLabel(nivel) {
  return nivel === 'INF' ? 'Inferior' : 'Superior';
}

export function getFullBedDescription(code) {
  const parsed = parseBedCode(code);
  if (!parsed) return code;
  return `Hab. ${parsed.habitacion} — Guard ${parsed.guard} — Cama ${getBedLabel(parsed.nivel)}`;
}
