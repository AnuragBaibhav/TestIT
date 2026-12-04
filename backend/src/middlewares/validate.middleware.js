const { ApiError } = require('../utils/apiResponse');

function validate(schema) {
  return (req, _res, next) => {
    const { value, error } = schema.validate(req.body, { abortEarly: false, stripUnknown: true });
    if (error) {
      const msg = error.details.map((d) => d.message).join(', ');
      return next(new ApiError(400, msg));
    }
    req.body = value;
    next();
  };
}

module.exports = { validate };
