const mongoose = require('mongoose');

const volunteerSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    latitude: { type: Number },
    longitude: { type: Number },
    geo: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number],
        default: undefined,
      },
    },
    skills: [{ type: String, required: true }],
    availability: {
      type: String,
      enum: ['weekdays', 'weekends', 'full-time', 'part-time'],
      required: true,
    },
    preferredCause: {
      type: String,
      enum: ['education', 'health', 'environment', 'food', 'disaster-relief', 'community'],
      required: true,
    },
    embedding: [{ type: Number }],
    embeddingMeta: {
      provider: { type: String, default: '' },
      textHash: { type: String, default: '' },
      updatedAt: { type: Date },
    },
  },
  { timestamps: true }
);

volunteerSchema.index({ geo: '2dsphere' });

module.exports = mongoose.model('Volunteer', volunteerSchema);
