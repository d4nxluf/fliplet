import {street} from './street.js'
import {courier} from './courier.js'
import {glide, unfold} from './timing.js'
import {actions} from './story.js'

export function renderer(g){
  let time
  const ink='#242039'
  function oval(x,y,w,h,c){
    g.beginPath();g.ellipse(x,y,w,h,0,0,7);g.fillStyle=c;g.fill()
  }
  function path(d,c,line,width=2){
    const p=new Path2D(d)
    if(c){g.fillStyle=c;g.fill(p)}
    if(line){g.strokeStyle=line;g.lineWidth=width;g.stroke(p)}
  }
  function landscape(i){
    const sky=g.createLinearGradient(0,0,0,510)
    sky.addColorStop(0,['#5489bd','#3f689d','#5486b4'][i]);sky.addColorStop(1,'#ceeee3')
    g.fillStyle=sky;g.fillRect(0,0,360,640)
    for(let k=0;k<12;k++)oval((k*81+50*i)%440-35,50+Math.sin(k*4)*42,80,49,'#d4eff637')
    for(let k=0;k<6;k++)oval(k*92-65,468+Math.sin(k+i)*49,137,146,'#6199a9')
    for(let k=0;k<24;k++){
      const x=(k*71+i*35)%419-30,y=310+Math.sin(k*23)*62
      g.fillStyle='#315768';g.fillRect(x-4,y,8,230)
      for(let j=2;j>=0;j--)path('M'+x+' '+(y+j*44)+'l-45 102q45 17 90 0Z', ['#438888','#307678','#23626d'][j])
    }
    oval(160,606,460,147,'#243f54')
    oval(180,620,365,145,'#588999')
    for(let k=0;k<33;k++){
      const x=k*93%360,y=487+k*71%158
      oval(x,y,6+time*13%24,2,'#b6e8ec66')
      if(x<56||x>307){
        oval(x,493+k%4*7,31,23,'#174f55')
        oval(x,482+k%5*6,4,5,k%2?'#ffd36c':'#ff8879')
      }
    }
  }
  function umbrella(open){
    const w=25+open*381,h=300-open*130
    path('M0 -420V38q0 45 -34 24',null,ink,15)
    path('M0 -402V25',null,'#ccd6da',6)
    g.translate(0,-395)
    for(let j=-2;j<2;j++){
      const a=j*w/2,b=a+w/2
      path('M0 0 Q'+a+' 6 '+a+' '+h+' Q'+(a+b)/2+' '+(h-42)+' '+b+' '+h+' Q'+b+' 6 0 0Z', ['#de424b','#ff7960','#ff534c','#df384e'][j+2],ink,6)
      oval(a,h,7,8,ink)
    }
    oval(w,h,7,8,ink)
  }
  function park(i,u){
    const raise=i===0?0:i===2?1:glide(u*2.6),
      open=i===0?0:i===2?1:unfold((u-.34)*2.7)
    landscape(i)
    for(let k=0;k<165*(i?1:Math.min(1,.12+u));k++){
      const x=(k*137.13+400-time*54)%400,y=(k*79.3+time*(380+k%5*40))%660
      path('M'+x+' '+y+'l-2 14',null,'#dcf7ff99',1.6)
    }
    const size=[2,1.34,.96][i]
    const grip={x:72,y:67-53*raise}
    g.save()
    g.translate([139,142,154][i],[294,303,251][i])
    g.scale(size,size)
    oval(0,210,60,6,'#19263e66')
    g.save()
    g.translate(grip.x,grip.y)
    g.rotate(-.25*raise)
    g.scale(.47,.47)
    umbrella(open)
    g.restore()
    courier(g,actions.park[i],time,grip)
    g.restore()
  }
  return function render(shots,at){
    time=at
    let i=0,t=time
    while(i<2&&t>=shots[i].seconds)t-=shots[i++].seconds
    const {scene,action,seconds}=shots[i]
    g.setTransform(2,0,0,2,0,0);g.lineCap='round';g.lineJoin='round'
    if(scene==='street')street(g,action,t/seconds,t)
    else park(actions.park.indexOf(action),t/seconds)
    const caption=shots[i].caption.trim()
    g.font='bold 22px Arial';g.textAlign='center'
    const width=Math.min(328,g.measureText(caption).width+36)
    g.fillStyle='#171b33ee';g.beginPath();g.roundRect(180-width/2,549,width,48,15);g.fill()
    g.fillStyle='white';g.fillText(caption,180,581,300)
    return caption
  }
}
