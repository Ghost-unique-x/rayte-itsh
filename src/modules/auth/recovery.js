import { escapeHtml, showToast } from '../../utils/ui.js';
import { renderAuthSplitLayout } from './authLayout.js';
import {
  clearRecoverySession,
  saveRecoveredPassword,
  startEmailOtpRecovery,
  verifyRecoveryOtpCode
} from './authService.js';

let otpCountdownInterval = null;

export function stopOtpCountdown() {
  if (otpCountdownInterval) {
    clearInterval(otpCountdownInterval);
    otpCountdownInterval = null;
  }
}

function formatCountdown(msRemaining) {
  const totalSec = Math.max(0, Math.floor(msRemaining / 1000));
  const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const secs = String(totalSec % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export function renderRecoveryView(container, callbacks = {}) {
  const { onBackToLogin, onRecovered } = callbacks;
  stopOtpCountdown();
  clearRecoverySession();

  renderAuthSplitLayout(container, {
    sectionId: 'view-recovery',
    panelTag: 'Recuperación OTP',
    panelTitle: 'Recupera tu usuario o contraseña',
    panelDescription: 'Verifica tu correo electrónico registrado para generar un código OTP de 6 dígitos con vigencia de 10 minutos y un máximo de 3 intentos.',
    highlights: [
      'Paso 1: Verificación de correo personal registrado',
      'Paso 2: Código OTP temporal (6 dígitos • 10 min • 3 intentos)',
      'Paso 3: Muestra tu matrícula y actualiza tu contraseña'
    ],
    formHtml: `
      <div class="space-y-5">
        <div class="flex items-center justify-between border-b border-slate-200 pb-3">
          <div>
            <h3 class="text-lg font-extrabold text-slate-900">¿Olvidaste tu usuario o contraseña?</h3>
            <p class="text-xs text-slate-500">Validación en 3 pasos mediante código OTP</p>
          </div>
          <button type="button" id="btn-recovery-back"
            class="text-xs font-semibold text-slate-600 hover:text-accent">
            ← Volver a Iniciar sesión
          </button>
        </div>

        <!-- Indicador de pasos -->
        <div class="grid grid-cols-3 gap-2 text-[11px] font-bold text-center">
          <div id="otp-pill-1" class="px-2 py-1.5 rounded-lg bg-blue-50 text-accent border border-blue-200">1. Correo</div>
          <div id="otp-pill-2" class="px-2 py-1.5 rounded-lg bg-slate-100 text-slate-500 border border-slate-200">2. Código OTP</div>
          <div id="otp-pill-3" class="px-2 py-1.5 rounded-lg bg-slate-100 text-slate-500 border border-slate-200">3. Nueva clave</div>
        </div>

        <!-- PASO 1: Solicitar correo electrónico registrado -->
        <div id="recovery-step-1" class="space-y-3.5">
          <div>
            <label for="rec-email" class="block text-xs font-semibold text-slate-700 mb-1">
              Correo electrónico personal registrado *
            </label>
            <input type="email" id="rec-email" required placeholder="Ej. correo@gmail.com"
              class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
          </div>
          <div id="rec-error-step1" class="hidden bg-red-50 border border-red-200 text-red-700 text-xs font-medium p-3 rounded-xl"></div>
          <button type="button" id="btn-send-otp"
            class="w-full py-3 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-sm transition-colors">
            Enviar código OTP al correo
          </button>
        </div>

        <!-- PASO 2: Validar OTP de 6 dígitos enviado por correo (10 min / 3 intentos) -->
        <div id="recovery-step-2" class="hidden space-y-4">
          <div class="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-1.5">
            <div class="flex items-center justify-between text-[11px] text-slate-500">
              <span class="font-bold uppercase tracking-wider">Código enviado por correo</span>
              <span>Vigencia restante: <strong id="otp-countdown" class="font-mono text-slate-900">10:00</strong></span>
            </div>
            <p id="rec-account-meta" class="text-xs text-slate-700 leading-relaxed"></p>
            <p class="text-[11px] text-slate-500">Si no aparece en Recibidos, revisa tu carpeta de Spam o Correo no deseado.</p>
          </div>

          <div class="space-y-2.5">
            <div class="flex items-center justify-between">
              <label for="rec-otp-input" class="block text-xs font-semibold text-slate-700">
                Ingresa los 6 dígitos del código OTP *
              </label>
              <span id="otp-attempts-label" class="text-[11px] font-semibold text-slate-500">
                Intentos disponibles: 3 de 3
              </span>
            </div>

            <div class="flex gap-2">
              <input type="text" id="rec-otp-input" inputmode="numeric" maxlength="6" placeholder="000000"
                class="flex-1 px-3.5 py-2.5 text-base font-mono tracking-[0.25em] text-center bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
              <button type="button" id="btn-validate-otp"
                class="px-4 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-xs transition-colors">
                Validar código
              </button>
            </div>

            <div id="rec-error-step2" class="hidden bg-red-50 border border-red-200 text-red-700 text-xs font-medium p-3 rounded-xl"></div>

            <div class="flex items-center justify-between pt-1">
              <button type="button" id="btn-otp-change-email"
                class="text-xs font-semibold text-slate-600 hover:text-accent">
                Cambiar correo
              </button>
              <button type="button" id="btn-otp-resend"
                class="text-xs font-semibold text-accent hover:underline">
                Reenviar código OTP
              </button>
            </div>
          </div>
        </div>

        <!-- PASO 3: Mostrar matrícula recuperada y definir nueva contraseña -->
        <div id="recovery-step-3" class="hidden space-y-4">
          <div class="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 space-y-1">
            <span class="text-[11px] font-bold uppercase text-emerald-700">✓ Código OTP verificado</span>
            <p class="text-xs text-slate-700">
              Tu matrícula / usuario registrado es:
              <strong id="rec-recovered-matricula" class="font-mono text-sm text-slate-900 bg-white px-2 py-0.5 rounded border border-emerald-200"></strong>
            </p>
          </div>

          <div class="space-y-3">
            <div>
              <label for="rec-new-password" class="block text-xs font-semibold text-slate-700 mb-1">Nueva contraseña *</label>
              <div class="relative">
                <input type="password" id="rec-new-password" minlength="6" placeholder="Mínimo 6 caracteres (permite símbolos)"
                  class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent pr-16" />
                <button type="button" id="btn-toggle-rec-pass"
                  class="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-slate-500 hover:text-accent px-1.5 py-1">
                  Ver
                </button>
              </div>
            </div>

            <div>
              <label for="rec-confirm-password" class="block text-xs font-semibold text-slate-700 mb-1">Confirmar contraseña *</label>
              <input type="password" id="rec-confirm-password" minlength="6" placeholder="Repite la nueva contraseña"
                class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
            </div>

            <div id="rec-error-save" class="hidden bg-red-50 border border-red-200 text-red-700 text-xs font-medium p-3 rounded-xl"></div>

            <button type="button" id="btn-save-new-password"
              class="w-full py-3 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-sm transition-colors">
              Guardar contraseña
            </button>
          </div>
        </div>
      </div>
    `
  });

  function highlightStep(step) {
    const activeCls = 'px-2 py-1.5 rounded-lg bg-blue-50 text-accent border border-blue-200';
    const doneCls = 'px-2 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200';
    const idleCls = 'px-2 py-1.5 rounded-lg bg-slate-100 text-slate-500 border border-slate-200';

    const p1 = document.getElementById('otp-pill-1');
    const p2 = document.getElementById('otp-pill-2');
    const p3 = document.getElementById('otp-pill-3');

    if (p1) p1.className = step > 1 ? doneCls : activeCls;
    if (p2) p2.className = step === 2 ? activeCls : step > 2 ? doneCls : idleCls;
    if (p3) p3.className = step === 3 ? activeCls : idleCls;
  }

  function startCountdownUi(expiresAt) {
    stopOtpCountdown();
    const timerEl = document.getElementById('otp-countdown');

    const tick = () => {
      if (!document.getElementById('recovery-step-2')) {
        stopOtpCountdown();
        return;
      }
      const left = expiresAt - Date.now();
      if (timerEl) timerEl.textContent = formatCountdown(left);
      if (left <= 0) {
        stopOtpCountdown();
        const err2 = document.getElementById('rec-error-step2');
        if (err2) {
          err2.textContent = 'El código OTP expiró. Solicita uno nuevo.';
          err2.classList.remove('hidden');
        }
        const validateBtn = document.getElementById('btn-validate-otp');
        if (validateBtn) validateBtn.disabled = true;
      }
    };

    tick();
    otpCountdownInterval = setInterval(tick, 1000);
  }

  async function requestNewOtpForEmail(emailVal) {
    const err1 = document.getElementById('rec-error-step1');
    const sendBtn = document.getElementById('btn-send-otp');

    if (sendBtn) {
      sendBtn.disabled = true;
      sendBtn.textContent = 'Enviando código al correo...';
    }

    const res = await startEmailOtpRecovery(emailVal);

    if (sendBtn) {
      sendBtn.disabled = false;
      sendBtn.textContent = 'Enviar código OTP al correo';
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
    document.getElementById('recovery-step-3')?.classList.add('hidden');
    highlightStep(2);

    const meta = document.getElementById('rec-account-meta');
    const attemptsLabel = document.getElementById('otp-attempts-label');
    const otpInput = document.getElementById('rec-otp-input');
    const validateBtn = document.getElementById('btn-validate-otp');
    const err2 = document.getElementById('rec-error-step2');

    if (meta) {
      meta.innerHTML = `Enviamos un código de 6 dígitos a <strong>${escapeHtml(res.session.maskedEmail)}</strong>. Ingrésalo aquí para continuar.`;
    }
    if (attemptsLabel) attemptsLabel.textContent = 'Intentos disponibles: 3 de 3';
    if (otpInput) {
      otpInput.value = '';
      otpInput.disabled = false;
      otpInput.focus();
    }
    if (validateBtn) validateBtn.disabled = false;
    err2?.classList.add('hidden');
    showToast('Código OTP enviado a tu correo.');

    startCountdownUi(res.session.expiresAt);
  }

  document.getElementById('btn-recovery-back')?.addEventListener('click', () => {
    stopOtpCountdown();
    clearRecoverySession();
    onBackToLogin?.();
  });

  document.getElementById('btn-send-otp')?.addEventListener('click', () => {
    const emailInput = document.getElementById('rec-email')?.value || '';
    requestNewOtpForEmail(emailInput);
  });

  document.getElementById('btn-otp-resend')?.addEventListener('click', () => {
    const emailInput = document.getElementById('rec-email')?.value || '';
    requestNewOtpForEmail(emailInput);
  });

  document.getElementById('btn-otp-change-email')?.addEventListener('click', () => {
    stopOtpCountdown();
    clearRecoverySession();
    document.getElementById('recovery-step-2')?.classList.add('hidden');
    document.getElementById('recovery-step-1')?.classList.remove('hidden');
    highlightStep(1);
    document.getElementById('rec-email')?.focus();
  });

  document.getElementById('btn-validate-otp')?.addEventListener('click', async () => {
    const otpInput = document.getElementById('rec-otp-input')?.value || '';
    const err2 = document.getElementById('rec-error-step2');
    const attemptsLabel = document.getElementById('otp-attempts-label');
    const validateBtn = document.getElementById('btn-validate-otp');

    if (validateBtn) {
      validateBtn.disabled = true;
      validateBtn.textContent = 'Validando...';
    }

    const res = await verifyRecoveryOtpCode(otpInput);

    if (validateBtn) {
      validateBtn.disabled = false;
      validateBtn.textContent = 'Validar código';
    }

    if (!res.ok) {
      if (attemptsLabel && typeof res.remainingAttempts === 'number') {
        attemptsLabel.textContent = `Intentos disponibles: ${res.remainingAttempts} de 3`;
      }
      if (err2) {
        err2.textContent = res.error;
        err2.classList.remove('hidden');
      }
      if (res.locked || res.expired) {
        stopOtpCountdown();
        if (validateBtn) validateBtn.disabled = true;
      }
      return;
    }

    stopOtpCountdown();
    err2?.classList.add('hidden');
    document.getElementById('recovery-step-2')?.classList.add('hidden');
    document.getElementById('recovery-step-3')?.classList.remove('hidden');
    highlightStep(3);

    const matEl = document.getElementById('rec-recovered-matricula');
    if (matEl) matEl.textContent = res.matricula || res.email;
    document.getElementById('rec-new-password')?.focus();
  });

  document.getElementById('btn-toggle-rec-pass')?.addEventListener('click', () => {
    const p1 = document.getElementById('rec-new-password');
    const p2 = document.getElementById('rec-confirm-password');
    const toggleBtn = document.getElementById('btn-toggle-rec-pass');
    if (!p1) return;
    const toText = p1.type === 'password';
    p1.type = toText ? 'text' : 'password';
    if (p2) p2.type = toText ? 'text' : 'password';
    if (toggleBtn) toggleBtn.textContent = toText ? 'Ocultar' : 'Ver';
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
      btn.textContent = 'Guardar contraseña';
    }

    if (!res.ok) {
      if (errSave) {
        errSave.textContent = res.error;
        errSave.classList.remove('hidden');
      }
      return;
    }

    showToast('Contraseña actualizada. Inicia sesión con tu nueva clave.');
    onRecovered?.(res.identifier);
  });
}
