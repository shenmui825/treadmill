/* Larian virtual: pilih laluan atas peta, kira bukit, lukis kedudukan semasa larian.
   Dimuat oleh index.html hanya bila diperlukan (loadRT). Guna pembantu global index.html: $, esc, LS, S, toast, ask, clamp, r1...
   Servis: peta OpenStreetMap, laluan OSRM (FOSSGIS), carian Photon, ketinggian AWS Terrain Tiles. Semua tanpa kunci. */
window.RT=(()=>{
'use strict';
const TILE=256,MAXKM=42;
const rad=d=>d*Math.PI/180;
const wx=(lon,z)=>(lon+180)/360*TILE*2**z;
const wy=(lat,z)=>{const s=Math.sin(rad(clamp(lat,-85,85)));return(.5-Math.log((1+s)/(1-s))/(4*Math.PI))*TILE*2**z};
const unLon=(x,z)=>x/(TILE*2**z)*360-180;
const unLat=(y,z)=>{const n=Math.PI-2*Math.PI*y/(TILE*2**z);return 180/Math.PI*Math.atan(.5*(Math.exp(n)-Math.exp(-n)))};
const dKm=(a,b)=>{const p=rad(b[0]-a[0]),q=rad(b[1]-a[1]),h=Math.sin(p/2)**2+Math.cos(rad(a[0]))*Math.cos(rad(b[0]))*Math.sin(q/2)**2;return 12742*Math.asin(Math.sqrt(h))};
const cumKm=p=>{const c=[0];for(let i=1;i<p.length;i++)c.push(c[i-1]+dKm(p[i-1],p[i]));return c};
function along(p,c,km){const t=c[c.length-1];km=clamp(km,0,t);let a=0,b=c.length-1;while(b-a>1){const m=(a+b)>>1;if(c[m]<=km)a=m;else b=m}
  const f=c[b]>c[a]?(km-c[a])/(c[b]-c[a]):0;return[p[a][0]+(p[b][0]-p[a][0])*f,p[a][1]+(p[b][1]-p[a][1])*f]}
async function getJ(url,ms=12000){const ac=new AbortController(),t=setTimeout(()=>ac.abort(),ms);
  try{const r=await fetch(url,{signal:ac.signal});if(!r.ok)throw new Error('HTTP '+r.status);return await r.json()}finally{clearTimeout(t)}}

/* ---------- peta kecil: seret, cubit, zum ---------- */
class SlipMap{
  constructor(el,o={}){this.el=el;this.o=o;this.c=o.c||[3.14,101.69];this.z=o.z||13;this.t=new Map();this.raf=0;
    el.classList.add('rmap');el.innerHTML='<div class="rtl"></div><svg class="rov"></svg><a class="rat" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>';
    this.tl=el.firstChild;this.sv=el.querySelector('svg');
    this.ro=new ResizeObserver(()=>{if(this.fitP&&!this.moved)this.fit(this.fitP);else this.draw()});this.ro.observe(el);
    if(o.live)this.gest();else el.style.pointerEvents='none'}
  destroy(){this.ro.disconnect();cancelAnimationFrame(this.raf);this.el.innerHTML=''}
  size(){return[this.el.clientWidth,this.el.clientHeight]}
  org(){const[w,h]=this.size();return[wx(this.c[1],this.z)-w/2,wy(this.c[0],this.z)-h/2]}
  px(p,o=this.org()){return[wx(p[1],this.z)-o[0],wy(p[0],this.z)-o[1]]}
  ll(x,y){const o=this.org();return[unLat(o[1]+y,this.z),unLon(o[0]+x,this.z)]}
  zoomAt(x,y,z){z=clamp(z,4,18);const p=this.ll(x,y);this.z=z;const[w,h]=this.size();this.c=[unLat(wy(p[0],z)-y+h/2,z),unLon(wx(p[1],z)-x+w/2,z)];this.draw()}
  fit(pts,pad=this.o.pad||26){this.fitP=pts;this.moved=false;const[w,h]=this.size();if(!pts.length||w<20||h<20)return;
    let a=90,b=-90,c=180,d=-180;for(const p of pts){a=Math.min(a,p[0]);b=Math.max(b,p[0]);c=Math.min(c,p[1]);d=Math.max(d,p[1])}
    const dx=Math.max(1e-9,wx(d,0)-wx(c,0)),dy=Math.max(1e-9,wy(a,0)-wy(b,0));
    this.z=clamp(Math.log2(Math.min(Math.max(20,w-pad*2)/dx,Math.max(20,h-pad*2)/dy)),4,17);
    this.c=[unLat((wy(a,this.z)+wy(b,this.z))/2,this.z),(c+d)/2];this.draw()}
  draw(){if(!this.raf)this.raf=requestAnimationFrame(()=>{this.raf=0;this.now()})}
  now(){const[w,h]=this.size();if(w<2||h<2)return;const o=this.org(),tz=clamp(Math.round(this.z),4,18),s=TILE*2**(this.z-tz),n=2**tz,want=new Set();
    for(let y=Math.floor(o[1]/s);y<=Math.floor((o[1]+h)/s);y++)for(let x=Math.floor(o[0]/s);x<=Math.floor((o[0]+w)/s);x++){if(y<0||y>=n)continue;
      const k=tz+'/'+x+'/'+y;want.add(k);if(!this.t.has(k)){const i=new Image();i.crossOrigin='anonymous';i.alt='';i.draggable=false;i.onload=()=>{i.ok=1;this.prune()};i.onerror=()=>{i.ok=2;i.style.visibility='hidden';this.prune()};
        i.src=`https://tile.openstreetmap.org/${tz}/${((x%n)+n)%n}/${y}.png`;this.tl.appendChild(i);this.t.set(k,i)}}
    this.want=want;
    for(const[k,i]of this.t){const[z,x,y]=k.split('/').map(Number),q=TILE*2**(this.z-z);i.style.cssText+=`;left:0;top:0;width:${q+.6}px;height:${q+.6}px;transform:translate(${x*q-o[0]}px,${y*q-o[1]}px);z-index:${want.has(k)?1:0}`}
    this.prune();this.sv.setAttribute('viewBox',`0 0 ${w} ${h}`);this.sv.innerHTML=this.o.over?this.o.over(p=>this.px(p,o)):''}
  prune(){const w=this.want;if(!w)return;const all=[...w].every(k=>{const i=this.t.get(k);return i&&i.ok});for(const[k,i]of this.t)if(!w.has(k)&&(all||this.t.size>90)){i.remove();this.t.delete(k)}}
  gest(){const el=this.el,P=new Map();let mv=0,t0=0,multi=false,last=null;
    const pos=e=>{const r=el.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
    const st=()=>{const v=[...P.values()];return v.length>1?{x:(v[0][0]+v[1][0])/2,y:(v[0][1]+v[1][1])/2,d:Math.hypot(v[0][0]-v[1][0],v[0][1]-v[1][1])}:{x:v[0][0],y:v[0][1],d:0}};
    el.addEventListener('pointerdown',e=>{if(e.target.closest('a,button'))return;try{el.setPointerCapture(e.pointerId)}catch(x){}P.set(e.pointerId,pos(e));if(P.size===1){mv=0;t0=Date.now();multi=false}else multi=true;last=st()});
    el.addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;P.set(e.pointerId,pos(e));const n=st(),dx=n.x-last.x,dy=n.y-last.y;mv+=Math.hypot(dx,dy);
      if(!multi&&mv<8)  {last=n;this.px0=[(this.px0||[0,0])[0]+dx,(this.px0||[0,0])[1]+dy];return}
      const p0=this.px0||[0,0];this.px0=null;this.moved=true;const[w,h]=this.size();this.c=this.ll(w/2-dx-p0[0],h/2-dy-p0[1]);
      if(n.d&&last.d)this.zoomAt(n.x,n.y,this.z+Math.log2(n.d/last.d));else this.draw();last=n});
    const up=e=>{if(!P.has(e.pointerId))return;const p=pos(e);P.delete(e.pointerId);this.px0=null;if(P.size){last=st();return}
      if(e.type==='pointerup'&&!multi&&mv<8&&Date.now()-t0<600&&this.o.tap)this.o.tap(this.ll(p[0],p[1]));else if(this.o.idle)this.o.idle()};
    el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
    el.addEventListener('wheel',e=>{e.preventDefault();const p=pos(e);this.moved=true;this.zoomAt(p[0],p[1],this.z-Math.sign(e.deltaY)*.5)},{passive:false})}
}

/* ---------- ketinggian: jubin Terrarium (RGB → meter), dibaca dalam telefon ---------- */
const DZ=13,DEM=new Map();
function demTile(x,y){const k=x+'/'+y;if(!DEM.has(k)){if(DEM.size>40)DEM.clear();
  const p=(async()=>{const ac=new AbortController(),t=setTimeout(()=>ac.abort(),15000);
    try{const r=await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${DZ}/${x}/${y}.png`,{signal:ac.signal});if(!r.ok)throw new Error('HTTP '+r.status);
      const b=await createImageBitmap(await r.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'}),c=document.createElement('canvas');c.width=c.height=256;
      const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(b,0,0);const d=g.getImageData(0,0,256,256).data,o=new Float32Array(65536);
      for(let i=0;i<65536;i++)o[i]=d[i*4]*256+d[i*4+1]+d[i*4+2]/256-32768;return o}finally{clearTimeout(t)}})();
  p.catch(()=>DEM.delete(k));DEM.set(k,p)}return DEM.get(k)}
async function elev(pts){const need=new Map(),q=pts.map(p=>[wx(p[1],DZ)-.5,wy(p[0],DZ)-.5]);
  for(const[x,y]of q)for(const a of[0,1])for(const b of[0,1]){const i=Math.floor(x)+a,j=Math.floor(y)+b;need.set((i>>8)+'/'+(j>>8),[i>>8,j>>8])}
  const T={};await Promise.all([...need].map(async([k,v])=>{T[k]=await demTile(v[0],v[1])}));
  const at=(i,j)=>T[(i>>8)+'/'+(j>>8)][(j&255)*256+(i&255)];
  return q.map(([x,y])=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j;return Math.max(-10,(at(i,j)*(1-f)+at(i+1,j)*f)*(1-g)+(at(i,j+1)*(1-f)+at(i+1,j+1)*f)*g)})}
/* data satelit ada hingar (pokok, bangunan): buang lonjakan dengan median, kemudian lembutkan ±200 m */
function smooth(e,step){const n=e.length,m=e.map((_,i)=>{const w=[];for(let k=-3;k<=3;k++)w.push(e[clamp(i+k,0,n-1)]);return w.sort((a,b)=>a-b)[3]});
  const sg=80/step,R=Math.ceil(sg*2.5),W=[];for(let k=-R;k<=R;k++)W.push(Math.exp(-k*k/(2*sg*sg)));
  return m.map((_,i)=>{let s=0,w=0;for(let k=-R;k<=R;k++){const j=i+k;if(j<0||j>=n)continue;s+=m[j]*W[k+R];w+=W[k+R]}return s/w})}
/* e: ketinggian sekata sepanjang km → segmen {km,incl}; jiran yang hampir sama digabung supaya motor incline tidak asyik bergerak */
function toSegs(e,km){const n=Math.max(1,Math.round(km*10)),L=km*1000/n,at=f=>{const x=f*(e.length-1),i=Math.min(e.length-2,Math.floor(x));return e[i]+(e[i+1]-e[i])*(x-i)};
  const out=[];for(let i=0;i<n;i++){const g=Math.max(0,(at((i+1)/n)-at(i/n))/L*100),l=out[out.length-1];
    if(l&&(Math.abs(l.g-g)<.75||(l.g<.5&&g<.5))){l.g=(l.g*l.km+g*L/1000)/(l.km+L/1000);l.km+=L/1000}else out.push({km:L/1000,g})}
  const q=[];for(const s of out){const v=Math.min(15,Math.round(s.g*2)/2),l=q[q.length-1];if(l&&l.incl===v)l.km+=s.km;else q.push({km:s.km,incl:v})}
  return q}
async function analyse(pts){const c=cumKm(pts),km=c[c.length-1];if(km<.05)return null;
  const n=clamp(Math.round(km*50),4,2100),smp=[];for(let i=0;i<=n;i++)smp.push(along(pts,c,km*i/n));
  const e=smooth(await elev(smp),km*1000/n);let up=0;for(let i=1;i<e.length;i++)up+=Math.max(0,e[i]-e[i-1]);
  const segs=toSegs(e,km),m=Math.min(160,e.length-1),el=[];for(let i=0;i<=m;i++)el.push(r1(e[Math.round(i*(e.length-1)/m)]));
  return{km:Math.round(km*1000)/1000,up:Math.round(up),mx:Math.max(...segs.map(s=>s.incl)),el,segs:segs.map(s=>[Math.round(s.km*1000)/1000,s.incl])}}
/* Speed ikut laluan: petak ~100 m. Lurus & bawah 3% = 7.5 · selekoh atau 3% ke atas = 6–6.5 · 8% ke atas = 5.5.
   Selekoh = arah jalan berubah 30° atau lebih dalam 120 m. Bahagian laju yang pendek (bawah 300 m) disamakan dengan jirannya supaya speed tidak asyik naik turun. */
function bends(pts){const c=cumKm(pts),t=c[c.length-1],n=Math.max(1,Math.round(t/.02)),p=[],o=[];for(let i=0;i<=n;i++)p.push(along(pts,c,t*i/n));
  const hd=(a,b)=>Math.atan2((b[1]-a[1])*Math.cos(rad(a[0])),b[0]-a[0])*180/Math.PI;
  for(let i=3;i<=n-3;i++){if(dKm(p[i-3],p[i])<.015||dKm(p[i],p[i+3])<.015){o.push(i/n);continue}const d=Math.abs((hd(p[i],p[i+3])-hd(p[i-3],p[i])+540)%360-180);if(d>=30)o.push(i/n)}
  return o}
function plan(r){const B=bends(r.pts),cell=[];let s=0;
  for(const[k,g]of r.segs){const n=Math.max(1,Math.round(k/.1));for(let i=0;i<n;i++){const a=s/r.km,b=(s+k/n)/r.km;s+=k/n;cell.push({km:k/n,incl:g,speed:g>=8?5.5:g>=5?6:g>=3||B.some(x=>x>=a&&x<=b)?6.5:7.5})}}
  for(;;){const g=[];cell.forEach((c,i)=>{const l=g[g.length-1];if(l&&l.v===c.speed){l.km+=c.km;l.b=i}else g.push({v:c.speed,km:c.km,a:i,b:i})});if(g.length<2)break;
    const x=g.map((q,i)=>({q,m:Math.max(i?g[i-1].v:0,i<g.length-1?g[i+1].v:0)})).filter(o=>o.q.km<.295&&o.q.v>o.m).sort((a,b)=>a.q.km-b.q.km)[0];if(!x)break;for(let i=x.q.a;i<=x.q.b;i++)cell[i].speed=x.m}
  const o=[];for(const c of cell){const l=o[o.length-1];if(l&&l.incl===c.incl&&l.speed===c.speed)l.km+=c.km;else o.push({...c})}return o}
const auto=()=>!!LS.get('tm.rtAuto',false);
const autoMin=r=>{const lim=+S.maxSpeed||19;let m=0,d=0;for(const s of plan(r)){for(let k=s.km;k>1e-9;){const q=Math.min(k,.05),v=Math.min(lim,m<5?Math.min(5.5,s.speed):s.speed);m+=q/v*60;k-=q}}return m};
/* ringkaskan geometri supaya simpanan kecil */
function thin(p,max=500){if(p.length<=max)return p;const c=cumKm(p),t=c[c.length-1],o=[];for(let i=0;i<max;i++)o.push(along(p,c,t*i/(max-1)));return o}
const rnd=p=>p.map(q=>[Math.round(q[0]*1e5)/1e5,Math.round(q[1]*1e5)/1e5]);

/* ---------- lukisan ---------- */
const COL=v=>v<=0?'#8a7767':v<4?'#ffc24d':v<=8?'#ff8a2b':'#ff5b4d';
const LEG='<div class="rleg"><span><i style="background:#8a7767"></i>0%</span><span><i style="background:#ffc24d"></i>bawah 4%</span><span><i style="background:#ff8a2b"></i>4–8%</span><span><i style="background:#ff5b4d"></i>lebih 8%</span></div>';
function profSVG(r,pos){const W=300,Hh=60,e=r.el,lo=Math.min(...e),hi=Math.max(...e,lo+30),y=v=>(Hh-3-(v-lo)/(hi-lo)*(Hh-14)).toFixed(1),N=e.length-1,at=f=>{const x=clamp(f,0,1)*N,i=Math.min(N-1,Math.floor(x));return e[i]+(e[i+1]-e[i])*(x-i)};
  let h='',c=0;for(const[k,v]of r.segs){const a=c/r.km,b=Math.min(1,(c+k)/r.km);c+=k;let d=`M${(a*W).toFixed(1)} ${Hh}L${(a*W).toFixed(1)} ${y(at(a))}`;
    for(let i=Math.ceil(a*N+1e-6);i<b*N;i++)d+=`L${(i/N*W).toFixed(1)} ${y(e[i])}`;h+=`<path d="${d}L${(b*W).toFixed(1)} ${y(at(b))}L${(b*W).toFixed(1)} ${Hh}Z" fill="${COL(v)}"/>`}
  if(pos)h+='<rect class="pd" width="0" height="60" fill="#140e0c" opacity=".6"/>';
  return`<div class="rprof"><svg viewBox="0 0 ${W} ${Hh}" preserveAspectRatio="none">${h}</svg>${pos?'<i></i>':''}</div>`}
const pathD=(p,f)=>p.map((q,i)=>{const[x,y]=f(q);return(i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)}).join('');
const LINE=(d,c,w)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;

/* ---------- peta cerah 7 pagi–7 malam, gelap selepas itu (jam telefon) ----------
   Butang ☀/☾ menukar sendiri; pilihan itu kekal sampai pertukaran waktu seterusnya (nombor tempoh 12 jam berubah). */
let light=null;
const slot=()=>{const d=new Date();return Math.floor((d.getTime()-d.getTimezoneOffset()*6e4-7*36e5)/432e5)};
const wantLight=()=>{const s=slot(),p=LS.get('tm.mapPick',null);return p&&p.s===s?!!p.l:s%2===0};
const ICO=d=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
function mapTheme(){const l=wantLight();if(l===light)return;light=l;document.body.classList.toggle('mapl',l);
  const b=$('#rtTh');if(b){b.innerHTML=ICO(l?'<path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/>':'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>');b.setAttribute('aria-label',l?'Tukar ke peta gelap':'Tukar ke peta cerah')}
  if(LM)LM.draw()}
setInterval(mapTheme,2e4);document.addEventListener('visibilitychange',()=>{if(!document.hidden)mapTheme()});

/* ---------- halaman pilih laluan ---------- */
let MP=null,wp=[],legs=[],cur=null,saved=null,me=null,busy=0,q=Promise.resolve(),seq=0,msg='';
let RS=LS.get('tm.routes',[]);if(!Array.isArray(RS))RS=[];
const store=()=>{LS.set('tm.routes',RS);if((LS.get('tm.routes',[])||[]).length!==RS.length)toast('Storan telefon penuh. Laluan tidak dapat disimpan.','bad')};
const geo=()=>{const o=wp.length?[wp[0]]:[];legs.forEach(l=>o.push(...l.slice(o.length?1:0)));return o};
const spd=()=>r1(clamp(+LS.get('tm.rtSpd',5)||5,1,+S.maxSpeed||19));
function open(){const v=$('#v-rt');
  if(!MP){v.innerHTML=`<div class="rowh"><button class="btn ghost" id="rtBack">‹ Program</button><h2>Larian virtual</h2></div>
    <form id="rtF" class="rsrc"><input id="rtQ" type="search" enterkeyhint="search" autocomplete="off" placeholder="Cari tempat" aria-label="Cari tempat"><button class="btn">Cari</button><button type="button" class="btn" id="rtMe" aria-label="Lokasi saya">📍</button></form>
    <div id="rtRes" class="rres" hidden></div>
    <div class="rbox"><div id="rtMap"></div><div class="rz"><button class="btn" id="rtIn" aria-label="Zum masuk">+</button><button class="btn" id="rtOut" aria-label="Zum keluar">−</button><button class="btn" id="rtTh"></button></div></div>
    <p class="rmsg" id="rtMsg" aria-live="polite"></p>
    <div class="ract"><button class="btn" id="rtUn">↶ Undur</button><button class="btn" id="rtLp">Balik ke mula</button><button class="btn" id="rtCl">Kosongkan</button></div>
    <div id="rtInfo"></div><div id="rtList"></div>
    <p class="mut small">Titik laluan dihantar ke servis peta awam untuk cari jalan. Lokasi GPS kau cuma diguna bila tekan 📍. Ketinggian daripada data satelit: bukit kecil, jambatan dan kawasan bangunan tinggi mungkin kurang tepat. Data peta © OpenStreetMap.</p>`;
    const c=LS.get('tm.rtC',null);
    MP=new SlipMap($('#rtMap'),{live:1,c:c?[c[0],c[1]]:null,z:c?c[2]:12,tap:addPt,idle:keepC,over:f=>{let h='';const p=geo();
      if(p.length>1){const d=pathD(p,f);h+=LINE(d,'#140e0c',8)+LINE(d,'#ff8a2b',5)}
      if(me){const[x,y]=f(me);h+=`<circle cx="${x}" cy="${y}" r="13" fill="#5cb8ff" opacity=".3"/><circle cx="${x}" cy="${y}" r="6" fill="#5cb8ff" stroke="#fff" stroke-width="2"/>`}
      wp.forEach((w,i)=>{const[x,y]=f(w),e=i===wp.length-1&&i>0;h+=i&&!e?`<circle cx="${x}" cy="${y}" r="4" fill="#fff" stroke="#140e0c" stroke-width="2"/>`:`<circle cx="${x}" cy="${y}" r="9" fill="${i?'#ff5b4d':'#58c98a'}" stroke="#fff" stroke-width="2.500"/>`});return h}});
    $('#rtBack').onclick=()=>show('prog');$('#rtF').onsubmit=e=>{e.preventDefault();search()};$('#rtMe').onclick=locate;
    $('#rtIn').onclick=()=>zm(1);$('#rtOut').onclick=()=>zm(-1);light=null;
    $('#rtTh').onclick=()=>{LS.set('tm.mapPick',{s:slot(),l:!light});mapTheme()};
    $('#rtUn').onclick=()=>{q=q.then(()=>{if(!wp.length)return;wp.pop();legs.length=Math.max(0,wp.length-1);saved=null;return calc()})};
    $('#rtCl').onclick=()=>{q=q.then(()=>{wp=[];legs=[];saved=null;return calc()})};
    $('#rtLp').onclick=()=>{if(wp.length<2)return toast('Tanda sekurang-kurangnya 2 titik dahulu','warn');addPt(wp[0])}}
  mapTheme();paint();MP.draw()}
const zm=d=>{const[w,h]=MP.size();MP.moved=true;MP.zoomAt(w/2,h/2,Math.round(MP.z)+d);keepC()};
const keepC=()=>LS.set('tm.rtC',[r5(MP.c[0]),r5(MP.c[1]),r1(MP.z)]);const r5=v=>Math.round(v*1e5)/1e5;
function go(p,z){MP.moved=true;MP.c=p;MP.z=z;MP.draw();keepC()}
function locate(){if(!navigator.geolocation)return toast('Telefon ini tiada GPS untuk pelayar','bad');say2('Mencari lokasi…');
  navigator.geolocation.getCurrentPosition(p=>{me=[p.coords.latitude,p.coords.longitude];go(me,16);say2('');},
    e=>{say2('');toast(e.code===1?'Akses lokasi disekat. Benarkan Lokasi untuk laman ini dalam tetapan Chrome.':'Lokasi tidak dijumpai. Hidupkan GPS dan cuba lagi.','warn')},{enableHighAccuracy:true,timeout:15000,maximumAge:60000})}
async function search(){const t=$('#rtQ').value.trim(),o=$('#rtRes');if(!t)return $('#rtQ').focus();$('#rtQ').blur();o.hidden=false;o.innerHTML='<p class="mut">Mencari…</p>';const id=++seq;
  try{const j=await getJ(`https://photon.komoot.io/api/?q=${encodeURIComponent(t)}&limit=6&lat=${MP.c[0].toFixed(2)}&lon=${MP.c[1].toFixed(2)}`);if(id!==seq)return;
    const L=(j.features||[]).filter(f=>f.geometry&&f.properties);o.innerHTML=L.length?L.map((f,i)=>{const p=f.properties,s=[...new Set([p.district,p.city,p.state,p.country].filter(x=>x&&x!==p.name))].join(', ');return`<button data-i="${i}"><b>${esc(p.name||p.street||t)}</b><small>${esc(s)}</small></button>`}).join(''):'<p class="mut">Tiada tempat dijumpai. Cuba nama lain.</p>';
    o.onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;const g=L[+b.dataset.i].geometry.coordinates;o.hidden=true;go([g[1],g[0]],15)}}
  catch(e){if(id===seq)o.innerHTML='<p class="mut">Carian gagal. Semak internet dan cuba lagi.</p>'}}
function say2(t){msg=t;paintMsg()}
/* titik diproses satu demi satu, walaupun ditekan laju */
function addPt(p){$('#rtRes').hidden=true;busy++;paintMsg();
  q=q.then(async()=>{if(!wp.length){wp=[p];legs=[];saved=null;return}
    const a=wp[wp.length-1];
    if(dKm(a,p)>15){toast('Titik terlalu jauh. Tanda dalam jarak 15 km.','warn');return}
    let g=null;try{const j=await getJ(`https://routing.openstreetmap.de/routed-foot/route/v1/foot/${a[1].toFixed(5)},${a[0].toFixed(5)};${p[1].toFixed(5)},${p[0].toFixed(5)}?overview=full&geometries=geojson`);
      if(j.code==='Ok'&&j.routes[0]){g=j.routes[0].geometry.coordinates.map(c=>[c[1],c[0]]);const w=j.waypoints;
        if(w&&w[1]&&w[1].distance>250){toast('Tiada jalan berhampiran titik itu. Cuba titik lain.','warn');return}}
      else{toast('Tiada jalan ke titik itu. Cuba titik lain.','warn');return}}
    catch(e){toast('Servis laluan tidak menjawab. Semak internet dan cuba lagi.','bad');return}
    if(g.length<2||cumKm(g).pop()<.01){toast('Titik terlalu dekat. Tanda lebih jauh.','warn');return}
    const t=cumKm(geo()).pop()||0;if(t+cumKm(g).pop()>MAXKM){toast(`Laluan maksimum ${MAXKM} km`,'warn');return}
    if(wp.length===1)wp[0]=g[0];wp.push(g[g.length-1]);legs.push(g);saved=null;await calc()})
  .catch(e=>{console.warn(e);toast('Ralat laluan: '+(e.message||e),'bad')}).then(()=>{busy--;paint();MP.draw()})}
async function calc(){cur=null;const p=geo();if(p.length>1){busy++;paintMsg();MP.draw();
    try{const a=await analyse(p);if(a)cur={...a,pts:rnd(thin(p))}}catch(e){toast('Data ketinggian tidak dapat dimuat. Semak internet.','bad',{label:'Cuba lagi',fn:()=>{q=q.then(calc)}})}busy--}
  paint();MP.draw()}
function paintMsg(){const m=$('#rtMsg');if(m)m.textContent=msg||(busy?'Mengira laluan…':!wp.length?'Tekan peta untuk tanda titik mula.':wp.length<2?'Tekan peta untuk titik seterusnya.':'Tekan lagi untuk sambung laluan.')}
const sumT=r=>`${r.km.toFixed(2)} km · naik ${r.up} m · paling curam ${fmtI(r.mx)}%`;
function paint(){const i=$('#rtInfo');if(!i)return;paintMsg();$('#rtUn').disabled=$('#rtCl').disabled=!wp.length;$('#rtLp').disabled=wp.length<2;
  const old=$('#rtNm'),nm=saved?saved.n:old&&old.dataset.t?old.value:'Laluan '+(RS.length+1);
  i.innerHTML=!cur?'':`<div class="card"><b class="rsum">${sumT(cur)}</b>${profSVG(cur)}${LEG}
    ${cur.mx>S.maxIncline?`<p class="note">Cerun dihadkan pada ${S.maxIncline}% (Tetapan).</p>`:''}
    <label class="fr rauto"><span class="fl">Speed ikut laluan<small>Treadmill laju di jalan lurus, perlahan di selekoh dan bukit</small></span><span class="sw"><input type="checkbox" id="rtAu"${auto()?' checked':''}><i></i></span></label>
    ${auto()?`<div class="rrule"><div><span>5 minit pertama</span><b>hingga 5.5 km/j</b></div><div><span>Lurus, bawah 3%</span><b>7.5–8 km/j</b></div><div><span>Selekoh atau bukit</span><b>6–6.5 km/j</b></div><div><span>Bukit 8% ke atas</span><b>5.5 km/j</b></div><div><span>Anggaran masa</span><b>~${Math.round(autoMin(cur))} min</b></div>
      <p>Speed naik sendiri selepas kiraan 3-2-1. Pakai kunci keselamatan. ${curHR()?'Jika heart rate melepasi had, speed diturunkan.':'<b>Monitor heart rate belum bersambung</b>, jadi speed tidak akan turun sendiri bila heart rate tinggi.'}</p></div>`:''}
    <div class="rspd"${auto()?' hidden':''}><span>Speed mula<small>boleh ubah masa berlari</small></span><button class="btn" data-sp="-1" aria-label="Kurangkan speed">−</button><b id="rtSp"></b><button class="btn" data-sp="1" aria-label="Tambah speed">+</button></div>
    <div class="rname"><input id="rtNm" maxlength="40" aria-label="Nama laluan" value="${esc(nm)}"><button class="btn" id="rtSv">${saved?'Simpan nama':'Simpan'}</button></div>
    <button class="btn acc xl wide" id="rtGo">▶ Mula laluan ini</button></div>`;
  if(cur){const s=()=>{const v=spd(),m=cur.km/v*60;$('#rtSp').innerHTML=`${v.toFixed(1)} <small>km/j · ~${Math.round(m)} min</small>`};s();
    $$('[data-sp]',i).forEach(b=>b.onclick=()=>{LS.set('tm.rtSpd',r1(clamp(spd()+b.dataset.sp*.5,1,+S.maxSpeed||19)));s()});
    $('#rtAu').onchange=e=>{LS.set('tm.rtAuto',e.target.checked);paint()};$('#rtNm').oninput=e=>{e.target.dataset.t=1};$('#rtSv').onclick=save;$('#rtGo').onclick=()=>start(cur,$('#rtNm').value.trim()||nm)}
  $('#rtList').innerHTML=RS.length?`<h2>Laluan saya</h2>`+RS.map(r=>`<div class="pcard${saved===r?' sel':''}" data-id="${esc(r.id)}" role="button" tabindex="0"><div class="ptop"><div><b>${esc(r.n)}</b><span class="mut small">${sumT(r)}</span></div><button class="pcopy" data-x="${esc(r.id)}" aria-label="Padam laluan">✕</button><button class="play" data-r="${esc(r.id)}" aria-label="Mula laluan">▶</button></div>${profSVG(r)}</div>`).join(''):'';
  $('#rtList').onclick=async e=>{const f=d=>RS.find(r=>r.id===d),x=e.target.closest('[data-x]'),r=e.target.closest('[data-r]'),c=e.target.closest('.pcard');
    if(x){const o=f(x.dataset.x);if(o&&await ask('Padam laluan?',`<p>“${esc(o.n)}” akan dipadam. Rekod larian tidak terjejas.</p>`,'Padam','Batal',true)){RS=RS.filter(k=>k!==o);if(saved===o)saved=null;store();paint()}return}
    if(r){const o=f(r.dataset.r);if(o)start(o,o.n);return}
    if(c){const o=f(c.dataset.id);if(o){saved=o;cur=o;wp=[o.pts[0],o.pts[o.pts.length-1]];legs=[o.pts];paint();MP.fit(o.pts);keepC();window.scrollTo({top:0,behavior:'smooth'})}}}}
function save(){if(!cur)return;const n=$('#rtNm').value.trim()||'Laluan '+(RS.length+1);
  if(saved){saved.n=n;store()}else{if(RS.length>=30)return toast('Maksimum 30 laluan. Padam satu dahulu.','warn');saved={...cur,id:uid(),n};cur=saved;RS.unshift(saved);store()}
  paint();toast('Laluan disimpan ✓','ok')}
function start(r,n){if(run)return toast('Tamatkan larian dahulu','warn');
  const v=spd(),sa=auto(),segs=sa?plan(r).map(s=>({min:s.km/s.speed*60,...s})):r.segs.map(([k,g])=>({min:k/v*60,speed:v,incl:g,km:k}));
  if(sa&&!curHR())toast('Monitor heart rate belum bersambung. Speed tidak akan turun sendiri bila heart rate tinggi.','warn');
  show('run');startRun(n,'rt',segs,{km:r.km,pts:r.pts,el:r.el,segs:r.segs},sa)}

/* ---------- semasa larian ---------- */
let LM=null,LR=null,LC=null;
function live(r){const w=$('#rtW');if(LM)LM.destroy();LR=r;LC=cumKm(r.rt.pts);w.innerHTML=`<div id="rtLM"></div>${profSVG(r.rt,1)}`;
  LM=new SlipMap($('#rtLM'),{pad:18,over:f=>{const d=pathD(r.rt.pts,f),t=LC[LC.length-1]*clamp(r.dist/r.rt.km,0,1),p=along(r.rt.pts,LC,t),a=r.rt.pts.filter((_,i)=>LC[i]<=t);a.push(p);const[x,y]=f(p);
    return LINE(d,'#140e0c',8)+LINE(d,'#ff8a2b',5)+LINE(pathD(a,f),light?'#4a3d36':'#f4ebe3',5)+`<circle cx="${x}" cy="${y}" r="9" fill="#fff" stroke="#140e0c" stroke-width="3"/>`}});
  mapTheme();LM.fit(r.rt.pts);tickLive(r)}
function tickLive(r){if(LR!==r)return live(r);const f=clamp(r.dist/r.rt.km,0,1),w=$('#rtW'),e=r.rt.el,x=f*(e.length-1),i=Math.min(e.length-2,Math.floor(x)),v=e[i]+(e[i+1]-e[i])*(x-i),lo=Math.min(...e),hi=Math.max(...e,lo+30);
  w.querySelector('.pd').setAttribute('width',f*300);const d=w.querySelector('.rprof>i');d.style.left=f*100+'%';d.style.bottom=(3+(v-lo)/(hi-lo)*46)/60*100+'%';LM.draw()}
/* ---------- rekod: peta dalam Ringkasan aktiviti ---------- */
let RM=null;
/* potong laluan kepada cebisan ikut warna cerun; show(km) = boleh dipapar */
function pieces(rt,show=()=>true){const c=cumKm(rt.pts),t=c[c.length-1]||1,ends=[];let s=0;for(const[k,v]of rt.segs){s+=k;ends.push([s/rt.km*t,v])}
  const cut=new Set([...c,...ends.map(e=>e[0])]),n=Math.ceil(t/.02);for(let i=1;i<n;i++)cut.add(t*i/n);const ks=[...cut].filter(k=>k<=t).sort((a,b)=>a-b),o=[];let l=null;
  for(let i=1;i<ks.length;i++){const a=ks[i-1],b=ks[i];if(b-a<1e-9)continue;const m=(a+b)/2,pm=along(rt.pts,c,m);if(!show(pm,m/t)){l=null;continue}
    const e=ends.find(e=>m<=e[0])||ends[ends.length-1],col=m/t<=(rt.f??1)?COL(e[1]):'#b9aca1';if(l&&l.c===col)l.p.push(along(rt.pts,c,b));else{l={c:col,p:[along(rt.pts,c,a),along(rt.pts,c,b)]};o.push(l)}}
  return o}
function record(a){const el=$('#actMap');if(!el||!a.rt)return;mapTheme();if(RM)RM.destroy();const P=pieces(a.rt),p=a.rt.pts;
  RM=new SlipMap(el,{pad:22,over:f=>{const[x,y]=f(p[0]),[u,v]=f(p[p.length-1]);return LINE(pathD(p,f),'#140e0c',8)+P.map(q=>LINE(pathD(q.p,f),q.c,5)).join('')+`<circle cx="${u}" cy="${v}" r="7" fill="#ff5b4d" stroke="#fff" stroke-width="2"/><circle cx="${x}" cy="${y}" r="7" fill="#58c98a" stroke="#fff" stroke-width="2"/>`}});RM.fit(p);if(!el.nextElementSibling.classList.contains('rprof'))el.insertAdjacentHTML('afterend',profSVG(a.rt)+LEG)}

/* ---------- gambar kongsi: Story 1080x1920, Post 1080x1350 ---------- */
const HIDE=.2;
function tileImg(z,x,y){return new Promise(ok=>{const i=new Image();i.crossOrigin='anonymous';const t=setTimeout(()=>ok(null),9000);i.onload=()=>{clearTimeout(t);ok(i)};i.onerror=()=>{clearTimeout(t);ok(null)};i.src=`https://tile.openstreetmap.org/${z}/${x}/${y}.png`})}
async function card(a,o){const W=1080,H=o.story?1920:1350,rt=a.rt,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
  const F=(w,s)=>`${w} ${s}px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif`,tx=(t,x,y,f,c,al='left')=>{g.font=f;g.fillStyle=c;g.textAlign=al;g.fillText(t,x,y)};
  const fit=(t,m,f)=>{g.font=f;if(g.measureText(t).width<=m)return t;while(t.length>1&&g.measureText(t+'…').width>m)t=t.slice(0,-1);return t+'…'};
  const top=o.story?250:186,bot=o.story?1180:810,A=rt.pts[0],B=rt.pts[rt.pts.length-1];
  const vis=o.hide?p=>dKm(p,A)>HIDE&&dKm(p,B)>HIDE:()=>true,PP=pieces(rt,vis),all=PP.flatMap(q=>q.p);
  const full=cumKm(rt.pts).pop(),seen=PP.reduce((s,q)=>s+cumKm(q.p).pop(),0),res={cv,hid:1-seen/full,tiles:true};
  g.fillStyle='#1c1411';g.fillRect(0,0,W,H);g.save();g.beginPath();g.rect(0,top,W,bot-top);g.clip();g.fillStyle=o.map?'#2b2a27':'#1c1411';g.fillRect(0,top,W,bot-top);
  if(all.length){let a0=90,b0=-90,c0=180,d0=-180;for(const p of all){a0=Math.min(a0,p[0]);b0=Math.max(b0,p[0]);c0=Math.min(c0,p[1]);d0=Math.max(d0,p[1])}
    const pad=110,mh=bot-top,z=clamp(Math.log2(Math.min((W-pad*2)/Math.max(1e-9,wx(d0,0)-wx(c0,0)),(mh-pad*2)/Math.max(1e-9,wy(a0,0)-wy(b0,0)))),6,18.5);
    const ox=(wx(c0,z)+wx(d0,z))/2-W/2,oy=(wy(a0,z)+wy(b0,z))/2-top-mh/2,f=p=>[wx(p[1],z)-ox,wy(p[0],z)-oy];
    if(o.map){const tz=clamp(Math.round(z-.9),3,18),q=TILE*2**(z-tz),n=2**tz,J=[];
      for(let y=Math.floor((oy+top)/q);y*q<oy+bot;y++)for(let x=Math.floor(ox/q);x*q<ox+W;x++)if(y>=0&&y<n)J.push(tileImg(tz,((x%n)+n)%n,y).then(i=>({i,x,y})));
      const T=await Promise.all(J),ok=T.filter(t=>t.i);res.tiles=ok.length>=T.length*.6;
      const fl='filter'in g;if(fl)g.filter='invert(1) hue-rotate(180deg) brightness(.95) contrast(.88)';
      if(res.tiles)ok.forEach(({i,x,y})=>g.drawImage(i,x*q-ox,y*q-oy,q+1,q+1));if(fl)g.filter='none';else{g.fillStyle='#140e0c99';g.fillRect(0,top,W,bot-top)}}
    g.lineJoin=g.lineCap='round';const ln=(p,c,w)=>{g.beginPath();p.forEach((q,i)=>{const[x,y]=f(q);i?g.lineTo(x,y):g.moveTo(x,y)});g.strokeStyle=c;g.lineWidth=w;g.stroke()};
    PP.forEach(q=>ln(q.p,'#140e0c',32));PP.forEach(q=>ln(q.p,q.c,18));
    if(!o.hide)[[B,'#ff5b4d'],[A,'#58c98a']].forEach(([p,c])=>{const[x,y]=f(p);g.beginPath();g.arc(x,y,22,0,7);g.fillStyle=c;g.fill();g.lineWidth=8;g.strokeStyle='#fff';g.stroke()});
    const hi=Math.max(...rt.el),hf=rt.el.indexOf(hi)/(rt.el.length-1),hp=along(rt.pts,cumKm(rt.pts),full*hf);
    res.peak=hf<=(rt.f??1)+.005&&vis(hp); // puncak hanya jika sudah sampai
    if(res.peak){const[x,y]=f(hp);g.beginPath();g.arc(x,y,11,0,7);g.fillStyle='#fff';g.fill();g.font=F(700,40);g.textAlign='center';g.lineWidth=10;g.strokeStyle='#140e0c';const t='▲ '+Math.round(hi)+' m',X=clamp(x,120,W-120),Yt=y-34<top+44?y+62:y-34;g.strokeText(t,X,Yt);g.fillStyle='#fff';g.fillText(t,X,Yt)}
    if(o.map&&res.tiles){g.font=F(500,34);const w=g.measureText('© OpenStreetMap').width+32;g.fillStyle='#140e0ccc';g.fillRect(W-w,bot-52,w,52);tx('© OpenStreetMap',W-16,bot-15,F(500,34),'#f4ebe3','right')}
  }else tx('Laluan disorok',W/2,(top+bot)/2,F(600,44),'#ad998a','center');
  g.restore();const P=60,CW=W-P*2;
  tx(fit(a.name,CW,F(800,o.story?68:58)),P,o.story?130:92,F(800,o.story?68:58),'#f4ebe3');
  tx('Larian virtual · '+new Date(a.at).toLocaleDateString('ms-MY',{day:'numeric',month:'short',year:'numeric'}),P,o.story?196:150,F(500,40),'#ad998a');
  let y=bot+(o.story?196:140);const bs=o.story?184:132,d=a.dist.toFixed(2);tx(d,P,y,F(800,bs),'#f4ebe3');const dw=g.measureText(d).width;tx('km',P+dw+20,y,F(700,64),'#ff8a2b');
  const K=[['Masa',fmtT(a.dur)],['Naik',a.elev+' m'],['Purata',a.avgSpd.toFixed(1)+' km/j']];if(o.kcal)K.push(['Kalori',String(a.kcal)]);y+=o.story?110:78;const cw=CW/K.length;
  K.forEach(([l,v],i)=>{tx(l,P+i*cw,y,F(500,40),'#ad998a');tx(fit(v,cw-14,F(700,52)),P+i*cw,y+62,F(700,52),'#f4ebe3')});
  const pb=H-(o.story?150:92),ph=pb-(y+(o.story?110:92)),e=rt.el,lo=Math.min(...e),hi2=Math.max(...e,lo+30),N=e.length-1,Y=v=>pb-8-(v-lo)/(hi2-lo)*(ph-8),at=t=>{const x=clamp(t,0,1)*N,i=Math.min(N-1,Math.floor(x));return e[i]+(e[i+1]-e[i])*(x-i)};let c=0;
  for(const[k,v]of rt.segs){const s=c/rt.km,u=Math.min(1,(c+k)/rt.km);c+=k;g.beginPath();g.moveTo(P+s*CW,pb);g.lineTo(P+s*CW,Y(at(s)));for(let i=Math.ceil(s*N+1e-6);i<u*N;i++)g.lineTo(P+i/N*CW,Y(e[i]));g.lineTo(P+u*CW+.6,Y(at(u)));g.lineTo(P+u*CW+.6,pb);g.closePath();g.fillStyle=COL(v);g.fill()}
  if((rt.f??1)<1){g.fillStyle='#1c1411b3';g.fillRect(P+rt.f*CW,pb-ph,CW*(1-rt.f)+2,ph+1)}
  const fy=H-(o.story?72:34);tx('Treadmill Horizon 7.0AT',P,fy,F(500,38),'#ad998a');tx('PacePilot',W-P,fy,F(800,38),'#ff8a2b','right');return res}
async function share(a){const o=Object.assign({story:true,map:true,hide:true,kcal:true},LS.get('tm.shareMap',{}));o.hide=true;let file=null,id=0,url='';
  const p=ask('Kongsi peta',`<div class="shp"><div class="shv"><img id="shI" alt="Gambar kongsi"><span id="shW">Membuat gambar…</span></div>
    <div class="seg2" data-o="story"><button data-v="1">Story</button><button data-v="0">Post</button></div>
    <div class="seg2" data-o="map"><button data-v="1">Peta</button><button data-v="0">Laluan sahaja</button></div>
    <label class="fr"><span class="fl">Sorok mula dan tamat<small>bahagian dalam 200 m dari titik mula dan tamat</small></span><span class="sw"><input type="checkbox" id="shH"><i></i></span></label>
    <label class="fr"><span class="fl">Tunjuk kalori</span><span class="sw"><input type="checkbox" id="shK"><i></i></span></label><p class="mut small" id="shN" aria-live="polite"></p></div>`,'Kongsi gambar','Tutup');
  const b=$('#mOk'),im=$('#shI'),w=$('#shW'),nt=$('#shN');$('#shH').checked=o.hide;$('#shK').checked=o.kcal;
  const draw=async()=>{const n=++id;file=null;b.disabled=true;w.hidden=false;w.textContent='Membuat gambar…';im.style.opacity=.35;$$('.shp .seg2').forEach(s=>$$('button',s).forEach(q=>q.classList.toggle('act',+q.dataset.v===+o[s.dataset.o])));
    try{const r=await card(a,o),bl=await new Promise(k=>r.cv.toBlob(k,'image/jpeg',.92));if(n!==id||!im.isConnected)return;if(!bl)throw new Error('gambar kosong');
      const d=new Date(a.at),z=v=>String(v).padStart(2,'0');file=new File([bl],`treadmill-peta-${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}.jpg`,{type:'image/jpeg'});
      if(url)URL.revokeObjectURL(url);im.src=url=URL.createObjectURL(file);im.style.opacity=1;w.hidden=true;b.disabled=false;
      nt.textContent=!o.hide?'⚠ Titik mula dan tamat akan kelihatan kepada orang lain.':o.map&&!r.tiles?'Peta tidak dapat dimuat. Gambar guna laluan sahaja.':r.hid>.6?'Laluan ini pendek, jadi kebanyakannya disorok.':''}
    catch(e){if(n===id)w.textContent='Gagal membuat gambar: '+(e.message||e)}};
  $$('.shp .seg2').forEach(s=>s.onclick=e=>{const q=e.target.closest('button');if(!q)return;o[s.dataset.o]=!!+q.dataset.v;draw()});
  $('#shH').onchange=e=>{o.hide=e.target.checked;draw()};$('#shK').onchange=e=>{o.kcal=e.target.checked;draw()};draw();
  const ok=await p;id++;b.disabled=false;if(url)setTimeout(()=>URL.revokeObjectURL(url),4000);LS.set('tm.shareMap',{story:o.story,map:o.map,kcal:o.kcal});if(!ok||!file)return;
  try{if(navigator.canShare&&navigator.canShare({files:[file]}))await navigator.share({files:[file],title:'Larian virtual'});
    else{const l=document.createElement('a');l.href=URL.createObjectURL(file);l.download=file.name;document.body.appendChild(l);l.click();l.remove();toast('Gambar dimuat turun','ok')}}
  catch(e){if(e.name!=='AbortError')toast('Gagal kongsi: '+(e.message||e),'warn')}}
function stop(){if(LM)LM.destroy();LM=LR=null;const w=$('#rtW');if(w)w.innerHTML=''}
return{plan,open,live,record,share,card,pieces,thin:(p,n)=>rnd(thin(p,n)),tick:tickLive,stop,analyse,addPt,go,get _(){return{wp,legs,cur,RS,MP,LM,q,busy}}};
})();
