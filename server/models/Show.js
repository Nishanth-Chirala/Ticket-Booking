import mongoose from 'mongoose';

const showSchema = mongoose.Schema(
  {
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    theatre: { type: mongoose.Schema.Types.ObjectId, ref: 'Theatre' },
    screen: Number,
    endTime: Date,
    venue: String,
    movie: { type: String, required: true, ref: 'Movie' },
    showDateTime: { type: Date, required: true },
    showPrice: { type: Number, required: true },
    occupiedSeats: { type: Object, default: {} },
  },
  { minimize: false },
);

showSchema.index({ theatre: 1, screen: 1, showDateTime: 1, endTime: 1 });
const Show = mongoose.model('Show', showSchema);

export default Show;
