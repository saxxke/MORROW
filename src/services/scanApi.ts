import type { RepoScanResult, ScanProgress } from '../types/analysis'

export async function startRepositoryScan(
  sourceType: 'local' | 'github',
  target: string,
): Promise<{ scanId: string; progress: ScanProgress }> {
  const res = await fetch('/api/scan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sourceType, target }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.error || `Scan request failed (${res.status})`)
  }
  return data as { scanId: string; progress: ScanProgress }
}

export async function getScanProgress(
  scanId: string,
): Promise<{ progress: ScanProgress; error?: string }> {
  const res = await fetch(`/api/scan/${encodeURIComponent(scanId)}/progress`)
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.error || `Failed to fetch scan progress (${res.status})`)
  }
  return data as { progress: ScanProgress; error?: string }
}

export async function getScanResult(
  scanId: string,
): Promise<{ id: string; result: RepoScanResult | null; error: string | null }> {
  const res = await fetch(`/api/scan/${encodeURIComponent(scanId)}`)
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.error || `Failed to fetch scan result (${res.status})`)
  }
  return data as { id: string; result: RepoScanResult | null; error: string | null }
}

export function getReportDownloadUrl(scanId: string, format: 'json' | 'md'): string {
  return `/api/scan/${encodeURIComponent(scanId)}/report?format=${format}`
}
