"""Exercise a live WebGL world crossing with an unavailable destination texture."""
import functools
import os
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright


def verify():
    root = Path(__file__).resolve().parent.parent
    allow_asset = threading.Event()
    requests = []

    class AssetServer(SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def do_GET(self):
            if self.path.split('?')[0] == '/assets/reactions-8.webp':
                available = allow_asset.is_set()
                requests.append(available)
                if not available:
                    self.send_error(503)
                    return
            super().do_GET()

    handler = functools.partial(AssetServer, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'), args=[
            '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        page = browser.new_page(viewport={'width': 800, 'height': 450})
        page.add_init_script("""{
          window.terrainUploads = 0
          const prototype = WebGLRenderingContext.prototype
          const upload = prototype.texImage2D
          prototype.texImage2D = function(...args) {
            const source = args[5]
            if (source instanceof HTMLCanvasElement && source.width === 256 && source.height === 192) {
              window.terrainUploads++
            }
            return upload.apply(this, args)
          }
        }""")
        page.goto(f'http://127.0.0.1:{server.server_port}/?seed=731')
        page.evaluate("""async () => {
          const {Run} = await import('./build/game.js')
          const {steer} = await import('./tests/driver.mjs')
          const tick = Run.prototype.tick
          Run.prototype.tick = function(dt) {
            window.run = this
            for (let i = 0; i < 18; i++) {
              steer(this)
              tick.call(this, dt)
            }
          }
        }""")
        page.locator('#play').click()
        page.wait_for_function('window.run?.exiting && run.stage === 0 && run.clock-run.arenaExit > 2')
        distance, hp = page.evaluate('[run.distance, run.hp]')
        page.wait_for_function('distance => run.distance > distance+50', arg=distance)
        assert requests.count(False) >= 2, 'Expected multiple failed stream attempts'
        assert page.evaluate('terrainUploads') == 0, 'A failed attempt uploaded terrain'
        page.evaluate('run.jump()')
        allow_asset.set()
        page.wait_for_function('run.stage === 8', timeout=15000)
        assert requests[-1], 'The destination should load once the texture recovers'
        assert page.evaluate('run.hp') == hp
        assert page.evaluate('run.outcome') == 'running'
        browser.close()
        server.shutdown()
    print(f'Passed with {requests.count(False)} failed requests, zero premature terrain uploads and a playable crossing.')


if __name__ == '__main__':
    verify()
