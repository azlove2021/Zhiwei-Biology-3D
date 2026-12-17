(function() {
'use strict';
const {lessons,exploration}=BioCourse;
const {photo,meiosis,carbonDay,setLight,valueText:fmt,clamp,names}=BioModels;
const {cellScene,leafScene}=BioScenes;
const {Viewer}=ZWStudio;
const $=(s,p=document)=>p.querySelector(s);
const $$=(s,p=document)=>Array.from(p.querySelectorAll(s));
const app=$('#app'),sheet=$('#sheet'),live=$('#live'),notice=$('#notice');
const svgs={
  book:'<path d="M3 5Q8 3 12 6Q16 3 21 5V19Q16 17 12 20Q8 17 3 19ZM12 6V20"/>',
  full:'<path d="M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15"/>',
  shrink:'<path d="M9 4V9H4M20 9H15V4M15 20V15H20M4 15H9V20"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/>',
  cue:'<path d="M5 3H19A1 1 0 0 1 20 4V16H14L8 21V16H4V4A1 1 0 0 1 5 3ZM8 8H16M8 12H13"/>',
  test:'<path d="M9 5H6A2 2 0 0 0 4 7V20Q4 21 5 21H19Q20 21 20 20V7A2 2 0 0 0 18 5H15M8 13L11 16L16 10"/><rect x="9" y="3" width="6" height="4" rx="1"/>',
  close:'<path d="M6 6L18 18M6 18L18 6"/>',
  yes:'<path d="M5 12L10 17L19 7"/>',
  time:'<circle cx="12" cy="12" r="9"/><path d="M12 6V12L16 14"/>',
  search:'<circle cx="10.3" cy="10.3" r="6.7"/><path d="M16 16L21 21"/>',
  rotate:'<path d="M5 7A9 9 0 1 1 3 14M4 3V8H9"/>',
  aim:'<circle cx="12" cy="12" r="7.5"/><path d="M12 2V7M12 17V22M2 12H7M17 12H22"/><circle cx="12" cy="12" r="1"/>',
  zoomin:'<path d="M5 12H19M12 5V19"/>',
  zoomout:'<path d="M5 12H19"/>',
  play:'<path fill="currentColor" stroke="none" d="M6 4 Q6 2 8 3L21 11Q22 12 21 13L8 21Q6 22 6 20Z"/>',
  stop:'<rect x="6" y="4" width="3" height="16" rx="1" fill="currentColor"/><rect x="15" y="4" width="3" height="16" rx="1" fill="currentColor"/>',
  spark:'<path d="M3 4V20H21M7 15L11 10L14 12L20 6"/>',
  cube:'<path d="M12 2L21 7V17L12 22L3 17V7ZM3 7L12 12L21 7M12 12V22"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6 6M18 18L19 19M5 19L6 18M18 6L19 5"/>',
  eye:'<path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  noeye:'<path d="M3 3L21 21M9 6Q16 4 22 12Q21 14 18 16M15 18Q7 20 2 12Q3 10 6 8"/>',
  desk:'<rect x="3" y="3" width="18" height="13" rx="2"/><path d="M9 21L12 16L15 21"/>',
  lamp:'<path d="M9 17Q9 14 7 12A7 7 0 1 1 17 12Q15 14 15 17ZM10 21H14"/>',
  expand:'<path d="M8 5H4V19H8M16 5H20V19H16M12 9V15"/>',
  segment:'<path d="M4 4Q4 9 12 12T20 20M20 4Q20 9 12 12T4 20"/>'
};
const icon=n=>`<svg aria-hidden="true" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${svgs[n]||''}</svg>`;
const textButton=(action,ico,label,cls='',attrs='')=>`<button class="control ${cls}" data-do="${action}" ${attrs}>${ico?icon(ico):''}<span>${label}</span></button>`;
const tiny=(act,ico,label)=>`<button type="button" class="iconbutton" data-do="${act}" aria-label="${label}" title="${label}">${icon(ico)}</button>`;
const badge=(active)=>active?'true':'false';
const key='zhiwei.lesson.last.v1';
const isAtlas=()=>current?.lesson.template==='atlas', isLight=()=>current?.lesson.template==='light';
const atlas=()=>Atlas3D.scene(current.lesson.id,current.index,current.comparison,{hide:current.hide});
const defaultCompare=(id,k)=>({ 'light-carbon':[3], transport:[2], respiration:[2], 'gene-expression':[], secretion:[3], 'protein-fold':[3], 'nerve-signal':[1,2,3], 'reflex-arc':[3], 'internal-environment':[3],phototropism:[0,1,2,3],immunity:[3],'community-layers':[3],succession:[3],'carbon-energy':[3]}[id]||[]).includes(k);
const subjects={'light-carbon':'光反应与碳同化','gene-expression':'转录与翻译','fermentation':'啤酒发酵','transport':'渗透作用','mitosis':'有丝分裂','respiration':'有氧呼吸','dna-copy':'DNA 半保留复制','cell-atlas':'动植物细胞结构','secretion':'分泌蛋白的运输','protein-fold':'蛋白质的结构与功能','nerve-signal':'兴奋传导与传递','reflex-arc':'反射弧','internal-environment':'内环境','phototropism':'植物向光性','immunity':'特异性免疫','community-layers':'群落空间结构','succession':'群落演替','carbon-energy':'碳循环与能量流动'};
const condition=(c)=>Atlas3D.courses.get(c.id).condition;
function atlasStage(c){
 const a=condition(c);
 return `<div class="atlas-top"><div><span class="atlas-kicker">对照条件</span><div class="atlas-pair" role="group" aria-label="改变比较条件">${a.map((v,i)=>`<button data-condition="${i}" aria-pressed="false">${v}</button>`).join('')}</div></div><button class="control" data-do="diagram" aria-pressed="false">结构图解</button></div>
 <div class="cell-body atlas-body"><div class="cell-tag"></div><div class="volume-wrap">${graphic(c.title)}<div id="atlas-diagram" hidden aria-label="无须操作三维的结构图解"></div></div>
 <div class="atlas-key" aria-label="查看编号结构"></div></div><div class="data-row atlas-data">
 <div class="data-header"><span>模型证据 · 非实测值</span><div>${textButton('mask','noeye','隐藏读数','mask')}</div></div><div id="metrics" class="atlas-readings"></div></div>`;
}
function atlasControls(){
 const s=current,obj=s._frame=atlas(),z=s.lesson.steps[s.index],a=condition(s.lesson);
 $('[data-do="diagram"]').setAttribute('aria-pressed',badge(!!s.diagram));
 $('[data-do="diagram"]').textContent=s.diagram?'返回三维':'结构图解';
 $$('.atlas-pair button').forEach((n,i)=>n.setAttribute('aria-pressed',badge(i===Number(s.comparison))));
 $('.atlas-body').classList.toggle('diagram-open',!!s.diagram);$('#atlas-diagram').hidden=!s.diagram;
 $('#volume').setAttribute('aria-label',s.lesson.title+'，当前：'+a[Number(s.comparison)]+'。鼠标拖动或单指旋转；下方按编号可查看结构。');
 $('.cell-tag').textContent=z.short+' · '+a[Number(s.comparison)];$('.atlas-key').innerHTML=obj.pins.map(v=>`<button data-pin="${v.n-1}" aria-label="结构 ${v.n}：${v.title}"><i>${v.n}</i>${v.title}</button>`).join('');
 $('#atlas-diagram').innerHTML='<div><strong>本步结构与关系</strong>'+obj.pins.map(v=>`<div class="atlas-diagram-row"><b>${v.n}</b><div><strong>${v.title}</strong><p>${s.hide?'说明已遮住，可先口头预测。':v.detail}</p></div></div>`).join('')+'</div>';
}
function atlasTask(){
 const s=current,z={...s.lesson.steps[s.index]};
 if(s.lesson.id==='transport'&&s.index===2){z.observe='在两侧初始压力相同的前提下，比较双向箭头。两侧等渗时两向相抵；换成外液较浓时，水最初净移向外液。';z.question='按当前外液条件，水最初的净移动方向是？';z.picks=['向外','净流为零（仍双向运动）','向内'];z.ok=s.comparison?0:1;z.why=s.comparison?'外液不可透溶质的有效浓度较高。在等压的初始条件下水净流出。':'两侧等渗且初始压力相同，双向水流相抵；分子仍在运动。';}
 if(s.lesson.id==='light-carbon'&&s.index===3&&!s.comparison){z.observe='切换到持续光照，沿类囊体膜指向基质的输送路线观察两段反应。';z.question='在其他条件稳定、持续光照时，两段反应怎样衔接？';z.picks=['光反应供 ATP 和 NADPH','必须等夜晚再固定碳','类囊体直接生产一瓶糖'];z.ok=0;z.why='光反应可持续供能和提供还原力；碳反应与它在空间上分工，在物质和能量上衔接。';}
 if(s.lesson.id==='phototropism'&&s.index>=2&&!s.comparison){z.observe='此时用均匀光作对照。旋转后比较左右两侧的长度标记；这里没有固定的向光侧和背光侧。';z.cue='比较同一步骤下两种照光条件，按幼苗自身的两侧定位而非按屏幕左右判断。';z.question='两侧均匀受光且其他生长条件相同，本模型预期两侧的伸长怎样？';z.picks=['背光侧总是较快','没有由光向引起的左右差异','向左弯后才伸长'];z.ok=1;z.why='均匀光下没有本题所指的背光侧。两侧伸长近似对称，幼苗可继续长高，但不因光向而向左弯曲。';}
 if(s.lesson.id==='transport'&&s.index===3&&s.comparison){z.observe='此时外液较浓。图中的双向水流并未停止，可比较两个方向的净效果。';z.question='观察较浓外液与图中的两支相反箭头，哪种说法正确？';z.picks=['两向流动，初始净流仍向外','只允许向外运动','因为双向，所以净流一定为零'];z.ok=0;z.why='双向运动并不等于通量相等。在本模型等压的初始时刻，较浓外液使向外的水净流占优。';}
 if(s.hide&&!s.reveal&&s.answer===null)z.observe='先看当前对照条件和模型，预测结果。作答后再查看读数和讲解。';
 return z;
}
function announceAtlas(prefix=''){
 const q=currentTask();
 live.textContent=prefix+'第 '+(current.index+1)+' 步，'+q.name+'。'+q.question;
}
let views=[],main,current=null,chartWatcher=null,paneWatcher=null,quiz=null,menuBook='全部',keyword='',lastInMemory=null,toastTimer=0,cueTimer=0;
const stateStore=new Map();
const fresh=(lesson)=>({lesson,index:0,exchange:false,flip:false,select:null,light:400,hours:12,reveal:false,answer:null,hide:false,weak:false,gross:false,large:false,play:false,playTick:0});
function clearNotice(){clearTimeout(toastTimer);notice.hidden=true;}
function cellCue(message){
  // 不用浮层挡住四项计数；翻页后新步骤的说明立即取代提示。
  const tag=$('.cell-tag'),s=current,index=s.index;
  clearTimeout(cueTimer);
  tag.textContent=message;live.textContent=message;
  cueTimer=setTimeout(()=>{
    if(s===current&&s.index===index&&tag.isConnected&&tag.textContent===message)tag.textContent=s.lesson.steps[index].tag;
  },2600);
}
function toast(message){
  notice.textContent=message;notice.hidden=false;clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>{notice.hidden=true;},2500);
}
function readLast(){
  let item=lastInMemory;
  if(!item){try{item=JSON.parse(localStorage.getItem(key));}catch(_){}}
  if(!item)return null;
  const c=lessons.find(q=>q.id===item.id);
  if(!c||!Number.isInteger(item.step)||!c.steps[item.step])return null;
  return {c,step:item.step};
}
function remember(){
  lastInMemory={id:current.lesson.id,step:current.index};
  try{localStorage.setItem(key,JSON.stringify(lastInMemory));}catch(_){}
}
function cleanup(){
  clearTimeout(cueTimer);clearNotice();pause();
  chartWatcher?.disconnect();chartWatcher=null;
  paneWatcher?.disconnect();paneWatcher=null;
  app.style.removeProperty('--nav-foot');
  views.forEach(v=>v.destroy());views=[];main=null;
  if(sheet.open)sheet.close();
  document.body.classList.remove('projection');
  notice.hidden=true;
}
function fullNow(){return !!(document.fullscreenElement||document.webkitFullscreenElement||document.body.classList.contains('window-full'));}
function fullButton(){return textButton('fullscreen',fullNow()?'shrink':'full',fullNow()?'退出全屏':'全屏','fbtn');}
function reflectFull(){const b=$('[data-do="fullscreen"]');if(b){b.innerHTML=icon(fullNow()?'shrink':'full')+'<span>'+(fullNow()?'退出全屏':'全屏')+'</span>';b.setAttribute('aria-label',fullNow()?'退出全屏':'全屏');}}
async function toggleFull(){
  const doc=document.documentElement;
  const exit=document.exitFullscreen||document.webkitExitFullscreen;
  const enter=doc.requestFullscreen||doc.webkitRequestFullscreen;
  try{
    if(document.body.classList.contains('window-full'))document.body.classList.remove('window-full');
    else if(document.fullscreenElement||document.webkitFullscreenElement){await exit.call(document);}
    else if(enter){await enter.call(doc);}
    else throw Error('fullscreen');
  }catch(_){
    document.body.classList.add('window-full');
    toast('浏览器暂不支持系统全屏，已切换到宽屏布局。');
  }
  reflectFull();
}
function card(c){
  return `<a href="#${c.id}" class="cover-card theme-${c.template}" data-domain="${c.book}" data-lesson="${c.id}" aria-label="进入课堂：${subjects[c.id]||c.title}">
    <div class="cover-art">
      ${c.template==='atlas'?`<div class="cover-raster"><img alt="" loading="lazy" width="460" height="218" src="${'data:image/png;base64,'+AtlasCovers[c.id]}"></div>`:`<div class="cover-model model" id="cover-${c.id}" aria-hidden="true"></div>`}
      <span class="type-chip">${icon(c.template==='light'?'sun':'segment')}${c.type}</span>
    </div>
    <div class="cover-info">
      <div class="byline"><span>${c.book}</span>${c.module}<i></i>${c.chapter}</div>
      <h2>${subjects[c.id]||c.title}</h2>
      <p>${c.question}</p>
      <div class="cover-tail"><span>${icon('time')}${c.time}</span><span class="action">进入课堂</span></div>
    </div>
  </a>`;
}
function library(){
  cleanup();current=null;document.title='知微 · 高中生物 3D 课堂';
  document.body.className='library'+(document.body.classList.contains('window-full')?' window-full':'');
  const recent=readLast();
  app.innerHTML=`<header class="mast">
    <div class="mast-inner">
      <div class="brand"><img src="mark.svg" width="40" height="40" alt=""><strong>知微</strong><span class="brand-topic">高中生物 3D 课堂</span></div>
      <div class="menu">${textButton('guide','book','使用指南','','aria-label="使用指南"')}${fullButton()}</div>
    </div></header>
    <main class="home">
      <div class="shelf-head">
        <div><div class="atlas-kicker">知微 · 生物教学图谱</div><h1>互动课件</h1><p class="shelf-sub">按教材找到这一课，让学生先预测，再用模型解释。</p></div>
        ${recent?`<a class="last" href="#${recent.c.id}/${recent.step+1}">${icon('play')}继续上课<span>${recent.c.title} · ${recent.c.steps[recent.step].short}</span></a>`:''}
      </div>
      <div class="finder">
        <div class="books" role="group" aria-label="按教材筛选">
          ${['全部','必修 1','必修 2','选择性必修 1','选择性必修 2','选择性必修 3'].map(v=>`<button type="button" data-book="${v}" aria-pressed="${badge(menuBook===v)}">${v}</button>`).join('')}
        </div>
        <label class="search">${icon('search')}<input id="search" type="search" maxlength="64" autocomplete="off" placeholder="搜索课题或知识点" aria-label="搜索课题或知识点"></label>
      </div>
      <p class="atlas-count" role="status"></p><div class="shelf">${lessons.map(card).join('')}</div>
      <div class="empty" hidden><p>没有匹配的课件</p>${textButton('clear','rotate','清除筛选')}</div>
    </main>`;
  reflectFull();
  $('#search').value=keyword;
  $('#search').addEventListener('input',e=>{keyword=e.target.value;find();});
  for(const c of lessons){
    if(c.template==='atlas')continue;
    const light=c.template==='light';
    let view=new Viewer($('#cover-'+c.id),light?leafScene({light:1020,hero:true}):cellScene({stage:3,hero:true,exchange:true}),{
      static:true,soft:true,view:light?{yaw:-.24,pitch:.21,roll:.36,zoom:1.08,oy:.032,ox:.013}:{yaw:-.17,pitch:.13,roll:-.21,zoom:.941,oy:.01}
    });
    views.push(view);
  }
  find();window.scrollTo(0,0);
}
function find(){
  const q=keyword.trim().toLowerCase().replace(/\s+/g,'');
  let total=0;
  $$('[data-book]').forEach(b=>b.setAttribute('aria-pressed',badge(b.dataset.book===menuBook)));
  for(const c of lessons){
    const text=[c.title,subjects[c.id]||'',c.id==='light-carbon'?'暗反应 卡尔文循环 三碳糖':c.id==='fermentation'?'啤酒酿造酵母发酵工厂':'',c.book,c.module,c.chapter,c.question,c.keywords,c.type,c.steps.map(s=>s.name).join(' ')].join(' ').toLowerCase().replace(/\s+/g,'');
    const card=$('[data-lesson="'+c.id+'"]');
    card.hidden= !(menuBook==='全部'||menuBook===c.book) || !text.includes(q);
    if(!card.hidden)total++;
  }
  $('.atlas-count').textContent=(menuBook==='全部'?'全部教材':menuBook)+' · '+total+' / '+lessons.length+' 个课件';$('.empty').hidden=total>0;live.textContent=`匹配 ${total} 节课。`;
}
function isM(){return current?.lesson.template==='meiosis';}
function modelControls(){
  return `<div class="view-controls" role="group" aria-label="调整三维视角">${tiny('larger','zoomin','放大模型')}${tiny('smaller','zoomout','缩小模型')}${tiny('center','aim','复位视角')}</div>`;
}
function graphic(label) {
  return `<div id="volume" class="model volume" tabindex="0" role="group" aria-label="${label}，可拖动旋转，滚轮或捏合缩放，键盘 W A S D 旋转，Home 复位"></div>
    ${modelControls()}<div id="inspector" class="inspector" hidden><div></div>${tiny('inspect-off','close','关闭结构说明')}</div>`;
}
function cellStage(){
  return `<div class="cell-tools">
    <div class="mini-pair" role="group" aria-label="追踪指定的同源染色体">
      <button data-filter="all" aria-pressed="true">全部</button>
      <button data-filter="0" aria-pressed="false">长对</button>
      <button data-filter="1" aria-pressed="false">短对</button>
    </div>
    <div class="interventions">
      <button class="switch" data-do="exchange" aria-pressed="false"><i></i>片段互换</button>
      <button class="switch" data-do="flip" aria-pressed="false"><i></i>短对换向</button>
    </div>
  </div>
  <div class="cell-body">
    <div class="cell-tag"></div>
    <div class="volume-wrap">${graphic('染色体示意模型')}</div>
    <div class="source-key"><span><b class="lineage maternal"></b>母方双纹</span><span><b class="lineage paternal"></b>父方单纹</span><span><b class="centre"></b>着丝粒</span></div>
  </div>
  <div class="data-row">
    <div class="data-header"><span>同一时刻 · 每个细胞</span><div>${textButton('counts','spark','数量对照')}${textButton('mask','noeye','隐藏读数','mask')}</div></div>
    <div id="metrics" class="metrics cell-metrics"></div>
  </div>`;
}
function lightStage(){
  return `<div class="light-panels">
    <div class="leaf-panel">
      <div class="leaf-status"></div>
      <div class="volume-wrap">${graphic('单片叶的气体交换模型')}</div>
      <div class="leaf-caption"></div>
    </div>
    <div class="plot-panel">
      <div class="plot-top">
        <div class="plot-key"><span>净光合</span><span id="gross-key">总光合</span></div>
        ${textButton('inspect-chart','expand','放大','zoomplot','aria-label="放大光响应曲线"')}
      </div>
      <div id="curve-frame" class="curve-frame"></div>
      <div class="plot-tools">
        <button class="switch" data-do="gross" aria-pressed="false"><i></i>叠加总光合</button>
        <button class="switch" data-do="weak" aria-pressed="false"><i></i>弱光放大</button>
      </div>
    </div>
  </div>
  <div class="experiment">
    <div class="light-control">
      <div class="range-title"><label for="light-meter">光强 <b id="intensity"></b></label><span>μmol 光子·m⁻²·s⁻¹</span></div>
      <div class="range-wrap">
        <button type="button" data-do="dimmer" aria-label="光强降低 5" title="光强降低 5">−5</button>
        <input type="range" min="0" max="1600" step="5" id="light-meter" value="400" title="光强 0 至 1600">
        <button type="button" data-do="brighter" aria-label="光强增加 5" title="光强增加 5">＋5</button>
      </div>
    </div>
    <div class="presets" role="group" aria-label="光强预设"></div>
    <div class="day-control" hidden>
      <label for="hours-meter">光照 <b id="hour-val">12</b> 小时</label><input id="hours-meter" type="range" min="0" max="24" step="1" value="12"><span id="night-val"></span>
    </div>
  </div>
  <div class="data-row">
    <div class="data-header"><span>CO₂ 速率 · μmol·m⁻²·s⁻¹</span><div>${textButton('ledger','spark','收支表')}${textButton('mask','noeye','隐藏读数','mask')}</div></div>
    <div id="metrics" class="metrics light-metrics"></div>
    <div class="day-strip" hidden></div>
  </div>`;
}
function nav(c){
  return `<nav class="nav" aria-label="课堂步骤">
    <div class="transport">
      ${textButton('prev','','上一步','prev')}
      <div class="steps" role="group" aria-label="直接跳到某个步骤">${c.steps.map((s,i)=>`<button class="step" data-step="${i}" aria-label="第 ${i+1} 步，${s.short}">${s.short}</button>`).join('')}</div>
      ${textButton('play','play','播放','play')}
      ${textButton('pane','cue','问题','pane-toggle','aria-label="跳到观察问题"')}
      ${textButton('next','','下一步','next primary')}
    </div>
  </nav>`;
}
function classroom(c,step){
  cleanup(); document.title=c.title+' · 知微';
  document.body.className='lesson theme-'+c.template+(document.body.classList.contains('window-full')?' window-full':'');
  current=stateStore.get(c.id)||fresh(c);stateStore.set(c.id,current);
  current.large=false;
  const isCell=isM();
  app.innerHTML=`<header class="mast lesson-head">
    <div class="mast-inner">
      <a class="back" href="#course-list">${icon('grid')}<span>选课</span></a>
      <div class="class-title"><h1>${subjects[c.id]||c.title}</h1><span>${c.book} · ${c.chapter}</span></div>
      <div class="menu">
        ${textButton('teacher','book','教学提示','teacher-btn','aria-label="教学提示和模型依据"')}
        ${textButton('reset','rotate','重置','reset-btn','aria-label="重置本课"')}
        ${textButton('project','desk','专注','project-btn','aria-label="专注演示" aria-pressed="false"')}
        ${textButton('quiz','test','随堂测验','quiz-btn','aria-label="随堂测验"')}
        ${fullButton()}
      </div>
    </div>
  </header>
  <main class="lesson-main">
    <section class="workspace ${isCell?'cell':isAtlas()?'atlas':'light'}" aria-label="${c.title}三维演示">
      ${isCell?cellStage():isAtlas()?atlasStage(c):lightStage()}
    </section>
    <aside class="inquiry" aria-label="观察任务与讲解"></aside>
  </main>
  ${nav(c)}`;
  if(isLight()){
    inputBinding();
    if('ResizeObserver' in window){
      chartWatcher=new ResizeObserver(()=>{if(isLight())renderGraph();});
      chartWatcher.observe($('#curve-frame'));
    }
  }
  if('ResizeObserver' in window){
    paneWatcher=new ResizeObserver(reflectPane);
    paneWatcher.observe($('.nav'));paneWatcher.observe($('.lesson-main'));
  }
  setStep(step??0,{init:true});
  reflectFull();window.scrollTo(0,0);
}
function route(){
  const [slug,token]=location.hash.slice(1).split('/');
  const c=lessons.find(c=>c.id===slug);
  if(!c)return library();
  const num=Math.floor(Number(token))-1,idx=Number.isFinite(num)&&num>=0&&num<c.steps.length?num:0;
  if(current?.lesson===c){setStep(idx);return;}
  classroom(c,idx);
}


function currentTask(){
  const st=current;
  return isM()?st.lesson.steps[st.index]:isAtlas()?atlasTask():exploration(st.index,st.light,st.hours,st.lesson);
}
function jumpInBar(step,bar) {
  if(!step||!bar||bar.scrollWidth<=bar.clientWidth+1)return;
  const l=step.getBoundingClientRect(),b=bar.getBoundingClientRect();
  if(l.left<b.left+3||l.right>b.right-3)bar.scrollLeft+=l.left+l.width/2-b.left-b.width/2;
}
function navigation(){
  const s=current,i=s.index,steps=s.lesson.steps;
  $$('[data-step]').forEach((b,k)=>{
    if(k===i)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');
    b.classList.toggle('passed',k<i);
  });
  const prev=$('[data-do="prev"]'), next=$('[data-do="next"]');
  prev.disabled=i===0;
  next.innerHTML=i===steps.length-1?'<span>随堂测验</span>':'<span>下一步</span>';
  next.title=i===steps.length-1?'进入随堂测验':steps[i+1]?.name||'';
  jumpInBar($('.step[aria-current]'),$('.steps'));
  updatePlay();
}
function updatePlay(){
  const b=$('[data-do="play"]');if(!b||!current)return;
  const p=current.play;
  b.innerHTML=icon(p?'stop':'play')+'<span>'+(p?'暂停':'播放')+'</span>';
  b.setAttribute('aria-label',p?'暂停':'自动播放');
  b.title=p?'暂停播放':'每 8 秒播放下一步';
  b.classList.toggle('playing',p);
}
function pause(){
  if(!current)return;
  clearTimeout(current.playTick);current.play=false;updatePlay();
}
function play(){
  if(!current)return;
  if(current.play){pause();return;}
  if(current.index===current.lesson.steps.length-1)setStep(0);
  current.play=true;updatePlay();
  const st=current;
  function next(){
    if(st!==current||!st.play)return;
    if(document.hidden||sheet.open){pause();return;}
    if(st.index===st.lesson.steps.length-1){pause();return;}
    setStep(st.index+1,{autoplay:true});
    if(st.index===st.lesson.steps.length-1){pause();return;}
    st.playTick=setTimeout(next,8000);
  }
  st.playTick=setTimeout(next,8000);
}
function setStep(i,opt={}){
  clearNotice();clearTimeout(cueTimer);
  const s=current;if(!s)return;
  const steps=s.lesson.steps;
  if(i<0||i>=steps.length)return;
  if(!opt.autoplay)pause();
  const prior=s.index;
  s.index=i;s.reveal=false;s.answer=null;
  if(isAtlas()){s.comparison=defaultCompare(s.lesson.id,i);}
  if(isLight()){
    s.light=steps[i].light;s.hours=12;
    s.weak=i===1||i===2||i===3;
    s.gross=i===4;
  }
  const url='#'+s.lesson.id+'/'+(i+1);
  if(location.hash!==url){try{history.replaceState(null,'',url);}catch(_){}}
  $('#inspector').hidden=true;
  navigation();
  controls();
  inquiry();
  metrics();
  if(!main){
    const scene=sceneFor();
    main=new Viewer($('#volume'),scene,{
      view:isM()?{yaw:-.09,pitch:.08}:isAtlas()?{yaw:-.12,pitch:.13}:{yaw:-.12,pitch:.21,roll:.41},
      maxYaw:isM()?1.15:Math.PI,
      interact:pause,pick:inspect
    });
    views.push(main);
  }else if(isM()&&Math.abs(prior-i)===1) {
    const choices={stage:i,exchange:s.exchange,flip:s.flip,selected:s.select};
    main.animate(t=>cellScene({...choices,t,from:prior,quick:t<1}),790);
  }else main.set(sceneFor());
  if(!opt.init&&isLight())main.pulse();
  if(!opt.init&&window.innerWidth<960&&window.scrollY>0)window.scrollTo(0,0);
  reflectPane();
  remember();
  if(isAtlas())announceAtlas();
  else live.textContent=`第 ${i+1} 步，${steps[i].name}。${steps[i].question}`;
}
function sceneFor(){
  const s=current;
  return isAtlas()?(s._frame||atlas()):isM()?cellScene({stage:s.index,exchange:s.exchange,flip:s.flip,selected:s.select}):leafScene({light:s.light,hide:s.hide});
}
function controls(){
  if(isAtlas()){atlasControls();return;}
  const s=current;
  const press=(key,active)=>$('[data-do="'+key+'"]').setAttribute('aria-pressed',badge(active));
  if(isM()){
    const item=meiosis(s.index,s.exchange,s.flip);
    $('.cell-tag').textContent=s.lesson.steps[s.index].tag;
    $$('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',badge(b.dataset.filter===(s.select===null?'all':String(s.select)))));
    press('exchange',s.exchange);press('flip',s.flip);
    const ex=$('[data-do="exchange"]'),fl=$('[data-do="flip"]');
    ex.title=s.index<2?'在前期Ⅰ观察一次非姐妹染色单体互换':'比较有无非姐妹染色单体互换的两种情形';
    fl.title=s.index<3?'在中期Ⅰ观察短对的另一种排列方向':'比较短对的另一种排列方向';
    $('#volume').setAttribute('aria-label',`${item.name}染色体示意图。${s.hide?'读数已隐藏。':`${item.cells} 个细胞，各有 ${item.chr} 条染色体、${item.dna} 个核 DNA 分子。`}可拖动、缩放、点选染色体。`);
    return;
  }
  const q=photo(s.light),day=s.index===6;
  $('#light-meter').value=String(s.light);
  $('#light-meter').style.setProperty('--progress',(s.light/16)+'%');
  $('#light-meter').setAttribute('aria-valuetext',s.light+' 微摩尔光子每平方米每秒');
  $('#intensity').textContent=s.light;
  $('[data-do="dimmer"]').disabled=s.light===0;
  $('[data-do="brighter"]').disabled=s.light===1600;
  $('#hours-meter').value=s.hours;
  $('#hours-meter').style.setProperty('--progress',(s.hours*100/24)+'%');
  $('#hour-val').textContent=s.hours;
  $('#night-val').textContent='黑暗 '+(24-s.hours)+' 小时';
  $('.day-control').hidden=!day;$('.presets').hidden=day;
  $('.workspace').classList.toggle('day',day);
  const presetArea=$('.presets'),presetMode=s.index===5?'increment':'ordinary';
  if(presetArea.dataset.mode!==presetMode){
    const pairs=s.index===5?[[0,'0'],[400,'400'],[1200,'1200'],[1600,'1600']]:[[0,'黑暗'],[20,'弱光'],[40,'补偿点'],[400,'光照'],[1200,'强光']];
    presetArea.innerHTML=pairs.map(([l,label])=>`<button data-light="${l}" title="光强 ${l}">${label}</button>`).join('');
    presetArea.dataset.mode=presetMode;
  }
  $$('[data-light]').forEach(b=>b.setAttribute('aria-pressed',badge(Number(b.dataset.light)===s.light)));
  press('weak',s.weak);press('gross',s.gross);
  $('#gross-key').hidden=!s.gross||s.hide;
  $('.leaf-status').textContent=s.hide?'单叶模型':`CO₂ ${q.flow}`;
  $('.leaf-panel').dataset.lux=s.light===0?'off':s.light<=40?'dim':'on';
  $('.leaf-caption').textContent=s.light===0?'黑暗 · 同一叶片':'光照 · 同一叶片';
  $('#volume').setAttribute('aria-label',`单叶模型，光强 ${s.light}。${s.hide?'读数已隐藏。':`CO₂ ${q.flow}，净交换速率 ${fmt(q.net,true)}。`}可拖动、点选叶片。`);
  renderGraph();
}
function metrics(){
  const s=current;
  const metric=(label,num,unit,style='')=>`<div class="metric ${style}"><span>${label}</span><strong>${s.hide?'？':num}</strong>${unit?`<small>${unit}</small>`:''}</div>`;
  const b=$('[data-do="mask"]');b.innerHTML=icon(s.hide?'eye':'noeye')+'<span>'+(s.hide?'显示读数':'隐藏读数')+'</span>';
  b.setAttribute('aria-pressed',badge(s.hide));
  const holder=$('#metrics'); holder.classList.toggle('hidden-values',s.hide);
  if(isAtlas()){
    holder.innerHTML=s._frame.notes.map(v=>`<div><span>${v.label}</span><b>${s.hide?'待预测':v.value}</b></div>`).join('');return;
  }
  if(isM()){
    const m=meiosis(s.index,s.exchange,s.flip);
    holder.innerHTML=[metric('染色体',m.chr,'条','chr'),metric('核 DNA',m.dna,'个','dna'),metric('染色单体',m.sis,'条'),metric('细胞总数',m.cells,'个')].join('');
  }else{
    const m=photo(s.light);
    holder.innerHTML=[metric('净光合 N',fmt(m.net,true),'',m.net<0?'negative':'net'),metric('呼吸 R',fmt(m.resp),'','resp'),metric('总光合 G',fmt(m.gross),'','gross')].join('');
    const bar=$('.day-strip');bar.hidden=s.index!==6;
    if(!bar.hidden){
      const calc=carbonDay(s.light,s.hours);
      bar.innerHTML=s.hide?'全天累计已隐藏':`<strong>全天 ${fmt(calc.sum,true)}</strong> mmol CO₂·m⁻² <span>按未舍入速率计算</span>`;
    }
  }
}
function inquiry(keep=false){
  const s=current,cell=isM(),z=currentTask(),id=s.index;
  const panel=$('.inquiry'),scroll=panel.scrollTop;
  const free=isLight()&&(s.light!==s.lesson.steps[id].light||id===6&&s.hours!==12);
  const selected=s.answer!==null;
  const answered=s.reveal;
  const solutions=z.picks.map((v,j)=>{
    let css=answered&&z.ok===j?' correct':answered&&s.answer===j?' incorrect':'';
    let label=answered&&z.ok===j?'正确选项：':answered&&s.answer===j?'再想一想：':'';
    return `<button data-guess="${j}" class="guess${css}" aria-label="${label}${v}" aria-pressed="${badge(s.answer===j)}"><i aria-hidden="true">${css?icon(z.ok===j?'yes':'close'):String.fromCharCode(65+j)}</i>${v}</button>`;
  }).join('');
  panel.innerHTML=`<div class="question-label">
    <span> ${isAtlas()?'探究':cell?'观察':'实验'} ${id+1} / ${s.lesson.steps.length}</span>
    ${free?'<button data-do="baseline" class="restore">恢复本步</button>':''}
  </div>
  <h2>${z.name}</h2>
  <p class="observe">${z.observe}</p>
  <div class="predict">
    <h3>${z.question}</h3>
    <div class="guess-list">${solutions}</div>
  </div>
  ${answered?`<div class="reason" role="status">
      <strong>${!selected?'课堂讲解':s.answer===z.ok?'判断正确':'再看一遍'} </strong>
      <p>${z.why}</p>
    </div>`:''}
  <div class="bottom-side">
    ${textButton('show',answered?'noeye':'lamp',answered?'收起讲解':'揭示讲解','explain','aria-expanded="'+badge(answered)+'"')}
  </div>`;
  if(keep)panel.scrollTop=scroll;else panel.scrollTop=0;
  reflectPane();
}
function inspect(hit){
  const el=$('#inspector');el.hidden=!hit;
  if(!hit)return;
  if(isAtlas()){const content=$('div',el);content.replaceChildren();const h=document.createElement('b'),t=document.createElement('span');h.textContent=hit.n+' · '+hit.title;t.textContent=current.hide?'说明已遮住。可先报告结构位置，再显示读数。':hit.detail;content.append(h,t);live.textContent=h.textContent+'。'+t.textContent;return;}
  const p=hit.piece,s=current;
  const heading=p?`${p.pair?'短':'长'}染色体 · ${p.parent?'父':'母'}方来源`:hit.id==='vein'?'叶脉':'叶片';
  let body='';
  if(p){
    body=p.crossed?'这条染色单体的末端来自另一条同源染色体。':'条纹标记来源，不代表真实颜色。';
    if(p.crossed&&s.index>=8)body='这条子染色体保留了互换而来的末端。';
    if(s.index>=8&&!p.crossed)body='姐妹已分开，已是独立的染色体。';
  }else{
    body=hit.id==='vein'?'这里的叶脉帮助输导水和有机物。气体交换箭头只表示整片叶的净方向。':'本课只讨论叶片。气体经气孔扩散，读数按单位叶面积换算，不包含根和茎。';
  }
  $('div',el).innerHTML=`<b>${heading}</b> <span>${body}</span>`;
  live.textContent=heading+'。'+body;
}
function changeLight(value,source='input'){
  clearNotice();
  const s=current;if(!s||isM())return;
  pause();
  const next=setLight(value);
  if(next===s.light&&source!=='preset')return;
  s.light=next;
  if(source==='preset'&&s.index!==5)s.weak=next<=40;
  if(next>160)s.weak=false;
  s.answer=null;s.reveal=false;
  $('#inspector').hidden=true;
  controls();metrics();inquiry(true);
  main.set(sceneFor());
  if(source==='preset'||source==='tap')main.pulse();
  if(sheet.open&&sheet.dataset.kind==='graph')refreshGraphDialog();
}
function inputBinding(){
  $('#light-meter').addEventListener('input',e=>changeLight(e.target.value));
  $('#light-meter').addEventListener('change',()=>main.pulse());
  $('#hours-meter').addEventListener('input',e=>{
    pause();current.hours=Number(e.target.value);current.reveal=false;current.answer=null;
    controls();metrics();inquiry(true);
  });
  connectGraph($('#curve-frame'));
}
function toggleChoice(field) {
  const st=current,old=st[field],k=field==='exchange'?2:3;
  st[field]=!old;
  if(st.index<k&&st[field]){
    setStep(k);cellCue(k===2?'已转到前期Ⅰ，观察长对的末端。':'已转到中期Ⅰ，比较短对的方向。');return;
  }
  controls();$('#inspector').hidden=true;
  if(st.index===k){
    const options={stage:st.index,exchange:st.exchange,flip:st.flip,selected:st.select};
    const oldKey=field==='exchange'?'prevEx':'prevFlip';
    main.animate(t=>cellScene({...options,[oldKey]:old,t,quick:t<1}),field==='exchange'?500:710);
  }else {
    main.set(sceneFor());
    if(st.index>k)cellCue(field==='exchange'?'对比前期Ⅰ互换与否的结果':'对比中期Ⅰ两种取向的结果');
  }
}


function connectGraph(el){
  let drag=null;
  function change(e){
    const b=el.getBoundingClientRect(),p=el._plot;
    if(!p)return;
    const x=((e.clientX-b.left)/b.width*p.w-p.left)*p.range/p.width;
    changeLight(clamp(x,0,p.range),'graph');
  }
  el.addEventListener('pointerdown',e=>{
    if(e.button!==0||current.hide)return;
    drag=e.pointerId;try{el.setPointerCapture(drag);}catch(_){}change(e);
  });
  el.addEventListener('pointermove',e=>{if(drag===e.pointerId)change(e);});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,()=>drag=null);
  el.tabIndex=0;el.role='slider';
  el.setAttribute('aria-label','在曲线上调节光强');
  el.addEventListener('keydown',e=>{
    const max=current.weak?160:1600;
    const keys={ArrowLeft:-5,ArrowDown:-5,ArrowRight:5,ArrowUp:5,Home:-max,End:max};
    if(keys[e.key]===undefined)return;
    e.preventDefault();e.stopPropagation(); if(current.hide)return;
    changeLight(clamp(current.light+keys[e.key],0,max),'graph');
  });
}
function renderGraph(el=$('#curve-frame'),large=false){
  if(!el||!current||isM())return;
  const st=current,I=st.light,model=photo(I),weak=st.weak,limit=weak?160:1600;
  const w=Math.max(198,el.clientWidth),h=Math.max(111,el.clientHeight),small=w<255||h<159;
  const font=large?clamp(Math.round(w/44),14,18):small?12:14;
  const left=large?42:small?27:33,right=large?27:small?19:21,top=large?29:15,bottom=large?37:28;
  const width=w-left-right,height=h-top-bottom;
  const yRange=weak?[-3,8]:[-3.5,21],mapY=y=>h-bottom-(y-yRange[0])/(yRange[1]-yRange[0])*height;
  const mapX=x=>left+width*x/limit;
  const points=(fn)=>Array.from({length:161},(_,j)=>{const l=limit*j/160;return (j===0?'M':'L')+mapX(l).toFixed(2)+','+mapY(fn(photo(l))).toFixed(2);}).join(' ');
  const xs=weak?(small?[0,80,160]:[0,40,80,120,160]):(small||w<330?[0,800,1600]:[0,400,800,1200,1600]);
  const ys=weak?(h<164?[0,4,8]:[-2,0,2,4,6,8]):(h<161?[0,10,20]:[0,5,10,15,20]);
  if((mapY(-2)-mapY(0))>font+1&&!ys.includes(-2))ys.unshift(-2);
  const svgLabel=(x,y,t,anchor='middle',extra='')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" ${extra}>${t}</text>`;
  const pathN=points(m=>m.net),pathG=points(m=>m.gross);
  const x=mapX(I),y=mapY(model.net);
  const defs='mint-fill-'+(large?'big':'small');
  let svg=`<svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 ${w} ${h}" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="${defs}" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#46b897" stop-opacity=".18"/><stop offset="1" stop-color="#46b897" stop-opacity=".015"/></linearGradient></defs>
    <g font-family="inherit" font-size="${font}" fill="#435d64">
    ${ys.map(t=>`<path d="M${left} ${mapY(t)} H${w-right}" stroke="${t===0?'#697e80':'#dbe7e6'}" stroke-width="${t===0?1.5:1}"/>${svgLabel(left-7,mapY(t)+font*.31,t<0?'−'+(-t):t,'end')}`).join('')}
    <path d="M${left} ${top} V${h-bottom}" stroke="#6a7e87"/>
    ${xs.map(t=>`<path d="M${mapX(t)} ${h-bottom-1}v4" stroke="#597c74"/>${svgLabel(mapX(t),h-6,t)}`).join('')}
    </g>`;
  if(!st.hide){
    svg+=`<path d="${pathN} L${w-right},${mapY(0)} L${left},${mapY(0)} Z" fill="url(#${defs})"/>
        <path d="${pathN}" stroke="#007664" stroke-width="${large?3.8:2.9}" stroke-linecap="round"/>
        <path d="M${x} ${top} V${h-bottom}" stroke="#4b7f86" stroke-width="1.3" stroke-dasharray="4 4"/>`;
    if(st.gross)svg+=`<path d="${pathG}" stroke="#aa580c" stroke-width="${large?3:2.3}" stroke-dasharray="7 4"/>
      <circle cx="${x}" cy="${mapY(model.gross)}" r="4.4" fill="#b55e10" stroke="#ffffff" stroke-width="1.6"/>`;
    svg+=`<circle cx="${x}" cy="${y}" r="${large?7:5.5}" fill="#006b5b" stroke="#fff" stroke-width="2"/>`;
    if(large){
      const q=mapX(40);
      svg+=`<circle cx="${q}" cy="${mapY(0)}" r="6" fill="none" stroke="#275779" stroke-width="1.7"/>`;
    }
  }else svg+=`<g fill="#63706f" font-size="${font+1}">${svgLabel(w*.5,h*.45,'曲线与读数已隐藏')}</g>`;
  svg+='</svg>';
  el._plot={w,left,width,range:limit};el.innerHTML=svg;
  el.setAttribute('aria-valuemin','0');el.setAttribute('aria-valuemax',limit);
  el.setAttribute('aria-valuenow',I);
  el.setAttribute('aria-valuetext',st.hide?'曲线与读数已隐藏':`光强 ${I}，净光合 ${fmt(model.net,true)}。`);
  el.setAttribute('aria-disabled',badge(st.hide));el.tabIndex=st.hide?-1:0;
}
function pop(kind,title,html,style=''){
  pause();
  sheet.dataset.kind=kind;sheet.className=style;
  sheet.innerHTML=`<div class="sheet-head"><h2 id="sheet-title">${title}</h2>${tiny('close','close','关闭')}</div>
    <div class="sheet-body">${html}</div>`;
  if(!sheet.open)sheet.showModal();
  const head=$('#sheet-title');head.tabIndex=-1;head.focus({preventScroll:true});
  sheet.scrollTop=0;$('.sheet-body',sheet).scrollTop=0;
}
function help(){
  pop('guide','使用指南',`<div class="guide">
    <h3>投影上课</h3><p>点课件卡片进入第一步。选择「专注」可以收起问题栏、放大演示区；「全屏」将使用浏览器允许的显示方式。按 Esc 可退出当前对话框或全屏。窄屏可用底部的「问题」和「模型」快速往返。</p>
    <h3>先预测，再验证</h3><p>可先隐藏读数，保留模型供观察。点选预测答案，或按「揭示讲解」，会显示证据和解释。随堂测验每课 3 至 4 道题，答完可以按错题回看。减数分裂的「数量对照」可切换为变化图；光合课可用 −5、＋5 精细调光。</p>
    <h3>操作模型</h3><p>鼠标拖动、单指滑动可旋转；滚轮或双指捏合可缩放，也可用图中的加减按钮。按住 Shift 拖动可平移。点选染色体、叶片或新课中的圈号，查看结构说明。新课可切换对照条件，并在「结构图解」中查看无须旋转的文字对照。</p>
    <h3>键盘操作</h3>${shortcuts()}
    <h3>学习记录</h3><p>只在本机浏览器尽量记住上次课题和步骤。答案只在本轮页面中使用，不会提交。离线单文件版可直接用浏览器打开。若使用完整文件包，请先全部解压，再双击 index.html。</p>
    <p>电脑推荐使用较新的 Chrome 或 Edge。没有 WebGL 时会切换到 Canvas 绘制同一三维模型；系统开启减少动态效果后，切换步骤会直接显示目标状态。</p>
  </div>`);
}
function shortcuts(){return `<dl class="keys"><dt>← / →</dt><dd>上一步 / 下一步</dd>
  <dt>空格</dt><dd>播放或暂停，默认每步 8 秒</dd>
  <dt>F / P</dt><dd>全屏 / 专注演示</dd>
  <dt>R / H</dt><dd>复位视角 / 隐藏或显示读数</dd>
  <dt>W A S D</dt><dd>模型获得焦点后旋转，＋ / − 缩放</dd></dl><p class="muted">滑块和曲线获得焦点后，用方向键微调。按钮获得焦点后，空格用于按下按钮。</p>`;}
function teaching(){
  const c=current.lesson,z=currentTask(),i=current.index;
  if(isAtlas()){
    const r=c.refs.map(([label,url])=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`).join('；');
    pop('teacher','教学提示',`<article class="guide"><div class="teacher-note"><span>第 ${i+1} 步 · ${z.name}</span><p>${z.cue}</p></div><h3>这节课要解决什么</h3><p>${c.overview}</p><h3>板书线索</h3><ol>${c.steps.map(s=>`<li>${s.name}：${s.question}</li>`).join('')}</ol><h3>模型边界</h3><p>${c.boundary} 形状与颜色是识别标记，默认不按比例，箭头与球数不作定量依据，除非本课特别标注。</p><h3>教材定位</h3><p>${c.book}《${c.module}》${c.chapter}。 ${r}（打开参考资料需要联网）</p><h3>键盘操作</h3>${shortcuts()}</article>`);return;
  }
  const cells=`<h3>模型边界</h3>
    <p>以 2n＝4 的动物精子形成过程为例，图中只展示减数分裂及前期准备。末期Ⅰ、末期Ⅱ均取胞质分裂完成后的时点。精细胞还需变形才能成为精子。</p>
    <p>按每个尚未分开的细胞计数，只统计核 DNA；“细胞总数”是整幅图内的细胞数。未复制或姐妹分开后，染色单体按高中口径记作 0。金色标记表示着丝粒，虚线表示赤道板位置，纺锤丝为简图。</p>
    <p>间期染色质并非图中浓缩的棒状或 X 形。颜色、条纹、几何比例与两次分裂方向均为追踪示意。长短两对代表两类染色体，不用单凭长度判定真实染色体是否同源。</p>
    <p>“片段互换”只演示前期Ⅰ同源染色体两条非姐妹染色单体的相应末端交换。交叉图便于追踪片段来源，不表示实际的分子反应步骤。“短对换向”从中期Ⅰ起改用另一种取向。在后续步骤切换时，从较早状态重新推演，并非后期才发生这些事件。</p>
    <h3>备课参考</h3><p>人教版《生物学》必修 2《遗传与进化》第 2 章第 1 节“减数分裂和受精作用”。同源染色体的行为与姐妹分离可参照 <a href="https://openstax.org/books/biology-2e/pages/11-1-the-process-of-meiosis" target="_blank" rel="noopener noreferrer">OpenStax Biology 2e · 11.1</a>（需联网）。</p>`;
  const green=`<h3>同一叶片，统一口径</h3>
    <p>在光响应实验中仅改变入射光强 I，固定叶面积基准、温度和外界 CO₂ 等其他条件。横轴是光合光子通量密度，单位 μmol 光子·m⁻²·s⁻¹；纵轴及速率读数单位是 μmol CO₂·m⁻²·s⁻¹。箭头与移动圆点仅示意整片叶和外界交换 CO₂ 的净方向，不表示真实分子数、速度或气孔位置。</p>
    <p>将吸收记为正，释放记为负。G 表示总光合速率，R 表示呼吸释放 CO₂ 的速率，取正值；N 是仪器所对应的 CO₂ 净交换速率。此处用暗测估算光下呼吸，忽略光呼吸，规定 N＝G－R。真实植物的昼夜呼吸未必相等。</p>
    <h3>可复算的示意模型</h3>
    <div class="equation">G(I)＝20 × (1 − 0.9<sup>I / 40</sup>)<br>R＝2　 N＝G－2</div>
    <p>指数曲线与常量由本课为教学构造，不是某物种的测量结果。故意将光补偿点设在 40；强光时 G 趋近 20，并不设绝对的饱和界线，未模拟光抑制。图上净光合为实线，叠加的总光合为虚线。单位一致时两线之差为 R。</p>
    <p>一昼夜采用分段恒定速率，h 为指定光强下的小时数。若 I 为 0，这段时间也按黑暗计算。日 CO₂ 净交换量＝[ N(I) × h − 2 × (24 − h) ] × 3.6，单位 mmol CO₂·m⁻²。结果按未舍入的速率计算，不能直接当作整株干重增量。</p>
    <h3>备课参考</h3><p>人教版《生物学》必修 1《分子与细胞》第 5 章第 4 节“光合作用与能量转化”。测量与推算的区别参照 <a href="https://academic.oup.com/plphys/article/177/1/62/6117149" target="_blank" rel="noopener noreferrer">Plant Physiology · 净光合与总光合的测定</a>；光下呼吸的局限参照 <a href="https://doi.org/10.1111/nph.18330" target="_blank" rel="noopener noreferrer">New Phytologist · 叶片光下呼吸日变化</a>（需联网）。</p>`;
  pop('teacher','教学提示',`<article class="guide">
    <div class="teacher-note"><span>第 ${i+1} 步 · ${z.name}</span><p>${z.cue}</p></div>
    <h3>本课思路</h3><p>${c.overview}</p>
    <p>拖动三维模型可旋转，滚轮或双指捏合缩放，点选结构读说明。默认按步骤演示；可用「专注」放大画面，「隐藏读数」让学生先作预测。</p>
    ${isM()?cells:green}
    <h3>键盘操作</h3>${shortcuts()}
  </article>`);
}


function countTab(isChart){
  return `<div class="count-view" role="group" aria-label="选择数量对照方式">
    <button data-do="counts" aria-pressed="${badge(!isChart)}">数量表</button>
    <button data-do="count-bars" aria-pressed="${badge(isChart)}">变化图</button>
  </div>`;
}
function countChart(){
  const s=current;
  const groups=names.map((name,i)=>{
    const {chr,dna}=meiosis(i,s.exchange,s.flip);
    const pillar=(type,n)=>`<span class="pillar ${type}" style="--percent:${n/8*100}%"><b>${n}</b></span>`;
    return `<button class="bar-pair" data-jump="${i}" aria-label="回看${name}：每个细胞 ${chr} 条染色体，${dna} 个核 DNA 分子" ${i===s.index?'aria-current="step"':''}>
      <span class="bars">${pillar('cc',chr)}${pillar('cd',dna)}</span><span>${name}</span>
    </button>`;
  }).join('');
  pop('count-bars','数量对照',`${countTab(true)}
    <p class="table-intro">同一纵向尺度，按<strong>每个细胞</strong>计。点各组可回到对应阶段。</p>
    <div class="bar-legend"><span>染色体（条）</span><span>核 DNA（个）</span></div>
    <div class="bar-grid">${groups}</div>
    <div class="contrast-note"><b>找出两次“只变一个数”</b>
      <p>复制前 → 复制后：核 DNA 加倍，染色体数不变。<br>中期Ⅱ → 后期Ⅱ：染色体数加倍，核 DNA 不变。</p>
    </div>
    <p class="muted">各组为选定时点，不表示等长时间。末期均取胞质分裂完成时。后期Ⅱ的暂时增加来自姐妹分离，不是再复制一轮。</p>`,'wide');
}
function table(){
  const s=current;
  const header=['阶段','染色体','核 DNA','染色单体','细胞总数'];
  const rows=names.map((name,i)=>{
    const m=meiosis(i,s.exchange,s.flip);
    return `<tr class="${i===s.index?'here':''}"><th scope="row"><button data-jump="${i}">${name}</button></th>${[m.chr,m.dna,m.sis,m.cells].map(q=>`<td>${q}</td>`).join('')}</tr>`;
  }).join('');
  pop('counts','数量对照',`${countTab(false)}<p class="table-intro">除细胞总数外，都按<strong>每个细胞</strong>计。点阶段名称回到模型。</p>
    <table><thead><tr>${header.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>
    <p class="muted">染色体、单体按条，核 DNA 和细胞按个。末期取胞质分裂后。未复制或姐妹已分离时单体计 0。</p>`,'wide');
}
function ledger(){
  const {light,hours,index}=current,model=photo(light),budget=carbonDay(light,hours);
  const row=(label,l,here=false)=>{
    const m=photo(l);
    return `<tr class="${here?'here':''}"><th scope="row"><button data-use="${l}">${label}</button></th><td>${l}</td><td>${fmt(m.net,true)}</td><td>2.0</td><td>${fmt(m.gross)}</td></tr>`;
  };
  const budgetLine=(label,n)=>`<div class="flux-line"><span>${label}</span><i><i style="width:${n/20*100}%"></i></i><b>${fmt(n)}</b></div>`;
  pop('ledger','叶片 CO₂ 收支',`<p class="table-intro">净值 N＝总光合 G－呼吸 R。<br>当前：<b>${fmt(model.net,true)} ＝ ${fmt(model.gross)} − 2.0</b></p>
    <div class="flux-compare">${budgetLine('光合吸收 G',model.gross)}${budgetLine('呼吸释放 R',model.resp)}
      <p>${model.net===0?'吸收与释放相抵，净交换为零。两种过程都在进行。':model.net>0?'吸收大于释放，叶片从外界净吸收 CO₂。':'释放大于吸收，叶片向外界净释放 CO₂。'}</p>
    </div>
    <table><thead><tr><th>条件</th><th>光强</th><th>净值 N</th><th>呼吸 R</th><th>总光合 G</th></tr></thead><tbody>
      ${row('当前',light,true)}${row('黑暗',0)}${row('弱光',20)}${row('补偿点',40)}${row('光照',400)}${row('强光',1200)}${row('更强光',1600)}
    </tbody></table>
    <p class="muted">光强为 μmol 光子·m⁻²·s⁻¹，三项速率为 μmol CO₂·m⁻²·s⁻¹。点条件名称可取用该光强。</p>
    ${index===6?`<h3>一昼夜的累计量</h3><p>光照 ${hours} 小时：${fmt(budget.day,true)}<br>黑暗 ${24-hours} 小时：${fmt(budget.night,true)}<br>全天合计：<b>${fmt(budget.sum,true)}</b> mmol CO₂·m⁻²。</p><p class="muted">按未舍入速率计算，分项相加可能有舍入差异。</p>`:
      '<h3>同样增加 400 光强</h3><p>0 到 400：净吸收速率上升约 13.0。<br>1200 到 1600：只上升约 0.55（按未舍入值）。<br>强光段的响应明显趋缓。</p>'}
    <p class="muted">教学模型取 R＝2.0，不考虑光呼吸。这里只比较同一叶片单位面积的收支。</p>`,'wide');
}
function graphDialog(){
  if(current.hide){toast('请先显示读数，再放大曲线。');return}
  pop('graph','光响应曲线',`<div class="big-readout"></div><p class="axis-label">纵轴：速率（μmol CO₂·m⁻²·s⁻¹）</p>
    <div id="large-graph" class="curve-frame"></div>
    <p class="axis-label">横轴：光强（μmol 光子·m⁻²·s⁻¹）<span class="axis-comp">○ 补偿点 40</span></p>
    <div class="big-options">
      <button class="switch" data-do="gross" aria-pressed="false"><i></i>叠加总光合</button>
      <button class="switch" data-do="weak" aria-pressed="false"><i></i>弱光放大</button>
    </div>
    <p class="muted">点按或拖动曲线区域调光。实线为净光合，虚线为总光合。光强超过 160 时，选择弱光放大会先调至 40。</p>`,'wide chart-dialog');
  connectGraph($('#large-graph'));refreshGraphDialog();
}
function refreshGraphDialog(){
  if(!sheet.open||sheet.dataset.kind!=='graph')return;
  const s=current,m=photo(s.light);
  $('#sheet .big-readout').innerHTML=`<span>光强 <b>${s.light}</b></span><span>净光合 <b>${fmt(m.net,true)}</b></span>${s.gross?`<span>总光合 <b>${fmt(m.gross)}</b></span>`:''}`;
  for(const k of ['weak','gross'])$('[data-do="'+k+'"]',sheet).setAttribute('aria-pressed',badge(s[k]));
  renderGraph($('#large-graph'),true);
}
function quizBegin(){
  quiz={course:current.lesson,n:0,answers:[]}; testQuestion();
}
function testQuestion(){
  const {course,n,answers}=quiz,q=course.quiz[n],picked=answers[n],answered=picked!==undefined;
  const items=q.a.map((answer,i)=>{
    const css=answered&&i===q.ok?'correct':answered&&picked===i?'incorrect':'';
    return `<button class="option ${css}" data-option="${i}" ${answered?'disabled':''}>
      <i>${String.fromCharCode(65+i)}</i><span>${answer}</span>${css?icon(i===q.ok?'yes':'close'):''}</button>`;
  }).join('');
  pop('test','随堂测验',`<div class="test-meta"><span>${course.title}</span><span>第 ${n+1} / ${course.quiz.length} 题</span></div>
    <h3 class="test-q">${q.q}</h3>
    ${!isLight()?'':'<p class="muted">速率单位：μmol CO₂·m⁻²·s⁻¹。忽略光呼吸，光下与暗中呼吸速率相同。</p>'}
    <div class="options">${items}</div>
    ${answered?`<div class="feedback" role="status"><strong>${picked===q.ok?'回答正确':'再想一想'} · 正确选项 ${String.fromCharCode(65+q.ok)}</strong><p>${q.why}</p></div>`:''}
    <div class="dialog-actions">${textButton('next-question','',n===course.quiz.length-1?'查看结果':'下一题','primary',answered?'':'disabled')}</div>`,'test-dialog');
  if(answered) $('.feedback',sheet)?.scrollIntoView({block:'nearest'});
}
function result(){
  const {course,answers}=quiz;
  const correct=course.quiz.filter((q,i)=>q.ok===answers[i]).length;
  const rows=course.quiz.map((q,i)=>`<div class="review-row">
    <div class="review-head">第 ${i+1} 题 · ${answers[i]===q.ok?'正确':'需复习'}<button data-jump="${q.step}">回看 · ${course.steps[q.step].short}</button></div>
    <p>${q.q}</p><b>${answers[i]===q.ok?'答案：':'你的选择：'+q.a[answers[i]]+'　正确答案：'}${q.a[q.ok]}</b>
    <p class="muted">${q.why}</p>
  </div>`).join('');
  pop('result','本次结果',`<div class="score"><strong>${correct} / ${course.quiz.length}</strong><span>答对题数</span>
    ${textButton('quiz','rotate','再测一次')}</div>${rows}
    <div class="dialog-actions">${textButton('close','','回到课堂','primary')}</div>`,'test-dialog');
}
function projectMode(){
  const s=current;if(!s)return;
  s.large=!s.large;
  document.body.classList.toggle('projection',s.large);
  const b=$('[data-do="project"]');b.setAttribute('aria-pressed',badge(s.large));
  b.setAttribute('aria-label',s.large?'显示问题栏':'专注演示');
  b.innerHTML=icon(s.large?'cue':'desk')+'<span>'+(s.large?'显示问题':'专注')+'</span>';
  if(isLight())requestAnimationFrame(()=>renderGraph());
  window.scrollTo(0,0);reflectPane();
}
/* 窄屏把任务放到模型下方，底栏保留往返入口。 */
function reflectPane(){
  if(!current||window.innerWidth>=960)return;
  const b=$('[data-do="pane"]');
  if(!b)return;
  const bar=$('.nav'),box=bar.getBoundingClientRect();
  const height=Math.ceil(box.height)+'px';
  if(app.style.getPropertyValue('--nav-foot')!==height)app.style.setProperty('--nav-foot',height);
  const samePage=document.documentElement.scrollHeight<=window.innerHeight+2;
  b.hidden=samePage;
  bar.classList.toggle('same-page',samePage);
  const onQ=!current.large&&window.scrollY>2&&$('.inquiry').getBoundingClientRect().top<box.top-64;
  if(b.dataset.on===String(onQ))return;
  b.dataset.on=String(onQ);
  b.setAttribute('aria-label',onQ?'回到演示模型':'跳到观察问题');
  b.innerHTML=icon(onQ?'cube':'cue')+'<span>'+(onQ?'模型':'问题')+'</span>';
}
function alternatePane(){
  const toModel=$('[data-do="pane"]').dataset.on==='true';
  if(toModel)window.scrollTo(0,0);
  else{
    if(current.large)projectMode();
    $('.inquiry').scrollIntoView({block:'start'});
  }
  reflectPane();
}
function changeMask(){
  current.hide=!current.hide;
  if(current.hide){current.reveal=false;current.answer=null;}
  if(isAtlas()){
    inspect(null);
    inquiry(true);
    if(!current.reveal)announceAtlas(current.hide?'读数与提示已隐藏。':'已显示读数与提示。');
  }else if(current.hide)inquiry();
  controls();metrics();if(!isM())main.set(sceneFor());
}
function choosePrediction(index){
  const s=current;
  s.answer=index;s.reveal=index===null?!s.reveal:true;
  if(s.reveal&&s.hide){changeMask();}
  inquiry(true);
  if(index!==null){
    const guess=$('[data-guess="'+index+'"]');guess?.focus({preventScroll:true});
  }else $('[data-do="show"]')?.focus({preventScroll:true});
  if(s.reveal){
    const x=$('.reason');
    if(x)x.scrollIntoView({block:'nearest',behavior:'instant'});
  }else $('.inquiry').scrollTop=0;
}
function resetAll(){
  const c=current.lesson;
  stateStore.set(c.id,fresh(c));classroom(c,0);toast('已回到第一步，并恢复默认视角和参数。');
}
function action(key){
  clearNotice();
  if(key==='fullscreen'){toggleFull();return;}
  if(key==='guide'){help();return;}
  if(key==='close'){sheet.close();return;}
  if(key==='clear'){keyword='';menuBook='全部';$('#search').value='';find();return;}
  const s=current;if(!s)return;
  if(!['play','project'].includes(key))pause();
  switch(key){
    case 'prev': setStep(s.index-1); break;
    case 'next': if(s.index===s.lesson.steps.length-1)quizBegin();else setStep(s.index+1);break;
    case 'play':play();break;
    case 'pane':alternatePane();break;
    case 'project': projectMode();break;
    case 'reset': resetAll();break;
    case 'teacher':teaching();break;
    case 'larger':main.zoom(1.16);break;
    case 'smaller':main.zoom(1/1.16);break;
    case 'center':main.reset();inspect(null);break;
    case 'inspect-off':inspect(null);break;
    case 'diagram':if(isAtlas()){s.diagram=!s.diagram;atlasControls();inspect(null);main.set(sceneFor());}break;
    case 'mask':changeMask();break;
    case 'show':choosePrediction(null);break;
    case 'exchange':case 'flip':toggleChoice(key);break;
    case 'counts':if(s.hide)toast('请先显示读数，再打开数量对照。');else table();break;
    case 'count-bars':countChart();break;
    case 'baseline':setStep(s.index);break;
    case 'ledger':if(s.hide)toast('请先显示读数，再打开收支表。');else ledger();break;
    case 'brighter':changeLight(s.light+5,'tap');break;
    case 'dimmer':changeLight(s.light-5,'tap');break;
    case 'gross':
      if(s.hide)changeMask();
      s.gross=!s.gross;controls();refreshGraphDialog();break;
    case 'weak':
      if(s.hide)changeMask();
      s.weak=!s.weak;
      if(s.weak&&s.light>160){
        changeLight(40);toast('已调至补偿点 40，放大光强 0 至 160。');
      }
      controls();refreshGraphDialog();break;
    case 'inspect-chart':graphDialog();break;
    case 'quiz':quizBegin();break;
    case 'next-question':if(quiz&&quiz.answers[quiz.n]!==undefined){if(quiz.n+1===quiz.course.quiz.length)result();else{quiz.n++;testQuestion();}}break;
  }
}
document.addEventListener('click',e=>{
  if(e.target===sheet){
    const b=sheet.getBoundingClientRect(),x=e.clientX,y=e.clientY;
    if(x<b.left||x>b.right||y<b.top||y>b.bottom)sheet.close();
    return;
  }
  const target=e.target.closest('button');if(!target||target.disabled)return;
  const d=target.dataset;
  if(d.do){action(d.do);return;}
  if('book' in d){menuBook=d.book;find();return;}
  if(!current)return;
  pause();
  if('step' in d){setStep(Number(d.step));return;}
  if(isAtlas()&&'condition' in d){current.comparison=!!Number(d.condition);current.reveal=false;current.answer=null;inspect(null);controls();metrics();inquiry();main.set(sceneFor());announceAtlas('已切换：'+condition(current.lesson)[Number(current.comparison)]+'。');return;}
  if(isAtlas()&&'pin' in d){if(current.diagram){$('#atlas-diagram').querySelectorAll('.atlas-diagram-row')[Number(d.pin)]?.scrollIntoView({block:'nearest'});}else inspect(current._frame.pins[Number(d.pin)]);return;}
  if('jump' in d){sheet.close();setStep(Number(d.jump));return;}
  if('use' in d){sheet.close();changeLight(Number(d.use),'preset');return;}
  if('guess' in d){clearNotice();choosePrediction(Number(d.guess));return;}
  if('filter' in d){
    current.select=d.filter==='all'?null:Number(d.filter);controls();main.set(sceneFor());inspect(null);return;
  }
  if('light' in d){changeLight(Number(d.light),'preset');return;}
  if('option' in d&&quiz&&quiz.answers[quiz.n]===undefined){quiz.answers[quiz.n]=Number(d.option);testQuestion();return;}
});
document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.metaKey||e.altKey||e.ctrlKey||sheet.open||e.target.matches('input,textarea,select,[contenteditable]'))return;
  const k=e.key.toLowerCase();
  if(k==='escape'&&document.body.classList.contains('window-full')){document.body.classList.remove('window-full');reflectFull();return;}
  if(k==='f'){e.preventDefault();toggleFull();return;}
  if(!current)return;
  const keys={arrowleft:'prev',arrowright:'next',r:'center',h:'mask',p:'project'};
  if(k===' '&&!e.target.closest('button,a')){e.preventDefault();if(!e.repeat)action('play');}
  if(k==='escape'){
    if(!$('#inspector').hidden)inspect(null);else if(current.large)projectMode();else pause();
  }
  if(keys[k]){e.preventDefault();if(!e.repeat)action(keys[k]);}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
document.addEventListener('fullscreenchange',reflectFull);document.addEventListener('webkitfullscreenchange',reflectFull);
window.addEventListener('hashchange',route);
window.addEventListener('scroll',reflectPane,{passive:true});
window.addEventListener('resize',()=>{reflectPane();if(isLight()){renderGraph();refreshGraphDialog();}});
route();
})();
