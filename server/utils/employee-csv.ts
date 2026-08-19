const headers = ['id', 'name', 'email', 'department', 'role', 'location', 'salary', 'startDate', 'status'] as const

function escapeCell(value: unknown) {
  const text = value instanceof Date ? value.toISOString() : String(value ?? '')
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

/** Generate a UTF-8 CSV on the server so unloaded selected rows can be exported. */
export function createEmployeeCsv(rows: Array<Record<string, unknown>>) {
  const lines = [
    headers.join(','),
    ...rows.map((row) => headers.map((header) => escapeCell(row[header])).join(',')),
  ]
  return `\uFEFF${lines.join('\n')}`
}
