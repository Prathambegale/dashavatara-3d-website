// Quiet life for rigged figures: breathing, weight shift, glances, small hand movement, blinking.
const S=Math.sin, clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
// per figure: breath, look (yaw, nod), arms, and an optional gesture
const G={
 narasimha:{br:2.6,look:[.16,.05],arm:1.9,g:(b,t)=>{b.head&&(b.head.rotation.z+=.05*S(t*.9));b.xforeL&&(b.xforeL.rotation.x+=.05*S(t*1.7))}},
 varaha:{br:2,look:[.16,.06],arm:1.4}, krishna:{br:1,look:[.05,.02],arm:.0,sway:2.4,g:(b,t)=>{b.head&&(b.head.rotation.z+=.045*S(t*1.05))}},
 krishna_drive:{br:1,look:[.10,.06],arm:1,g:(b,t)=>{const k=.5+.5*S(t*.8);if(b.foreR)b.foreR.rotation.x+=-.10*k;if(b.handR)b.handR.rotation.x+=.14*S(t*1.6)*k;if(b.head)b.head.rotation.x+=.05*S(t*1.6)*k}},
 arjuna:{br:1.9,look:[.10,.05],arm:.7,g:(b,t)=>{const k=ss(.2,.9,S(t*.33));if(b.head){b.head.rotation.x+=.10*k;b.head.rotation.y+=-.16*k}}},
 rama:{br:1,look:[.13,.03],arm:.8}, sita:{br:1,look:[.12,.05],arm:1.1}, lakshmana:{br:1.1,look:[.22,.03],arm:.8}, hanuman:{br:1.5,look:[.05,.06],arm:.35},
 parashurama:{br:1.6,look:[.18,.04],arm:1}, kartavirya:{br:1.8,look:[.16,.04],arm:1.6}, hiranyakashipu:{br:2.2,look:[.12,.05],arm:1.6}, hiranyaksha:{br:2.1,look:[.12,.05],arm:1.4},
 buddha:{br:1.5,look:[.0,.015],arm:0,sway:.2}, monk:{br:1.2,look:[.05,.05],arm:.2,sway:.5}, sujata:{br:1,look:[.05,.05],arm:.5}, bali:{br:1.3,look:[.06,.05],arm:.8}, vamana:{br:1.1,look:[.14,.05],arm:1},
 kalki:{br:1.6,look:[.14,.04],arm:1.2,sway:2.4,g:(b,t)=>{if(b.armR)b.armR.rotation.z+=.05*S(t*2.1)}}, demon:{br:2.4,look:[.2,.08],arm:2.4,sway:2}, trivikrama:{br:.8,look:[.08,.04],arm:.6}, prahlada:{br:1,look:[.07,.05],arm:.2}};
export function rig(root,name){
  const b={},lids=[];root.traverse(o=>{if(/^j_/.test(o.name))b[o.name.slice(2)]=o;if(o.morphTargetInfluences&&o.morphTargetInfluences.length)lids.push(o)});
  if(!b.chest)return null;const c=G[name]||{br:1,look:[.12,.04],arm:1},s=Math.random()*50,[ly,ln]=c.look,w=c.sway===undefined?1:c.sway,q=c.arm;
  let next=1+Math.random()*3,cl=0;const sy={L:1,R:-1};
  return (t,dt)=>{const u=t+s,br=S(u*1.45)*c.br,slow=S(u*.31)+.6*S(u*.73+1.3),slow2=S(u*.41+2)+.5*S(u*.97);
    const R=(n,x,y,z)=>{const o=b[n];if(o)o.rotation.set(x,y,z)};
    R('waist',.006*w*S(u*.6),.014*w*S(u*.27),.012*w*S(u*.43));R('chest',-.012*br,.010*w*slow,.006*w*slow2);R('neck',.006*br+.35*ln*slow2,.35*ly*slow,0);R('head',.65*ln*slow2,.65*ly*slow,.018*slow2);
    for(const k of 'LR'){const g=sy[k];R('clav'+k,0,0,.012*br*g);R('arm'+k,.014*q*S(u*.7+g),.010*q*S(u*.5),(-.006*br+.010*q*S(u*.62+g))*g);R('fore'+k,.022*q*S(u*.83+g*.8),0,.012*q*S(u*.9));R('hand'+k,.045*q*S(u*1.1+g),.02*q*S(u*.8),.03*q*S(u*.95+g*2));R('xarm'+k,.02*q*S(u*.66+g+1),0,.022*q*S(u*.52+1)*g);R('xfore'+k,.03*q*S(u*.88+g),0,.024*q*S(u*.7)*g);}
    c.g&&c.g(b,u);next-=dt;if(next<0){next=Math.random()<.2?.28:2.2+Math.random()*3.6;cl=1;}cl=Math.max(0,cl-dt*5.2);const e=name==='buddha'?0:S(Math.PI*Math.min(1,cl*1.0))**.7;for(const m of lids)m.morphTargetInfluences[0]=e;};
}
