"""将原创的科学审阅文本编译为离线可读的经典脚本，用于 file: 与网站。"""
from pathlib import Path
import json
root=Path(__file__).resolve().parents[1]
rows=[]
for p in sorted((root/'curriculum').glob('lessons-*.json')): rows.extend(json.loads(p.read_text()))
assert len(rows)==18 and len({r['id'] for r in rows})==18
types=['能量耦联','信息传递','物质去向','双向通量','时空计数','空间接力','分子复制','结构比较','分泌通路','空间构象','信号传播','反射通路','物质交换','差异生长','免疫记忆','空间分层','路径比较','双重示踪']
for r,typ in zip(rows,types):
 r.update(template='atlas',type=typ,time='8–12 分钟')
 assert len(r['steps'])==4 and len(r['quiz'])==3
 assert all(s['picks'][s['ok']] and s['cue'] and s['observe'] for s in r['steps'])
 assert all(q['a'][q['ok']] and r['steps'][q['step']] for q in r['quiz'])
 assert all(v.startswith('https://') for _,v in r['refs'])
 # 所有富文字渲染处仅接收静态审阅过的文字，无 HTML。
 for q in [r['title'],r['boundary'],r['overview']]+[s[v] for s in r['steps'] for v in ['why','observe','question','cue']]:
  assert '<' not in q or '&lt;' in q
out=json.dumps(rows,ensure_ascii=False,separators=(',',':'))
(root/'dist'/'atlas-data.js').write_text('/* 教材映射与原创教案；源文本见 curriculum/。 */\n(()=>{for(const c of '+out+') {if(!Atlas3D.courses.has(c.id))throw Error("课件缺少空间模型");BioCourse.register(c);}})();\n')
