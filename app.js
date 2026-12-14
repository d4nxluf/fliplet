import {actions,parseStory} from './story.js'
import {renderer} from './renderer.js'
import {formats,encode} from './export.js'

const $=s=>document.querySelector(s), editor=$('textarea'), demo=editor.value,
  status=$('output'), play=$('#play'), slider=$('input'), canvas=$('canvas'), g=canvas.getContext('2d')
let shots,total,time=0,running=false,last
$('#prompt').textContent=`Return only JSON with one shots array of three objects. Each shot has seconds (1–4, total 6–8), caption (1–24 printable characters in Malay), scene and action. Choose actions in order for a rainy park or a bus chase, or mix valid pairs. Allowed actions by scene: ${JSON.stringify(actions)}. Example:
${JSON.stringify(JSON.parse(demo), (key,value)=>key==='shots'?value.map((shot,i)=>({...shot,scene:'park',action:actions.park[i]})):value,2)}`
$('#copy').onclick=async function(){
  try{await navigator.clipboard.writeText($('#prompt').textContent);this.textContent='Copied ✓'}
  catch{window.getSelection().selectAllChildren($('#prompt'));this.textContent='Text selected · copy manually'}
}
function load(){
  try{
    const {shots:next,duration}=parseStory(editor.value)
    if(shots && next.some((s,i)=>s.scene!==shots[i].scene||s.action!==shots[i].action))time=0
    shots=next;total=duration
    const scenes=new Set(shots.map(s=>s.scene))
    $('h1').textContent=scenes.size>1?'Story preview':scenes.has('park')?'Payung Kecil':'Kejar Bas'
  }catch(e){
    status.className='bad';status.textContent='Invalid JSON · '+e.message+' Last valid story retained.';return
  }
  slider.max=total;time=Math.min(time,total)
  status.className='';status.textContent='✓ Valid JSON   ·   3 shots   ·   '+Number(total.toFixed(2))+' s   ·   9:16'
  draw()
}
function toggle(on){
  running=on;play.textContent=on?'Ⅱ Pause':'▶ Play';last=performance.now()
}
play.onclick=()=>{if(time>=total)time=0;toggle(!running)}
slider.oninput=()=>{time=+slider.value;draw()}
editor.oninput=load
$('#demo').onclick=()=>{toggle(false);time=0;editor.value=demo;load()}
function tick(now){
  if(running){time=Math.min(total,time+Math.max(0,now-last)/1000);last=now;draw();if(time>=total)toggle(false)}
  requestAnimationFrame(tick)
}
const preview=renderer(g)
function draw(){
  const caption=preview(shots,time)
  canvas.setAttribute('aria-label',caption);slider.value=time
  $('footer span').textContent=time.toFixed(1)+' / '+total.toFixed(1)
}
load();requestAnimationFrame(tick)

const download=$('#download'), message=$('#format')
async function setupExport(){
  const choices=await formats()
  if(!choices.length){
    message.textContent='Video export needs a WebCodecs encoder on HTTPS or localhost.'
    return
  }
  message.textContent=choices[0].label+' · 360 × 640 · 24 fps'
  download.disabled=false
  download.onclick=async()=>{
    const previous=message.querySelector("a")
    if(previous)URL.revokeObjectURL(previous.href)
    const story=shots, duration=total, name=$('h1').textContent.toLowerCase().replaceAll(' ','-')
    download.disabled=true
    try{
      for(const choice of choices){
        try{
          const video=await encode(choice,story,duration,renderer,percent=>{
            message.textContent='Encoding '+choice.label+' · '+percent+'%'
          })
          const link=document.createElement('a')
          link.href=URL.createObjectURL(video)
          link.download=name+'.'+choice.ext
          link.textContent='Save '+link.download
          message.replaceChildren(link)
          link.click()
          return
        }catch(error){console.warn(choice.label,error)}
      }
      message.textContent='Export failed. Try a browser with H.264 or VP8 encoding.'
    }finally{download.disabled=false}
  }
}
setupExport()
