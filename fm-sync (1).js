// ===== بيانات مشروع Firebase (املاها) =====
const FB={apiKey:"AIzaSyBrFMACHvXdNYS61cgjkxiA3EAmKsdUEEE",db:"https://fm-noon-2ad17-default-rtdb.europe-west1.firebasedatabase.app/"};
(()=>{
const KEYS="assets attend checklist checklog daily fire materials pmlog ppm ratings readings readpts requests rounds sites users visits".split(" ").map(k=>"fm-"+k);
const TECH=/technician/i.test(location.pathname);
// دخول المدير ودخول الفني في مفتاحين منفصلين، عشان تسجيل واحد فيهم ميبدّلش التاني في نفس المتصفح
const SK=TECH?"fm-sync-t":"fm-sync",SH=TECH?"fm-shadow-t":"fm-shadow";
const e164=p=>{p=String(p||"").replace(/\D/g,"");return p[0]=="0"&&p.length==11?"+20"+p.slice(1):p.length>=10?"+"+p:""};
const J=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const rid0=x=>x.id||(x.in!==undefined?[x.phone,x.date,x.site].join("|"):x.phone||JSON.stringify(x));
const rid=x=>{const r=String(rid0(x));return r.length>200?"h-"+hash(r):r};
const flat=()=>{const m={};KEYS.forEach(k=>{const v=J(k,null);if(!v)return;
const add=(p,id,x)=>m[JSON.stringify([k,p,id])]=JSON.stringify(x);
if(Array.isArray(v))v.forEach(x=>add("",rid(x),x));
else Object.entries(v).forEach(([p,a])=>Array.isArray(a)?a.forEach(x=>add(p,rid(x),x)):add("*",p,a))});return m};
const bar=document.createElement("button");
bar.style.cssText="position:fixed;bottom:8px;left:8px;z-index:99;font-size:12px;padding:6px 10px;border-radius:20px";
document.body.appendChild(bar);
let busy=false,bad=[];
let token="",exp=0,me="";
const node=p=>FB.db.replace(/\/$/,"")+"/"+p+".json?auth="+token;
async function pushAdmins(){try{const hint=document.getElementById("sown");if(!me)return;
const r=await fetch(node("uids"));if(!r.ok){if(hint)hint.textContent="التحكم في المديرين لسه مش متفعّل لحسابك. الـ UID بتاعك: "+me;return}
if(hint)hint.textContent="";
const ids=(await r.json())||{},users=J("fm-users",[]),ad=await fetch(node("admins"));if(!ad.ok)return;const have=(await ad.json())||{},body={};
for(const id in ids){if(id==me)continue;const u=users.find(u=>String(u.mail||"").toLowerCase()==String(ids[id].email).toLowerCase());if(!u)continue;
const want=u.role=="mgr"&&!u.off;if(want&&!have[id])body[id]=true;if(!want&&have[id])body[id]=null}
if(Object.keys(body).length)await fetch(node("admins"),{method:"PATCH",body:JSON.stringify(body)})}catch(e){}}
window.fmAccount=async(mail,phone,pw)=>{const email=mail||e164(phone).slice(1)+"@tech.fmnoon.app";
if(!mail&&!e164(phone))throw Error("رقم الموبايل غلط");
try{const j=await post("https://identitytoolkit.googleapis.com/v1/accounts:signUp?key="+FB.apiKey,{email,password:pw,returnSecureToken:true});
if(mail){const r=await fetch(node("uids/"+j.localId),{method:"PUT",body:JSON.stringify({email:j.email})});if(!r.ok)throw"E:الحساب اتعمل لكن صلاحية المالك مش متفعّلة"}
return"new"}catch(e){if(/EMAIL_EXISTS/.test(e))return"exists";throw Error(msgOf(e))}};
const post=async(u,b)=>{const r=await fetch(u,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(b)}),j=await r.json();if(j.error)throw"E:"+(j.error.message||"error");return j};
const hash=s=>{let a=2166136261,b=5381;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b,33)^c}return(a>>>0).toString(36)+"_"+(b>>>0).toString(36)};
const mailOf=t=>{try{return JSON.parse(atob(t.split(".")[1].replace(/-/g,"+").replace(/_/g,"/"))).email||""}catch(e){return""}};
async function call(ops,old){
if(Date.now()>exp){const j=await post("https://securetoken.googleapis.com/v1/token?key="+FB.apiKey,{grant_type:"refresh_token",refresh_token:J(SK).rt});token=j.id_token;exp=Date.now()+3e6;me=j.user_id;
if(!TECH)localStorage.setItem("fm-mail",mailOf(token));
if(!TECH&&!/@tech\.fmnoon\.app$/i.test(mailOf(token)))await fetch(node("uids/"+me),{method:"PUT",body:JSON.stringify({email:mailOf(token)})}).catch(()=>{});
// صفحة المدير مينفعش تشتغل بحساب فني: نمسح الدخول ونطلب دخول المدير
if(!TECH&&/@tech\.fmnoon\.app$/i.test(mailOf(token))){localStorage.removeItem(SK);localStorage.removeItem(SH);location.reload();throw"key"}}
const url=FB.db.replace(/\/$/,"")+"/fm.json?auth="+token,body={},now=Date.now();
const ok=async r=>{if(!r.ok){const t=await r.text().catch(()=>"");throw r.status==401?"E:HTTP 401 "+t:"net"}return r.json()};
const recs=ops.map((o,i)=>{const s=JSON.stringify([o.k,o.p,o.id]),h=hash(s),b={};b[h+"/k"]=o.k;b[h+"/p"]=o.p;b[h+"/id"]=o.id;b[h+"/v"]=o.v??"";if(!(s in old))b[h+"/n"]=now*1000+i;return{b,o}});
bad=[];
const send=async list=>{if(!list.length)return;
const r=await fetch(url,{method:"PATCH",body:JSON.stringify(Object.assign({},...list.map(x=>x.b)))});
if(r.ok)return;if(r.status!=401)throw"net";
if(list.length==1){const o=list[0].o;bad.push(o.k+" | "+String(o.id).slice(0,40)+" | طول id="+String(o.id).length+" | طول v="+String(o.v||"").length);return}
if(bad.length>=20)throw"E:HTTP 401 كتير من السجلات مرفوضة";
if(!probed){probed=true;const p=await fetch(url,{method:"PATCH",body:JSON.stringify({zz_probe:{k:"fm-daily",id:"p",v:""}})});if(!p.ok)throw"E:HTTP "+p.status+" "+await p.text();await fetch(FB.db.replace(/\/$/,"")+"/fm/zz_probe.json?auth="+token,{method:"DELETE"})}
const m=list.length>>1;await send(list.slice(0,m));await send(list.slice(m))};
let probed=false;
for(let i=0;i<recs.length;i+=250)await send(recs.slice(i,i+250));
const all=await ok(await fetch(url))||{};
return{rows:Object.values(all).sort((a,b)=>(a.n||0)-(b.n||0)).map(x=>[x.k,x.p||"",x.id,x.v||""])}}
async function pushAllowed(){
try{const users=J("fm-users",[]);if(!Array.isArray(users)||!users.length)return;
const want=new Set(users.map(u=>u.off?"":e164(u.phone)).filter(Boolean));
const url=FB.db.replace(/\/$/,"")+"/allowed.json?auth="+token;
const r=await fetch(url);if(!r.ok)return;
const have=(await r.json())||{},body={};let n=0;
want.forEach(k=>{if(!have[k]){body[k]=true;n++}});
Object.keys(have).forEach(k=>{if(!want.has(k)){body[k]=null;n++}});
if(n)await fetch(url,{method:"PATCH",body:JSON.stringify(body)})}catch(e){}}
async function sync(){
const cfg=J(SK,null);if(!cfg){bar.textContent="⚙ دخول المزامنة";if(TECH)bar.style.display="none";return}
if(busy)return;busy=true;
try{
const cur=flat(),old=J(SH,{}),ops=[];
const op=(s,v)=>{const [k,p,id]=JSON.parse(s);ops.push({k,p,id,v})};
for(const s in cur)if(cur[s]!==old[s])op(s,cur[s]);
for(const s in old)if(!(s in cur)&&localStorage.getItem(JSON.parse(s)[0])!==null)op(s,null);
const r=await call(ops,old);
const idle=!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)&&!document.querySelector("details[open]");
if(idle&&JSON.stringify(flat())===JSON.stringify(cur)){
const data={},shadow={};
r.rows.forEach(([k,p,id,v])=>{const d=data[k]||(data[k]={a:[],o:Object.fromEntries(["CFC3","CFC4",...J("fm-sites",[]).map(x=>x.name).filter(Boolean)].map(z=>[z,[]])),flat:true});
if(p)d.flat=false;if(v==="")return;shadow[JSON.stringify([k,p,id])]=v;const x=JSON.parse(v);
if(!p)d.a.push(x);else if(p=="*")d.o[id]=x;else(d.o[p]||(d.o[p]=[])).push(x)});
for(const k in data){const d=data[k];
if(k=="fm-checklog"){delete d.o.CFC3;delete d.o.CFC4}
[d.a,...Object.values(d.o)].forEach(a=>Array.isArray(a)&&a[0]?.time&&a.sort((x,y)=>String(y.time).localeCompare(String(x.time))));
const next=JSON.stringify(d.flat?d.a:d.o);
if(next!==localStorage.getItem(k)){localStorage.setItem(k,next);
dispatchEvent(new StorageEvent("storage",{key:k,newValue:next}))}}
localStorage.setItem(SH,JSON.stringify(shadow))}
else{ops.forEach(o=>{const s=JSON.stringify([o.k,o.p,o.id]);if(o.v===null)delete old[s];else old[s]=o.v});localStorage.setItem(SH,JSON.stringify(old))}
bar.style.display="";bar.textContent=bad.length?"⚠ متزامن لكن "+bad.length+" سجل مرفوض (اضغط)":"✓ متزامن · خروج";if(bad.length)bar.dataset.err="سجلات مرفوضة:\n"+bad.join("\n");else delete bar.dataset.err;
if(!TECH){await pushAllowed();await pushAdmins()}
}catch(e){bar.textContent=(e==="key"||String(e).startsWith("E:"))?"✗ راجع الدخول أو الصلاحيات (اضغط للتشخيص)":"⚠ مفيش اتصال";if(String(e).startsWith("E:"))bar.dataset.err=String(e).slice(2);else delete bar.dataset.err}
busy=false}
const LOGO='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="64" height="64"><rect width="40" height="40" rx="10" fill="#ffe600"/><path d="M5 17 20 5l15 12" fill="none" stroke="#111" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><text x="20" y="33" font-family="Arial,sans-serif" font-size="13" font-weight="900" text-anchor="middle" fill="#111">FM</text></svg>';
const msgOf=e=>{const m=String(e).replace(/^E:/,"");
if(/INVALID_LOGIN|EMAIL_NOT_FOUND|INVALID_PASSWORD|INVALID_EMAIL/.test(m))return"الإيميل أو الباسورد غلط";
if(/EMAIL_EXISTS/.test(m))return"الإيميل ده ليه حساب. اضغط دخول";
if(/WEAK_PASSWORD/.test(m))return"كلمة السر لازم 6 على الأقل";
if(/TOO_MANY/.test(m))return"محاولات كتير. استنى شوية وجرب تاني";
if(/USER_DISABLED/.test(m))return"الحساب ده موقوف من Firebase";
if(/API key|API_KEY|referer/i.test(m))return"مفتاح apiKey غلط أو ممنوع من الدومين ده ("+m+")";
if(/OPERATION_NOT_ALLOWED/.test(m))return"تسجيل الدخول بالإيميل مش مفعّل في Firebase";
return/Failed to fetch|NetworkError/.test(m)?"مفيش اتصال بالإنترنت":m};
function gate(force){
if(document.getElementById("fm-gate"))return;
const st=document.createElement("style");
st.textContent="#fm-gate{position:fixed;inset:0;z-index:1000;background:var(--bg2,#f8f9fb);color:var(--ink,#0f1a2e);display:grid;place-items:center;padding:20px;font-family:inherit}#fm-gate form{width:100%;max-width:360px;background:var(--bg,#fff);border:1px solid var(--line,#e6e8ee);border-radius:16px;padding:28px 24px;display:flex;flex-direction:column;gap:12px;text-align:center}#fm-gate h2{margin:4px 0 0;font-size:20px}#fm-gate p{margin:0;color:var(--mut,#6b7385);font-size:13px}#fm-gate input{border:1px solid var(--line,#e6e8ee);background:var(--bg,#fff);color:inherit;border-radius:10px;padding:11px 12px;font:inherit;direction:ltr;text-align:start}#fm-gate input:focus-visible,#fm-gate button:focus-visible{outline:2px solid #2f6fed;outline-offset:2px}#fm-gate button.go{background:var(--navy,#0f1a2e);color:var(--bg,#fff);border:0;border-radius:10px;padding:12px;font:inherit;font-weight:700;cursor:pointer}#fm-gate button.go:disabled{opacity:.6;cursor:wait}#fm-gate button.x{background:none;border:0;color:var(--mut,#6b7385);cursor:pointer;font:inherit;font-size:13px}#fm-err{color:#d92d3a;font-size:13px;min-height:18px;text-align:start;white-space:pre-wrap;word-break:break-word}";
document.head.appendChild(st);
const g=document.createElement("div");g.id="fm-gate";g.dir="rtl";
g.innerHTML='<form autocomplete="on">'+LOGO.replace('<svg ','<svg style="margin:0 auto" ')+'<h2>FM noon</h2><p>سجّل دخولك عشان تفتح الشغل</p><input id="fm-em" type="email" name="email" autocomplete="username" placeholder="الإيميل" required><input id="fm-pw" type="password" name="password" autocomplete="current-password" placeholder="الباسورد" required><div id="fm-err" role="alert"></div><button class="go" type="submit">دخول</button><button class="x new" type="button">مدير جديد؟ اكتب إيميلك وكلمة سر واضغط هنا</button>'+(force?'<button class="x" type="button">إلغاء</button>':'')+'</form>';
document.body.appendChild(g);
const f=g.querySelector("form"),err=g.querySelector("#fm-err"),go=g.querySelector(".go");
if(force)g.querySelector(".x:not(.new)").onclick=()=>g.remove();
let isNew=false;g.querySelector(".new").onclick=()=>{isNew=true;f.requestSubmit()};
f.onsubmit=async e=>{e.preventDefault();const up=isNew;isNew=false;err.textContent="";
if(/^ضع_/.test(FB.apiKey)){err.textContent="مفتاح apiKey لسه مكتوب \"ضع_apiKey_هنا\" في fm-sync.js. حط المفتاح الحقيقي وارفع الملف.";return}
go.disabled=true;go.textContent="جاري الدخول...";
try{const j=await post("https://identitytoolkit.googleapis.com/v1/accounts:"+(up?"signUp":"signInWithPassword")+"?key="+FB.apiKey,{email:g.querySelector("#fm-em").value.trim(),password:g.querySelector("#fm-pw").value,returnSecureToken:true});
if(!TECH&&/@tech\.fmnoon\.app$/i.test(String(j.email||""))){err.textContent="ده حساب فني. ادخل بحساب المدير.";go.disabled=false;go.textContent="دخول";return}
localStorage.setItem(SK,JSON.stringify({rt:j.refreshToken}));localStorage.removeItem(SH);exp=0;await sync();location.reload()}
catch(x){err.textContent=msgOf(x);go.disabled=false;go.textContent="دخول"}};
setTimeout(()=>g.querySelector("#fm-em").focus(),50)}
const VER="v16";
const purl=async id=>{if(Date.now()>exp){const j=await post("https://securetoken.googleapis.com/v1/token?key="+FB.apiKey,{grant_type:"refresh_token",refresh_token:J(SK).rt});token=j.id_token;exp=Date.now()+3e6}return FB.db.replace(/\/$/,"")+"/photos/"+id+".json?auth="+token};
window.fmPhoto={put:async d=>{const id=Date.now().toString(36)+Math.random().toString(36).slice(2,8),r=await fetch(await purl(id),{method:"PUT",body:JSON.stringify({d,t:Date.now()})});if(!r.ok)throw Error("HTTP "+r.status);return id},
get:async id=>{const r=await fetch(await purl(id)),j=r.ok&&await r.json();if(!j)throw Error("no");return j.d}};
async function diag(){const L=["نسخة الملف: "+VER+" | "+(TECH?"صفحة الفني":"صفحة المدير")];
try{const cfg=J(SK,null);if(!cfg){alert("مفيش دخول محفوظ");return}
const j=await post("https://securetoken.googleapis.com/v1/token?key="+FB.apiKey,{grant_type:"refresh_token",refresh_token:cfg.rt}),t=j.id_token,db=FB.db.replace(/\/$/,"")+"/";
L.push("الإيميل: "+(mailOf(t)||"؟"),"UID: "+j.user_id);
const a=await fetch(db+"admins/"+j.user_id+".json?auth="+t);L.push("أدمن؟ "+a.status+" "+(await a.text()));
const r=await fetch(db+"fm.json?auth="+t+"&shallow=true");L.push("قراءة fm: "+r.status);
const w=await fetch(db+"fm.json?auth="+t,{method:"PATCH",body:JSON.stringify({zz_diag:{k:"fm-daily",id:"d",v:""}})});L.push("كتابة تجريبية: "+w.status+" "+(w.ok?"":await w.text()));
if(w.ok)await fetch(db+"fm/zz_diag.json?auth="+t,{method:"DELETE"});
if(bar.dataset.err)L.push("آخر خطأ: "+bar.dataset.err.replace(/\s+/g," "))}catch(e){L.push("خطأ: "+(e&&e.message||e))}
alert(L.join("\n"))}
bar.onclick=()=>{if(bar.dataset.err){diag();return}
if(J(SK,null)){if(confirm("تسجيل الخروج؟")){localStorage.removeItem(SK);localStorage.removeItem(SH);if(TECH)localStorage.removeItem("fm-session");else localStorage.removeItem("fm-mail");location.reload()}}else gate(true)};
if(!J(SK,null)&&!TECH)gate(false);
window.fmSync=async()=>{exp=0;for(let i=0;i<40&&busy;i++)await new Promise(r=>setTimeout(r,250));await sync()};
sync();setInterval(sync,20000);
})();
