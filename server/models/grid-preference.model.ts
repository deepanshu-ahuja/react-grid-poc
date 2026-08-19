import { Schema, model } from 'mongoose'
import { gridPreferenceKeys } from '../schemas/grid-preference.schema.js'

const gridPreferenceSchema = new Schema(
  {
    userId: { type: String, required: true, trim: true },
    gridKey: { type: String, enum: gridPreferenceKeys, required: true },
    schemaVersion: { type: Number, required: true },
    // Grid libraries expose serializable nested state whose shape can evolve.
    // Zod validates the stable envelope before this Mixed value reaches Mongo.
    state: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true, versionKey: false },
)

gridPreferenceSchema.index({ userId: 1, gridKey: 1 }, { unique: true })

export const GridPreferenceModel = model('GridPreference', gridPreferenceSchema)
