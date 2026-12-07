// Browser check of field test mode, against the built app with the local API:
//   npm run build
//   FIELD_TEST_CODE=local-code FIELD_STORE=memory npx vite preview --port 4173
//   node scripts/field-check.cjs [screenshot-dir]
// Covers: tester code check, saving a sample with its photo, adding opinions and a confirmed
// answer, the comparison table, the question for other AI apps, saving while offline and sending
// later, the CSV download, Hindi text, and leaving field test mode.
const { chromium, devices } = require('playwright')
const fs = require('fs')
const BASE = process.env.BASE_URL || 'http://localhost:4173'
const CODE = process.env.FIELD_TEST_CODE || 'local-code'
const WHEAT = process.env.WHEAT_DIR || 'ml/data/wdid'
const SUGARCANE = process.env.SUGARCANE_DIR || 'ml/data/sugarcane'
const OUT = process.argv[2] || '.'
const nth = (dir, i) => `${dir}/${fs.readdirSync(dir).filter((f) => !f.startsWith('aug_')).sort()[i]}`
// A tester name of its own, so a run against a server that already holds samples only looks at
// its own (and they are easy to delete afterwards: tester like 'Test tester%').
const TESTER = `Test tester ${Date.now().toString(36)}`

let failed = 0
function check(ok, what) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}`)
  if (!ok) failed += 1
}

async function checkLeaf(page, crop, file) {
  await page.getByRole('button', { name: /Check my crop|फसल जाँचें/ }).click()
  await page.getByRole('button', { name: crop, exact: false }).first().click()
  await page.getByTestId('gallery-input').setInputFiles(file)
  await page.getByRole('button', { name: /Take another photo|दूसरी फोटो/ }).first().waitFor({ timeout: 60000 })
}

;(async () => {
  const browser = await chromium.launch()
  const context = await browser.newContext({ ...devices['Pixel 7'] })
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  const api = (path) => page.evaluate(async ([p, code]) => (await fetch(p, { headers: { 'x-field-code': code } })).json(), [path, CODE])
  const mine = async () => (await api('/api/samples')).samples.filter((s) => s.tester === TESTER)

  await page.goto(BASE)
  await page.getByRole('button', { name: 'English' }).click()
  await page.getByText('Ready to work without internet').waitFor({ timeout: 60000 })

  // Set up with a wrong code, then the right one.
  await page.getByRole('button', { name: /Field test/ }).click()
  await page.getByLabel('Tester code').fill('wrong-code')
  await page.getByLabel('Your name').fill(TESTER)
  await page.getByRole('button', { name: 'Start' }).click()
  check(await page.getByText('Wrong tester code.').waitFor({ timeout: 10000 }).then(() => true, () => false), 'wrong tester code is refused')
  await page.getByLabel('Tester code').fill(CODE)
  await page.screenshot({ path: `${OUT}/field-01-setup.png` })
  await page.getByRole('button', { name: 'Start' }).click()
  await page.getByRole('button', { name: 'Leave field test mode' }).waitFor({ timeout: 15000 })
  const fresh = (await api('/api/samples')).samples.length === 0 // an empty server: the table can be checked exactly
  check(true, 'right tester code opens the field test page')

  // Check a wheat leaf and save it as a sample.
  await page.getByRole('button', { name: /Crop Doctor|फसल डॉक्टर/ }).click()
  check(await page.getByText(/Field test mode is on/).isVisible(), 'home says field test mode is on')
  await checkLeaf(page, 'Wheat', nth(`${WHEAT}/Rust`, 0))
  const appSaid = await page.locator('main h2').first().innerText()
  await page.getByLabel('Place (village, field)').fill('Test village, field 1')
  await page.getByText('Field test: save this sample').scrollIntoViewIfNeeded()
  await page.screenshot({ path: `${OUT}/field-02-save-card.png` })
  await page.getByRole('button', { name: 'Save sample' }).click()
  await page.getByText('Saved and sent.').waitFor({ timeout: 20000 })
  check(true, `wheat sample saved and sent (app said: ${appSaid})`)
  let samples = await mine()
  check(samples.length === 1 && samples[0].crop === 'wheat' && samples[0].place === 'Test village, field 1' && /^(data:image\/jpeg|https:)/.test(samples[0].photo_url ?? ''),
    'server has the sample with its place and photo')

  // Add opinions and the confirmed answer.
  await page.getByRole('button', { name: 'Add opinions' }).click()
  await page.getByLabel('Farmer', { exact: true }).selectOption('wheat_rust')
  await page.getByLabel('Farmer: What they said (optional)').fill('Orange powder on leaves, says "rust"')
  await page.getByLabel('Expert / dealer', { exact: true }).selectOption('wheat_rust')
  await page.getByLabel('ChatGPT', { exact: true }).selectOption('wheat_powdery_mildew')
  await page.getByLabel('Astra', { exact: true }).selectOption('not_sure')
  await page.getByLabel('Confirmed answer').selectOption('wheat_rust')
  await page.getByLabel('Confirmed by').fill('KVK test')
  await page.getByRole('button', { name: 'Copy question for AI apps' }).click()
  const question = await page.evaluate(() => navigator.clipboard.readText())
  check(question.includes('wheat_rust') && question.includes('not_sure') && !question.includes('rice_blast'), 'question for AI apps lists only the wheat answers')
  const claudeOn = (await api('/api/health')).claude
  check((await page.getByRole('button', { name: 'Ask Claude now' }).count() > 0) === claudeOn, `"Ask Claude now" is ${claudeOn ? 'shown' : 'hidden'} as the server allows`)
  await page.screenshot({ path: `${OUT}/field-03-opinions.png`, fullPage: true })
  await page.getByRole('button', { name: 'Save changes' }).click()
  await page.getByText('Saved.', { exact: true }).waitFor({ timeout: 10000 })
  samples = await mine()
  const o = samples[0].opinions
  check(o.farmer?.class === 'wheat_rust' && o.farmer.text.includes('"rust"') && o.chatgpt?.class === 'wheat_powdery_mildew' && samples[0].confirmed_class === 'wheat_rust',
    'opinions and confirmed answer are stored')

  // The comparison table.
  await page.getByRole('button', { name: 'Back', exact: true }).last().click()
  const table = await page.locator('table').innerText()
  check(fresh ? /Farmer\s+1 of 1 right\s+100%/.test(table) && /ChatGPT\s+0 of 1 right\s+0%/.test(table) : /Farmer/.test(table),
    `agreement table counts farmer and ChatGPT${fresh ? '' : ' (server had samples already: only checked that it shows)'}`)
  console.log('      ' + table.replace(/\s*\n\s*/g, ' | '))
  await page.screenshot({ path: `${OUT}/field-04-dashboard.png`, fullPage: true })

  // Save a sample with no connection; it waits on the phone and is sent later.
  await page.getByRole('button', { name: /Crop Doctor|फसल डॉक्टर/ }).click()
  await context.setOffline(true)
  await checkLeaf(page, 'Sugarcane', nth(`${SUGARCANE}/RedRot`, 0))
  await page.getByRole('button', { name: 'Save sample' }).click()
  await page.getByText(/Saved on this phone/).waitFor({ timeout: 20000 })
  check(true, 'offline sample is kept on the phone')
  await page.getByRole('button', { name: /Crop Doctor|फसल डॉक्टर/ }).click()
  await page.getByRole('button', { name: /Field test/ }).click()
  check(await page.getByText('1 waiting to send').waitFor({ timeout: 10000 }).then(() => true, () => false), 'field page shows 1 waiting to send')
  await context.setOffline(false)
  await page.getByRole('button', { name: 'Send now' }).click()
  await page.getByText('1 waiting to send').waitFor({ state: 'detached', timeout: 20000 })
  samples = await mine()
  check(samples.length === 2 && samples.some((s) => s.crop === 'sugarcane'), 'waiting sample was sent once back online')

  // Spreadsheet download.
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'CSV' }).click()])
  const csv = fs.readFileSync(await download.path(), 'utf8').replace(/^﻿/, '')
  const rows = csv.trim().split('\r\n')
  check(rows[0].startsWith('id,checked_at') && rows.filter((r) => r.includes(TESTER)).length === 2 && csv.includes('"wheat_rust: Orange powder on leaves, says ""rust"""'),
    'CSV has a header, both samples and quoted opinions')

  // Hindi.
  await page.evaluate(() => localStorage.setItem('crop-doctor:lang', 'hi'))
  await page.reload()
  await page.getByRole('button', { name: /फ़ील्ड टेस्ट/ }).click()
  check(await page.getByText(`टेस्टर: ${TESTER}`).waitFor({ timeout: 10000 }).then(() => true, () => false), 'field page works in Hindi')
  await page.screenshot({ path: `${OUT}/field-05-hindi.png`, fullPage: true })

  // Leave field test mode.
  await page.getByRole('button', { name: 'फ़ील्ड टेस्ट बंद करें' }).click()
  check(await page.getByText(/फ़ील्ड टेस्ट चालू है/).count() === 0, 'leaving field test mode turns it off')

  check(errors.length === 0, `no page errors${errors.length ? ': ' + errors.join(' / ') : ''}`)
  await browser.close()
  console.log(failed ? `${failed} check(s) failed` : 'All field test checks passed')
  process.exit(failed ? 1 : 0)
})().catch((err) => {
  console.error(err)
  process.exit(1)
})
