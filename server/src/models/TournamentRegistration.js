import mongoose from 'mongoose'

const { Schema } = mongoose

const tournamentRegistrationSchema = new Schema(
  {
    tournament: { type: Schema.Types.ObjectId, ref: 'Tournament', required: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    teamName: { type: String, trim: true, maxlength: 60 },
    teamMembers: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    status: {
      type: String,
      enum: ['REGISTERED', 'WAITLISTED', 'CANCELLED'],
      default: 'REGISTERED',
      required: true,
    },
  },
  { timestamps: true },
)

tournamentRegistrationSchema.index({ tournament: 1, user: 1 }, { unique: true })
tournamentRegistrationSchema.index({ tournament: 1, status: 1 })

export default mongoose.model('TournamentRegistration', tournamentRegistrationSchema)
