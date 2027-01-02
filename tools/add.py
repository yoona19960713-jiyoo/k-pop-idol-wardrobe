#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把遊戲匯出的圖片包加進圖庫:python3 -I tools/add.py 圖片包.zip …
每一張都重算編號,對不上就整包不加。已經有的跳過。最後重寫 index.txt。
髮型補圖放在 ZIP 裡的 bare/<衣服圖編號前 12 碼>.webp,會另外記進 bare.txt。
一站最多放到 900 MB(GitHub Pages 上限 1 GB),超過就不加:開下一站 k-pop-idol-wardrobe-2…(檔案格式一樣,tools 整個複製過去),
再把站名加進第一站的 sites.txt。"""
import base64, hashlib, os, re, sys, zipfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MIME = {"webp": "image/webp", "png": "image/png", "jpg": "image/jpeg"}
LIMIT = 900 * 1048576
new, bare = {}, {}
for p in sys.argv[1:]:
    with zipfile.ZipFile(p) as z:
        for n in z.namelist():
            if b := re.fullmatch(r"bare/([0-9a-f]{12})\.webp", n):
                d = z.read(n); h = hashlib.sha256(f"data:image/webp;base64,{base64.b64encode(d).decode()}".encode()).hexdigest()[:32]; new[h, "webp"] = d; bare[b[1]] = h; continue
            m = re.fullmatch(r"([0-9a-f]{32})\.(webp|png|jpg)", n)
            if not m: sys.exit(f"{p}:看不懂的檔名 {n}")
            d = z.read(n); h, x = m.groups()
            if hashlib.sha256(f"data:{MIME[x]};base64,{base64.b64encode(d).decode()}".encode()).hexdigest()[:32] != h: sys.exit(f"{p}:{n} 內容跟編號不符")
            new[h, x] = d
have = sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(os.path.join(ROOT, "b")) for f in fs)
more = sum(len(d) for (h, x), d in new.items() if not os.path.exists(os.path.join(ROOT, "b", h[:2], f"{h}.{x}")))
if have + more > LIMIT: sys.exit(f"這一站放不下:現在 {have/1048576:.0f} MB,再加 {more/1048576:.0f} MB 會超過 900 MB。請開下一站。一張都沒有加")
add = 0
for (h, x), d in new.items():
    f = os.path.join(ROOT, "b", h[:2], f"{h}.{x}")
    if os.path.exists(f): continue
    os.makedirs(os.path.dirname(f), exist_ok=True); open(f, "wb").write(d); add += 1
L, size = [], 0
for d, _, fs in os.walk(os.path.join(ROOT, "b")):
    for f in fs: h, x = f.split("."); L.append(f"{h} {x}"); size += os.path.getsize(os.path.join(d, f))
open(os.path.join(ROOT, "index.txt"), "w").write("".join(l + "\n" for l in sorted(L)))
if bare:
    p = os.path.join(ROOT, "bare.txt"); old = dict(l.split() for l in open(p)) if os.path.exists(p) else {}; old.update(bare)
    open(p, "w").write("".join(f"{k} {v}\n" for k, v in sorted(old.items()))); print(f"髮型補圖 {len(bare)} 張,共 {len(old)} 張")
print(f"新增 {add} 張;圖庫共 {len(L)} 張、{size/1048576:.1f} MB")
