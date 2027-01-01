const $=s=>document.querySelector(s)
const renderer=new T.WebGLRenderer({antialias:true,alpha:false})
const canvas=renderer.domElement
document.body.prepend(canvas)
renderer.xr.enabled=true
renderer.xr.setReferenceSpaceType('local')
renderer.xr.setFramebufferScaleFactor(.9)
const camera=new T.PerspectiveCamera(64,1,.035,290)
const rig=new T.Group()
rig.position.y=1.55;rig.add(camera)
function resize(){
  if(renderer.xr.isPresenting)return
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(1.65,devicePixelRatio));renderer.setSize(innerWidth,innerHeight)
}
resize();window.addEventListener('resize',resize)
const worlds=[world(false),world(true),null,null],buttons=[...document.querySelectorAll('nav button')]
let active=0,yaw=0,pitch=0,drag,px=0,py=0,t=0,eye=1.55
let distance=0,speed=0,moving=true
function toggleRide(){
  if(active===3){t=0;return}
  moving=!moving
  $('#ride').textContent=moving?'Ⅱ　自動移動':'▶　移動再開'
  $('#ride').title=moving?'自動移動を停止':'自動移動を再開'
}
$('#ride').onclick=toggleRide
window.addEventListener('keydown',e=>{
  if(e.code==='Space'&&!e.repeat&&!e.target.closest('button,dialog')){
    e.preventDefault();toggleRide()
  }
})
function choose(index){
  if(active===2&&index!==2)worlds[2].release()
  distance=speed=0; active=index; yaw=pitch=px=py=t=0
  $('#ride').textContent=index===3?'↻　もう一度':moving?'Ⅱ　自動移動':'▶　移動再開'
  $('#ride').title=index===3?'サメの演出を再生':moving?'自動移動を停止':'自動移動を再開'
  if(index===3){
    worlds[3]??=sharkPlaza()
    pitch=.13
  }
  if(index===2){
    worlds[2]??=playroom()
    worlds[2].reset()
    pitch=-.21
  }
  if(index>=2&&!soundChosen&&(audio||navigator.userActivation?.isActive))setSound(true)
  if(index<2&&audio&&!soundChosen)setSound(false)
  $('#hint').lastChild.textContent=index>=2&&!audio?'クリックで効果音・ドラッグで見回す':'ドラッグで見回す'
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===index))
  $('small').textContent=['01　/　FOREST','02　/　CITY','03　/　PLAYROOM','04　/　SHARK'][index]
  $('h1').textContent=['木漏れ日の森','ネオンの大都会','おもちゃの部屋','深海の襲来'][index]
  tune()
}
buttons.forEach((b,i)=>b.onclick=()=>choose(i))
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];$('#hint').style.opacity=0
}
canvas.onlostpointercapture=()=>drag=null
canvas.onpointermove=e=>{
  if(drag){
    yaw+=(e.clientX-drag[0])*.005
    pitch=T.MathUtils.clamp(pitch+(e.clientY-drag[1])*.005,-1.52,1.52)
    drag=[e.clientX,e.clientY]
  }
  px=(e.clientX/innerWidth-.5)*.105;py=(.5-e.clientY/innerHeight)*.07
}
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
let audio,filter,gain,effects,playing=false,soundChosen=false
function tune(){
  if(!audio)return
  effects.gain.setTargetAtTime(playing&&active>=2?1:0,audio.currentTime,.012)
  filter.frequency.setTargetAtTime(active?310:1700,audio.currentTime,.3)
  gain.gain.setTargetAtTime(playing&&active<2?(active?.32:.095):0,audio.currentTime,.12)
}
function prepareAudio(){
  if(!audio){
    audio=new AudioContext()
    effects=audio.createGain();effects.connect(audio.destination)
    const buf=audio.createBuffer(1,audio.sampleRate*6,audio.sampleRate)
    const data=buf.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(.75+.25*sin(i/data.length*pi*4))
    const source=audio.createBufferSource();source.buffer=buf;source.loop=true
    filter=audio.createBiquadFilter();gain=audio.createGain();gain.gain.value=0
    source.connect(filter).connect(gain).connect(audio.destination);source.start()
  }
  audio.resume()
}
function setSound(enabled){
  prepareAudio();playing=enabled;tune()
  $('#hint').lastChild.textContent='ドラッグで見回す'
  $('#sound').setAttribute('aria-pressed',playing)
  $('#waves').setAttribute('d',playing?'M16 8q4 4 0 8m3-11q7 7 0 14':'m16 10 5 5m0-5-5 5')
}
$('#sound').onclick=()=>{soundChosen=true;setSound(!playing)}
for(let i=0;i<2;i++){
  const controller=renderer.xr.getController(i)
  controller.addEventListener('selectstart',()=>choose((active+1)%worlds.length))
  controller.addEventListener('squeezestart',toggleRide)
}
$('#vr').onclick=async()=>{
  try{
    prepareAudio()
    if(active>=2&&!soundChosen)setSound(true)
    if(!navigator.xr)throw Error()
    const session=await navigator.xr.requestSession('immersive-vr')
    session.addEventListener('end',()=>{eye=1.55;requestAnimationFrame(resize)})
    camera.position.set(0,0,0);camera.rotation.set(0,0,0)
    await renderer.xr.setSession(session)
    distance=speed=t=0
    if(active===2)worlds[2].reset()
  }catch(err){
    $('dialog p').textContent=err.name==='NotAllowedError'?'VRの利用を許可して、もう一度お試しください。':'この環境ではVRを開始できません。QuestのブラウザでこのページをHTTPSまたはlocalhostから開いてください。PCではドラッグで360°見回せます。'
    $('dialog').showModal()
  }
}
let last
renderer.setAnimationLoop(now=>{
  const dt=Math.min(.05,Math.max(0,(now-(last??now))/1000));last=now
  t+=dt
  speed=T.MathUtils.damp(speed,moving ? (active ? 1.65 : .46) : 0,moving?1.25:6,dt)
  distance=(distance+speed*dt)%(active ? 120 : 36)
  rig.position.set(0,1.55,active===3?0:-distance)
  if(active===2)worlds[2].update(dt,rig,moving)
  if(!renderer.xr.isPresenting){
    camera.rotation.set(pitch,yaw,0,'YXZ')
    camera.position.lerp(new T.Vector3(px,py,0),.08)
  }
  rig.updateMatrixWorld()
  if(active===2)return worlds[2].render(renderer,camera)
  worlds[active].update(t,eye,distance)
  renderer.render(worlds[active].scene,camera)
})
if(location.hash==='#shark')choose(3)
if(location.hash==='#city')choose(1)
if(location.hash==='#toys')choose(2)
canvas.addEventListener('pointerdown',()=>{if(active>=2&&!audio)setSound(true)})
