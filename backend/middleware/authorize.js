/**
 * Role-based authorization middleware factory.
 * Returns HTTP 403 if the authenticated user's role is not permitted.
 */
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you do not have permission to perform this action.'
      });
    }
    return next();
  };
}

module.exports = authorize;
