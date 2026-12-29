// Shared physically based materials. Every model names its material; colour, occlusion and wind weight ride in vertex colours.
import * as THREE from 'three';
export const uTime={value:0}, uWind={value:1};
const pend=new Set(); const L=new THREE.TextureLoader(); const cache={};
// a chapter is only shown once every texture it asked for has arrived
export async function texReady(){ while(pend.size)await Promise.all([...pend]); }
export let BASE='tex/';
export function tex(name,{srgb=false,repeat=1,ext='webp',flip=false}={}){
  const k=name+srgb+repeat; if(cache[k])return cache[k];
  let done;const pr=new Promise(r=>done=r);pend.add(pr);const end=()=>{pend.delete(pr);done();};const t=L.load(BASE+name+'.'+ext,end,undefined,end); t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.setScalar(repeat); t.anisotropy=8; t.flipY=flip; return cache[k]=t;
}
// wind: vertex alpha holds 1-weight, so alpha never reaches the blend stage
// `rv` is the actor's private reveal state: {value: 0..1} plus base/height, driving a burning-gold dissolve
const FULL={r:{value:1},b:{value:0},h:{value:2}};
let CROWD=false;
function windy(m,{amp=.05,border=false,sss=null,skin=false,strand=false}={}){
  const rv=cur||FULL, men_=CROWD; m.vertexColors=true;
  m.onBeforeCompile=s=>{
    s.uniforms.uTime=uTime;s.uniforms.uWind=uWind;s.uniforms.uRv=rv.r;s.uniforms.uRb=rv.b;s.uniforms.uRh=rv.h; if(border)s.uniforms.tBro={value:tex('brocade')}; if(sss)s.uniforms.uSSS={value:new THREE.Color(sss)};
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
uniform float uTime,uWind,uRb,uRh; varying vec2 vUvR; varying float vW; varying vec3 vWP;`).replace('#include <skinning_vertex>',`#include <skinning_vertex>
float w_=1.-color.a; vW=w_; vUvR=uv;
#ifdef USE_INSTANCING
vec4 wp_=modelMatrix*instanceMatrix*vec4(transformed,1.);float sc_=1./length(instanceMatrix[0].xyz);${men_?'float ph_=instanceMatrix[3].x*3.7+instanceMatrix[3].z*2.3;float up_=max(0.,wp_.y-.9);transformed+=(vec3(.030*sin(uTime*(.7+.2*sin(ph_))+ph_),0.,.022*sin(uTime*.9+ph_*1.7))*up_*up_+vec3(0.,.006*sin(uTime*1.7+ph_)*up_,0.))*sc_;':''}
#else
vec4 wp_=modelMatrix*vec4(transformed,1.);float sc_=1./length(modelMatrix[0].xyz);
#endif
 float a_=w_*uWind*${amp.toFixed(3)}*sc_;
transformed+=a_*vec3(sin(uTime*1.7+wp_.y*3.+wp_.x*2.)+.4*sin(uTime*3.9+wp_.y*7.),.25*sin(uTime*2.3+wp_.x*4.),.8*cos(uTime*1.3+wp_.y*2.6+wp_.z*3.)+.4*sin(uTime*4.3+wp_.y*8.));
transformed+=objectNormal*.0022*sc_*(sin(uTime*1.15)+.5)*smoothstep(.55,.72,(wp_.y-uRb)/uRh)*(1.-smoothstep(.74,.82,(wp_.y-uRb)/uRh));`).replace('#include <project_vertex>','#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec2 vUvR; varying float vW; varying vec3 vWP; uniform float uRv,uRb,uRh; float edge_=0.;
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n31(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
${border?'uniform sampler2D tBro;':''} ${sss?'uniform vec3 uSSS;':''}`)
     .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
if(uRv<.999){ vec3 q_=vWP/uRh; float e_=uRv*1.45-(vWP.y-uRb)/uRh-.32*n31(q_*16.)-.10*n31(q_*60.); if(e_<0.)discard; edge_=1.-smoothstep(0.,.075,e_); }`)
     .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(7.,2.6,.55)*edge_*edge_;').replace('#include <color_fragment>','diffuseColor.rgb*=vColor.rgb;'+(border?`
float bw=.34; float bm=step(vUvR.y,bw)*texture2D(tBro,vec2(vUvR.x*.7,vUvR.y/bw)).r;
vec2 c_=vec2(vUvR.x*2.1,vUvR.y*2.1); vec2 ci=floor(c_+vec2(.5*mod(floor(c_.y),2.),0.)); vec2 cf=fract(c_+vec2(.5*mod(floor(c_.y),2.),0.))-.5; float an=atan(cf.y,cf.x); float bt=(1.-smoothstep(.10+.03*cos(an*6.),.125+.03*cos(an*6.),length(cf)))*step(bw+.1,vUvR.y);
bm=max(bm,bt*.42); diffuseColor.rgb*=.86+.26*n31(vWP*vec3(70.,5.,70.))*n31(vWP*9.+3.)*1.6; diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.35*step(vUvR.y,bw)),vec3(.95,.60,.20)*max(max(vColor.r,vColor.g),max(vColor.b,.25))*1.25,bm);`:''))
     .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+(border?'roughnessFactor=mix(roughnessFactor,.34,bm);':''))
     .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n'+(border?'metalnessFactor=mix(metalnessFactor,.9,bm);':''));
    if(sss){ // skin: per-channel wrapped diffusion (red bleeds furthest), second oily specular lobe, soft backscatter
      s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_pars_fragment>',`#include <lights_physical_pars_fragment>
void RE_Direct_Skin(const in IncidentLight directLight,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,const in vec3 geometryClearcoatNormal,const in PhysicalMaterial material,inout ReflectedLight reflectedLight){
  RE_Direct_Physical(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
  float n_=dot(geometryClearcoatNormal,directLight.direction); vec3 w_=vec3(.42,.17,.09);
  vec3 wrap_=pow(saturate((n_+w_)/(1.+w_)),vec3(1.55)); vec3 add_=max(wrap_-saturate(n_)*.92,0.)*vec3(1.,.55,.42);
  reflectedLight.directDiffuse+=directLight.color*add_*BRDF_Lambert(material.diffuseContribution);
  float b_=pow(saturate(dot(geometryViewDir,-normalize(directLight.direction+geometryClearcoatNormal*.45))),5.); reflectedLight.directDiffuse+=directLight.color*b_*uSSS*.10*material.diffuseContribution;
}
#undef RE_Direct
#define RE_Direct RE_Direct_Skin`);
      s.uniforms.tPore={value:tex('pores_n')}; s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D tPore;').replace('#include <normal_fragment_maps>','vec3 mapN=texture2D(normalMap,vNormalMapUv).xyz*2.-1.; mapN.xy=mapN.xy*normalScale+(texture2D(tPore,vNormalMapUv*30.).xy*2.-1.)*.16; normal=normalize(tbn*mapN);');
      s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n{ float cav_=texture2D(roughnessMap,vRoughnessMapUv).r; diffuseColor.rgb*=mix(.62,1.12,smoothstep(.45,.95,cav_)); }');
    }
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a=1.*diffuseColor.a;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey=()=>[amp,border,!!sss,skin,strand,men_].join();
  return m;
}
const P=o=>new THREE.MeshPhysicalMaterial(o), S=o=>new THREE.MeshStandardMaterial(o), D=THREE.DoubleSide; const mats={}; const SKIN={skin_fair:'female',skin_old:'old',skin_rama:'dark',skin_krishna:'dark',skin_brown:'dark',skin_dark:'dark',skin_asura:'dark',skin_boar:'dark'};
function make(n){
  if(n.startsWith('skin')) { const g=SKIN[n]||'male', m=P({map:tex(n,{srgb:true}),normalMap:tex('sk_'+g+'_n'),normalScale:new THREE.Vector2(.8,.8),roughnessMap:tex('sk_'+g+'_r'),roughness:1,specularIntensity:.62,clearcoat:.10,clearcoatRoughness:.38,sheen:.10,sheenRoughness:.5,sheenColor:new THREE.Color('#ffd2b8'),envMapIntensity:.8}); return windy(m,{amp:0,sss:'#ff4a28',skin:true}); }
  if(n==='gold') return windy(P({color:'#e3a94e',metalness:1,roughness:.36,normalMap:tex('gold_n'),normalScale:new THREE.Vector2(.2,.2),side:D,envMapIntensity:1.35}),{amp:0});
  if(n==='steel') return windy(P({color:'#cfd6dc',metalness:1,roughness:.24,normalMap:tex('noise'),normalScale:new THREE.Vector2(.04,.04),side:D,envMapIntensity:1.4}),{amp:0});
  if(n==='bronze') return windy(P({color:'#b8763a',metalness:1,roughness:.4,normalMap:tex('gold_n'),normalScale:new THREE.Vector2(.35,.35),side:D,envMapIntensity:1.2}),{amp:0});
  if(n==='ruby') return windy(P({color:'#b00518',roughness:.14,clearcoat:1,emissive:'#3a0005',emissiveIntensity:.5,envMapIntensity:1.1}),{amp:0});
  if(n==='emerald') return windy(P({color:'#0c9a57',roughness:.14,clearcoat:1,emissive:'#003a1c',emissiveIntensity:.6,envMapIntensity:1.1}),{amp:0});
  if(n==='sapphire') return windy(P({color:'#1748d8',roughness:.14,clearcoat:1,emissive:'#04124a',emissiveIntensity:.6,envMapIntensity:1.1}),{amp:0});
  if(n==='pearl') return windy(P({color:'#fff6e8',roughness:.2,clearcoat:.6,iridescence:.5}),{amp:0});
  if(n==='cloth') return windy(P({roughness:.66,sheen:.35,sheenRoughness:.42,sheenColor:new THREE.Color('#ffe2b0'),normalMap:tex('silk_n',{repeat:9}),normalScale:new THREE.Vector2(.5,.5),side:D}),{amp:.07,border:true});
  if(n==='robe') return windy(P({roughness:.85,sheen:.45,sheenRoughness:.6,sheenColor:new THREE.Color('#ffe0b0'),normalMap:tex('silk_n',{repeat:5}),normalScale:new THREE.Vector2(.45,.45),side:D}),{amp:.05});
  if(n==='petal') return windy(S({roughness:.7,side:D}),{amp:.01});
  if(n==='paint'||n==='plain') return windy(S({roughness:.7,side:D}),{amp:0});
  if(n==='leather'||n==='wood') return windy(S({roughness:.62,normalMap:tex('fur_n',{repeat:1.5}),normalScale:new THREE.Vector2(.5,.5),side:D}),{amp:0});
  if(n==='stone') return windy(S({roughness:.95,color:new THREE.Color(1.42,1.58,1.85),map:tex('g_sandst_c',{srgb:true,repeat:.5}),normalMap:tex('g_sandst_n',{repeat:.5}),normalScale:new THREE.Vector2(1.3,1.3),side:D}),{amp:0});
  if(n==='fur') return windy(P({roughness:.72,sheen:.6,sheenRoughness:.5,sheenColor:new THREE.Color('#caa27a'),normalMap:tex('fur_n',{repeat:1.6}),normalScale:new THREE.Vector2(.28,.28)}),{amp:0});
  if(n==='scale') return windy(P({roughness:.32,metalness:.25,clearcoat:.7,clearcoatRoughness:.25,iridescence:.6,iridescenceIOR:1.4,normalMap:tex('scales_n'),normalScale:new THREE.Vector2(.9,.9),side:D}),{amp:0});
  if(n==='wet') return windy(P({roughness:.22,clearcoat:.8,normalMap:tex('pores_n',{repeat:2}),normalScale:new THREE.Vector2(.3,.3),side:D}),{amp:0});
  if(n==='horn') return windy(P({roughness:.35,clearcoat:.4,side:D}),{amp:0});
  if(n==='glow') return new THREE.MeshBasicMaterial({vertexColors:false,color:new THREE.Color(4,2.2,.7),side:D});
  if(n==='eye') return windy(P({map:tex('eye',{srgb:true}),roughness:.22,clearcoat:1,clearcoatRoughness:.02,envMapIntensity:.7}),{amp:0});
  if(n==='teeth') return windy(P({map:tex('teeth',{srgb:true}),roughness:.25,clearcoat:.5}),{amp:0});
  if(n.startsWith('eyeb')||n.startsWith('eyel')) return windy(S({map:tex(n,{srgb:true}),transparent:true,depthWrite:false,roughness:.8,side:D}),{amp:0});
  if(n==='locks') return windy(P({map:tex('locks',{srgb:true}),alphaTest:.32,alphaToCoverage:true,roughness:.62,specularIntensity:.28,envMapIntensity:.5,side:D}),{amp:.05,strand:true});
  if(n.startsWith('hair_')) return windy(P({map:tex(n,{srgb:true}),bumpMap:tex(n),bumpScale:1.6,alphaTest:.35,alphaToCoverage:true,roughness:.5,specularIntensity:.45,envMapIntensity:.55,side:D}),{amp:.05,strand:true});
  console.warn('material?',n); return windy(S({}),{amp:0});
}
export const setBase=b=>{BASE=b};
let cur=null;
export const material=n=>mats[n]||(mats[n]=make(n));
const OURS=/^(skin_|eye|teeth$|hair_|locks$|gold$|steel$|bronze$|ruby$|emerald$|sapphire$|pearl$|cloth$|robe$|petal$|paint$|plain$|leather$|wood$|stone$|fur$|scale$|wet$|horn$|glow$)/;
// a model from elsewhere keeps its own materials and only gains the burning-gold reveal
function burn(src,rv){ const m=src.clone(); m.onBeforeCompile=s=>{ s.uniforms.uRv=rv.r;s.uniforms.uRb=rv.b;s.uniforms.uRh=rv.h;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>','#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;uniform float uRv,uRb,uRh;float edge_=0.;').replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(uRv<.999){float e_=uRv*1.3-(vWP.y-uRb)/uRh-.12*(sin(vWP.x*31.+sin(vWP.y*23.))*sin(vWP.z*29.+vWP.y*17.)+1.);if(e_<0.)discard;edge_=1.-smoothstep(0.,.075,e_);}').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(7.,2.6,.55)*edge_*edge_;'); }; m.customProgramCacheKey=()=>'burn'; return m; }
const men={};export function dress(root,rv=null,shadow=true,crowd=false){ cur=rv; const own={}; CROWD=crowd; root.traverse(o=>{ if(!o.isMesh)return; const n=o.material.name; if(o.morphTargetInfluences&&(crowd||!shadow||!/^(skin|eyel)/.test(n))){o.geometry.morphAttributes={};o.morphTargetInfluences=undefined;o.morphTargetDictionary=undefined;} if(OURS.test(n)&&!o.geometry.attributes.color){const k=o.geometry.attributes.position.count,c=new Float32Array(k*4).fill(1);if(n==='cloth')for(let i=0;i<k;i++){c[i*4]=.62;c[i*4+1]=.07;c[i*4+2]=.05;}if(n==='locks')for(let i=0;i<k;i++)c[i*4]=3.2,c[i*4+1]=3.0,c[i*4+2]=2.7;o.geometry.setAttribute('color',new THREE.BufferAttribute(c,4));}
  if(!OURS.test(n)){ if(!n.startsWith('scan_'))root.userData.foreign=true; if(rv)o.material=own[o.material.uuid]||(own[o.material.uuid]=burn(o.material,rv)); o.castShadow=shadow; o.receiveShadow=true; return; }
  o.material=rv?(own[n]||(own[n]=make(n))):crowd?(men[n]||(men[n]=make(n))):material(n); o.castShadow=shadow&&!/^eye|glow/.test(n); o.receiveShadow=n!=='glow'; o.frustumCulled=!rv; if(/^eyeb|^eyel/.test(n))o.renderOrder=2; }); cur=null; CROWD=false; return root; }
