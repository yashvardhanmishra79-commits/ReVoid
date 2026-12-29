import mongoose from 'mongoose'

const { Schema } = mongoose

const matchResultSchema = new Schema(
  {
    match: { type: Schema.Types.ObjectId, ref: 'Match', required: true },
    tournament: { type: Schema.Types.ObjectId, ref: 'Tournament', required: true },
    registration: {
      type: Schema.Types.ObjectId,
      ref: 'TournamentRegistration',
      required: true,
    },
    placement: { type: Number, required: true, min: 1 },
    kills: { type: Number, required: true, min: 0 },
    points: { type: Number, required: true, min: 0 },
  },
  { timestamps: true },
)

matchResultSchema.index({ match: 1, registration: 1 }, { unique: true })
matchResultSchema.index({ tournament: 1, registration: 1 })

export default mongoose.model('MatchResult', matchResultSchema)
