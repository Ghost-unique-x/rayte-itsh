export {
  getCurrentUser,
  refreshCurrentUserFromSupabase,
  setUserSession,
  logoutUser,
  loginWithCredentials,
  registerNewUser,
  generateRecoveryFolio,
  verifyRecoveryFolio,
  saveRecoveredPassword,
  clearRecoverySession,
  getAdminSession,
  loginAdminWithCredentials,
  logoutAdminSession
} from './authService.js';

export { renderLoginView } from './login.js';
export { renderRegisterView } from './register.js';
export { renderRecoveryView } from './recovery.js';
