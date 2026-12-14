const width=360, height=640, fps=24
const candidates=[
  {label:'MP4', ext:'mp4', codec:'avc1.42001f', track:'avc'},
  {label:'WebM', ext:'webm', codec:'vp8', track:'V_VP8'}
]

export async function formats(){
  const supported=[]
  if(!window.VideoEncoder || !window.VideoFrame)return supported
  for(const option of candidates){
    const config={codec:option.codec,width,height,framerate:fps,bitrate:1800000,latencyMode:'realtime'}
    if(option.ext==='mp4')config.avc={format:'avc'}
    try{
      if((await VideoEncoder.isConfigSupported(config)).supported)
        supported.push({...option,config})
    }catch{ /* Some browsers reject unknown codecs. */ }
  }
  return supported
}

function surface(w,h){
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  return canvas.getContext('2d',{alpha:false})
}

export async function encode(option,shots,seconds,renderer,progress){
  const mp4=option.ext==='mp4'
  const {Muxer,ArrayBufferTarget}=await (mp4?import('./vendor/mp4.js'):import('./vendor/webm.js'))
  const target=new ArrayBufferTarget()
  const muxer=new Muxer({target,video:{codec:option.track,width,height,...(mp4?{}:{frameRate:fps})},
    ...(mp4?{fastStart:'in-memory'}:{durationMs:seconds*1000})})
  const source=surface(width*2,height*2), output=surface(width,height)
  const render=renderer(source)
  const count=Math.ceil(seconds*fps-1e-8)
  let failure, written=0
  const encoder=new VideoEncoder({
    output(chunk,meta){
      try{muxer.addVideoChunk(chunk,meta);written++}catch(error){failure=error}
    },
    error(error){failure=error}
  })
  try{
    encoder.configure(option.config)
    for(let i=0;i<count;i++){
      if(failure)throw failure
      render(shots,i/fps)
      output.drawImage(source.canvas,0,0,width,height)
      const timestamp=Math.round(i*1e6/fps)
      const duration=Math.round(Math.min(seconds,(i+1)/fps)*1e6)-timestamp
      const frame=mp4?new VideoFrame(output.canvas,{timestamp,duration}):vp8Frame(output,timestamp,duration)
      try{encoder.encode(frame,{keyFrame:i%fps===0})}finally{frame.close()}
      if(i%6===0){
        progress(Math.floor(100*i/count))
        await new Promise(resolve=>setTimeout(resolve,0))
      }
      if(encoder.encodeQueueSize>8)await encoder.flush()
    }
    await encoder.flush()
    if(failure)throw failure
    if(written!==count)throw Error('Incomplete video')
    muxer.finalize()
    return new Blob([target.buffer],{type:'video/'+option.ext})
  }finally{
    if(encoder.state!=='closed')encoder.close()
  }
}

// Supply VP8 with limited-range BT.601 planes to avoid inconsistent RGB
// range conversion across canvas encoders and WebM players.
function vp8Frame(context,timestamp,duration){
  const pixels=context.getImageData(0,0,width,height).data
  const size=width*height
  const planes=new Uint8ClampedArray(size*1.5)
  for(let y=0;y<height;y+=2){
    for(let x=0;x<width;x+=2){
      let r=0,g=0,b=0
      for(let k=0;k<4;k++){
        const i=(y+(k>>1))*width+x+(k&1)
        const red=pixels[i*4], green=pixels[i*4+1], blue=pixels[i*4+2]
        planes[i]=16+.257*red+.504*green+.098*blue
        r+=red;g+=green;b+=blue
      }
      const uv=size+y*width/4+x/2
      planes[uv]=128+(-.148*r-.291*g+.439*b)/4
      planes[uv+size/4]=128+(.439*r-.368*g-.071*b)/4
    }
  }
  return new VideoFrame(planes,{format:'I420',codedWidth:width,codedHeight:height,timestamp,duration,
    colorSpace:{matrix:'smpte170m',primaries:'smpte170m',transfer:'smpte170m',fullRange:false}})
}
