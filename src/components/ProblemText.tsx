import { useState } from 'react'
import type { CParamKind, Problem } from '../types'
import { guides } from '../data/guides'
import { chapter, names, numberOf } from '../lib/catalog'
import { formatStdin, formatStdoutValue } from '../lib/clangJudge'
import { Demo } from './Demo'
import { Icon } from './Icon'

const kinds: Record<CParamKind, string> = {
  int: '整数',
  float: '浮点数',
  bool: '布尔值，1 或 0',
  string: '一行文本',
  optional_int: '整数或 NULL',
  tree: '层序序列，空孩子写 NULL',
  int_array: '一行整数',
  double_array: '一行浮点数',
  string_array: '一行字符串',
  int_matrix: '整数矩阵，每行一组，末尾另加一个空行',
  string_matrix: '字符串矩阵，每行一组，末尾另加一个空行',
}

function Block({ title, value }: { title: string; value: string }) {
  const [status, setStatus] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setStatus('已复制')
    } catch {
      setStatus('请手动选择复制')
    }
    setTimeout(() => setStatus(''), 2000)
  }
  return (
    <div className="block">
      <div className="split">
        {title}
        <button onClick={copy} aria-label={'复制' + title}>
          {status || <Icon name="copy" />}
        </button>
      </div>
      <pre>{value || '（空行）'}</pre>
    </div>
  )
}

function Description({ p, fn }: { p: Problem; fn: boolean }) {
  const { lesson, cAbi, tests } = p
  const match = p.statement
    .split('【编写说明】')[0]
    .replace(/^【.*?】/, '')
    .replaceAll('**', '')
    .replaceAll('`', '')
    .trim()
  const params =
    p.judgeMode === 'lca'
      ? [
          { name: 'root', kind: 'tree' as const },
          { name: 'p', kind: 'int' as const },
          { name: 'q', kind: 'int' as const },
        ]
      : cAbi.params
  const samples = tests.filter((t) => t.sample)
  const notes =
    lesson?.input ||
    params.map((x) => x.name + '（' + kinds[x.kind] + '）').join('，') +
      '。各参数依次分行输入，序列内以空格分隔，不额外输入长度。空序列占一行。'
  const outputs =
    lesson?.output ||
    (p.judgeMode === 'lca'
      ? '输出公共祖先的值。'
      : p.judgeMode === 'serialize'
        ? '输出还原树的层序序列。'
        : '输出' +
          kinds[cAbi.returnKind as CParamKind] +
          '。' +
          (cAbi.returnKind === 'tree'
            ? '省略末尾连续的 NULL，空树输出空行。'
            : '序列用空格分隔，不加方括号。'))
  return (
    <>
      <h2>{p.title}</h2>
      <div className="meta">
        <b className={p.difficulty === '简单' ? 'd0' : p.difficulty === '中等' ? 'd1' : 'd2'}>
          {p.difficulty}
        </b>
        <span>
          {chapter(p.topic)} {names.get(p.topic)}
        </span>
        <small>#{numberOf(p)}</small>
      </div>
      <p>{match}</p>
      <div className="callout">
        {fn
          ? '按右侧原型补全函数。判题器提供 TreeNode、main 与测试数据，返回数组时请按模板填写长度。'
          : '编写含 main 的完整 C 程序。每个测试用例单独运行，读取标准输入，只输出答案。'}
      </div>
      {!fn && (
        <>
          <h3>输入格式</h3>
          <p>{notes}</p>
          <h3>输出格式</h3>
          <p>{outputs}</p>
        </>
      )}
      {samples.map((t, i) => (
        <div key={i}>
          <h3>样例 {i + 1}</h3>
          <Block title="输入" value={formatStdin(p, t.args).replace(/\n$/, '')} />
          <Block title="输出" value={formatStdoutValue(t.expected)} />
        </div>
      ))}
      {lesson && (
        <>
          <h3>数据范围</h3>
          {p.constraints.map((c) => (
            <p key={c}>{c}</p>
          ))}
        </>
      )}
      <details>
        <summary>编译与运行说明</summary>浏览器使用 Clang 的 C++17 模式编译 C 风格代码，malloc
        的结果需要显式转换类型。单例限时 2.5 秒，内存上限 32 MB。首次运行需要联网加载工具链。
      </details>
    </>
  )
}

function Explanation({ p }: { p: Problem }) {
  const lesson = p.lesson
  const notes = (lesson?.rule || guides[p.id]).split(/(?<=。)/).filter(Boolean)
  const boundary =
    p.tests.find((t) => !t.sample && t.args.some((a) => Array.isArray(a) && a.length === 0)) ??
    p.tests.find((t) => !t.sample)
  return (
    <>
      <h2>{p.title}</h2>
      <h3>解题思路</h3>
      <ol>
        {notes.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ol>
      {lesson ? (
        <>
          <h3>手算第一个样例</h3>
          <p>{lesson.demo}</p>
          <h3>容易出错的地方</h3>
          <p>{lesson.trap}</p>
          <h3>复杂度</h3>
          <p>{lesson.cost}</p>
          <details>
            <summary>查看 C 语言参考实现</summary>
            <Block title="参考代码" value={lesson.solution} />
          </details>
          <small>数据结构课件 · {lesson.source}</small>
        </>
      ) : (
        <>
          {boundary && (
            <>
              <h3>再试一个用例</h3>
              <Block title="输入" value={formatStdin(p, boundary.args).trimEnd()} />
              <details>
                <summary>展开核对结果</summary>
                <Block title="预期输出" value={formatStdoutValue(boundary.expected)} />
                {boundary.hint && <p>{boundary.hint}</p>}
              </details>
            </>
          )}
          <h3>实现自查</h3>
          <p>
            {p.cAbi.params.some((x) => x.kind === 'tree')
              ? '层序建树时，NULL 表示空孩子，不会入队。只给非空父结点读取孩子。先用空树、单点和单侧树检查终止条件。'
              : p.cAbi.params.some((x) => x.kind.includes('matrix'))
                ? '矩阵参数由多行组成，遇到空行才继续读下一个参数。用 fgets 保留行边界，避免把下一参数当作矩阵的一行。'
                : p.cAbi.params.some((x) => x.kind.includes('array'))
                  ? '一行是一整个序列。用 fgets 读到行末，再拆出各个值。若还有第二个参数，不要把第二行一起当成数组。'
                  : '对照参数顺序逐项读取。先用最小合法值走一遍分支，再检查相等情形和输出类型。'}
          </p>
        </>
      )}
    </>
  )
}

const tabs = ['题目描述', '解题思路', '算法演示']
export function ProblemText({ p, fn }: { p: Problem; fn: boolean }) {
  const [tab, setTab] = useState(0)
  const hasDemo = ['lab-insertion', 'lab-bubble', 'lab-binary', 'preorder', 'inorder', 'postorder'].includes(
    p.id,
  )
  return (
    <section className="statement panel">
      <div className="toolbar">
        {tabs.slice(0, hasDemo ? 3 : 2).map((t, i) => (
          <button key={t} aria-pressed={tab === i} onClick={() => setTab(i)}>
            <Icon name={i === 0 ? 'file' : i === 1 ? 'bulb' : 'play'} />
            {t}
          </button>
        ))}
      </div>
      <div key={tab} className="textContent">
        {tab === 0 ? <Description p={p} fn={fn} /> : tab === 1 ? <Explanation p={p} /> : <Demo problem={p} />}
      </div>
    </section>
  )
}
