/**
 * Utilidades de interfaz reutilizables (toast, modales, sanitización HTML y rutas).
 */

let toastTimer = null;

export function showToast(message) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.add('hidden');
  }, 3500);
}

export function mountModal(modalId, overlayClass, innerHtml) {
  const existing = document.getElementById(modalId);
  if (existing) existing.remove();

  const wrapper = document.createElement('div');
  wrapper.id = modalId;
  wrapper.className = overlayClass;
  wrapper.innerHTML = innerHtml;

  (document.getElementById('modals-root') || document.body).appendChild(wrapper);
  return wrapper;
}

export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function safeImageUrl(path) {
  if (!path) return '';
  if (path.startsWith('data:') || path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  return encodeURI(path);
}

export function toggleHeaderSessionControls(isAuthenticated) {
  const headerActions = document.getElementById('header-actions');
  if (!headerActions) return;
  if (isAuthenticated) {
    headerActions.classList.remove('hidden');
    headerActions.classList.add('flex');
  } else {
    headerActions.classList.add('hidden');
    headerActions.classList.remove('flex');
  }
}
