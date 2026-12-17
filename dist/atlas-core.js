/* 知微 · 组织到系统。所有结构由参数网格构成，热点随相机投影。 */
(function(root){
'use strict';
const {Mesh,PI,tau,cos,sin}=root.ZWStudio;
const pal={ink:'#344f62',blue:'#3784bf',sky:'#74c8df',cyan:'#24a4a0',teal:'#208977',mint:'#80ceb1',green:'#59a856',leaf:'#337e54',lime:'#b5ce63',amber:'#eca649',gold:'#ffd36a',coral:'#cf6959',pink:'#e397a2',plum:'#8863aa',violet:'#a18bd1',snow:'#e4efec',stone:'#a2afb7',soil:'#9a664f',sand:'#d9bc84',water:'#509ccc',navy:'#355571',red:'#ba4d62'};
const point=(a,b,t)=>a.map((x,i)=>x*(1-t)+b[i]*t);
const arc=(fn,n=24)=>Array.from({length:n+1},(_,i)=>fn(i/n));
const courses=new Map();
function declare(id,condition,draw){if(courses.has(id))throw Error('重复模型 '+id);courses.set(id,{condition,draw});}
function scene(id,k=0,b=false,opt={}){
 const fn=courses.get(id);if(!fn)throw Error('缺少模型 '+id);
 const mesh=new Mesh(), pins=[], notes=[], labels=[], C=c=>pal[c]||c;
 const ball=(p,r,c,d=8)=>mesh.ball(p,r,C(c),d,Math.max(10,d+5));
 const line=(p,r,c,n=8)=>mesh.tube(p,r,C(c),n);
 const tube=(a,b,r,c)=>line([a,b],r,c);
 const ring=(p,rx,ry,c,r=.026,plane='xy',start=0,end=tau)=>line(arc(t=>{const a=start+(end-start)*t;return [p[0]+rx*cos(a),p[1]+(plane==='xz'?0:ry*sin(a)),p[2]+(plane==='xz'?ry*sin(a):0)];},38),r,c);
 const tor=(p,a,b,c,r,plane)=>ring(p,a,b,c,r,plane);
 const arrow=(a,b,c,r=.032)=>{const v=b.map((x,i)=>x-a[i]),l=Math.hypot(...v);if(l<.02)return;const h=Math.min(l*.33,Math.max(.09,3.8*r)),q=point(a,b,1-h/l);tube(a,q,r,c);mesh.tube([q,b],t=>Math.max(.002,(1-t)*r*2.75),C(c),11);};
 const dots=(a,b,n,color,r=.06)=>{for(let i=0;i<n;i++)ball(point(a,b,(i+.5)/n),r,color,6);};
 const pin=(p,title,detail,r=.16)=>{const n=pins.length+1;const hit={id:'pin'+n,pts:[p],r,n,title,detail};mesh.targets.push(hit);pins.push(hit);return n;};
 const note=(label,value)=>notes.push({label,value});
 const shell=(p,axes,c,options={})=>{const [x,y,z]=p,[a,b,d]=axes;const st=options.start??.10,ed=options.end??.91;mesh.grid(14,27,(i,j)=>{const th=PI*(st+(ed-st)*i),u=(j*.74+.15)*tau;let nx=sin(th)*cos(u),ny=cos(th),nz=sin(th)*sin(u);return [[x+nx*a,y+ny*b,z+nz*d],[nx/a,ny/b,nz/d],C(c)]});};
 const cube=(p,s,c)=>{const [x,y,z]=p,[a,b,d]=s;for(let n=0;n<3;n++)for(const sign of [-1,1]) mesh.grid(1,1,(i,j)=>{const u=[0,0,0],v=[0,0,0];v[n]=sign;u[n]=sign;u[(n+1)%3]=2*i-1;u[(n+2)%3]=2*j-1;return [[x+u[0]*a,y+u[1]*b,z+u[2]*d],v,C(c)]});};
 const bead=(p,r=.055,col='amber')=>ball(p,r,col,6);
 const chain=(ps,col,r=.033)=>{line(ps,r,col);ps.forEach((p,i)=>ball(p,r*1.72,col,5));};
 const spindle=(p)=>{ball(p,.055,'amber');for(let i=0;i<5;i++)tube(p,[p[0]+.09*cos(tau*i/5),p[1]+.09*sin(tau*i/5),p[2]],.009,'amber');};
 const chr=(x,y,z,color,len=.22,dup=true,angle=0)=>{let pts=(sign)=>[-1,0,1].map((v)=>[x+sin(angle)*v*len+sign*.10*Math.abs(v),y+cos(angle)*v*len,z+sign*.014]);if(dup){line(pts(-1),.038,color);line(pts(1),.038,color);}else{line([[x-.045,y-len,z],[x,y,z+.02],[x+.06,y+len,z]],.043,color);}ball([x,y,z+.025],.049,'gold',5);};
 const label=(p,text)=>labels.push({p,text});
 const g={label,ball,line,tube,ring,tor,arrow,dots,pin,note,bead,shell,cube,chain,spindle,chr,arc,C,b,k,detail:!opt.thumb};
 fn.draw(g,k,b);
 if(!notes.length||!pins.length) throw Error('模型缺少可读标记');
 const out={mesh:mesh.done(),extent:[3.85,2.19],pins,notes,condition:fn.condition[Number(b)],gain:1};
 if(!opt.thumb)out.fore=(ctx,p)=>{
   out.pinPixels=[]; if(opt.hide)return;
   ctx.font='bold 16px system-ui,sans-serif';ctx.fillStyle='#213f54';ctx.textAlign='center';ctx.textBaseline='middle';
   for(const item of labels){const [x,y]=p.point(item.p);ctx.fillText(item.text,x,y);}
   // 圆圈编号与 HTML 图例对应；固定屏幕半径，缩放和旋转时仍可辨识。
   ctx.font='bold '+(p.width<420?'13':'15')+'px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
   const occupied=[],anchors=pins.map(h=>p.point(h.pts[0]));
   for(const h of pins){let [x,y]=anchors[h.n-1],end=[x,y]; const rr=p.width<420?10:12;
     const tries=[[15,-20],[-15,-20],[19,17],[-19,17],[0,-32],[30,0],[-30,0],[0,32],[34,-25],[-34,-25],[34,25],[-34,25],[0,-48],[0,48]];
     let best=-Infinity,px,py;for(let i=0;i<tries.length;i++){const d=tries[i],cx=Math.max(rr+2,Math.min(p.width-rr-2,x+d[0])),cy=Math.max(rr+2,Math.min(p.height-rr-2,y+d[1]));
       const hitA=anchors.some(q=>Math.hypot(q[0]-cx,q[1]-cy)<=rr+3),hitP=occupied.some(q=>Math.hypot(q[0]-cx,q[1]-cy)<2*rr+3),score=-(hitA?2000:0)-(hitP?4000:0)-i;
       if(score>best){best=score;px=cx;py=cy;}}
     occupied.push([px,py]);out.pinPixels.push([px,py,rr,h]);
     ctx.beginPath();ctx.moveTo(...end);ctx.lineTo(px,py);ctx.strokeStyle='#324c5f';ctx.lineWidth=1.2;ctx.stroke();
     ctx.beginPath();ctx.arc(px,py,rr,0,tau);ctx.fillStyle='#fff';ctx.fill();ctx.strokeStyle='#365a64';ctx.lineWidth=1.4;ctx.stroke();
     ctx.fillStyle='#173d48';ctx.fillText(String(h.n),px,py+.65);
   }
 };
 return out;
}
root.Atlas3D={declare,courses,scene,arc,pal};
})(globalThis);
