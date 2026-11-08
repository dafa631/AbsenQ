import { useEffect } from 'react';
import { saveDataKey } from '../services/api';

// Menyimpan nilai ke cache localStorage dan menyinkronkannya ke server.
// Sinkronisasi ke server baru aktif (`enabled`) setelah data awal dari server berhasil dimuat,
// supaya cache lama di browser tidak menimpa data server.
export function useServerSync(key, value, enabled) {
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value));
    if (enabled) saveDataKey(key, value);
  }, [key, value, enabled]);
}
