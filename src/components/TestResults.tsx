import type { RunResult } from '../types'
import { formatStdoutValue } from '../lib/clangJudge'
import { Icon } from './Icon'

type Props = { result: RunResult | null; running: boolean; sample: boolean; onSample: () => void }

export function TestResults({ result, running, sample, onSample }: Props) {
  return (
    <section className="results panel">
      <div className="toolbar">
        <strong>
          <Icon name="check" />
          测试结果
        </strong>
        <button disabled={running} onClick={onSample}>
          <Icon name="play" />
          运行样例
        </button>
      </div>
      <div className="cases" aria-live="polite" key={running ? 'running' : 'result'}>
        {running ? (
          <p>正在浏览器内编译并运行{sample ? '样例' : '全部用例'}，首次需联网下载编译器…</p>
        ) : !result ? (
          <p>可以先运行样例调试代码。提交并通过全部用例后才会记录完成进度。</p>
        ) : result.compileError ? (
          <pre className="fail">{result.compileError}</pre>
        ) : (
          <>
            <div className={result.ok ? 'pass' : 'fail'}>
              {sample ? '样例测试 · ' : ''}
              {result.ok ? '全部通过' : '未通过'}　{result.passedCount} / {result.totalCount}
            </div>
            {result.cases.map((c) => (
              <details key={c.index} open={!c.passed}>
                <summary>
                  {c.sample ? '样例' : '用例'} {c.index + 1}
                  <b className={c.passed ? 'd0' : 'd2'}>{c.passed ? '通过' : '失败'}</b>
                </summary>
                <div className="diff">
                  <div>
                    输入<pre>{c.inputLabel || '（空）'}</pre>
                  </div>
                  <div>
                    预期输出<pre>{formatStdoutValue(c.expected) || '（空）'}</pre>
                  </div>
                  <div>
                    实际输出
                    <pre>
                      {c.error ||
                        (c.actual === undefined ? '无输出' : formatStdoutValue(c.actual) || '（空）')}
                    </pre>
                  </div>
                </div>
                {c.hint && <p>{c.hint}</p>}
              </details>
            ))}
          </>
        )}
      </div>
    </section>
  )
}
