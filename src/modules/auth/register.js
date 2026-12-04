import { CAREERS, MUNICIPALITIES } from '../../config/constants.js';
import { compressImageFile } from '../../services/supabase.js';
import { escapeHtml, showToast } from '../../utils/ui.js';
import { renderAuthSplitLayout } from './authLayout.js';
import { registerNewUser } from './authService.js';

export function renderRegisterView(container, callbacks = {}) {
  const { onBackToLogin, onRegisterSuccess } = callbacks;
  const selectedFiles = { face: null, idcard: null, license: null };
  const compressedPreviews = { face: '', idcard: '', license: '' };

  renderAuthSplitLayout(container, {
    sectionId: 'view-register',
    panelTag: 'Crear Cuenta',
    panelTitle: 'Registro de comunidad ITSH',
    panelDescription: 'Elige tu perfil universitario (Pasajero o Conductor), completa tus datos y sube tus documentos vigentes.',
    highlights: [
      'Cobertura regional en 11 municipios',
      'Credencial ITSH vigente obligatoria',
      'Capacidad máxima estricta por tipo de vehículo'
    ],
    formHtml: `
      <div class="space-y-4">
        <div class="flex items-center justify-between border-b border-slate-200 pb-3">
          <div>
            <h3 class="text-lg font-extrabold text-slate-900">Crear cuenta</h3>
            <p class="text-xs text-slate-500">Puedes crear un perfil de Pasajero y otro de Conductor con tus mismos datos</p>
          </div>
          <button type="button" id="btn-register-back"
            class="text-xs font-semibold text-slate-600 hover:text-accent">
            ← Volver a Iniciar sesión
          </button>
        </div>

        <!-- Selector exclusivo de rol (Pasajero / Conductor) -->
        <div>
          <span class="block text-xs font-semibold text-slate-700 mb-2">1. Selecciona tu rol *</span>
          <div class="grid grid-cols-2 gap-3">
            <button type="button" id="role-btn-pasajero"
              class="border border-accent bg-blue-50/70 p-3.5 rounded-xl text-left transition-colors">
              <div class="font-bold text-sm text-slate-900">🎒 Pasajero</div>
              <div class="text-[11px] text-slate-600">Estudiante o docente</div>
            </button>
            <button type="button" id="role-btn-conductor"
              class="border border-slate-200 bg-white hover:border-slate-300 p-3.5 rounded-xl text-left transition-colors">
              <div class="font-bold text-sm text-slate-900">🚗 Conductor</div>
              <div class="text-[11px] text-slate-600">Con vehículo propio</div>
            </button>
          </div>
        </div>

        <form id="register-form" class="space-y-3.5">
          <input type="hidden" id="reg-role" value="pasajero" />

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label for="reg-name" class="block text-xs font-semibold text-slate-700 mb-1">Nombre completo *</label>
              <input type="text" id="reg-name" required placeholder="Ej. Carlos Esparza Hernández"
                class="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
            </div>
            <div>
              <label for="reg-matricula" class="block text-xs font-semibold text-slate-700 mb-1">Número de control o personal *</label>
              <input type="text" id="reg-matricula" required placeholder="Ej. 23010456"
                class="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label for="reg-municipality" class="block text-xs font-semibold text-slate-700 mb-1">Municipio de residencia *</label>
              <select id="reg-municipality" required
                class="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent">
                <option value="">Selecciona municipio...</option>
                ${MUNICIPALITIES.map((m) => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label for="reg-locality" class="block text-xs font-semibold text-slate-700 mb-1">Localidad de residencia *</label>
              <input type="text" id="reg-locality" required placeholder="Ej. Centro, El Chote..."
                class="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label for="reg-email" class="block text-xs font-semibold text-slate-700 mb-1">Correo electrónico personal *</label>
              <input type="email" id="reg-email" required placeholder="Ej. correo@gmail.com"
                class="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
            </div>
            <div>
              <label for="reg-career" class="block text-xs font-semibold text-slate-700 mb-1">Carrera o Área Académica *</label>
              <select id="reg-career" required
                class="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent">
                <option value="">Selecciona tu carrera o área...</option>
                ${CAREERS.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label for="reg-password" class="block text-xs font-semibold text-slate-700 mb-1">Contraseña *</label>
              <input type="password" id="reg-password" required minlength="6" placeholder="Mínimo 6 caracteres"
                class="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
            </div>
            <div>
              <label for="reg-password-confirm" class="block text-xs font-semibold text-slate-700 mb-1">Confirmar contraseña *</label>
              <input type="password" id="reg-password-confirm" required minlength="6" placeholder="Repite la contraseña"
                class="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
            </div>
          </div>

          <!-- Campos exclusivos para rol Conductor -->
          <div id="driver-extra-box" class="hidden space-y-3 pt-3 border-t border-slate-200">
            <span class="block text-xs font-bold uppercase text-slate-500 tracking-wider">Datos de Conductor</span>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label for="reg-age" class="block text-xs font-semibold text-slate-700 mb-1">Edad (años) *</label>
                <input type="number" id="reg-age" min="18" max="85" placeholder="Ej. 22"
                  class="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
              </div>
              <div>
                <label for="reg-vehicle" class="block text-xs font-semibold text-slate-700 mb-1">Tipo de vehículo (máx. asientos) *</label>
                <select id="reg-vehicle"
                  class="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent">
                  <option value="Sedán">Sedán (4 asientos máx.)</option>
                  <option value="SUV">SUV (4 asientos máx.)</option>
                  <option value="Pick-up">Pick-up (5 asientos máx.)</option>
                  <option value="Moto">Moto (1 asiento máx.)</option>
                </select>
              </div>
            </div>
          </div>

          <!-- Documentos obligatorios -->
          <div class="space-y-2.5 pt-3 border-t border-slate-200">
            <span class="block text-xs font-bold uppercase text-slate-500 tracking-wider">Documentos de verificación</span>

            <div class="bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
              <div class="flex-1 min-w-0">
                <label for="file-face" class="block text-xs font-semibold text-slate-700">Foto de rostro *</label>
                <input type="file" id="file-face" accept="image/*" required
                  class="mt-1 block w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border file:border-slate-300 file:text-xs file:font-semibold file:bg-white file:text-slate-700" />
              </div>
              <img id="prev-face" class="w-11 h-11 rounded-lg object-cover border border-slate-200 bg-white hidden" alt="Rostro" />
            </div>

            <div class="bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
              <div class="flex-1 min-w-0">
                <label for="file-idcard" class="block text-xs font-semibold text-slate-700">Foto de credencial vigente del ITSH *</label>
                <input type="file" id="file-idcard" accept="image/*" required
                  class="mt-1 block w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border file:border-slate-300 file:text-xs file:font-semibold file:bg-white file:text-slate-700" />
              </div>
              <img id="prev-idcard" class="w-14 h-10 rounded-lg object-cover border border-slate-200 bg-white hidden" alt="Credencial" />
            </div>

            <div id="license-upload-box" class="hidden bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
              <div class="flex-1 min-w-0">
                <label for="file-license" class="block text-xs font-semibold text-slate-700">Foto de licencia de conducir VIGENTE *</label>
                <input type="file" id="file-license" accept="image/*"
                  class="mt-1 block w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border file:border-slate-300 file:text-xs file:font-semibold file:bg-white file:text-slate-700" />
              </div>
              <img id="prev-license" class="w-14 h-10 rounded-lg object-cover border border-slate-200 bg-white hidden" alt="Licencia" />
            </div>
          </div>

          <div id="register-error"
            class="hidden bg-red-50 border border-red-200 text-red-700 text-xs font-medium p-3 rounded-xl"></div>

          <button type="submit" id="btn-register-submit"
            class="w-full py-3 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-sm transition-colors">
            Crear cuenta y acceder
          </button>
        </form>
      </div>
    `
  });

  function setRole(role) {
    const roleInput = document.getElementById('reg-role');
    const btnPax = document.getElementById('role-btn-pasajero');
    const btnDrv = document.getElementById('role-btn-conductor');
    const driverBox = document.getElementById('driver-extra-box');
    const licenseBox = document.getElementById('license-upload-box');
    const licenseInput = document.getElementById('file-license');
    const ageInput = document.getElementById('reg-age');

    if (roleInput) roleInput.value = role;

    if (role === 'pasajero') {
      btnPax.className = 'border border-accent bg-blue-50/70 p-3.5 rounded-xl text-left transition-colors';
      btnDrv.className = 'border border-slate-200 bg-white hover:border-slate-300 p-3.5 rounded-xl text-left transition-colors';
      driverBox?.classList.add('hidden');
      licenseBox?.classList.add('hidden');
      if (licenseInput) licenseInput.required = false;
      if (ageInput) {
        ageInput.required = false;
        ageInput.value = '';
      }
    } else {
      btnDrv.className = 'border border-accent bg-blue-50/70 p-3.5 rounded-xl text-left transition-colors';
      btnPax.className = 'border border-slate-200 bg-white hover:border-slate-300 p-3.5 rounded-xl text-left transition-colors';
      driverBox?.classList.remove('hidden');
      licenseBox?.classList.remove('hidden');
      if (licenseInput) licenseInput.required = true;
      if (ageInput) ageInput.required = true;
    }
  }

  function bindFile(inputId, previewId, key) {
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
      } catch {
        showToast('No se pudo procesar la imagen seleccionada.');
      }
    });
  }

  document.getElementById('btn-register-back')?.addEventListener('click', () => onBackToLogin?.());
  document.getElementById('role-btn-pasajero')?.addEventListener('click', () => setRole('pasajero'));
  document.getElementById('role-btn-conductor')?.addEventListener('click', () => setRole('conductor'));

  bindFile('file-face', 'prev-face', 'face');
  bindFile('file-idcard', 'prev-idcard', 'idcard');
  bindFile('file-license', 'prev-license', 'license');

  document.getElementById('register-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('register-error');
    const submitBtn = document.getElementById('btn-register-submit');

    const payload = {
      role: document.getElementById('reg-role')?.value || 'pasajero',
      name: document.getElementById('reg-name')?.value || '',
      matricula: document.getElementById('reg-matricula')?.value || '',
      municipality: document.getElementById('reg-municipality')?.value || '',
      locality: document.getElementById('reg-locality')?.value || '',
      email: document.getElementById('reg-email')?.value || '',
      career: document.getElementById('reg-career')?.value || '',
      age: document.getElementById('reg-age')?.value || null,
      password: document.getElementById('reg-password')?.value || '',
      confirmPassword: document.getElementById('reg-password-confirm')?.value || '',
      vehicle: document.getElementById('reg-vehicle')?.value || 'Sedán'
    };

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Procesando registro...';
    }

    const res = await registerNewUser(payload, selectedFiles, compressedPreviews, (msg) => {
      if (submitBtn) submitBtn.textContent = msg;
    });

    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Crear cuenta y acceder';
    }

    if (!res.ok) {
      if (errEl) {
        errEl.textContent = res.error;
        errEl.classList.remove('hidden');
      }
      return;
    }

    errEl?.classList.add('hidden');
    showToast(`Registro completo. Bienvenido, ${res.user.name.split(' ')[0]}.`);
    onRegisterSuccess?.(res.user);
  });
}
