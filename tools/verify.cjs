#!/usr/bin/env node
/* 使用 Node 内置模块检查本地 URL、课程数据、几何、数值和软件像素；不替代浏览器验收。 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL}=require('node:url');
const crypto = require('node:crypto');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const folder = path.resolve(process.argv[2] || path.join(__dirname,'..','dist'));
const entry = pathToFileURL(path.join(folder,'index.html'));
const read = p=>fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n');
const get = name=>read(new URL(name,entry));
const hash = str=>crypto.createHash('sha256').update(str).digest('base64');
const stats = {files:0, states:0, transitions:0, light:0, day:0, scenes:0, surfaces:0, quizzes:0, checks:0};
function check(expr,msg){stats.checks++;assert.ok(expr,msg);}
function approx(x,y,eps=1e-8){check(Math.abs(x-y)<eps,x+' ≠ '+y);}
function eq(x,y,what){check(JSON.stringify(x)===JSON.stringify(y),what);}
const html=read(entry);
const list=[...html.matchAll(/<script src="([^"]+)" defer><\/script>/g)].map(m=>m[1]);
eq(list,['model.js', 'course.js', 'studio.js', 'illustrations.js', 'atlas-core.js', 'atlas-life.js', 'atlas-cell.js', 'atlas-system.js', 'atlas-covers.js', 'atlas-data.js', 'classroom.js'],'经典脚本顺序');
for(const [,asset] of html.matchAll(/\b(?:src|href)="([^"]+)"/g)){
  const ref=new URL(asset,entry);
  check(ref.protocol==='file:'&&ref.href.startsWith(new URL('.',entry).href),'不应访问外部资源：'+asset);
  check(fs.statSync(ref).isFile()&&get(asset).length>0,'空资源：'+asset);
  stats.files++;
}
check(!/\b(?:url\s*\(|@import\b)/i.test(get('biology.css')),'CSS 未完全内嵌');
check(!/type=["']module|<base\b/i.test(html),'file URL 不应依赖模块加载器或 base');
const ctx=vm.createContext(Object.create(null),{codeGeneration:{strings:false,wasm:false}});
for(const n of list){
  const s=get(n);
  check(!/\b(?:fetch|import|sendBeacon|WebSocket|EventSource|XMLHttpRequest|eval)\s*\(/.test(s),'发现未审阅的外部调用：'+n);
  const script=new vm.Script(s,{filename:new URL(n,entry).href});
  // 视图外壳只做语法检查；纯数据与几何使用文件里的原始代码执行。
  if(n!=='classroom.js')script.runInContext(ctx,{timeout:4000});
}
if(process.argv[3]){
  const one=read(pathToFileURL(path.resolve(process.argv[3])));
  const parts=[...one.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
  const icon='data:image/svg+xml;base64,'+fs.readFileSync(new URL('mark.svg',entry)).toString('base64');
  check(one.includes("<style>\n"+get('biology.css')+"</style>"),'单页 CSS 内容不一致');
  check(one.includes("default-src 'none'")&&one.includes("connect-src 'none'"),'单页未禁止联网加载');
  check(parts.length===list.length&&!/<script\s+src=|<link rel="stylesheet"|<img\s+src="(?!data:)/i.test(one),'单页缺少脚本或仍有外部加载');
  check(one.indexOf('<script>')>one.indexOf('<dialog id="sheet"'),'脚本早于挂载点');
  parts.forEach((s,i)=>{
    const src='\n'+get(list[i]).replaceAll('src="mark.svg"','src="'+icon+'"');
    check(s===src,'内联与原版不一致：'+list[i]);
    check(one.includes("'sha256-"+hash(s)+"'"),'内联哈希不一致：'+list[i]);
    new vm.Script(s,{filename:'inline:'+list[i]});
  });
}
const {meiosis,photo,carbonDay,setLight}=ctx.BioModels;
const {lessons,exploration,register}=ctx.BioCourse;
const {cellScene,leafScene}=ctx.BioScenes;
const {Software,project}=ctx.ZWStudio;
const expected = [[4,4,0,1],[4,8,8,1],[4,8,8,1],[4,8,8,1],[4,8,8,1],
                  [2,4,4,2],[2,4,4,2],[2,4,4,2],[4,4,0,2],[2,2,0,4]];
const leaf=lessons.find(c=>c.id==='light'),cell=lessons.find(c=>c.id==='meiosis');
check(leaf&&cell,'两节基础课必须可用');
eq(leaf.quiz.map(q=>q.ok),[2,0,1,2],'光合迁移题键值');
eq(cell.quiz.map(q=>q.ok),[1,0,2,1],'减数分裂迁移题键值');
for(const c of lessons)for(const q of c.quiz){
  check(c.steps[q.step]&&q.a[q.ok]&&q.why.length>9,'回看题或解析缺失');
  stats.quizzes++;
}
function mesh(scene){
  const {v,i}=scene.mesh;
  check(v.length>100&&v.length%9===0&&v.every(Number.isFinite),'顶点、法线、颜色或精度异常');
  check(i.length%3===0&&i.every(ix=>ix<v.length/9),'网格索引越界');
  stats.scenes++;
}
function raster(scene){
  const width=260,height=164,canvas={width,height};let pixels;
  const software=new Software({getContext:()=>({
    canvas,createImageData:(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}),
    putImageData:img=>{pixels=img.data;}
  })});
  const projection=project(width,height,scene,{yaw:-.09,pitch:.08,roll:0,zoom:1,ox:0,oy:0});
  software.draw(scene.mesh,projection,scene.gain??1);
  let active=0;
  for(let i=3;i<pixels.length;i+=4)if(pixels[i])active++;
  check(active>140&&active<width*height*.96,'软件回退为空或覆盖异常');
  software.destroy();stats.surfaces++;
}
for(let k=0;k<10;k++){
  const basic=cellScene({stage:k});mesh(basic);raster(basic);
  for(const exchange of [false,true])for(const flip of [false,true]){
    const m=meiosis(k,exchange,flip),scene=cellScene({stage:k,exchange,flip});
    eq([m.chr,m.dna,m.sis,m.cells],expected[k],'减数计数错误：'+k);
    check(m.parts.length===(k===0?4:8)&&new Set(m.parts.map(p=>p.id)).size===m.parts.length,'DNA 标识错误');
    check(m.parts.filter(p=>p.crossed).length===(exchange&&k>=2?2:0),'交换应只影响两条非姐妹染色单体');
    for(const unit of m.units){
      eq([unit.chr,unit.dna,unit.sis],[m.chr,m.dna,m.sis],'各细胞计数应一致');
      if(k>=5)for(let pair of [0,1]){
        const sides=new Set(unit.parts.filter(p=>p.pair===pair).map(p=>p.parent));
        check(sides.size===1,'同源染色体尚未分离');
      }
    }
    if(k===9){
      const keys=m.units.map(u=>u.parts.map(p=>[p.parent,p.tipParent].join('/')).join(' '));
      check(new Set(keys).size===(exchange?4:2),'最终标记组合数量错误');
    }
    mesh(scene);
    check(scene.shells.length===m.cells&&scene.mesh.targets.length===m.parts.length,'模型数量与数据不同');
    if(k===8)for(const target of scene.mesh.targets){
      const center=scene.centers.find(([p])=>p.id===target.piece.id)[1];
      const sign=target.piece.sister?-1:1;
      for(const pt of [target.pts[0],target.pts.at(-1)])check(sign*(center[1]-pt[1])>.01,'着丝粒应领先双臂');
    }
    if(k===2&&exchange)for(const target of scene.mesh.targets.filter(t=>t.piece.crossed)){
      check(Math.sign(target.pts.at(-1)[0])===(target.piece.parent?-1:1),'交换末端未跨过接触区');
    }
    stats.states++;
  }
  if(k>0)for(let t of [.05,.25,.50,.75,.95]){
    for(const [from,stage] of [[k-1,k],[k,k-1]]){
      mesh(cellScene({stage,from,t,exchange:true,flip:true,quick:true}));stats.transitions++;
    }
  }
}
for(const x of [0,20,40,1200]){
  const scene=leafScene({light:x});mesh(scene);raster(scene);
  check(Boolean(scene.sweep)===(x!==40),'补偿点不应有净方向动画');
}
for(const x of [-50,17,40,43,2000])check(setLight(x)===Math.max(0,Math.min(1600,5*Math.round(x/5))),'光强步长');
for(let x=0;x<=1600;x+=5){
  const m=photo(x),g=20*(1-Math.exp(Math.log(.9)*x/40));
  approx(m.gross,g);approx(m.net,g-2);approx(m.resp,2);
  check(Math.sign(m.net)===Math.sign(x-40),'补偿点两侧方向错误');stats.light++;
  for(let h=0;h<=24;h++){
    const b=carbonDay(x,h);
    approx(b.day,m.net*h*3.6);approx(b.night,-2*(24-h)*3.6);
    approx(b.sum,(g*h-48)*3.6);
    const q=exploration(6,x,h);
    if(x!==60||h!==12)check(q.ok===Math.sign(b.sum)+1,'日净交换题目判定错误');
    stats.day++;
  }
  for(let i=0;i<5;i++)if(leaf.steps[i].light!==x){
    check(exploration(i,x,12).ok===Math.sign(m.net)+1,'自由调光判断错误');
  }
}
check(photo(60).net>0&&carbonDay(60,12).sum<0,'全天反例缺失');
eq(ctx.BioModels.valueText(carbonDay(60,12).sum,true),'−46.5','示例日收支');
eq(lessons.length,20,'20课齐全');
for(const c of lessons.filter(q=>q.template==='atlas')){
 const rec=ctx.Atlas3D.courses.get(c.id);check(rec.condition.length===2&&c.quiz.length===3&&c.steps.length===4,'结构/条件/题目');
 for(let k=0;k<4;k++)for(let b of [false,true]){
  const scene=ctx.Atlas3D.scene(c.id,k,b);mesh(scene);raster(scene);
  check(scene.pins.length>=2&&scene.notes.length===2,'模型缺少证据'+c.id);
  check(scene.mesh.v.length/9<65535,'超出索引范围');
 }
}
// 执行真实课堂内的提问渲染、遮罩切换、选择和语音提示。
// Canvas 绘制以上已单独验证；这里隔离复杂浏览器布局，不伪称端到端浏览器测试。
const predictionChecks=get('classroom.js').replace(/\nroute\(\);\n\}\)\(\);\s*$/, `
  const dig=()=>$('.inquiry').innerHTML;
  const checksOut=[];
  const checkOut=(yes,msg)=>checksOut.push([yes,msg]);
  controls=()=>{};metrics=()=>{};pause=()=>{};
  main={set(){}};
  for(const course of lessons.filter(c=>c.template==='atlas')){
    for(let i=0;i<course.steps.length;i++)for(const b of [false,true]){
      current={...fresh(course),index:i,comparison:b};
      inquiry(); const shown=currentTask().observe;
      checkOut(dig().includes(shown),'观察原文未渲染：'+course.id);
      $('#inspector').hidden=false;
      changeMask();
      checkOut(current.hide&&$('#inspector').hidden&&dig().includes('先看当前对照条件')&&!dig().includes(shown)&&!dig().includes('class="reason"'),'预测遮罩泄露或未清理旧结构：'+course.id);
      const hidden=currentTask();
      checkOut(dig().includes(hidden.question)&&live.textContent.includes(hidden.question),'当前状态与播报题目矛盾：'+course.id);
      if((i+Number(b))%2)choosePrediction(hidden.ok);else choosePrediction(null);
      checkOut(!current.hide&&current.reveal&&dig().includes(shown)&&dig().includes(hidden.why),'作答/揭示后没有恢复本步条件的说明：'+course.id);
      changeMask();changeMask();
      checkOut(!current.hide&&!current.reveal&&dig().includes(shown),'双次手动切换不能恢复：'+course.id);
    }
  }
  current={...fresh(lessons.find(c=>c.id==='phototropism')),index:2,comparison:true,hide:true};
  fireClick({condition:'0'});
  checkOut(current.comparison===false&&current.hide&&!dig().includes('背光侧伸长较快')&&live.textContent.includes('两侧均匀受光'),'均匀光切换没有刷新题意');
  changeMask();
  checkOut(dig().includes('没有固定的向光侧和背光侧')&&!dig().includes('背光侧伸长较快'),'均匀光显示了单侧光观察结论');
  current={...fresh(lessons.find(c=>c.id==='transport')),index:2,comparison:true,hide:true};
  fireClick({condition:'0'});
  checkOut(currentTask().ok===1&&live.textContent.includes('按当前外液条件'),'等渗比较的答案错误');
  fireClick({condition:'1'});
  checkOut(currentTask().ok===0&&current.hide&&dig().includes('先看当前对照'),'较浓比较没有保持教师遮罩');
  for(const course of lessons.filter(c=>c.template!=='atlas')){
    current={...fresh(course),light:course.steps[0].light??400};inquiry();
    const original=currentTask().observe;changeMask();changeMask();choosePrediction(currentTask().ok);
    checkOut(dig().includes(original)&&!dig().includes('先看当前对照条件')&&current.reveal&&!current.hide,'旧课遮罩或题目回归：'+course.id);
  }
  globalThis.predictionChecks=checksOut;
})();`);
const uiNodes=new Map(),handlers=new Map();
ctx.document={querySelector:s=>{
  if(!uiNodes.has(s))uiNodes.set(s,{innerHTML:'',textContent:'',scrollTop:0,focus(){},scrollIntoView(){}});
  return uiNodes.get(s);
},addEventListener:(kind,fn)=>handlers.set(kind,fn)};
ctx.window={innerWidth:1280,addEventListener(){}};
ctx.fireClick=d=>handlers.get('click')({target:{closest:()=>({dataset:d,disabled:false})}});
ctx.clearTimeout=()=>{};
new vm.Script(predictionChecks,{filename:'classroom-prediction-flow'}).runInContext(ctx,{timeout:4000});
check(Array.isArray(ctx.predictionChecks)&&ctx.predictionChecks.length===726,'缺少各课堂比较状态的 UI 测试');
for(const [pass,reason] of ctx.predictionChecks)check(pass,reason);
stats.predictionFlows=ctx.predictionChecks.length;
assert.throws(()=>register(cell));
for(const id of [null,undefined,true,false,{},['lesson']])assert.throws(()=>register({...cell,id}));
assert.throws(()=>register({...cell,id:'broken',steps:[]}));
register({...cell,id:'test-only-reuse'});
check(lessons.at(-1).template==='meiosis','新教案注册失败');
console.log(JSON.stringify({result:'PASS',entry:'file:',standaloneCompared:Boolean(process.argv[3]),...stats}));
