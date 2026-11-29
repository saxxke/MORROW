import fs from 'node:fs/promises'
import path from 'node:path'
import { config } from '../config.js'

export class ValidationError extends Error {
  statusCode = 400
  constructor(message: string) {
    super(message)
    this.name = 'ValidationError'
  }
}

export async function validateLocalRepoPath(inputPath: string): Promise<string> {
  const trimmed = inputPath.trim()
  if (!trimmed || trimmed.includes('\0')) {
    throw new ValidationError('Invalid repository path.')
  }

  const resolved = path.resolve(trimmed)

  if (config.allowedLocalRoot) {
    const allowedRoot = path.resolve(config.allowedLocalRoot)
    const relative = path.relative(allowedRoot, resolved)
    if (relative.startsWith('..') || path.isAbsolute(relative)) {
      throw new ValidationError(`Local repository path must be inside ${allowedRoot}.`)
    }
  }

  let stat
  try {
    stat = await fs.stat(resolved)
  } catch {
    throw new ValidationError(`Directory does not exist: ${resolved}`)
  }

  if (!stat.isDirectory()) {
    throw new ValidationError(`Path is not a directory: ${resolved}`)
  }

  const gitDir = path.join(resolved, '.git')
  try {
    await fs.stat(gitDir)
  } catch {
    throw new ValidationError(`Directory is not a Git repository (missing .git): ${resolved}`)
  }

  return resolved
}

export function validateGitHubUrl(inputUrl: string): {
  cloneUrl: string
  owner: string
  name: string
} {
  const trimmed = inputUrl.trim()
  if (!trimmed) {
    throw new ValidationError('GitHub repository URL is required.')
  }

  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    throw new ValidationError('Invalid URL format. Expected https://github.com/owner/repo')
  }

  if (parsed.protocol !== 'https:') {
    throw new ValidationError('Only HTTPS GitHub URLs are supported.')
  }

  if (parsed.hostname !== 'github.com' && parsed.hostname !== 'www.github.com') {
    throw new ValidationError('Only public github.com repositories are supported.')
  }

  if (parsed.username || parsed.password) {
    throw new ValidationError('Credentials in URLs are not permitted.')
  }

  const segments = parsed.pathname.replace(/\/+$/, '').split('/').filter(Boolean)
  if (segments.length < 2) {
    throw new ValidationError('URL must include owner and repository name (github.com/owner/repo).')
  }

  const owner = segments[0]
  const rawRepo = segments[1].replace(/\.git$/i, '')
  const safeSegment = /^[A-Za-z0-9_.-]+$/

  if (!safeSegment.test(owner) || !safeSegment.test(rawRepo)) {
    throw new ValidationError('Repository owner or name contains unsupported characters.')
  }

  return {
    cloneUrl: `https://github.com/${owner}/${rawRepo}.git`,
    owner,
    name: rawRepo,
  }
}
