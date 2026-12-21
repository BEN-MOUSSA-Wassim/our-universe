// npm test with the production app running, the supplied album and the default configuration.
// Only an ephemeral browser context is changed. No screenshots or personal data are exported.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const origin = 'http://127.0.0.1:4173'
const args = ['--disable-background-networking', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
const browser = await chromium.launch({
  headless: true, args,
  ...(process.env.CHROME_PATH ? {executablePath: process.env.CHROME_PATH} : {channel: 'chrome'})
})
console.log('Chromium', browser.version())
let phase = 'startup'
const passed = label => console.log('OK', label)

async function session(mobile, run) {
  const context = await browser.newContext({
    locale: 'ar', serviceWorkers: 'block',
    ...(mobile ? {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true,
        deviceScaleFactor: 2, reducedMotion: 'reduce'} :
      {viewport: {width: 1440, height: 900}, reducedMotion: 'no-preference'})
  })
  const issues = []
  await context.route('**/*', route => {
    const request = route.request()
    if (new URL(request.url()).origin !== origin || request.method() !== 'GET') {
      issues.push('unexpected network request')
      return route.abort()
    }
    return route.continue()
  })
  const page = await context.newPage()
  page.setDefaultTimeout(25000)
  page.on('pageerror', e => issues.push('exception ' + e.name))
  page.on('response', r => { if (r.status() >= 400) issues.push('HTTP ' + r.status()) })
  page.on('console', entry => {
    if (entry.type() === 'error') issues.push('console error')
  })
  const at = s => page.locator(s)
  const wait = s => at(s).first().waitFor({state: 'visible'})
  const act = async (s, n=0) => {
    try {
      if(mobile) await at(s).nth(n).tap()
      else await at(s).nth(n).click()
    } catch (error) {
      console.error('Interaction:',s,n, 'occluded:',error.message.includes('intercepts pointer'),
        'moving:',error.message.includes('not stable'), 'matches:',await at(s).count())
      throw error
    }
  }
  const count = async (s,n) => {
    await wait(s)
    assert.equal(await at(s).count(), n, 'Count of ' + s)
  }
  const imageReady = async s => {
    await wait(s)
    await page.waitForFunction(selector => {
      const img = document.querySelector(selector)
      return img?.complete && img.naturalWidth > 0
    }, s)
  }
  const fits = async () => {
    const overflow = await page.evaluate(() => {
      const boxes = [document.documentElement, document.querySelector('.bar'), document.querySelector('main')]
      return boxes.some(el => el && el.scrollWidth > el.clientWidth + 3)
    })
    assert.equal(overflow, false, 'Horizontal overflow in ' + phase)
  }
  const home = async () => {
    await act('.bar .back')
    await count('[data-world]', 8)
  }
  const open = async (id, selector, shard = false) => {
    phase = (mobile ? 'mobile ' : 'desktop ') + id
    await act('[data-world="' + id + '"]')
    await wait(selector)
    await fits()
    if (shard) {
      await act('button.shard')
      await at('button.shard').waitFor({state: 'detached'})
    }
  }
  try {
    phase = mobile ? 'mobile intro' : 'desktop intro'
    await page.goto(origin)
    await wait('.portal h1')
    assert.equal(await at('html').getAttribute('dir'), 'rtl')
    assert.equal(await at('html').getAttribute('lang'), 'ar')
    assert.equal((await at('.portal h1').textContent()).trim(), 'OUR UNIVERSE')
    await page.evaluate(() => document.fonts.ready)
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.enter')).opacity === '1')
    assert.ok(await at('.enter').evaluate(el => {
      const box = el.getBoundingClientRect()
      return box.top > 0 && box.bottom < innerHeight && box.left > 0 && box.right < innerWidth
    }), 'Entry button in viewport')
    await fits()
    await run({page, at, act, wait, count, imageReady, fits, home, open})
    assert.deepEqual(issues, [], 'Page, console and HTTP issues')
    passed((mobile ? 'mobile' : 'desktop') + ' session, no external requests or page errors')
  } finally {
    if (issues.length) console.error(issues)
    await context.close()
  }
}

async function desktop({page, at, act, wait, count, imageReady, fits, home, open}) {
  await act('.bar-side button[aria-pressed]')
  await wait('.bar-side button[aria-pressed="true"]')
  await act('.bar-side button[aria-pressed]')
  await wait('.bar-side button[aria-pressed="false"]')
  await act('.enter')
  await count('[data-world]',8)
  await fits()
  assert.equal(await at('.world-status button').count(), 0)
  await wait('.true-space canvas')
  await page.keyboard.press('ArrowLeft')
  assert.ok(await at('[data-world]:focus').count())
  passed('desktop intro, music controls, eight planets with WebGL, keyboard')

  await open('galaxy','.gal-star',true)
  const total = await at('.gal-star').count()
  assert.ok(total >= 12, 'Need at least twelve photos for this test')
  await act('.gal-next')
  await imageReady('dialog.viewer .view-image img')
  await wait('.viewer footer p')
  await page.keyboard.press('ArrowLeft')
  await count('.gal-seen',2)
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Escape')
  await at('dialog.viewer').waitFor({state: 'detached'})
  await act('.gal-grid-toggle')
  await count('.gal-album button',total)
  await act('.gal-album button',1)
  await imageReady('dialog.viewer .view-image img')
  for (let i=2; i<total; i++) {
    await page.keyboard.press('ArrowLeft')
    await page.waitForFunction(n => document.querySelectorAll('.gal-album button svg').length === n, i+1)
  }
  await imageReady('.view-image img')
  await act('.viewer header .round')
  await act('.gal-grid-toggle')
  await wait('.gal-heart')
  await count('.gal-seen',total)
  await home()
  passed('galaxy, gallery, photo viewer, all ' + total + ' stars, heart')

  await open('museum','.mu-stage canvas',true)
  await act('.mu-move button',1)
  await at('.mu-stage canvas').focus()
  await page.keyboard.press('ArrowRight')
  await act('.mu-title')
  assert.ok(await at('.mu-options button').count()>=6)
  await act('.mu-options button',1)
  await act('.mu-tour')
  await wait('.mu-open')
  const first = await at('.mu-tools p').textContent()
  await page.waitForFunction(text => document.querySelector('.mu-tools p')?.textContent !== text, first)
  await act('.mu-open')
  await imageReady('.viewer img')
  await act('.viewer header .round')
  await act('.mu-grid-switch')
  await act('.mu-grid button')
  await imageReady('.viewer img')
  await act('.viewer header .round')
  await home()
  passed('3D museum, movement, room selection, timed tour, frame and grid viewer')

  await open('map','.atlas-map .leaflet-atlas-base-pane path',true)
  await page.waitForFunction(() => document.querySelectorAll('.atlas-map .leaflet-atlas-base-pane path').length > 100)
  await count('.atlas-tools button',3)
  await act('.atlas-tools button')
  await act('.atlas-tools button',2)
  await act('.atlas-tools button',1)
  await act('.atlas-edit')
  await wait('.page-admin .ad-add')
  assert.equal(await at('.page-admin nav button').nth(2).getAttribute('aria-pressed'),'true')
  await home()
  passed('local Leaflet world map, zoom and opening admin')

  await open('cinema','.flx-watch',true)
  await count('.flx-list button',6)
  await act('.flx-scroll button',1)
  await act('.flx-watch')
  await act('.flx-toggle')
  await imageReady('.flx-frame.current img')
  await page.keyboard.press('ArrowLeft')
  assert.equal(await at('.flx-seek input').inputValue(),'1')
  await act('.flx-tools button[aria-pressed]',-1)
  assert.equal(await at('.flx-controls p').count(),0)
  await act('.flx-tools button[aria-pressed]',-1)
  await wait('.flx-controls p')
  await at('.flx-tools select').selectOption('3')
  await act('.flx-tools button',2)
  assert.equal(await at('.flx-seek input').inputValue(),'0')
  await page.keyboard.press('Escape')
  await at('.flx-dialog').waitFor({state:'detached'})
  await home()
  passed('cinema, six episodes, pause, next frame and episode, subtitles and speed')

  await open('book','.sb-spread',true)
  await page.keyboard.press('ArrowLeft')
  await wait('.sb-flat:not([inert]) .sb-envelope')
  assert.equal(await at('.sb-nav select').inputValue(),'1')
  await act('.sb-envelope')
  await wait('.sb-letter[open] p')
  await act('.sb-letter button')
  await at('.sb-nav select').selectOption(String(total-1))
  await act('.sb-flat:not([inert]) .sb-polaroid')
  await imageReady('.viewer img')
  await act('.viewer header .round')
  await home()
  passed('RTL book, keyboard page turn, envelope, last page and Polaroid')

  await open('secrets','.g7-opener')
  await act('.g7-opener')
  await act('.g7-mail button:enabled')
  await wait('.g7-letter p')
  await act('.g7-nav button')
  await wait('.g7-mail button')
  await home()
  passed('chest, envelopes and surprise')

  await open('future','.ft-add',true)
  await act('.ft-add')
  await at('dialog.ft-modal input').fill('اختبار محلي')
  await act('.ft-kind button',1)
  await act('dialog.ft-modal .soft.gold')
  await act('.ft-check',-1)
  assert.equal(await at('.ft-check').last().getAttribute('aria-pressed'),'true')
  await act('.ft-compose')
  await at('dialog.ft-modal input:not([type=date])').fill('اختبار محلي')
  await at('dialog.ft-modal textarea').fill('تجربة محليّة للرسالة المؤجّلة')
  const unlock = at('dialog.ft-modal input[type=date]')
  await unlock.fill(await unlock.getAttribute('min'))
  await act('dialog.ft-modal .soft.gold')
  await wait('.ft-letter:disabled')
  await wait('.ft-countdown')
  await home()
  passed('dream, time capsule and date lock with countdown in a temporary browser context')

  await open('games','.g7-list button')
  await count('.g7-list button',5)
  const reward = async name => {
    await wait('.g7-reward blockquote')
    await act('.g7-nav button')
    await wait('.g7-list button')
    passed(name + ' solved, message unlocked')
  }
  phase = 'puzzle'
  await act('.g7-list button',0)
  await act('.g7-play .g7-tools button')
  await imageReady('.g7-preview')
  await act('.g7-play .g7-tools button')
  await count('.g7-board button',9)
  const pieces = await at('.g7-board button img').evaluateAll(images => images.map(
    img => -(parseFloat(img.style.left) + 3*parseFloat(img.style.top))/100))
  for (let i=0; i<9; i++) {
    const target = pieces.indexOf(i)
    if (target===i) continue
    await act('.g7-board button',i)
    await act('.g7-board button',target)
    ;[pieces[target],pieces[i]] = [pieces[i],pieces[target]]
  }
  await reward('puzzle')

  phase = 'pairs'
  await act('.g7-list button',1)
  await count('.g7-pairs button',12)
  const matches = await at('.g7-pairs img').evaluateAll(images => {
    const keys = images.map(x => x.src)
    return [...new Set(keys)].map(src => [keys.indexOf(src),keys.lastIndexOf(src)])
  })
  for (const [a,b] of matches) {
    await act('.g7-pairs button',a)
    await act('.g7-pairs button',b)
  }
  await reward('pairs')

  phase = 'quiz'
  await act('.g7-list button',2)
  for(let q=0; q<100; q++) {
    await wait('.g7-quiz .g7-answers button')
    const numAnswers = await at('.g7-answers button').count()
    for(let n=0; n<numAnswers; n++) {
      await act('.g7-answers button',n)
      if (await at('.g7-reward,.g7-answers .is-correct').count()) break
    }
    if(await at('.g7-reward').count()) break
    await act('.g7-round .g7-tools button')
  }
  await reward('quiz')

  phase = 'guess'
  await act('.g7-list button',3)
  for (let q=0; q<3; q++) {
    await imageReady('.g7-lens img')
    const correct = await at('.g7-guess').evaluate(el => {
      const file = img => new URL(img.src).pathname.split('/').pop()
      const target = file(el.querySelector('.g7-lens img'))
      return [...el.querySelectorAll('.g7-answers img')].findIndex(img => file(img)===target)
    })
    assert.ok(correct>=0)
    await act('.g7-answers button',correct)
    if(q<2) await act('.g7-round .g7-tools button')
  }
  await reward('guess')
  phase = 'treasure'
  await act('.g7-list button',4)
  await count('.g7-heart path',6)
  await act('.g7-play .g7-gold')
  await reward('treasure')
  await home()

  phase = 'finale and persistence'
  await count('.world-count i.lit',8)
  await act('.world-status button')
  await count('.final-stage .final-orb',8)
  await count('.love-sky i',180)
  await imageReady('.final-images img')
  await wait('.final-letter')
  await wait('.final-letter strong')
  await act('.final-back')
  await wait('.world-status button')
  await page.reload()
  await act('.skip')
  await count('.world-count i.lit',8)
  await wait('.world-status button')
  await open('galaxy','.gal-heart')
  await home()
  await open('games','.g7-list button')
  await count('.g7-list button > svg.lucide-check',5)
  await act('.g7-list button',4)
  await wait('.g7-reward')
  passed('eight worlds, finale unlock and progress restored after reload')
}

async function mobile({page, at, act, count, wait, fits, imageReady, home, open}) {
  await act('.bar-side button',-1)
  const toggles = at('.options input[type="checkbox"]')
  assert.equal(await toggles.nth(2).isChecked(),true)
  await toggles.nth(1).check()
  await act('.options header button')
  await act('.skip')
  await count('[data-world]',8)
  await fits()
  assert.equal(await at('.world-grid canvas').count(),0)
  await open('galaxy','.gal-star')
  await act('.gal-star')
  await imageReady('.viewer img')
  await act('.viewer header button')
  await home()
  await open('museum','.mu-grid button')
  await act('.mu-tour')
  await imageReady('.mu-projector img')
  await act('.mu-tour')
  await home()
  await open('map','.atlas-edit')
  await home()
  await open('cinema','.flx-watch')
  await act('.flx-watch')
  await imageReady('.flx-frame.current img')
  await act('.flx-top button')
  await home()
  await open('book','.sb-envelope')
  await act('.sb-nav button',1)
  await act('.sb-envelope')
  await wait('.sb-letter[open]')
  await act('.sb-letter button')
  await home()
  await open('secrets','.g7-opener')
  await home()
  await open('games','.g7-list button')
  await home()
  await open('future','.ft-add')
  await home()
  await act('.world-status button')
  await wait('.final-letter')
  await fits()
  passed('390×844 touch, reduced motion, light mode, all modules with no main horizontal overflow')
}

try {
  if (!process.argv.includes('--mobile-only')) await session(false, desktop)
  if (!process.argv.includes('--desktop-only')) await session(true, mobile)
} catch (error) {
  console.error('Failure during', phase, error.name, error.message.split('\n')[0])
  process.exitCode=1
} finally {
  await browser.close()
}
