import { Schema, model } from 'mongoose'

const employeeSchema = new Schema(
  {
    employeeId: { type: Number, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true, index: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    department: { type: String, required: true, index: true },
    role: { type: String, required: true },
    location: { type: String, required: true, index: true },
    salary: { type: Number, required: true, index: true },
    startDate: { type: Date, required: true, index: true },
    status: { type: String, enum: ['Active', 'On leave', 'Inactive'], required: true, index: true },
  },
  { timestamps: true, versionKey: false },
)

employeeSchema.index({ name: 'text', email: 'text', department: 'text', role: 'text', location: 'text' })

// Keep Mongo internals out of API responses and expose the numeric domain ID
// expected by both grid libraries.
employeeSchema.set('toJSON', {
  transform: (_document, result) => {
    const output = result as Record<string, unknown>
    output.id = output.employeeId
    delete output._id
    delete output.employeeId
    return result
  },
})

export const EmployeeModel = model('Employee', employeeSchema)
