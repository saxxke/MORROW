import { execFile } from 'node:child_process'
import path from 'node:path'
import { promisify } from 'node:util'
import { config } from '../config.js'
import type { TrendPoint } from '../types.js'

const execFileAsync = promisify(execFile)

export interface FileGitStats {
  commits: number
  churn: number
  bugCommits: number
  contributors: Set<string>
}

export interface GitHistoryResult {
  branch: string
  totalCommits: number
  trackedFiles: string[]
  truncated: boolean
  fileStats: Map<string, FileGitStats>
  trend: TrendPoint[]
}

const IGNORED_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.svg',
  '.ico',
  '.woff',
  '.woff2',
  '.ttf',
  '.eot',
  '.mp4',
  '.mp3',
  '.zip',
  '.gz',
  '.tar',
  '.pdf',
  '.exe',
  '.dll',
  '.so',
  '.dylib',
  '.lock',
  '.map',
])

const IGNORED_FILENAMES = new Set([
  'package-lock.json',
  'yarn.lock',
  'pnpm-lock.yaml',
  'bun.lockb',
  'poetry.lock',
])

const IGNORED_DIRS = ['node_modules/', 'dist/', 'build/', '.git/', 'vendor/', '__pycache__/', '.next/']

const BUG_PATTERN = /\b(fix|fixed|fixes|bug|hotfix|patch|defect|crash|error|issue|resolve|revert)\b/i

function shouldAnalyzeFile(relPath: string): boolean {
  const normalized = relPath.replace(/\\/g, '/')
  if (IGNORED_DIRS.some((dir) => normalized.includes(dir))) return false
  const base = path.posix.basename(normalized)
  if (IGNORED_FILENAMES.has(base)) return false
  const ext = path.posix.extname(base).toLowerCase()
  if (IGNORED_EXTENSIONS.has(ext)) return false
  return true
}

async function runGit(repoPath: string, args: string[], timeoutMs = 30_000): Promise<string> {
  const { stdout } = await execFileAsync('git', args, {
    cwd: repoPath,
    timeout: timeoutMs,
    maxBuffer: 64 * 1024 * 1024,
  })
  return stdout
}

export async function clonePublicRepo(cloneUrl: string, destDir: string): Promise<void> {
  await execFileAsync(
    'git',
    ['clone', '--depth', '1', '--no-tags', '--single-branch', cloneUrl, destDir],
    {
      timeout: config.cloneTimeoutMs,
      maxBuffer: 16 * 1024 * 1024,
    },
  )
}

export async function analyzeGitHistory(repoPath: string): Promise<GitHistoryResult> {
  let branch = 'main'
  try {
    const out = await runGit(repoPath, ['rev-parse', '--abbrev-ref', 'HEAD'])
    if (out.trim()) branch = out.trim()
  } catch {
    branch = 'HEAD'
  }

  const lsOut = await runGit(repoPath, ['ls-files'])
  const allTracked = lsOut
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .filter(shouldAnalyzeFile)

  const truncated = allTracked.length > config.maxFiles
  const trackedFiles = allTracked.slice(0, config.maxFiles)
  const trackedSet = new Set(trackedFiles)

  const fileStats = new Map<string, FileGitStats>()
  const dailyBuckets = new Map<string, number>()
  let totalCommits = 0

  let logOut = ''
  try {
    logOut = await runGit(repoPath, [
      'log',
      `-n`,
      String(config.maxCommits),
      '--no-merges',
      '--numstat',
      '--format=@@@%H|%at|%an|%s',
    ])
  } catch {
    // Empty repository with no commits yet
    return {
      branch,
      totalCommits: 0,
      trackedFiles,
      truncated,
      fileStats,
      trend: [],
    }
  }

  let currentAuthor = 'unknown'
  let currentIsBug = false
  let currentDay = ''

  for (const line of logOut.split(/\r?\n/)) {
    if (line.startsWith('@@@')) {
      totalCommits++
      const parts = line.slice(3).split('|')
      const tsSec = Number(parts[1] ?? 0)
      currentAuthor = (parts[2] ?? 'unknown').trim() || 'unknown'
      const subject = parts.slice(3).join('|')
      currentIsBug = BUG_PATTERN.test(subject)
      currentDay = tsSec
        ? new Date(tsSec * 1000).toISOString().slice(5, 10)
        : 'N/A'
      if (!dailyBuckets.has(currentDay)) {
        dailyBuckets.set(currentDay, 0)
      }
      continue
    }

    if (!line.trim()) continue

    const cols = line.split('\t')
    if (cols.length < 3) continue

    const added = cols[0] === '-' ? 0 : Number(cols[0]) || 0
    const deleted = cols[1] === '-' ? 0 : Number(cols[1]) || 0
    const filePath = cols.slice(2).join('\t').trim()

    if (!trackedSet.has(filePath)) continue

    let stats = fileStats.get(filePath)
    if (!stats) {
      stats = { commits: 0, churn: 0, bugCommits: 0, contributors: new Set<string>() }
      fileStats.set(filePath, stats)
    }

    stats.commits += 1
    stats.churn += added + deleted
    if (currentIsBug) stats.bugCommits += 1
    stats.contributors.add(currentAuthor)

    if (currentDay) {
      dailyBuckets.set(currentDay, (dailyBuckets.get(currentDay) ?? 0) + 1)
    }
  }

  const trend: TrendPoint[] = Array.from(dailyBuckets.entries())
    .slice(0, 12)
    .reverse()
    .map(([d, v]) => ({ d, v }))

  return {
    branch,
    totalCommits,
    trackedFiles,
    truncated,
    fileStats,
    trend,
  }
}
