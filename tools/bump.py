#!/usr/bin/env python3
"""버전을 올립니다: python3 tools/bump.py 309
index.html 제목, README 첫 줄, 그리고 index.html 의 js/css 주소 뒤 ?v=309 를 한 번에 바꿉니다.
(GitHub Pages 는 파일을 10분쯤 캐시하므로, 주소에 버전을 붙여야 새 버전이 올라간 직후에도 옛 js 가 섞이지 않습니다)"""
import re, os, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
n = sys.argv[1].lstrip('v')
assert n.isdigit(), '숫자 버전을 넣으세요'
p = os.path.join(root, 'index.html'); s = open(p, encoding='utf-8').read()
s = re.sub(r'(<title>Extract Zero v)\d+', lambda m: m.group(1) + n, s)
s = re.sub(r'((?:src|href)="(?:js|css)/[^"?]+)(?:\?v=\d+)?"', lambda m: m.group(1) + '?v=' + n + '"', s)
open(p, 'w', encoding='utf-8').write(s)
p = os.path.join(root, 'README.md'); s = open(p, encoding='utf-8').read()
s = re.sub(r'\(v\d+,', '(v' + n + ',', s, count=1)
open(p, 'w', encoding='utf-8').write(s)
print('bumped to v' + n)
