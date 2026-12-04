import { showToast } from '../../utils/ui.js';
import { renderAuthSplitLayout } from './authLayout.js';
import { loginWithCredentials } from './authService.js';

export function renderLoginView(container, callbacks = {}, prefillIdentifier = '') {
  const { onGoToRegister, onGoToRecovery, onLoginSuccess } = callbacks;

  renderAuthSplitLayout(container, {
    sectionId: 'view-login',
    panelTag: 'Acceso Universitario • Fase 1',
    panelTitle: 'Inicia sesión en Rayte ITSH',
    panelDescription: 'Ingresa con tu número de control, número personal o correo electrónico registrado para acceder a tu panel de Pasajero o Conductor.',
    highlights: [
      'Detección automática de rol desde Supabase',
      'Registro exclusivo para Pasajeros y Conductores',
      'Recuperación de contraseña validada por folio'
    ],
    formHtml: `
      <div class="space-y-5">
        <div class="border-b border-slate-200 pb-3">
          <h3 class="text-lg sm:text-xl font-extrabold text-slate-900">Iniciar sesión</h3>
          <p class="text-xs text-slate-500 mt-0.5">Accede con tus credenciales registradas</p>
        </div>

        <form id="login-form" class="space-y-4">
          <div>
            <label for="login-id" class="block text-xs font-semibold text-slate-700 mb-1.5">
              Número de control, personal o correo *
            </label>
            <input type="text" id="login-id" required placeholder="Ej. 23010456 o correo@dominio.com"
              value="${prefillIdentifier ? prefillIdentifier.replace(/"/g, '&quot;') : ''}"
              class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
          </div>

          <div>
            <label for="login-password" class="block text-xs font-semibold text-slate-700 mb-1.5">
              Contraseña *
            </label>
            <div class="relative">
              <input type="password" id="login-password" required placeholder="••••••••"
                class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent pr-11" />
              <button type="button" id="btn-toggle-login-pass" aria-label="Mostrar u ocultar contraseña"
                class="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1">
                <svg id="login-eye-icon" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round"
                    d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                  <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </button>
            </div>
          </div>

          <div id="login-error"
            class="hidden bg-red-50 border border-red-200 text-red-700 text-xs font-medium p-3 rounded-xl"></div>

          <button type="submit" id="btn-login-submit"
            class="w-full py-3 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-sm transition-colors">
            Entrar
          </button>
        </form>

        <div class="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <button type="button" id="btn-go-register"
            class="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:border-accent text-slate-800 hover:text-accent text-xs font-bold transition-colors">
            Crear cuenta
          </button>
          <button type="button" id="btn-go-recovery"
            class="text-xs font-semibold text-accent hover:text-accent-hover hover:underline text-left sm:text-right">
            ¿Olvidaste tu contraseña?
          </button>
        </div>
      </div>
    `
  });

  document.getElementById('btn-toggle-login-pass')?.addEventListener('click', () => {
    const passInput = document.getElementById('login-password');
    const eyeIcon = document.getElementById('login-eye-icon');
    if (!passInput) return;
    const isPassword = passInput.type === 'password';
    passInput.type = isPassword ? 'text' : 'password';
    if (eyeIcon) {
      eyeIcon.innerHTML = isPassword
        ? '<path stroke-linecap="round" stroke-linejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88"/>'
        : '<path stroke-linecap="round" stroke-linejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"/><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>';
    }
  });

  document.getElementById('btn-go-register')?.addEventListener('click', () => onGoToRegister?.());
  document.getElementById('btn-go-recovery')?.addEventListener('click', () => onGoToRecovery?.());

  document.getElementById('login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const idVal = document.getElementById('login-id')?.value || '';
    const passVal = document.getElementById('login-password')?.value || '';
    const errEl = document.getElementById('login-error');
    const submitBtn = document.getElementById('btn-login-submit');

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Validando...';
    }

    const res = await loginWithCredentials(idVal, passVal);

    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Entrar';
    }

    if (!res.ok) {
      if (errEl) {
        errEl.textContent = res.error;
        errEl.classList.remove('hidden');
      }
      return;
    }

    errEl?.classList.add('hidden');
    showToast(`Bienvenido, ${res.user.name.split(' ')[0]}`);
    onLoginSuccess?.(res.user);
  });
}
