# Blood Connect – আইকন প্যাক

## ফাইলগুলো
```
icons/icon-192.png            ← অ্যাপ আইকন (ছোট)
icons/icon-512.png            ← অ্যাপ আইকন (বড়)
icons/icon-maskable-512.png   ← অ্যান্ড্রয়েডের গোল/স্কোয়ার কাটার জন্য
icons/apple-touch-icon.png    ← iPhone হোম স্ক্রিন
icons/favicon-32.png, favicon.ico ← ব্রাউজার ট্যাব
manifest.webmanifest          ← "Add to Home Screen" অ্যাপের তথ্য
head-snippet.html             ← পেজে বসানোর ট্যাগ
apply_icon.py                 ← সব পেজে অটো বসানোর স্ক্রিপ্ট
```

## GitHub-এ বসানোর নিয়ম
1. `icons` ফোল্ডার আর `manifest.webmanifest` আপনার repo-র **রুটে** (index.html-এর পাশে) আপলোড করুন।
2. এবার আইকন ট্যাগ বসান, দুইভাবে করা যায়:
   - **সহজ উপায়:** `head-snippet.html`-এর লেখাটা কপি করে প্রতিটি পেজের `<head>`-এর ভেতরে পেস্ট করুন
     (index.html, donor-registration.html, donor-profile.html, receiver-login.html, admin.html)।
   - **অটো উপায় (কম্পিউটারে):** repo ক্লোন করে `apply_icon.py` রুটে রেখে `python3 apply_icon.py` চালান, তারপর commit ও push করুন।
3. ১–২ মিনিট পর সাইট রিফ্রেশ করুন (Ctrl+Shift+R)। ট্যাবে আইকন দেখা যাবে।

## ফোনে অ্যাপের মতো ইনস্টল
- অ্যান্ড্রয়েড Chrome: ⋮ মেনু → "Add to Home screen" / "Install app"
- iPhone Safari: Share → "Add to Home Screen"

## নোট
- পাথগুলো relative, তাই `…github.io/blood-connect/` সাবফোল্ডারেও ঠিকমতো কাজ করবে।
- ব্রাউজারে আইকন না বদলালে ক্যাশ মুছুন, পুরনো favicon কিছুক্ষণ থেকে যায়।
