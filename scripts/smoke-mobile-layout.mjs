import assert from 'node:assert/strict'
import { exercise } from './browser.mjs'

await exercise(
  async ({ page, open }) => {
    const checkWidth = async () =>
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    await open()
    await checkWidth()
    await page.select('[aria-label="专题目录"]', 'sa_sort')
    await page.waitForFunction(() =>
      document.querySelector('.problem-link').innerText.includes('直接插入排序'),
    )
    await page.click('.problem-link')
    await page.waitForSelector('.statement', { visible: true })
    await checkWidth()
    await page.click('.statement .toolbar button:last-child')
    await page.waitForSelector('.array', { visible: true })
    await page.click('.split .primary')
    await checkWidth()
    await page.click('.mobileToggle')
    await page.waitForSelector('.cm-content', { visible: true })
    await page.waitForSelector('.mobileBar button', { visible: true })
    await checkWidth()
    await page.click('.mobileToggle')
    await page.click('.bankBack')
    await page.waitForSelector('.problem-link', { visible: true })
    await checkWidth()
    console.log('Mobile bank, demo, editor and back navigation passed')
  },
  390,
  844,
)
