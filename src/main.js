import {
  clearRecoverySession,
  getAdminSession,
  getCurrentUser,
  logoutAdminSession,
  logoutUser,
  refreshCurrentUserFromSupabase,
  renderLoginView,
  renderRecoveryView,
  renderRegisterView,
  stopHomeReviewsCarousel,
  stopOtpCountdown
} from './modules/auth/index.js';
import {
  destroyAdminMap,
  refreshAdminDashboard,
  renderAdminLoginView,
  showAdminDashboard
} from './modules/admin/index.js';
import {
  refreshActiveRoleDashboardData,
  renderRoleDashboard,
  resolveTargetView
} from './modules/roles/index.js';
import {
  initLocalStorage,
  subscribeRealtimeSync
} from './services/supabase.js';
import {
  showToast,
  toggleHeaderSessionControls
} from './utils/ui.js';

let livePollInterval = null;

function getViewContainer() {
  return document.getElementById('view-container');
}

function clearModalsRoot() {
  const root = document.getElementById('modals-root');
  if (root) root.innerHTML = '';
}

function startDashboardLivePolling() {
  stopDashboardLivePolling();
  livePollInterval = setInterval(async () => {
    if (document.visibilityState !== 'visible') return;
    if (!document.getElementById('view-role-dashboard')) return;
    const activeUser = getCurrentUser();
    if (activeUser) {
      await refreshActiveRoleDashboardData(activeUser);
    }
  }, 5000);
}

function stopDashboardLivePolling() {
  if (livePollInterval) {
    clearInterval(livePollInterval);
    livePollInterval = null;
  }
}

async function navigateTo(target, options = {}) {
  const container = getViewContainer();
  if (!container) return;

  if (target !== 'admin') {
    destroyAdminMap();
  }
  if (target !== 'recovery') {
    stopOtpCountdown();
    clearRecoverySession();
  }
  if (target !== 'login') {
    stopHomeReviewsCarousel();
  }
  if (target !== 'passenger' && target !== 'driver') {
    stopDashboardLivePolling();
  }

  const adminSession = getAdminSession();
  let currentUser = getCurrentUser();

  if (target === 'auto') {
    if (currentUser && !adminSession) {
      currentUser = await refreshCurrentUserFromSupabase();
    }
    const resolved = resolveTargetView(currentUser, adminSession);
    target = resolved === 'landing' ? 'login' : resolved;
  }

  if (target === 'login') {
    toggleHeaderSessionControls(
      Boolean(currentUser || adminSession),
      currentUser ? currentUser.name.split(' ')[0] : adminSession ? 'Admin' : ''
    );
    renderLoginView(
      container,
      {
        onGoToRegister: () => navigateTo('register'),
        onGoToRecovery: () => navigateTo('recovery'),
        onLoginSuccess: () => navigateTo('auto')
      },
      options.prefillIdentifier || ''
    );
    return;
  }

  if (target === 'register') {
    toggleHeaderSessionControls(false);
    renderRegisterView(container, {
      onBackToLogin: () => navigateTo('login'),
      onRegisterSuccess: () => navigateTo('auto')
    });
    return;
  }

  if (target === 'recovery') {
    toggleHeaderSessionControls(false);
    renderRecoveryView(container, {
      onBackToLogin: () => navigateTo('login'),
      onRecovered: (identifier) => navigateTo('login', { prefillIdentifier: identifier })
    });
    return;
  }

  if (target === 'admin-login') {
    if (adminSession) {
      await navigateTo('admin');
      return;
    }
    toggleHeaderSessionControls(false);
    renderAdminLoginView(container, {
      onBack: () => navigateTo(currentUser ? 'auto' : 'login'),
      onAdminAuthenticated: () => navigateTo('admin')
    });
    return;
  }

  if (target === 'admin') {
    if (!adminSession) {
      await navigateTo('admin-login');
      return;
    }
    toggleHeaderSessionControls(true, 'Administrador');
    await showAdminDashboard(container, adminSession, {
      onGoPublic: () => navigateTo('login'),
      onLogoutAdmin: () => {
        logoutAdminSession();
        clearModalsRoot();
        showToast('Sesión administrativa cerrada.');
        navigateTo('login');
      },
      onUnauthorized: (reason) => {
        showToast(reason);
        navigateTo('login');
      }
    });
    return;
  }

  if (target === 'passenger' || target === 'driver') {
    if (!currentUser) {
      await navigateTo('login');
      return;
    }
    toggleHeaderSessionControls(true, `${currentUser.name.split(' ')[0]} (${currentUser.role})`);
    await renderRoleDashboard(container, currentUser, {
      onUnauthorized: (reason) => {
        showToast(reason);
        navigateTo('login');
      }
    });
    startDashboardLivePolling();
  }
}

function handleGlobalLogout() {
  stopDashboardLivePolling();
  stopHomeReviewsCarousel();
  stopOtpCountdown();
  destroyAdminMap();
  clearModalsRoot();
  logoutUser();
  logoutAdminSession();
  toggleHeaderSessionControls(false);
  showToast('Sesión cerrada.');
  navigateTo('login');
}

document.addEventListener('DOMContentLoaded', () => {
  initLocalStorage();

  document.getElementById('brand-home-trigger')?.addEventListener('click', () => {
    navigateTo('auto');
  });

  document.getElementById('btn-header-admin')?.addEventListener('click', () => {
    navigateTo('admin-login');
  });

  document.getElementById('btn-header-logout')?.addEventListener('click', handleGlobalLogout);

  subscribeRealtimeSync(async (eventType) => {
    if (eventType === 'DATABASE_RESET') {
      clearModalsRoot();
      navigateTo('login');
      return;
    }

    if (getAdminSession() && document.getElementById('view-admin')) {
      await refreshAdminDashboard();
      return;
    }

    const user = getCurrentUser();
    if (!user || !document.getElementById('view-role-dashboard')) return;

    if (
      eventType === 'RIDES_CHANGED' ||
      eventType === 'BOOKINGS_CHANGED' ||
      eventType === 'REVIEWS_CHANGED'
    ) {
      await refreshActiveRoleDashboardData(user);
      return;
    }

    const refreshed = await refreshCurrentUserFromSupabase();
    if (refreshed) {
      await refreshActiveRoleDashboardData(refreshed);
    }
  });

  navigateTo('auto');
});
