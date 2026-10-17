import ApiError from '../utils/ApiError.js';

/**
 * Creates a middleware that validates request body against a Zod schema.
 * @param {import('zod').ZodSchema} schema
 */
const validateRequest = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);

  if (!result.success) {
    const errors = result.error.errors.map((err) => ({
      field: err.path.join('.'),
      message: err.message,
    }));

    throw ApiError.badRequest('Validation failed', errors);
  }

  req.validatedBody = result.data;
  next();
};

export default validateRequest;
