import { useEffect, useRef, useState } from 'react'
import { TOPICS, getProblem } from '../data/problems'
import type { Problem, TopicId } from '../types'
import { groups, groupOf, courses, numberOf, names, type Navigation } from '../lib/catalog'
import { read } from '../lib/progress'
import { Icon } from './Icon'
import { Demo } from './Demo'

type Props = Navigation & { onEnter: (p: Problem, list: Problem[]) => void }
const tabs = ['题库', '算法演示', '收藏']
const levels = ['简单', '中等', '困难']

export function Landing({ solved, saved, toggle, dark, theme, onEnter }: Props) {
  const [tab, setTab] = useState(0)
  const [group, setGroup] = useState(0)
  const [topic, setTopic] = useState<TopicId>()
  const [query, setQuery] = useState('')
  const [difficulty, setDifficulty] = useState('')
  const [state, setState] = useState('')
  const search = useRef<HTMLInputElement>(null)
  const target = useRef<HTMLDivElement>(null)
  const term = query.trim().toLowerCase()
  const scope = courses.filter((p) =>
    tab === 2
      ? saved.has(p.id)
      : term
        ? [numberOf(p), p.id, p.title, names.get(p.topic), p.statement.split('【编写说明】')[0]]
            .join(' ')
            .toLowerCase()
            .includes(term)
        : topic
          ? p.topic === topic
          : groupOf(p.topic) === group,
  )
  const list = scope.filter(
    (p) =>
      (!difficulty || p.difficulty === difficulty) && (!state || solved.has(p.id) === (state === '已完成')),
  )
  const n = scope.filter((p) => solved.has(p.id)).length
  const topics = TOPICS.filter((t) => groupOf(t.id) === group)
  const title = tab === 2 ? '收藏' : term ? '搜索结果' : topic ? names.get(topic) : groups[group]
  const last = getProblem(read('last'))
  function reset() {
    setDifficulty('')
    setState('')
    setQuery('')
  }
  function choose(g: number, t?: TopicId) {
    reset()
    setGroup(g)
    setTopic(t)
    setTab(0)
    if ((target.current?.getBoundingClientRect().top ?? 0) < 0) target.current?.scrollIntoView()
  }
  function navigate(i: number) {
    reset()
    setTab(i)
    if (!i) setTopic(undefined)
  }
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (
        e.key === '/' &&
        !location.hash.startsWith('#p/') &&
        e.target !== search.current &&
        !e.ctrlKey &&
        !e.altKey &&
        !e.metaKey
      ) {
        e.preventDefault()
        search.current?.focus()
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [])
  const begin = last && list.includes(last) ? last : list.find((p) => !solved.has(p.id)) || list[0]
  const bookmark = (p: Problem) => (
    <button
      className="ico"
      aria-pressed={saved.has(p.id)}
      aria-label={(saved.has(p.id) ? '取消收藏' : '收藏') + p.title}
      onClick={() => toggle(p.id)}
    >
      <Icon name="mark" />
    </button>
  )
  return (
    <>
      <header id="top">
        <div className="wrap head">
          <button className="brand" onClick={() => choose(0)}>
            <Icon name="tree" />
            枝径 TreePath
          </button>
          <nav>
            {tabs.map((t, i) => (
              <button key={t} aria-current={tab === i ? 'page' : undefined} onClick={() => navigate(i)}>
                {t}
              </button>
            ))}
          </nav>
          <label className="search">
            <Icon name="search" />
            <input
              ref={search}
              type="search"
              value={query}
              placeholder="搜索题号或题目"
              aria-label="搜索题号或题目"
              onChange={(e) => {
                setTab(0)
                setQuery(e.target.value)
                setDifficulty('')
                setState('')
              }}
            />
            <kbd>/</kbd>
          </label>
          <button className="ico" aria-label="切换主题" onClick={theme}>
            <Icon name={dark ? 'sun' : 'moon'} />
          </button>
        </div>
      </header>
      <main className="wrap landing">
        {tab === 1 ? (
          <section className="panel lab">
            <Demo
              open={(p) =>
                onEnter(
                  p,
                  courses.filter((q) => q.topic === p.topic),
                )
              }
            />
          </section>
        ) : (
          <>
            {tab === 0 && !term && (
              <section className="banner">
                <h1>数据结构</h1>
                <p>
                  北京邮电大学<span> · </span>
                  <em>C 语言编程练习</em>
                </p>
                <div>
                  <button className="primary" disabled={!begin} onClick={() => onEnter(begin, list)}>
                    {last && last === begin ? '继续练习' : '开始练习'}
                    <Icon name="arrow" />
                  </button>
                  <button
                    className="plain"
                    disabled={!list.length}
                    onClick={() => onEnter(list[Math.floor(Math.random() * list.length)], list)}
                  >
                    <Icon name="shuffle" />
                    随机一题
                  </button>
                </div>
              </section>
            )}
            <div className="cols" ref={target}>
              <aside className="rail panel">
                <h2>
                  <Icon name="list" />
                  专题目录
                </h2>
                <select
                  aria-label="专题目录"
                  value={tab === 2 || term ? '' : (topic ?? String(group))}
                  onChange={(e) => {
                    const value = e.target.value
                    if (value.length === 1) choose(+value)
                    else choose(groupOf(value as TopicId), value as TopicId)
                  }}
                >
                  <option disabled value="">
                    选择专题
                  </option>
                  {groups.map((g, i) => (
                    <optgroup key={g} label={g}>
                      <option value={i}>{g} · 全部</option>
                      {TOPICS.filter((t) => groupOf(t.id) === i).map((t) => (
                        <option key={t.id} value={t.id}>
                          {names.get(t.id)}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                {groups.map((g, i) => (
                  <button
                    key={g}
                    className={!term && !tab && i === group ? 'selected' : ''}
                    onClick={() => choose(i)}
                  >
                    {g}
                    <Icon name="right" />
                  </button>
                ))}
                <hr />
                {topics.map((t, i) => (
                  <button
                    key={t.id}
                    className={!term && !tab && t.id === topic ? 'selected' : ''}
                    onClick={() => choose(group, t.id)}
                  >
                    <small>{String(i + 1).padStart(2, '0')}</small>
                    {names.get(t.id)}
                    <Icon name="right" />
                  </button>
                ))}
              </aside>
              <section className="panel bank">
                <div className="split">
                  <h2>{title}</h2>
                  <span className="counter">
                    {n} / {scope.length}
                    <progress max={scope.length || 1} value={n} />
                  </span>
                  <div className="filters">
                    <select
                      aria-label="难度"
                      value={difficulty}
                      onChange={(e) => setDifficulty(e.target.value)}
                    >
                      <option value="">难度　全部</option>
                      {levels.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                    <select aria-label="状态" value={state} onChange={(e) => setState(e.target.value)}>
                      <option value="">状态　全部</option>
                      <option>未完成</option>
                      <option>已完成</option>
                    </select>
                    {(difficulty || state || term) && <button onClick={reset}>清除筛选</button>}
                  </div>
                </div>
                <div className="columns tableTitle">
                  <span>状态</span>
                  <span>题目</span>
                  <span>专题</span>
                  <span>难度</span>
                </div>
                {list.map((p) => (
                  <div key={p.id} className="problem">
                    <button className="columns problem-link" onClick={() => onEnter(p, list)}>
                      <span
                        aria-label={solved.has(p.id) ? '已完成' : '未完成'}
                        className={solved.has(p.id) ? 'circle done' : 'circle'}
                      >
                        {solved.has(p.id) && <Icon name="check" />}
                      </span>
                      <span className="problemTitle">
                        <span>{numberOf(p)}</span>
                        <strong>{p.title}</strong>
                      </span>
                      <span>{names.get(p.topic)}</span>
                      <span className={'d' + levels.indexOf(p.difficulty)}>{p.difficulty}</span>
                    </button>
                    {bookmark(p)}
                  </div>
                ))}
                {!list.length && (
                  <p className="empty">
                    {tab === 2 && !scope.length
                      ? '暂无收藏。点击题目右侧的书签即可收藏。'
                      : '没有符合条件的题目。'}{' '}
                    <button onClick={() => choose(0)}>返回课件同步</button>
                  </p>
                )}
                <footer>
                  全部 {courses.length} 题 · 已完成 {solved.size} 题<span />
                  当前显示 {list.length} 题
                </footer>
              </section>
            </div>
          </>
        )}
      </main>
    </>
  )
}
