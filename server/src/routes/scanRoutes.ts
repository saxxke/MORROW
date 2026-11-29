import path from 'node:path'
import { Router, type NextFunction, type Request, type Response } from 'express'
import { buildMarkdownReport, buildReportPayload } from '../services/reportService.js'
import { startScanAsync } from '../services/scanRunner.js'
import { createScan, getScan } from '../services/scanStore.js'
import { validateGitHubUrl, validateLocalRepoPath, ValidationError } from '../utils/validation.js'

export const scanRouter = Router()

scanRouter.post('/scan', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { sourceType, target } = req.body as {
      sourceType?: 'local' | 'github'
      target?: string
    }

    if (sourceType !== 'local' && sourceType !== 'github') {
      throw new ValidationError('sourceType must be "local" or "github".')
    }
    if (typeof target !== 'string' || !target.trim()) {
      throw new ValidationError('target repository path or GitHub URL is required.')
    }

    if (sourceType === 'local') {
      const localPath = await validateLocalRepoPath(target)
      const folderName = path.basename(localPath) || 'local-repo'
      const record = createScan('local', localPath)
      startScanAsync(record.id, {
        sourceType: 'local',
        localPath,
        owner: 'local',
        name: folderName,
      })
      res.status(202).json({ scanId: record.id, progress: record.progress })
      return
    }

    const { cloneUrl, owner, name } = validateGitHubUrl(target)
    const record = createScan('github', cloneUrl)
    startScanAsync(record.id, {
      sourceType: 'github',
      cloneUrl,
      owner,
      name,
    })
    res.status(202).json({ scanId: record.id, progress: record.progress })
  } catch (err) {
    next(err)
  }
})

scanRouter.get('/scan/:id/progress', (req: Request, res: Response) => {
  const record = getScan(String(req.params.id))
  if (!record) {
    res.status(404).json({ error: 'Scan not found.' })
    return
  }
  res.json({
    progress: record.progress,
    error: record.error,
  })
})

scanRouter.get('/scan/:id', (req: Request, res: Response) => {
  const record = getScan(String(req.params.id))
  if (!record) {
    res.status(404).json({ error: 'Scan not found.' })
    return
  }
  res.json({
    id: record.id,
    sourceType: record.sourceType,
    createdAt: record.createdAt,
    progress: record.progress,
    result: record.result ?? null,
    error: record.error ?? null,
  })
})

scanRouter.get('/scan/:id/report', (req: Request, res: Response) => {
  const record = getScan(String(req.params.id))
  if (!record) {
    res.status(404).json({ error: 'Scan not found.' })
    return
  }
  if (record.progress.status !== 'completed' || !record.result) {
    res.status(409).json({ error: 'Scan is not completed yet.' })
    return
  }

  const format = String(req.query.format ?? 'json').toLowerCase()
  const baseName = `${record.result.repo.name}-risk-report`

  if (format === 'md' || format === 'markdown') {
    const markdown = buildMarkdownReport(record)
    res.setHeader('Content-Type', 'text/markdown; charset=utf-8')
    res.setHeader('Content-Disposition', `attachment; filename="${baseName}.md"`)
    res.send(markdown)
    return
  }

  const payload = buildReportPayload(record)
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Content-Disposition', `attachment; filename="${baseName}.json"`)
  res.json(payload)
})
