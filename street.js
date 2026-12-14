import {courier} from './courier.js'
import {glide, brake} from './timing.js'

export function street(g,action,u,t){
  const run=action==='run', wave=action==='wave'
  const ink='#202842'
  function box(x,y,w,h,color,r=0,border=0){
    g.beginPath()
    g.roundRect(x,y,w,h,r)
    g.fillStyle=color
    g.fill()
    if(border){g.strokeStyle=ink;g.lineWidth=border;g.stroke()}
  }
  box(0,0,360,640,'#93ddee')
  box(30,56,76,76,'#fff3aa',38)
  const offset=run?u*320:0
  for(let k=0;k<10;k++){
    const x=k*89-offset-40,y=112+(k*57)%115
    box(x,y,87,300,['#99baca','#c2c8d6','#87a9c0'][k%3])
    for(let j=0;j<9;j++)box(x+9+j%3*25,y+15+Math.floor(j/3)*35,16,22,'#e5f3f4',3)
  }
  box(0,375,360,265,'#495670')
  for(let x=-offset;x<360;x+=100)box(x,415,56,6,'#fff7cd')
  box(0,449,360,191,'#ffdfa8')
  box(0,449,360,9,'#fff4d1')
  if(wave){
    box(315,151,9,330,ink)
    box(278,118,80,58,'#225c98',10,4)
    g.fillStyle='white';g.font='bold 26px Arial';g.textAlign='center'
    g.fillText('BAS',318,157)
  }
  g.save()
  g.translate(wave?24+46*brake(u):run?132+40*u:65+67*u,223)
  box(0,0,266,171,'#ff7158',20,5)
  box(1,101,264,14,'#ffe995')
  for(let j=0;j<3;j++){
    box(12+j*57,17,50,71,ink,7)
    box(17+j*57,22,40,61,'#84ccd9',5)
    box(22+j*57,27,29,6,'#caf5f6',3)
  }
  box(190,15,60,153,ink,6)
  for(const x of [194,222])box(x,21,24,138,'#85ccde',3)
  if(wave){
    const opening=25*glide(u*2)
    box(220-opening,19,2+opening*2,147,ink)
    box(220-opening,148,2+opening*2,6,'#ffcb6b')
  }
  box(9,129,19,24,'#ac2841',5,3)
  for(const x of [47,217]){
    box(x-25,143,50,50,ink,25)
    box(x-12,156,24,24,'#b8d3e3',12)
  }
  g.restore()
  const x=run?98+88*u:wave?164:106
  box(x-58,492,116,14,'#c49677',7)
  g.save()
  const size=run ? 1.25 : wave ? 1.08 : 1.36
  g.translate(x,500-210*size)
  g.scale(size,size)
  courier(g,action,t)
  g.restore()
}
