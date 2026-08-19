import { CounterModel } from '../models/counter.model.js'
import { EmployeeModel } from '../models/employee.model.js'
import type { EmployeeBulkStatus, EmployeeInput, EmployeeUpdate } from '../schemas/employee.schema.js'

function toEmployeeResponse(document: Record<string, unknown>) {
  const { _id, employeeId, ...employee } = document
  void _id
  return { ...employee, id: employeeId }
}

// Seed data uses readable numeric IDs. The counter prevents two concurrent
// create requests from receiving the same next ID.
async function ensureEmployeeCounter() {
  const existing = await CounterModel.findById('employeeId')
  if (!existing) {
    const latest = await EmployeeModel.findOne().sort({ employeeId: -1 }).select('employeeId').lean()
    const currentMaximum = latest?.employeeId ?? 0
    try {
      await CounterModel.create({ _id: 'employeeId', sequence: currentMaximum })
    } catch {
      // Another request initialized the counter first.
    }
  }
}

async function allocateEmployeeIds(count: number) {
  await ensureEmployeeCounter()
  const counter = await CounterModel.findByIdAndUpdate(
    'employeeId',
    { $inc: { sequence: count } },
    { new: true },
  )
  if (!counter) throw new Error('Could not allocate an employee ID')
  const firstId = counter.sequence - count + 1
  return Array.from({ length: count }, (_, index) => firstId + index)
}

export async function createEmployee(input: EmployeeInput) {
  const [employeeId] = await allocateEmployeeIds(1)
  const employee = await EmployeeModel.create({ ...input, employeeId })
  return employee.toJSON()
}

export async function bulkCreateEmployees(inputs: EmployeeInput[]) {
  // Reserve one continuous ID range in a single atomic counter update, then
  // insert the validated rows together instead of allocating one ID per query.
  const employeeIds = await allocateEmployeeIds(inputs.length)
  const employees = await EmployeeModel.insertMany(inputs.map((input, index) => ({ ...input, employeeId: employeeIds[index] })))
  return employees.map((employee) => employee.toJSON())
}

export async function bulkUpdateEmployeeStatus({ ids, status }: EmployeeBulkStatus) {
  // Return matched and modified separately: a matched employee may already have
  // the requested status, which is not an error and should be explained by UI.
  const result = await EmployeeModel.updateMany(
    { employeeId: { $in: ids } },
    { $set: { status } },
    { runValidators: true },
  )
  return { requested: ids.length, matched: result.matchedCount, modified: result.modifiedCount, status }
}

export async function findEmployee(employeeId: number) {
  const employee = await EmployeeModel.findOne({ employeeId }).lean()
  return employee ? toEmployeeResponse(employee) : null
}

export async function listAllEmployees() {
  const employees = await EmployeeModel.find().sort({ employeeId: 1 }).lean()
  return employees.map((employee) => toEmployeeResponse(employee))
}

export async function replaceEmployee(employeeId: number, input: EmployeeInput) {
  const employee = await EmployeeModel.findOneAndReplace(
    { employeeId },
    { ...input, employeeId },
    { new: true, runValidators: true },
  ).lean()
  return employee ? toEmployeeResponse(employee) : null
}

export async function updateEmployee(employeeId: number, input: EmployeeUpdate) {
  const employee = await EmployeeModel.findOneAndUpdate(
    { employeeId },
    { $set: input },
    { new: true, runValidators: true },
  ).lean()
  return employee ? toEmployeeResponse(employee) : null
}

export async function deleteEmployee(employeeId: number) {
  return EmployeeModel.findOneAndDelete({ employeeId }).lean()
}
