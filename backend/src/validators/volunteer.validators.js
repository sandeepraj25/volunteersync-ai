const { z } = require('zod');

const volunteerCreateSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(7),
  city: z.string().min(2),
  latitude: z.coerce.number().optional(),
  longitude: z.coerce.number().optional(),
  skills: z.union([z.array(z.string()), z.string()]),
  availability: z.enum(['weekdays', 'weekends', 'full-time', 'part-time']),
  preferredCause: z.enum(['education', 'health', 'environment', 'food', 'disaster-relief', 'community']),
});

module.exports = { volunteerCreateSchema };
