const ApiError = require('../utils/ApiError');

/**
 * Validates req.body, req.params, and/or req.query using Zod schemas.
 */
function validate(schemas) {
  return (req, _res, next) => {
    const errors = [];

    for (const target of ['params', 'query', 'body']) {
      if (!schemas[target]) continue;
      const result = schemas[target].safeParse(req[target]);
      if (!result.success) {
        for (const issue of result.error.issues) {
          errors.push({
            location: target,
            path: issue.path.join('.') || target,
            message: issue.message,
          });
        }
      } else {
        req[target] = result.data;
      }
    }

    if (errors.length > 0) {
      return next(new ApiError(400, 'Validation failed', errors));
    }
    return next();
  };
}

module.exports = { validate };
