import path from 'node:path'
import ts from 'typescript'
import type { FunctionMetric } from '../types.js'

export interface StaticAnalysisResult {
  loc: number
  language: string
  analysisSupported: boolean
  complexityNote?: string
  rawComplexity: number
  functionCount: number
  avgFunctionLoc: number
  functions: FunctionMetric[]
}

const LANGUAGE_MAP: Record<string, string> = {
  '.ts': 'TypeScript',
  '.tsx': 'TSX',
  '.js': 'JavaScript',
  '.jsx': 'JSX',
  '.mjs': 'JavaScript',
  '.cjs': 'JavaScript',
  '.py': 'Python',
  '.java': 'Java',
  '.c': 'C',
  '.h': 'C/C++ Header',
  '.cpp': 'C++',
  '.cc': 'C++',
  '.hpp': 'C++',
  '.css': 'CSS',
  '.scss': 'SCSS',
  '.html': 'HTML',
  '.json': 'JSON',
  '.md': 'Markdown',
  '.yml': 'YAML',
  '.yaml': 'YAML',
}

export function detectLanguage(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase()
  return LANGUAGE_MAP[ext] ?? (ext ? ext.slice(1).toUpperCase() : 'Text')
}

function countNonEmptyLines(content: string): number {
  let count = 0
  for (const line of content.split(/\r?\n/)) {
    if (line.trim().length > 0) count++
  }
  return count
}

function getTsScriptKind(ext: string): ts.ScriptKind {
  switch (ext) {
    case '.tsx':
      return ts.ScriptKind.TSX
    case '.jsx':
      return ts.ScriptKind.JSX
    case '.js':
    case '.mjs':
    case '.cjs':
      return ts.ScriptKind.JS
    default:
      return ts.ScriptKind.TS
  }
}

function getFunctionName(node: ts.Node, sourceFile: ts.SourceFile): string {
  if (
    (ts.isFunctionDeclaration(node) || ts.isMethodDeclaration(node)) &&
    node.name
  ) {
    return `${node.name.getText(sourceFile)}()`
  }
  if (ts.isConstructorDeclaration(node)) {
    return 'constructor()'
  }
  if (
    (ts.isArrowFunction(node) || ts.isFunctionExpression(node)) &&
    node.parent
  ) {
    if (ts.isVariableDeclaration(node.parent) && ts.isIdentifier(node.parent.name)) {
      return `${node.parent.name.text}()`
    }
    if (ts.isPropertyAssignment(node.parent) && ts.isIdentifier(node.parent.name)) {
      return `${node.parent.name.text}()`
    }
  }
  return 'anonymous()'
}

function isFunctionLike(node: ts.Node): boolean {
  return (
    ts.isFunctionDeclaration(node) ||
    ts.isMethodDeclaration(node) ||
    ts.isArrowFunction(node) ||
    ts.isFunctionExpression(node) ||
    ts.isConstructorDeclaration(node)
  )
}

function isDecisionNode(node: ts.Node): boolean {
  switch (node.kind) {
    case ts.SyntaxKind.IfStatement:
    case ts.SyntaxKind.ForStatement:
    case ts.SyntaxKind.ForInStatement:
    case ts.SyntaxKind.ForOfStatement:
    case ts.SyntaxKind.WhileStatement:
    case ts.SyntaxKind.DoStatement:
    case ts.SyntaxKind.CaseClause:
    case ts.SyntaxKind.CatchClause:
    case ts.SyntaxKind.ConditionalExpression:
      return true
    case ts.SyntaxKind.BinaryExpression: {
      const bin = node as ts.BinaryExpression
      return (
        bin.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken ||
        bin.operatorToken.kind === ts.SyntaxKind.BarBarToken ||
        bin.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken
      )
    }
    default:
      return false
  }
}

function analyzeJsTs(filePath: string, content: string, language: string): StaticAnalysisResult {
  const ext = path.extname(filePath).toLowerCase()
  const sourceFile = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, true, getTsScriptKind(ext))
  const loc = countNonEmptyLines(content)

  const functions: FunctionMetric[] = []
  let topLevelBranches = 0

  function countBodyComplexity(root: ts.Node): number {
    let branches = 1
    function walk(n: ts.Node) {
      if (n !== root && isFunctionLike(n)) {
        return
      }
      if (isDecisionNode(n)) {
        branches++
      }
      ts.forEachChild(n, walk)
    }
    ts.forEachChild(root, walk)
    return branches
  }

  function visit(node: ts.Node) {
    if (isFunctionLike(node)) {
      const start = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line
      const end = sourceFile.getLineAndCharacterOfPosition(node.getEnd()).line
      const fnLoc = Math.max(1, end - start + 1)
      const fnComplexity = countBodyComplexity(node)
      functions.push({
        name: getFunctionName(node, sourceFile),
        complexity: fnComplexity,
        loc: fnLoc,
      })
    } else if (isDecisionNode(node)) {
      let insideFn = false
      let p = node.parent
      while (p) {
        if (isFunctionLike(p)) {
          insideFn = true
          break
        }
        p = p.parent
      }
      if (!insideFn) topLevelBranches++
    }
    ts.forEachChild(node, visit)
  }

  visit(sourceFile)

  const sortedFunctions = [...functions].sort((a, b) => b.complexity - a.complexity)
  const totalFnComplexity = functions.reduce((sum, fn) => sum + fn.complexity, 0)
  const rawComplexity = Math.max(1, totalFnComplexity + topLevelBranches)
  const avgFunctionLoc = functions.length
    ? Math.round(functions.reduce((sum, fn) => sum + (fn.loc ?? 0), 0) / functions.length)
    : 0

  return {
    loc,
    language,
    analysisSupported: true,
    rawComplexity,
    functionCount: functions.length,
    avgFunctionLoc,
    functions: sortedFunctions.slice(0, 6),
  }
}

function analyzePython(content: string): StaticAnalysisResult {
  const loc = countNonEmptyLines(content)
  const lines = content.split(/\r?\n/)
  const functions: FunctionMetric[] = []

  let currentFn: { name: string; indent: number; startLine: number; complexity: number } | null = null
  let moduleBranches = 0

  const branchRegex = /\b(if|elif|for|while|except|and|or|case)\b/g

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i]
    const trimmed = raw.trim()
    if (!trimmed || trimmed.startsWith('#')) continue

    const indent = raw.length - raw.trimStart().length
    const clean = trimmed.replace(/(['"])(?:\\.|(?!\1).)*\1/g, '').split('#')[0]

    if (currentFn && indent <= currentFn.indent && !trimmed.startsWith('def ') && !trimmed.startsWith('async def ')) {
      functions.push({
        name: `${currentFn.name}()`,
        complexity: currentFn.complexity,
        loc: Math.max(1, i - currentFn.startLine),
      })
      currentFn = null
    }

    const defMatch = clean.match(/^(?:async\s+)?def\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(/)
    if (defMatch) {
      if (currentFn) {
        functions.push({
          name: `${currentFn.name}()`,
          complexity: currentFn.complexity,
          loc: Math.max(1, i - currentFn.startLine),
        })
      }
      currentFn = { name: defMatch[1], indent, startLine: i, complexity: 1 }
      continue
    }

    const matches = clean.match(branchRegex)
    const branchHits = matches ? matches.length : 0
    if (currentFn) {
      currentFn.complexity += branchHits
    } else {
      moduleBranches += branchHits
    }
  }

  if (currentFn) {
    functions.push({
      name: `${currentFn.name}()`,
      complexity: currentFn.complexity,
      loc: Math.max(1, lines.length - currentFn.startLine),
    })
  }

  const sortedFunctions = [...functions].sort((a, b) => b.complexity - a.complexity)
  const rawComplexity = Math.max(
    1,
    functions.reduce((sum, fn) => sum + fn.complexity, 0) + moduleBranches,
  )
  const avgFunctionLoc = functions.length
    ? Math.round(functions.reduce((sum, fn) => sum + (fn.loc ?? 0), 0) / functions.length)
    : 0

  return {
    loc,
    language: 'Python',
    analysisSupported: true,
    rawComplexity,
    functionCount: functions.length,
    avgFunctionLoc,
    functions: sortedFunctions.slice(0, 6),
  }
}

function analyzeCFamily(content: string, language: string): StaticAnalysisResult {
  const loc = countNonEmptyLines(content)
  const stripped = content
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '')
    .replace(/(["'])(?:\\.|(?!\1).)*\1/g, '""')

  const branchTokens = stripped.match(/\b(if|else\s+if|for|while|case|catch)\b|&&|\|\||\?/g)
  const rawComplexity = Math.max(1, 1 + (branchTokens ? branchTokens.length : 0))

  const fnMatches = Array.from(
    stripped.matchAll(/\b([A-Za-z_][A-Za-z0-9_]*)\s*\([^;{}]*\)\s*\{/g),
  )
    .map((m) => m[1])
    .filter((name) => !['if', 'for', 'while', 'switch', 'catch'].includes(name))

  const uniqueFns = Array.from(new Set(fnMatches)).slice(0, 6)
  const approxPerFn = uniqueFns.length ? Math.max(1, Math.round(rawComplexity / uniqueFns.length)) : 0

  return {
    loc,
    language,
    analysisSupported: true,
    complexityNote: 'Heuristic branch analysis for C-family syntax',
    rawComplexity,
    functionCount: fnMatches.length,
    avgFunctionLoc: fnMatches.length ? Math.round(loc / fnMatches.length) : 0,
    functions: uniqueFns.map((name) => ({ name: `${name}()`, complexity: approxPerFn })),
  }
}

export function analyzeSourceFile(filePath: string, content: string): StaticAnalysisResult {
  const ext = path.extname(filePath).toLowerCase()
  const language = detectLanguage(filePath)

  if (['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs'].includes(ext)) {
    return analyzeJsTs(filePath, content, language)
  }
  if (ext === '.py') {
    return analyzePython(content)
  }
  if (['.java', '.c', '.cpp', '.cc', '.h', '.hpp'].includes(ext)) {
    return analyzeCFamily(content, language)
  }

  return {
    loc: countNonEmptyLines(content),
    language,
    analysisSupported: false,
    complexityNote: `Static complexity not supported for ${language}; scored from Git history`,
    rawComplexity: 0,
    functionCount: 0,
    avgFunctionLoc: 0,
    functions: [],
  }
}
