// ID unik untuk entitas baru. Menggantikan Date.now().slice(-4) yang mudah bentrok.
export function newId(prefix) {
  const random = typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID().replace(/-/g, '').slice(0, 8)
    : Math.random().toString(36).slice(2, 10).padEnd(8, '0');
  return `${prefix}-${random.toUpperCase()}`;
}
