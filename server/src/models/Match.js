import mongoose from 'mongoose'

const { Schema } = mongoose

const matchSchema = new Schema(
  {
    tournament: { type: Schema.Types.ObjectId, ref: 'Tournament', required: true },
    stage: { type: String, trim: true, maxlength: 60, default: 'Main Stage' },
    matchNumber: { type: Number, required: true, min: 1 },
    scheduledAt: { type: Date, required: true },
    status: {
      type: String,
      enum: ['SCHEDULED', 'LIVE', 'COMPLETED', 'CANCELLED'],
      default: 'SCHEDULED',
      required: true,
    },
    roomId: { type: String, trim: true, maxlength: 100 },
    roomPassword: { type: String, trim: true, maxlength: 100 },
    notes: { type: String, trim: true, maxlength: 2000 },
  },
  { timestamps: true },
)

matchSchema.index({ tournament: 1, matchNumber: 1 }, { unique: true })
matchSchema.index({ tournament: 1, scheduledAt: 1 })

export default mongoose.model('Match', matchSchema)
