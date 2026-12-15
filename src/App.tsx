import { lazy, Suspense, useEffect, useState } from 'react'
import { Landing } from './components/Landing'
import { courses } from './lib/catalog'
import { loadSet, read, write, updateSet } from './lib/progress'
import { getProblem } from './data/problems'

const Workspace = lazy(() => import('./components/Workspace'))

export default function App() {
  const [route, setRoute] = useState(location.hash)
  const [solved, setSolved] = useState(() => loadSet('solved'))
  const [saved, setSaved] = useState(() => loadSet('saved'))
  const [dark, setDark] = useState(() => read('theme') === 'forest')
  const [queue, setQueue] = useState(courses)
  const [scroll, setScroll] = useState(0)
  const problem = getProblem(route.slice(3))
  const props = {
    solved,
    saved,
    dark,
    toggle(id: string) {
      setSaved(updateSet('saved', saved, id, !saved.has(id)))
    },
    theme() {
      write('theme', dark ? 'paper' : 'forest')
      setDark(!dark)
    },
  }
  useEffect(() => {
    const handle = () => setRoute(location.hash)
    window.addEventListener('hashchange', handle)
    return () => window.removeEventListener('hashchange', handle)
  }, [])
  useEffect(() => {
    document.body.classList.toggle('dark', dark)
  }, [dark])
  useEffect(() => {
    document.title = problem ? problem.title + ' · 枝径 TreePath' : '枝径 TreePath · 数据结构'
    if (problem) write('last', problem.id)
    window.scrollTo(0, problem ? 0 : scroll)
  }, [problem, scroll])
  return (
    <>
      <div hidden={!!problem}>
        <Landing
          {...props}
          onEnter={(p, list) => {
            setScroll(window.scrollY)
            setQueue(list)
            location.hash = 'p/' + p.id
          }}
        />
      </div>
      {problem && (
        <Suspense fallback={<p className="loading">正在打开编辑器…</p>}>
          <Workspace
            key={problem.id}
            problem={problem}
            {...props}
            list={queue.includes(problem) ? queue : courses}
            onSolved={() => setSolved(updateSet('solved', solved, problem.id, true))}
          />
        </Suspense>
      )}
    </>
  )
}
