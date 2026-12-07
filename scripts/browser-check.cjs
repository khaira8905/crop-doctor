// Full-flow browser check of the built app: npm run build && npx vite preview --port 4173, then
// PLANTDOC_DIR=path/to/PlantDoc-Dataset node scripts/browser-check.cjs [screenshot-dir]
// Needs Playwright with Chromium. Checks English, Hindi, the nutrient check and offline use.
const { chromium, devices } = require('playwright')
const PD = (process.env.PLANTDOC_DIR || 'ml/data/PlantDoc-Dataset') + '/test'
const OUT = process.argv[2] || '.'
const cases = [
  ['Potato', 'Potato leaf late blight', 0],
  ['Tomato', 'Tomato leaf late blight', 0],
  ['Maize (corn)', 'Corn rust leaf', 0],
  ['Grape', 'grape leaf black rot', 0],
  ['Apple', 'Apple Scab Leaf', 0],
  ['Tomato', 'Tomato leaf', 0],
]
const fs = require('fs')
const pick = (dir, i) => `${PD}/${dir}/${fs.readdirSync(`${PD}/${dir}`).sort()[i]}`

async function runCheck(page, crop, file) {
  await page.getByRole('button', { name: /Check my crop|फसल जाँचें/ }).click()
  await page.getByRole('button', { name: crop, exact: false }).first().click()
  const t0 = Date.now()
  await page.getByTestId('gallery-input').setInputFiles(file)
  await page.getByRole('button', { name: /Take another photo|दूसरी फोटो/ }).first().waitFor({ timeout: 60000 })
  const ms = Date.now() - t0
  const head = await page.locator('main h2').first().innerText()
  const conf = await page.locator('main h2 + p').first().innerText().catch(() => '')
  return { head, conf, ms }
}

;(async () => {
  const browser = await chromium.launch()
  const context = await browser.newContext({ ...devices['Pixel 7'] })
  const page = await context.newPage()
  const errors = []
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  page.on('pageerror', (e) => errors.push(String(e)))

  await page.goto('http://localhost:4173/')
  await page.screenshot({ path: `${OUT}/01-language.png` })
  await page.getByRole('button', { name: 'English' }).click()
  await page.getByText('Ready to work without internet').waitFor({ timeout: 60000 })
  await page.screenshot({ path: `${OUT}/02-home-en.png` })

  for (const [i, [crop, dir, idx]] of cases.entries()) {
    const file = pick(dir, idx)
    const r = await runCheck(page, crop, file)
    console.log(`[en] ${crop.padEnd(14)} ${dir.padEnd(26)} -> ${r.head} | ${r.conf} | ${r.ms} ms`)
    if (i === 0) await page.screenshot({ path: `${OUT}/03-result-en.png`, fullPage: true })
    await page.getByRole('button', { name: 'Home' }).first().click()
  }

  // Hindi
  await page.getByRole('button', { name: /हिंदी|English/ }).first().click().catch(() => {})
  const lang = await page.evaluate(() => document.documentElement.lang)
  console.log('language after toggle:', lang)
  if (lang === 'hi') {
    const r = await runCheck(page, 'आलू', pick('Potato leaf late blight', 1))
    console.log(`[hi] आलू late blight -> ${r.head} | ${r.conf} | ${r.ms} ms`)
    await page.screenshot({ path: `${OUT}/04-result-hi.png`, fullPage: true })
  }

  // Nutrient check (current language)
  await page.goto('http://localhost:4173/')
  await page.locator('main button').nth(1).click()
  await page.locator('main button').first().click()
  await page.screenshot({ path: `${OUT}/05-nutrient-pattern.png`, fullPage: true })
  await page.locator('main button').first().click()
  console.log('nutrient result:', await page.locator('main h2').first().innerText())
  await page.screenshot({ path: `${OUT}/06-nutrient-result.png`, fullPage: true })

  // Offline: service worker must have cached everything.
  const sw = await page.evaluate(async () => { await navigator.serviceWorker.ready; return !!navigator.serviceWorker.controller })
  console.log('service worker controls page:', sw)
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('button', { name: /Check my crop|फसल जाँचें/ }).waitFor({ timeout: 20000 })
  const r = await runCheck(page, /Tomato|टमाटर/, pick('Tomato Early blight leaf', 0))
  console.log(`[offline] tomato early blight -> ${r.head} | ${r.conf} | ${r.ms} ms`)
  await page.screenshot({ path: `${OUT}/07-offline-result.png`, fullPage: true })

  console.log('console errors:', errors.length ? errors : 'none')
  await browser.close()
})().catch((e) => { console.error('E2E FAILED:', e); process.exit(1) })
