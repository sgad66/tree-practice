import { PROBLEMS, TOPICS } from '../data/problems'
import type { Problem, TopicId } from '../types'

export const groups = ['课件同步', '二叉树专项', '基础算法']
export const names = new Map(TOPICS.map((t) => [t.id, t.name.replace(/^[树课]·/, '')]))
export const groupOf = (id: TopicId) =>
  id.startsWith('sa_') ? 0 : TOPICS.slice(0, 8).some((t) => t.id === id) ? 1 : 2
export const courses = [...PROBLEMS].sort((a, b) => groupOf(a.topic) - groupOf(b.topic))
const numbers = new Map(courses.map((p, i) => [p.id, 1001 + i]))
export const numberOf = (p: Problem) => numbers.get(p.id)!
export const chapter = (topic: TopicId) => {
  const i = TOPICS.filter((t) => groupOf(t.id) === 0).findIndex((t) => t.id === topic)
  return i < 0 ? '' : i === 9 ? '专题' : i === 0 ? 'CH0–1' : 'CH' + (i + 1)
}
export type Navigation = {
  saved: Set<string>
  solved: Set<string>
  toggle: (id: string) => void
  dark: boolean
  theme: () => void
}
