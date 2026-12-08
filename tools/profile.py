"""Run with Python Playwright installed and CHROMIUM set to the browser executable."""
import argparse
import functools
import json
import os
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument('--seconds', type=int, default=60)
parser.add_argument('--rate', type=int, default=1, help='Fixed simulation steps per ordinary step')
parser.add_argument('--mobile', action='store_true')
parser.add_argument('--out', type=Path, required=True)
args = parser.parse_args()
root = Path(__file__).resolve().parent.parent

class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=str(root)))
threading.Thread(target=server.serve_forever, daemon=True).start()

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'), args=[
        '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--disable-dev-shm-usage'])
    viewport = {'width': 390, 'height': 844} if args.mobile else {'width': 960, 'height': 540}
    page = browser.new_page(viewport=viewport, has_touch=args.mobile, is_mobile=args.mobile)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(f'{r.status} {r.url}') if r.status >= 400 else None)
    page.add_init_script("""{
      const proto=WebGLRenderingContext.prototype
      const create=proto.createTexture,remove=proto.deleteTexture,bind=proto.bindTexture
      const image=proto.texImage2D,copy=proto.copyTexImage2D,sizes=new Map()
      let bound=null
      window.textureStats=()=>[sizes.size,Array.from(sizes.values()).reduce((a,b)=>a+b,0)]
      proto.createTexture=function(){const t=create.call(this);sizes.set(t,0);return t}
      proto.deleteTexture=function(t){sizes.delete(t);return remove.call(this,t)}
      proto.bindTexture=function(target,t){bound=t;return bind.call(this,target,t)}
      proto.texImage2D=function(...args){
        if(bound&&args[1]===0){
          const src=args.length===6?args[5]:null
          sizes.set(bound,(src?src.width*src.height:args[3]*args[4])*4)
        }
        return image.apply(this,args)
      }
      proto.copyTexImage2D=function(...args){if(bound)sizes.set(bound,args[5]*args[6]*4);return copy.apply(this,args)}
    }""")
    page.goto(f'http://127.0.0.1:{server.server_port}/?seed=731')
    page.evaluate("""async rate=>{
      const {Run}=await import('./build/game.js'), {steer}=await import('./tests/driver.mjs')
      const tick=Run.prototype.tick
      Run.prototype.tick=function(dt){
        window.subject=this
        for(let i=0;i<rate;i++){steer(this);tick.call(this,dt)}
      }
    }""", args.rate)
    if args.mobile:
        page.locator('#play').tap()
    else:
        page.locator('#play').click()
    page.wait_for_function("window.subject?.clock>.5")
    page.evaluate("""seconds=>{
      window.intervals=new Float32Array((seconds+5)*240);window.measured=0;let prev
      function sample(n){if(prev&&measured<intervals.length)intervals[measured++]=n-prev;prev=n;requestAnimationFrame(sample)}
      requestAnimationFrame(sample)
    }""",args.seconds)
    samples = []
    for second in range(0, args.seconds, 5):
        page.wait_for_timeout(5000)
        sample = page.evaluate("""()=>({
          simSeconds:Math.round(subject.clock),leg:subject.leg,stage:subject.stage,
          meters:subject.meters,boss:subject.boss?.kind,health:subject.hp,status:subject.outcome,
          heap:performance.memory.usedJSHeapSize,textures:textureStats()[0],textureBytes:textureStats()[1],
          bufferWidth:document.querySelector('canvas').width})""")
        samples.append(sample)
        if second % 60 == 0:
            print(sample, flush=True)
        if errors or sample['status'] != 'running':
            break
    d = sorted(page.evaluate('Array.from(intervals.subarray(0,measured))'), reverse=True)
    tail = d[:max(1, len(d)//100)]
    gl = page.evaluate("""()=>{const g=document.querySelector('canvas').getContext('webgl')
      const ext=g.getExtension('WEBGL_debug_renderer_info');return ext?g.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown'}""")
    result = dict(browser=browser.version, renderer=gl, viewport=viewport, rate=args.rate,
                  frames=len(d), elapsed=sum(d)/1000, avgFPS=1000*len(d)/sum(d),
                  low1FPS=1000*len(tail)/sum(tail), over33ms=sum(v>33.34 for v in d),
                  over50ms=sum(v>50 for v in d), maxMs=max(d), errors=errors, samples=samples)
    args.out.write_text(json.dumps(result, indent=2))
    print({k:v for k,v in result.items() if k!='samples'}, flush=True)
    browser.close()
    if errors or samples[-1]['status']!='running':
        raise SystemExit(1)
