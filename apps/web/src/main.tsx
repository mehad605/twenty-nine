import { render } from 'preact';
import { App } from './App.js';
import './styles.css';

// Capacitor Android bundles all assets locally in the APK; a PWA Service Worker inside
// Android WebView caches old versions across APK updates, so always unregister it on native.
const isNativeCapacitor = Boolean(
  typeof window !== 'undefined' &&
    (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.()
);

if (typeof document !== 'undefined') {
  document.documentElement.dataset.platform = isNativeCapacitor ? 'android' : 'web';
}

if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  if (isNativeCapacitor) {
    void navigator.serviceWorker.getRegistrations().then(async (regs) => {
      if (regs.length === 0) return;
      await Promise.all(regs.map((r) => r.unregister()));
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      window.location.reload();
    });
  } else {
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloading) return;
      reloading = true;
      window.location.reload();
    });
    window.addEventListener('load', () => {
      void navigator.serviceWorker
        .register('./sw.js', { scope: './' })
        .then((reg) => {
          void reg.update();
          document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') {
              void reg.update();
            }
          });
        })
        .catch(() => {});
    });
  }
}

render(<App />, document.getElementById('app')!);

const bootSplash = typeof document !== 'undefined' ? document.getElementById('boot-splash') : null;
if (bootSplash) {
  requestAnimationFrame(() => {
    bootSplash.classList.add('is-hidden');
    window.setTimeout(() => bootSplash.remove(), 280);
  });
}
