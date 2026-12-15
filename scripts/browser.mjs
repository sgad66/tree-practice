import assert from 'node:assert/strict'
import puppeteer from 'puppeteer-core'

const base = process.env.APP_URL || 'http://127.0.0.1:4173/tree-practice/'
const chrome = {
  win32: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  linux: '/usr/bin/google-chrome-stable',
}
export async function exercise(test, width = 1440, height = 900) {
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH || chrome[process.platform],
    headless: true,
    protocolTimeout: 150000,
  })
  try {
    const page = await browser.newPage()
    await page.setViewport({ width, height })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('dialog', (dialog) => dialog.accept())
    async function open(id = '') {
      await page.goto(base + (id ? '#p/' + id : '#bank'), { waitUntil: 'domcontentloaded' })
      if (id) {
        await page.waitForFunction(
          (id) =>
            document.querySelector('.statement') &&
            document.querySelector('.cm-content') &&
            location.hash === '#p/' + id &&
            localStorage.getItem('tree-practice:last') === id,
          {},
          id,
        )
      } else await page.waitForSelector('.problem-link', { visible: true })
    }
    async function edit(code) {
      await page.click('.cm-content')
      const modifier = process.platform === 'darwin' ? 'Meta' : 'Control'
      await page.keyboard.down(modifier)
      await page.keyboard.press('a')
      await page.keyboard.up(modifier)
      await page.keyboard.sendCharacter(code)
      await page.waitForFunction(() => !document.querySelector('.cases .pass,.cases .fail'))
    }
    async function submit(code, expected) {
      await edit(code)
      await page.click('.desktopSubmit')
      await page.waitForSelector('.cases .pass,.cases .fail', { timeout: 125000 })
      const message = await page.$eval('.cases', (e) => e.innerText.slice(0, 450))
      assert.equal(!!(await page.$('.cases .pass')), expected, message)
      console.log(message.split('\n')[0])
      return message
    }
    await test({ page, open, edit, submit })
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}
