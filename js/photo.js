// Photographic settings: an equirectangular photo lights the scene and stands behind it; scanned ground fades into the photographed ground.
import * as THREE from 'three';
import {tex,uTime,BASE} from './materials.js';
const C=c=>new THREE.Color(c), L=new THREE.TextureLoader(), cache={};
export const loadPano=n=>cache[n]||(cache[n]=L.loadAsync(`${BASE.replace('tex/','')}pano/${n}.webp`).then(t=>{t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;return t;}));
export async function pano(name,{u=.5,gain=1,tint='#ffffff',sat=1,low=null,stars=0,cap=8}={}){
  const t=await loadPano(name), k={map:{value:t},u0:{value:u},gain:{value:gain},tint:{value:C(tint)},sat:{value:sat},al:{value:1},flash:{value:0},cap:{value:cap},lo:{value:C(low||'#000')},lk:{value:low?1:0},st:{value:stars},uTime};
  const m=new THREE.Mesh(new THREE.SphereGeometry(400,64,40),new THREE.ShaderMaterial({side:1,depthWrite:false,fog:false,uniforms:k,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 d;uniform sampler2D map;uniform float u0,gain,sat,al,flash,cap,lk,st,uTime;uniform vec3 tint,lo;const vec2 S=vec2(2048.,1024.);
   vec4 cub(float v){vec4 n=vec4(1.,2.,3.,4.)-v,s=n*n*n;float x=s.x,y=s.y-4.*s.x,z=s.z-4.*s.y+6.*s.x;return vec4(x,y,z,6.-x-y-z)*(1./6.);}
   vec3 smp(vec2 p){p=p*S-.5;vec2 f=fract(p);p-=f;vec4 a=cub(f.x),b=cub(f.y),c=p.xxyy+vec2(-.5,1.5).xyxy,s=vec4(a.xz+a.yw,b.xz+b.yw),o=c+vec4(a.yw,b.yw)/s;o/=S.xxyy;float sx=s.x/(s.x+s.y),sy=s.z/(s.z+s.w);return mix(mix(textureLod(map,o.yw,0.).rgb,textureLod(map,o.xw,0.).rgb,sx),mix(textureLod(map,o.yz,0.).rgb,textureLod(map,o.xz,0.).rgb,sx),sy);}
   float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
   void main(){vec3 v=normalize(d);float e=asin(clamp(v.y,-1.,1.))/3.14159265;vec3 y=smp(vec2(u0+atan(v.x,-v.z)/6.2831853,.5+e));y=min(y,vec3(.9959));vec3 c=y/(1.-y);
   float l=dot(c,vec3(.3,.59,.11));c=max(mix(vec3(l),c,sat),0.)*tint*gain;c=mix(c,lo*gain,lk*smoothstep(.02,-.10,v.y));c+=vec3(.6,.7,1.)*flash*smoothstep(-.02,.2,v.y);c=min(c,vec3(cap));c+=(h(gl_FragCoord.xy)-.5)*.006;gl_FragColor=vec4(c,al);}`}));
  m.renderOrder=-10;m.frustumCulled=false;m.userData.u=k;return m;
}
export function envFrom(pmrem,sky,{gain=1,cards=[]}={}){
  const e=new THREE.Scene(),m=sky.clone();m.material=sky.material.clone();m.material.uniforms.map.value=sky.material.uniforms.map.value;m.material.uniforms.gain.value*=gain;m.material.uniforms.cap.value=14;m.material.uniforms.al.value=1;m.scale.setScalar(.2);e.add(m);
  for(const [c,i,x,y,z,w,h] of cards){const q=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:C(c).multiplyScalar(i),side:2}));q.position.set(x,y,z);q.lookAt(0,0,0);e.add(q);}
  return pmrem.fromScene(e,.012,.1,200).texture;
}
export function soil(name,{size=2.6,tint='#ffffff',r0=11,r1=34,bump=.10,rough=1,nrm=1.2,wet=0,ext=90,flat=2.2,alpha=true}={}){
  const g=new THREE.PlaneGeometry(ext,ext,150,150);g.rotateX(-Math.PI/2);const p=g.attributes.position,s=Math.sin,c=Math.cos;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),r=Math.hypot(x,z),k=THREE.MathUtils.smoothstep(r,flat,flat+7);p.setY(i,bump*k*(s(x*.7+c(z*.4)*1.3)+s(z*.6+x*.31)+.4*s(x*1.9+z*1.4)-.3));}
  const uv=g.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/size,p.getZ(i)/size);g.computeVertexNormals();
  const m=new THREE.MeshStandardMaterial({map:tex('g_'+name+'_c',{srgb:true}),normalMap:tex('g_'+name+'_n'),normalScale:new THREE.Vector2(nrm,nrm),roughnessMap:tex('g_'+name+'_r'),roughness:rough,transparent:alpha,color:tint});
  m.customProgramCacheKey=()=>['soil',alpha,wet].join();const u={rr:{value:new THREE.Vector2(r0,r1)},wt0:{value:wet}};
  m.onBeforeCompile=q=>{Object.assign(q.uniforms,u);q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;');
   q.fragmentShader=q.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vO;uniform vec2 rr;uniform float wt0;float gm;vec2 uB;float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}`)
    .replace('#include <map_fragment>',`gm=smoothstep(.40,.60,n2(vO.xz*.55)*.7+n2(vO.xz*2.1)*.3);uB=mat2(.788,-.616,.616,.788)*vMapUv*.83+vec2(.37,.71);vec3 gA=texture2D(map,vMapUv).rgb,gB=texture2D(map,uB).rgb;diffuseColor.rgb*=mix(gA,gB,gm)*(.80+.40*n2(vO.xz*.23+3.));float wt=smoothstep(.50,.62,n2(vO.xz*.42+4.)*.7+n2(vO.xz*1.3)*.3)*wt0;diffuseColor.rgb*=1.-.5*wt;${alpha?'diffuseColor.a*=1.-smoothstep(rr.x,rr.y,length(vO.xz)+2.5*n2(vO.xz*.5));':''}`)
    .replace('#include <normal_fragment_maps>','vec3 mapN=mix(texture2D(normalMap,vNormalMapUv).xyz,texture2D(normalMap,uB).xyz,gm)*2.-1.;mapN.xy*=normalScale*(1.-wt*.9);normal=normalize(tbn*mapN);')
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness*mix(texture2D(roughnessMap,vRoughnessMapUv).g,texture2D(roughnessMap,uB).g,gm);roughnessFactor=mix(roughnessFactor,.06,wt);');};
  const o=new THREE.Mesh(g,m);o.receiveShadow=true;o.renderOrder=-5;return o;
}
