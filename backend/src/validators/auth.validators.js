const { z } = require('zod');

const signupSchema = z.object({
  name: z.string().min(2),
  orgName: z.string().min(2).optional(),
  email: z.string().email(),
  password: z.string().min(6),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

module.exports = { signupSchema, loginSchema };
