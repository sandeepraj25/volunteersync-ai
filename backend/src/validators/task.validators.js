const { z } = require('zod');

const taskCreateSchema = z.object({
  title: z.string().min(2),
  description: z.string().min(10),
  requiredSkills: z.union([z.array(z.string()), z.string()]),
  location: z.string().min(2),
  latitude: z.coerce.number().optional(),
  longitude: z.coerce.number().optional(),
  date: z.union([z.string(), z.number(), z.date()]),
  urgency: z.enum(['low', 'medium', 'high']).default('medium'),
  volunteersNeeded: z.number().int().min(1).max(200).default(1),
  category: z.enum(['education', 'health', 'environment', 'food', 'disaster-relief', 'community']),
  status: z.enum(['open', 'matched', 'assigned', 'closed']).optional(),
});

module.exports = { taskCreateSchema };
