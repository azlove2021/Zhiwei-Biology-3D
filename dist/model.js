/* 模型只处理科学数据，画面、读数、数量表与判题共用同一个入口。 */
(function (root) {
  'use strict';
  const names = ['复制前','复制后','前期Ⅰ','中期Ⅰ','后期Ⅰ','末期Ⅰ','前期Ⅱ','中期Ⅱ','后期Ⅱ','末期Ⅱ'];
  const clamp = (x,a,b) => Math.max(a,Math.min(b,x));
  const round = (x,c=1) => {
    const m=10**c, y=Math.round(x*m)/m;
    return y === 0 ? 0 : y;
  };
  function pairCode(pair,parent) { return (pair ? '短' : '长')+(parent ? '父' : '母'); }
  function meiosis(stage, exchange=false, flip=false) {
    const i = clamp(Math.round(Number(stage)||0),0,9);
    const unitCount = i < 5 ? 1 : i < 9 ? 2 : 4;
    const replicated = i > 0 && i < 8;
    const units = Array.from({length:unitCount}, (_,idx)=>({idx,parts:[],chr:0,dna:0,sis:0}));
    const parts=[];
    for (let pair=0;pair<2;pair++) for (let parent=0;parent<2;parent++) {
      for(let sister=0;sister<(i===0?1:2);sister++) {
        const side = parent ^ Number(i >= 3 && flip && pair===1);
        const crossed = !!(exchange && i>=2 && pair === 0 && sister!==parent);
        const idx = i<5 ? 0 : i<9 ? side : side + 2*sister;
        const piece = {
          id:pair*4+parent*2+sister, idx,pair,parent,sister,side,crossed,
          label:pairCode(pair,parent), tipParent:crossed ? 1-parent : parent
        };
        const unit=units[idx];
        unit.parts.push(piece); unit.dna++;
        if (!replicated || sister===0) unit.chr++;
        if (replicated) unit.sis++;
        parts.push(piece);
      }
    }
    return {stage:i,name:names[i],replicated,parts,units,cells:units.length,chr:units[0].chr,dna:units[0].dna,sis:units[0].sis};
  }

  // 固定同一叶片、面积基准、温度和外界 CO₂。指数曲线只为教学，非物种拟合。
  const TIME=40, ASYM=20, RESP=2, I_MAX=1600, STEP=5;
  function photo(value) {
    const light=clamp(Number(value)||0,0,I_MAX);
    const gross = Math.abs(light-TIME)<1e-9 ? RESP : ASYM*(1-0.9**(light/TIME));
    const net=gross-RESP;
    return {light,gross,resp:RESP,net,flow:net>0?'净吸收':net<0?'净释放':'净交换为零'};
  }
  function setLight(value) {return clamp(Math.round((Number(value)||0)/STEP)*STEP,0,I_MAX);}
  function carbonDay(light,hours) {
    const h=clamp(Number(hours)||0,0,24), {net}=photo(light);
    // μmol·m⁻²·s⁻¹ × h × 3600 s/h ÷ 1000 μmol/mmol。
    const day = net*h*3.6, night = -RESP*(24-h)*3.6;
    return {day,night,sum:day+night};
  }
  function valueText(v, signed=false, n=1) {
    const x=round(v,n);
    return (x<0?'−':(x>0&&signed?'+':''))+Math.abs(x).toFixed(n);
  }
  root.BioModels={meiosis,photo,carbonDay,clamp,round,setLight,valueText,names,STEP,I_MAX,RESP,ASYM,TIME};
})(globalThis);
