import type { JsonValue } from '../types'

function isNumberArray(v: JsonValue): v is number[] {
  return Array.isArray(v) && v.every((x) => typeof x === 'number')
}

function sameMultiset(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false
  const sa = [...a].sort((x, y) => x - y)
  const sb = [...b].sort((x, y) => x - y)
  return sa.every((v, i) => v === sb[i])
}

/** Infer a short Chinese hint about the bug class from expected vs actual. */
export function inferHint(expected: JsonValue, actual: JsonValue | undefined, error?: string): string {
  if (error) {
    if (/运行超时|死循环|timeout/i.test(error)) {
      return '运行超时：检查是否有死循环，或递归缺少正确的终止条件。'
    }
    if (/内存超限|out of memory|oom/i.test(error)) {
      return '内存超限：避免巨大数组/无限分配；检查递归是否失控导致栈或堆膨胀。'
    }
    if (/输出超限/.test(error)) {
      return '输出过大：不要在循环里疯狂打印；只输出最终答案一行。'
    }
    if (/null pointer|Segmentation|SIGSEGV|nil/i.test(error)) {
      return '空指针问题：解引用了 NULL。递归前先判断节点是否为空。'
    }
    if (/stack|overflow|recursion/i.test(error)) {
      return '递归过深或未正确收敛：检查基线条件，是否对空节点仍继续递归。'
    }
    if (/undefined reference|not declared|implicit declaration/i.test(error)) {
      return '名称错误：函数名或变量未声明，请对照题目要求的函数签名。'
    }
    if (/error:/i.test(error)) {
      return '编译或类型问题：检查返回值、returnSize 以及指针用法。'
    }
    return `运行出错：${error.split('\n').filter(Boolean).slice(-1)[0] ?? error}`
  }

  if (actual === undefined) {
    return '没有得到 stdout 输出：请确认 main 打印了答案；数组题需设置 *returnSize 并打印。'
  }

  if (typeof expected === 'boolean' && typeof actual === 'boolean') {
    return '检查判断条件的方向，特别是空输入和相等的情况。'
  }

  if (typeof expected === 'number' && typeof actual === 'number') {
    if (actual === expected - 1 || actual === expected + 1) {
      return '结果相差 1。检查起始下标、循环边界以及是否要计入首尾两项。'
    }
    if (actual === 0 && expected < 0) {
      return '预期结果为负数，请检查初值是否错误地设成了 0。'
    }
    return '从第一组失败输入开始手算，逐次核对变量更新与返回值。'
  }

  if (isNumberArray(expected) && isNumberArray(actual)) {
    if (sameMultiset(expected, actual) && expected.join() !== actual.join()) {
      return '元素相同，顺序不同。检查遍历方向和相同关键字的处理顺序。'
    }
    if (actual.length === 0 && expected.length > 0) {
      return '程序没有输出所需元素。检查读取格式、循环入口与提前返回的分支。'
    }
    return '序列不匹配：对照样例手推一遍遍历/构造过程。'
  }

  if (Array.isArray(expected) && Array.isArray(actual)) {
    const flatE = JSON.stringify(expected)
    const flatA = JSON.stringify(actual)
    if (flatE.replace(/[[\],\s]/g, '') === flatA.replace(/[[\],\s]/g, '')) {
      return '元素可能相同，请核对行列分组和空位。'
    }
    return '核对每行长度、空位和输出顺序。'
  }

  return '对照失败用例逐步检查中间状态和输出格式。'
}
