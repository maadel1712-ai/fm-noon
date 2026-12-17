// ===== بيانات مشروع Firebase (املاها) =====
const FB={apiKey:"ضع_apiKey_هنا",db:"ضع_databaseURL_هنا"};
(()=>{
const KEYS="assets attend checklist checklog daily fire materials pmlog ppm ratings readings readpts rounds users visits".split(" ").map(k=>"fm-"+k);
const J=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const rid=x=>x.id||(x.in!==undefined?[x.phone,x.date,x.site].join("|"):x.phone||JSON.stringify(x));
const flat=()=>{const m={};KEYS.forEach(k=>{const v=J(k,null);if(!v)return;
const add=(p,id,x)=>m[JSON.stringify([k,p,id])]=JSON.stringify(x);
if(Array.isArray(v))v.forEach(x=>add("",rid(x),x));
else Object.entries(v).forEach(([p,a])=>Array.isArray(a)?a.forEach(x=>add(p,rid(x),x)):add("*",p,a))});return m};
const bar=document.createElement("button");
bar.style.cssText="position:fixed;bottom:8px;left:8px;z-index:99;font-size:12px;padding:6px 10px;border-radius:20px";
document.body.appendChild(bar);
let busy=false;
let token="",exp=0;
const post=async(u,b)=>{const r=await fetch(u,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(b)}),j=await r.json();if(j.error)throw"key";return j};
const hash=s=>{let a=2166136261,b=5381;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b,33)^c}return(a>>>0).toString(36)+"_"+(b>>>0).toString(36)};
async function call(ops,old){
if(Date.now()>exp){const j=await post("https://securetoken.googleapis.com/v1/token?key="+FB.apiKey,{grant_type:"refresh_token",refresh_token:J("fm-sync").rt});token=j.id_token;exp=Date.now()+3e6}
const url=FB.db.replace(/\/$/,"")+"/fm.json?auth="+token,body={},now=Date.now();
ops.forEach((o,i)=>{const s=JSON.stringify([o.k,o.p,o.id]),h=hash(s);body[h+"/k"]=o.k;body[h+"/p"]=o.p;body[h+"/id"]=o.id;body[h+"/v"]=o.v??"";if(!(s in old))body[h+"/n"]=now*1000+i});
const ok=async r=>{if(!r.ok)throw r.status==401?"key":"net";return r.json()};
if(ops.length)await ok(await fetch(url,{method:"PATCH",body:JSON.stringify(body)}));
const all=await ok(await fetch(url))||{};
return{rows:Object.values(all).sort((a,b)=>(a.n||0)-(b.n||0)).map(x=>[x.k,x.p||"",x.id,x.v||""])}}
async function sync(){
const cfg=J("fm-sync",null);if(!cfg){bar.textContent="⚙ دخول المزامنة";return}
if(busy)return;busy=true;
try{
const cur=flat(),old=J("fm-shadow",{}),ops=[];
const op=(s,v)=>{const [k,p,id]=JSON.parse(s);ops.push({k,p,id,v})};
for(const s in cur)if(cur[s]!==old[s])op(s,cur[s]);
for(const s in old)if(!(s in cur)&&localStorage.getItem(JSON.parse(s)[0])!==null)op(s,null);
const r=await call(ops,old);
const idle=!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)&&!document.querySelector("details[open]");
if(idle&&JSON.stringify(flat())===JSON.stringify(cur)){
const data={},shadow={};
r.rows.forEach(([k,p,id,v])=>{const d=data[k]||(data[k]={a:[],o:{CFC3:[],CFC4:[]},flat:true});
if(p)d.flat=false;if(v==="")return;shadow[JSON.stringify([k,p,id])]=v;const x=JSON.parse(v);
if(!p)d.a.push(x);else if(p=="*")d.o[id]=x;else(d.o[p]||(d.o[p]=[])).push(x)});
for(const k in data){const d=data[k];
if(k=="fm-checklog"){delete d.o.CFC3;delete d.o.CFC4}
[d.a,...Object.values(d.o)].forEach(a=>Array.isArray(a)&&a[0]?.time&&a.sort((x,y)=>String(y.time).localeCompare(String(x.time))));
const next=JSON.stringify(d.flat?d.a:d.o);
if(next!==localStorage.getItem(k)){localStorage.setItem(k,next);
dispatchEvent(new StorageEvent("storage",{key:k,newValue:next}))}}
localStorage.setItem("fm-shadow",JSON.stringify(shadow))}
else{ops.forEach(o=>{const s=JSON.stringify([o.k,o.p,o.id]);if(o.v===null)delete old[s];else old[s]=o.v});localStorage.setItem("fm-shadow",JSON.stringify(old))}
bar.textContent="✓ متزامن";
}catch(e){bar.textContent=e==="key"?"✗ راجع الدخول أو الصلاحيات":"⚠ مفيش اتصال"}
busy=false}
bar.onclick=async()=>{if(J("fm-sync",null)&&!confirm("تسجل دخول بحساب تاني؟"))return sync();
const email=prompt("الإيميل"),password=email&&prompt("الباسورد");if(!password)return;
try{const j=await post("https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key="+FB.apiKey,{email:email.trim(),password,returnSecureToken:true});
localStorage.setItem("fm-sync",JSON.stringify({rt:j.refreshToken}));localStorage.removeItem("fm-shadow");exp=0;await sync();location.reload()}catch(e){alert("الإيميل أو الباسورد غلط")}};
sync();setInterval(sync,20000);
})();
