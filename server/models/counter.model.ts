import { Schema, model } from 'mongoose'

const counterSchema = new Schema(
  {
    _id: { type: String, required: true },
    sequence: { type: Number, required: true, default: 0 },
  },
  { versionKey: false },
)

export const CounterModel = model('Counter', counterSchema)
