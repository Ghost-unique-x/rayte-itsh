import { escapeHtml, showToast } from '../../utils/ui.js';
import { renderAuthSplitLayout } from './authLayout.js';
import {
  clearRecoverySession,
  generateRecoveryFolio,
  saveRecoveredPassword,
  verifyRecoveryFolio
} from './authService.js';

export function renderRecoveryView(container, callbacks = {}) {
  const { onBackToLogin, onRecovered } = callbacks;
  clearRecoverySession();

  renderAuthSplitLayout(container, {
    sectionId: 'view-recovery',
    panelTag: 'Recuperación de Contraseña',
    panelTitle: 'Restablece tu acceso por folio',
    panelDescription: 'Verifica tu correo electrónico registrado para generar un folio único y desbloquear el cambio de contraseña en este mismo módulo.',
    highlights: [
      'Paso 1: Verificación de correo registrado en Supabase',
      'Paso 2: Validación de folio único de recuperación',
      'Actualización directa de contraseña al guardar'
    ],
    formHtml: `
      <div class="space-y-5">
        <div class="flex items-center justify-between border-b border-slate-200 pb-3">
          <div>
            <h3 class="text-lg font-extrabold text-slate-900">¿Olvidaste tu contraseña?</h3>
            <p class="text-xs text-slate-500">Sigue los 2 pasos para actualizar tu clave</p>
          </div>
          <button type="button" id="btn-recovery-back"
            class="text-xs font-semibold text-slate-600 hover:text-accent">
            ← Volver a Iniciar sesión
          </button>
        </div>

        <!-- PASO 1: Correo electrónico registrado -->
        <div id="recovery-step-1" class="space-y-3.5">
          <div>
            <label for="rec-email" class="block text-xs font-semibold text-slate-700 mb-1">
              Paso 1: Correo electrónico personal registrado *
            </label>
            <input type="email" id="rec-email" required placeholder="Ej. correo@gmail.com"
              class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
          </div>
          <div id="rec-error-step1" class="hidden bg-red-50 border border-red-200 text-red-700 text-xs font-medium p-3 rounded-xl"></div>
          <button type="button" id="btn-generate-folio"
            class="w-full py-3 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-sm transition-colors">
            Verificar correo y generar folio
          </button>
        </div>

        <!-- PASO 2: Validar folio y liberar campos de nueva contraseña -->
        <div id="recovery-step-2" class="hidden space-y-4">
          <div class="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-1 text-center">
            <span class="text-[10px] uppercase font-bold text-slate-500">Folio generado para tu cuenta</span>
            <p id="rec-folio-preview" class="font-mono text-lg font-extrabold text-accent tracking-wider"></p>
            <p id="rec-account-meta" class="text-[11px] text-slate-500"></p>
          </div>

          <div id="rec-folio-box" class="space-y-2.5">
            <label for="rec-folio-input" class="block text-xs font-semibold text-slate-700">
              Paso 2: Ingresa el folio generado *
            </label>
            <div class="flex gap-2">
              <input type="text" id="rec-folio-input" placeholder="RYT-XXXXXX"
                class="flex-1 px-3.5 py-2.5 text-sm font-mono uppercase bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
              <button type="button" id="btn-validate-folio"
                class="px-4 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-xs transition-colors">
                Validar folio
              </button>
            </div>
            <div id="rec-error-step2" class="hidden bg-red-50 border border-red-200 text-red-700 text-xs font-medium p-3 rounded-xl"></div>
          </div>

          <!-- Campos liberados únicamente si el folio concuerda -->
          <div id="rec-password-unlock" class="hidden space-y-3.5 pt-3 border-t border-slate-200">
            <div class="bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold p-2.5 rounded-xl">
              ✓ Folio verificado. Ya puedes definir tu nueva contraseña.
            </div>

            <div>
              <label for="rec-new-password" class="block text-xs font-semibold text-slate-700 mb-1">Nueva contraseña *</label>
              <input type="password" id="rec-new-password" minlength="6" placeholder="Mínimo 6 caracteres"
                class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
            </div>

            <div>
              <label for="rec-confirm-password" class="block text-xs font-semibold text-slate-700 mb-1">Confirmar contraseña *</label>
              <input type="password" id="rec-confirm-password" minlength="6" placeholder="Repite la nueva contraseña"
                class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
            </div>

            <div id="rec-error-save" class="hidden bg-red-50 border border-red-200 text-red-700 text-xs font-medium p-3 rounded-xl"></div>

            <button type="button" id="btn-save-new-password"
              class="w-full py-3 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-sm transition-colors">
              Guardar
            </button>
          </div>
        </div>
      </div>
    `
  });

  document.getElementById('btn-recovery-back')?.addEventListener('click', () => {
    clearRecoverySession();
    onBackToLogin?.();
  });

  document.getElementById('btn-generate-folio')?.addEventListener('click', async () => {
    const emailInput = document.getElementById('rec-email')?.value || '';
    const err1 = document.getElementById('rec-error-step1');
    const btn = document.getElementById('btn-generate-folio');

    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Verificando en Supabase...';
    }

    const res = await generateRecoveryFolio(emailInput);

    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Verificar correo y generar folio';
    }

    if (!res.ok) {
      if (err1) {
        err1.textContent = res.error;
        err1.classList.remove('hidden');
      }
      return;
    }

    err1?.classList.add('hidden');
    document.getElementById('recovery-step-1')?.classList.add('hidden');
    document.getElementById('recovery-step-2')?.classList.remove('hidden');

    const preview = document.getElementById('rec-folio-preview');
    const meta = document.getElementById('rec-account-meta');
    if (preview) preview.textContent = res.session.folio;
    if (meta) meta.innerHTML = `${escapeHtml(res.session.name)} (${escapeHtml(res.session.email)})`;

    document.getElementById('rec-folio-input')?.focus();
  });

  document.getElementById('btn-validate-folio')?.addEventListener('click', () => {
    const folioInput = document.getElementById('rec-folio-input')?.value || '';
    const err2 = document.getElementById('rec-error-step2');
    const res = verifyRecoveryFolio(folioInput);

    if (!res.ok) {
      if (err2) {
        err2.textContent = res.error;
        err2.classList.remove('hidden');
      }
      return;
    }

    err2?.classList.add('hidden');
    document.getElementById('rec-folio-box')?.classList.add('hidden');
    document.getElementById('rec-password-unlock')?.classList.remove('hidden');
    document.getElementById('rec-new-password')?.focus();
  });

  document.getElementById('btn-save-new-password')?.addEventListener('click', async () => {
    const p1 = document.getElementById('rec-new-password')?.value || '';
    const p2 = document.getElementById('rec-confirm-password')?.value || '';
    const errSave = document.getElementById('rec-error-save');
    const btn = document.getElementById('btn-save-new-password');

    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Guardando...';
    }

    const res = await saveRecoveredPassword(p1, p2);

    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Guardar';
    }

    if (!res.ok) {
      if (errSave) {
        errSave.textContent = res.error;
        errSave.classList.remove('hidden');
      }
      return;
    }

    showToast('Contraseña actualizada en Supabase.');
    onRecovered?.(res.identifier);
  });
}
