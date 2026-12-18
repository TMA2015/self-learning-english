from playwright.sync_api import sync_playwright
from pathlib import Path
import json, os, shutil
d=Path('.sites-runtime/batch01')
def route(r):
 path=r.request.url.split('42001/')[-1].split('#')[0]
 if path=='':return r.fulfill(content_type='text/html',body='<meta charset=utf-8><meta name="viewport" content="width=device-width"><link rel=stylesheet href="/app.css"><div id=app></div><script src="/app.js"></script>')
 if path.endswith('.mp3'):
  a=Path('public',path).read_bytes();i=int(r.request.headers.get('range','bytes=0-')[6:].split('-')[0]);return r.fulfill(status=206,content_type='audio/mpeg',headers={'Accept-Ranges':'bytes','Content-Range':f'bytes {i}-{len(a)-1}/{len(a)}'},body=a[i:])
 if path in ['app.js','app.css']:return r.fulfill(path=d/path)
 r.abort()

# Run node tests/batch01-browser.mjs first. All HTTP requests are intercepted locally.
def exercise(item):
 lesson,meta=item
 with sync_playwright() as w:
  b=w.chromium.launch(executable_path=os.getenv('SLE_CHROMIUM') or shutil.which('chromium'),args=['--no-zygote','--single-process'])
  p=b.new_page(viewport={'width':375,'height':830})
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.route('**/*',route)
  p.set_default_timeout(9000)
  def click(s):p.get_by_role('button',name=s,exact=True).first.click()
  p.goto('http://127.0.0.1:42001/#'+lesson)
  click('Start practice')
  replay=p.locator('[aria-label="Replay for review"] audio')
  p.get_by_text('Play full audio',exact=True).first.wait_for()
  assert not replay.count() and not p.get_by_text('Open guided practice').count()
  click('Play full audio')
  for el in p.locator('fieldset').all():
   radios=el.locator('input[type=radio]')
   if radios.count():radios.first.check(force=True)
  click_button=p.get_by_role('button',name='Submit my work',exact=True).first
  p.wait_for_timeout(int(meta['ranges'][-1][1]*1000)+1800)
  click_button.click()
  click('Read transcript after submission')
  click('Open guided practice')
  p.get_by_text('Check practice',exact=True).wait_for()
  assert replay.get_attribute('src')==meta['url']
  start,end=meta['ranges'][1]
  click(('Turn' if meta['dialogue'] else 'Sentence')+' 2')
  p.wait_for_function("s=>{const a=document.querySelector('[aria-label=\"Replay for review\"] audio');return !a.paused&&a.currentTime>s}",arg=start)
  p.wait_for_function("()=>document.querySelector('[aria-label=\"Replay for review\"] audio').paused")
  actual=replay.evaluate('a=>a.currentTime')
  assert end-.05<=actual<=end+.2,(lesson,end,actual)
  cards=p.locator('.sle-compact-bank [data-sle-card]')
  for _ in range(cards.count()):
   cards.first.click()
   p.locator('[data-sle-drop="zone"] button.sle-zone-label').first.click()
  tiles=p.locator('[data-sle-token]:not([data-sle-drop])')
  for _ in range(tiles.count()):tiles.first.click()
  click('Check practice')
  p.get_by_text('Try it yourself (optional).',exact=True).wait_for()
  click('Try again')
  click('Retake lesson')
  p.get_by_text('Submit my work',exact=True).first.wait_for()
  assert not replay.count() and not errors,errors
  print(lesson,'PASS',actual,end,flush=True)
  b.close()

from concurrent.futures import ThreadPoolExecutor
with ThreadPoolExecutor(max_workers=3) as pool:
 list(pool.map(exercise,json.loads(Path('content/batch01-replay.json').read_text()).items()))
