import mongoose from 'mongoose'

const { Schema } = mongoose

const tournamentSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 100 },
    slug: { type: String, required: true, trim: true, lowercase: true, unique: true },
    description: { type: String, required: true, trim: true, maxlength: 4000 },
    gameCompatibility: {
      type: String,
      enum: ['FFI', 'FFM', 'BOTH'],
      required: true,
    },
    mode: {
      type: String,
      enum: ['SOLO', 'DUO', 'SQUAD', 'CLASH_SQUAD'],
      required: true,
    },
    status: {
      type: String,
      enum: ['DRAFT', 'UPCOMING', 'REGISTRATION_OPEN', 'ONGOING', 'COMPLETED', 'CANCELLED'],
      default: 'DRAFT',
      required: true,
    },
    startAt: { type: Date, required: true },
    registrationEndsAt: { type: Date, required: true },
    maxParticipants: { type: Number, required: true, min: 1, max: 10000 },
    registeredCount: { type: Number, default: 0, min: 0 },
    participantIds: {
      type: [{ type: Schema.Types.ObjectId, ref: 'User' }],
      default: [],
      select: false,
    },
    activeRegistrationIds: { type: [{ type: Schema.Types.ObjectId }], default: [], select: false },
    entryFee: { type: Number, default: 0, min: 0 },
    prizePool: { type: String, trim: true, maxlength: 100 },
    rules: { type: String, trim: true, maxlength: 8000 },
    map: { type: String, trim: true, maxlength: 100 },
    serverRegion: { type: String, trim: true, maxlength: 100 },
    thumbnail: { type: String, trim: true, maxlength: 2048 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
)

tournamentSchema.index({ status: 1, startAt: 1 })
tournamentSchema.index({ gameCompatibility: 1, mode: 1 })
tournamentSchema.index({ title: 'text', description: 'text' })

export default mongoose.model('Tournament', tournamentSchema)
