#!/usr/bin/env python3
"""repo-র সব .html ফাইলের <head>-এ আইকন ট্যাগ বসিয়ে দেয়।
ব্যবহার: repo ফোল্ডারে (যেখানে index.html আছে) এই ফাইল রেখে চালান:  python3 apply_icon.py
বারবার চালালেও ডুপ্লিকেট হবে না।"""
import pathlib, re
root = pathlib.Path(__file__).parent
snippet = (root / "head-snippet.html").read_text(encoding="utf-8")
START, END = "<!-- Blood Connect icon (start) -->", "<!-- Blood Connect icon (end) -->"
done = 0
for f in sorted(root.rglob("*.html")):
    if f.name == "head-snippet.html":
        continue
    txt = f.read_text(encoding="utf-8")
    # পুরনো বসানো ব্লক থাকলে আগে মুছে ফেলি
    txt = re.sub(re.escape(START) + r".*?" + re.escape(END) + r"\n?", "", txt, flags=re.S)
    # সাবফোল্ডারের পেজ হলে পাথের আগে ../ বসবে
    depth = len(f.relative_to(root).parts) - 1
    s = snippet.replace('href="', 'href="' + "../" * depth)
    # পুরনো favicon লাইন থাকলে বাদ
    txt = re.sub(r'\s*<link[^>]+rel=["\'](?:shortcut )?icon["\'][^>]*>', "", txt, flags=re.I)
    if re.search(r"</head>", txt, re.I):
        txt = re.sub(r"</head>", s + "</head>", txt, count=1, flags=re.I)
        f.write_text(txt, encoding="utf-8"); done += 1; print("✔", f.relative_to(root))
    else:
        print("✘ <head> পাওয়া যায়নি:", f.relative_to(root))
print(f"\nমোট {done}টি পেজে আইকন যোগ হয়েছে।")
