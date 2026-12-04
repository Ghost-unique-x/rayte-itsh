/**
 * Utilidades de interfaz reutilizables (toast, modales, sanitización HTML y header).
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

export function toggleHeaderSessionControls(isAuthenticated, userLabel = '') {
  const controls = document.getElementById('header-session-controls');
  const pill = document.getElementById('header-user-pill');
  if (!controls) return;

  if (isAuthenticated) {
    controls.classList.remove('hidden');
    controls.classList.add('flex');
    if (pill) {
      pill.textContent = userLabel;
      pill.classList.toggle('hidden', !userLabel);
      if (userLabel) pill.classList.add('sm:inline-flex');
    }
  } else {
    controls.classList.add('hidden');
    controls.classList.remove('flex');
    if (pill) pill.textContent = '';
  }
}
