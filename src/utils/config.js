const CAMAROTES_KEY = 'mining-camarotes-por-habitacion';

export function getCamarotesDefault() {
  return parseInt(localStorage.getItem(CAMAROTES_KEY) || '2', 10);
}

export function setCamarotesDefault(n) {
  localStorage.setItem(CAMAROTES_KEY, String(Math.max(1, Math.min(10, n))));
}
