/* 与教材示意相同的计数边界，几何与标记独立设计。 */
(function(root) {
'use strict';
const {Mesh,unit,sub,add,mul,mix,cross,stone,color,poly,PI,tau,cos,sin}=root.ZWStudio;
const {meiosis,photo,clamp}=root.BioModels;
const lerp=(a,b,t)=>a+(b-a)*t;
const parents=[stone('#e3425b'),stone('#4246cb')],bands=[stone('#ffd2a6'),stone('#94deff')];
const seed=i=>{let n=Math.sin(i*91.363+64.2)*28320.223;return n-Math.floor(n);};
function stroke(ctx,pts,style,w=1,dash=[]){
  ctx.save();ctx.beginPath();ctx.moveTo(...pts[0].slice(0,2));for(const p of pts.slice(1))ctx.lineTo(...p.slice(0,2));
  ctx.strokeStyle=style;ctx.lineWidth=w;ctx.setLineDash(dash);ctx.lineCap='round';ctx.stroke();ctx.restore();
}
function disc(ctx,x,y,r,c){ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fillStyle=c;ctx.fill();}
function grad(g,arr){for(const [x,c] of arr)g.addColorStop(x,c);return g;}
function shadow(ctx,x,y,w,h,c){
  ctx.save();ctx.translate(x,y);ctx.scale(w,h);
  disc(ctx,0,0,1,grad(ctx.createRadialGradient(0,0,0,0,0,1),[[0,c],[1,'rgba(59,80,114,0)']]));
  ctx.restore();
}
function bubble(ctx,x,y,r,tint='68,119,184'){
  const g=grad(ctx.createRadialGradient(x-r*.23,y-r*.32,0,x,y,r),[[0,'rgba(255,255,255,.66)'],[.47,`rgba(${tint},.025)`],[.8,`rgba(${tint},.14)`],[1,`rgba(${tint},.35)`]]);
  disc(ctx,x,y,r,g);disc(ctx,x-r*.32,y-r*.38,r*.19,'rgba(255,255,255,.75)');
}
function membrane(ctx,p,unit,fore,hero) {
  const [x,y,a,b,ang]=p.oval(unit.center,unit.radius);
  if(a<.1||b<.1)return;
  const real=Math.min(a,b);
  ctx.save();ctx.globalAlpha=unit.opacity;
  if(!fore) shadow(ctx,x+real*.04,y+real*.83,a*1.1,b*.36,'rgba(42,57,130,.19)');
  ctx.translate(x,y);ctx.rotate(ang);ctx.scale(a,b);
  const sm=1/real;
  function edge(r,c,w,begin=0,end=tau,rot=0){
    ctx.save();ctx.rotate(-ang+rot);ctx.beginPath();ctx.arc(0,0,r,begin,end);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap='round';ctx.stroke();ctx.restore();
  }
  if(!fore) {
    let ox=-.36*cos(-ang)+.4*sin(-ang),oy=-.36*sin(-ang)-.4*cos(-ang);
    const g=grad(ctx.createRadialGradient(ox,oy,.03,0,0,1),[
      [0,'rgba(255,255,255,.98)'],[.46,'rgba(242,242,255,.92)'],[.72,'rgba(214,225,255,.76)'],
      [.88,'rgba(154,187,244,.61)'],[.963,'rgba(141,158,226,.47)'],[1,'rgba(65,89,185,.48)']
    ]);
    disc(ctx,0,0,1,g);
    if(unit.nucleus>.02){
      ctx.save();ctx.globalAlpha*=unit.nucleus;
      disc(ctx,0,0,.81,'rgba(229,223,255,.55)');
      edge(.81,'rgba(118,112,185,.33)',Math.max(sm,.007));edge(.795,'rgba(255,255,255,.75)',.01);
      ctx.restore();
    }
    for(let i=0;i<(hero?108:68);i++){
      const u=seed(i+31)*tau,r=.14+.77*Math.sqrt(seed(2*i)),k=.004+seed(4*i+7)*.015;
      if(i%4===0)bubble(ctx,cos(u)*r,sin(u)*r,k*1.7,'124,128,216');
      else disc(ctx,cos(u)*r,sin(u)*r,k, i%3?'rgba(115,138,211,.21)':'rgba(255,255,255,.85)');
    }
    edge(.997,'rgba(88,103,186,.67)',Math.max(.009,sm));edge(.979,'rgba(244,254,255,.86)',Math.max(.01,sm));
    edge(.957,'rgba(61,85,180,.35)',.006);
    edge(.927,'rgba(244,251,255,.78)',.016,3.32,4.63);edge(.948,'rgba(255,255,255,.73)',.013,.33,1.24);
    edge(.994,'rgba(255,255,255,.82)',.021,3.02,4.22);
  }else{
    edge(.895,'rgba(255,255,255,.46)',.032,3.61,4.09);edge(.905,'rgba(255,255,255,.76)',.021,4.19,4.38);
    edge(.851,'rgba(255,255,255,.65)',.016,.58,.98);
    for(let i=0;i<63;i++){
      const a=(i+seed(i)*.6)*tau/63,r=.961+seed(i+18)*.027;
      disc(ctx,r*cos(a),r*sin(a),.004+seed(i+22)*.005,'rgba(66,94,177,.33)');
    }
  }
  ctx.restore();
}
function shell(i,idx){
  if(i<5) return {center:[0,0,0],radius:[i===4?1.43:i===3?1.31:1.15,1.01,.88],nucleus:i<2?1:0};
  const side=idx%2?1:-1;
  if(i<9)return {center:[.775*side,0,0],radius:[.703,i===8?.97:.823,.68],nucleus:i===5?.65:0};
  return {center:[.725*side,idx>1?-.506:.506,0],radius:[.588,.46,.471],nucleus:.6};
}
function pose(i,p,flip,hero) {
  if (hero) return {center:[(p.parent?1:-1)*(p.pair?.188:.216),p.pair?-.393:.305,p.parent?.09:0],a:p.pair?.1:-.08,
    len:p.pair?.212:.331,span:p.pair?.11:.146,sisters:1,free:0,zshift:p.pair?.038:.02};
  const side=(p.parent^Number(p.pair===1&&flip&&i>=3))?1:-1;
  const which=p.pair?1:-1, top=p.sister?-1:1;
  let x=side*[.393,.395,.156,.204,.64,0,0,0,0,0][i],y=p.pair?-.35:.293,z=(p.pair?.046:-.026)+side*.016;
  let len=p.pair?.18:.276,span=p.pair?.081:.102;
  let a=[-.21,-.21,-.042,0,0,0,0,0,0,0][i]*side*which;
  if (i===1 || i===0) {x+=.072*which;y+=side*.064;}
  if (i===5) { x=side*.78-.052*which;y=p.pair?-.29:.226;len*=.924;span*=.89;a=.20*which; }
  if (i>=6) {
    a=-PI/2; x=side*(i===9?.725:.775)+(p.pair?.271:-.212);
    len=p.pair?.143:.213;span=p.pair?.077:.097;
    y=i===6?-.135*which:i===7?0:i===8?top*.454:top*.49;
    if (i===6) a+=.27*which;
    if (i===9) {x-=.042;len*=.933;}
  }
  return {center:[x,y,z],a,len,span,sisters:i>0&&i<8?1:0,free:i===8?1:0,zshift:.014};
}
function chromosome(mesh,p,from,to,t,settings) {
  const A=pose(from,p,settings.prevFlip??settings.flip,settings.hero),B=pose(to,p,settings.flip,settings.hero);
  const center=mix(A.center,B.center,t),n=k=>lerp(A[k],B[k],t);
  if(to===3&&from===3&&p.pair===1&&settings.prevFlip!==undefined&&settings.prevFlip!==settings.flip) {
    const arc=(p.parent?1:-1)*sin(PI*t);
    center[2]+=.24*arc;center[1]+=.094*arc;
  }
  const strand=p.sister?1:-1, L=n('len'),U=n('span'),c=cos(n('a')),s=sin(n('a')),rr=n('sisters'),f=n('free'), dz=n('zshift');
  const r0=(settings.hero?.054:.041)*(p.pair?.89:1)*(to===9?.89:1);
  const faded=settings.selected!==null && settings.selected!==undefined && settings.selected!==p.pair;
  const dye=c=>faded?mix(c,stone('#e4e8f6'),.78):c;
  const exchangePrev=settings.prevEx??settings.exchange;
  const isCross=(p.sister!==p.parent&&p.pair===0);
  // 只在前期Ⅰ使长对的两条内侧非姐妹染色单体形成交叉示意；
  // 后续保留来源互换的末端，不让两个完整细胞间出现“穿越”。
  const chiasma=isCross?lerp(Number(from===2&&!!exchangePrev),Number(to===2&&!!settings.exchange),t):0;
  const swap=isCross?lerp(Number(from>=2&&!!exchangePrev),Number(to>=2&&!!settings.exchange),t):0;
  const main=dye(parents[p.parent]), tip=dye(mix(parents[p.parent],parents[1-p.parent],swap));
  function at(k){
    const ring=1-Math.cos(k*PI*.6);
    // 后期Ⅱ：着丝粒靠近牵引它的极，双臂向原赤道板拖后。
    const x=strand*U*(rr*(.093+.81*Math.pow(Math.abs(k),.8))-f*ring*.66)+.019*Math.sin(k*3.8)*(.3+.7*(1-rr));
    const y=L*k;
    const v=add(center,[x*c-y*s,x*s+y*c,dz*Math.sin(3.6*k+p.pair*.6)+.012*strand*rr]);
    if(chiasma&&k>.243) {
      const u=clamp((k-.243)/.684,0,1),side=(p.parent?-1:1)*chiasma;
      v[0]+=side*.17*u*u*(3-2*u);
      v[2]+=side*.049*sin(PI*u);
    }
    return v;
  }
  const pts=[],R=[],C=[];
  const addPoint=(k,rad,co)=>{pts.push(at(k));R.push(rad);C.push(co);};
  // 两端半球状；互换以交换后的同长末端着色，不改变包括着丝粒在内的数目。
  const bandsEnd=p.parent?[-.66]:[-.69,-.49];
  const ns=settings.quick?22:42;
  const cuts=[-.996,-.986,-.965,-.927, ...Array.from({length:ns+1},(_,j)=>-.875+j/ns*1.75),.927,.965,.986,.996];
  for(const edge of bandsEnd)cuts.push(edge-.045,edge-.041,edge+.041,edge+.046);
  cuts.push(.581,.589);
  cuts.sort((a,b)=>a-b);
  for(const k of cuts){
    const edge=Math.abs(k),wave=.976+.029*cos(46*k+.2);
    let radius=wave*r0*(.88+.12*Math.sin(PI*(edge*.97+.06)));
    if(edge>.86)radius*=Math.sqrt(Math.max(0,1-((edge-.86)/.14)**2));
    if(k===cuts[0]||k===cuts.at(-1))radius=.0008;
    const mark=bandsEnd.some(m=>Math.abs(m-k)<.0435);
    addPoint(k,radius*(mark?1.035:1),mark?dye(bands[p.parent]):k>.585?tip:main);
  }
  mesh.tube(pts,z=>R[Math.round(z*(R.length-1))],z=>C[Math.round(z*(C.length-1))],settings.quick?8:12);
  if(!p.sister || rr<.995) {
    const r=r0*1.39;
    mesh.ball(add(center,[0,0,.024]),[r,r*.91,r*.95],faded?'#cfccc9':'#ffc053',8,12);
  }
  mesh.targets.push({pts:pts.filter((_,j)=>j%3===0),r:r0*1.58,piece:p});
  return center;
}
function cellScene(settings) {
  const {stage,exchange,flip,hero=false,from=stage,t=1}=settings;
  const model=meiosis(stage,exchange,flip);
  const old=meiosis(from,settings.prevEx??exchange,settings.prevFlip??flip);
  const mesh=new Mesh(),centers=[];
  const parts=model.parts.length>=old.parts.length?model.parts:old.parts;
  for(let part of parts) {
    const p=model.parts.find(m=>m.id===part.id)||part;
    centers.push([p,chromosome(mesh,p,from,stage,t,settings)]);
  }
  const count=Math.max(model.cells,old.cells),shells=[];
  for(let j=0;j<count;j++){
    const a=shell(from,j),b=shell(stage,j);
    const opacity=j<Math.min(model.cells,old.cells)?1:(model.cells>old.cells?t:1-t);
    shells.push({center:mix(a.center,b.center,t),radius:mix(a.radius,b.radius,t),nucleus:lerp(a.nucleus,b.nucleus,t),opacity});
  }
  if(hero)shells.splice(0,shells.length,{center:[0,0,0],radius:[1.17,1.03,.95],nucleus:0,opacity:1});
  const ext=i=>i===9?[2.88,2.12]:i>=5?[3.15,i===8?2.16:1.88]:[i===4?3.16:i===3?2.88:2.60,2.24];
  const extent=hero?[3,2.16]:ext(from).map((d,k)=>lerp(d,ext(stage)[k],t));
  return {
    mesh:mesh.done(),extent,model,shells,centers,hero,
    back(ctx,p) {
      if(hero) {
        for(let i=0;i<22;i++) {
          const x=seed(30+i)*p.width,y=seed(55+i)*p.height;
          if(Math.hypot(x-p.x,y-p.y)>p.scale*1.08)bubble(ctx,x,y,p.scale*(.016+.086*seed(i+33)),'131,127,215');
        }
      }
      for(const shell of shells)membrane(ctx,p,shell,false,hero);
      if(stage===3||stage===4||stage===7||stage===8) {
        const vertical=stage>=7;
        for(let k=0;k<shells.length;k++) {
          const cell=shells[k];if(!cell.opacity)continue;
          const center=cell.center,r=cell.radius;
          ctx.save();ctx.globalAlpha=from===stage?1:Math.min(1,t*1.15);
          if(stage===3||stage===7){
            const axis=vertical?[r[0]*.9,0,0]:[0,r[1]*.88,0];
            stroke(ctx,[p.point(sub(center,axis)),p.point(add(center,axis))],'rgba(64,73,145,.55)',1.5,[5,5]);
          }
          for(let d of [-1,1]){
            const pole=add(center,vertical?[0,d*r[1]*.84,0]:[d*r[0]*.827,0,0]);
            let origin=p.point(pole);
            for(const [piece,to] of centers){
              if(piece.idx!==k)continue;
              if(!vertical && (piece.sister===1||Math.sign(to[0]-center[0])!==d))continue;
              if(vertical && (piece.sister?-1:1)!==d)continue;
              const delta=sub(to,pole);
              for(let lane=-1;lane<=1;lane++){
                const a=vertical?[lane*.162,0,-.08]:[0,lane*.174,-.08];
                const b=add(add(pole,mul(delta,.54)),a),xy=p.point(b),dest=p.point(to);
                ctx.beginPath();ctx.moveTo(origin[0],origin[1]);ctx.quadraticCurveTo(xy[0],xy[1],dest[0],dest[1]);ctx.strokeStyle=lane?'rgba(94,87,168,.34)':'rgba(63,71,148,.5)';ctx.lineWidth=lane?1:1.5;ctx.stroke();
              }
            }
            disc(ctx,origin[0],origin[1],Math.max(2.8,p.scale*.032),'#6766a6');
            disc(ctx,origin[0]-1,origin[1]-1,Math.max(1.5,p.scale*.015),'#e3eaff');
          }
          ctx.restore();
        }
      }
    },
    fore(ctx,p) {
      for(const shell of shells)membrane(ctx,p,shell,true,hero);
    }
  };
}


function blade(u,v) {
  const envelope=Math.max(.0001,sin(Math.PI*(.83*u+.17*Math.sqrt(Math.max(0,u)))))**.79;
  const serration=1-(.013*sin(121*u+.61*v)**2)*Math.abs(v)**7;
  const x=-1.156+2.61*u+.073*(Math.abs(v)**2)*envelope;
  const y=.772*envelope*v*serration+.107*sin(PI*u)+.082*sin(4.8*u+.4)-.067;
  const z=.178*sin(PI*u)+.094*sin(5.9*u)+.157*v*v*envelope+.15*v*(u-.38)+.032*sin(31*u+3.2*v)*Math.abs(v)*envelope;
  return [x,y,z];
}
function makeLeaf(){
  const mesh=new Mesh();
  const vein=stone('#9cc462'),vein2=stone('#689e47'),deep=stone('#05714d'),lime=stone('#7bb72f'),evergreen=stone('#006541');
  mesh.grid(114,46,(u,t,i,j)=>{
    const v=2*t-1,d=.0004;
    const p=blade(u,v),N=cross(sub(blade(u+d,v),blade(u-d,v)),sub(blade(u,v+d),blade(u,v-d)));
    const n=seed(i*203+j);
    const brightness=.36+(.15+.29*u)*v+.16*cos(PI*(u-.48))+.055*Math.sin(65*u-11*Math.abs(v))+.089*(n-.5);
    const base=mix(deep,lime,clamp(brightness,0,.96));
    return [p,N,mix(base,evergreen,.19*Math.abs(v)**7)];
  });
  // 沿叶面曲率生成主、侧、三级脉；方向偏向叶尖，所有脉与叶片共同旋转。
  const run=(fn,n)=>Array.from({length:n+1},(_,i)=>fn(i/n));
  function raise(q,r) {return [q[0],q[1],q[2]+r];}
  for(let side of [-1,1]){
    const edge=run(t=>blade(t,side*.996),80);
    mesh.tube(edge,.004,'#619b3d',5);
    for(let j=0;j<11;j++){
      const start=.035+.0745*j+(side===1?.025:0);
      const width=(.963-start)*.26;
      const tr=(t,offset=0)=>{
        const u=start+width*(.74*t+.26*t*t)+offset;
        const v=side*(t*.968);
        return raise(blade(u,v),.004);
      };
      mesh.tube(run(t=>tr(t),20),t=>(1-.89*t)*(.011-.00034*j),t=>mix(vein,vein2,t),6);
      for(let k=0;k<5;k++){
        const a=.17+.127*k;
        mesh.tube(run(t=>tr(a+.126*t,.054*t),7),t=>(.0032-.002*t),vein2,4);
      }
    }
  }
  const main=run(t=>raise(blade(t,0),.014),60);
  mesh.tube(main,t=>.026-.023*t,t=>mix(stone('#b6d37f'),stone('#93b944'),t),10);
  const start=blade(0,0),stem=run(t=>poly([[-1.58,-.46,-.11],[-1.48,-.11,-.08],[-1.36,-.053,0],start],t),20);
  mesh.tube(stem,t=>.037-.008*t,'#73a748',10);
  mesh.ball(stem[0],.037,'#95ba5e',6,10);
  mesh.ball(start,.03,'#97be60',6,10);
  for(const side of [-1,1]){
    for(const v of [.22,.42,.62,.80,.931])mesh.targets.push({id:'leaf',r:.116,pts:run(t=>blade(.014+.973*t,side*v),26)});
  }
  mesh.targets.push({id:'vein',r:.118,pts:main});
  return mesh.done();
}
let leaf;
function bead(ctx,x,y,r){
  ctx.save();
  shadow(ctx,x+1.2,y+2.8,1.45*r,r,'rgba(1,55,42,.5)');
  const g=grad(ctx.createRadialGradient(x-1,y-1,0,x,y,r),[[0,'rgba(129,202,136,.18)'],[.56,'rgba(188,235,182,.35)'],[1,'rgba(19,98,63,.59)']]);
  disc(ctx,x,y,r,g);
  ctx.beginPath();ctx.arc(x,y,r*.64,.35,1.7);ctx.strokeStyle='rgba(231,255,242,.73)';ctx.lineWidth=Math.max(1,r*.22);ctx.stroke();
  disc(ctx,x-r*.3,y-r*.37,r*.25,'rgba(255,255,255,.92)');
  ctx.restore();
}
function photon(ctx,x,y,r,alpha){
  const g=grad(ctx.createRadialGradient(x,y,0,x,y,r),[[0,`rgba(255,255,220,${alpha})`],[.42,`rgba(241,250,161,${.54*alpha})`],[1,'rgba(236,255,184,0)']]);
  disc(ctx,x,y,r,g);
}
function gas(ctx,p,d,amount,phase){
  // 示意同一叶片和外界之间的净气体交换，不是气孔位置，也不是分子轨迹。
  const w=p.width,h=p.height,k=Math.min(w,h);
  if(!d)return;
  const outward=d<0, main=outward?'#9b471e':'#006554',line=outward?'rgba(178,84,35,.64)':'rgba(0,120,91,.67)';
  const dest=p.point(blade(.5,0));
  for(let side of [-1,1]){
    const arc=side===-1?[[.14,.095],[.125,.224],[.26,.245],[.32,.418]]:[[.868,.9],[.88,.747],[.696,.748],[.651,.602]];
    const way=arc.map((v,i)=>[i>1?(v[0]-.5)*w+dest[0]:v[0]*w,i>1?(v[1]-.5)*h+dest[1]:v[1]*h,0]);
    if(outward) way.reverse();
    const lines=Array.from({length:30},(_,j)=>poly(way,j/29));
    stroke(ctx,lines,'rgba(255,255,255,.86)',4);stroke(ctx,lines,line,2.3);
    const [x,y]=lines.at(-1), [x1,y1]=lines.at(-4);
    const a=Math.atan2(y-y1,x-x1),dv=clamp(k*.038,6,10);
    ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.beginPath();ctx.moveTo(2,0);ctx.lineTo(-dv,-dv*.62);ctx.lineTo(-dv,dv*.62);ctx.closePath();
    ctx.lineWidth=2.5;ctx.lineJoin='round';ctx.strokeStyle='rgba(255,255,255,.93)';ctx.stroke();
    ctx.fillStyle=main;ctx.fill();ctx.restore();
    const dots=clamp(Math.ceil(amount/4),1,4);
    for(let i=0;i<dots;i++){
      const [u,v]=poly(way,.1+.72*((phase+(i+.48)/dots)%1));
      disc(ctx,u,v,3.7,'rgba(255,255,255,.87)');disc(ctx,u,v,2.45,main);
    }
  }
}
function leafScene({light=400,hero=false,phase=0,hide=false}={}) {
  if(!leaf)leaf=makeLeaf();
  const model=photo(light),sun=Math.sqrt(model.gross/20);
  return {
    sweep:hero||hide||!model.net?null:(u)=>{phase=u/clamp(Math.ceil(Math.abs(model.net)/4),1,4);},
    mesh:leaf,extent:hero?[3.63,2.13]:[3.34,2.58],model,hero,gain:.58+.46*sun,
    back(ctx,p){
      const w=p.width,h=p.height;
      if(hero){
        photon(ctx,.72*w,.18*h,.51*w,.84);
        ctx.save();
        for(let j=0;j<13;j++){
          const x=seed(j+7)*w,y=seed(j+8)*h,r=.011*h+seed(j)*h*.042;
          bubble(ctx,x,y,r,'56,148,104');
        }
        ctx.restore();
      }
      if(sun>.01) {
        ctx.save();
        ctx.globalAlpha=sun*(hero?.72:.54);
        photon(ctx,.78*w,0,h*.93,.79);
        for(let j=0;j<6;j++){
          let left=w*(.36+j*.101);
          const g=grad(ctx.createLinearGradient(left,0,left-.45*h,.8*h),[[0,'rgba(255,255,246,.69)'],[1,'rgba(255,255,255,0)']]);
          ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(left,0);ctx.lineTo(left+h*.033,0);ctx.lineTo(left-h*.524,h*.94);ctx.lineTo(left-h*.766,h*.94);ctx.fill();
        }
        ctx.restore();
      }
      shadow(ctx,p.x-p.scale*.06,p.y+p.scale*.746,p.scale*1.25,p.scale*.185,'rgba(3,87,69,.27)');
    },
    fore(ctx,p){
      if(hero) {
        for(let [u,v,r] of [[.75,.31,.055],[.24,.28,.043],[.61,-.67,.085],[.65,-.51,.024],[.215,-.57,.069],[.58,.49,.021],[.39,.71,.057],[.43,.63,.019]]){
          const q=p.point(blade(u,v));bead(ctx,q[0],q[1],r*p.scale);
        }
      } else if(!hide)gas(ctx,p,Math.sign(model.net),Math.abs(model.net),phase);
    }
  };
}
root.BioScenes={cellScene,leafScene,blade,pose};
})(globalThis);
