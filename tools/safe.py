#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""記下「圖庫有、電腦也有備份」的圖:python3 -I tools/safe.py 電腦備份資料夾裡拿來的圖片包.zip …
ZIP 一定要是從電腦的備份資料夾讀來的那一份。每一張都重算編號,而且要跟圖庫裡的檔案一模一樣才算;有一張不對就整包不記。
遊戲「雲端用量 → 移出遊戲雲端」只會移出 safe.txt 裡的圖,照順序記做到第幾張,所以 safe.txt 只能往後加,不能排序、不能刪行。
要先推上圖庫、網頁更新好,再到遊戲裡按移出。2027-01-02 以前的舊圖沒有問過使用者,不要加。"""
import base64, hashlib, os, re, sys, zipfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MIME = {"webp": "image/webp", "png": "image/png", "jpg": "image/jpeg"}
P = os.path.join(ROOT, "safe.txt")
old = open(P).read().split() if os.path.exists(P) else []
seen, add = set(old), []
index = set(open(os.path.join(ROOT, "index.txt")).read().split("\n"))
for p in sys.argv[1:]:
    with zipfile.ZipFile(p) as z:
        for n in z.namelist():
            if re.fullmatch(r"bare/[0-9a-f]{12}\.webp", n): continue   # 補圖本來就不在遊戲雲端
            m = re.fullmatch(r"([0-9a-f]{32})\.(webp|png|jpg)", n)
            if not m: sys.exit(f"{p}:看不懂的檔名 {n},沒有記")
            d = z.read(n); h, x = m.groups(); f = os.path.join(ROOT, "b", h[:2], n)
            if hashlib.sha256(f"data:{MIME[x]};base64,{base64.b64encode(d).decode()}".encode()).hexdigest()[:32] != h: sys.exit(f"{p}:{n} 內容跟編號不符,沒有記")
            if f"{h} {x}" not in index or not os.path.exists(f) or open(f, "rb").read() != d: sys.exit(f"{p}:{n} 不在這一站的圖庫,沒有記")
            if h not in seen: seen.add(h); add.append(h)
open(P, "a").write("".join(h + "\n" for h in add))
print(f"新記 {len(add)} 張;共 {len(seen)} 張可以移出遊戲雲端")
