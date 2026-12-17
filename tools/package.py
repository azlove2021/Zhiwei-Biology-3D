#!/usr/bin/env python3
"""知微课件 · 仅用 Python 标准库打包，所有产物在项目外。"""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import re
import subprocess
import tempfile
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
VERSION = '2.0.0'
STEM = 'Zhiwei-Biology-3D-v' + VERSION
SCRIPTS = ('model.js', 'course.js', 'studio.js', 'illustrations.js', 'atlas-core.js', 'atlas-life.js', 'atlas-cell.js', 'atlas-system.js', 'atlas-covers.js', 'atlas-data.js', 'classroom.js')
WEB = ('index.html', 'biology.css', 'mark.svg') + SCRIPTS
SOURCE = ('README.md', 'docs/备课与板书.md', 'docs/开发与扩课.md',
          'tools/verify.cjs', 'tools/package.py', 'tools/离线使用说明.txt', 'tools/atlas-data.py', 'tools/atlas-covers.cjs', 'docs/全套课堂导览.md', 'docs/教材映射与教学审查.md', 'curriculum/lessons-01-a.json', 'curriculum/lessons-02-b.json', 'curriculum/lessons-03-c.json')

def checksum(b):
    return hashlib.sha256(b).hexdigest()

def content(path):
    if not path.is_file() or path.is_symlink():
        raise RuntimeError(f'源文件缺少或非普通文件：{path.name}')
    return path.read_bytes()

def text(path):
    return content(path).decode('utf-8').replace('\r\n', '\n')

def single_html():
    html = text(DIST / 'index.html')
    css = text(DIST / 'biology.css')
    mark = 'data:image/svg+xml;base64,' + base64.b64encode(content(DIST / 'mark.svg')).decode()
    if '</style' in css.lower() or re.search(r'@import|url\s*\(', css, re.I):
        raise ValueError('CSS 必须自包含。')
    html = html.replace('  <link rel="stylesheet" href="biology.css">', '  <style>\n' + css + '</style>')
    html = html.replace('href="mark.svg"', 'href="' + mark + '"')
    tags = re.findall(r'  <script src="([^"]+)" defer></script>\n', html)
    if tuple(tags) != SCRIPTS:
        raise ValueError('检查 HTML 的脚本次序与打包白名单。')
    blocks, digests = [], []
    for name in tags:
        html = html.replace('  <script src="' + name + '" defer></script>\n', '')
        code = '\n' + text(DIST / name).replace('src="mark.svg"', 'src="' + mark + '"')
        if '</script' in code.lower():
            raise ValueError('内联脚本中出现意外闭合标签：' + name)
        blocks.append('<script>' + code + '</script>')
        digests.append("'sha256-" + base64.b64encode(hashlib.sha256(code.encode()).digest()).decode() + "'")
    # 禁止运行时加载任何外部资源。点击“备课参考”另开链接除外。
    csp = ("default-src 'none'; base-uri 'none'; object-src 'none'; form-action 'none'; "
           "connect-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src " + ' '.join(digests))
    html = html.replace('  <meta charset="utf-8">', '  <meta charset="utf-8">\n'
                        '  <meta http-equiv="x-dns-prefetch-control" content="off">\n'
                        '  <meta http-equiv="Content-Security-Policy" content="' + csp + '">')
    # 内联 classic script 无 defer；须在 #app、#sheet 等节点后运行。
    html = html.replace('</body>', '\n'.join(blocks) + '\n</body>')
    if 'mark.svg' in html or re.search(r'<script\s+src=|rel="stylesheet"|<img\s+src="(?!data:)', html):
        raise ValueError('单页版仍含外部资源。')
    return html.encode('utf-8')

def packed(target, entries):
    with ZipFile(target, 'w', ZIP_DEFLATED, compresslevel=9) as z:
        for name, data in sorted(entries.items()):
            info = ZipInfo(name, (2026, 12, 17, 0, 0, 0))
            info.external_attr, info.create_system, info.compress_type = 0o100644 << 16, 3, ZIP_DEFLATED
            z.writestr(info, data, compresslevel=9)
    with ZipFile(target) as z:
        if z.testzip() or set(z.namelist()) != set(entries) or any(z.read(k) != v for k, v in entries.items()):
            raise ValueError('归档回读不同。')

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('output', type=Path, help='项目以外的产物目录')
    ap.add_argument('--single-only', action='store_true', help='只生成一个可独立打开的 HTML')
    args = ap.parse_args()
    out = args.output.resolve()
    if out == ROOT or ROOT in out.parents:
        ap.error('请选择项目外的目录。')
    out.mkdir(parents=True, exist_ok=True)
    one = out / (STEM + '.html')
    one.write_bytes(single_html())
    if args.single_only:
        print(one.name, one.stat().st_size, checksum(one.read_bytes()))
        return
    if set(p.name for p in DIST.iterdir()) != set(WEB):
        raise RuntimeError('dist 内容不在发布白名单内。请检查是否遗留预览文件。')
    web = {n: content(DIST / n) for n in WEB}
    bundle = out / (STEM + '-Offline.zip')
    packed(bundle, {**web, '使用说明.txt': content(ROOT / 'tools/离线使用说明.txt'),
                    '备课与板书.md': content(ROOT / 'docs/备课与板书.md'), '全套课堂导览.md': content(ROOT / 'docs/全套课堂导览.md')})
    source = out / (STEM + '-Source.zip')
    packed(source, {**{'dist/' + n: b for n, b in web.items()},
                    **{n: content(ROOT / n) for n in SOURCE}})
    # 两个 ZIP 分别解压，按 file: URL 从中文与空格路径复跑同一套无浏览器校验。
    with tempfile.TemporaryDirectory(prefix='生物课堂 离线复验 ') as temp:
        for target, prefix in [(bundle, ''), (source, 'dist')]:
            dest = Path(temp) / ('课件 复核 ' + target.stem)
            with ZipFile(target) as z:
                z.extractall(dest)
            run = 'node', str(ROOT/'tools/verify.cjs'), str(dest / prefix), str(one)
            subprocess.run(run, check=True)
    def rec(f):
        return {'name': f.name, 'bytes': f.stat().st_size, 'sha256': checksum(content(f))}
    data = {'version': VERSION, 'files': [rec(f) for f in (one, bundle, source)],
            'web': {n: checksum(b) for n, b in sorted(web.items())},
            'archive_recheck': 'passed: CRC + SHA-256 + Unicode/spaces + local file URL scripts and models'}
    (out / (STEM + '-SHA256.json')).write_text(json.dumps(data, indent=2, ensure_ascii=False)+'\n', encoding='utf-8')
    print(json.dumps(data, ensure_ascii=False, indent=2))

if __name__ == '__main__':
    main()
