const $ = selector => document.querySelector(selector)
const screen = $('canvas').getContext('2d')
const font = {
 A:'0e11111f111111',B:'1e11111e11111e',C:'0f10101010100f',D:'1e11111111111e',
 E:'1f10101e10101f',F:'1f10101e101010',G:'0f10101711110f',H:'1111111f111111',
 I:'0e04040404040e',J:'0702020212120c',K:'11121418141211',L:'1010101010101f',
 M:'111b1515111111',N:'11191915131311',O:'0e11111111110e',P:'1e11111e101010',
 Q:'0e11111115120d',R:'1e11111e141211',S:'0f10100e01011e',T:'1f040404040404',
 U:'1111111111110e',V:'11111111110a04',W:'1111111515150a',X:'11110a040a1111',
 Y:'11110a04040404',Z:'1f01020408101f','-':'0000001f000000','.':'00000000000606',
 0:'0e11131519110e',1:'040c040404040e',2:'0e11010204081f',3:'1e01010e01011e',
 4:'02060a121f0202',5:'1f10101e01011e',6:'0e10101e11110e',7:'1f010204080808',
 8:'0e11110e11110e',9:'0e11110f01010e'
}
const clock = new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',timeStyle:'medium'})
let data, failed = false, demo = location.search === '?demo', busy = false, last
function draw(lines) {
  const key = lines.join('|')
  if (last === key) return
  last = key
  $('section').ariaLabel = key.replaceAll('|',', ') + '. Toggle board view'
  screen.clearRect(0,0,1280,320)
  for(let y=0;y<32;y++) for(let x=0;x<128;x++){
    const row = (y+8)%10
    const letter = lines[Math.floor((y+8)/10)-1]?.[Math.floor(x/6)]
    const bits = parseInt(font[letter]?.slice(row*2,row*2+2),16)
    screen.fillStyle = bits & (16 >> (x%6)) ? '#ff991c' : '#19150f'
    screen.beginPath()
    screen.arc(x*10+5,y*10+5,4.4,0,Math.PI*2)
    screen.fill()
  }
}
function render(){
  const now = Date.now()
  $('time').textContent = clock.format(now)
  const fresh = data && now-data.updated < 65000
  const seconds = Math.floor(now/1000)
  const trains = demo ? ['West Ruislip','Ealing Broadway'].map((name,i)=>({
    name, at:(seconds+180-seconds%180+i*180)*1000
  })) : fresh ? data.trains.filter(t=>t.at>=now).slice(0,3) : []
  const lines = trains.map(({name,at},i)=>{
    const mins = Math.floor((at-now)/60000)
    const label = mins ? mins+' MIN' : 'DUE'
    const dest = name.replace('Ealing Broadway','Ealing Bway').toUpperCase()
    return (i+1)+' '+dest.slice(0,18-label.length).padEnd(19-label.length)+label
  })
  if(demo) lines.push('DEMO - LEYTON WEST')
  if(!lines.length) lines.push('LEYTON WESTBOUND',fresh?'NO PREDICTIONS':failed||data?'DATA UNAVAILABLE':'CHECKING TRAINS')
  draw(lines)
  $('#status').textContent = demo?'Demo · sample times':fresh?'TfL · '+clock.format(data.updated):failed||data?'Retrying TfL':'Connecting…'
  $('#demo').textContent = demo?'Go live':'Demo'
  $('#demo').setAttribute('aria-pressed',demo)
}
async function refresh(){
  if(busy || demo || document.hidden) return
  busy=true
  try{
    const response=await fetch('/api/arrivals',{signal:AbortSignal.timeout(12000)})
    if(!response.ok) throw Error()
    const next=await response.json()
    if(!Array.isArray(next.trains)) throw Error()
    data=next
    failed=false
  } catch { failed=true }
  busy=false
  render()
}
$('#demo').onclick=()=>{demo=!demo;render();refresh()}
$('#dim').onclick=()=>{
  const dim=$('#dim').getAttribute('aria-pressed')!=='true'
  $('#dim').setAttribute('aria-pressed',dim)
  $('canvas').style.opacity=dim?0.32:1
}
function toggle(){
  if(document.body.classList.toggle('focus')){
    document.documentElement.requestFullscreen?.().catch(()=>{})
  }else if(document.fullscreenElement) document.exitFullscreen()
}
$('#expand').onclick=$('section').onclick=toggle
$('section').onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();toggle()}}
document.onfullscreenchange=()=>{if(!document.fullscreenElement) document.body.classList.remove('focus')}
document.onkeydown=e=>{if(e.key==='Escape') document.body.classList.remove('focus')}
document.onvisibilitychange=()=>{render();refresh()}
render()
refresh()
setInterval(render,1000)
setInterval(refresh,30000)
