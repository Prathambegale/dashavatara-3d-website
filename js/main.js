import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {dress,uTime,uWind,texReady} from './materials.js';
import {clone as skclone} from 'three/addons/utils/SkeletonUtils.js';
import {pano,envFrom} from './photo.js';
import {rig} from './live.js';
import {WORLDS,scatter,sway,studio,sky,motes,crowd,clamp,ss} from './scenes.js';
import {CH} from './data.js';
import {Sound} from './sound.js';
const $=s=>document.querySelector(s), html=document.documentElement, small=Math.min(innerWidth,innerHeight)<620||/Mobi|Android/i.test(navigator.userAgent), calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- page: panels and index are written from the story data ---------- */
const CHAP=760, INTRO=150, OUT=190;
$('#scroll').innerHTML=`<div class="sp" style="height:${INTRO}vh"></div>`+CH.map(c=>`<section id="${c.id}" class="sp" style="height:${CHAP}vh" aria-label="${c.name}, ${c.ep}"></section>`).join('')+`<div id="end" class="sp" style="height:${OUT}vh"></div>`;
$('#panels').innerHTML=CH.map((c,i)=>`<article class="panel" data-i="${i}"><p class="dev" lang="sa">${c.dev}</p><h2>${c.ep}</h2><p class="meta">${c.ord}, ${c.yuga}</p><p class="hymn" lang="sa">${c.hymn}</p><div class="pages">${c.beats.map((b,k)=>`<div class="pg"><ol>${b[1].map((l,j)=>`<li style="--j:${j}">${l}</li>`).join('')}</ol>${k===c.beats.length-1?`<p class="keep">${c.keep}</p>`:''}</div>`).join('')}</div></article>`).join('');
$('#nav').innerHTML=CH.map((c,i)=>`<a href="#${c.id}" data-i="${i}"><span>${c.name[0]+c.name.slice(1).toLowerCase()}</span><i></i></a>`).join('');
const panels=[...document.querySelectorAll('.panel')], links=[...document.querySelectorAll('#nav a')], cap=$('#cap'), secs=CH.map(c=>document.getElementById(c.id));

/* ---------- renderer ---------- */
let R;try{R=new THREE.WebGLRenderer({canvas:$('#gl'),antialias:false,powerPreference:'high-performance'});}catch(e){$('#load').innerHTML='<p>This browser cannot draw 3D. Please try Chrome, Edge or Safari on another device.</p>';throw e;}
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.toneMapping=THREE.ACESFilmicToneMapping;
let dpr=Math.min(devicePixelRatio||1,small?1.4:1.75);
const cam=new THREE.PerspectiveCamera(30,1,.08,700), rt=new THREE.WebGLRenderTarget(16,16,{type:THREE.HalfFloatType,samples:small?2:4}), comp=new EffectComposer(R,rt), rp=new RenderPass(new THREE.Scene(),cam), bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.10,.55,1.25);
const grade=new ShaderPass({uniforms:{tDiffuse:{value:null},t:{value:0},f:{value:0},asp:{value:1},ctr:{value:new THREE.Vector2(.6,.5)}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 u;uniform sampler2D tDiffuse;uniform float t,f,asp;uniform vec2 ctr;float h(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
 void main(){vec2 c=u-.5;float r2=dot(c,c);vec2 ca=c*r2*.010;vec3 k=vec3(texture2D(tDiffuse,u+ca).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u-ca).b);float l=dot(k,vec3(.3,.59,.11));k=mix(vec3(l),k,.98);k=mix(k,k*k*(3.-2.*k),.16);k*=1.-smoothstep(.18,.66,r2)*.42;k+=(h(u*vec2(917.,613.)+fract(t))-.5)*.030;
 vec2 d=(u-ctr)*vec2(asp,1.);float r=length(d),a=atan(d.y,d.x),R=(1.-f)*1.75-.03;float e=r-R+.012*sin(a*32.+t*2.)*smoothstep(.0,.4,R);k*=1.-smoothstep(-.10,.0,e);k+=vec3(1.,.62,.20)*(exp(-abs(e)*46.)*1.1+exp(-abs(e+.05)*90.)*.5*step(.2,fract(a*5.093)))*smoothstep(0.,.05,f)*smoothstep(1.,.93,f);gl_FragColor=vec4(k,1.);}`});
const calmHDR=new ShaderPass({uniforms:{tDiffuse:{value:null}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform sampler2D tDiffuse;void main(){vec4 c=texture2D(tDiffuse,u);c=vec4(c.r>=0.?c.r:0.,c.g>=0.?c.g:0.,c.b>=0.?c.b:0.,1.);float m=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c.rgb*(m>4.?4./m:1.),1.);}'});
comp.addPass(rp);comp.addPass(calmHDR);comp.addPass(bloom);comp.addPass(new OutputPass());comp.addPass(grade);
const pmrem=new THREE.PMREMGenerator(R);
let lw=0,lh=0;function size(){const w=innerWidth,h=$('#gl').clientHeight||innerHeight;lw=w;lh=h;R.setPixelRatio(dpr);R.setSize(w,h,false);comp.setPixelRatio(dpr);comp.setSize(w,h);cam.aspect=w/h;grade.uniforms.asp.value=w/h;measure();}
let tops=[],total=1;function measure(){tops=secs.map(s=>s.offsetTop);total=document.body.scrollHeight-innerHeight;}

/* ---------- a world: its own scene, lights, models ---------- */
const lm=new THREE.LoadingManager(), gl=new GLTFLoader(lm);gl.setMeshoptDecoder(MeshoptDecoder);
function titleMesh(txt,ink){const c=document.createElement('canvas');c.width=2048;c.height=512;const x=c.getContext('2d');let s=460;do{s-=10;x.font=`${s}px "Rozha One",serif`}while(x.measureText(txt).width>1960);x.textAlign='center';x.textBaseline='alphabetic';const g=x.createLinearGradient(0,60,0,420);(ink?['#8e2416','#6b170f','#3f0c0a']:['#fff1d2','#e9b765','#a5642a']).forEach((k,i)=>g.addColorStop([0,.55,1][i],k));x.fillStyle=g;x.fillText(txt,1024,400);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const m=new THREE.Mesh(new THREE.PlaneGeometry(1,.25),new THREE.MeshBasicMaterial({map:t,transparent:true,fog:false,depthWrite:false}));m.renderOrder=-1;return m;}
async function makeWorld(id,onp){
  const w=WORLDS[id],S=new THREE.Scene();S.background=new THREE.Color(w.bg);S.fog=new THREE.FogExp2(...w.fog);const src={};let n=0;
  await Promise.all(w.models.map(async m=>{const g=await gl.loadAsync(`models/${m}.glb`);src[m]=g.scene;g.scene.userData.clips=g.animations;onp&&onp(++n/w.models.length)}));
  const L={actors:[],spins:[],mix:[],rigs:[],sky:{},envs:{}},c=w.light;L.rig=new THREE.Group();S.add(L.rig);
  const key=L.key=new THREE.DirectionalLight(c.key[0],c.key[1]/14);key.position.set(...c.key[2]);key.castShadow=true;const sz=small?1024:2048;key.shadow.mapSize.set(sz,sz);const q=key.shadow.camera;q.left=q.bottom=-3.4;q.right=q.top=3.4;q.near=.1;q.far=16;key.shadow.bias=-.0005;key.shadow.normalBias=.022;key.shadow.radius=4;key.target.position.set(0,1.1,0);L.k0=key.intensity;
  const rim=L.rim=new THREE.DirectionalLight(c.rim[0],c.rim[1]);rim.position.set(...c.rim[2]);const warm=new THREE.DirectionalLight(c.warm[0],c.warm[1]);warm.position.set(...c.warm[2]);L.rig.add(key,key.target,rim,rim.target,warm,warm.target);
  for(const k in w.pano){L.sky[k]=await pano(...w.pano[k]);L.envs[k]=envFrom(pmrem,L.sky[k],{cards:[[c.key[0],2.6,4,5,6,3,4],[c.rim[0],1.6,-6,3,4,1.6,5]]});}L.sky.b&&(L.sky.b.material.uniforms.al.value=w.pano.b&&w.title2?0:1);S.environment=L.envs.a;S.environmentIntensity=c.env;
  L.actor=(name,{parent=S,pos=[0,0,0],rot=0,scale=1,show=null,h=2.5,clip=null,phase=null}={})=>{const rv={r:{value:show?0:1},b:{value:0},h:{value:h*(typeof scale==='number'&&scale>2?1:scale)}},g=new THREE.Group(),m=skclone(src[name]);dress(m,rv,true);if(clip){const x=new THREE.AnimationMixer(m),k=src[name].userData.clips.find(a=>a.name===clip);x.clipAction(k).play();x.setTime((phase===null?Math.random():phase)*k.duration);L.mix.push(x);}else{const q=rig(m,name);q&&L.rigs.push(q);}if(m.userData.foreign){const b=new THREE.Box3().setFromObject(m),k=h*.8/(b.max.y-b.min.y);m.scale.multiplyScalar(k);m.position.set(-(b.min.x+b.max.x)/2*k,-b.min.y*k,-(b.min.z+b.max.z)/2*k);}g.add(m);g.position.set(...pos);g.rotation.y=rot;g.scale.setScalar(scale);parent.add(g);const a={g,rv,show,spot:{intensity:0},set:v=>{rv.r.value=v;g.visible=v>0}};m.traverse(o=>{if(/spin_/.test(o.name))L.spins.push(o)});L.actors.push(a);return a;};
  L.prop=(name,{parent=S,pos=[0,0,0],rot=0,scale=1}={})=>{const m=src[name].clone(true);dress(m,null,true);const g=new THREE.Group();[...m.children].forEach(o=>g.add(o));g.position.set(...pos);g.rotation.y=rot;Array.isArray(scale)?g.scale.set(...scale):g.scale.setScalar(scale);parent.add(g);return g;};
  L.crowd=(name,list,parent=S,men=false)=>{const m=src[name].clone(true);dress(m,null,false,men);const g=crowd(m,list,men);parent.add(g);return g;};
  L.scatter=(name,n,r0,r1,o={})=>{const g=scatter(src[name],small?Math.ceil(n*.55):n,r0,r1,o);(o.parent||S).add(g);return g;};L.tree=(name,o)=>sway(L.prop(name,o),.012);
  const st=w.build(S,L),ch=CH.find(c=>c.id===id),T=titleMesh(ch.name,w.ink);T.position.set(0,st.title.y,st.title.z);(st.title.parent||S).add(T);
  S.traverse(o=>{if(o.isPoints)o.userData.u.pr.value=dpr});
  const v=new THREE.Vector3();
  const W={S,w,L,T,exp:w.light.exp,step(p,t,dt){for(const a of L.actors){if(a.show){const [i,j,k,l]=a.show;let r=i===j?1:ss(i,j,p);if(k!==undefined)r*=1-ss(k,l,p);a.set(r>=.999?1:r);}a.g.getWorldPosition(v);a.rv.b.value=v.y;}L.spins.forEach(o=>o.rotateZ(dt*1.6));L.mix.forEach(x=>x.update(dt));L.rigs.forEach(f=>f(t,dt));T.material.opacity=ss(.015,.07,p)*(1-ss(.2,.29,p));T.visible=T.material.opacity>.01;S.traverse(o=>o.userData.tick&&o.userData.tick(dt,t));st.update(p,t,dt);},dip:st.dip,
   dispose(){L.mix.forEach(x=>x.stopAllAction());S.traverse(o=>{o.geometry&&o.geometry.dispose();const m=o.material;if(m&&m.name&&m.name.startsWith('scan_'))for(const k of ['map','normalMap','roughnessMap','metalnessMap','aoMap'])m[k]&&m[k].dispose();});Object.values(L.envs).forEach(e=>e.dispose())}};
  W.step(0,0,0);await R.compileAsync(S,cam);await texReady();S.traverse(o=>{const m=o.material;if(m)for(const k of ['map','normalMap','roughnessMap'])m[k]&&m[k].image&&R.initTexture(m[k]);});return W;
}
/* intro world: the discus among stars; it also closes the story */
async function makeIntro(){const S=new THREE.Scene();S.background=new THREE.Color('#05030a');const sk=sky({top:'#020108',mid:'#0d0720',low:'#2a1024',sun:'#ff9a50',sunDir:[0,-.02,-1],sunSize:0,glow:.8,stars:1.7,neb:1.2,nebCol:'#7a3a8a'});S.add(sk);S.environment=pmrem.fromScene(studio({base:'#120818',keyI:12,rim:'#ff9ad0'}),.02).texture;S.environmentIntensity=1.1;const k=new THREE.DirectionalLight('#ffd9a0',4);k.position.set(2,3,4);S.add(k);const g=(await gl.loadAsync('models/chakra.glb')).scene;dress(g,null,false);const G=new THREE.Group();G.add(g);S.add(G);const m=motes({n:900,box:[16,10,12],color:'#ffb050',size:9,rise:.12,hot:2,off:[0,-5,0]});S.add(m);
  return{S,exp:.95,intro:true,step(p,t){G.rotation.z=t*.18+p*4;G.rotation.y=-.5+p*.9;G.rotation.x=.2-p*.3;G.scale.setScalar(1.05+p*1.2);},dispose(){}};}

const worlds=new Map();
const get=(id,onp)=>{if(!worlds.has(id)){const e={w:null,p:0};e.pr=(id==='intro'?makeIntro():makeWorld(id,v=>{e.p=v;onp&&onp(v)})).then(w=>e.w=w).catch(er=>{console.error(id,er);worlds.delete(id)});worlds.set(id,e);}return worlds.get(id);};
function keep(i){const span=small?1:2;[...worlds.keys()].forEach(k=>{if(k==='intro')return;const j=CH.findIndex(c=>c.id===k);if((small?(j<i||j>i+1):Math.abs(j-i)>span)&&worlds.get(k).w){worlds.get(k).w.dispose();worlds.delete(k);}});}

/* ---------- scroll to story ---------- */
let sy=scrollY,cur=-2,yaw=0,yawT=0,px=0,py=0,mx=0,my=0;
const A=new THREE.Vector3(),B=new THREE.Vector3(),P=new THREE.Vector3(),Q=new THREE.Vector3();
function rail(keys,p){let i=0;while(i<keys.length-2&&p>keys[i+1][0])i++;const a=keys[i],b=keys[i+1],cut=b[0]-a[0]<.06&&A.set(...a[1]).distanceTo(B.set(...b[1]))>3,k=cut?(p>(a[0]+b[0])/2?1:0):ss(a[0],b[0],p);P.set(...a[1]).lerp(B.set(...b[1]),k);Q.set(...a[2]).lerp(B.set(...b[2]),k);return a[3]+(b[3]-a[3])*k;}
function frame(w,p,t,dt,i){
  uTime.value=t;R.toneMappingExposure=w.exp;const port=cam.aspect<1;let fov=30;
  if(w.intro){P.set(0,0,7.4);Q.set(0,0,0);fov=32;}else fov=rail(w.w.cam,p);
  mx+=(px-mx)*Math.min(1,dt*3);my+=(py-my)*Math.min(1,dt*3);yaw+=(yawT-yaw)*Math.min(1,dt*4);
  const d=P.clone().sub(Q);d.applyAxisAngle(A.set(0,1,0),yaw+mx*-.05);d.y+=my*.03*d.length();if(!calm)d.y+=Math.sin(t*.35)*.012*d.length();P.copy(Q).add(d);P.y=Math.max(P.y,.25);
  cam.position.copy(P);cam.lookAt(Q);cam.fov=port?2*Math.atan(Math.tan(fov*Math.PI/360)*Math.min(1.75,.98/cam.aspect))*180/Math.PI:cam.aspect<1.62?2*Math.atan(Math.tan(fov*Math.PI/360)*Math.min(1.3,1.62/cam.aspect))*180/Math.PI:fov;
  const W=lw,H=lh;if(w.intro)cam.clearViewOffset();else if(port)cam.setViewOffset(W,H,0,H*.17,W,H);else{const s=.145-.055*ss(.4,.65,p)+(cam.aspect<1.62?.05*Math.min(1,(1.62-cam.aspect)*3):0);cam.setViewOffset(W,H,-W*s,0,W,H);}
  cam.updateProjectionMatrix();w.step(p,t,dt);if(w.T&&w.T.visible){cam.updateMatrixWorld();const D=P.distanceTo(Q)+(CH[i]&&CH[i].id==='buddha'?2.1:5.5),vh=2*D*Math.tan(cam.fov*Math.PI/360),vw=vh*cam.aspect;A.set(port?0:.25,port?.52:.40+p*.35,.5).unproject(cam).sub(P).normalize();w.T.position.copy(P).addScaledVector(A,D);if(w.T.parent!==w.S)w.T.parent.worldToLocal(w.T.position);w.T.quaternion.copy(cam.quaternion);w.T.scale.setScalar(vw*(port?.96:.68));}
  if(!w.intro){if(!w.fill){w.fill=new THREE.DirectionalLight('#fff0e0',.7);w.S.add(w.fill,w.fill.target);}A.set(1,0,0).applyQuaternion(cam.quaternion);w.fill.position.copy(P).addScaledVector(A,-1.2);w.fill.position.y+=.9;w.fill.target.position.copy(Q);w.fill.target.updateMatrixWorld();}
  rp.scene=w.S;grade.uniforms.t.value=t%97;grade.uniforms.ctr.value.set(w.intro?.5:port?.5:.62,port?.62:.5);
}
function locate(y){const mid=y;if(mid<tops[0]-innerHeight*.2)return[-1,clamp(mid/(tops[0]-innerHeight*.2))];for(let i=CH.length-1;i>=0;i--)if(mid>=tops[i]-innerHeight*.2){const len=secs[i].offsetHeight,p=(mid-tops[i]+innerHeight*.2)/len;if(p<=1)return[i,p];break;}return[CH.length,clamp((mid-tops[9]-secs[9].offsetHeight+innerHeight*.2)/(innerHeight*.9))];}
let lastCap='';
function ui(i,p){
  html.dataset.view=i<0?'intro':i>=CH.length?'end':'story';
  if(i!==cur){cur=i;panels.forEach((e,j)=>e.classList.toggle('on',j===i));links.forEach((e,j)=>{e.classList.toggle('on',j===i);j===i?e.setAttribute('aria-current','true'):e.removeAttribute('aria-current')});if(i>=0&&i<10){keep(i);Sound.chapter(i);(small?[i+1]:[i+1,i-1]).forEach(k=>CH[k]&&setTimeout(()=>cur===i&&get(CH[k].id),k>i?700:2500));}else Sound.chapter(-1);}
  if(i>=0&&i<10){const b=CH[i].beats,sh=BEAT[CH[i].id];let k=0;sh.forEach((s,j)=>{if(p>=s)k=j});const a0=Math.max(.03,sh[k]),a1=k<sh.length-1?sh[k+1]:.93,q=clamp((p-a0)/((a1-a0)*.72)),n=Math.floor(q*b[k][1].length);[...panels[i].querySelectorAll('.pg')].forEach((g,j)=>{g.classList.toggle('on',j===k);if(j===k)[...g.querySelectorAll('li')].forEach((e,x)=>e.classList.toggle('lit',x<=n));const kp=g.querySelector('.keep');if(kp)kp.classList.toggle('lit',j===k&&q>=.98)});const c=p>.95||p<.05?'':b[k][0];if(c!==lastCap){lastCap=c;cap.classList.remove('on');setTimeout(()=>{if(lastCap===c&&c){cap.textContent=c;cap.classList.add('on')}},260);if(c&&k)Sound.bell();}}else if(lastCap){lastCap='';cap.classList.remove('on');}
  links.forEach((e,j)=>e.style.setProperty('--p',j<i?1:j===i?p:0));
}
const BEAT={matsya:[0,.36,.66],kurma:[0,.42,.62],varaha:[0,.28,.5,.7],narasimha:[0,.24,.6,.77],vamana:[0,.32,.62],parashurama:[0,.35,.62],rama:[0,.28,.49,.71],krishna:[0,.27,.5,.78],buddha:[0,.34,.6],kalki:[0,.42,.76]};
let last=performance.now(),slow=0,frames=0,clock=0,held=null,fadeHold=1;
function loop(now){requestAnimationFrame(loop);if(window.__stop)return;const dt=Math.min(.05,(now-last)/1000);last=now;clock+=calm?dt*.3:dt;sy+=(scrollY-sy)*(calm?1:Math.min(1,dt*5.5));const [i,p]=locate(sy);ui(i,p);
  const id=i<0||i>=10?'intro':CH[i].id,e=get(id),w=e.w;$('#wait').classList.toggle('on',!w);$('#wait b').style.transform=`scaleX(${e.p||.05})`;fadeHold+=((w?0:1)-fadeHold)*Math.min(1,dt*(w?1.6:8));
  let f=i>=0&&i<10?Math.max(1-ss(0,.045,p),ss(.955,1,p)):i<0?ss(.86,1,p):1-ss(0,.35,p);if(w&&w.dip){const [a,b]=w.dip,m=(a+b)/2;f=Math.max(f,p<m?ss(a,m-.008,p):1-ss(m+.008,b,p));}
  grade.uniforms.f.value=Math.max(f,fadeHold);if(w){held=w;frame(w,i>=10?1-.5*p:p,clock,dt,i);}if(held)comp.render(dt);
  if(document.visibilityState==='visible'&&w){frames++;slow+=(now-(loop.n||now));loop.n=now;if(frames===50){const ms=slow/50;if(ms>26&&dpr>.8){dpr=Math.max(.8,dpr*.82);size();}frames=0;slow=0;}}
}
/* ---------- input ---------- */
addEventListener('pointermove',e=>{px=e.clientX/innerWidth*2-1;py=e.clientY/innerHeight*2-1;if(drag!==null)yawT=clamp(y0-(e.clientX-drag)*.0045,-1.1,1.1)});
let drag=null,y0=0;$('#gl').addEventListener('pointerdown',e=>{drag=e.clientX;y0=yawT;html.classList.add('drag')});const up=()=>{drag=null;html.classList.remove('drag');yawT=0};addEventListener('pointerup',up);addEventListener('pointercancel',up);
addEventListener('resize',()=>{const h=$('#gl').clientHeight;if(innerWidth===lw&&Math.abs(h-lh)<2){measure();return;}size();});addEventListener('orientationchange',()=>setTimeout(size,300));
links.forEach(a=>a.addEventListener('click',e=>{e.preventDefault();const i=+a.dataset.i;const y=tops[i]+secs[i].offsetHeight*.10;get(CH[i].id);scrollTo({top:y,behavior:Math.abs(y-scrollY)<innerHeight*7&&!calm?'smooth':'auto'});if(Math.abs(y-scrollY)>innerHeight*7)sy=y;}));
addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(!d)return;const i=clamp(cur+d,0,9);links[i].click();});
$('#snd').addEventListener('click',()=>{const on=Sound.toggle();$('#snd').setAttribute('aria-pressed',on);$('#snd').textContent=on?'Sound on':'Sound off';});
$('#again').addEventListener('click',()=>{scrollTo({top:0,behavior:'auto'});sy=0;});
/* ---------- start ---------- */
(async()=>{
  try{await Promise.race([Promise.all([document.fonts.load('200px "Rozha One"','RAMA'),document.fonts.load('40px "Rozha One"','मत्स्य')]),new Promise(r=>setTimeout(r,3500))]);}catch(e){}
  size();const a=get('intro'),first=clamp(locate(scrollY)[0],0,9),bar=$('#load b');const b=get(CH[first].id,v=>bar.style.transform=`scaleX(${v})`);await a.pr;await b.pr;
  $('#load').classList.add('ready');const go=s=>{if(s&&!Sound.on){Sound.toggle();$('#snd').setAttribute('aria-pressed','true');$('#snd').textContent='Sound on';}$('#load').classList.add('gone');html.classList.add('in');};$('#yes').onclick=()=>go(true);$('#no').onclick=()=>go(false);
  // test hook: draws one exact frame
  window.__shot=async(id,p,w,h,t=12)=>{window.__stop=true;$('#load').classList.add('gone');html.classList.add('in');const e=get(id);await e.pr;const i=CH.findIndex(c=>c.id===id);size();ui(i,p);cap.textContent=lastCap;cap.classList.add('on');fadeHold=0;yaw=mx=my=0;frame(e.w,p,t,.016,i);let f=i>=0?Math.max(1-ss(0,.045,p),ss(.955,1,p)):0;grade.uniforms.f.value=f;comp.render();return R.info.render.triangles;};
  window.__ready=true;requestAnimationFrame(loop);
})();
