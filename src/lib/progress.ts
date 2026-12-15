import { PROBLEMS } from '../data/problems'

const memory = new Map<string, string>()
const ids = new Set(PROBLEMS.map((p) => p.id))

export function read(key: string, fallback = '') {
  if (memory.has(key)) return memory.get(key)!
  try {
    return localStorage.getItem('tree-practice:' + key) ?? fallback
  } catch {
    return fallback
  }
}

export function write(key: string, value: string) {
  memory.set(key, value)
  try {
    localStorage.setItem('tree-practice:' + key, value)
    return true
  } catch {
    return false
  }
}

export function loadSet(key: string): Set<string> {
  try {
    const values = JSON.parse(read(key, '[]'))
    if (Array.isArray(values)) return new Set(values.filter((id) => ids.has(id)))
  } catch {
    /* A corrupt key should not prevent opening the bank. */
  }
  return new Set()
}

export function updateSet(key: string, set: Set<string>, id: string, add: boolean) {
  const next = new Set(set)
  if (add) next.add(id)
  else next.delete(id)
  write(key, JSON.stringify([...next]))
  return next
}
