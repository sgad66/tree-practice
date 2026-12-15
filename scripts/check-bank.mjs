// Node >=22.6 with --experimental-strip-types
import assert from 'node:assert/strict'
import { readdir } from 'node:fs/promises'
import { guides } from '../src/data/guides.ts'
import { treeTemplates } from '../src/data/treeTemplates.ts'

const dir = new URL('../src/data/categories/', import.meta.url)
const seen = new Set()
let tests = 0
for (const filename of await readdir(dir)) {
  if (!filename.endsWith('.ts')) continue
  const exports = await import(new URL(filename, dir))
  for (const p of Object.values(exports).flat()) {
    assert(p.id && !seen.has(p.id), p.id)
    seen.add(p.id)
    assert(p.statement.trim() && (p.lesson?.rule || guides[p.id])?.trim(), p.id)
    assert(
      p.tests.some((t) => t.sample),
      p.id,
    )
    assert(
      p.tests.some((t) => !t.sample),
      p.id,
    )
    for (const t of p.tests) {
      tests++
      assert.equal(t.args.length, p.cAbi.params.length, p.id)
      assert.notEqual(t.expected, undefined, p.id)
    }
  }
}
for (const id of [...Object.keys(guides), ...Object.keys(treeTemplates)]) assert(seen.has(id), id)
assert.equal(Object.keys(treeTemplates).length, 100)
console.log(seen.size, 'problems and', tests, 'cases checked.')
