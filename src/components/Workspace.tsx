import { useEffect, useRef, useState } from 'react'
import type { Problem, RunResult } from '../types'
import { treeTemplates } from '../data/treeTemplates'
import { read, write } from '../lib/progress'
import { chapter, numberOf, type Navigation } from '../lib/catalog'
import { cancelActiveRun, runProblem } from '../lib/clangJudge'
import { CodeEditor } from './CodeEditor'
import { ProblemText } from './ProblemText'
import { TestResults } from './TestResults'
import { Icon } from './Icon'

type Props = Navigation & { problem: Problem; list: Problem[]; onSolved: () => void }
const basic =
  '#include <stdio.h>\n#include <stdlib.h>\n\nint main(void) {\n    // 读取输入，计算并输出结果\n    return 0;\n}\n'
const draftKey = (id: string, fn: boolean) => (fn ? 'draft:c:' : 'draft:c-blank:') + id

export default function Workspace(props: Props) {
  const { problem: p, list, saved, toggle, dark, theme, solved } = props
  const index = list.indexOf(p)
  const groups = chapter(p.topic)
  const [fn, setFn] = useState(() => !!treeTemplates[p.id] && read('mode') === 'fn')
  const [mobile, setMobile] = useState(false)
  function navigate(i: number) {
    if (list[i]) location.hash = 'p/' + list[i].id
  }
  return (
    <div className="practice">
      <header className="workspaceHead">
        <div className="left">
          <a href="#bank" className="brand">
            <Icon name="tree" />
            枝径 TreePath
          </a>
          <a href="#bank" className="bankBack">
            <Icon name="layers" />
            题库
          </a>
        </div>
        <div className="stepper">
          <button className="plain" disabled={!index} onClick={() => navigate(index - 1)} aria-label="上一题">
            <Icon name="left" />
            <span>上一题</span>
          </button>
          <select
            aria-label="跳转题目"
            value={p.id}
            onChange={(e) => (location.hash = 'p/' + e.target.value)}
          >
            {list.map((item, i) => (
              <option key={item.id} value={item.id}>
                {p === item
                  ? (groups ? groups + ' · ' : '') + '第 ' + (i + 1) + ' 题（共 ' + list.length + ' 题）'
                  : numberOf(item) + ' ' + item.title}
                {solved.has(item.id) ? ' ✓' : ''}
              </option>
            ))}
          </select>
          <button
            className="plain"
            disabled={index === list.length - 1}
            onClick={() => navigate(index + 1)}
            aria-label="下一题"
          >
            <span>下一题</span>
            <Icon name="right" />
          </button>
        </div>
        <div className="tools">
          <button
            className="ico"
            aria-pressed={saved.has(p.id)}
            aria-label={saved.has(p.id) ? '取消收藏' : '收藏本题'}
            onClick={() => toggle(p.id)}
          >
            <Icon name="mark" />
          </button>
          <button className="ico" aria-label="切换主题" onClick={theme}>
            <Icon name={dark ? 'sun' : 'moon'} />
          </button>
          <button className="primary mobileToggle" onClick={() => setMobile(!mobile)}>
            {mobile ? '查看题目' : '写代码'}
          </button>
          <button className="primary desktopSubmit" type="submit" form="solution">
            <Icon name="play" />
            提交
          </button>
        </div>
      </header>
      <main className={'workspace ' + (mobile ? 'coding' : 'reading')}>
        <ProblemText key={fn ? 'fn-text' : 'program-text'} p={p} fn={fn} />
        <Editor
          key={String(fn)}
          {...props}
          fn={fn}
          changeMode={() => {
            write('mode', fn ? 'full' : 'fn')
            setFn(!fn)
          }}
        />
      </main>
    </div>
  )
}

function Editor({ problem: p, onSolved, fn, changeMode }: Props & { fn: boolean; changeMode: () => void }) {
  const key = draftKey(p.id, fn)
  const template = fn ? treeTemplates[p.id] : p.starterCode || basic
  const [code, setCode] = useState(() => read(key, fn ? template : p.starterCode))
  const [result, setResult] = useState<RunResult | null>(null)
  const [running, setRunning] = useState(false)
  const [sample, setSample] = useState(false)
  const [notice, setNotice] = useState('')
  const seq = useRef(0)
  const results = useRef<HTMLDivElement>(null)
  useEffect(
    () => () => {
      seq.current++
      cancelActiveRun()
    },
    [],
  )

  function edit(next: string) {
    if (next === code) return
    if (running) {
      seq.current++
      cancelActiveRun()
      setRunning(false)
    }
    setCode(next)
    setResult(null)
    setNotice(write(key, next) ? '草稿已保存' : '仅在本页保留草稿')
  }
  function replace(next: string) {
    if (code === next || !code.trim() || window.confirm('将替换本题当前模式的草稿，是否继续？')) edit(next)
  }
  async function submit(onlySample: boolean) {
    if (running) return
    const generation = ++seq.current
    setSample(onlySample)
    setRunning(true)
    setResult(null)
    const tests = onlySample ? p.tests.filter((t) => t.sample) : p.tests
    if (matchMedia('(max-width: 880px)').matches) results.current?.scrollIntoView({ block: 'start' })
    try {
      const res = await runProblem({ ...p, tests }, code, fn)
      if (generation !== seq.current) return
      setResult(res)
      if (res.ok && !onlySample) onSolved()
    } catch (error) {
      if (generation === seq.current)
        setResult({
          ok: false,
          compileError: String(error),
          totalCount: tests.length,
          passedCount: 0,
          cases: [],
        })
    } finally {
      if (generation === seq.current) setRunning(false)
    }
  }
  return (
    <div className="editorStack">
      <form
        id="solution"
        className="panel editor"
        onSubmit={(e) => {
          e.preventDefault()
          void submit(false)
        }}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault()
            void submit(false)
          }
        }}
      >
        <div className="toolbar">
          <span className="language">
            <Icon name="code" /> C 语言
          </span>
          {treeTemplates[p.id] && (
            <select value={fn ? 'fn' : 'full'} onChange={changeMode} aria-label="编程模式">
              <option value="full">完整程序</option>
              <option value="fn">函数模式</option>
            </select>
          )}
          <button type="button" onClick={() => replace(template)}>
            <Icon name="file" />
            模板
          </button>
          <small>{notice}</small>
          <button type="button" title="恢复初始代码" onClick={() => replace(fn ? template : p.starterCode)}>
            <Icon name="reset" />
            重置
          </button>
        </div>
        <CodeEditor value={code} onChange={edit} />
        <div className="mobileBar">
          <small>{notice}</small>
          <button className="primary" disabled={running} type="submit">
            <Icon name="play" />
            提交
          </button>
        </div>
      </form>
      <div className="output" ref={results}>
        <TestResults result={result} running={running} sample={sample} onSample={() => void submit(true)} />
      </div>
    </div>
  )
}
