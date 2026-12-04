export {
  ROLES,
  PERMISSIONS,
  ROLE_DEFINITIONS,
  getRoleMetadata,
  hasPermission,
  getAuthorizedVehicleCapacity,
  getVerificationStatus
} from './roleConfig.js';

export {
  requireRole,
  requirePermission,
  resolveTargetView
} from './roleGuard.js';

export {
  renderPassengerDashboard,
  renderDriverDashboard,
  renderRoleDashboard,
  refreshActiveRoleDashboardData
} from './dashboards.js';
