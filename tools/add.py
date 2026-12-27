#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把遊戲匯出的圖片包加進圖庫:python3 -I tools/add.py 圖片包.zip …
每一張都重算編號,對不上就整包不加。已經有的跳過。最後重寫 index.txt。"""
import base64, hashlib, os, re, sys, zipfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MIME = {"webp": "image/webp", "png": "image/png", "jpg": "image/jpeg"}
new = {}
for p in sys.argv[1:]:
    with zipfile.ZipFile(p) as z:
        for n in z.namelist():
            m = re.fullmatch(r"([0-9a-f]{32})\.(webp|png|jpg)", n)
            if not m: sys.exit(f"{p}:看不懂的檔名 {n}")
            d = z.read(n); h, x = m.groups()
            if hashlib.sha256(f"data:{MIME[x]};base64,{base64.b64encode(d).decode()}".encode()).hexdigest()[:32] != h: sys.exit(f"{p}:{n} 內容跟編號不符")
            new[h, x] = d
add = 0
for (h, x), d in new.items():
    f = os.path.join(ROOT, "b", h[:2], f"{h}.{x}")
    if os.path.exists(f): continue
    os.makedirs(os.path.dirname(f), exist_ok=True); open(f, "wb").write(d); add += 1
L, size = [], 0
for d, _, fs in os.walk(os.path.join(ROOT, "b")):
    for f in fs: h, x = f.split("."); L.append(f"{h} {x}"); size += os.path.getsize(os.path.join(d, f))
open(os.path.join(ROOT, "index.txt"), "w").write("".join(l + "\n" for l in sorted(L)))
print(f"新增 {add} 張;圖庫共 {len(L)} 張、{size/1048576:.1f} MB")
