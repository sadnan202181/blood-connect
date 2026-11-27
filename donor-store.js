/* Blood Connect - Frontend helper (এখন সব ডেটা Backend/Database থেকে আসে) */
const BC_THANAS = ["Sabujbagh","Khilgaon","Mugda","Motijheel","Jatrabari","Paltan","Gulistan",
  "Dhanmondi","Mirpur","Uttara","Gulshan","Banani","Mohammadpur","Pallabi","Tejgaon","Ramna",
  "Kafrul","Badda","Demra","Adabor","Airport","Turag"];

function bcFillThanas(select) {
  select.innerHTML = '<option value="">থানা নির্বাচন করুন</option>' +
    BC_THANAS.map(function (t) { return "<option>" + t + "</option>"; }).join("");
}

// ★★★ Supabase ব্যবহার করলে শুধু নিচের লাইনে আপনার Function URL বসান ★★★
// যেমন: var BC_API_BASE = "https://abcdefgh.supabase.co/functions/v1/api";
var BC_API_BASE = "https://plocmtmdokwewezzsplv.supabase.co/functions/v1/api";

function bcTokens() { try { return JSON.parse(localStorage.getItem("bc_sess") || "{}"); } catch (e) { return {}; } }
function bcSaveTokens(t) { try { localStorage.setItem("bc_sess", JSON.stringify(t)); } catch (e) {} }

// Backend কল। ব্যর্থ হলে { ok:false, status, error } ফেরত দেয়
async function bcApi(path, body) {
  try {
    var url = BC_API_BASE ? BC_API_BASE + path.replace(/^\/api/, "") : path;
    var headers = {};
    if (BC_API_BASE) {
      var t = bcTokens();
      headers["X-Session"] = Object.keys(t).map(function (k) { return k + "=" + t[k]; }).join(";");
    }
    var opts = { credentials: "same-origin", headers: headers };
    if (body !== undefined) {
      opts.method = "POST";
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(body);
    }
    const r = await fetch(url, opts);
    const data = await r.json().catch(function () { return {}; });
    if (BC_API_BASE) {
      var tk = bcTokens();
      if (data._session) { tk[data._session.role] = data._session.token; bcSaveTokens(tk); }
      if (data._clear) { delete tk[data._clear]; bcSaveTokens(tk); }
    }
    return { ok: r.ok, status: r.status, data: data, error: data.error || "" };
  } catch (e) {
    return { ok: false, status: 0, data: {}, error: "সার্ভারের সাথে সংযোগ হয়নি। ইন্টারনেট চেক করে আবার চেষ্টা করুন।" };
  }
}

// "dd/mm/yyyy" <-> "yyyy-mm-dd"
function bcToIso(ddmmyyyy) {
  const p = ddmmyyyy.split("/");
  return p[2] + "-" + p[1] + "-" + p[0];
}
function bcToDisplay(iso) {
  if (!iso) return "তথ্য নেই";
  const p = iso.split("-");
  return p.length === 3 ? p[2] + "/" + p[1] + "/" + p[0] : iso;
}

// ছবি ছোট করে (max 300px) JPEG Base64 বানায়
function bcPhotoToDataUrl(file, max) {
  max = max || 300;
  return new Promise(function (resolve) {
    if (!file) return resolve("");
    const reader = new FileReader();
    reader.onerror = function () { resolve(""); };
    reader.onload = function () {
      const img = new Image();
      img.onerror = function () { resolve(""); };
      img.onload = function () {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", 0.8));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function bcSafe(value) {
  const el = document.createElement("span");
  el.textContent = value == null ? "" : value;
  return el.innerHTML.replace(/"/g, "&quot;");
}