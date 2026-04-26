const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema(
  {
    task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', required: true },
    volunteer: { type: mongoose.Schema.Types.ObjectId, ref: 'Volunteer', required: true },
    status: { type: String, enum: ['pending', 'matched', 'assigned', 'rejected'], default: 'pending' },
    matchScore: { type: Number, default: 0 },
  },
  { timestamps: true }
);

applicationSchema.index({ task: 1, volunteer: 1 }, { unique: true });

module.exports = mongoose.model('Application', applicationSchema);
