import { app } from './app.js'
import { connectDatabase, disconnectDatabase } from './config/database.js'
import { env } from './config/env.js'

async function start() {
  await connectDatabase()
  const server = app.listen(env.port, () => console.log(`API listening on http://localhost:${env.port}`))

  const shutdown = () => server.close(async () => {
    await disconnectDatabase()
    process.exit(0)
  })

  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
}

start().catch((error) => {
  console.error('Failed to start API', error)
  process.exit(1)
})
