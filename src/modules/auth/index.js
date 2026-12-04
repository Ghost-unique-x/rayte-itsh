export {
  getCurrentUser,
  refreshCurrentUserFromSupabase,
  setUserSession,
  logoutUser,
  loginWithCredentials,
  activateUserAccountSession,
  registerNewUser,
  startEmailOtpRecovery,
  verifyRecoveryOtpCode,
  saveRecoveredPassword,
  clearRecoverySession,
  getAdminSession,
  loginAdminWithCredentials,
  logoutAdminSession
} from './authService.js';

export { renderLoginView, stopHomeReviewsCarousel } from './login.js';
export { renderRegisterView } from './register.js';
export { renderRecoveryView, stopOtpCountdown } from './recovery.js';
