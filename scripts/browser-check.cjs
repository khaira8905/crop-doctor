// Full-flow browser check of the built app: npm run build && npx vite preview --port 4173, then
// node scripts/browser-check.cjs [screenshot-dir]   (or BASE_URL=https://... for a deployment)
// Needs Playwright with Chromium and the photo folders under ml/data (or PLANTDOC_DIR, WHEAT_DIR,
// SUGARCANE_DIR, RICE_LEAF_DIR). Checks English, Hindi, the nutrient check and offline use.
// It checks that the whole flow works; it is not an accuracy test (see ml/eval_app.py for that).
// EXTRA_CASES=cases.json adds the vegetables and the photo check: {"car": "<photo of a vehicle>",
// "cases": {"<crop id>": "<photo of that crop>", ...}}; the cauliflower photo is also checked with
// wheat picked, which must not give a wheat disease (a cauliflower answer or "not sure" are both fine).
const { chromium, devices } = require('playwright')
const fs = require('fs')
const PD = (process.env.PLANTDOC_DIR || 'ml/data/PlantDoc-Dataset') + '/test'
const WHEAT = process.env.WHEAT_DIR || 'ml/data/wdid'
const SUGARCANE = process.env.SUGARCANE_DIR || 'ml/data/sugarcane'
const RICE = (process.env.RICE_LEAF_DIR || 'ml/data/rice_leaf') + '/rice_leaves'
const OUT = process.argv[2] || '.'
const BASE = process.env.BASE_URL || 'http://localhost:4173'
/** The i-th photo (sorted by name) in a folder, skipping generated "aug_" copies. */
const nth = (dir, i) => `${dir}/${fs.readdirSync(dir).filter((f) => !f.startsWith('aug_')).sort()[i]}`
const pick = (dir, i) => nth(`${PD}/${dir}`, i)
const extra = process.env.EXTRA_CASES ? JSON.parse(fs.readFileSync(process.env.EXTRA_CASES, 'utf8')) : null
const CROP_BUTTON = {
  bottlegourd: 'Bottle gourd', okra: 'Okra', brinjal: 'Brinjal', cauliflower: 'Cauliflower', chilli: 'Chilli',
  onion: 'Onion', luffa: 'Ridge / sponge gourd', radish: 'Radish', blackgram: 'Black gram', squash: 'Pumpkin',
}
const cases = [
  ['Potato', pick('Potato leaf late blight', 0)],
  ['Tomato', pick('Tomato leaf late blight', 0)],
  ['Maize (corn)', pick('Corn rust leaf', 0)],
  ['Grape', pick('grape leaf black rot', 0)],
  ['Apple', pick('Apple Scab Leaf', 0)],
  ['Tomato', pick('Tomato leaf', 0)],
  ['Wheat', nth(`${WHEAT}/Rust`, 0)],
  ['Sugarcane', nth(`${SUGARCANE}/RedRot`, 0)],
  ['Paddy (rice)', nth(`${RICE}/leaf_blast/images`, 0)],
  ['Paddy (rice)', nth(`${RICE}/brown_spot/images`, 0)],
]

async function runCheck(page, crop, file) {
  await page.getByRole('button', { name: /Check my crop|फसल जाँचें/ }).click()
  await page.getByRole('button', { name: crop, exact: false }).first().click()
  const t0 = Date.now()
  await page.getByTestId('gallery-input').setInputFiles(file)
  await page.getByRole('button', { name: /Take another photo|दूसरी फोटो/ }).first().waitFor({ timeout: 60000 })
  const ms = Date.now() - t0
  const head = await page.locator('main h2').first().innerText()
  // Confidence sits under the headline (healthy) or in a pill beside it (disease).
  const conf = await page.locator('main').getByText(/^(Very likely|Likely|Not sure|लगभग पक्का|शायद|पक्का नहीं)/).first()
    .innerText({ timeout: 1000 }).catch(() => '')
  const trial = await page.locator('main').getByText(/photo check is new|फोटो जाँच नई/).count()
  const other = await page.locator('main').getByText(/^This looks like .*, not |नहीं, .* जैसा दिखता है$/).first()
    .innerText({ timeout: 500 }).catch(() => '')
  return { head, conf: conf + (trial ? ' [trial notice]' : '') + (other ? ` [${other}]` : ''), ms }
}

;(async () => {
  const browser = await chromium.launch()
  const context = await browser.newContext({ ...devices['Pixel 7'] })
  const page = await context.newPage()
  const errors = []
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  page.on('pageerror', (e) => errors.push(String(e)))

  await page.goto(BASE)
  await page.screenshot({ path: `${OUT}/01-language.png` })
  await page.getByRole('button', { name: 'English' }).click()
  await page.getByText('Ready to work without internet').waitFor({ timeout: 60000 })
  await page.screenshot({ path: `${OUT}/02-home-en.png` })

  for (const [i, [crop, file]] of cases.entries()) {
    const r = await runCheck(page, crop, file)
    const name = file.split('/').slice(-2).join('/')
    console.log(`[en] ${crop.padEnd(14)} ${name.slice(-40).padEnd(40)} -> ${r.head} | ${r.conf} | ${r.ms} ms`)
    if (i === 0) await page.screenshot({ path: `${OUT}/03-result-en.png`, fullPage: true })
    await page.getByRole('button', { name: 'Home' }).first().click()
  }

  if (extra) {
    for (const [crop, file] of Object.entries(extra.cases)) {
      const r = await runCheck(page, CROP_BUTTON[crop], file)
      console.log(`[en] ${CROP_BUTTON[crop].padEnd(20)} ${file.split('/').slice(-2).join('/').padEnd(40)} -> ${r.head} | ${r.conf} | ${r.ms} ms`)
      await page.getByRole('button', { name: 'Home' }).first().click()
    }
    if (extra.cases.cauliflower) {
      const r = await runCheck(page, 'Wheat', extra.cases.cauliflower)
      console.log(`[en] wrong crop: cauliflower photo, Wheat picked -> ${r.head} | ${r.conf}`)
      await page.screenshot({ path: `${OUT}/03b-other-crop-en.png`, fullPage: true })
      await page.getByRole('button', { name: 'Home' }).first().click()
    }
    const r = await runCheck(page, 'Wheat', extra.car)
    console.log(`[en] photo of a vehicle, Wheat picked -> ${r.head} | ${await page.locator('main p').first().innerText()}`)
    await page.screenshot({ path: `${OUT}/03c-not-a-crop-en.png`, fullPage: true })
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
    if (extra) {
      await page.getByRole('button', { name: /मुख्य|होम/ }).first().click().catch(() => page.goto(BASE))
      const r2 = await runCheck(page, 'गेहूँ', extra.car)
      console.log(`[hi] वाहन की फोटो, गेहूँ चुना -> ${r2.head}`)
      await page.screenshot({ path: `${OUT}/04b-not-a-crop-hi.png`, fullPage: true })
    }
  }

  // Nutrient check (current language), with long, narrow leaves (wheat, paddy, sugarcane)
  await page.goto(BASE)
  await page.locator('main button').nth(1).click()
  await page.getByRole('button', { name: /Long, narrow leaf|लंबी, पतली पत्ती/ }).click()
  await page.screenshot({ path: `${OUT}/05-nutrient-where-narrow.png`, fullPage: true })
  await page.locator('main button').nth(2).click() // first "where" choice, after the two leaf-shape buttons
  await page.screenshot({ path: `${OUT}/06-nutrient-pattern-narrow.png`, fullPage: true })
  await page.locator('main button').first().click()
  console.log('nutrient result:', await page.locator('main h2').first().innerText())
  await page.screenshot({ path: `${OUT}/07-nutrient-result.png`, fullPage: true })

  // Offline: service worker must have cached everything.
  const sw = await page.evaluate(async () => { await navigator.serviceWorker.ready; return !!navigator.serviceWorker.controller })
  console.log('service worker controls page:', sw)
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('button', { name: /Check my crop|फसल जाँचें/ }).waitFor({ timeout: 20000 })
  const r = await runCheck(page, /Tomato|टमाटर/, pick('Tomato Early blight leaf', 0))
  console.log(`[offline] tomato early blight -> ${r.head} | ${r.conf} | ${r.ms} ms`)
  await page.screenshot({ path: `${OUT}/08-offline-result.png`, fullPage: true })

  console.log('console errors:', errors.length ? errors : 'none')
  await browser.close()
})().catch((e) => { console.error('E2E FAILED:', e); process.exit(1) })
