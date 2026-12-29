/*! Flight Globe | Made with Natural Earth (public domain)
MIT License

Copyright (c) 2026 Feivora eSIM

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
const radians = Math.PI / 180
const clamp = (x, max=1) => Math.min(max, Math.max(0,x))
const fold = s => s.normalize('NFD').replace(/\p{M}/gu,'').replace(/ø/g,'o')
const aliases = {nyc:'New York', 'new york city':'New York', la:'Los Angeles', sf:'San Francisco',
  roma:'Rome', münchen:'Munich', lisboa:'Lisbon', wien:'Vienna', 'københavn':'Copenhagen',
  marrakech:'Marrakesh', 'saigon':'Ho Chi Minh City', 'osaka':'Ōsaka', 'praha':'Prague'}
let names
export const cities = () => Object.keys(places)
export function resolveRoute(value) {
  const input = typeof value==='string' ? value.split(/,|→|->|\n/) : value
  if(!Array.isArray(input) || input.length<2) throw Error('Enter at least two cities.')
  if(!names) {
    names = new Map()
    for(const s of cities()) names.set(fold(s.toLowerCase()),s)
    for(const s of cities()) names.set(s.toLowerCase(),s)
  }
  const route = input.map((stop,i)=>{
    if(typeof stop==='string'){
      const key=stop.trim().replace(/\s+/g,' ').toLowerCase()
      const name=Object.hasOwn(aliases,key) ? aliases[key] : names.get(key) || names.get(fold(key))
      if(!name) throw Error(key ? 'Unknown city: '+stop.trim() : 'Missing city at stop '+(i+1))
      const [lat,lon] = places[name]
      return {name,lat,lon}
    }
    const {name,lat,lon} = stop || {}
    if(typeof name!=='string' || !name.trim() || !Number.isFinite(lat) || Math.abs(lat)>90 ||
       !Number.isFinite(lon) || Math.abs(lon)>180) throw Error('Invalid stop '+(i+1))
    return {name:name.trim(),lat,lon}
  })
  for(let i=1;i<route.length;i++){
    const a=route[i-1], b=route[i]
    if(a.lat===b.lat && (Math.abs(a.lat)===90 || (a.lon-b.lon)%360===0))
      throw Error('Repeated stop: '+b.name)
  }
  return route
}

function vector(lat,lon) {
  const y=lat*radians, x=lon*radians
  return [Math.cos(y)*Math.sin(x), Math.sin(y), Math.cos(y)*Math.cos(x)]
}
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const unit = a => {const length=Math.hypot(...a); return a.map(x=>x/length)}

// A great circle in an orthonormal basis, with a stable plane for antipodes.
function leg(a,b) {
  const cos=Math.max(-1,Math.min(1,dot(a,b)))
  const angle=Math.acos(cos)
  let tangent=b.map((x,i)=>x-cos*a[i])
  if(Math.hypot(...tangent)<1e-10)
    tangent=Math.abs(a[1])<.9 ? [-a[2],0,a[0]] : [0,a[2],-a[1]]
  const axis=unit(tangent)
  function point(t) {
    const s=Math.sin(t*angle), c=Math.cos(t*angle)
    return a.map((x,i)=>c*x+s*axis[i])
  }
  const mid=point(.5)
  return {point,angle,lat:Math.asin(Math.max(-1,Math.min(1,mid[1]))),lon:Math.atan2(mid[0],mid[2])}
}

let dots
function landPoints(){
  if(dots) return dots
  dots=[]
  let row=0, col=0, on=false
  for(const char of atob(land)){
    const count=char.charCodeAt(0)
    if(count===255){ row++; col=0; on=false; continue }
    const lat=row-89.5, n=Math.round(360*Math.cos(lat*radians))
    if(on) for(let j=0;j<count;j++) dots.push(vector(lat,(col+j+.5)*360/n-180))
    col+=count
    on=!on
  }
  return dots
}

function camera(lat,lon,r) {
  const x=Math.cos(lon), z=Math.sin(lon), c=Math.cos(lat), s=Math.sin(lat)
  const right=[x,0,-z], up=[-z*s,c,-x*s], eye=[z*c,s,x*c]
  return {right,up,eye, project:p=>[r*dot(right,p),-r*dot(up,p),dot(eye,p)]}
}

function paintWorld(ctx,cam,r) {
  const grad=ctx.createRadialGradient(-r*.36,-r*.52,0,0,0,r)
  grad.addColorStop(0,'#284b83')
  grad.addColorStop(.68,'#142d54')
  grad.addColorStop(1,'#08182f')
  ctx.fillStyle=grad
  ctx.beginPath()
  ctx.arc(0,0,r,0,2*Math.PI)
  ctx.fill()

  ctx.lineWidth=.65
  ctx.strokeStyle='rgba(179,209,255,.17)'
  ctx.beginPath()
  function grid(n,fn){
    let pen=false
    for(let i=0;i<=n;i+=3){
      const [x,y,z]=cam.project(fn(i))
      if(z>0) pen ? ctx.lineTo(x,y) : ctx.moveTo(x,y)
      pen=z>0
    }
  }
  for(let lat=-75;lat<=75;lat+=15) grid(360,i=>vector(lat,i))
  for(let lon=0;lon<360;lon+=15) grid(180,i=>vector(i-90,lon))
  ctx.stroke()

  const ink=ctx.createLinearGradient(-r*.4,-r,r*.3,r)
  ink.addColorStop(0,'#d0e4ff')
  ink.addColorStop(.5,'#8eb4ed')
  ink.addColorStop(1,'#426495')
  ctx.fillStyle=ink
  ctx.beginPath()
  for(const p of landPoints()){
    const depth=dot(cam.eye,p)
    if(depth<=0) continue
    const x=r*dot(cam.right,p),y=-r*dot(cam.up,p)
    const size=r*.006*(.45+.55*Math.sqrt(depth))
    ctx.moveTo(x+size,y)
    ctx.arc(x,y,size,0,Math.PI*2)
  }
  ctx.fill()
}

function drawFlight(ctx,cam,r,segment,t,from,to,accent,width) {
  const start=cam.project(segment.point(0)), end=cam.project(segment.point(1))
  const dx=end[0]-start[0],dy=end[1]-start[1], dist=Math.hypot(dx,dy)||1
  // Offset the line on screen to separate the air path from the city markers.
  const bow=Math.min(.18*r,.24*dist)*(dx<0?-1:1)
  function path(u) {
    const [x,y,z]=cam.project(segment.point(u))
    const h=Math.sin(Math.PI*u)*bow
    return [x+h*dy/dist,y-h*dx/dist,z]
  }
  function line(a,b,color,weight,dash){
    ctx.beginPath()
    let pen=false
    for(let i=0;i<=64;i++){
      const [x,y,z]=path(a+(b-a)*i/64)
      if(z>=-1e-5) pen ? ctx.lineTo(x,y) : ctx.moveTo(x,y)
      pen=z>=-1e-5
    }
    ctx.lineWidth=weight
    ctx.strokeStyle=color
    ctx.setLineDash(dash)
    ctx.stroke()
  }
  const k=clamp(width/470,1.3), scale=Math.max(.68,k)
  ctx.lineCap='round'
  line(t,1,'#ffffffcd',1.8*scale,[3,6])
  line(0,t,'#111f3d95',5*scale,[])
  line(0,t,accent,3.3*scale,[])

  const font=Math.max(11,13*scale)
  ctx.font='600 '+font+'px system-ui, sans-serif'
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  for(const [p,name,sign] of [[start,from,-1],[end,to,1]]){
    const [x,y,z]=p
    if(z<-.001) continue
    ctx.beginPath()
    ctx.arc(x,y,5*scale,0,Math.PI*2)
    ctx.fillStyle=accent
    ctx.fill()
    ctx.strokeStyle='white'
    ctx.lineWidth=2
    ctx.stroke()
    const maxW=width*.39
    const w=Math.min(maxW,ctx.measureText(name).width)+14, h=font+10
    const side=sign*(dx<0?-1:1)
    const left=Math.max(-width/2+2,Math.min(width/2-w-2,x-w/2+side*Math.min(w/2,36)))
    let top=y+(Math.abs(dy)>Math.abs(dx) && sign*dy<0 ? -h-12 : 12)
    if(top+h>width/2-2) top=y-h-12
    if(top< -width/2+2) top=y+12
    ctx.fillStyle='#fff'
    ctx.beginPath()
    ctx.roundRect(left,top,w,h,4)
    ctx.fill()
    ctx.fillStyle='#10213d'
    ctx.fillText(name,left+w/2,top+h/2,maxW)
  }
  const [x,y,z]=path(t)
  if(z<0 || t>=1) return
  const p=path(t-.002),q=path(t+.002)
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(Math.atan2(q[1]-p[1],q[0]-p[0]))
  const size=scale*Math.min(1.25,Math.max(.55,dist/66))
  ctx.scale(size,size)
  ctx.fillStyle='#fff'
  ctx.strokeStyle='#122746'
  ctx.lineJoin='round'
  ctx.lineWidth=2.3
  const jet=new Path2D('M16 0 Q15 -2.2 10 -2.3 L5 -2.3 -3 -14 -6 -14 -3 -2.3 -11 -1.6 -14 -5 -16 -5 -15 0 -16 5 -14 5 -11 1.6 -3 2.3 -6 14 -3 14 5 2.3 10 2.3 Q15 2.2 16 0Z')
  ctx.stroke(jet)
  ctx.fill(jet)
  ctx.restore()
}
export class FlightGlobe extends (globalThis.HTMLElement || class {}) {
  static observedAttributes = ['cities','paused','static','color','duration','loop']
  constructor(){
    super()
    const root=this.attachShadow({mode:'open'})
    root.innerHTML=`<style>
      :host{display:block;min-width:0;max-width:100%;color:inherit;container-type:inline-size}
      canvas{display:block;width:100%;height:auto;aspect-ratio:1}
      [hidden]{display:none!important}
      div{display:flex;align-items:center;gap:6px;font:500 14px/1.35 system-ui,sans-serif}
      span{flex:1;text-align:center;overflow-wrap:anywhere}
      button{color:inherit;background:transparent;border:0;min-width:42px;height:44px;cursor:pointer;font:20px/1 system-ui}
      button:hover{background:#8090a520}
      button:focus-visible{outline:2px solid currentColor}
      output{display:block;font:14px/1.5 system-ui;overflow-wrap:anywhere}
      @container (max-width:320px){div{gap:0;font-size:12px}button{min-width:36px;padding:0}}
      @container (max-width:250px){div{flex-wrap:wrap;justify-content:center}span{flex:0 0 100%;order:-1}}
    </style>
    <canvas role="img"></canvas><output hidden></output>
    <div><button type="button" aria-label="Previous leg">←</button><span></span>
    <button type="button" aria-label="Next leg">→</button><button type="button"></button></div>`
    this.canvas=root.querySelector('canvas')
    this.base=document.createElement('canvas')
    this.info=root.querySelector('span')
    this.controls=root.querySelector('div')
    this.error=root.querySelector('output')
    const [prev,next,toggle]=root.querySelectorAll('button')
    this.prev=prev
    this.next=next
    this.toggle=toggle
    prev.onclick=()=>this.step(-1)
    next.onclick=()=>this.step(1)
    toggle.onclick=()=>this.paused ? this.play() : this.pause()
    this.media=matchMedia('(prefers-reduced-motion: reduce)')
    this.sync=()=>{this.render();this.schedule()}
    this.tick=now=>{
      this.frame=0
      if(this.last && now-this.last<30) {this.frame=requestAnimationFrame(this.tick);return}
      if(this.last) this.position+=Math.min(150,now-this.last)/this.duration
      this.last=now
      if(this.position>=this.legs.length){
        if(this.hasAttribute('loop')) this.position=0
        else {this.position=this.legs.length; this.pause();return}
      }
      this.render()
      this.frame=requestAnimationFrame(this.tick)
    }
  }
  connectedCallback(){
    if(Object.hasOwn(this,'cities')){
      const initial=this.cities
      delete this.cities
      this.cities=initial
    }
    this.media.addEventListener('change',this.sync)
    document.addEventListener('visibilitychange',this.sync)
    this.resize=new ResizeObserver(()=>this.render())
    this.resize.observe(this)
    this.visible=false
    this.observer=new IntersectionObserver(([entry])=>{
      this.visible=entry.isIntersecting
      this.schedule()
    })
    this.observer.observe(this)
    if(!this.legs) this.load(this.getAttribute('cities'))
    this.sync()
  }
  disconnectedCallback(){
    this.resize?.disconnect()
    this.observer?.disconnect()
    this.media.removeEventListener('change',this.sync)
    document.removeEventListener('visibilitychange',this.sync)
    this.schedule()
  }
  attributeChangedCallback(name,old,value){
    if(old===value) return
    if(name==='cities') this.load(value)
    else if(this.legs) this.sync()
  }
  set cities(value){this.load(value)}
  get cities(){return this.stops?.map(p=>({...p})) || []}
  get duration(){return Math.max(1000,Number(this.getAttribute('duration'))||4800)}
  get reduced(){return this.hasAttribute('static') || this.media.matches}
  get paused(){return this.reduced || this.hasAttribute('paused')}
  get progress(){return this.legs ? this.position/this.legs.length : 0}
  get index(){return Math.min(this.legs.length-1,Math.floor(this.position))}
  load(value){
    this.position=0
    try {this.stops=resolveRoute(value)}
    catch(e){
      this.legs=this.stops=null
      this.canvas.hidden=this.controls.hidden=true
      this.error.textContent=e.message
      this.error.hidden=false
      this.schedule()
      return
    }
    this.error.hidden=true
    this.canvas.hidden=this.controls.hidden=false
    const points=this.stops.map(p=>vector(p.lat,p.lon))
    this.legs=points.slice(1).map((b,i)=>leg(points[i],b))
    this.canvas.setAttribute('aria-label',this.stops.map(p=>p.name).join(' → '))
    this.sync()
  }
  play(){
    if(!this.legs || this.reduced) return
    if(this.progress===1) this.seek(0)
    this.removeAttribute('paused')
  }
  pause(){this.setAttribute('paused','')}
  seek(fraction){
    if(!this.legs || !Number.isFinite(fraction)) return
    this.position=clamp(fraction)*this.legs.length
    this.sync()
  }
  step(delta){
    const n=this.legs.length
    this.position=(this.index+n+delta)%n
    this.sync()
  }
  schedule(){
    cancelAnimationFrame(this.frame)
    this.last=this.frame=0
    if(this.isConnected && this.visible && !document.hidden && !this.paused && this.legs)
      this.frame=requestAnimationFrame(this.tick)
  }
  render(){
    if(!this.legs || !this.isConnected) return
    const w=this.canvas.clientWidth
    if(!w) return
    const px=Math.min(1200,Math.round(w*Math.min(devicePixelRatio,2)))
    if(this.canvas.width!==px || this.canvas.height!==px){
      this.canvas.width=this.canvas.height=this.base.width=this.base.height=px
      this.cached=null
    }
    const i=this.index, current=this.legs[i], n=this.legs.length
    const next=this.legs[i+1] || (this.hasAttribute('loop') ? this.legs[0] : current)
    const phase=this.position-i
    const t=this.reduced ? 1 : clamp(phase/.76)
    const f=this.reduced || current===next || this.progress===1 ? 0 : clamp((phase-.78)/.22)
    const mix=f*f*(3-2*f)
    const dlon=next.lon-current.lon
    const lon=current.lon+mix*Math.atan2(Math.sin(dlon),Math.cos(dlon))
    const lat=current.lat+mix*(next.lat-current.lat)
    const r=w*.465, scale=px/w
    const cam=camera(lat,lon,r)
    const id=[lat,lon,w].join()
    if(this.cached!==id){
      const base=this.base.getContext('2d')
      base.setTransform(scale,0,0,scale,px/2,px/2)
      base.clearRect(-w/2,-w/2,w,w)
      paintWorld(base,cam,r)
      this.cached=id
    }
    const ctx=this.canvas.getContext('2d')
    ctx.resetTransform()
    ctx.clearRect(0,0,px,px)
    ctx.drawImage(this.base,0,0)
    ctx.setTransform(scale,0,0,scale,px/2,px/2)
    const from=this.stops[i].name, to=this.stops[i+1].name
    const color=this.getAttribute('color')
    ctx.globalAlpha=1-mix
    drawFlight(ctx,cam,r,current,t,from,to,color && CSS.supports('color',color) ? color : '#ff703b',w)
    ctx.globalAlpha=1
    const caption=(i+1)+' / '+n+'    '+from+' → '+to
    if(this.info.textContent!==caption) this.info.textContent=caption
    this.prev.hidden=this.next.hidden=n===1
    this.toggle.hidden=this.reduced
    const label=this.paused ? (this.progress===1 ? 'Replay' : 'Play') : 'Pause'
    if(this.toggle.getAttribute('aria-label')!==label){
      this.toggle.setAttribute('aria-label',label)
      this.toggle.textContent=this.paused ? '▶' : 'Ⅱ'
    }
  }
}

// Mount without writing a custom tag in the host markup.
export function mountFlightGlobe(parent,cities,options={}){
  const widget=document.createElement('flight-globe')
  for(const key of ['loop','paused','static','duration','color']){
    const value=options[key]
    if(value!=null && value!==false) widget.setAttribute(key,value===true ? '' : String(value))
  }
  widget.cities=cities
  parent.append(widget)
  return widget
}

// Generated by tools/data.mjs
const land = "AAP/AAn/ABD/ABb/AAIBGf8AAQIg/wMl/wQMAB3/BA0DHv8FDQEBAQEDH/8DAQINBQEDI/8DAQEPBgECKP8FEgkr/wgSCiz/CAEAFAsu/wwCAgIDCg0w/xABBQEBAwEBAQQMNf8iAg43/yECAQIRAgAWAR//JAEAAhcBAQMBDwEe/yYBAAIhAgEKAxz/KQEoCQQa/ysBKwUBAQYZ/y0CLQMRAgICBgP/MAFRAf//NgH//////////z8B/z8D/z8BAAEAAv9AA/9BBAUBAAH/QwT/RAVZAf9FBv9HBv9IBqIB/0oFpAP/SwemA/9OBZkBEQL/TweaAREC/1AGngISAgAB/1EJtAH/Ugm2A/9TDJ4BAQEWA/9VDZwIFAH/Vg2eCBMB/1cNnwr/WQsBAzwBTwMNAQIK/1oQOwdKBwkCAQv/XBA7CUoIBxD/XBI7CkkNABP/XRM6C0kh/14TOg1JIf9fFDkOSSL/YRM5D0ki/2IUOBBIAQAj/2MUORALAT0k/2QVOBMIAzwk/2QYNhMIBDwi/2YaNBMIBD0i/2YbMxQIBD8gDgH/ZxwyFAkEQR0OAf9nHTIVCAVEGP9oHTEXBwVFF/9nHzEYBgZFEQAGHgH/ZiExGwQFRw4DBCAB/2UjMRsGBEcMBQQUAf9lJDEcBwJJAwEGBgIAAf9lJDIbCAJNBgYC/2QmMhsIAU8GBQH/ZScyGloBCQH/ZCkxG2sB/2QqMBtOAQQBFgIKAf9kKzAaSgECAgEBAAEDAg0DAwL/ZCwvGkQFGgkKAf9jLS8bQgMZAQQJBwH/Yi4vG0EBDgERCAUB/2IsMRw/Aw4BAQENCv9jKjEdPgQJAQQBAAEEAQMBAgsIAf9jAQAjAQE1HzwFBAcCAwsBAgT/YyQ2ITsDBgcCAwkD/2QfOiE6BAUJDgH/ZB47IjgEBgkCBAQB/2UdOyQ2AwEBBQkKAf9lHD0kNAICAgcH/2YbPCUyAgIDCgT/ZhorAQ0CAScwAgMDCgX/ZhgrCgUrNAINA/9mFC48HwESAg8BBgIAAf9iAQITLj4eAhEBFgEBAv9fBAETLj8aAQIBEQIYAv9eAgMBAwQACi8/GgIBARgBEAECAf9dAggEAAUCAgABLjkBBhkEEgEFAwsBAwH/XAILATc6BgIYBBIBAwYNAQIB/1oEQTsfBRIBAgcLAQMB/1gGQTkBBBsFEQv/VQlAOAIGGQURC/9UCUA3AwkVBhEKCwL/TgpFNQMKFAgMAgEKDAL/SwxFNAQMEQoLCw0C/0gJAQUNAQEEAQEvMwQOEAoKCwIC/xcBLgkFAw4DMjMDEA4MCAsDAv9GCAYDCQM2MgMRDg0FDQMB/xQBMAgJAQcCODICEwkQBQ8BAv9FBw0BAQI6MQMTCRMBFf9AAQIISzACEwksAwH/PgEDCUsuAg0DAgkvAgH/PQECCw4BOy0CDAABBzb/PAECCw4BAQE5KwINBjj/OgICCw0CPCkCDAM8/zoBAQ4LAj0nAAEBDAI+/zgBAg8DAgUCPiUAAgALAj//NwECGz4YAVf/NgIAHD0WAwYDAQNKCAH/NR88FAUCCkkIAf80IDsQFEcIAgAB/zEkOg4VRQYBAwIBAv8wJTkBAgoVRAUDAwb/LyU3AgQICQEFAQECAUUEAgYD/y4kNgYLAgUCAxEEMwIBAwMHAv8sJQABNAcMAQMCAxEEMgYDCAL/KycyBwwBAwICEgMzAgECAQoC/yonMQcGAQQDAQMEEAI0AQUIAv8qKC4JBwMDBgMDBAYCAQE4/yknLgkGAgMHCgUDOgYCAAH/KCgsAwIHAgICCQgGAzwFA/8oKAECLQkCCgMBAwYCPgQB/yctKQoBCwICAQcEO/8nKSsWAQICCAM6/yYBACMBAwYBAAEiXwIB/yYkAAMDBCBg/yMBACUGAiRbAQL/IQEAKwEBIAEDWQEB/yAeAQ4gBAFWAAEIAf8fHQIOHAECAwJTAQEIAf8cAQEcAg4bAgICBFAAAQgC/x0cAQ0cAgECBQIDAQFECwP/CgEQGwQKHwIHAQABBEELBP8LAQ4ZBggfAgYBAQIDQQoE/wwBAQEKFggIHgIIAgMBAD4KA/8MAggXCAUBAh4BBQIBAwM+CQL/CQQBAQUXCQQCASMHAwEBPQECAwL/BwcAAgEZCAQMARgGAgMAPwMDAQH/ByIIAwoEFgYCQQECAAX/ByEEAQYBCAMXBQJCAAYAAf8EAQMgAgEFAgACBQUWBQFG/wIBAwEAAQAgAAICAQEDBgUIAwsFAQUAPf8BAgIiBQIBAQUFBwQKBQEEAjr/AAIAAgIBAB8AAQQEBAcTCAECAgsAK/8AAgQVAAUAAwECAQEBAwQIEwoCCgEo/wABBBMCAQQCAAEBAQMCBgkQCAUBAQEAAwACACf/BggCAwEBAQUBAQEBAgECAwUBAAkPBgkBAQIBHgACAAEBAv8GBAwEAgEBBwUJEQIMAgEc/xIBAAUBAQMFBQEAChcCAwIAAQARAwT/EAIBAgICAAEBAwABBwkXAQQBAAEBDwMC/xACBAEBAQEBAAEAAQYKFQEHCQACAQEEAf8YAQgKFAEHBv8QAgABAQEBAQACBQoTAgYGBgL/DgEBAQMBAAMCCxQBCAEAAf8UAgILBwESAf8NAQEBAAEAAQADAAsGAhAB/xABAAICCQUCAAEMAf8OAQECAAkGAQMBBwH/DQQABgAC/wwBAAICBP8QAf////////8="
const places = {"Abidjan":[5.322,-4.042],"Abu Dhabi":[24.467,54.367],"Abuja":[9.085,7.531],"Accra":[5.552,-0.219],"Addis Ababa":[9.035,38.698],"Ahmedabad":[23.032,72.578],"Aleppo":[36.232,37.168],"Alexandria":[31.202,29.948],"Algiers":[36.765,3.049],"Amman":[31.952,35.931],"Amsterdam":[52.352,4.915],"Anchorage":[61.22,-149.9],"Andorra":[42.5,1.516],"Ankara":[39.929,32.862],"Antalya":[36.892,30.698],"Antananarivo":[-18.915,47.515],"Apia":[-13.842,-171.739],"Ashgabat":[37.95,58.383],"Asmara":[15.333,38.933],"Astana":[51.181,71.428],"Asunción":[-25.294,-57.643],"Athens":[37.985,23.731],"Atlanta":[33.832,-84.402],"Auckland":[-36.848,174.763],"Austin":[30.269,-97.745],"Baghdad":[33.341,44.392],"Baku":[40.397,49.86],"Bamako":[12.652,-8.002],"Bandar Seri Begawan":[4.883,114.933],"Bandung":[-6.948,107.568],"Bangkok":[13.752,100.515],"Bangui":[4.367,18.558],"Banjul":[13.454,-16.592],"Baotou":[40.654,109.82],"Barcelona":[41.385,2.181],"Bari":[41.114,16.873],"Basel":[47.58,7.59],"Basseterre":[17.302,-62.717],"Beijing":[39.931,116.386],"Beirut":[33.874,35.508],"Belfast":[54.6,-5.96],"Belgrade":[44.821,20.466],"Belmopan":[17.252,-88.767],"Belém":[-1.448,-48.482],"Bengaluru":[12.972,77.558],"Bergen":[60.391,5.325],"Berlin":[52.524,13.4],"Bern":[46.917,7.467],"Bilbao":[43.25,-2.93],"Birmingham":[52.477,-1.922],"Bishkek":[42.875,74.583],"Bissau":[11.865,-15.598],"Bloemfontein":[-29.12,26.23],"Bogota":[4.598,-74.085],"Bologna":[44.5,11.34],"Bordeaux":[44.852,-0.597],"Boston":[42.332,-71.072],"Brasília":[-15.781,-47.918],"Bratislava":[48.15,17.117],"Brazzaville":[-4.257,15.283],"Bridgetown":[13.102,-59.617],"Brisbane":[-27.453,153.033],"Brussels":[50.835,4.331],"Bucharest":[44.435,26.098],"Budapest":[47.502,19.081],"Buenos Aires":[-34.601,-58.399],"Bujumbura":[-3.376,29.36],"Busan":[35.097,129.008],"Cairns":[-16.888,145.763],"Cairo":[30.052,31.248],"Calgary":[51.085,-114.082],"Cali":[3.402,-76.502],"Canberra":[-35.283,149.129],"Cancún":[21.17,-86.83],"Cape Town":[-33.918,18.433],"Caracas":[10.503,-66.919],"Casablanca":[33.602,-7.618],"Castries":[14.002,-61],"Catania":[37.5,15.08],"Changchun":[43.867,125.338],"Changsha":[28.202,112.968],"Chattogram":[22.332,91.798],"Chengdu":[30.672,104.068],"Chennai":[13.092,80.278],"Chiang Mai":[18.8,98.98],"Chicago":[41.832,-87.752],"Chișinău":[47.005,28.858],"Chongqing":[29.567,106.593],"Christchurch":[-43.535,172.63],"Cologne":[50.932,6.948],"Colombo":[6.932,79.858],"Conakry":[9.533,-13.682],"Copenhagen":[55.681,12.562],"Cork":[51.899,-8.496],"Cotonou":[6.402,2.518],"Curitiba":[-25.418,-49.322],"Da Nang":[16.06,108.25],"Dakar":[14.718,-17.475],"Dallas":[32.822,-96.842],"Damascus":[33.502,36.298],"Dar es Salaam":[-6.798,39.266],"Delhi":[28.672,77.228],"Denpasar":[-8.65,115.22],"Denver":[39.741,-104.986],"Detroit":[42.332,-83.082],"Dhaka":[23.725,90.407],"Dili":[-8.559,125.579],"Djibouti":[11.595,43.148],"Doha":[25.287,51.533],"Dongguan":[23.051,113.743],"Dubai":[25.232,55.278],"Dublin":[53.335,-6.251],"Dubrovnik":[42.661,18.091],"Durban":[-29.863,30.978],"Dushanbe":[38.56,68.774],"Düsseldorf":[51.22,6.78],"Edinburgh":[55.948,-3.219],"Edmonton":[53.552,-113.502],"Fairbanks":[64.837,-147.711],"Florence":[43.78,11.25],"Fortaleza":[-3.748,-38.582],"Frankfurt":[50.1,8.675],"Freetown":[8.472,-13.236],"Fukuoka":[33.597,130.408],"Funafuti":[-8.517,179.217],"Fuzhou":[26.082,119.298],"Gaborone":[-24.646,25.912],"Gdańsk":[54.36,18.64],"Geneva":[46.21,6.14],"Georgetown":[6.802,-58.167],"Glasgow":[55.876,-4.253],"Goiânia":[-16.718,-49.302],"Gothenburg":[57.75,12],"Granada":[37.165,-3.585],"Guadalajara":[20.672,-103.332],"Guangzhou":[23.147,113.323],"Guatemala City":[14.623,-90.529],"Guayaquil":[-2.218,-79.922],"Guiyang":[26.582,106.718],"Hamburg":[53.552,9.998],"Hamilton":[32.294,-64.784],"Hangzhou":[30.252,120.168],"Hanoi":[21.035,105.848],"Harare":[-17.816,31.043],"Harbin":[45.752,126.648],"Hargeisa":[9.56,44.065],"Havana":[23.134,-82.366],"Helsinki":[60.178,24.932],"Hiroshima":[34.39,132.441],"Ho Chi Minh City":[10.782,106.693],"Hong Kong":[22.307,114.183],"Honiara":[-9.438,159.95],"Honolulu":[21.309,-157.86],"Houston":[29.822,-95.342],"Hyderabad":[17.402,78.478],"Innsbruck":[47.28,11.41],"Islamabad":[33.702,73.165],"Istanbul":[41.107,29.008],"Izmir":[38.438,27.15],"Jaipur":[26.923,75.808],"Jakarta":[-6.172,106.827],"Jeddah":[21.519,39.217],"Jerusalem":[31.778,35.207],"Jinan":[36.677,116.993],"Johannesburg":[-26.168,28.028],"Kabul":[34.519,69.181],"Kampala":[0.319,32.581],"Kano":[12.002,8.518],"Kanpur":[26.462,80.318],"Karachi":[24.872,66.988],"Kathmandu":[27.719,85.315],"Khartoum":[15.59,32.532],"Kigali":[-1.952,30.059],"Kingston":[17.977,-76.767],"Kingstown":[13.148,-61.212],"Kinshasa":[-4.328,15.313],"Kolkata":[22.497,88.323],"Kraków":[50.062,19.958],"Kuala Lumpur":[3.169,101.698],"Kunming":[25.072,102.678],"Kuwait City":[29.372,47.976],"Kyiv":[50.435,30.515],"Kyoto":[35.032,135.748],"La Paz":[-16.496,-68.152],"Lagos":[6.445,3.39],"Lahore":[31.562,74.348],"Lanzhou":[36.058,103.79],"Las Vegas":[36.212,-115.222],"Libreville":[0.385,9.458],"Lilongwe":[-13.983,33.783],"Lima":[-12.046,-77.052],"Lisbon":[38.725,-9.147],"Liverpool":[53.418,-2.92],"Ljubljana":[46.055,14.515],"Lomé":[6.134,1.221],"London":[51.502,-0.119],"Los Angeles":[33.992,-118.182],"Luanda":[-8.836,13.232],"Lusaka":[-15.415,28.281],"Luxembourg":[49.612,6.13],"Lyon":[45.772,4.828],"Macau":[22.203,113.545],"Madrid":[40.402,-3.685],"Majuro":[7.103,171.38],"Makkah":[21.432,39.818],"Malabo":[3.75,8.783],"Malmö":[55.583,13.033],"Malé":[4.167,73.5],"Managua":[12.155,-86.27],"Manama":[26.236,50.583],"Manchester":[53.502,-2.25],"Manila":[14.606,120.98],"Maputo":[-25.953,32.587],"Maracaibo":[10.732,-71.662],"Marrakesh":[31.632,-8.002],"Marseille":[43.292,5.373],"Maseru":[-29.317,27.483],"Mashhad":[36.272,59.568],"Mbabane":[-26.317,31.133],"Medan":[3.582,98.648],"Medellín":[6.277,-75.577],"Melbourne":[-37.818,144.973],"Melekeok":[7.487,134.627],"Mexico City":[19.444,-99.133],"Miami":[25.79,-80.226],"Milan":[45.472,9.203],"Minneapolis":[44.982,-93.254],"Minsk":[53.902,27.565],"Mogadishu":[2.069,45.365],"Monaco":[43.74,7.407],"Monrovia":[6.315,-10.8],"Monterrey":[25.672,-100.332],"Montevideo":[-34.856,-56.173],"Montréal":[45.502,-73.585],"Moroni":[-11.704,43.24],"Moscow":[55.754,37.614],"Mumbai":[19.019,72.855],"Munich":[48.132,11.573],"Muscat":[23.613,58.593],"Málaga":[36.72,-4.42],"N'Djamena":[12.115,15.047],"Nagoya":[35.157,136.913],"Nagpur":[21.172,79.088],"Nairobi":[-1.281,36.815],"Nanchang":[28.682,115.878],"Nanjing":[32.052,118.778],"Nanning":[22.822,108.318],"Naples":[40.842,14.243],"Nassau":[25.083,-77.35],"Naypyidaw":[19.769,96.117],"New Delhi":[28.6,77.2],"New Orleans":[29.997,-90.042],"New York":[40.752,-73.982],"Niamey":[13.519,2.115],"Nice":[43.717,7.263],"Nicosia":[35.167,33.367],"Nouakchott":[18.086,-15.975],"Nuku'alofa":[-21.139,-175.221],"Orlando":[28.512,-81.382],"Oslo":[59.919,10.748],"Ottawa":[45.419,-75.702],"Ouagadougou":[12.372,-1.527],"Palermo":[38.127,13.348],"Palikir":[6.917,158.15],"Palma":[39.574,2.654],"Panama City":[8.97,-79.535],"Papeete":[-17.533,-149.567],"Paramaribo":[5.835,-55.167],"Paris":[48.869,2.331],"Patna":[25.627,85.128],"Perth":[-31.953,115.838],"Philadelphia":[40.002,-75.172],"Phnom Penh":[11.552,104.915],"Phoenix":[33.542,-112.072],"Phuket":[7.877,98.382],"Pisa":[43.72,10.4],"Podgorica":[42.466,19.266],"Port Louis":[-20.167,57.5],"Port Moresby":[-9.465,147.193],"Port Vila":[-17.733,168.317],"Port-au-Prince":[18.543,-72.338],"Port-of-Spain":[10.652,-61.517],"Portland":[45.522,-122.682],"Porto Alegre":[-30.048,-51.202],"Porto":[41.152,-8.622],"Prague":[50.085,14.464],"Praia":[14.917,-23.517],"Pretoria":[-25.705,28.227],"Pristina":[42.667,21.166],"Puebla":[19.052,-98.202],"Pune":[18.532,73.848],"Pyongyang":[39.021,125.753],"Queenstown":[-45.023,168.725],"Quito":[-0.213,-78.502],"Québec":[46.84,-71.246],"Rabat":[34.025,-6.836],"Recife":[-8.074,-34.918],"Reykjavík":[64.15,-21.95],"Riga":[56.95,24.1],"Rio de Janeiro":[-22.923,-43.227],"Riyadh":[24.643,46.771],"Rome":[41.898,12.481],"Roseau":[15.301,-61.387],"Rotterdam":[51.922,4.478],"Saint George's":[12.053,-61.742],"Saint John's":[17.118,-61.85],"Salvador":[-12.968,-38.482],"Salzburg":[47.81,13.04],"San Diego":[32.822,-117.182],"San Francisco":[37.769,-122.417],"San Jose":[37.302,-121.852],"San José":[9.937,-84.086],"San Juan":[18.44,-66.13],"San Marino":[43.936,12.442],"San Salvador":[13.712,-89.205],"Sanaa":[15.357,44.205],"Santiago":[-33.448,-70.669],"Santo Domingo":[18.472,-69.902],"Sapporo":[43.077,141.338],"Sarajevo":[43.85,18.383],"Seattle":[47.572,-122.342],"Seoul":[37.568,126.998],"Seville":[37.405,-5.98],"Shanghai":[31.218,121.435],"Shenyang":[41.807,123.448],"Shenzhen":[22.554,114.12],"Siem Reap":[13.367,103.85],"Singapore":[1.295,103.854],"Skopje":[42,21.433],"Sofia":[42.685,23.315],"Split":[43.52,16.47],"St. Louis":[38.637,-90.242],"St. Petersburg":[59.941,30.314],"Stockholm":[59.353,18.095],"Stuttgart":[48.78,9.2],"Sucre":[-19.041,-65.26],"Surabaya":[-7.247,112.749],"Surat":[21.202,72.838],"Suva":[-18.133,178.442],"Sydney":[-33.918,151.183],"São Paulo":[-23.557,-46.627],"São Tomé":[0.333,6.733],"Taipei":[25.036,121.568],"Taiyuan":[37.877,112.543],"Tallinn":[59.434,24.728],"Tampa":[27.949,-82.461],"Tarawa":[1.338,173.018],"Tashkent":[41.314,69.293],"Tbilisi":[41.727,44.789],"Tegucigalpa":[14.104,-87.219],"Tehran":[35.674,51.422],"Tel Aviv":[32.082,34.768],"Thimphu":[27.473,89.639],"Tianjin":[39.132,117.198],"Tirana":[41.328,19.819],"Tokyo":[35.687,139.749],"Toronto":[43.702,-79.422],"Toulouse":[43.622,1.448],"Tripoli":[32.892,13.18],"Tromsø":[69.635,18.992],"Tunis":[36.803,10.18],"Turin":[45.072,7.668],"Ulaanbaatar":[47.919,106.915],"Ushuaia":[-54.79,-68.31],"Vaduz":[47.134,9.517],"Valencia":[39.487,-0.402],"Valletta":[35.9,14.515],"Vancouver":[49.275,-123.124],"Vatican City":[41.903,12.453],"Venice":[45.439,12.335],"Verona":[45.44,10.99],"Victoria":[-4.617,55.45],"Vienna":[48.202,16.365],"Vientiane":[17.967,102.6],"Vilnius":[54.683,25.317],"Warsaw":[52.252,20.998],"Washington DC":[38.901,-77.011],"Wellington":[-41.3,174.783],"Windhoek":[-22.57,17.084],"Wuhan":[30.582,114.268],"Xian":[34.277,108.893],"Yamoussoukro":[6.818,-5.276],"Yangon":[16.785,96.165],"Yaoundé":[3.869,11.515],"Yerevan":[40.183,44.512],"Zagreb":[45.8,16],"Zhengzhou":[34.757,113.663],"Zibo":[36.802,118.048],"Zürich":[47.382,8.548],"Ürümqi":[43.807,87.573],"Ōsaka":[34.752,135.458]}
if (globalThis.customElements && !customElements.get('flight-globe')) customElements.define('flight-globe', FlightGlobe)
