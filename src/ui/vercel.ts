import { inject, pageview } from '@vercel/analytics';
import { Medidor } from './medicion.js';

declare const __OBSERVABILIDAD__: string;
const NO_CONTAR = 'san-nunca:no-contar';

/** Con «?no-contar» este navegador queda fuera de la medición, para que quien lo hizo no se cuente. */
function excluido(): boolean {
  const n = navigator as Navigator & { globalPrivacyControl?: boolean };
  if (n.globalPrivacyControl || n.doNotTrack === '1' || n.webdriver) return true;
  try {
    if (new URLSearchParams(location.search).has('no-contar')) localStorage.setItem(NO_CONTAR, '1');
    return localStorage.getItem(NO_CONTAR) === '1';
  } catch { return false; }
}

export function medir(): void {
  if (!import.meta.env.PROD || location.hostname === 'localhost' || excluido()) return;
  inject({
    mode: 'production',
    disableAutoTrack: true,
    // Ni el momento que se repite ni el vecino que se sigue salen del navegador.
    beforeSend: (e) => ({ ...e, url: e.url.split(/[?#]/)[0]! }),
  }, __OBSERVABILIDAD__);
  let caja: Pick<Storage, 'getItem' | 'setItem'>;
  try { caja = localStorage; } catch { caja = { getItem: () => null, setItem: () => {} }; }
  const m = new Medidor((etiqueta) => pageview({ route: etiqueta, path: etiqueta }), caja, Date.now());
  setInterval(() => m.latido(Date.now(), !document.hidden), 1000);
  addEventListener('pagehide', () => m.guardar());
}
