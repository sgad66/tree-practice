import { useState } from 'react'
import { getProblem } from '../data/problems'
import type { Problem } from '../types'
import { Icon } from './Icon'

const labs = [
  ['lab-insertion', '插入排序', '5 3 4 1 2'],
  ['lab-bubble', '一趟冒泡', '5 3 4 1 2'],
  ['lab-binary', '折半查找', '1 3 5 7 9 11'],
  ['preorder', '前序遍历', '1 2 3 4 5 6 7'],
  ['inorder', '中序遍历', '1 2 3 4 5 6 7'],
  ['postorder', '后序遍历', '1 2 3 4 5 6 7'],
]
type Step = { a: number[]; active: number[]; done: number[]; text: string; output: number[] }

function steps(mode: number, values: number[], target: number) {
  const a = [...values],
    frames: Step[] = [],
    output: number[] = [],
    done: number[] = []
  const frame = (text: string, ...active: number[]) =>
    frames.push({ a: [...a], active, text, done: [...done], output: [...output] })
  if (mode === 0) {
    let moves = 0
    done.push(0)
    frame('第一个元素自成有序区。从第二个元素开始，向前寻找插入位置。')
    for (let i = 1; i < a.length; i++) {
      let j = i
      const x = a[i]
      frame(`取出 ${x}，与左侧已排好的元素比较。`, i)
      while (j > 0 && a[j - 1] > x) {
        const larger = a[j - 1]
        a[j] = larger
        a[--j] = x
        moves++
        frame(`${larger} 大于 ${x}，向右移动一格。紫色位置跟随暂存值，累计移动 ${moves} 次。`, j, j + 1)
      }
      done.push(i)
      frame(`把 ${x} 放在下标 ${j}。前 ${i + 1} 项已有序，累计移动 ${moves} 次。`, j)
    }
    frame(`排序完成，共移动 ${moves} 次。暂存和写回不计入移动。`)
  } else if (mode === 1) {
    frame('从左到右，让相邻两项中较大的一个向右。')
    for (let i = 1; i < a.length; i++) {
      const l = a[i - 1],
        r = a[i]
      if (l > r) {
        a[i] = l
        a[i - 1] = r
      }
      frame(
        `比较 ${l} 和 ${r}，${l > r ? '交换顺序' : '保持原序'}。前 ${i + 1} 项的最大值移到下标 ${i}。`,
        i - 1,
        i,
      )
    }
    done.push(a.length - 1)
    frame('第一趟结束，最大值已就位。前面的元素不一定有序。')
  } else if (mode === 2) {
    let l = 0,
      r = a.length - 1
    frame(`在闭区间 [0, ${r}] 内找 ${target}，中点向下取整。`)
    while (l <= r) {
      const m = Math.floor((l + r) / 2)
      output.push(a[m])
      const move = a[m] < target ? `保留右区间 [${m + 1}, ${r}]` : `保留左区间 [${l}, ${m - 1}]`
      frame(`下标 ${m} 的值为 ${a[m]}，${a[m] === target ? '命中目标，结束查找' : move}。`, m)
      if (a[m] === target) return frames
      if (a[m] < target) l = m + 1
      else r = m - 1
      for (let i = 0; i < a.length; i++) if ((i < l || i > r) && !done.includes(i)) done.push(i)
    }
    frame('左右边界已经交错，没有找到目标。')
  } else {
    frame(
      '把输入看成按层依次填满的完全二叉树。' +
        ['先访问根，再去左、右子树。', '先遍历左子树，访问根，再遍历右子树。', '左右子树都完成后才访问根。'][
          mode - 3
        ],
    )
    function walk(i: number) {
      if (i >= a.length) return
      function visit() {
        output.push(a[i])
        frame(
          `第 ${output.length} 次访问，记录结点 ${a[i]}。${i === 0 ? '这是根结点。' : '它是 ' + a[Math.floor((i - 1) / 2)] + ' 的' + (i % 2 ? '左' : '右') + '孩子。'}`,
          i,
        )
        done.push(i)
      }
      if (mode === 3) visit()
      walk(2 * i + 1)
      if (mode === 4) visit()
      walk(2 * i + 2)
      if (mode === 5) visit()
    }
    walk(0)
    frame('所有结点访问完毕。切换遍历方式，观察根结点在序列中的位置。')
  }
  return frames
}
export function Demo({ problem, open }: { problem?: Problem; open?: (p: Problem) => void }) {
  const init = Math.max(
    0,
    labs.findIndex(([id]) => id === problem?.id),
  )
  const [mode, setMode] = useState(init)
  const [index, setIndex] = useState(0)
  const [text, setText] = useState(labs[init][2])
  const [key, setKey] = useState('9')
  const tree = mode >= 3
  const parts = text.trim().split(/[，,\s]+/)
  const values = parts.map(Number)
  const error =
    parts.length > (tree ? 7 : 10) || parts.some((x) => !/^[-+]?\d{1,3}$/.test(x))
      ? `请输入 1 至 ${tree ? 7 : 10} 个整数，范围为 −999 到 999。`
      : mode === 2 && (values.some((x, i) => i > 0 && x <= values[i - 1]) || !/^[-+]?\d{1,3}$/.test(key))
        ? '折半查找需要严格递增的数组和一个整数目标。'
        : ''
  const frames = error ? [] : steps(mode, values, Number(key))
  const current = frames[index]
  const active = (i: number) =>
    current.active.includes(i) ? 'active' : current.done.includes(i) ? 'visited' : ''
  const x = (i: number) => [180, 92, 268, 48, 136, 224, 312][i]
  const y = (i: number) => [28, 100, 100, 172, 172, 172, 172][i]
  const demo = getProblem(labs[mode][0])!
  return (
    <div className="demo">
      <div className="split">
        <h2>{open ? '算法演示' : '分步演示'}</h2>
        <select
          aria-label="选择算法"
          value={mode}
          onChange={(e) => {
            const m = Number(e.target.value)
            setMode(m)
            setIndex(0)
            if (mode >= 3 !== m >= 3 || m === 2) setText(labs[m][2])
          }}
        >
          {labs.map(([, title], i) => (
            <option key={title} value={i}>
              {title}
            </option>
          ))}
        </select>
      </div>
      <div className="inputs">
        <label>
          {tree ? '完全二叉树的层序值' : '输入数组'}
          <input
            value={text}
            maxLength={80}
            onChange={(e) => {
              setText(e.target.value)
              setIndex(0)
            }}
          />
        </label>
        {mode === 2 && (
          <label>
            查找值
            <input
              value={key}
              maxLength={4}
              onChange={(e) => {
                setKey(e.target.value)
                setIndex(0)
              }}
            />
          </label>
        )}
      </div>
      {error ? (
        <p role="alert">{error}</p>
      ) : (
        <>
          {tree ? (
            <svg className="diagram" role="img" aria-label="二叉树遍历" viewBox="0 0 360 200">
              {values.map(
                (_, i) =>
                  i > 0 && (
                    <line
                      key={i}
                      x1={x(Math.floor((i - 1) / 2))}
                      y1={y(Math.floor((i - 1) / 2))}
                      x2={x(i)}
                      y2={y(i)}
                    />
                  ),
              )}
              {values.map((v, i) => (
                <g key={i} className={active(i)}>
                  <circle cx={x(i)} cy={y(i)} r="22" />
                  <text x={x(i)} y={y(i) + 5}>
                    {v}
                  </text>
                </g>
              ))}
            </svg>
          ) : (
            <div className="array">
              {current.a.map((v, i) => (
                <div key={i} className={active(i)}>
                  <strong>{v}</strong>
                  <small>{i}</small>
                </div>
              ))}
            </div>
          )}
          {mode >= 2 && (
            <p>
              {tree ? '访问序列' : '比较轨迹'}　{current.output.join(' → ') || '—'}
            </p>
          )}
          <p aria-live="polite" className="callout">
            {current.text}
          </p>
          <div className="split">
            <button className="plain" onClick={() => setIndex((i) => i - 1)} disabled={!index}>
              上一步
            </button>
            <button className="ico" title="重新演示" aria-label="重新演示" onClick={() => setIndex(0)}>
              <Icon name="reset" />
            </button>
            <span>
              {index + 1} / {frames.length}
            </span>
            <button
              className="primary"
              onClick={() => setIndex((i) => i + 1)}
              disabled={index === frames.length - 1}
            >
              下一步
            </button>
          </div>
        </>
      )}
      {open ? (
        <button className="outline demoLink" onClick={() => open(demo)}>
          练习 · {demo.title}
          <Icon name="arrow" />
        </button>
      ) : (
        <p className="demoLink">
          配套题目　<a href={'#p/' + demo.id}>{demo.title}</a>
        </p>
      )}
    </div>
  )
}
