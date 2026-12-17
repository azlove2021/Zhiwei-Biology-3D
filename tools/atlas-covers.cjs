/* 渲染 18 张封面：来自课件自己的三维网格，不联网、不用外部素材。 */
'use strict';const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),z=require('node:zlib');
const root=path.join(__dirname,'..','dist'),cx=vm.createContext({});
for(const n of ['model','studio','atlas-core','atlas-life','atlas-cell','atlas-system'])vm.runInContext(fs.readFileSync(path.join(root,n+'.js'),'utf8'),cx);
const {Software,project}=cx.ZWStudio, out={},crc=(a)=>{let c=0xffffffff;for(const b of a){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;};
function chunk(tag,data){let a=Buffer.alloc(12+data.length);a.writeUInt32BE(data.length);a.write(tag,4);data.copy(a,8);a.writeUInt32BE(crc(a.subarray(4,8+data.length)),8+data.length);return a;}
for(const id of cx.Atlas3D.courses.keys()){
 let w=460,h=218,st={ 'light-carbon':2,'gene-expression':3,fermentation:2,transport:2,mitosis:2,respiration:2,'dna-copy':2,'cell-atlas':2,secretion:2,'protein-fold':2,'nerve-signal':3,'reflex-arc':2,'internal-environment':2,phototropism:3,immunity:1,'community-layers':2,succession:3,'carbon-energy':2}[id],alt=['transport','nerve-signal','phototropism','immunity'].includes(id),data;
 const frame=cx.Atlas3D.scene(id,st,alt,{thumb:true});const proj=project(w,h,frame,{yaw:-.11,pitch:.16,roll:.015,zoom:1.16,ox:0,oy:.025});
 const soft=new Software({getContext:()=>({canvas:{width:w,height:h},createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4),width:w,height:h}),putImageData:img=>data=img.data})});soft.draw(frame.mesh,proj,1);
 // Adaptive difference rows improve the compact offline package.
 const rows=Buffer.alloc(h*(1+w*4));for(let y=0;y<h;y++){let at=y*(1+w*4);rows[at]=1;for(let i=0;i<w*4;i++){let j=y*w*4+i;rows[at+i+1]=(data[j]-(i<4?0:data[j-4]))&255;}}
 const hdr=Buffer.alloc(13);hdr.writeUInt32BE(w);hdr.writeUInt32BE(h,4);hdr[8]=8;hdr[9]=6;
 const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',hdr),chunk('IDAT',z.deflateSync(rows,{level:9})),chunk('IEND',Buffer.alloc(0))]);out[id]=png.toString('base64');soft.destroy();
}
fs.writeFileSync(path.join(root,'atlas-covers.js'),'/* 仅含本项目现场模型生成的静态封面。 */\nglobalThis.AtlasCovers='+JSON.stringify(out)+';\n');console.log('covers',Object.keys(out).length);
