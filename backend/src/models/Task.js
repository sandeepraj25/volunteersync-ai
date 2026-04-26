const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema(
  {
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    requiredSkills: [{ type: String, required: true }],
    location: { type: String, required: true, trim: true },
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
        default: [0, 0],
      },
    },
    date: { type: Date, required: true },
    urgency: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
    volunteersNeeded: { type: Number, default: 1 },
    category: {
      type: String,
      enum: ['education', 'health', 'environment', 'food', 'disaster-relief', 'community'],
      required: true,
    },
    status: { type: String, enum: ['open', 'matched', 'assigned', 'closed'], default: 'open' },
    priorityScore: { type: Number, default: 0 },
    priorityLabel: { type: String, enum: ['Critical', 'High', 'Normal'], default: 'Normal' },
    priorityMeta: {
      urgencyPoints: { type: Number, default: 0 },
      volunteersInversePoints: { type: Number, default: 0 },
      timeRemainingPoints: { type: Number, default: 0 },
      categoryImportancePoints: { type: Number, default: 0 },
      volunteersAvailableCount: { type: Number, default: 0 },
      timeRemainingHours: { type: Number, default: 0 },
      updatedAt: { type: Date },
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

taskSchema.index({ geo: '2dsphere' });
taskSchema.index({ priorityScore: -1, urgency: 1, date: 1 });

module.exports = mongoose.model('Task', taskSchema);
