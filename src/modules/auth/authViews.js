import { CAREERS, MUNICIPALITIES } from '../../config/constants.js';
import { compressImageFile } from '../../services/supabase.js';
import { escapeHtml, mountModal, showToast } from '../../utils/ui.js';
import {
  clearOtpSession,
  getActiveOtpSession,
  getAdminSession,
  loginAdminWithCredentials,
  loginWithCredentials,
  registerNewUser,
  requestOtpByEmail,
  resetPasswordWithOtp,
  verifyOtpAttempt
} from './authService.js';

let otpCountdownTimer = null;

function stopOtpTimer() {
  if (otpCountdownTimer) {
    clearInterval(otpCountdownTimer);
    otpCountdownTimer = null;
  }
}

export function renderLoginView(container, callbacks = {}) {
  const { onBackToLanding, onGoToRegister, onLoginSuccess, onOpenAdminLogin } = callbacks;

  container.innerHTML = `
    <section id="view-login" class="flex-1 p-5 sm:p-8 flex flex-col justify-between view-fade max-w-xl mx-auto w-full">
      <div>
        <button type="button" id="btn-login-back"
          class="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-600 hover:text-accent mb-6 transition-colors">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
          </svg>
          Volver a la portada
        </button>

        <div class="bg-white rounded-2xl p-6 border border-slate-200 mb-5">
          <span class="text-[11px] font-bold uppercase tracking-wider text-accent">Acceso Institucional</span>
          <h2 class="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">Iniciar sesión en Rayte ITSH</h2>
          <p class="text-xs sm:text-sm text-slate-600 mt-1">
            Ingresa con tu matrícula, correo electrónico o nombre registrado.
          </p>
        </div>

        <form id="login-form" class="space-y-4 bg-white p-6 rounded-2xl border border-slate-200">
          <div>
            <label for="login-id" class="block text-xs sm:text-sm font-semibold text-slate-700 mb-1.5">
              Matrícula, correo o nombre registrado *
            </label>
            <input type="text" id="login-id" required placeholder="Ej. 23010456 o tu correo"
              class="w-full px-4 py-3 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition" />
          </div>

          <div>
            <label for="login-password" class="block text-xs sm:text-sm font-semibold text-slate-700 mb-1.5">
              Contraseña *
            </label>
            <div class="relative">
              <input type="password" id="login-password" required placeholder="••••••••"
                class="w-full px-4 py-3 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition pr-12" />
              <button type="button" id="btn-toggle-password" aria-label="Mostrar u ocultar contraseña"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1.5 transition-colors">
                <svg id="eye-icon" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round"
                    d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                  <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </button>
            </div>
          </div>

          <div class="flex justify-end">
            <button type="button" id="btn-open-forgot"
              class="text-xs font-semibold text-accent hover:text-accent-hover hover:underline transition-colors">
              ¿Olvidaste tu usuario o contraseña?
            </button>
          </div>

          <div id="login-error"
            class="hidden bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-medium p-3 rounded-xl"></div>

          <button type="submit" id="btn-login-submit"
            class="w-full py-3.5 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-sm sm:text-base transition-colors">
            Entrar a mi panel
          </button>
        </form>

        <div class="pt-6 text-center space-y-2">
          <p class="text-xs sm:text-sm text-slate-600">¿Aún no tienes cuenta en Rayte ITSH?</p>
          <button type="button" id="btn-go-register"
            class="py-2.5 px-5 rounded-xl border border-slate-300 bg-white hover:border-accent text-slate-800 hover:text-accent font-semibold text-xs sm:text-sm transition-colors">
            Crear una cuenta nueva
          </button>
        </div>
      </div>

      <footer class="text-center text-xs text-slate-400 pt-8 pb-3 flex items-center justify-center gap-2">
        <span>Rayte ITSH • Instituto Tecnológico Superior de Huatusco</span>
        <button type="button" id="btn-login-admin" title="Acceso Administrativo"
          class="text-slate-400 hover:text-accent transition-colors p-1">
          🔒
        </button>
      </footer>
    </section>
  `;

  document.getElementById('btn-login-back')?.addEventListener('click', () => onBackToLanding?.());
  document.getElementById('btn-go-register')?.addEventListener('click', () => onGoToRegister?.());
  document.getElementById('btn-open-forgot')?.addEventListener('click', () => {
    openForgotPasswordModal({
      onRecovered: (matricula) => {
        renderLoginView(container, callbacks);
        const input = document.getElementById('login-id');
        if (input && matricula) input.value = matricula;
      }
    });
  });
  document.getElementById('btn-login-admin')?.addEventListener('click', () => onOpenAdminLogin?.());

  document.getElementById('btn-toggle-password')?.addEventListener('click', () => {
    const passInput = document.getElementById('login-password');
    const eyeIcon = document.getElementById('eye-icon');
    if (!passInput) return;
    const isPassword = passInput.type === 'password';
    passInput.type = isPassword ? 'text' : 'password';
    if (eyeIcon) {
      eyeIcon.innerHTML = isPassword
        ? '<path stroke-linecap="round" stroke-linejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88"/>'
        : '<path stroke-linecap="round" stroke-linejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"/><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>';
    }
  });

  document.getElementById('login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const idValue = document.getElementById('login-id')?.value || '';
    const passValue = document.getElementById('login-password')?.value || '';
    const errEl = document.getElementById('login-error');
    const submitBtn = document.getElementById('btn-login-submit');

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Verificando credenciales...';
    }

    const result = await loginWithCredentials(idValue, passValue);

    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Entrar a mi panel';
    }

    if (!result.ok) {
      if (errEl) {
        errEl.textContent = result.error;
        errEl.classList.remove('hidden');
      }
      return;
    }

    errEl?.classList.add('hidden');
    showToast(`Bienvenido, ${result.user.name.split(' ')[0]}`);
    onLoginSuccess?.(result.user);
  });
}

export function renderRegisterView(container, callbacks = {}) {
  const { onBackToLanding, onGoToLogin, onRegisterSuccess } = callbacks;

  const selectedFiles = { face: null, idcard: null, license: null };
  const compressedPreviews = { face: '', idcard: '', license: '' };

  container.innerHTML = `
    <section id="view-register" class="flex-1 p-5 sm:p-8 flex flex-col justify-between view-fade max-w-2xl mx-auto w-full">
      <div class="space-y-5">
        <button type="button" id="btn-register-back"
          class="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-600 hover:text-accent transition-colors">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
          </svg>
          Volver a la portada
        </button>

        <div class="bg-white rounded-2xl p-6 border border-slate-200">
          <span class="text-[11px] font-bold uppercase tracking-wider text-accent">Registro Institucional</span>
          <h2 class="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">Crear cuenta institucional</h2>
          <p class="text-xs sm:text-sm text-slate-600 mt-1">
            Registra tus datos y documentos para validar tu perfil en la red Rayte ITSH.
          </p>
        </div>

        <div class="bg-white p-5 rounded-2xl border border-slate-200">
          <span class="block text-xs sm:text-sm font-semibold text-slate-800 mb-2.5">1. Selecciona tu rol en el campus</span>
          <div class="grid grid-cols-2 gap-3">
            <button type="button" id="role-btn-pasajero"
              class="border border-accent bg-blue-50/70 p-4 rounded-xl text-left transition-colors">
              <div class="text-xl mb-1">🎒</div>
              <div class="font-bold text-xs sm:text-sm text-slate-900">Pasajero</div>
              <div class="text-[11px] text-slate-500">Estudiante o docente</div>
            </button>
            <button type="button" id="role-btn-conductor"
              class="border border-slate-200 bg-white hover:border-slate-300 p-4 rounded-xl text-left transition-colors">
              <div class="text-xl mb-1">🚗</div>
              <div class="font-bold text-xs sm:text-sm text-slate-900">Conductor</div>
              <div class="text-[11px] text-slate-500">Con vehículo propio</div>
            </button>
          </div>
        </div>

        <form id="register-form" class="space-y-4 bg-white p-6 rounded-2xl border border-slate-200">
          <input type="hidden" id="reg-role" value="pasajero" />

          <div class="border-b border-slate-100 pb-2">
            <span class="text-xs font-bold uppercase text-slate-500 tracking-wider">2. Datos de la cuenta</span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label for="reg-name" class="block text-xs font-semibold text-slate-700 mb-1">Nombre completo *</label>
              <input type="text" id="reg-name" required placeholder="Ej. Carlos Esparza Hernández"
                class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
            </div>
            <div>
              <label for="reg-matricula" class="block text-xs font-semibold text-slate-700 mb-1">Matrícula o No. de Control *</label>
              <input type="text" id="reg-matricula" required placeholder="Ej. 23010456"
                class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
            </div>
          </div>

          <div>
            <label for="reg-email" class="block text-xs font-semibold text-slate-700 mb-1">Correo electrónico *</label>
            <input type="email" id="reg-email" required placeholder="Ej. alumno.23010456@itsh.edu.mx"
              class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
          </div>

          <div>
            <label for="reg-career" class="block text-xs font-semibold text-slate-700 mb-1">Carrera o área académica *</label>
            <select id="reg-career" required
              class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent">
              <option value="">Selecciona tu carrera o área...</option>
              ${CAREERS.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}
            </select>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label for="reg-municipality" class="block text-xs font-semibold text-slate-700 mb-1">Municipio de residencia *</label>
              <select id="reg-municipality" required
                class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent">
                <option value="">Selecciona municipio...</option>
                ${MUNICIPALITIES.map((m) => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label for="reg-locality" class="block text-xs font-semibold text-slate-700 mb-1">Localidad o colonia *</label>
              <input type="text" id="reg-locality" required placeholder="Ej. Centro, San Antonio..."
                class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
            </div>
          </div>

          <div>
            <label for="reg-password" class="block text-xs font-semibold text-slate-700 mb-1">Contraseña *</label>
            <input type="password" id="reg-password" required minlength="6"
              placeholder="Mínimo 6 caracteres (letras, números y símbolos)"
              class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
            <p class="text-[11px] text-slate-500 mt-1">Se permiten letras, números y signos especiales.</p>
          </div>

          <div id="driver-extra-fields" class="hidden space-y-3.5 pt-3 border-t border-slate-200">
            <span class="block text-xs font-bold uppercase text-slate-500 tracking-wider">3. Datos de conductor</span>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label for="reg-age" class="block text-xs font-semibold text-slate-700 mb-1">Edad *</label>
                <input type="number" id="reg-age" min="18" max="85" placeholder="Ej. 21"
                  class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
              </div>
              <div>
                <label for="reg-vehicle" class="block text-xs font-semibold text-slate-700 mb-1">Tipo de vehículo *</label>
                <select id="reg-vehicle"
                  class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent">
                  <option value="Sedán">Sedán (Máx. 4 pasajeros)</option>
                  <option value="SUV">SUV / Camioneta cerrada (Máx. 5 pasajeros)</option>
                  <option value="Pick-up">Pick-up Doble Cabina / Batea (Hasta 8 pasajeros)</option>
                  <option value="Moto">Motocicleta (Máx. 1 pasajero)</option>
                </select>
              </div>
            </div>
          </div>

          <div class="space-y-3 pt-3 border-t border-slate-200">
            <span class="block text-xs font-bold uppercase text-slate-500 tracking-wider">Verificación de identidad</span>

            <div class="bg-slate-50 p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
              <div class="flex-1">
                <label for="file-face" class="block text-xs font-semibold text-slate-700">Foto de rostro *</label>
                <input type="file" id="file-face" accept="image/*" required
                  class="mt-1 block w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-3 file:rounded-lg file:border file:border-slate-300 file:text-xs file:font-semibold file:bg-white file:text-slate-700 hover:file:border-accent" />
              </div>
              <img id="prev-face" class="w-12 h-12 rounded-xl object-cover bg-white border border-slate-200 hidden" alt="Vista previa rostro" />
            </div>

            <div class="bg-slate-50 p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
              <div class="flex-1">
                <label for="file-idcard" class="block text-xs font-semibold text-slate-700">Credencial vigente ITSH *</label>
                <input type="file" id="file-idcard" accept="image/*" required
                  class="mt-1 block w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-3 file:rounded-lg file:border file:border-slate-300 file:text-xs file:font-semibold file:bg-white file:text-slate-700 hover:file:border-accent" />
              </div>
              <img id="prev-idcard" class="w-14 h-10 rounded-xl object-cover bg-white border border-slate-200 hidden" alt="Vista previa credencial" />
            </div>

            <div id="license-upload-box" class="hidden bg-slate-50 p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
              <div class="flex-1">
                <label for="file-license" class="block text-xs font-semibold text-slate-700">Licencia de conducir vigente *</label>
                <input type="file" id="file-license" accept="image/*"
                  class="mt-1 block w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-3 file:rounded-lg file:border file:border-slate-300 file:text-xs file:font-semibold file:bg-white file:text-slate-700 hover:file:border-accent" />
              </div>
              <img id="prev-license" class="w-14 h-10 rounded-xl object-cover bg-white border border-slate-200 hidden" alt="Vista previa licencia" />
            </div>
          </div>

          <div id="register-error"
            class="hidden bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-medium p-3 rounded-xl"></div>

          <button type="submit" id="btn-register-submit"
            class="w-full py-3.5 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-sm sm:text-base transition-colors mt-2">
            Guardar registro y entrar
          </button>
        </form>

        <div class="pt-1 text-center">
          <p class="text-xs sm:text-sm text-slate-600">
            ¿Ya tienes cuenta?
            <button type="button" id="btn-go-login" class="text-accent font-semibold hover:underline">
              Inicia sesión
            </button>
          </p>
        </div>
      </div>

      <footer class="text-center text-xs text-slate-400 pt-8 pb-3">
        <p>Rayte ITSH • Instituto Tecnológico Superior de Huatusco</p>
      </footer>
    </section>
  `;

  function setRegisterRole(role) {
    const roleInput = document.getElementById('reg-role');
    const btnPax = document.getElementById('role-btn-pasajero');
    const btnDrv = document.getElementById('role-btn-conductor');
    const driverFields = document.getElementById('driver-extra-fields');
    const licenseBox = document.getElementById('license-upload-box');
    const licenseInput = document.getElementById('file-license');
    const ageInput = document.getElementById('reg-age');

    if (roleInput) roleInput.value = role;

    if (role === 'pasajero') {
      btnPax.className = 'border border-accent bg-blue-50/70 p-4 rounded-xl text-left transition-colors';
      btnDrv.className = 'border border-slate-200 bg-white hover:border-slate-300 p-4 rounded-xl text-left transition-colors';
      driverFields?.classList.add('hidden');
      licenseBox?.classList.add('hidden');
      if (licenseInput) licenseInput.required = false;
      if (ageInput) ageInput.required = false;
    } else {
      btnDrv.className = 'border border-accent bg-blue-50/70 p-4 rounded-xl text-left transition-colors';
      btnPax.className = 'border border-slate-200 bg-white hover:border-slate-300 p-4 rounded-xl text-left transition-colors';
      driverFields?.classList.remove('hidden');
      licenseBox?.classList.remove('hidden');
      if (licenseInput) licenseInput.required = true;
      if (ageInput) ageInput.required = true;
    }
  }

  function bindFilePreview(inputId, previewId, key) {
    document.getElementById(inputId)?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      selectedFiles[key] = file;
      try {
        const compressed = await compressImageFile(file);
        compressedPreviews[key] = compressed;
        const imgEl = document.getElementById(previewId);
        if (imgEl) {
          imgEl.src = compressed;
          imgEl.classList.remove('hidden');
        }
      } catch (err) {
        showToast('No se pudo procesar la imagen seleccionada.');
        console.warn(err);
      }
    });
  }

  document.getElementById('btn-register-back')?.addEventListener('click', () => onBackToLanding?.());
  document.getElementById('btn-go-login')?.addEventListener('click', () => onGoToLogin?.());
  document.getElementById('role-btn-pasajero')?.addEventListener('click', () => setRegisterRole('pasajero'));
  document.getElementById('role-btn-conductor')?.addEventListener('click', () => setRegisterRole('conductor'));

  bindFilePreview('file-face', 'prev-face', 'face');
  bindFilePreview('file-idcard', 'prev-idcard', 'idcard');
  bindFilePreview('file-license', 'prev-license', 'license');

  document.getElementById('register-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('register-error');
    const submitBtn = document.getElementById('btn-register-submit');

    const payload = {
      role: document.getElementById('reg-role')?.value || 'pasajero',
      name: document.getElementById('reg-name')?.value.trim() || '',
      matricula: document.getElementById('reg-matricula')?.value.trim() || '',
      email: document.getElementById('reg-email')?.value.trim() || '',
      career: document.getElementById('reg-career')?.value || '',
      municipality: document.getElementById('reg-municipality')?.value || '',
      locality: document.getElementById('reg-locality')?.value.trim() || '',
      password: document.getElementById('reg-password')?.value || '',
      age: document.getElementById('reg-age')?.value || '',
      vehicle: document.getElementById('reg-vehicle')?.value || 'Sedán'
    };

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Procesando registro...';
    }

    const result = await registerNewUser(payload, selectedFiles, compressedPreviews, (msg) => {
      if (submitBtn) submitBtn.textContent = msg;
    });

    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Guardar registro y entrar';
    }

    if (!result.ok) {
      if (errEl) {
        errEl.textContent = result.error;
        errEl.classList.remove('hidden');
      }
      return;
    }

    errEl?.classList.add('hidden');
    showToast(`Registro completo. Bienvenido, ${result.user.name.split(' ')[0]}.`);
    onRegisterSuccess?.(result.user);
  });
}

export function openForgotPasswordModal(callbacks = {}) {
  stopOtpTimer();
  clearOtpSession();

  const wrapper = mountModal(
    'modal-forgot-password',
    'fixed inset-0 z-50 bg-slate-900/65 flex items-center justify-center p-4',
    `
    <div class="bg-white w-full max-w-md rounded-2xl overflow-hidden shadow-xl border border-slate-200">
      <div class="bg-slate-900 text-white p-5 text-center relative">
        <button type="button" id="btn-close-forgot"
          class="absolute right-4 top-4 w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 text-white font-bold flex items-center justify-center text-xs transition-colors">
          ✕
        </button>
        <span class="text-[10px] uppercase tracking-widest font-bold text-blue-300">Seguridad ITSH</span>
        <h3 class="text-lg font-extrabold mt-0.5">Recuperación de cuenta</h3>
      </div>

      <div class="p-5 sm:p-6 space-y-4">
        <div id="otp-step-1" class="space-y-3.5">
          <p class="text-xs text-slate-600 leading-relaxed">
            Ingresa el correo electrónico con el que te registraste en Rayte ITSH para generar tu código OTP de 6 dígitos.
          </p>
          <div>
            <label for="forgot-email" class="block text-xs font-semibold text-slate-700 mb-1">Correo electrónico registrado *</label>
            <input type="email" id="forgot-email" required placeholder="alumno.23010456@itsh.edu.mx"
              class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
          </div>
          <div id="forgot-error-step1" class="hidden text-xs text-red-700 bg-red-50 p-2.5 rounded-xl border border-red-200"></div>
          <button type="button" id="btn-send-otp"
            class="w-full py-3 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-xs sm:text-sm transition-colors">
            Enviar código de verificación OTP
          </button>
        </div>

        <div id="otp-step-2" class="hidden space-y-3.5">
          <div class="bg-slate-50 p-3 rounded-xl border border-slate-200 text-center space-y-1">
            <span class="text-[10px] uppercase font-bold text-slate-500">Notificación de código OTP (simulación local)</span>
            <p id="otp-sim-text" class="text-xs text-slate-700"></p>
          </div>

          <div class="text-center space-y-1">
            <label for="otp-input-code" class="block text-xs font-semibold text-slate-700">Ingresa el código de 6 dígitos:</label>
            <input type="text" id="otp-input-code" maxlength="6" placeholder="000000"
              class="w-44 mx-auto text-center font-mono text-2xl font-bold tracking-widest px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
            <div class="flex items-center justify-between text-[11px] text-slate-500 pt-1">
              <span id="otp-timer-display" class="font-semibold text-accent">10:00 restantes</span>
              <span id="otp-attempts-display">Intentos: 0 de 3</span>
            </div>
          </div>

          <div id="forgot-error-step2" class="hidden text-xs text-red-700 bg-red-50 p-2.5 rounded-xl border border-red-200"></div>

          <div class="space-y-2">
            <button type="button" id="btn-verify-otp"
              class="w-full py-3 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-xs sm:text-sm transition-colors">
              Verificar código OTP
            </button>
            <button type="button" id="btn-resend-otp"
              class="w-full py-2 rounded-xl text-slate-600 hover:text-accent font-semibold text-xs transition-colors">
              Reenviar nuevo código
            </button>
          </div>
        </div>

        <div id="otp-step-3" class="hidden space-y-3.5">
          <div class="bg-blue-50/70 p-3.5 rounded-xl border border-blue-200 space-y-1">
            <span class="text-[10px] uppercase font-bold text-accent">Credenciales recuperadas</span>
            <div class="flex justify-between items-center text-xs">
              <span class="text-slate-600">Matrícula / Control:</span>
              <strong id="recovered-matricula" class="font-mono font-bold text-slate-900 text-sm"></strong>
            </div>
            <div class="flex justify-between items-center text-xs">
              <span class="text-slate-600">Nombre registrado:</span>
              <strong id="recovered-name" class="text-slate-800"></strong>
            </div>
          </div>

          <div>
            <label for="new-password-input" class="block text-xs font-semibold text-slate-700 mb-1">Nueva contraseña *</label>
            <input type="password" id="new-password-input" minlength="6" required placeholder="Mínimo 6 caracteres"
              class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
          </div>

          <div>
            <label for="confirm-password-input" class="block text-xs font-semibold text-slate-700 mb-1">Confirmar contraseña *</label>
            <input type="password" id="confirm-password-input" minlength="6" required placeholder="Repite la nueva contraseña"
              class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
          </div>

          <div id="forgot-error-step3" class="hidden text-xs text-red-700 bg-red-50 p-2.5 rounded-xl border border-red-200"></div>

          <button type="button" id="btn-reset-password"
            class="w-full py-3 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-xs sm:text-sm transition-colors">
            Guardar contraseña e iniciar sesión
          </button>
        </div>
      </div>
    </div>
  `
  );

  const closeForgot = () => {
    stopOtpTimer();
    clearOtpSession();
    wrapper.remove();
  };

  function startTimer() {
    stopOtpTimer();
    const displayEl = document.getElementById('otp-timer-display');
    const attemptsEl = document.getElementById('otp-attempts-display');
    if (attemptsEl) attemptsEl.textContent = 'Intentos: 0 de 3';

    otpCountdownTimer = setInterval(() => {
      const session = getActiveOtpSession();
      if (!session) {
        stopOtpTimer();
        return;
      }

      const remainingMs = session.expiresAt - Date.now();
      if (remainingMs <= 0) {
        stopOtpTimer();
        if (displayEl) displayEl.textContent = 'Expirado';
        const err2 = document.getElementById('forgot-error-step2');
        if (err2) {
          err2.textContent = 'El código OTP expiró. Solicita uno nuevo.';
          err2.classList.remove('hidden');
        }
        clearOtpSession();
        return;
      }

      const totalSec = Math.floor(remainingMs / 1000);
      const min = String(Math.floor(totalSec / 60)).padStart(2, '0');
      const sec = String(totalSec % 60).padStart(2, '0');
      if (displayEl) displayEl.textContent = `${min}:${sec} restantes`;
    }, 1000);
  }

  async function sendOtp() {
    const email = document.getElementById('forgot-email')?.value || '';
    const err1 = document.getElementById('forgot-error-step1');
    const res = await requestOtpByEmail(email);

    if (!res.ok) {
      if (err1) {
        err1.textContent = res.error;
        err1.classList.remove('hidden');
      }
      return;
    }

    err1?.classList.add('hidden');
    document.getElementById('otp-step-1')?.classList.add('hidden');
    document.getElementById('otp-step-2')?.classList.remove('hidden');
    document.getElementById('forgot-error-step2')?.classList.add('hidden');

    const simText = document.getElementById('otp-sim-text');
    if (simText) {
      simText.innerHTML = `
        Código generado para <strong>${escapeHtml(res.session.userEmail)}</strong>:<br>
        <span class="inline-block my-1.5 font-mono font-bold text-xl text-accent tracking-widest bg-white px-3 py-1 rounded-lg border border-slate-200">${escapeHtml(res.session.code)}</span><br>
        <span class="text-[11px] text-slate-500">Válido por 10 minutos (máximo 3 intentos).</span>
      `;
    }

    const codeInput = document.getElementById('otp-input-code');
    if (codeInput) {
      codeInput.value = '';
      codeInput.focus();
    }

    startTimer();
  }

  document.getElementById('btn-close-forgot')?.addEventListener('click', closeForgot);
  document.getElementById('btn-send-otp')?.addEventListener('click', sendOtp);
  document.getElementById('btn-resend-otp')?.addEventListener('click', async () => {
    await sendOtp();
    showToast('Se generó un nuevo código OTP.');
  });

  document.getElementById('btn-verify-otp')?.addEventListener('click', () => {
    const code = document.getElementById('otp-input-code')?.value || '';
    const err2 = document.getElementById('forgot-error-step2');
    const attemptsEl = document.getElementById('otp-attempts-display');
    const res = verifyOtpAttempt(code);

    if (attemptsEl && res.attempts !== undefined) {
      attemptsEl.textContent = `Intentos: ${res.attempts} de ${res.maxAttempts}`;
    }

    if (!res.ok) {
      if (res.locked || res.expired) stopOtpTimer();
      if (err2) {
        err2.textContent = res.error;
        err2.classList.remove('hidden');
      }
      return;
    }

    stopOtpTimer();
    err2?.classList.add('hidden');
    document.getElementById('otp-step-2')?.classList.add('hidden');
    document.getElementById('otp-step-3')?.classList.remove('hidden');
    document.getElementById('recovered-matricula').textContent = res.matricula;
    document.getElementById('recovered-name').textContent = res.name;
    document.getElementById('new-password-input')?.focus();
  });

  document.getElementById('btn-reset-password')?.addEventListener('click', async () => {
    const newPass = document.getElementById('new-password-input')?.value || '';
    const confirmPass = document.getElementById('confirm-password-input')?.value || '';
    const err3 = document.getElementById('forgot-error-step3');

    const res = await resetPasswordWithOtp(newPass, confirmPass);
    if (!res.ok) {
      if (err3) {
        err3.textContent = res.error;
        err3.classList.remove('hidden');
      }
      return;
    }

    closeForgot();
    showToast('Contraseña actualizada correctamente.');
    callbacks.onRecovered?.(res.matricula);
  });

  document.getElementById('forgot-email')?.focus();
}

export function openAdminLoginModal(callbacks = {}) {
  const existingSession = getAdminSession();
  if (existingSession) {
    callbacks.onAdminAuthenticated?.(existingSession);
    return;
  }

  const wrapper = mountModal(
    'modal-admin-login',
    'fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4',
    `
    <div class="bg-white w-full max-w-sm rounded-2xl overflow-hidden shadow-xl border border-slate-200">
      <div class="bg-slate-900 text-white p-5 text-center relative">
        <button type="button" id="btn-close-admin-login"
          class="absolute right-4 top-4 w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 text-white font-bold flex items-center justify-center text-xs transition-colors">
          ✕
        </button>
        <span class="text-[10px] uppercase tracking-widest font-bold text-blue-300">Acceso Restringido</span>
        <h3 class="text-base font-extrabold mt-0.5">Panel Administrativo</h3>
      </div>

      <form id="admin-login-form" class="p-5 sm:p-6 space-y-3.5">
        <div>
          <label for="admin-user-input" class="block text-xs font-semibold text-slate-700 mb-1">Usuario administrativo</label>
          <input type="text" id="admin-user-input" required placeholder="admin_..."
            class="w-full px-3.5 py-2.5 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
        </div>

        <div>
          <label for="admin-pass-input" class="block text-xs font-semibold text-slate-700 mb-1">Contraseña de control</label>
          <input type="password" id="admin-pass-input" required placeholder="••••••••"
            class="w-full px-3.5 py-2.5 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
        </div>

        <div id="admin-login-error"
          class="hidden bg-red-50 text-red-700 text-xs font-medium p-2.5 rounded-xl border border-red-200"></div>

        <button type="submit"
          class="w-full py-3 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-xs transition-colors">
          Ingresar al panel de control
        </button>
      </form>
    </div>
  `
  );

  const closeAdminModal = () => {
    wrapper.remove();
  };

  document.getElementById('btn-close-admin-login')?.addEventListener('click', closeAdminModal);

  document.getElementById('admin-login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const userVal = document.getElementById('admin-user-input')?.value || '';
    const passVal = document.getElementById('admin-pass-input')?.value || '';
    const errEl = document.getElementById('admin-login-error');

    const res = await loginAdminWithCredentials(userVal, passVal);
    if (!res.ok) {
      if (errEl) {
        errEl.textContent = res.error;
        errEl.classList.remove('hidden');
      }
      return;
    }

    closeAdminModal();
    showToast(`Acceso autorizado: ${res.admin.title}`);
    callbacks.onAdminAuthenticated?.(res.admin);
  });

  document.getElementById('admin-user-input')?.focus();
}
