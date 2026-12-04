import { COMMUNITY_REVIEWS } from '../../config/constants.js';
import { resetAllLocalData } from '../../services/supabase.js';
import { escapeHtml, safeImageUrl, showToast } from '../../utils/ui.js';

let currentReviewIndex = 0;
let autoPlayTimer = null;
let isPaused = false;

export function stopLandingReviewsAutoPlay() {
  if (autoPlayTimer) {
    clearInterval(autoPlayTimer);
    autoPlayTimer = null;
  }
}

export function renderLandingView(container, callbacks = {}) {
  const {
    activeSessionInfo,
    onResumePanel,
    onShowLogin,
    onShowRegister,
    onOpenAdminLogin,
    onResetData
  } = callbacks;

  stopLandingReviewsAutoPlay();

  container.innerHTML = `
    <section id="view-landing" class="flex-1 p-4 sm:p-6 lg:p-8 flex flex-col justify-between view-fade space-y-6">
      <div class="space-y-6">
        <!-- Portada principal -->
        <div class="bg-slate-900 rounded-2xl p-6 sm:p-8 text-white border border-slate-800">
          <div class="max-w-2xl">
            <span class="inline-flex items-center gap-2 text-[11px] uppercase tracking-wider font-bold bg-white/10 text-slate-200 px-3 py-1 rounded-full border border-white/15">
              Campus Huatusco • Movilidad ITSH
            </span>
            <h2 class="text-2xl sm:text-4xl font-extrabold leading-tight text-white mt-3">
              Comparte el viaje, conecta con el ITSH.
            </h2>
            <p class="text-sm sm:text-base text-slate-300 mt-3 leading-relaxed max-w-xl">
              Red de movilidad universitaria para estudiantes y docentes del Instituto Tecnológico Superior de Huatusco. Publica salidas, reserva con pase QR de un uso y viaja con tu comunidad.
            </p>

            <div class="flex flex-wrap items-center gap-3 mt-6">
              ${
                activeSessionInfo
                  ? `<button type="button" id="btn-landing-resume"
                      class="px-5 py-3 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-sm transition-colors">
                      Volver a mi panel (${escapeHtml(activeSessionInfo.label)})
                    </button>`
                  : `<button type="button" id="btn-landing-login"
                      class="px-5 py-3 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-sm transition-colors">
                      Iniciar sesión
                    </button>
                    <button type="button" id="btn-landing-register"
                      class="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white font-bold text-sm transition-colors">
                      Crear cuenta
                    </button>`
              }
            </div>
          </div>
        </div>

        <!-- Pasarela de reseñas de la comunidad -->
        <div id="reviews-carousel-section"
          class="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 space-y-4">
          <div class="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 class="text-sm sm:text-base font-bold text-slate-900">Experiencias de la comunidad ITSH</h3>
              <p class="text-xs text-slate-500">Testimonios de estudiantes y conductores en rutas regionales</p>
            </div>
            <div class="flex items-center gap-2">
              <span id="review-timer-badge" class="hidden sm:inline-flex text-[11px] text-slate-400 bg-slate-100 px-2.5 py-1 rounded-full">
                Rotación automática
              </span>
              <button type="button" id="btn-prev-review" title="Reseña anterior"
                class="w-8 h-8 rounded-full border border-slate-200 bg-white hover:border-accent text-slate-700 font-bold text-sm transition-colors">
                ‹
              </button>
              <button type="button" id="btn-next-review" title="Siguiente reseña"
                class="w-8 h-8 rounded-full border border-slate-200 bg-white hover:border-accent text-slate-700 font-bold text-sm transition-colors">
                ›
              </button>
            </div>
          </div>

          <div id="review-card-container" class="review-fade-active min-h-[120px] flex flex-col justify-center">
            <div class="flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div class="relative flex-shrink-0">
                <img id="review-avatar" src="" alt="Foto de reseña"
                  class="w-16 h-16 rounded-xl object-cover border border-slate-300 bg-white" />
                <span id="review-role-badge"
                  class="absolute -bottom-2 -right-1 text-[9px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-900 text-white">
                  Pasajero
                </span>
              </div>

              <div class="flex-1 space-y-1">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 id="review-author" class="text-sm font-bold text-slate-900"></h4>
                    <p id="review-meta" class="text-xs text-slate-500"></p>
                  </div>
                  <div id="review-stars" class="text-amber-500 text-sm"></div>
                </div>
                <p id="review-comment" class="text-xs sm:text-sm text-slate-700 leading-relaxed pt-1"></p>
                <div class="pt-1">
                  <span class="inline-block text-[11px] font-semibold text-accent bg-blue-50 px-2.5 py-0.5 rounded-md border border-blue-200">
                    <span id="review-route"></span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div id="review-dots" class="flex items-center justify-center gap-1.5 pt-1"></div>
        </div>

        <!-- Perfiles disponibles -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="bg-white p-5 rounded-2xl border border-slate-200 space-y-2">
            <span class="text-[11px] font-bold uppercase tracking-wider text-accent">Rol Pasajero</span>
            <h4 class="text-base font-bold text-slate-900">Estudiantes y docentes</h4>
            <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Consulta viajes disponibles por sentido o municipio, revisa reseñas del conductor y genera tu Pase QR de abordaje único.
            </p>
          </div>
          <div class="bg-white p-5 rounded-2xl border border-slate-200 space-y-2">
            <span class="text-[11px] font-bold uppercase tracking-wider text-accent">Rol Conductor</span>
            <h4 class="text-base font-bold text-slate-900">Integrantes con vehículo</h4>
            <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Publica salidas según la capacidad de tu vehículo y valida en tiempo real el código QR de tus pasajeros al abordar.
            </p>
          </div>
        </div>
      </div>

      <footer class="text-center text-xs text-slate-500 pt-6 pb-2 border-t border-slate-200 space-y-2">
        <p class="font-medium text-slate-600">Rayte ITSH • Instituto Tecnológico Superior de Huatusco</p>
        <div class="flex items-center justify-center gap-3 text-[11px]">
          <span>Campus Huatusco, Ver.</span>
          <span>•</span>
          <button type="button" id="btn-reset-local-db"
            class="text-red-700 hover:text-red-800 underline font-semibold transition-colors">
            Reiniciar caché local
          </button>
          <span>•</span>
          <button type="button" id="btn-landing-admin" title="Acceso Administrativo"
            class="text-slate-400 hover:text-accent transition-colors p-1">
            🔒
          </button>
        </div>
      </footer>
    </section>
  `;

  function updateReviewCard(animate) {
    const review = COMMUNITY_REVIEWS[currentReviewIndex];
    const card = document.getElementById('review-card-container');
    if (!review || !card) return;

    const applyData = () => {
      const avatar = document.getElementById('review-avatar');
      const author = document.getElementById('review-author');
      const meta = document.getElementById('review-meta');
      const roleBadge = document.getElementById('review-role-badge');
      const stars = document.getElementById('review-stars');
      const comment = document.getElementById('review-comment');
      const route = document.getElementById('review-route');
      const dots = document.getElementById('review-dots');

      if (avatar) avatar.src = safeImageUrl(review.image);
      if (author) author.textContent = review.author;
      if (meta) meta.textContent = review.career;
      if (roleBadge) {
        roleBadge.textContent = review.role;
        roleBadge.className = review.role === 'Conductor'
          ? 'absolute -bottom-2 -right-1 text-[9px] font-bold uppercase px-2 py-0.5 rounded-full bg-accent text-white'
          : 'absolute -bottom-2 -right-1 text-[9px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-900 text-white';
      }
      if (stars) {
        stars.textContent = `${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)} (${review.rating}.0)`;
      }
      if (comment) comment.textContent = `"${review.comment}"`;
      if (route) route.textContent = review.route;

      if (dots) {
        dots.innerHTML = COMMUNITY_REVIEWS.map((_, idx) => `
          <button type="button" data-review-idx="${idx}" aria-label="Ver reseña ${idx + 1}"
            class="review-dot h-2 rounded-full transition-all ${
              idx === currentReviewIndex ? 'w-6 bg-accent' : 'w-2 bg-slate-300 hover:bg-slate-400'
            }"></button>
        `).join('');

        dots.querySelectorAll('.review-dot').forEach((dot) => {
          dot.addEventListener('click', () => {
            currentReviewIndex = Number(dot.getAttribute('data-review-idx') || 0);
            updateReviewCard(true);
          });
        });
      }
    };

    if (!animate) {
      applyData();
      return;
    }

    card.classList.remove('review-fade-active');
    card.classList.add('review-fade-hidden');
    setTimeout(() => {
      applyData();
      card.classList.remove('review-fade-hidden');
      card.classList.add('review-fade-active');
    }, 150);
  }

  updateReviewCard(false);
  autoPlayTimer = setInterval(() => {
    if (!isPaused && document.getElementById('view-landing')) {
      currentReviewIndex = (currentReviewIndex + 1) % COMMUNITY_REVIEWS.length;
      updateReviewCard(true);
    }
  }, 4500);

  const carousel = document.getElementById('reviews-carousel-section');
  carousel?.addEventListener('mouseenter', () => {
    isPaused = true;
    const badge = document.getElementById('review-timer-badge');
    if (badge) badge.textContent = 'En pausa';
  });
  carousel?.addEventListener('mouseleave', () => {
    isPaused = false;
    const badge = document.getElementById('review-timer-badge');
    if (badge) badge.textContent = 'Rotación automática';
  });

  document.getElementById('btn-prev-review')?.addEventListener('click', () => {
    currentReviewIndex = (currentReviewIndex - 1 + COMMUNITY_REVIEWS.length) % COMMUNITY_REVIEWS.length;
    updateReviewCard(true);
  });

  document.getElementById('btn-next-review')?.addEventListener('click', () => {
    currentReviewIndex = (currentReviewIndex + 1) % COMMUNITY_REVIEWS.length;
    updateReviewCard(true);
  });

  document.getElementById('btn-landing-resume')?.addEventListener('click', () => onResumePanel?.());
  document.getElementById('btn-landing-login')?.addEventListener('click', () => onShowLogin?.());
  document.getElementById('btn-landing-register')?.addEventListener('click', () => onShowRegister?.());
  document.getElementById('btn-landing-admin')?.addEventListener('click', () => onOpenAdminLogin?.());

  document.getElementById('btn-reset-local-db')?.addEventListener('click', () => {
    if (confirm('¿Reiniciar la sesión y los datos guardados en caché local?')) {
      resetAllLocalData();
      showToast('Caché local reiniciado.');
      onResetData?.();
    }
  });
}
