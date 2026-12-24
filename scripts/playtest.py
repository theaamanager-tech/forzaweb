import argparse
import json
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

OBSERVER = """
window.cues = []
window.poses = new Set()
window.addEventListener('langit:cue', ({detail: cue}) => {
  const {room, elapsed, enemy, tick} = langit
  cues.push({at: +elapsed.toFixed(3), tick, room, ...cue, kind:enemy.kind, style:enemy.style})
})
function observe() {
  const g = window.langit
  if (g) {
    poses.add(g.clip)
    poses.add((g.enemy.boss ? 'boss:' : g.enemy.kind === 'cinderhorn' ? 'beetle:' : 'wolf:') + g.enemy.clip)
  }
  requestAnimationFrame(observe)
}
requestAnimationFrame(observe)
const connect = AudioNode.prototype.connect
AudioNode.prototype.connect = function (to, ...args) {
  if (to === this.context.destination) {
    window.analyser = this.context.createAnalyser()
    connect.call(this, analyser)
  }
  return connect.call(this, to, ...args)
}
window.peak = () => {
  const samples = new Float32Array(analyser.fftSize)
  analyser.getFloatTimeDomainData(samples)
  return Math.max(...samples.map(Math.abs))
}
"""

KEYS = {'z':'z', 'x':'heavy', '1':'dash', '2':'rise', '3':'bloom', '4':'solstice',
        '5':'starfall', 'r':'ultimate', 'Space':'jump', 'Shift':'dodge', 'e':'step'}

class Run:
    def __init__(self, browser, url, api, touch, output, width=1280, portrait=False, paced=False):
        self.api = api
        self.touch = touch
        self.output = output
        self.paced = False
        self.errors = []
        w,h = (390,844) if portrait else (844,390) if touch else (width,round(width*9/16))
        self.page = browser.new_page(viewport={'width':w,'height':h}, has_touch=touch, is_mobile=touch)
        self.cdp = self.page.context.new_cdp_session(self.page)
        self.pointers = {}
        self.page.add_init_script(OBSERVER)
        self.page.on('pageerror', lambda e: self.errors.append(e.stack))
        self.page.on('console', lambda m: self.errors.append(m.text) if m.type == 'error' else None)
        self.page.on('response', lambda r: self.errors.append(f'{r.status}: {r.url}') if r.status >= 400 else None)
        self.page.on('requestfailed', lambda r: self.errors.append(f'{r.failure}: {r.url[:200]}'))
        offline = url.startswith('file:')
        if offline:
            self.page.context.set_offline(True)
            self.cdp.send('Network.overrideNetworkState', {'offline': True, 'latency': 0, 'downloadThroughput': -1, 'uploadThroughput': -1})
            self.page.on('request', lambda r: self.errors.append(f'Network request: {r.url[:200]}')
                         if r.url.startswith(('http:', 'https:')) else None)
            self.page.on('websocket', lambda ws: self.errors.append(f'WebSocket: {ws.url[:200]}'))
        self.page.goto(url + '?uji' + ('&webgl' if api=='WebGL 2' else ''))
        self.page.wait_for_selector('#start:visible, #retry:visible',timeout=90000)
        assert self.page.locator('#start').is_visible(), self.page.locator('#status').text_content()
        if offline:
            assert self.page.evaluate("""!navigator.onLine && location.protocol==='file:' &&
                !document.querySelector('#classic') && document.querySelector('#licenses').content.textContent.includes('Apache License')""")
        renderer = self.page.locator('canvas').get_attribute('data-renderer')
        assert renderer == api, f'Expected {api}, got {renderer}'
        assert self.page.evaluate('new Set(Array.from(document.querySelectorAll("[id]"), el => el.id)).size === document.querySelectorAll("[id]").length')
        self.wait('Array.from(document.images).every(image => image.naturalWidth > 0)')
        self.adapter = self.page.locator('canvas').get_attribute('data-adapter')
        print(api, self.adapter, 'portrait' if portrait else 'touch' if touch else 'keyboard', 'ready', flush=True)
        self.page.wait_for_timeout(350)
        if paced:
            self.paced = True
            self.frames = 0
            self.page.set_default_timeout(180000)
            now = int(time.time())
            self.page.clock.install(time=now)
            self.page.clock.pause_at(now+30)
            self.advance()

    def advance(self):
        self.page.clock.fast_forward(60)
        self.frames += 1
        if self.frames % 24 == 0:
            self.cdp.send('Page.captureScreenshot', {'clip': {'x':0,'y':0,'width':1,'height':1,'scale':1}})

    def wait(self, condition, timeout=15000):
        if not self.paced:
            self.page.wait_for_function(f'() => ({condition})', timeout=timeout)
            return
        audio = 'peak(' in condition or 'analyser' in condition
        for _ in range(0, timeout, 60):
            if self.page.evaluate(f'() => ({condition})'): return
            self.advance()
            if audio: self.page.wait_for_timeout(60)
        raise TimeoutError(f'{condition} after {timeout} ms')

    def snap(self, name):
        if self.output:
            self.output.mkdir(parents=True, exist_ok=True)
            self.page.screenshot(path=self.output/(name+'.png'))

    def click(self, selector):
        target = self.page.locator(selector)
        if self.touch: target.tap()
        else: target.click()

    def hold(self, key, axis=None):
        if not self.touch:
            self.page.keyboard.down(key)
            return
        selector = '#stick' if axis is not None else f'[data-input="{KEYS[key]}"]'
        box = self.page.locator(selector).bounding_box()
        self.pointers[key] = {'id':1 if axis is not None else 2,
                              'x':box['x']+box['width']*(.5+.5*(axis or 0)),
                              'y':box['y']+box['height']*.5}
        self.cdp.send('Input.dispatchTouchEvent', {'type':'touchStart', 'touchPoints':list(self.pointers.values())})

    def up(self, key):
        if not self.touch:
            self.page.keyboard.up(key)
            return
        released = self.pointers.pop(key)
        self.cdp.send('Input.dispatchTouchEvent', {'type':'touchEnd', 'touchPoints':[released]})

    def press(self, key):
        self.hold(key)
        self.up(key)

    def cast(self, key):
        self.wait('langit.ready')
        self.press(key)
        self.wait('!langit.ready', 3000)

    def practice(self):
        self.click('#title [data-action="help"]')
        assert self.page.locator('#reference article').count() == 8
        self.click('#back')
        self.click('#start')
        self.wait('window.analyser && peak() > .001')
        if not self.touch: self.hold('c')
        self.hold('a', -.34)
        self.wait("langit.clip === 'Walk' && langit.x < -.42")
        self.up('a')
        if not self.touch: self.up('c')
        self.hold('d', .9)
        self.wait("langit.clip === 'Run' && langit.x > .26")
        self.press('e')
        self.wait("langit.clip === 'Dash'")
        self.up('d')
        self.wait("langit.ready && langit.x > 2.5")
        self.press('Space')
        self.wait("langit.clip === 'Jump' && langit.y > .9")
        self.press('3')
        self.wait("cues.some(c => c.event === 'ground')")
        self.press('e')
        self.wait("langit.clip === 'Dash' && !langit.grounded")
        self.wait("langit.clip === 'Fall' && !langit.grounded")
        self.press('Space')
        self.wait("langit.clip === 'DoubleJump'")
        self.press('1')
        self.wait("langit.clip === 'DashSlash' && !langit.grounded")
        self.wait("langit.grounded")
        self.hold('a', -.92)
        self.wait("langit.clip === 'Run'")
        if self.touch:
            self.up('a')
            self.click('[data-action="pause"]')
        else:
            self.press('Escape')
            self.up('a')
        self.wait("document.querySelector('#pausePage').hidden === false && analyser.context.state === 'suspended'")
        frozen = self.page.evaluate('langit')
        if self.paced: self.page.clock.run_for(310)
        self.page.wait_for_timeout(310)
        assert self.page.evaluate('langit') == frozen
        self.click('#pausePage [data-action="options"]')
        self.click('#muted')
        self.click('#optionsPage [data-action="back"]')
        self.click('#pausePage [data-action="back"]')
        self.wait("analyser.context.state === 'running' && peak() < .0002")
        if self.touch:
            self.click('[data-action="pause"]')
            self.click('#pausePage [data-action="options"]')
            self.click('#muted')
            self.click('#back')
            self.click('#back')
        else:
            self.press('m')
        self.wait('peak() > .001')
        self.click('[data-action="pause"]')
        self.click('#pausePage [data-action="start"]')
        self.wait('langit.hp === 2450 && langit.mp === 120 && langit.x === 0 && langit.elapsed < .6')
        self.click('[data-action="pause"]')
        self.click('#pausePage [data-action="menu"]')
        self.wait("document.body.dataset.mode === 'title'")
        print('  walk/run, ground and air dash, jump x2, fall, audio, pause, restart: OK', flush=True)

    def air_combo(self):
        self.cast('2')
        self.wait("langit.clip === 'Launcher'")
        self.hold('z')
        self.wait("langit.clip === 'AirSlash2'")
        if not self.page.evaluate('langit.enemy.boss'): self.snap('03-air')
        self.wait("langit.clip === 'AirSlash3'")
        self.up('z')

    def wolf(self):
        self.hold('d', .92)
        self.wait('langit.x > 2.68')
        self.up('d')
        self.hold('z')
        self.wait("langit.clip === 'Slash4' && langit.phase > .29")
        assert self.page.locator('#combo strong').text_content() == '4'
        self.snap('02-combo')
        self.up('z')
        self.air_combo()
        self.cast('3')
        self.wait("langit.clip === 'Bloom' && langit.phase > .48")
        self.snap('04-bloom')
        self.cast('1')
        self.cast('x')
        self.wait('langit.room === 1 || langit.ready')
        if self.page.evaluate('langit.room === 0'):
            self.hold('z')
            self.wait('langit.room === 1')
            self.up('z')
        print('  wolf defeated', flush=True)

    def bridge(self, fall=False):
        self.wait('langit.ready')
        self.hold('d', .92)
        if fall:
            self.wait('langit.y < -.1')
            self.wait("cues.some(c => c.event === 'rescue')")
            self.up('d')
            self.wait('langit.ready')
            self.hold('d', .92)
        for i, x in enumerate([11.28,16.1,20.65,25.14]):
            self.wait(f'langit.x >= {x}')
            self.press('Space')
            self.wait('!langit.grounded && langit.y > 1.3')
            if i == 1 and fall:
                self.wait('langit.y > 2.43')
                self.snap('05-bridge')
            self.wait('langit.grounded')
        self.up('d')
        self.wait('langit.room === 2 && langit.enemy.boss')
        print('  crossing complete', flush=True)

    def boss(self):
        self.wait("langit.enemy.style === 'pounce' && langit.enemy.attack > .9")
        self.snap('06-boss')
        self.wait('langit.enemy.attack > .5 && langit.enemy.attack < .75')
        self.press('Shift')
        self.wait("cues.some(c => c.event==='evade' && c.room===2)")
        self.wait("cues.some(c => c.event==='mark')")
        self.snap('07-eruption')
        self.cast('r')
        if self.paced and self.output:
            self.wait("langit.clip === 'Eclipse' && langit.phase > .42")
            self.snap('07b-invocation')
        self.wait("langit.clip === 'Eclipse' && langit.phase > .91")
        self.snap('08-ultimate')
        self.cast('5')
        self.wait("langit.clip === 'Starfall' && langit.phase > .8")
        self.snap('09-starfall')
        self.cast('1')
        self.cast('4')
        self.wait("langit.clip === 'Solstice' && langit.phase > .59")
        self.snap('10-solstice')
        self.air_combo()
        self.cast('3')
        self.wait("cues.some(c => c.room===2 && c.style==='claw' && c.event==='attack')")
        self.cast('1')
        self.cast('x')
        self.hold('z')
        self.wait('langit.winner',30000)
        self.up('z')
        assert self.page.evaluate('langit.winner') == 'hero'
        self.page.wait_for_timeout(320)
        self.snap('11-victory')
        self.wait("document.querySelector('#outcome').textContent==='Kemenangan'")
        cues = self.page.evaluate('cues')
        hits = {c['skill'] for c in cues if c['event']=='hit'}
        required = {'z1','z2','z3','z4','heavy','wave','rise','dash','air','air2','air3','starfall','solstice','bloom','ultimate','beast'}
        assert required <= hits, required-hits
        assert {'pounce','claw','eruption'} <= {c['style'] for c in cues if c['event']=='attack' and c['room']==2}
        assert sum(c['event']=='flare' for c in cues) >= 3
        assert {'wolf:Launch','wolf:Hit','wolf:Death','boss:Spawn','boss:Strike','boss:Death','Victory'} <= set(self.page.evaluate('[...poses]'))
        print('  victory, all attacks connected, boss patterns and reactions: OK', self.page.evaluate('langit.elapsed'), flush=True)

    def loss(self):
        self.click('#resultPage [data-action="start"]')
        self.wait('langit.room === 0 && langit.hp === 2450 && langit.enemy.hp === 12700')
        self.cast('r')
        self.cast('5')
        self.cast('1')
        self.hold('z')
        self.wait('langit.room === 1')
        self.up('z')
        self.bridge()
        self.wait("langit.winner === 'beast'",35000)
        assert self.page.evaluate('langit.hp') == 0
        self.wait("document.querySelector('#outcome').textContent==='Arka Tumbang'")
        self.page.wait_for_timeout(330)
        self.snap('12-defeat')
        self.click('#resultPage [data-action="menu"]')
        self.wait("document.body.dataset.mode === 'title'")
        print('  boss defeat, restart and return to menu: OK', flush=True)

    def win(self):
        self.page.evaluate('cues.length=0;poses.clear()')
        if self.paced: self.advance()
        self.snap('00-title')
        if self.touch: self.click('#start')
        else: self.press('Enter')
        self.wait("document.body.dataset.mode==='play' && langit.elapsed > .18")
        self.snap('01-garden')
        self.wolf()
        self.bridge(True)
        self.boss()

    def counter(self, style):
        self.wait(f"langit.enemy.style === '{style}' && langit.enemy.attack > .8")
        self.snap('warn-'+style)
        self.wait("langit.enemy.attack > .5 && langit.enemy.attack < .64")
        self.press('Shift')
        self.wait("langit.riposte > 0 && !document.querySelector('#counter').hidden")
        self.snap('evade-'+style)
        self.wait('langit.ready')
        self.press('z')
        self.wait("langit.clip === 'Finisher'")
        self.wait(f"cues.some(c => c.event==='hit' && c.skill==='riposte' && c.style==='{style}')")
        self.snap('counter-'+style)

    def trial(self):
        self.click('[data-action="trial"]')
        self.wait("langit.trial && langit.clip === 'Guard' && langit.phase > .62")
        self.snap('senja')
        self.page.evaluate('cues.length=0;poses.clear()')
        self.click('#start')
        self.wait("document.body.dataset.mode==='play' && langit.elapsed > .18")
        self.hold('d', .92)
        self.wait('langit.x > 2.68')
        self.up('d')
        self.press('Space')
        self.wait('langit.y > 1.42')
        self.press('x')
        self.wait("cues.some(c => c.event==='hit' && c.skill==='plunge')")
        assert self.page.evaluate('langit.grounded && langit.enemy.hp === 10720')
        self.snap('plunge')
        self.air_combo()
        for key in ('3','1','x'): self.cast(key)
        self.hold('z')
        self.wait('langit.defeated === 1')
        self.up('z')
        self.wait("langit.enemy.kind === 'cinderhorn' && langit.enemy.hp === 14800")
        self.counter('rush')
        for key in ('5','1','4','3'): self.cast(key)
        self.hold('z')
        self.wait('langit.room === 1 && langit.defeated === 2')
        self.up('z')
        self.bridge()
        assert self.page.evaluate('langit.enemy.hp') == 35600
        self.counter('pounce')
        for key in ('r','5','1','4','3'): self.cast(key)
        self.wait("langit.enemy.hp <= 17800 && cues.filter(c => c.event==='mark' && c.room===2).length >= 5")
        assert self.page.evaluate("new Set(cues.filter(c=>c.event==='mark' && c.room===2).slice(-5).map(c=>c.x)).size") == 5
        self.snap('furious')
        self.air_combo()
        self.cast('x')
        self.cast('1')
        self.hold('z')
        self.wait('langit.winner',30000)
        self.up('z')
        self.wait("document.querySelector('#outcome').textContent==='Kemenangan'")
        assert self.page.evaluate("langit.winner==='hero' && langit.defeated===3 && langit.dodges>=2 && !langit.rescues")
        assert self.page.evaluate("cues.filter(c => c.room===2 && c.event==='flare').length >= 5")
        assert {'beetle:Spawn','beetle:Strike','beetle:Death','Finisher','Victory'} <= set(self.page.evaluate('[...poses]'))
        self.snap('result')
        print('  trial victory, plunge, two counters, beetle rush and five boss flares: OK', flush=True)

    def replay(self):
        finish = self.page.evaluate('langit')
        original = self.page.evaluate('cues')
        best = self.page.evaluate("localStorage.getItem('silvershard.langit.best.trial')")
        assert json.loads(best) == {'rank':finish['rank'],'elapsed':finish['elapsed']}
        self.click('[data-action="replay"]')
        self.wait('langit.replay && langit.elapsed > .42')
        self.click('#endReplay')
        self.wait("document.body.dataset.mode==='result'")
        assert self.page.evaluate('langit') == finish
        self.page.evaluate('cues.length=0')
        self.click('[data-action="replay"]')
        self.wait('langit.replay && langit.elapsed > .42')
        self.page.keyboard.press('5')
        self.snap('playback')
        self.wait('langit.winner',95000)
        assert self.page.evaluate('langit') == dict(finish, replay=True)
        assert self.page.evaluate('cues') == original
        assert self.page.evaluate("localStorage.getItem('silvershard.langit.best.trial')") == best
        self.click('#resultPage [data-action="menu"]')
        self.wait("document.body.dataset.mode==='title' && !document.querySelector('#record').hidden")
        self.click('[data-action="story"]')
        self.wait("!langit.trial && document.querySelector('#record').hidden")
        print('  early exit, exact replay, live input ignored and separate record: OK', flush=True)

    def verify(self, trial=False):
        try:
            if trial:
                self.trial()
                self.replay()
            else:
                self.practice()
                self.win()
                self.loss()
            assert not self.errors, self.errors
            if self.output:
                data = self.page.evaluate('({poses:[...poses],cues,renderer:document.querySelector("canvas").dataset.renderer})')
                data.update(adapter=self.adapter, paced=self.paced, trial=trial, touch=self.touch, viewport=self.page.viewport_size)
                (self.output/'run.json').write_text(json.dumps(data,indent=2))
        except Exception:
            print(self.page.evaluate('({state:window.langit,cues:cues.slice(-8)})'),self.errors,flush=True)
            self.snap('failure')
            raise
        finally:
            self.page.close()

if __name__ == '__main__':
    args = argparse.ArgumentParser()
    source = args.add_mutually_exclusive_group()
    source.add_argument('--url', default='http://127.0.0.1:4187/')
    source.add_argument('--offline', type=Path, metavar='HTML', help='Open a standalone HTML file with networking disabled')
    args.add_argument('--renderer', choices=['webgl','webgpu','both'], default='both')
    args.add_argument('--touch', action='store_true')
    args.add_argument('--portrait', action='store_true')
    args.add_argument('--software', action='store_true')
    args.add_argument('--paced', action='store_true', help='Advance Chrome in 60 ms steps between inputs on slow renderers')
    args.add_argument('--trial', action='store_true', help='Play Ujian Senja and compare its replay instead of the story route')
    args.add_argument('--output', type=Path)
    args.add_argument('--width', type=int, default=1280)
    cfg = args.parse_args()
    if cfg.offline:
        cfg.url = cfg.offline.resolve(strict=True).as_uri()
    flags = ['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-gl=angle',
             '--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan'] if cfg.software else []
    with sync_playwright() as p:
        chrome = p.chromium.launch(channel='chrome', headless=True, args=flags)
        print('Chrome', chrome.version, flush=True)
        for backend, name in [('webgl','WebGL 2'),('webgpu','WebGPU')]:
            if cfg.renderer not in [backend,'both']: continue
            variant = '-portrait' if cfg.portrait else '-touch' if cfg.touch else ''
            if cfg.trial: variant += '-trial'
            if cfg.offline: variant += '-offline'
            dest = cfg.output/(backend+variant) if cfg.output else None
            Run(chrome, cfg.url, name, cfg.touch or cfg.portrait, dest, cfg.width, cfg.portrait, cfg.paced).verify(cfg.trial)
            if cfg.offline: print('  file:// offline, licenses included, no network requests: OK', flush=True)
        chrome.close()
