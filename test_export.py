"""Run from the project root with Python Playwright and Chromium."""
from tempfile import TemporaryDirectory
import base64, io, subprocess, sys
from PIL import Image, ImageChops, ImageStat
import json
import shutil
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

bus = Path('kejar-bas.json').read_text()
with TemporaryDirectory() as folder, ThreadingHTTPServer(('127.0.0.1', 0), SimpleHTTPRequestHandler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width': 320, 'height': 680}, is_mobile=True,
                            permissions=['clipboard-read', 'clipboard-write'])
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda m: print(m.text) if m.type == 'warning' else None)
    if '--webm' in sys.argv:
        page.add_init_script("""const probe=VideoEncoder.isConfigSupported.bind(VideoEncoder)
          VideoEncoder.isConfigSupported=c=>c.codec.startsWith('avc')?
          Promise.resolve({supported:false}):probe(c)""")
    page.goto(f'http://127.0.0.1:{server.server_port}')
    page.fill('textarea', bus)
    page.eval_on_selector('input', 'e=>{e.value=4;e.oninput()}')
    print(page.inner_text('#format'), flush=True)
    with page.expect_download(timeout=20000) as event:
        page.click('#download')
    download=event.value
    assert page.input_value('input')=='4'
    file=Path(folder)/download.suggested_filename
    download.save_as(file)
    assert file.stem=='kejar-bas'
    info=json.loads(subprocess.check_output(['ffprobe','-v','error','-count_frames',
        '-show_entries','stream=codec_name,width,height,nb_read_frames,r_frame_rate,start_time:format=duration,format_name',
        '-of','json',file]))
    print(file,info)
    stream=info['streams'][0]
    assert (stream['width'],stream['height'],stream['nb_read_frames'])==(360,640,'168')
    assert stream['r_frame_rate']=='24/1' and float(stream['start_time'])==0
    assert abs(float(info['format']['duration'])-7)<.01
    assert file.suffix[1:] in info['format']['format_name'].split(',')
    if '--webm' in sys.argv:
        assert file.suffix=='.webm'
    raw=subprocess.check_output(['ffmpeg','-v','error','-i',file,'-f','rawvideo','-pix_fmt','rgb24','-'])
    size=360*640*3
    for n in [0,24,48,72,96,108,144,167]:
        data=page.eval_on_selector('input','''(e,t)=>{
          e.value=t;e.oninput();return document.querySelector("canvas").toDataURL()
        }''',n/24)
        preview=Image.open(io.BytesIO(base64.b64decode(data.split(',')[1]))).convert('RGB').resize((360,640))
        video=Image.frombytes('RGB',(360,640),raw[n*size:(n+1)*size])
        delta=ImageChops.difference(video,preview)
        for region in [delta,delta.crop((0,549,360,597))]:
            assert max(ImageStat.Stat(region).mean)<7, n
    player=browser.new_page()
    player.set_content('<input type="file"><video muted playsinline></video>')
    player.set_input_files('input',file)
    end=player.evaluate("""async()=>{
        const v=document.querySelector('video')
        v.src=URL.createObjectURL(document.querySelector('input').files[0])
        v.playbackRate=2
        const finished=new Promise((resolve,reject)=>{
            v.onended=()=>resolve(v.currentTime)
            setTimeout(()=>reject(Error("Playback timeout")),12000)
        })
        await v.play()
        return finished
    }""")
    assert abs(end-7)<.01,end
    assert not errors,errors
    browser.close()
    server.shutdown()
