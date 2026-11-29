import crypto from 'node:crypto'
import type { RepoScanResult, ScanProgress, ScanRecord } from '../types.js'

const scans = new Map<string, ScanRecord>()

export function createScan(sourceType: 'local' | 'github', target: string): ScanRecord {
  const id = crypto.randomUUID()
  const record: ScanRecord = {
    id,
    sourceType,
    target,
    createdAt: new Date().toISOString(),
    progress: {
      scanId: id,
      status: 'queued',
      step: 0,
      totalSteps: 4,
      percent: 5,
      message: 'Scan queued',
    },
  }
  scans.set(id, record)
  return record
}

export function getScan(id: string): ScanRecord | undefined {
  return scans.get(id)
}

export function updateScanProgress(id: string, patch: Omit<ScanProgress, 'scanId'>): void {
  const record = scans.get(id)
  if (!record) return
  record.progress = { scanId: id, ...patch }
}

export function completeScan(id: string, result: RepoScanResult): void {
  const record = scans.get(id)
  if (!record) return
  record.result = result
  record.progress = {
    scanId: id,
    status: 'completed',
    step: 4,
    totalSteps: 4,
    percent: 100,
    message: `Analyzed ${result.files.length} files`,
  }
}

export function failScan(id: string, errorMessage: string): void {
  const record = scans.get(id)
  if (!record) return
  record.error = errorMessage
  record.progress = {
    scanId: id,
    status: 'failed',
    step: record.progress.step,
    totalSteps: 4,
    percent: record.progress.percent,
    message: errorMessage,
  }
}
