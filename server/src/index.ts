import cors from 'cors'
import express, { type NextFunction, type Request, type Response } from 'express'
import { config } from './config.js'
import { scanRouter } from './routes/scanRoutes.js'
import { ValidationError } from './utils/validation.js'

const app = express()

app.use(cors())
app.use(express.json({ limit: '1mb' }))

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'morrow-analyzer',
    timestamp: new Date().toISOString(),
  })
})

app.use('/api', scanRouter)

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ValidationError) {
    res.status(err.statusCode).json({ error: err.message })
    return
  }
  const message = err instanceof Error ? err.message : 'Internal server error'
  res.status(500).json({ error: message })
})

app.listen(config.port, () => {
  console.log(`[morrow-server] listening on http://localhost:${config.port}`)
})
