import Joi from 'joi';

const mintRequestSchema = Joi.object({
  event_id: Joi.string().uuid().required(),
  user: Joi.object({
    first_name: Joi.string().required(),
    last_name: Joi.string().allow(null, ''),
    email: Joi.string().email().required(),
    wallet_address: Joi.string().pattern(/^0x[a-fA-F0-9]{40}$/).required()
  }).required(),
  prize: Joi.object({
    prize_id: Joi.string().required(),
    prize_name: Joi.string().required(),
    prize_type: Joi.string().valid('soulbound', 'rare', 'common').required(),
    image_url: Joi.string().uri().required()
  }).required(),
  timestamp: Joi.string().isoDate().required(),
  signature: Joi.string().required()
});

export function validateMintRequest(req, res, next) {
  const { error, value } = mintRequestSchema.validate(req.body, {
    abortEarly: false,
    stripUnknown: true
  });

  if (error) {
    const errors = error.details.map(detail => ({
      field: detail.path.join('.'),
      message: detail.message
    }));

    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  req.validatedBody = value;
  next();
}

