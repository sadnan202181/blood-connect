/* Member তালিকা ফাইল (PDF / Excel .xlsx / CSV) থেকে পড়ার সহায়ক - সব কাজ ব্রাউজারেই হয় */
var BCM = (function () {
  var TYPE_RE = { student: /student|শিক্ষার্থী|ছাত্র/i, teacher: /teacher|শিক্ষক/i, staff: /staff|কর্মচারী|কর্মকর্তা/i };
  function clean(v) { return String(v == null ? "" : v).replace(/\s+/g, " ").trim(); }
  function typeOf(v) { for (var k in TYPE_RE) if (TYPE_RE[k].test(v)) return k; return ""; }

  function parseCsv(text) {
    var rows = [], row = [], cur = "", q = false;
    text = text.replace(/^\uFEFF/, "");
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"') q = true;
      else if (c === "," || c === "\t" || c === ";") { row.push(cur); cur = ""; }
      else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cur); cur = ""; rows.push(row); row = []; }
      else cur += c;
    }
    if (cur !== "" || row.length) { row.push(cur); rows.push(row); }
    return rows;
  }

  async function unzip(buf) {
    var u8 = new Uint8Array(buf), dv = new DataView(buf), files = {}, e = -1, dec = new TextDecoder();
    for (var i = u8.length - 22; i >= Math.max(0, u8.length - 70000); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error("not-xlsx");
    var n = dv.getUint16(e + 10, true), p = dv.getUint32(e + 16, true);
    for (var k = 0; k < n; k++) {
      var nl = dv.getUint16(p + 28, true), el = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true);
      files[dec.decode(u8.subarray(p + 46, p + 46 + nl))] = { method: dv.getUint16(p + 10, true), csize: dv.getUint32(p + 20, true), off: dv.getUint32(p + 42, true) };
      p += 46 + nl + el + cl;
    }
    return {
      files: files,
      read: async function (name) {
        var f = files[name]; if (!f) return null;
        var start = f.off + 30 + dv.getUint16(f.off + 26, true) + dv.getUint16(f.off + 28, true);
        var data = u8.subarray(start, start + f.csize);
        if (f.method !== 0) {
          var s = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
          data = new Uint8Array(await new Response(s).arrayBuffer());
        }
        return dec.decode(data);
      }
    };
  }
  function colIdx(ref) { var m = /^([A-Z]+)/.exec(ref || "A"), n = 0; for (var i = 0; i < m[1].length; i++) n = n * 26 + m[1].charCodeAt(i) - 64; return n - 1; }
  function texts(el) { return [].map.call(el.getElementsByTagName("t"), function (t) { return t.textContent; }).join(""); }

  async function readXlsx(buf) {
    var z = await unzip(buf), ps = new DOMParser(), ss = [];
    var sx = await z.read("xl/sharedStrings.xml");
    if (sx) [].forEach.call(ps.parseFromString(sx, "application/xml").getElementsByTagName("si"), function (si) { ss.push(texts(si)); });
    var name = Object.keys(z.files).filter(function (n) { return /^xl\/worksheets\/sheet\d+\.xml$/.test(n); }).sort()[0];
    if (!name) throw new Error("no-sheet");
    var doc = ps.parseFromString(await z.read(name), "application/xml"), rows = [];
    [].forEach.call(doc.getElementsByTagName("row"), function (r) {
      var row = [];
      [].forEach.call(r.getElementsByTagName("c"), function (c) {
        var t = c.getAttribute("t"), v = c.getElementsByTagName("v")[0], val = "";
        if (t === "s") val = ss[+(v && v.textContent)] || "";
        else if (t === "inlineStr") val = texts(c);
        else val = v ? v.textContent : "";
        row[colIdx(c.getAttribute("r"))] = val;
      });
      var dense = []; for (var i = 0; i < row.length; i++) dense.push(row[i] == null ? "" : row[i]);
      rows.push(dense);
    });
    return rows;
  }

  async function readPdf(buf, loadLib) {
    await loadLib();
    var pdf = await window.pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise, rows = [];
    for (var pn = 1; pn <= pdf.numPages; pn++) {
      var tc = await (await pdf.getPage(pn)).getTextContent();
      var items = tc.items.filter(function (it) { return it.str && it.str.trim() && it.transform; })
        .map(function (it) { return { s: it.str, x: it.transform[4], y: it.transform[5], w: it.width || 0, h: it.height || 10 }; });
      items.sort(function (a, b) { return b.y - a.y || a.x - b.x; });
      var lines = [];
      items.forEach(function (it) {
        var L = lines[lines.length - 1];
        if (L && Math.abs(L.y - it.y) <= 3) L.items.push(it); else lines.push({ y: it.y, items: [it] });
      });
      lines.forEach(function (L) {
        L.items.sort(function (a, b) { return a.x - b.x; });
        var cells = [], prev = null;
        L.items.forEach(function (it) {
          var gap = prev ? it.x - (prev.x + prev.w) : 0;
          if (!prev || gap > Math.max(6, it.h * 0.8)) cells.push(it.s); else cells[cells.length - 1] += (gap > 1 ? " " : "") + it.s;
          prev = it;
        });
        rows.push(cells);
      });
    }
    return rows;
  }

  // রো থেকে { rows:[{type,id,name}], error? } বের করে
  function extract(raw, defType) {
    var rows = raw.map(function (r) { return r.map(clean); }).filter(function (r) { return r.some(Boolean); });
    var w = 0; rows.forEach(function (r) { w = Math.max(w, r.length); });
    rows.forEach(function (r) { while (r.length < w) r.push(""); });
    var idC = -1, nameC = -1, typeC = -1, start = 0;
    for (var h = 0; h < Math.min(5, rows.length) && idC < 0; h++) {
      var a = -1, n = -1, t = -1;
      rows[h].forEach(function (c, i) {
        if (a < 0 && /(^|[^a-z])(id|roll)([^a-z]|$)|রোল|আইডি/i.test(c)) a = i;
        else if (n < 0 && /name|নাম/i.test(c)) n = i;
        else if (t < 0 && /type|পরিচয়|ধরন|ধরণ/i.test(c)) t = i;
      });
      if (a >= 0) { idC = a; nameC = n; typeC = t; start = h + 1; }
    }
    var data = rows.slice(start);
    if (idC < 0) {
      var bestLen = -1;
      for (var c = 0; c < w; c++) {
        var vals = data.map(function (r) { return r[c]; }).filter(Boolean);
        if (!vals.length) continue;
        var dig = vals.filter(function (v) { return /\d/.test(v) && !/\s/.test(v); }).length / data.length;
        var serial = data.filter(function (r, i) { return r[c] === String(i + 1); }).length / data.length > 0.8;
        var avg = vals.reduce(function (s, v) { return s + v.length; }, 0) / vals.length;
        if (dig >= 0.6 && !serial && avg > bestLen) { idC = c; bestLen = avg; }
      }
    }
    if (idC < 0) return { rows: [], error: "ID/Roll কলাম খুঁজে পাওয়া যায়নি।" };
    if (nameC < 0) {
      var br = 0;
      for (var c2 = 0; c2 < w; c2++) {
        if (c2 === idC) continue;
        var ratio = data.filter(function (r) { return r[c2] && !/\d/.test(r[c2]) && r[c2].length >= 2; }).length / Math.max(1, data.length);
        if (ratio > br) { br = ratio; nameC = c2; }
      }
      if (br < 0.5) nameC = -1;
    }
    var seen = {}, out = [];
    data.forEach(function (r) {
      var id = r[idC].replace(/\s+/g, "");
      if (!/^[A-Za-z0-9\-\/_.]{1,40}$/.test(id) || !/\d/.test(id)) return;
      var type = (typeC >= 0 && typeOf(r[typeC])) || defType;
      var key = type + "|" + id.toUpperCase();
      if (seen[key]) return; seen[key] = 1;
      out.push({ type: type, id: id, name: nameC >= 0 ? r[nameC] : "" });
    });
    return { rows: out };
  }

  async function readFile(file, defType, loadPdfLib) {
    var ext = (file.name.split(".").pop() || "").toLowerCase(), raw;
    if (ext === "csv" || ext === "txt") raw = parseCsv(await file.text());
    else if (ext === "xlsx") raw = await readXlsx(await file.arrayBuffer());
    else if (ext === "pdf") raw = await readPdf(await file.arrayBuffer(), loadPdfLib);
    else if (ext === "xls") return { rows: [], error: "পুরনো .xls ফাইল পড়া যায় না। Excel এ Save As করে .xlsx বা .csv বানিয়ে দিন।" };
    else return { rows: [], error: "শুধু PDF, Excel (.xlsx) বা CSV ফাইল দিন।" };
    return extract(raw, defType);
  }
  // কপি-পেস্ট করা লেখা থেকে (Excel/PDF/Word থেকে কপি করা সারি)
  function fromText(text, defType) {
    var raw = String(text).split(/\r?\n/).map(function (l) {
      l = l.trim(); if (!l) return null;
      var c = l.split(/\t|,|;| {2,}/).map(clean).filter(Boolean);
      if (c.length < 2) {
        var t = l.split(/\s+/);
        if (t.length >= 3 && /^\d{1,4}$/.test(t[0]) && /\d/.test(t[1])) t.shift();   // ক্রমিক নম্বর বাদ
        var k = -1; for (var i = 0; i < t.length; i++) if (/\d/.test(t[i])) { k = i; break; }
        if (k >= 0 && t.length >= 2) { var id = t.splice(k, 1)[0]; c = [id, t.join(" ")]; }
      }
      return c;
    }).filter(Boolean);
    return extract(raw, defType);
  }
  return { readFile: readFile, extract: extract, fromText: fromText };
})();