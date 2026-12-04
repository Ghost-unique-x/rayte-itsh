export {
  ROLES,
  PERMISSIONS,
  PERMISSION_LABELS,
  ROLE_DEFINITIONS,
  getRoleMetadata,
  hasPermission,
  getVerificationStatus,
  getAuthorizedVehicleCapacity
} from './roleConfig.js';

export {
  requireRole,
  requirePermission,
  resolveTargetView
} from './roleGuard.js';

export {
  renderRoleDashboard,
  renderPermissionsMatrixHtml
} from './roleViews.js';
