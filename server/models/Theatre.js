import mongoose from 'mongoose';

const theatreSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    city: { type: String, required: true },
    address: { type: String, required: true },
    pincode: { type: String, required: true, match: /^[1-9]\d{5}$/ },
    mapsUrl: String,
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    isActive: { type: Boolean, default: true },
    screenCount: { type: Number, default: 0 },
    scheduleVersion: { type: Number, default: 0, select: false },
  },
  { timestamps: true },
);

theatreSchema.index(
  { city: 1, name: 1, address: 1 },
  {
    unique: true,
    partialFilterExpression: { isActive: true, status: { $in: ['pending', 'approved'] } },
    collation: { locale: 'en', strength: 2 },
  },
);
export default mongoose.model('Theatre', theatreSchema);
