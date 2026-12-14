export const actions={park:['rain','open','shelter'],street:['spot','run','wave']}

export function parseStory(text){
  const data=JSON.parse(text), list=data?.shots
  if(!Array.isArray(list)||list.length!==3||Object.keys(data).length!==1)throw Error('Use one shots array with exactly three shots.')
  const legacy=list.every(s=>s && typeof s==='object' && !('scene' in s || 'action' in s))
  const next=list.map((s,i)=>{
    const scene=legacy?'park':s?.scene
    const action=legacy?actions.park[i]:s?.action
    if(typeof scene!=='string'||!Object.hasOwn(actions,scene)||!actions[scene].includes(action))
      throw Error('Shot '+(i+1)+' requires park (rain/open/shelter) or street (spot/run/wave).')
    if(typeof s?.caption!=='string'||!s.caption.trim()||s.caption.length>24||/[\x00-\x1f]/.test(s.caption)||!Number.isFinite(s.seconds)||s.seconds<1||s.seconds>4||Object.keys(s).length!==(legacy?2:4))
      throw Error('Shot '+(i+1)+' needs seconds (1–4) and caption (1–24 characters).')
    return {...s,scene,action}
  })
  const duration=list.reduce((n,s)=>n+s.seconds,0)
  if(duration<6||duration>8)throw Error('Total duration must be 6–8 seconds.')
  return {shots:next,duration}
}
