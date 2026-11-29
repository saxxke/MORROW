import dotenv from 'dotenv'

dotenv.config()

export const config = {
  port: Number(process.env.PORT ?? 3001),
  maxFiles: Number(process.env.MAX_FILES ?? 1200),
  maxFileBytes: Number(process.env.MAX_FILE_BYTES ?? 512 * 1024),
  maxCommits: Number(process.env.MAX_COMMITS ?? 1000),
  cloneTimeoutMs: Number(process.env.CLONE_TIMEOUT_MS ?? 60_000),
  allowedLocalRoot: process.env.ALLOWED_LOCAL_ROOT?.trim() || '',
}
