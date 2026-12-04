import { RESENAS_IMAGE_POOL, REVIEW_SNIPPETS } from '../../config/constants.js';
import { escapeHtml, safeImageUrl, showToast } from '../../utils/ui.js';
import { renderAuthSplitLayout } from './authLayout.js';
import { activateUserAccountSession, loginWithCredentials } from './authService.js';

let reviewsCarouselTimer = null;

export function stopHomeReviewsCarousel() {
  if (reviewsCarouselTimer) {
    clearInterval(reviewsCarouselTimer);
    reviewsCarouselTimer = null;
  }
}

function shuffleArray(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildRandomizedReviewSlides() {
  const images = shuffleArray(RESENAS_IMAGE_POOL);
  const snippets = shuffleArray(REVIEW_SNIPPETS);

  return images.map((imgUrl, index) => {
    const snippet = snippets[index % snippets.length];
    const rating = index % 5 === 4 ? 4 : 5;
    return {
      imgUrl,
      rating,
      author: snippet.author,
      career: snippet.career,
      route: snippet.route,
      comment: snippet.comment
    };
  });
}

function renderStarsMarkup(rating) {
  const safeRating = Math.max(1, Math.min(5, Number(rating) || 5));
  let html = '';
  for (let i = 1; i <= 5; i += 1) {
    html += `<span class="${i <= safeRating ? 'text-amber-400' : 'text-slate-600'} text-sm leading-none">★</span>`;
  }
  return html;
}

export function renderLoginView(container, callbacks = {}, prefillIdentifier = '') {
  const { onGoToRegister, onGoToRecovery, onLoginSuccess } = callbacks;
  stopHomeReviewsCarousel();

  const slides = buildRandomizedReviewSlides();
  let activeIndex = 0;
  let isPaused = false;

  const asideHtml = `
    <div id="reviews-carousel-root" class="flex flex-col justify-between h-full gap-4">
      <div class="space-y-3">
        <div class="flex items-center justify-between gap-2">
          <span class="inline-block text-[11px] font-bold uppercase tracking-wider bg-white/10 text-blue-300 px-3 py-1 rounded-full border border-white/15">
            Pasarela de Reseñas ITSH
          </span>
          <span id="review-carousel-counter" class="text-[11px] font-mono text-slate-400">
            1 / ${slides.length}
          </span>
        </div>

        <h2 class="text-xl sm:text-2xl font-extrabold leading-snug text-white">
          Movilidad universitaria compartida en Huatusco
        </h2>
      </div>

      <!-- Tarjeta rotatoria de reseña (fade-in / fade-out cada 4.5s) -->
      <div id="review-slide-card"
        class="review-fade-card review-fade-active bg-slate-800/80 border border-slate-700 rounded-2xl p-4 space-y-3">
        <div class="relative overflow-hidden rounded-xl border border-slate-700 bg-slate-950">
          <img id="review-slide-image" src="${safeImageUrl(slides[0].imgUrl)}" alt="Reseña comunidad ITSH"
            onerror="this.onerror=null;this.src='./public/images/universidad_3662_g_74125.png';"
            class="w-full h-44 sm:h-48 object-cover" />
          <span id="review-slide-route"
            class="absolute bottom-2.5 left-2.5 bg-slate-900/85 text-white text-[11px] font-semibold px-2.5 py-1 rounded-lg border border-white/15">
            ${escapeHtml(slides[0].route)}
          </span>
        </div>

        <div class="flex items-center justify-between gap-2">
          <div id="review-slide-stars" class="flex items-center gap-0.5">
            ${renderStarsMarkup(slides[0].rating)}
          </div>
          <span id="review-hover-badge" class="text-[10px] font-medium text-slate-400">
            Pasa el cursor para pausar
          </span>
        </div>

        <p id="review-slide-comment" class="text-xs sm:text-sm text-slate-200 leading-relaxed min-h-[3.25rem]">
          “${escapeHtml(slides[0].comment)}”
        </p>

        <div class="flex items-center justify-between gap-2 pt-2 border-t border-slate-700/80">
          <div class="min-w-0">
            <p id="review-slide-author" class="text-xs font-bold text-white truncate">${escapeHtml(slides[0].author)}</p>
            <p id="review-slide-career" class="text-[11px] text-slate-400 truncate">${escapeHtml(slides[0].career)}</p>
          </div>
          <div class="flex items-center gap-1.5 flex-shrink-0">
            <button type="button" id="btn-review-prev" aria-label="Reseña anterior"
              class="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/15 transition-colors">
              ‹
            </button>
            <button type="button" id="btn-review-next" aria-label="Siguiente reseña"
              class="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/15 transition-colors">
              ›
            </button>
          </div>
        </div>
      </div>

      <p class="text-[11px] text-slate-400">
        Instituto Tecnológico Superior de Huatusco • Comunidad verificada
      </p>
    </div>
  `;

  renderAuthSplitLayout(container, {
    sectionId: 'view-login',
    customAsideHtml: asideHtml,
    formHtml: `
      <div class="space-y-5 flex flex-col justify-center h-full">
        <div class="border-b border-slate-200 pb-3">
          <h3 class="text-lg sm:text-xl font-extrabold text-slate-900">Iniciar sesión</h3>
          <p class="text-xs text-slate-500 mt-0.5">Ingresa con tu número de control, personal o correo</p>
        </div>

        <form id="login-form" class="space-y-4">
          <div>
            <label for="login-id" class="block text-xs font-semibold text-slate-700 mb-1.5">
              Número de control, personal o correo *
            </label>
            <input type="text" id="login-id" required placeholder="Ej. 23010456 o correo@dominio.com"
              value="${prefillIdentifier ? escapeHtml(prefillIdentifier) : ''}"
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

        <!-- Selector cuando el mismo usuario tiene cuenta de Pasajero y Conductor -->
        <div id="login-role-chooser" class="hidden space-y-4">
          <div class="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
            <h4 class="text-sm font-extrabold text-slate-900">¿Con qué perfil deseas ingresar?</h4>
            <p class="text-xs text-slate-600 mt-0.5">Tienes cuentas activas para ambos roles con estas credenciales.</p>
          </div>
          <div id="login-role-options" class="grid grid-cols-1 sm:grid-cols-2 gap-3"></div>
          <button type="button" id="btn-login-role-back"
            class="text-xs font-semibold text-slate-600 hover:text-accent">
            ← Volver a Iniciar sesión
          </button>
        </div>

        <div id="login-footer-links" class="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <button type="button" id="btn-go-register"
            class="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:border-accent text-slate-800 hover:text-accent text-xs font-bold transition-colors">
            Crear cuenta
          </button>
          <button type="button" id="btn-go-recovery"
            class="text-xs font-semibold text-accent hover:text-accent-hover hover:underline text-left sm:text-right">
            ¿Olvidaste tu usuario o contraseña?
          </button>
        </div>
      </div>
    `
  });

  function showSlide(targetIndex) {
    const cardEl = document.getElementById('review-slide-card');
    if (!cardEl) {
      stopHomeReviewsCarousel();
      return;
    }

    activeIndex = (targetIndex + slides.length) % slides.length;
    const item = slides[activeIndex];

    cardEl.classList.remove('review-fade-active');
    cardEl.classList.add('review-fade-hidden');

    setTimeout(() => {
      if (!document.getElementById('review-slide-card')) return;
      const imgEl = document.getElementById('review-slide-image');
      const routeEl = document.getElementById('review-slide-route');
      const starsEl = document.getElementById('review-slide-stars');
      const commentEl = document.getElementById('review-slide-comment');
      const authorEl = document.getElementById('review-slide-author');
      const careerEl = document.getElementById('review-slide-career');
      const counterEl = document.getElementById('review-carousel-counter');

      if (imgEl) imgEl.src = safeImageUrl(item.imgUrl);
      if (routeEl) routeEl.textContent = item.route;
      if (starsEl) starsEl.innerHTML = renderStarsMarkup(item.rating);
      if (commentEl) commentEl.textContent = `“${item.comment}”`;
      if (authorEl) authorEl.textContent = item.author;
      if (careerEl) careerEl.textContent = item.career;
      if (counterEl) counterEl.textContent = `${activeIndex + 1} / ${slides.length}`;

      cardEl.classList.remove('review-fade-hidden');
      cardEl.classList.add('review-fade-active');
    }, 240);
  }

  const carouselCard = document.getElementById('review-slide-card');
  const hoverBadge = document.getElementById('review-hover-badge');

  carouselCard?.addEventListener('mouseenter', () => {
    isPaused = true;
    if (hoverBadge) hoverBadge.textContent = 'Pausado';
  });
  carouselCard?.addEventListener('mouseleave', () => {
    isPaused = false;
    if (hoverBadge) hoverBadge.textContent = 'Pasa el cursor para pausar';
  });

  document.getElementById('btn-review-prev')?.addEventListener('click', () => showSlide(activeIndex - 1));
  document.getElementById('btn-review-next')?.addEventListener('click', () => showSlide(activeIndex + 1));

  reviewsCarouselTimer = setInterval(() => {
    if (!document.getElementById('reviews-carousel-root')) {
      stopHomeReviewsCarousel();
      return;
    }
    if (!isPaused) {
      showSlide(activeIndex + 1);
    }
  }, 4500);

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

  document.getElementById('btn-go-register')?.addEventListener('click', () => {
    stopHomeReviewsCarousel();
    onGoToRegister?.();
  });
  document.getElementById('btn-go-recovery')?.addEventListener('click', () => {
    stopHomeReviewsCarousel();
    onGoToRecovery?.();
  });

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

    if (res.requiresRoleSelection && Array.isArray(res.accounts)) {
      errEl?.classList.add('hidden');
      const formEl = document.getElementById('login-form');
      const footerEl = document.getElementById('login-footer-links');
      const chooserEl = document.getElementById('login-role-chooser');
      const optionsEl = document.getElementById('login-role-options');

      formEl?.classList.add('hidden');
      footerEl?.classList.add('hidden');
      chooserEl?.classList.remove('hidden');

      if (optionsEl) {
        optionsEl.innerHTML = res.accounts.map((acc) => {
          const isDriver = acc.role === 'conductor';
          return `
            <button type="button" data-pick-account="${escapeHtml(acc.id)}"
              class="btn-pick-login-role border border-slate-300 hover:border-accent bg-white hover:bg-blue-50/50 p-4 rounded-xl text-left transition-colors space-y-1">
              <div class="text-sm font-extrabold text-slate-900">
                ${isDriver ? '🚗 Entrar como Conductor' : '🎒 Entrar como Pasajero'}
              </div>
              <div class="text-[11px] text-slate-600 truncate">
                ${isDriver ? escapeHtml(acc.vehicle || 'Conductor ITSH') : escapeHtml(acc.career || 'Comunidad ITSH')}
              </div>
            </button>
          `;
        }).join('');

        optionsEl.querySelectorAll('.btn-pick-login-role').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const chosen = res.accounts.find((a) => a.id === btn.getAttribute('data-pick-account'));
            if (!chosen) return;
            const activeUser = await activateUserAccountSession(chosen);
            stopHomeReviewsCarousel();
            showToast(`Bienvenido, ${activeUser.name.split(' ')[0]}`);
            onLoginSuccess?.(activeUser);
          });
        });
      }

      document.getElementById('btn-login-role-back')?.addEventListener('click', () => {
        chooserEl?.classList.add('hidden');
        formEl?.classList.remove('hidden');
        footerEl?.classList.remove('hidden');
      }, { once: true });
      return;
    }

    errEl?.classList.add('hidden');
    stopHomeReviewsCarousel();
    showToast(`Bienvenido, ${res.user.name.split(' ')[0]}`);
    onLoginSuccess?.(res.user);
  });
}
