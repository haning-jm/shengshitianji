type ToastType = 'success' | 'error' | 'info';

const TOAST_STYLES: Record<ToastType, string> = {
  success: 'bg-zw-success/90 border-zw-success',
  error: 'bg-zw-danger/90 border-zw-danger',
  info: 'bg-zw-info/90 border-zw-info',
};

function ensureContainer(): HTMLElement {
  let el = document.getElementById('toast-container');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast-container';
    el.style.cssText = 'position:fixed;bottom:1.5rem;right:1.5rem;z-index:99999;display:flex;flex-direction:column;gap:0.5rem;pointer-events:none;';
    document.body.appendChild(el);
  }
  return el;
}

export function toast(message: string, type: ToastType = 'info'): void {
  const container = ensureContainer();
  const el = document.createElement('div');
  el.style.cssText = 'pointer-events:auto;padding:0.625rem 1rem;border-radius:0.5rem;border:1px solid;color:white;font-size:0.8125rem;max-width:20rem;box-shadow:0 4px 12px var(--zw-shadow-toast);opacity:0;transition:opacity 0.2s ease;';
  el.className = TOAST_STYLES[type];
  el.textContent = message;
  container.appendChild(el);
  requestAnimationFrame(() => { el.style.opacity = '1'; });
  setTimeout(() => {
    el.style.opacity = '0';
    setTimeout(() => el.remove(), 200);
  }, 3000);
}
