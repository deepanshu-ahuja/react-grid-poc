import employees from '../../src/data/employees.json' with { type: 'json' }
import { connectDatabase, disconnectDatabase } from '../config/database.js'
import { CounterModel } from '../models/counter.model.js'
import { EmployeeModel } from '../models/employee.model.js'

async function seed() {
  await connectDatabase()
  // Seeding intentionally resets this POC database. Never run this script
  // against a production MONGODB_URI.
  await EmployeeModel.deleteMany({})
  await EmployeeModel.insertMany(employees.map(({ id, startDate, ...employee }) => ({ ...employee, employeeId: id, startDate: new Date(startDate) })))
  await CounterModel.findByIdAndUpdate(
    'employeeId',
    { $set: { sequence: Math.max(...employees.map(({ id }) => id)) } },
    { upsert: true },
  )
  console.log(`Seeded ${employees.length} employees`)
  await disconnectDatabase()
}

seed().catch(async (error) => {
  console.error('Seed failed', error)
  await disconnectDatabase()
  process.exit(1)
})
