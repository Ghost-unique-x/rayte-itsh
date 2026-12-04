import {
  getAdminSession,
  getCurrentUser,
  logoutAdminSession,
  logoutUser,
  openAdminLoginModal,
  refreshCurrentUserFromSupabase,
  renderLoginView,
  renderRegisterView
} from './modules/auth/index.js';
import {
  destroyAdminMap,
  refreshAdminDashboard,
  showAdminDashboard
} from './modules/admin/index.js';
import {
  renderRoleDashboard,
  resolveTargetView
} from './modules/roles/index.js';
import {
  renderLandingView,
  stopLandingReviewsAutoPlay
} from './modules/landing/landingView.js';
import {
  initLocalStorage,
  subscribeRealtimeSync
} from './services/supabase.js';
import {
  showToast,
  toggleHeaderSessionControls
} from './utils/ui.js';

function getViewContainer() {
  return document.getElementById('view-container');
}

function clearModalsRoot() {
  const root = document.getElementById('modals-root');
  if (root) root.innerHTML = '';
}

function getActiveSessionBannerInfo() {
  const adminSession = getAdminSession();
  if (adminSession) {
    return { label: adminSession.title || 'Administrador' };
  }
  const user = getCurrentUser();
  if (user) {
    return { label: user.name.split(' ')[0] || user.role };
  }
  return null;
}

function openAdminAccessModal() {
  openAdminLoginModal({
    onAdminAuthenticated: () => {
      navigateTo('admin');
    }
  });
}

async function navigateTo(target, options = {}) {
  const container = getViewContainer();
  if (!container) return;

  if (target !== 'landing') {
    stopLandingReviewsAutoPlay();
  }
  if (target !== 'admin') {
    destroyAdminMap();
  }

  const adminSession = getAdminSession();
  let currentUser = getCurrentUser();

  if (target === 'auto') {
    if (currentUser && !adminSession) {
      currentUser = await refreshCurrentUserFromSupabase();
    }
    target = resolveTargetView(currentUser, adminSession);
  }

  if (target === 'landing') {
    const activeInfo = getActiveSessionBannerInfo();
    toggleHeaderSessionControls(Boolean(activeInfo));
    renderLandingView(container, {
      activeSessionInfo: options.forcePublic ? activeInfo : null,
      onResumePanel: () => navigateTo('auto'),
      onShowLogin: () => navigateTo('login'),
      onShowRegister: () => navigateTo('register'),
      onOpenAdminLogin: openAdminAccessModal,
      onResetData: () => navigateTo('landing')
    });
    return;
  }

  if (target === 'login') {
    toggleHeaderSessionControls(false);
    renderLoginView(container, {
      onBackToLanding: () => navigateTo('landing', { forcePublic: true }),
      onGoToRegister: () => navigateTo('register'),
      onLoginSuccess: () => navigateTo('auto'),
      onOpenAdminLogin: openAdminAccessModal
    });
    return;
  }

  if (target === 'register') {
    toggleHeaderSessionControls(false);
    renderRegisterView(container, {
      onBackToLanding: () => navigateTo('landing', { forcePublic: true }),
      onGoToLogin: () => navigateTo('login'),
      onRegisterSuccess: () => navigateTo('auto')
    });
    return;
  }

  if (target === 'admin') {
    if (!adminSession) {
      openAdminAccessModal();
      return;
    }
    toggleHeaderSessionControls(true);
    await showAdminDashboard(container, adminSession, {
      onGoLanding: () => navigateTo('landing', { forcePublic: true }),
      onLogoutAdmin: () => {
        logoutAdminSession();
        clearModalsRoot();
        showToast('Sesión administrativa cerrada.');
        navigateTo('landing');
      },
      onUnauthorized: (reason) => {
        showToast(reason);
        navigateTo('landing');
      }
    });
    return;
  }

  if (target === 'passenger' || target === 'driver') {
    if (!currentUser) {
      navigateTo('login');
      return;
    }
    toggleHeaderSessionControls(true);
    await renderRoleDashboard(container, currentUser, {
      onUnauthorized: (reason) => {
        showToast(reason);
        navigateTo('landing');
      }
    });
  }
}

function handleGlobalLogout() {
  destroyAdminMap();
  clearModalsRoot();
  logoutUser();
  logoutAdminSession();
  toggleHeaderSessionControls(false);
  showToast('Sesión cerrada.');
  navigateTo('landing');
}

document.addEventListener('DOMContentLoaded', () => {
  initLocalStorage();

  document.getElementById('brand-home-trigger')?.addEventListener('click', () => {
    navigateTo('landing', { forcePublic: Boolean(getActiveSessionBannerInfo()) });
  });

  document.getElementById('btn-header-logout')?.addEventListener('click', handleGlobalLogout);

  subscribeRealtimeSync(async (eventType) => {
    if (eventType === 'DATABASE_RESET') {
      clearModalsRoot();
      navigateTo('landing');
      showToast('Base de datos local reiniciada.');
      return;
    }

    if (getAdminSession() && document.getElementById('view-admin')) {
      await refreshAdminDashboard();
      return;
    }

    const user = getCurrentUser();
    if (!user || !document.getElementById('view-role-dashboard')) return;

    if (eventType === 'RIDE_CANCELLED') {
      showToast('⚠️ Un viaje ha sido cancelado por el conductor.');
    } else if (eventType === 'BOOKING_CONFIRMED' && user.role === 'pasajero') {
      showToast('🎉 ¡Tu lugar ha sido confirmado por el conductor!');
    } else if (eventType === 'BOOKING_CREATED' && user.role === 'conductor') {
      showToast('🔔 ¡Nuevo pasajero preconfirmó su lugar en tu Rayte!');
    }

    const refreshed = await refreshCurrentUserFromSupabase();
    if (refreshed) {
      await navigateTo(resolveTargetView(refreshed, null));
    }
  });

  navigateTo('auto');
});
