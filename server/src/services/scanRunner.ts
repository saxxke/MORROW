import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { config } from '../config.js'
import { analyzeSourceFile, detectLanguage } from './complexityAnalyzer.js'
import { analyzeGitHistory, clonePublicRepo } from './gitAnalyzer.js'
import { DEFAULT_RISK_WEIGHTS, normalizeFiles, type RawFileMetrics } from './riskEngine.js'
import { completeScan, failScan, updateScanProgress } from './scanStore.js'
import type { RepoScanResult } from '../types.js'

export interface ScanTarget {
  sourceType: 'local' | 'github'
  localPath?: string
  cloneUrl?: string
  owner: string
  name: string
}

export function startScanAsync(scanId: string, target: ScanTarget): void {
  void runScan(scanId, target)
}

async function runScan(scanId: string, target: ScanTarget): Promise<void> {
  let tempDir: string | null = null
  let repoPath = target.localPath ?? ''

  try {
    if (target.sourceType === 'github' && target.cloneUrl) {
      updateScanProgress(scanId, {
        status: 'cloning',
        step: 1,
        totalSteps: 4,
        percent: 15,
        message: `Shallow-cloning ${target.owner}/${target.name}...`,
      })
      tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'morrow-scan-'))
      await clonePublicRepo(target.cloneUrl, tempDir)
      repoPath = tempDir
    } else {
      updateScanProgress(scanId, {
        status: 'cloning',
        step: 1,
        totalSteps: 4,
        percent: 15,
        message: 'Validating local Git repository...',
      })
    }

    updateScanProgress(scanId, {
      status: 'git_history',
      step: 2,
      totalSteps: 4,
      percent: 40,
      message: 'Reading Git commit history and churn...',
    })
    const gitData = await analyzeGitHistory(repoPath)

    updateScanProgress(scanId, {
      status: 'static_analysis',
      step: 3,
      totalSteps: 4,
      percent: 70,
      message: `Running static complexity analysis on ${gitData.trackedFiles.length} files...`,
    })

    const rawFiles: RawFileMetrics[] = []
    let unsupportedFiles = 0

    for (const relPath of gitData.trackedFiles) {
      const fullPath = path.join(repoPath, relPath)
      let stat
      try {
        stat = await fs.stat(fullPath)
      } catch {
        continue
      }
      if (!stat.isFile()) continue

      const gitStats = gitData.fileStats.get(relPath)
      const commits = gitStats?.commits ?? 0
      const rawChurn = gitStats?.churn ?? 0
      const bugCommits = gitStats?.bugCommits ?? 0
      const contributors = gitStats?.contributors.size ?? 0

      if (stat.size > config.maxFileBytes) {
        const language = detectLanguage(relPath)
        unsupportedFiles++
        rawFiles.push({
          path: relPath,
          loc: Math.round(stat.size / 40),
          language,
          analysisSupported: false,
          complexityNote: `File exceeds ${Math.round(config.maxFileBytes / 1024)} KB analysis limit; scored from Git history`,
          rawComplexity: 0,
          functionCount: 0,
          avgFunctionLoc: 0,
          functions: [],
          commits,
          rawChurn,
          bugCommits,
          contributors,
        })
        continue
      }

      let content = ''
      try {
        content = await fs.readFile(fullPath, 'utf8')
      } catch {
        continue
      }

      if (content.includes('\0')) continue

      const staticRes = analyzeSourceFile(relPath, content)
      if (!staticRes.analysisSupported) unsupportedFiles++

      rawFiles.push({
        path: relPath,
        loc: staticRes.loc,
        language: staticRes.language,
        analysisSupported: staticRes.analysisSupported,
        complexityNote: staticRes.complexityNote,
        rawComplexity: staticRes.rawComplexity,
        functionCount: staticRes.functionCount,
        avgFunctionLoc: staticRes.avgFunctionLoc,
        functions: staticRes.functions,
        commits,
        rawChurn,
        bugCommits,
        contributors,
      })
    }

    updateScanProgress(scanId, {
      status: 'scoring',
      step: 4,
      totalSteps: 4,
      percent: 90,
      message: 'Normalizing signals and computing risk scores...',
    })

    const normalizedFiles = normalizeFiles(rawFiles)
    const totalLoc = normalizedFiles.reduce((sum, f) => sum + f.loc, 0)

    const result: RepoScanResult = {
      repo: {
        owner: target.owner,
        name: target.name,
        branch: gitData.branch,
        scannedAt: 'Just now',
        totalCommits: gitData.totalCommits,
        isMock: false,
        sourceType: target.sourceType,
        sourceLocation: target.sourceType === 'local' ? target.localPath : target.cloneUrl,
      },
      files: normalizedFiles,
      trend: gitData.trend,
      summary: {
        filesAnalyzed: normalizedFiles.length,
        totalLoc,
        unsupportedFiles,
        truncated: gitData.truncated,
      },
      defaultWeights: DEFAULT_RISK_WEIGHTS,
    }

    completeScan(scanId, result)
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Repository scan failed unexpectedly.'
    failScan(scanId, message)
  } finally {
    if (tempDir) {
      await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {})
    }
  }
}
