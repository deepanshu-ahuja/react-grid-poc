import type { EmployeeInput } from '../services/employeeCrudApi'
import type { Employee } from '../types/employee'

const headers = ['id', 'name', 'email', 'department', 'role', 'location', 'salary', 'startDate', 'status'] as const
const importHeaders = headers.slice(1)

function escapeCell(value: unknown) {
  const text = String(value ?? '')
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

/**
 * Parse standard CSV quoting without adding a large spreadsheet dependency.
 * Quoted commas, escaped double quotes, and CRLF/LF line endings are supported.
 * Business-field validation remains on the server as the final authority.
 */
function parseRows(csv: string) {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false

  for (let index = 0; index < csv.length; index += 1) {
    const character = csv[index]
    if (character === '"' && quoted && csv[index + 1] === '"') {
      cell += '"'
      index += 1
    } else if (character === '"') {
      quoted = !quoted
    } else if (character === ',' && !quoted) {
      row.push(cell.trim())
      cell = ''
    } else if ((character === '\n' || character === '\r') && !quoted) {
      if (character === '\r' && csv[index + 1] === '\n') index += 1
      row.push(cell.trim())
      if (row.some(Boolean)) rows.push(row)
      row = []
      cell = ''
    } else {
      cell += character
    }
  }

  row.push(cell.trim())
  if (row.some(Boolean)) rows.push(row)
  return rows
}

export function exportEmployeesCsv(employees: Employee[], filename: string) {
  const lines = [headers.join(','), ...employees.map((employee) => headers.map((header) => escapeCell(employee[header])).join(','))]
  const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

/** Convert a user CSV into the same input contract used by normal create calls. */
export function parseEmployeeCsv(csv: string): EmployeeInput[] {
  const rows = parseRows(csv.replace(/^\uFEFF/, ''))
  const fileHeaders = rows.shift()?.map((header) => header.trim()) ?? []
  const missing = importHeaders.filter((header) => !fileHeaders.includes(header))
  if (missing.length) throw new Error(`CSV is missing columns: ${missing.join(', ')}`)

  return rows.map((values, rowIndex) => {
    const record = Object.fromEntries(fileHeaders.map((header, index) => [header, values[index] ?? '']))
    const salary = Number(record.salary)
    if (!Number.isFinite(salary)) throw new Error(`Row ${rowIndex + 2} has an invalid salary`)
    return {
      name: record.name,
      email: record.email,
      department: record.department as EmployeeInput['department'],
      role: record.role,
      location: record.location,
      salary,
      startDate: record.startDate,
      status: record.status as EmployeeInput['status'],
    }
  })
}
