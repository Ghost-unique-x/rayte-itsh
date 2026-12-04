import { escapeHtml } from '../../utils/ui.js';

/**
 * Renderiza el contenedor Split-View reutilizable para Login, Registro y Recuperación.
 */
export function renderAuthSplitLayout(container, {
  sectionId,
  panelTag = '',
  panelTitle = '',
  panelDescription = '',
  highlights = [],
  customAsideHtml = '',
  formHtml
}) {
  const defaultAsideHtml = `
    <div class="space-y-4">
      ${
        panelTag
          ? `<span class="inline-block text-[11px] font-bold uppercase tracking-wider bg-white/10 text-blue-300 px-3 py-1 rounded-full border border-white/15">
              ${escapeHtml(panelTag)}
            </span>`
          : ''
      }
      <h2 class="text-xl sm:text-2xl font-extrabold leading-snug text-white">
        ${escapeHtml(panelTitle)}
      </h2>
      <p class="text-xs sm:text-sm text-slate-300 leading-relaxed">
        ${escapeHtml(panelDescription)}
      </p>

      ${
        highlights.length > 0
          ? `<ul class="space-y-2 pt-2">
              ${highlights.map((item) => `
                <li class="flex items-start gap-2.5 text-xs text-slate-200">
                  <span class="text-blue-400 font-bold mt-0.5">✓</span>
                  <span>${escapeHtml(item)}</span>
                </li>
              `).join('')}
            </ul>`
          : ''
      }
    </div>

    <div class="space-y-3">
      <img src="./public/images/universidad_3662_g_74125.png" alt="Instituto Tecnológico Superior de Huatusco"
        class="w-full h-36 object-cover rounded-xl border border-slate-700 bg-slate-800" />
      <p class="text-[11px] text-slate-400">
        Instituto Tecnológico Superior de Huatusco • Región Altas Montañas
      </p>
    </div>
  `;

  container.innerHTML = `
    <section id="${escapeHtml(sectionId)}" class="flex-1 p-4 sm:p-6 lg:p-8 flex items-center justify-center view-fade">
      <div class="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <!-- Columna izquierda: Pasarela de reseñas o identidad institucional -->
        <aside class="lg:col-span-5 bg-slate-900 text-white p-6 sm:p-7 flex flex-col justify-between gap-5 border-b lg:border-b-0 lg:border-r border-slate-800">
          ${customAsideHtml || defaultAsideHtml}
        </aside>

        <!-- Columna derecha: Formulario operativo -->
        <div class="lg:col-span-7 p-5 sm:p-8 panel-minimal-texture">
          ${formHtml}
        </div>
      </div>
    </section>
  `;
}
