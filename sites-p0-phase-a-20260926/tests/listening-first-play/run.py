"""Real native HTML audio browser regression; isolated synthetic profiles only."""
import http.server, threading, sys, json, time, os, re
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2]
ENGINE=sys.argv[1];MODE=sys.argv[2] if len(sys.argv)>2 else 'candidate'
BUNDLE=ROOT/'.sites-runtime'/('listening-first-play-baseline' if MODE=='baseline' else 'listening-first-play-final' if MODE in ('focused','unavailable') else 'listening-first-play')
HTML=b'<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/app.css"></head><body><div id="app"></div><script src="/bundle.js"></script></body></html>'
class Handler(http.server.BaseHTTPRequestHandler):
 def do_GET(self):
  u=self.path.split('?')[0]
  if u in ('/bundle.js','/app.css'):p=BUNDLE/u[1:]
  elif u.startswith(('/foundation-audio/','/pronunciation-audio/','/writing-audio/','/diagnostic-audio/')):p=ROOT/'public'/u[1:]
  elif u=='/':
   self.send_response(200);self.send_header('Content-Type','text/html;charset=utf-8');self.send_header('Content-Length',str(len(HTML)));self.end_headers();self.wfile.write(HTML);return
  else:
   p=ROOT/'public'/u.lstrip('/')
  if not p.is_file():self.send_error(404);return
  data=p.read_bytes();n=len(data);kind='audio/mpeg' if p.suffix=='.mp3' else 'text/javascript' if p.suffix=='.js' else 'text/css' if p.suffix=='.css' else 'application/octet-stream'
  r=self.headers.get('Range')
  if r and r.startswith('bytes='):
   a,b=r[6:].split('-');a=int(a or 0);b=min(int(b or n-1),n-1)
   if a>=n or b<a:self.send_response(416);self.send_header('Content-Range',f'bytes */{n}');self.end_headers();return
   self.send_response(206);self.send_header('Content-Range',f'bytes {a}-{b}/{n}');data=data[a:b+1]
  else:self.send_response(200)
  self.send_header('Content-Type',kind);self.send_header('Accept-Ranges','bytes');self.send_header('Content-Length',str(len(data)));self.end_headers()
  try:self.wfile.write(data)
  except(BrokenPipeError,ConnectionResetError):pass
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{server.server_port}/'
def log(**x):print(json.dumps({'engine':ENGINE,'mode':MODE,**x},ensure_ascii=False),flush=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('SLE_CHROMIUM','/tmp/chromium'),args=['--no-sandbox','--no-zygote','--disable-gpu']) if ENGINE=='chromium' else pw.webkit.launch()
 c=b.new_context(viewport={'width':1440 if ENGINE=='chromium' else 390,'height':900});q=c.new_page();q.set_default_timeout(25000)
 errors=[];q.on('pageerror',lambda e:errors.append(str(e)))
 q.route('**/*',lambda r:r.continue_() if r.request.url.startswith((url,'data:','blob:')) else r.abort())
 q.goto(url,wait_until='domcontentloaded',timeout=90000);q.wait_for_function('()=>!!window.qa',timeout=90000);q.evaluate("qa.ready()")
 def mount(id):
  q.evaluate('(id)=>qa.mount(id)',id)
  sec=q.locator('.foundation-lesson[data-lesson-id="'+id+'"]');sec.wait_for(timeout=60000);return sec
 def fill(sec,id,version=None):
  a=q.evaluate('([id,version])=>qa.answers(id,version)',[id,version])
  for k,v in a.items():
   el=sec.locator('input[type=radio][name="'+k+'"][value="'+v+'"]')
   if el.count():el.check()
   else:
    # Only WRI-C2-05 in this regression is extended response.
    t=sec.locator('textarea').first;t.fill(v)
  return a
 def start(sec):
  sec.get_by_role('button',name='Go to practice',exact=True).click()
  sec.get_by_role('button',name='Play full audio',exact=True).wait_for(timeout=60000)
 def audio(sec):
  return sec.locator('audio').first
 def trace(sec,sparse=False):
  q.evaluate('''(sparse)=>{window.__nativeTrace={started:0,ended:0,updates:0,dropped:0};const a=document.querySelector('.foundation-lesson audio');let last=-Infinity;a.addEventListener('playing',()=>{if(!window.__nativeTrace.started)window.__nativeTrace.started=performance.now()});a.addEventListener('ended',()=>window.__nativeTrace.ended=performance.now());if(sparse)a.addEventListener('timeupdate',e=>{const now=performance.now();if(now-last<2200){window.__nativeTrace.dropped++;e.stopImmediatePropagation()}else{last=now;window.__nativeTrace.updates++}},true)}''',sparse)
 def play_wait(sec,sparse=False,late_edit=False):
  trace(sec,sparse);sec.get_by_role('button',name='Play full audio',exact=True).click()
  q.wait_for_function('()=>window.__nativeTrace.started>0',timeout=60000)
  if late_edit:
   q.wait_for_function("()=>{const a=document.querySelector('.foundation-lesson audio');return a&&a.duration-a.currentTime<2.8}",timeout=30000)
   # Real input edits while audio is near its end, triggering slow autosave.
   expected=q.evaluate("qa.answers('LIS-A1-07')['LIS-A1-07-Q1']")
   sec.locator('input[name="LIS-A1-07-Q1"]:not([value="'+expected+'"])').first.check()
   sec.locator('input[name="LIS-A1-07-Q1"][value="'+expected+'"]').check()
  q.wait_for_function('()=>window.__nativeTrace.ended>0',timeout=160000)
 def call_delay(start=0,complete=0,draft=0):
  q.evaluate('([s,c,d])=>Object.assign(qa.timing,{startDelay:s,completeDelay:c,draftDelay:d,events:[]})',[start,complete,draft])
 def verify(sec):
  sec.get_by_text('Full audio verified for this attempt.',exact=True).first.wait_for(timeout=25000)
 def score(sec):
  sec.get_by_role('button',name='Submit my work',exact=True).click()
  sec.get_by_text('Your results are saved.',exact=True).first.wait_for(timeout=45000)
 def stored(id):
  return q.evaluate('(id)=>qa.catalog().then(c=>c.attempts.filter(a=>a.lessonId===id).sort((a,b)=>b.createdAt-a.createdAt))',id)
 def unavailable():
  q.route('**/foundation-audio/LIS-A1-06-v1.mp3',lambda r:r.fulfill(status=404,body='missing test asset'))
  missing=mount('LIS-A1-06');start(missing)
  if not missing.get_by_text('Audio playback failed. Please replay the full audio.',exact=True).count():missing.get_by_role('button',name='Play full audio',exact=True).click()
  q.wait_for_function("()=>document.body.innerText.includes('Audio playback failed. Please replay the full audio.')||document.body.innerText.includes('Playback unavailable. No Listening score will be added.')",timeout=20000)
  assert not missing.get_by_text('Full audio verified for this attempt.',exact=True).count()
  fill(missing,'LIS-A1-06');missing.get_by_role('button',name='Submit my work',exact=True).click()
  missing.get_by_text('Play the full audio for this attempt before submitting.',exact=True).wait_for()
  assert not any(a['status']=='scored' for a in stored('LIS-A1-06'))
  log(result='PASS',scenario='unavailable audio warning and no score')
 try:
  if MODE=='unavailable':
   unavailable();assert not errors,errors;sys.exit(0)
  sec=mount('LIS-A1-07');start(sec);fill(sec,'LIS-A1-07')
  if MODE=='baseline':
   call_delay(start=5000);play_wait(sec)
   q.wait_for_function("()=>qa.timing.events.some(e=>e.kind==='complete-reject')||document.body.innerText.includes('Audio was interrupted or skipped.')",timeout=25000)
   log(result='REPRODUCED',native=q.evaluate('window.__nativeTrace'),events=q.evaluate('qa.timing.events'),status=sec.inner_text()[-500:]);assert not errors,errors
  else:
   call_delay(start=3500,complete=2500,draft=2500)
   # Edit an answer to force autosave while first-play transaction is running.
   a=fill(sec,'LIS-A1-07')
   play_wait(sec,sparse=True,late_edit=(MODE=='focused'))
   # At actual ended, click once while server completion is still pending.
   sec.get_by_role('button',name='Submit my work',exact=True).click()
   sec.get_by_text('Your results are saved.',exact=True).wait_for(timeout=45000)
   row=stored('LIS-A1-07')[0];assert row['status']=='scored' and row['playbackCompleted'] and all(r['correct'] for r in row['results'])
   ev=q.evaluate('qa.timing.events');native=q.evaluate('window.__nativeTrace')
   assert next(e['at'] for e in ev if e['kind']=='start-ack')<=native['started']+100
   assert native['dropped']>0
   if MODE=='focused':assert any(e['kind']=='draft-ack' and e['at']>native['ended'] for e in ev),'late save was not exercised'
   log(result='PASS',scenario='first play + slow ticket + sparse updates + immediate submit',native=native,events=ev,score=len(row['results']))
   sec.get_by_role('button',name='Start fill-the-gaps listening practice',exact=True).click();sec.locator('[data-learning-interaction="ListeningDictation"]').wait_for()
   # Independent retake: no inherited completion, missing playback explained.
   sec.get_by_role('button',name='Retake lesson',exact=True).click();sec.get_by_role('button',name='Play full audio',exact=True).wait_for();call_delay();fill(sec,'LIS-A1-07')
   sec.get_by_role('button',name='Submit my work',exact=True).click()
   sec.get_by_text('Play the full audio for this attempt before submitting.',exact=True).wait_for()
   trace(sec);sec.get_by_role('button',name='Play full audio',exact=True).click();q.wait_for_function('()=>window.__nativeTrace.started>0',timeout=30000)
   audio(sec).evaluate('(a)=>{a.currentTime=a.duration-1}')
   q.wait_for_function("()=>document.body.innerText.includes('Audio was interrupted or skipped.')",timeout=30000)
   log(result='PASS',scenario='retake incomplete + skipped audio refused')
   trace(sec);sec.get_by_role('button',name='Play full audio',exact=True).click();q.wait_for_function('()=>window.__nativeTrace.started>0',timeout=30000);q.wait_for_timeout(700);audio(sec).evaluate('(a)=>a.pause()');sec.get_by_role('button',name='Play full audio',exact=True).wait_for();assert not sec.get_by_text('Full audio verified for this attempt.',exact=True).count();log(result='PASS',scenario='partial interrupted playback refused and replay available')
   if MODE=='focused':
    # Reproduce the real audio error on a different lesson; no stale score.
    unavailable()
    log(result='PASS',scenario='final candidate late draft and unavailable audio fail-closed')
    assert not errors,errors
    log(result='PASS',scenario='focused final candidate',pageErrors=errors)
    sys.exit(0)
   play_wait(sec);verify(sec);play_wait(sec);verify(sec);score(sec)
   rows=stored('LIS-A1-07');assert len(rows)==2 and all(r['status']=='scored' and r['playbackCompleted'] for r in rows)
   log(result='PASS',scenario='full replay after seek and voluntary replay, independent retake')
   q.evaluate("qa.seedOld('LIS-A1-04')")
   old=mount('LIS-A1-04');old.get_by_role('button',name='Resume saved practice',exact=False).click();old.get_by_role('button',name='Play full audio',exact=True).wait_for(timeout=30000)
   call_delay(start=1500,complete=800);play_wait(old,sparse=True);verify(old);score(old)
   row=stored('LIS-A1-04')[0];assert row['version']=='1.28.1' and row['playbackCompleted']
   log(result='PASS',scenario='historical 1.28.1 exact version')
   w=mount('WRI-C2-05');start(w);fill(w,'WRI-C2-05');call_delay(start=1500,complete=1000)
   play_wait(w,sparse=True);w.get_by_role('button',name='Submit my work',exact=True).click()
   q.wait_for_function("()=>document.body.innerText.includes('Your submitted writing is saved.')||document.body.innerText.includes('Your work is saved for an authorized adult')",timeout=45000)
   row=stored('WRI-C2-05')[0];assert row['status']=='pending_review' and row['playbackCompleted'] and not row['evidence']
   log(result='PASS',scenario='WRI-C2-05 verified real interview, no auto score')
   assert not errors,errors
   log(result='PASS',scenario='all first-play browser cases',pageErrors=errors)
 except Exception:
  print(q.locator('body').inner_text()[-2200:],flush=True);print('events',q.evaluate('qa.timing.events'),flush=True);raise
 finally:c.close();b.close();server.shutdown()
