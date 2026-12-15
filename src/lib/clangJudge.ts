import type { CParamKind, JsonValue, Problem, RunResult, CaseResult } from '../types'
import { inferHint } from './hints'
import type { WasRunRequest, WasRunResponse } from './wasiRunner.worker'
import { MEMORY_EXCEEDED_MESSAGE, STDOUT_EXCEEDED_MESSAGE } from './limits'

type CompileFn = (job: {
  source: string
  fileName: string
  flags: string[]
}) => Promise<{ compileOutput: string; module: WebAssembly.Module | null }>

const BROWSERCC_CDN = 'https://cdn.jsdelivr.net/npm/browsercc@0.1.1/dist/index.js'

/** Per test-case wall-time limit for WASI execution (ms). */
export const RUN_TIMEOUT_MS = 2500

/** Wall-time limit for one compile job (ms). */
export const COMPILE_TIMEOUT_MS = 45000

/** Wall-time limit for loading the browsercc entry (ms). */
export const TOOLCHAIN_LOAD_TIMEOUT_MS = 60000

/** WASM linear-memory ceiling (bytes). Enforced via linker --max-memory. */
export const MEMORY_LIMIT_BYTES = 32 * 1024 * 1024

/** Cap captured stdout+stderr per case (bytes). */
export const MAX_STDOUT_BYTES = 256 * 1024

/** Truncate long compiler diagnostics shown in the UI. */
export const MAX_COMPILE_OUTPUT_CHARS = 8000

export const TIMEOUT_MESSAGE = '运行超时（可能死循环）'
export const EMPTY_SUBMIT_MESSAGE = '提交内容为空：请编写完整 C 程序（含 main）。'
export const MISSING_MAIN_MESSAGE = '未找到 main 函数：请编写完整 C 程序（含 main）。'
export const COMPILE_TIMEOUT_MESSAGE = '编译超时：请简化代码后重试。'
export const TOOLCHAIN_TIMEOUT_MESSAGE = '工具链加载超时：请检查网络后刷新重试。'
export const CANCELLED_MESSAGE = '已取消：检测到新的提交。'
export { MEMORY_EXCEEDED_MESSAGE, STDOUT_EXCEEDED_MESSAGE }

let compilePromise: Promise<CompileFn> | null = null
// Reuse the most recent successful compilation, never a running WASI instance.
// Function mode embeds its test cases in source, so different suites won't collide.
let lastBuild: { source: string; module: WebAssembly.Module } | undefined

/** Monotonic generation so a newer submit cancels in-flight work. */
let activeRunId = 0
const activeWorkers = new Set<Worker>()

export function cancelActiveRun(): void {
  activeRunId += 1
  for (const w of activeWorkers) {
    try {
      w.terminate()
    } catch {
      /* ignore */
    }
  }
  activeWorkers.clear()
}

function isCancelled(runId: number): boolean {
  return runId !== activeRunId
}

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), ms)
    promise.then(
      (v) => {
        clearTimeout(timer)
        resolve(v)
      },
      (e) => {
        clearTimeout(timer)
        reject(e)
      },
    )
  })
}

function truncateCompileOutput(text: string): string {
  const t = text.trim()
  if (t.length <= MAX_COMPILE_OUTPUT_CHARS) return t
  return `${t.slice(0, MAX_COMPILE_OUTPUT_CHARS)}\n…（编译输出过长，已截断）`
}

function classifyHostError(msg: string): string {
  if (/运行超时|死循环/.test(msg)) return TIMEOUT_MESSAGE
  if (/内存超限|out of memory|Unable to grow|failed to grow|oom/i.test(msg)) {
    return MEMORY_EXCEEDED_MESSAGE
  }
  if (/输出超限/.test(msg)) return STDOUT_EXCEEDED_MESSAGE
  if (/已取消/.test(msg)) return CANCELLED_MESSAGE
  return msg
}

async function getCompile(): Promise<CompileFn> {
  if (!compilePromise) {
    compilePromise = (async () => {
      const mod = (await withTimeout(
        import(/* @vite-ignore */ BROWSERCC_CDN) as Promise<{
          compile: CompileFn
        }>,
        TOOLCHAIN_LOAD_TIMEOUT_MS,
        TOOLCHAIN_TIMEOUT_MESSAGE,
      )) as { compile: CompileFn }
      return mod.compile
    })().catch((error) => {
      compilePromise = null
      throw error
    })
  }
  return compilePromise
}

function looksLikeTreeArr(a: JsonValue): a is (number | null)[] {
  return Array.isArray(a) && (a.length === 0 || a.every((x) => x === null || typeof x === 'number'))
}

function isMatrix(v: JsonValue): v is JsonValue[][] {
  return Array.isArray(v) && v.every((row) => Array.isArray(row))
}

/** Display / compare form without JSON brackets. */
export function formatStdoutValue(v: JsonValue): string {
  if (v === null) return 'NULL'
  if (typeof v === 'boolean') return v ? 'true' : 'false'
  if (typeof v === 'number') {
    if (Number.isInteger(v)) return String(v)
    return String(v)
  }
  if (typeof v === 'string') return v
  if (Array.isArray(v)) {
    if (v.length === 0) return ''
    if (isMatrix(v)) {
      return v
        .map((row) =>
          (row as JsonValue[]).map((x) => (x === '' ? '""' : formatStdoutValue(x as JsonValue))).join(' '),
        )
        .join('\n')
    }
    return v.map((x) => (x === '' ? '""' : formatStdoutValue(x as JsonValue))).join(' ')
  }
  return String(v)
}

function formatToken(v: JsonValue): string {
  if (v === null) return 'NULL'
  if (typeof v === 'boolean') return v ? '1' : '0'
  return String(v)
}

function formatSequence(arr: JsonValue[]): string {
  return arr.map((x) => formatToken(x as JsonValue)).join(' ')
}

function formatArgBlock(arg: JsonValue, kind: CParamKind | undefined): string {
  if (kind === 'bool' || typeof arg === 'boolean') {
    return (arg as boolean) ? '1' : '0'
  }
  if (kind === 'string' || typeof arg === 'string') {
    return String(arg)
  }
  if (kind === 'int' || kind === 'float' || typeof arg === 'number') {
    return String(arg)
  }
  if (
    kind === 'int_matrix' ||
    kind === 'string_matrix' ||
    (Array.isArray(arg) && arg.length && isMatrix(arg))
  ) {
    const rows = arg as JsonValue[][]
    // Each row on its own line; trailing blank line ends the matrix argument.
    return rows.length ? rows.map((row) => formatSequence(row as JsonValue[])).join('\n') + '\n' : ''
  }
  if (Array.isArray(arg)) {
    // tree / int_array / tree-like — empty → blank line
    return formatSequence(arg as JsonValue[])
  }
  return String(arg)
}

function prepareArgKind(
  mode: string,
  argIndex: number,
  arg: JsonValue,
  paramKind: CParamKind | undefined,
): CParamKind {
  if (paramKind) return paramKind
  if (looksLikeTreeArr(arg)) {
    if (mode === 'raw' || mode === 'raw_tree_return') return 'int_array'
    if (mode === 'trees' || mode === 'trees_return') return 'tree'
    if (mode === 'value' || mode === 'tree_return' || mode === 'serialize' || mode === 'lca') {
      return argIndex === 0 ? 'tree' : 'int'
    }
  }
  if (typeof arg === 'number') {
    return Number.isInteger(arg) ? 'int' : 'float'
  }
  if (typeof arg === 'boolean') return 'bool'
  if (typeof arg === 'string') return 'string'
  if (Array.isArray(arg) && arg.every((x) => Array.isArray(x))) return 'int_matrix'
  if (Array.isArray(arg) && arg.every((x) => typeof x === 'number')) return 'int_array'
  return 'int'
}

/** Build stdin for one test case from problem ABI + args (token dialect). */
export function formatStdin(problem: Problem, args: JsonValue[]): string {
  const mode = problem.judgeMode ?? 'value'
  const blocks: string[] = []

  if (mode === 'lca') {
    blocks.push(formatSequence((args[0] as JsonValue[]) ?? []))
    blocks.push(String(args[1]))
    blocks.push(String(args[2]))
    return blocks.join('\n') + '\n'
  }

  if (mode === 'serialize') {
    blocks.push(formatSequence((args[0] as JsonValue[]) ?? []))
    return blocks.join('\n') + '\n'
  }

  const paramKinds = problem.cAbi?.params?.map((p) => p.kind) ?? []
  args.forEach((arg, ai) => {
    const kind = prepareArgKind(mode, ai, arg, paramKinds[ai])
    blocks.push(formatArgBlock(arg, kind))
  })
  return blocks.join('\n') + '\n'
}

function deepEq(a: JsonValue, b: JsonValue): boolean {
  if (typeof a === 'number' && typeof b === 'number') {
    if (Number.isNaN(a) && Number.isNaN(b)) return true
    return Math.abs(a - b) < 1e-6
  }
  if (a === null && b === null) return true
  if (typeof a === 'boolean' && typeof b === 'boolean') return a === b
  if (typeof a === 'boolean' && typeof b === 'number') return Number(a) === b
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false
    return a.every((x, i) => deepEq(x as JsonValue, b[i] as JsonValue))
  }
  return a === b || JSON.stringify(a) === JSON.stringify(b)
}

function parseToken(tok: string): JsonValue {
  if (/^null$/i.test(tok) || /^nil$/i.test(tok)) return null
  if (/^true$/i.test(tok)) return true
  if (/^false$/i.test(tok)) return false
  if (/^-?\d+(\.\d+)?([eE][-+]?\d+)?$/.test(tok)) return Number(tok)
  return tok
}

function tokenizeAll(text: string): string[] {
  return text
    .trim()
    .split(/[\s,]+/)
    .map((t) => t.replace(/^\[|\]$/g, ''))
    .filter((t) => t.length > 0)
}

/**
 * Parse stdout against the expected shape.
 * Flat lists accept space- or newline-separated tokens; matrices prefer
 * one row per line, and also accept a flat token stream partitioned by
 * expected row lengths.
 */
function parseStdout(raw: string, expected: JsonValue): { value?: JsonValue; error?: string } {
  const text = raw
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
  const trimmed = text.trim()

  if (Array.isArray(expected)) {
    if (expected.length === 0) {
      return { value: tokenizeAll(text).map(parseToken) }
    }

    if (isMatrix(expected)) {
      if (expected.some((row) => row.some((v) => typeof v === 'string'))) {
        const rows = trimmed.split('\n').map((line) =>
          line
            .trim()
            .split(/\s+/)
            .map((token) => (token === '""' ? '' : token)),
        )
        return { value: rows }
      }
      const lines = text
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l.length > 0)
      if (lines.length === expected.length) {
        return {
          value: lines.map((line) => tokenizeAll(line).map(parseToken)),
        }
      }
      const toks = tokenizeAll(text)
      const rows: JsonValue[] = []
      let i = 0
      for (const row of expected) {
        const n = (row as JsonValue[]).length
        rows.push(toks.slice(i, i + n).map(parseToken))
        i += n
      }
      if (toks.length === 0 && expected.every((r) => (r as JsonValue[]).length === 0)) {
        return { value: expected.map(() => []) }
      }
      if (i !== toks.length) {
        return { error: '输出的元素个数与矩阵大小不符' }
      }
      return { value: rows }
    }

    if (expected.every((x) => typeof x === 'string')) {
      return { value: tokenizeAll(text) }
    }
    // Flat array (numbers / nulls / mixed tokens)
    if (!trimmed) return { value: [] }
    return { value: tokenizeAll(text).map(parseToken) }
  }

  if (!trimmed && expected === '') return { value: '' }
  if (!trimmed) return { error: '程序无 stdout 输出' }

  // Strings can contain spaces. Other scalar results must be a single token.
  if (typeof expected === 'string') {
    // Strip optional surrounding quotes
    const unquoted = trimmed.replace(/^"(.*)"$/s, '$1')
    return { value: unquoted }
  }

  const toks = tokenizeAll(text)
  if (toks.length === 0) return { error: '程序无 stdout 输出' }
  if (toks.length !== 1) return { error: '只应输出一个值，请去掉调试信息和多余数字。' }
  return { value: parseToken(toks[0]) }
}

function hasMainFunction(source: string): boolean {
  // Strip // and /* */ comments roughly, then look for main(
  const noBlock = source.replace(/\/\*[\s\S]*?\*\//g, ' ')
  const noLine = noBlock.replace(/\/\/.*$/gm, ' ')
  return /\bmain\s*\(/.test(noLine)
}

const COMPILE_FLAGS = [
  '-std=c++17',
  '-fno-exceptions',
  '-O0',
  '-Wno-unused-variable',
  '-Wno-unused-function',
  // Cap WASM linear memory so runaway malloc / recursion cannot grow forever.
  `-Wl,--max-memory=${MEMORY_LIMIT_BYTES}`,
]

/**
 * Run compiled WASM in a dedicated worker so a busy-loop can be aborted
 * with worker.terminate() without freezing the UI thread.
 */
async function runWasm(
  module: WebAssembly.Module,
  stdinText: string,
  runId: number,
  timeoutMs: number = RUN_TIMEOUT_MS,
): Promise<{ stdout: string; stderr: string }> {
  if (isCancelled(runId)) throw new Error(CANCELLED_MESSAGE)

  const worker = new Worker(new URL('./wasiRunner.worker.ts', import.meta.url), { type: 'module' })
  activeWorkers.add(worker)

  return new Promise((resolve, reject) => {
    let settled = false
    const finish = (fn: () => void) => {
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      activeWorkers.delete(worker)
      try {
        worker.terminate()
      } catch {
        /* ignore */
      }
      fn()
    }

    const timer = window.setTimeout(() => {
      finish(() => reject(new Error(TIMEOUT_MESSAGE)))
    }, timeoutMs)

    worker.onmessage = (ev: MessageEvent<WasRunResponse>) => {
      finish(() => {
        if (isCancelled(runId)) {
          reject(new Error(CANCELLED_MESSAGE))
          return
        }
        const data = ev.data
        if (!data.ok) {
          reject(new Error(classifyHostError(data.error || '运行失败')))
          return
        }
        resolve({ stdout: data.stdout, stderr: data.stderr })
      })
    }

    worker.onerror = (err) => {
      finish(() => {
        if (isCancelled(runId)) {
          reject(new Error(CANCELLED_MESSAGE))
          return
        }
        reject(new Error(classifyHostError(err.message || 'Worker 运行失败')))
      })
    }

    try {
      const req: WasRunRequest = {
        module,
        stdin: stdinText,
        maxStdoutBytes: MAX_STDOUT_BYTES,
        memoryLimitBytes: MEMORY_LIMIT_BYTES,
      }
      worker.postMessage(req)
    } catch (e) {
      finish(() => {
        reject(e instanceof Error ? e : new Error(String(e)))
      })
    }
  })
}

export async function runProblem(
  problem: Problem,
  userCode: string,
  functionMode = false,
): Promise<RunResult> {
  // New submit cancels any previous in-flight judge.
  cancelActiveRun()
  const runId = activeRunId

  const failCompile = (compileError: string): RunResult => ({
    ok: false,
    compileError,
    cases: [],
    passedCount: 0,
    totalCount: problem.tests.length,
  })

  if (!userCode.trim()) {
    return failCompile(EMPTY_SUBMIT_MESSAGE)
  }
  if (functionMode && hasMainFunction(userCode)) {
    return failCompile('函数模式只需要填写指定函数。若已编写 main，请切换到完整程序。')
  }
  if (!functionMode && !hasMainFunction(userCode)) {
    return failCompile(MISSING_MAIN_MESSAGE)
  }

  let compile: CompileFn
  try {
    compile = await getCompile()
    if (isCancelled(runId)) return failCompile(CANCELLED_MESSAGE)
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    if (msg === TOOLCHAIN_TIMEOUT_MESSAGE || msg === COMPILE_TIMEOUT_MESSAGE) {
      return failCompile(msg)
    }
    return failCompile(`工具链加载失败：${msg}`)
  }

  const source = functionMode
    ? (await import('./functionHarness')).buildJudgeSource(problem, userCode)
    : userCode
  let compiled: { compileOutput: string; module: WebAssembly.Module | null }
  try {
    compiled =
      lastBuild?.source === source
        ? { compileOutput: '', module: lastBuild.module }
        : await withTimeout(
            compile({
              source,
              fileName: 'solution.cpp',
              flags: COMPILE_FLAGS,
            }),
            COMPILE_TIMEOUT_MS,
            COMPILE_TIMEOUT_MESSAGE,
          )
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    if (msg === COMPILE_TIMEOUT_MESSAGE) return failCompile(msg)
    return failCompile(`编译器异常：${msg}`)
  }

  if (isCancelled(runId)) return failCompile(CANCELLED_MESSAGE)

  if (!compiled.module) {
    const raw = compiled.compileOutput?.trim() || '编译失败（无详细输出）'
    return failCompile(truncateCompileOutput(raw))
  }
  lastBuild = { source, module: compiled.module }

  // The original function harness emits one JSON object for the full suite.
  // Execute it in the same time-limited worker as a full C program.
  let functionCases: { actual: JsonValue }[] | undefined
  if (functionMode) {
    try {
      const run = await runWasm(compiled.module, '', runId)
      functionCases = JSON.parse(run.stdout).cases
      if (functionCases?.length !== problem.tests.length) throw new Error('测试数量与题目不一致')
    } catch (e) {
      return failCompile(
        e instanceof SyntaxError ? '函数模式请用 return 返回结果，移除 printf 调试输出。' : String(e),
      )
    }
  }

  const cases: CaseResult[] = []
  for (let index = 0; index < problem.tests.length; index++) {
    if (isCancelled(runId)) {
      return {
        ok: false,
        compileError: CANCELLED_MESSAGE,
        cases,
        passedCount: cases.filter((c) => c.passed).length,
        totalCount: problem.tests.length,
      }
    }

    const t = problem.tests[index]
    const stdin = formatStdin(problem, t.args)
    let stdout = ''
    let runError: string | undefined
    try {
      const result = functionCases ? null : await runWasm(compiled.module, stdin, runId)
      stdout = result?.stdout ?? ''
      if (!stdout.trim() && result?.stderr.trim()) {
        runError = classifyHostError(result.stderr.trim())
      }
    } catch (e) {
      runError = classifyHostError(e instanceof Error ? e.message : String(e))
    }

    if (runError === CANCELLED_MESSAGE || isCancelled(runId)) {
      return {
        ok: false,
        compileError: CANCELLED_MESSAGE,
        cases,
        passedCount: cases.filter((c) => c.passed).length,
        totalCount: problem.tests.length,
      }
    }

    const expected = t.expected
    let actual: JsonValue | undefined
    let error = runError
    if (functionCases) actual = functionCases[index].actual
    else if (!error) {
      const parsed = parseStdout(stdout, expected)
      if (parsed.error) error = parsed.error
      else actual = parsed.value
    }

    const passed = !error && actual !== undefined && deepEq(expected, actual as JsonValue)
    const hint = passed
      ? undefined
      : t.hint || (!error && problem.lesson?.trap) || inferHint(expected, actual, error)
    cases.push({
      index,
      passed,
      sample: !!t.sample,
      inputLabel: stdin.trimEnd(),
      expected,
      actual: actual as JsonValue | undefined,
      error,
      hint,
    })
  }

  const passedCount = cases.filter((c) => c.passed).length
  return {
    ok: passedCount === cases.length && cases.length > 0,
    cases,
    passedCount,
    totalCount: cases.length,
  }
}
