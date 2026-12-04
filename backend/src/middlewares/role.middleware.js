const { ApiError } = require('../utils/apiResponse');

function authorizeRoles(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return next(new ApiError(403, 'Forbidden: insufficient role permissions'));
    }
    next();
  };
}

module.exports = { authorizeRoles };
