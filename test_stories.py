"""Run from the project root with Python Playwright and Chromium."""
import json
import shutil
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

rain = Path('payung-kecil.json').read_text()
bus = Path('kejar-bas.json').read_text()
with ThreadingHTTPServer(('127.0.0.1', 0), SimpleHTTPRequestHandler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width': 320, 'height': 680}, is_mobile=True,
                            permissions=['clipboard-read', 'clipboard-write'])
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(f'http://127.0.0.1:{server.server_port}')
    page.evaluate('window.pastes=0; document.addEventListener("paste",()=>window.pastes++)')

    def paste(text, title):
        page.evaluate('text=>navigator.clipboard.writeText(text)', text)
        page.focus('textarea')
        page.keyboard.press('Control+a')
        page.keyboard.press('Control+v')
        assert page.inner_text('h1') == title

    def frame():
        return page.eval_on_selector('canvas', 'e=>e.toDataURL()')

    original = frame()
    paste(bus, 'Kejar Bas')
    assert original != frame()
    for n, shot in enumerate(json.loads(bus)['shots']):
        page.eval_on_selector('input', '(e,t)=>{e.value=t;e.oninput()}', [1, 3, 6][n])
        assert page.get_attribute('canvas', 'aria-label') == shot['caption']
    valid = frame()
    for bad in ['{', bus.replace('street', '__proto__'), bus.replace('spot', 'rain'),
                bus.replace('spot', 'unknown'), bus.replace('"action": "spot",', '')]:
        paste(bad, 'Kejar Bas')
        assert 'Invalid' in page.inner_text('output') and frame() == valid
    paste(rain, 'Payung Kecil')
    assert original == frame()
    page.click('#play')
    paste(bus, 'Kejar Bas')
    page.wait_for_timeout(350)
    assert float(page.input_value('input')) > 0
    paste(rain, 'Payung Kecil')
    assert 'Pause' in page.inner_text('#play')
    page.click('#play')
    assert page.evaluate('window.pastes') == 9
    assert page.evaluate('document.documentElement.scrollWidth') <= 320
    assert not errors, errors
    browser.close()
    server.shutdown()
