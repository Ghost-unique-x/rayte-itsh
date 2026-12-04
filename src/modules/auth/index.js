export {
  getCurrentUser,
  refreshCurrentUserFromSupabase,
  setUserSession,
  logoutUser,
  loginWithCredentials,
  registerNewUser,
  requestOtpByEmail,
  verifyOtpAttempt,
  resetPasswordWithOtp,
  getAdminSession,
  loginAdminWithCredentials,
  logoutAdminSession
} from './authService.js';

export {
  renderLoginView,
  renderRegisterView,
  openForgotPasswordModal,
  openAdminLoginModal
} from './authViews.js';
