/* 知微 | 一个只为这两类示意模型编写的小型正交三维绘制器。
   WebGL 与 Canvas 像素栅格器共用顶点、法向量、三角形和投影。无纹理下载，无第三方引擎。 */
(function(root) {
 'use strict';
 const {clamp}=root.BioModels;
 const PI=Math.PI, tau=2*PI, cos=Math.cos, sin=Math.sin, sqrt=Math.sqrt;
 const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
 const mul=(a,n)=>[a[0]*n,a[1]*n,a[2]*n];
 const mix=(a,b,t)=>add(mul(a,1-t),mul(b,t));
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const unit=a=>{const l=sqrt(a[0]**2+a[1]**2+a[2]**2)||1;return mul(a,1/l)};
 const stone=h=>[parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255];
 const rgb=c=>typeof c==='string'?stone(c):c;
 const color=(c,f=1)=>'rgba('+c.map(n=>Math.round(n*255)).join(',')+','+f+')';
 const poly=(p,t)=>{const a=(1-t);return add(add(mul(p[0],a*a*a),mul(p[1],3*a*a*t)),add(mul(p[2],3*a*t*t),mul(p[3],t*t*t)))};
 class Mesh {
   constructor() { this.v=[]; this.i=[]; this.targets=[]; }
   vertex(p,n,c) { this.v.push(...p,...n,...c); }
   triangles(start,m,n) {
     for(let i=0;i<m;i++) for(let j=0;j<n;j++) {
       const k=start+i*(n+1)+j;this.i.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1);
     }
   }
   grid(m,n,fn) {
     const start=this.v.length/9;
     for(let i=0;i<=m;i++)for(let j=0;j<=n;j++) {
       let [p,norm,c]=fn(i/m,j/n,i,j); this.vertex(p,unit(norm),rgb(c));
     }
     this.triangles(start,m,n);
   }
   ball(center,axes,c,r=9,h=14) {
     const [x,y,z]=typeof axes==='number'?[axes,axes,axes]:axes,k=rgb(c);
     this.grid(r,h,(u,w)=>{
       const a=u*PI,b=w*tau,p=sin(a)*cos(b),q=cos(a),s=sin(a)*sin(b);
       return [add(center,[p*x,q*y,s*z]),[p/x,q/y,s/z],k];
     });
   }
   tube(points,r,c,n=10) {
     const start=this.v.length/9, m=points.length-1, radius=typeof r==='function'?r:()=>r, paint=typeof c==='function'?c:()=>c;
     for(let i=0;i<=m;i++) {
       const dir=unit(sub(points[Math.min(i+1,m)],points[Math.max(0,i-1)])),
             a=unit(cross(dir,Math.abs(dir[2])>.93?[0,1,0]:[0,0,1])), b=unit(cross(dir,a));
       const rr=radius(i/m),col=rgb(paint(i/m));
       for(let j=0;j<=n;j++) {
         const s=tau*j/n,N=add(mul(a,cos(s)),mul(b,sin(s)));
         this.vertex(add(points[i],mul(N,rr)),N,col);
       }
     }
     this.triangles(start,m,n);
   }
   done(){
     if(this.v.length/9>65535) throw new Error('超过单个模型的顶点上限');
     this.v=new Float32Array(this.v); this.i=new Uint16Array(this.i); return this;
   }
 }
 function rotation(yaw,pitch,roll=0) {
   const cy=cos(yaw),sy=sin(yaw),cp=cos(pitch),sp=sin(pitch),cr=cos(roll),sr=sin(roll);
   return [cr*cy-sr*sp*sy,-sr*cp,cr*sy+sr*sp*cy,sr*cy+cr*sp*sy,cr*cp,sr*sy-cr*sp*cy,-cp*sy,sp,cp*cy];
 }
 const turn=(t,p)=>[t[0]*p[0]+t[1]*p[1]+t[2]*p[2],t[3]*p[0]+t[4]*p[1]+t[5]*p[2],t[6]*p[0]+t[7]*p[1]+t[8]*p[2]];
 function project(w,h,scene,state) {
   const {yaw,pitch,roll,zoom,ox,oy}=state,M=rotation(yaw,pitch,roll);
   const scale=Math.min(w/scene.extent[0],h/scene.extent[1])*zoom, x=w*(0.5+ox), y=h*(0.5+oy);
   const point=p=>{const r=turn(M,p);return [x+r[0]*scale,y-r[1]*scale,r[2]]};
   // 经正交投影的椭球二维协方差；膜、投影和拾取都读取同一视角。
   const oval=(p,a)=>{
     const [cx,cy]=point(p),[u,v,r]=a;
     const xx=(u*M[0])**2+(v*M[1])**2+(r*M[2])**2;
     const yy=(u*M[3])**2+(v*M[4])**2+(r*M[5])**2;
     const xy=-(u*u*M[0]*M[3]+v*v*M[1]*M[4]+r*r*M[2]*M[5]);
     const disc=sqrt((xx-yy)**2+4*xy**2);
     return [cx,cy,scale*sqrt((xx+yy+disc)*.5),scale*sqrt(Math.max(0,(xx+yy-disc)*.5)),.5*Math.atan2(2*xy,xx-yy)];
   };
   return {width:w,height:h,scale,x,y,point,oval,matrix:M};
 }

 // 所有光照在观察空间计算，主光来自画面左上，边缘补光使投影屏上仍能辨别圆度。
 const vert=`
   attribute vec3 p; attribute vec3 n; attribute vec3 c;
   uniform vec3 r0; uniform vec3 r1; uniform vec3 r2;
   uniform vec4 tr; uniform float gain;
   varying vec3 ink;
   vec3 turn(vec3 v){return vec3(dot(v,r0),dot(v,r1),dot(v,r2));}
   void main(){
     vec3 v=turn(p);
     gl_Position=vec4(tr.xy+v.xy*tr.zw,-v.z*.26,1.);
     vec3 N=turn(n); if(N.z<0.)N=-N;
     float d=max(dot(N,vec3(-.45,.6,.66144)),0.);
     float h=pow(max(dot(N,vec3(-.243,.327,.913)),0.),26.);
     float r=pow(1.-clamp(N.z,0.,1.),2.);
     ink=gain*(c*(.654+.458*d)+vec3(.142,.151,.169)*h+vec3(.06,.098,.103)*r);
   }`;
 const frag='precision mediump float; varying vec3 ink; void main(){gl_FragColor=vec4(ink,1.0);}';
 class GL {
   constructor(canvas){
     const g=this.g=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,preserveDrawingBuffer:false,premultipliedAlpha:true});
     if(!g) throw new Error('WebGL unavailable');
     function shader(kind,source){
       const s=g.createShader(kind);g.shaderSource(s,source);g.compileShader(s);
       if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(s));return s;
     }
     const pg=this.program=g.createProgram();
     g.attachShader(pg,shader(g.VERTEX_SHADER,vert));g.attachShader(pg,shader(g.FRAGMENT_SHADER,frag));g.linkProgram(pg);
     if(!g.getProgramParameter(pg,g.LINK_STATUS))throw new Error(g.getProgramInfoLog(pg));
     g.useProgram(pg);
     this.uniforms=['r0','r1','r2','tr','gain'].map(k=>g.getUniformLocation(pg,k));
     this.vertices=g.createBuffer();this.indices=g.createBuffer();
     g.bindBuffer(g.ARRAY_BUFFER,this.vertices);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,this.indices);
     for(let [j,name] of ['p','n','c'].entries()) {
       let id=g.getAttribLocation(pg,name);g.enableVertexAttribArray(id);g.vertexAttribPointer(id,3,g.FLOAT,false,36,12*j);
     }
     g.clearColor(0,0,0,0);g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);
   }
   draw(mesh,proj,gain){
     const g=this.g,u=this.uniforms;
     if(g.isContextLost()) throw new Error('WebGL context lost');
     g.viewport(0,0,g.drawingBufferWidth,g.drawingBufferHeight);
     g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
     if(mesh!==this.last){this.last=mesh;g.bufferData(g.ARRAY_BUFFER,mesh.v,g.DYNAMIC_DRAW);g.bufferData(g.ELEMENT_ARRAY_BUFFER,mesh.i,g.DYNAMIC_DRAW);}
     for(let j=0;j<3;j++)g.uniform3fv(u[j],proj.matrix.slice(j*3,j*3+3));
     g.uniform4f(u[3],2*proj.x/proj.width-1,1-2*proj.y/proj.height,2*proj.scale/proj.width,2*proj.scale/proj.height);g.uniform1f(u[4],gain);
     g.drawElements(g.TRIANGLES,mesh.i.length,g.UNSIGNED_SHORT,0);
   }
   destroy(){const g=this.g;g.deleteBuffer(this.vertices);g.deleteBuffer(this.indices);g.deleteProgram(this.program);}
 }

 // 无 WebGL 时，仍按真实深度把同一批三角面写入 2D 画布，而不是换一张不可操作的图。
 class Software {
   constructor(canvas){this.ctx=canvas.getContext('2d');}
   draw(mesh,proj,gain){
     const ctx=this.ctx,w=ctx.canvas.width,h=ctx.canvas.height;
     if(!this.img||this.img.width!==w||this.img.height!==h){this.img=ctx.createImageData(w,h);this.z=new Float32Array(w*h);}
     const out=this.img.data,depth=this.z;
     out.fill(0);depth.fill(-1000);
     const a=mesh.v,idx=mesh.i, M=proj.matrix, scale=proj.scale*w/proj.width,ox=proj.x*w/proj.width,oy=proj.y*h/proj.height;
     const L=a.length/9, f=255*gain;
     if(!this.q||this.q.length<L*6)this.q=new Float32Array(L*6);
     const q=this.q;
     for(let i=0,j=0;i<a.length;i+=9,j+=6) {
       let x=a[i],y=a[i+1],z=a[i+2];
       q[j]=ox+scale*(x*M[0]+y*M[1]+z*M[2]);q[j+1]=oy-scale*(x*M[3]+y*M[4]+z*M[5]);q[j+2]=x*M[6]+y*M[7]+z*M[8];
       x=a[i+3];y=a[i+4];z=a[i+5];
       let nx=x*M[0]+y*M[1]+z*M[2],ny=x*M[3]+y*M[4]+z*M[5],nz=x*M[6]+y*M[7]+z*M[8];
       if(nz<0){nx=-nx;ny=-ny;nz=-nz;}
       const d=.654+.458*Math.max(0,-.45*nx+.6*ny+.66144*nz),spec=Math.max(0,-.243*nx+.327*ny+.913*nz)**26,edge=(1-nz)**2;
       q[j+3]=f*(a[i+6]*d+.142*spec+.06*edge);q[j+4]=f*(a[i+7]*d+.151*spec+.098*edge);q[j+5]=f*(a[i+8]*d+.169*spec+.103*edge);
     }
     for(let i=0;i<idx.length;i+=3) {
       const a=idx[i]*6,b=idx[i+1]*6,c=idx[i+2]*6,ax=q[a],ay=q[a+1],bx=q[b],by=q[b+1],cx=q[c],cy=q[c+1];
       const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)-.5));
       const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(h-1,Math.floor(Math.max(ay,by,cy)-.5));
       if(x1<x0||y1<y0)continue;
       const det=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(Math.abs(det)<1e-7)continue;
       const du=(cy-ay)/det,dv=(ay-by)/det,jy=(ax-cx)/det,ky=(bx-ax)/det;
       for(let y=y0;y<=y1;y++) {
         let u=(x0+.5-ax)*du+(y+.5-ay)*jy,v=(x0+.5-ax)*dv+(y+.5-ay)*ky;
         for(let x=x0,k=y*w+x;x<=x1;x++,k++,u+=du,v+=dv){
           if(u<-.00001||v<-.00001||u+v>1.00001)continue;
           const t=1-u-v,z=t*q[a+2]+u*q[b+2]+v*q[c+2];
           if(z<depth[k])continue;
           depth[k]=z;
           const b0=4*k;out[b0]=t*q[a+3]+u*q[b+3]+v*q[c+3];out[b0+1]=t*q[a+4]+u*q[b+4]+v*q[c+4];out[b0+2]=t*q[a+5]+u*q[b+5]+v*q[c+5];out[b0+3]=255;
         }
       }
     }
     ctx.putImageData(this.img,0,0);
   }
   destroy(){this.img=this.z=this.q=null;}
 }


 const canvas=cls=>{const n=document.createElement('canvas'); n.className=cls;n.setAttribute('aria-hidden','true');return n;};
 const defaults={yaw:0,pitch:0,roll:0,zoom:1,ox:0,oy:0};
 class Viewer {
   constructor(el,scene,opts={}){
     this.el=el; this.opts=opts; this.start={...defaults,...opts.view};this.state={...this.start};
     this.scene=scene; this.bg=canvas('layer-back');this.mid=canvas('layer-volume');this.front=canvas('layer-ink');
     el.replaceChildren(this.bg,this.mid,this.front);
     this.listeners=new AbortController();
     this.reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
     try{
       if(opts.soft||new URLSearchParams(location.search).get('render')==='canvas')throw new Error('Canvas');
       this.renderer=new GL(this.mid);
       this.mid.addEventListener('webglcontextlost',e=>{e.preventDefault();this.fallback();this.schedule();},{signal:this.listeners.signal});
       el.dataset.engine='webgl';
     }catch(_){this.fallback();}
     this.pointers=new Map();this.frame=0;this.dead=false;
     if(!opts.static)this.bind();
     if('ResizeObserver' in window){this.observer=new ResizeObserver(()=>this.schedule()); this.observer.observe(this.el);}
     else window.addEventListener('resize',()=>this.schedule(),{signal:this.listeners.signal});
     this.draw();
   }
   fallback(){
     if(this.dead||this.renderer instanceof Software)return;
     this.renderer?.destroy();
     const next=canvas('layer-volume');this.mid.replaceWith(next);this.mid=next;this.renderer=new Software(next);this.el.dataset.engine='canvas';
   }
   schedule(){
     if(!this.dead&&!this.frame)this.frame=requestAnimationFrame(()=>{this.frame=0;this.draw();});
   }
   draw(){
     if(this.dead)return;
     const el=this.el,w=el.clientWidth,h=el.clientHeight;
     if(w<3||h<3)return;
     const cheap=!!(this.moving||this.pointers.size);
     const max=this.opts.static?1.65:cheap?1.2:1.8;
     const scale=Math.min(max, Math.max(cheap?1.2:1.55,devicePixelRatio||1),Math.sqrt((cheap?460000:1300000)/(w*h)));
     const p=this.proj=project(w,h,this.scene,this.state);
     const draw2=(c,layer)=>{
       const width=Math.ceil(w*scale),height=Math.ceil(h*scale);
       if(c.width!==width||c.height!==height){c.width=width;c.height=height}
       const ctx=c.getContext('2d');ctx.setTransform(width/w,0,0,height/h,0,0);ctx.clearRect(0,0,w,h);
       if(layer){ctx.save();layer(ctx,p,this.scene);ctx.restore();}
     };
     draw2(this.bg,this.scene.back);
     const drawLayer=()=>{
       const dolly=this.renderer instanceof Software&&cheap?.85:1;
       const width=Math.ceil(w*scale*dolly),height=Math.ceil(h*scale*dolly);
       if(this.mid.width!==width||this.mid.height!==height){this.mid.width=width;this.mid.height=height;}
       this.renderer.draw(this.scene.mesh,p,this.scene.gain??1);
     };
     try{drawLayer();}catch(error){if(this.renderer instanceof Software)throw error;this.fallback();drawLayer();}
     this.paintFront=()=>draw2(this.front,this.scene.fore);
     this.paintFront();
   }
   set(scene){this.stop();this.scene=scene;this.draw()}
   stop(){
     if(this.motionId)cancelAnimationFrame(this.motionId);
     if(this.sweepId)cancelAnimationFrame(this.sweepId);
     this.motionId=this.sweepId=0;this.moving=false;
   }
   // 仅在主动改变条件时提示一次 CO₂ 净交换方向；不重绘网格，不循环。
   pulse(){
     if(this.dead||!this.scene.sweep||this.reduced?.matches||document.hidden)return;
     if(this.sweepId)cancelAnimationFrame(this.sweepId);
     const scene=this.scene,start=performance.now();
     const frame=now=>{
       if(this.dead||this.scene!==scene)return;
       const u=document.hidden||this.reduced?.matches?1:clamp((now-start)/1390,0,1);
       scene.sweep(u);this.paintFront?.();
       this.sweepId=u<1?requestAnimationFrame(frame):0;
     };
     this.sweepId=requestAnimationFrame(frame);
   }
   animate(plan,ms=580,end){
     this.stop();
     if(this.reduced?.matches||document.hidden){this.set(plan(1));end?.();return;}
     let start=performance.now(),last=-Infinity;this.moving=true;
     const frame=now=>{
       if(this.dead)return;
       const t=clamp((now-start)/ms,0,1);
       if(now-last>25||t===1){
         this.scene=plan(t*t*(3-2*t));this.moving=t<1;this.draw();last=now;
       }
       if(t<1)this.motionId=requestAnimationFrame(frame);
       else{this.motionId=0;end?.();}
     };
     this.motionId=requestAnimationFrame(frame);
   }
   reset(){this.state={...this.start};this.schedule();}
   zoom(x){this.state.zoom=clamp(this.state.zoom*x,.72,2.3);
     if(this.state.zoom<=1){this.state.ox=this.start.ox;this.state.oy=this.start.oy;}this.schedule();}
   rotate(dx,dy){
     const s=this.state;
     s.yaw=clamp(s.yaw+dx,-(this.opts.maxYaw??Math.PI),(this.opts.maxYaw??Math.PI));
     s.pitch=clamp(s.pitch+dy,-1.18,1.18);this.schedule();
   }
   hit(x,y) {
     if(!this.proj || !this.opts.pick)return;
     const marked=(this.scene.pinPixels||[]).find(([u,v,r])=>Math.hypot(x-u,y-v)<=r+3);if(marked){this.opts.pick(marked[3]);return;}
     const p=this.proj;let target=null, best=-Infinity;
     for (const m of this.scene.mesh.targets) {
       for (const pos of m.pts) {
         const [u,v,z]=p.point(pos),dist=Math.hypot(x-u,y-v),r=Math.max(15,m.r*p.scale);
         if(dist<=r&&z*2-dist/r>best){best=z*2-dist/r;target=m;}
       }
     }
     this.opts.pick(target);
   }
   bind(){
     const el=this.el,on=(evt,fn,extra={})=>el.addEventListener(evt,fn,{...extra,signal:this.listeners.signal});
     const ptr=this.pointers,dist=()=>{const [a,b]=[...ptr.values()];return Math.hypot(a.x-b.x,a.y-b.y)||1};
     on('pointerdown',e=>{
       if(e.button!==0&&e.button!==2)return;
       const x=e.clientX,y=e.clientY;
       if(ptr.size===0){this.anchor=[x,y];this.moved=false;this.opts.interact?.();}
       else this.moved=true;
       try{el.setPointerCapture(e.pointerId)}catch(_){}
       ptr.set(e.pointerId,{x,y});el.classList.add('dragging');
     });
     on('pointermove',e=>{
       if(!ptr.has(e.pointerId))return;
       const last=ptr.get(e.pointerId),x=e.clientX,y=e.clientY;
       const prev=ptr.size===2?dist():1;
       ptr.set(e.pointerId,{x,y});
       if(ptr.size===2){this.zoom(dist()/prev);return}
       if(ptr.size>2)return;
       if(Math.hypot(x-this.anchor[0],y-this.anchor[1])>4)this.moved=true;
       const s=this.state;
       if(!this.moved)return;
       if(e.shiftKey||e.buttons===2){
         s.ox=clamp(s.ox+(x-last.x)/el.clientWidth,-.36,.36);s.oy=clamp(s.oy+(y-last.y)/el.clientHeight,-.36,.36);this.schedule();
       } else this.rotate((x-last.x)*.009,(y-last.y)*.008);
     });
     const done=e=>{
       if(!ptr.has(e.pointerId))return;
       ptr.delete(e.pointerId);if(ptr.size)return;
       el.classList.remove('dragging');this.schedule();
       if(e.type==='pointerup'&&!this.moved&&e.button===0){
         const b=el.getBoundingClientRect();this.hit((e.clientX-b.left)/b.width*el.clientWidth,(e.clientY-b.top)/b.height*el.clientHeight);
       }
     };
     for (const name of ['pointerup','pointercancel','lostpointercapture'])on(name,done);
     on('contextmenu',e=>e.preventDefault());
     on('wheel',e=>{if(e.ctrlKey||e.metaKey)return;e.preventDefault();this.opts.interact?.();this.zoom(Math.exp(-e.deltaY*.0015));},{passive:false});
     on('keydown',e=>{
       const key=e.key.toLowerCase(),commands={
         a:()=>this.rotate(-.16,0),d:()=>this.rotate(.16,0),w:()=>this.rotate(0,-.16),s:()=>this.rotate(0,.16),
         '+':()=>this.zoom(1.15),'=':()=>this.zoom(1.15),'-':()=>this.zoom(1/1.15),home:()=>this.reset()
       };
       if(commands[key]&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();e.stopPropagation();this.opts.interact?.();commands[key]();}
     });
   }
   destroy(){
     this.dead=true;this.stop();this.observer?.disconnect();
     this.listeners.abort();if(this.frame)cancelAnimationFrame(this.frame);
     this.renderer.destroy();
     if (this.renderer.g) { const g=this.renderer.g;g.getExtension('WEBGL_lose_context')?.loseContext(); }
     this.el.replaceChildren();this.scene=null;this.renderer=null;this.paintFront=null;
   }
 }
 root.ZWStudio={Mesh,Viewer,Software,project,unit,sub,add,mul,mix,cross,stone,color,poly,PI,tau,cos,sin};
})(globalThis);
