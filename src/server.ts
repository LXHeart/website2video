import { createApp } from './api.js'
import * as pipeline from './pipeline.js'

const app = createApp({
  pipeline,
  adminPassword: process.env.ADMIN_PASSWORD || '',
  seedPhone: process.env.SEED_PHONE,
  dataDir: process.env.DATA_DIR,
})
const address = await app.listen({
  host: process.env.HOST || '127.0.0.1',
  port: Number(process.env.PORT || 3000),
})
console.log('Listening on', address)
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => void app.close())
