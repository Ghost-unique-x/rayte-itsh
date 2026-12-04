import { showToast } from '../../utils/ui.js';
import { getAdminSession, loginAdminWithCredentials } from '../auth/index.js';

export function renderAdminLoginView(container, callbacks = {}) {
  const existing = getAdminSession();
  if (existing) {
    callbacks.onAdminAuthenticated?.(existing);
    return;
  }

  container.innerHTML = `
    <section id="view-admin-login" class="flex-1 p-4 sm:p-8 flex items-center justify-center view-fade">
      <div class="w-full max-w-md bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div class="bg-slate-900 text-white p-5 border-b border-slate-800 flex items-center justify-between">
          <div>
            <span class="text-[10px] uppercase tracking-widest font-bold text-red-400">Acceso Restringido</span>
            <h2 class="text-lg font-extrabold mt-0.5">Inicio de Sesión Administrativo</h2>
          </div>
          <button type="button" id="btn-admin-login-back"
            class="text-xs font-semibold text-slate-300 hover:text-white">
            ← Volver
          </button>
        </div>

        <form id="admin-login-form" class="p-6 space-y-4">
          <p class="text-xs text-slate-600 leading-relaxed">
            Ingresa tus credenciales autorizadas para consultar el estatus de Supabase, gestionar usuarios y ver el mapa de calor.
          </p>

          <div>
            <label for="admin-user-input" class="block text-xs font-semibold text-slate-700 mb-1">Usuario administrativo *</label>
            <input type="text" id="admin-user-input" required placeholder="admin_..."
              class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
          </div>

          <div>
            <label for="admin-pass-input" class="block text-xs font-semibold text-slate-700 mb-1">Contraseña *</label>
            <input type="password" id="admin-pass-input" required placeholder="••••••••"
              class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
          </div>

          <div id="admin-login-error"
            class="hidden bg-red-50 border border-red-200 text-red-700 text-xs font-medium p-3 rounded-xl"></div>

          <button type="submit" id="btn-admin-login-submit"
            class="w-full py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm transition-colors">
            Entrar como Administrador
          </button>
        </form>
      </div>
    </section>
  `;

  document.getElementById('btn-admin-login-back')?.addEventListener('click', () => callbacks.onBack?.());

  document.getElementById('admin-login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const userVal = document.getElementById('admin-user-input')?.value || '';
    const passVal = document.getElementById('admin-pass-input')?.value || '';
    const errEl = document.getElementById('admin-login-error');
    const submitBtn = document.getElementById('btn-admin-login-submit');

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Verificando...';
    }

    const res = await loginAdminWithCredentials(userVal, passVal);

    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Entrar como Administrador';
    }

    if (!res.ok) {
      if (errEl) {
        errEl.textContent = res.error;
        errEl.classList.remove('hidden');
      }
      return;
    }

    errEl?.classList.add('hidden');
    showToast(`Acceso autorizado: ${res.admin.title}`);
    callbacks.onAdminAuthenticated?.(res.admin);
  });

  document.getElementById('admin-user-input')?.focus();
}
