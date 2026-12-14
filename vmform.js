/* ===== Vision portal — shared form engine for the field forms (inspections, weld log, firestop, hot work, returns) =====
   A page calls VMForm.start(cfg). The engine handles sign-in, the SharePoint list (found by name), drafts on the phone,
   photos, the report HTML that the email/PDF uses, and posting only the columns that exist on the list. */
(function(){
var SCOPE="https://graph.microsoft.com/Sites.ReadWrite.All";
var SITE="visionmech.sharepoint.com,ccfe4256-b2bf-4a3b-8e37-50f8021bb3b2,acce7714-1643-4364-86e0-8641745e0281";
var SITEURL="https://graph.microsoft.com/v1.0/sites/"+SITE, GRAPH=SITEURL+"/lists/";
var EMP="537b8d9b-e666-43d1-9441-efc2bed48d73", JOBTASKS="192b6fd5-5a12-47c1-9d1b-ba4b51e13371";
var LOGO="https://img1.wsimg.com/isteam/ip/758c2db3-5548-4484-9c69-07d1b4315f5e/logo%20main%20jpg.jpg/:/rs=h:140,m/qt=q:92";
var CSS=':root{--vm:#c0392b;--vm2:#7f1d1d;--ink:#1f2937;--mut:#6b7280;--line:#e5e7eb;--bg:#f4f5f7;--ok:#15803d;--okbg:#dcfce7;--red:#b91c1c;--redbg:#fde8e8;--amb:#b45309;--ambbg:#fef3c7;--blu:#1d4ed8;--blubg:#eff6ff}'+
'*{box-sizing:border-box}body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;background:var(--bg);color:var(--ink);-webkit-text-size-adjust:100%}'+
'header.vf{background:linear-gradient(135deg,var(--vm),var(--vm2));color:#fff;padding:12px 14px;position:sticky;top:0;z-index:50;box-shadow:0 2px 8px rgba(0,0,0,.15)}header.vf .row{display:flex;align-items:center;gap:12px;max-width:760px;margin:0 auto}header.vf img{height:36px;width:auto;background:#fff;border-radius:8px;padding:4px 6px}header.vf h1{margin:0;font-size:18px}header.vf .sub{font-size:12px;opacity:.9;margin-top:2px}header.vf a.home{margin-left:auto;color:#fff;font-size:13px;font-weight:700;text-decoration:none;border:1px solid rgba(255,255,255,.5);border-radius:8px;padding:5px 9px}'+
'.wrap{max-width:760px;margin:0 auto;padding:12px 12px 130px}.card{background:#fff;border:1px solid var(--line);border-radius:12px;padding:14px;margin:12px 0;box-shadow:0 1px 3px rgba(0,0,0,.04)}'+
'.card h2{margin:0 0 6px;font-size:15px;font-weight:800;color:var(--vm2);display:flex;align-items:center;gap:8px}.card h2 .n{background:var(--vm);color:#fff;border-radius:50%;width:24px;height:24px;display:inline-flex;align-items:center;justify-content:center;font-size:13px}'+
'.desc{font-size:12.5px;color:var(--mut);margin:0 0 6px}.fl{margin-top:10px}.fl>label{display:block;font-size:12px;font-weight:700;color:var(--mut);margin:0 0 4px}.req{color:var(--vm)}.help{font-size:12px;color:var(--mut);margin-top:3px}'+
'input[type=text],input[type=date],input[type=time],input[type=number],select,textarea{width:100%;padding:11px;font-size:16px;border:1.5px solid #9ca3af;border-radius:9px;background:#f3f5f8;color:var(--ink);font-family:inherit}'+
'input:focus,select:focus,textarea:focus{outline:none;border-color:var(--vm);background:#fff;box-shadow:0 0 0 3px rgba(192,57,43,.18)}textarea{min-height:70px;resize:vertical}.bad{border-color:var(--red)!important;background:#fff7f7!important}'+
'.g2{display:grid;grid-template-columns:1fr 1fr;gap:0 10px}@media(max-width:480px){.g2{grid-template-columns:1fr}}'+
'.chips{display:flex;flex-wrap:wrap;gap:8px}.chip{border:1.5px solid #9ca3af;background:#f3f5f8;border-radius:20px;padding:8px 12px;font-size:13.5px;font-weight:700;color:#374151;cursor:pointer;user-select:none}.chip.on{background:var(--vm2);border-color:var(--vm2);color:#fff}'+
'.ck{border:1px solid var(--line);border-radius:10px;padding:8px 10px;margin:6px 0;background:#fff}.ck.fail{border-color:#fca5a5;background:#fff7f7}.ck .t{font-size:14px;font-weight:600}.ck .b{display:flex;gap:6px;margin-top:6px}'+
'.ck .b button{flex:1;border:1.5px solid #9ca3af;background:#f3f5f8;border-radius:8px;padding:8px 4px;font-weight:800;font-size:13px;cursor:pointer;color:#374151}.ck .b button.on.p{background:var(--ok);border-color:var(--ok);color:#fff}.ck .b button.on.f{background:var(--red);border-color:var(--red);color:#fff}.ck .b button.on.na{background:#6b7280;border-color:#6b7280;color:#fff}'+
'.ck input{margin-top:6px}.ckall{font-size:12.5px;font-weight:800;color:var(--ok);background:none;border:1.5px dashed var(--ok);border-radius:8px;padding:6px 10px;cursor:pointer;margin-top:4px}'+
'.rw{border:1px solid var(--line);border-radius:10px;padding:8px 10px;margin:8px 0;background:#fafafa}.rw .rh{display:flex;justify-content:space-between;align-items:center;font-weight:800;font-size:13px;color:var(--vm2)}.rw .x{border:none;background:none;color:var(--red);font-size:22px;cursor:pointer;line-height:1}'+
'.rw .rg{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:0 8px}.rw .rg label{display:block;font-size:11.5px;font-weight:700;color:var(--mut);margin:6px 0 3px}.rw .rg .w2{grid-column:1/-1}'+
'.photos{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.photos .ph{position:relative}.photos img{width:68px;height:68px;object-fit:cover;border-radius:8px;border:1px solid var(--line)}.photos .ph button{position:absolute;top:-6px;right:-6px;width:22px;height:22px;border-radius:50%;border:none;background:var(--red);color:#fff;font-weight:800;cursor:pointer;line-height:1}'+
'.pbtn{display:inline-block;margin:6px 6px 0 0;border:1.5px dashed var(--vm);color:var(--vm);background:#fff;border-radius:9px;padding:8px 12px;font-weight:800;font-size:13.5px;cursor:pointer}.pbtn input{display:none}'+
'.chk{display:flex;gap:8px;align-items:flex-start;font-size:13.5px;font-weight:600;color:var(--ink);margin:0}.chk input{width:20px;height:20px;margin-top:1px;flex:0 0 auto}'+
'.btn{display:block;width:100%;padding:13px;border:none;border-radius:10px;font-size:15px;font-weight:800;cursor:pointer}.btn-primary{background:var(--vm);color:#fff}.btn-primary:disabled{opacity:.55}.btn-ghost{background:#fff;color:var(--vm);border:1.5px dashed var(--vm);margin-top:6px}.btn-sm{display:inline-block;width:auto;padding:8px 12px;font-size:13px}'+
'.foot{position:fixed;left:0;right:0;bottom:0;background:#fff;border-top:1px solid var(--line);padding:10px 12px;z-index:40}.foot .inner{max-width:760px;margin:0 auto}'+
'.msg{padding:12px;border-radius:9px;font-size:14px;margin:10px 0;display:none}.msg.ok{background:var(--okbg);color:var(--ok);display:block}.msg.err{background:var(--redbg);color:var(--red);display:block}.msg.info{background:#eef2f7;color:#334155;display:block}'+
'.note{background:var(--blubg);border:1px solid #bfdbfe;color:#1e3a8a;border-radius:10px;padding:8px 11px;margin:8px 0;font-size:13px;line-height:1.4}.note.warn{background:var(--ambbg);border-color:#fcd34d;color:#78350f}.note.crit{background:var(--redbg);border-color:#fca5a5;color:var(--red)}'+
'.gate{position:fixed;inset:0;background:linear-gradient(135deg,var(--vm),var(--vm2));display:flex;align-items:center;justify-content:center;z-index:100;color:#fff;text-align:center;padding:24px}.gate .box{max-width:340px}.gate img{height:74px;width:auto;background:#fff;border-radius:12px;padding:8px 12px;margin-bottom:16px}.gate h1{font-size:22px;margin:0 0 6px}.gate p{opacity:.9;font-size:14px;margin:0 0 20px}.gate button{background:#fff;color:var(--vm2);border:none;border-radius:10px;padding:13px 22px;font-size:15px;font-weight:700;cursor:pointer}'+
'table.vt{width:100%;border-collapse:collapse;font-size:13px}table.vt th,table.vt td{border-bottom:1px solid var(--line);padding:6px 5px;text-align:left;vertical-align:top}table.vt th{color:var(--mut);font-size:11.5px;text-transform:uppercase}'+
'.pill{display:inline-block;border-radius:10px;padding:2px 8px;font-size:11.5px;font-weight:800}.pill.ok{background:var(--okbg);color:var(--ok)}.pill.warn{background:var(--ambbg);color:var(--amb)}.pill.crit{background:var(--redbg);color:var(--red)}';

function E(id){return document.getElementById(id);}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function pad(n){return (n<10?"0":"")+n;}
function iso(d){return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());}
function today(){return iso(new Date());}
function nowTime(){var d=new Date();return pad(d.getHours())+":"+pad(d.getMinutes());}
function addDays(s,n){var p=s.split("-"),d=new Date(+p[0],+p[1]-1,+p[2]);d.setDate(d.getDate()+n);return iso(d);}
function d10(v){return String(v||"").slice(0,10);}
function shortD(s){s=d10(s);if(!s)return "";var p=s.split("-");return (+p[1])+"/"+(+p[2])+"/"+p[0].slice(2);}
function yes(v){return v===true||v==="Yes"||v==="true";}
function autoEmail(n){var p=String(n||"").trim().split(/\s+/).filter(Boolean);if(p.length<2)return "";var fi=(p[0][0]||"").toLowerCase(),ln=p[p.length-1].toLowerCase().replace(/[^a-z0-9]/g,"");return (fi&&ln)?(fi+ln+"@visionmech.net"):"";}
function cleanName(t){return String(t||"").replace(/["*:<>?\/\\|#%~&{}]/g,"-").replace(/\s+/g," ").trim().slice(0,70);}
function encPath(p){return p.split("/").map(encodeURIComponent).join("/");}

var C=null, V={}, PHOTOS={}, msalApp=null, account=null;
var ctx={loginEmail:"",myName:"",emps:[],people:[],jobs:[],listId:null,cols:null,V:V,E:E,esc:esc,iso:iso,today:today,addDays:addDays,d10:d10,shortD:shortD,yes:yes,nowTime:nowTime};

/* ---------- Graph ---------- */
async function token(){ try{ return (await msalApp.acquireTokenSilent({scopes:[SCOPE],account:account})).accessToken; }catch(e){ saveDraft(); msalApp.acquireTokenRedirect({scopes:[SCOPE]}); throw e; } }
async function gx(method,url,body,extra){ var t=await token(), o={method:method,headers:Object.assign({Authorization:"Bearer "+t,Prefer:"HonorNonIndexedQueriesWarningMayFailRandomly"},extra||{})};
  if(body!==undefined&&body!==null){ if(body instanceof Blob){ o.body=body; o.headers["Content-Type"]=body.type||"application/octet-stream"; } else { o.headers["Content-Type"]="application/json"; o.body=JSON.stringify(body); } }
  for(var i=0;i<3;i++){ try{ var r=await fetch(url.indexOf("http")===0?url:SITEURL+url,o);
      if(r.ok) return r.status===204?null:r.json();
      var tx=""; try{tx=await r.text();}catch(_){} var er=new Error("HTTP "+r.status+" "+tx.slice(0,160)); er.status=r.status; if(r.status<500&&r.status!==429) throw er; if(i===2) throw er;
    }catch(e){ if(e.status&&e.status<500&&e.status!==429) throw e; if(i===2) throw e; }
    await new Promise(function(res){setTimeout(res,1200*(i+1));}); } }
async function pullAll(listId,select,filter){ var url=GRAPH+listId+"/items?$expand=fields($select="+select+")&$top=999"+(filter?("&$filter="+encodeURIComponent(filter)):""), out=[];
  while(url){ var j=await gx("GET",url); (j.value||[]).forEach(function(it){ if(it.fields){ it.fields._id=it.id; out.push(it.fields); } }); url=j["@odata.nextLink"]||null; } return out; }
var LISTS=null;
async function named(name){ if(!LISTS){ var j=await gx("GET","/lists?$select=id,displayName&$top=999"); LISTS={}; (j.value||[]).forEach(function(l){ LISTS[String(l.displayName||"").toLowerCase()]=l.id; }); } return LISTS[String(name).toLowerCase()]||null; }
ctx.gx=gx; ctx.pullAll=pullAll; ctx.named=named; ctx.GRAPH=GRAPH;

/* ---------- fields ---------- */
function allFields(){ var a=[]; C.sections.forEach(function(s){ s.fields.forEach(function(f){ a.push(f); }); }); return a; }
function F(id){ return allFields().filter(function(f){return f.id===id;})[0]; }
function shown(f){ return !f.showIf||!!f.showIf(V,ctx); }
function opts(f){ return typeof f.options==="function"?(f.options(V,ctx)||[]):(f.options||[]); }
function items(f){ return typeof f.items==="function"?(f.items(V,ctx)||[]):(f.items||[]); }
function isBlank(f,v){ if(f.type==="chips"||f.type==="rows") return !v||!v.length; if(f.type==="checks"){ var it=items(f); return !it.length||it.some(function(x){ return !(v&&v[x]&&v[x].r); }); } if(f.type==="confirm") return !v; if(f.type==="photos") return !(PHOTOS[f.id]&&PHOTOS[f.id].length); return v===undefined||v===null||String(v).trim()===""; }

function fieldHTML(f){
  var v=V[f.id], lab=f.label?'<label for="f_'+f.id+'">'+esc(f.label)+(f.req?' <span class="req">*</span>':'')+'</label>':'', h="";
  var ph=f.ph?' placeholder="'+esc(f.ph)+'"':'';
  switch(f.type){
    case "date": h='<input type="date" id="f_'+f.id+'" value="'+esc(v||"")+'">'; break;
    case "time": h='<input type="time" id="f_'+f.id+'" value="'+esc(v||"")+'">'; break;
    case "num": h='<input type="number" inputmode="decimal" step="any" id="f_'+f.id+'" value="'+esc(v==null?"":v)+'"'+ph+'>'; break;
    case "textarea": h='<textarea id="f_'+f.id+'"'+ph+'>'+esc(v||"")+'</textarea>'; break;
    case "select": h='<select id="f_'+f.id+'"><option value="">— Select —</option>'+opts(f).map(function(o){ var val=typeof o==="string"?o:o.v, t=typeof o==="string"?o:o.t; return '<option value="'+esc(val)+'"'+(val===v?" selected":"")+'>'+esc(t)+'</option>'; }).join("")+'</select>'; break;
    case "seg": case "chips": { var sel=f.type==="chips"?(Array.isArray(v)?v:[]):[v]; h='<div class="chips" id="f_'+f.id+'">'+opts(f).map(function(o){ return '<div class="chip'+(sel.indexOf(o)>-1?" on":"")+'" data-v="'+esc(o)+'">'+esc(o)+'</div>'; }).join("")+'</div>'; break; }
    case "confirm": h='<label class="chk"><input type="checkbox" id="f_'+f.id+'"'+(v?" checked":"")+'> '+esc(f.text||f.label)+'</label>'; lab=""; break;
    case "checks": { var it=items(f), cv=v||{};
      h='<div id="f_'+f.id+'">'+(it.length?it.map(function(x,i){ var r=cv[x]||{}; return '<div class="ck'+(r.r==="Fail"?" fail":"")+'" data-i="'+i+'"><div class="t">'+esc(x)+'</div><div class="b">'+
        ["Pass","Fail","N/A"].map(function(b){ return '<button type="button" data-r="'+b+'" class="'+(b==="Pass"?"p":b==="Fail"?"f":"na")+(r.r===b?" on":"")+'">'+(b==="Pass"?"OK":b==="Fail"?"Defect":"N/A")+'</button>'; }).join("")+'</div>'+
        (r.r==="Fail"?'<input type="text" data-note="'+i+'" placeholder="What’s wrong?" value="'+esc(r.n||"")+'">':'')+'</div>'; }).join("")+'<button type="button" class="ckall" data-all="1">Mark the rest OK</button>':'<div class="desc">'+esc(f.empty||"Pick above to load the checklist.")+'</div>')+'</div>'; break; }
    case "rows": { var rows=Array.isArray(v)?v:[];
      h='<div id="f_'+f.id+'">'+rows.map(function(r,i){ return '<div class="rw"><div class="rh"><span>'+esc((f.rowLabel||"Item")+" "+(i+1))+'</span><button type="button" class="x" data-del="'+i+'">&times;</button></div><div class="rg">'+
        f.cols.map(function(c){ var cv=r[c.id]==null?"":r[c.id], inp;
          if(c.type==="select") inp='<select data-r="'+i+'" data-c="'+c.id+'"><option value=""></option>'+(typeof c.options==="function"?c.options(V,ctx):c.options).map(function(o){return '<option'+(o===cv?" selected":"")+'>'+esc(o)+'</option>';}).join("")+'</select>';
          else inp='<input type="'+(c.type==="num"?"number":"text")+'"'+(c.type==="num"?' inputmode="decimal" step="any"':'')+(c.list?' list="'+c.list+'"':'')+' data-r="'+i+'" data-c="'+c.id+'" value="'+esc(cv)+'" placeholder="'+esc(c.ph||"")+'">';
          return '<div class="'+(c.wide?"w2":"")+'"><label>'+esc(c.label)+(c.req?' <span class="req">*</span>':'')+'</label>'+inp+'</div>'; }).join("")+'</div></div>'; }).join("")+
        '<button type="button" class="btn btn-ghost" data-add="1">+ Add '+esc((f.rowLabel||"item").toLowerCase())+'</button></div>'; break; }
    case "photos": h='<div><label class="pbtn">&#128247; Take photo<input type="file" accept="image/*" capture="environment" multiple data-ph="'+f.id+'"></label><label class="pbtn">&#128193; From gallery<input type="file" accept="image/*" multiple data-ph="'+f.id+'"></label></div><div class="photos" id="f_'+f.id+'"></div>'; break;
    default: h='<input type="text" id="f_'+f.id+'" value="'+esc(v||"")+'"'+ph+(f.list?' list="'+f.list+'"':'')+(f.caps?' autocapitalize="characters"':'')+'>';
  }
  return '<div class="fl" data-f="'+f.id+'"'+(shown(f)?'':' style="display:none"')+'>'+lab+h+(f.help?'<div class="help">'+esc(f.help)+'</div>':'')+'<div class="xtra" id="x_'+f.id+'"></div></div>';
}
function renderForm(){
  var h=""; C.sections.forEach(function(s,si){
    h+='<div class="card" data-sec="'+si+'"'+(s.showIf&&!s.showIf(V,ctx)?' style="display:none"':'')+'><h2><span class="n">'+(si+1)+'</span>'+esc(s.title)+'</h2>'+(s.desc?'<div class="desc">'+esc(s.desc)+'</div>':'');
    var grid=false;
    s.fields.forEach(function(f){ if(f.half&&!grid){ h+='<div class="g2">'; grid=true; } if(!f.half&&grid){ h+='</div>'; grid=false; } h+=fieldHTML(f); });
    if(grid) h+='</div>'; h+='</div>'; });
  E("vfForm").innerHTML=h; allFields().forEach(wire); allFields().forEach(function(f){ if(f.type==="photos") drawPhotos(f.id); }); if(C.decorate) C.decorate(ctx);
}
function rerender(id){ var f=F(id); var el=document.querySelector('[data-f="'+id+'"]'); if(!f||!el) return; var tmp=document.createElement("div"); tmp.innerHTML=fieldHTML(f); el.parentNode.replaceChild(tmp.firstChild,el); wire(f); if(f.type==="photos") drawPhotos(id); }
function refresh(changed){
  allFields().forEach(function(f){ var el=document.querySelector('[data-f="'+f.id+'"]'); if(el) el.style.display=shown(f)?"":"none";
    if(changed&&f.dep&&f.dep.indexOf(changed)>-1) rerender(f.id); });
  C.sections.forEach(function(s,si){ if(!s.showIf) return; var el=document.querySelector('[data-sec="'+si+'"]'); if(el) el.style.display=s.showIf(V,ctx)?"":"none"; });
  if(C.onChange) C.onChange(changed,V,ctx);
}
function set(id,v,quiet){ V[id]=v; saveDraft(); if(!quiet) refresh(id); }
ctx.set=function(id,v){ V[id]=v; var f=F(id); if(f) rerender(id); saveDraft(); refresh(id); };
ctx.rerender=rerender; ctx.refresh=refresh;
function wire(f){
  var el=E("f_"+f.id); if(!el) return;
  if(["text","date","time","num","textarea","select",undefined,"job","person"].indexOf(f.type)>-1||!f.type){
    var h=function(){ el.classList.remove("bad"); set(f.id,f.type==="num"?(el.value===""?"":el.value):el.value); };
    el.addEventListener(f.type==="select"||f.type==="date"||f.type==="time"?"change":"input",h); if(f.type!=="select") el.addEventListener("change",h); }
  if(f.type==="confirm") el.onchange=function(){ set(f.id,el.checked); };
  if(f.type==="seg"||f.type==="chips") el.querySelectorAll(".chip").forEach(function(c){ c.onclick=function(){ var o=c.getAttribute("data-v");
    if(f.type==="seg"){ var nv=V[f.id]===o?"":o; el.querySelectorAll(".chip").forEach(function(x){x.classList.toggle("on",x.getAttribute("data-v")===nv);}); set(f.id,nv); }
    else { var a=Array.isArray(V[f.id])?V[f.id].slice():[]; var i=a.indexOf(o); if(i>-1) a.splice(i,1); else a.push(o); c.classList.toggle("on"); set(f.id,a); } }; });
  if(f.type==="checks"){ var it=items(f);
    el.querySelectorAll("[data-r]").forEach(function(b){ b.onclick=function(){ var i=+b.closest(".ck").getAttribute("data-i"), cv=Object.assign({},V[f.id]||{}); cv[it[i]]=Object.assign({},cv[it[i]]||{},{r:b.getAttribute("data-r")}); V[f.id]=cv; rerender(f.id); saveDraft(); refresh(f.id); var n=document.querySelector('[data-f="'+f.id+'"] [data-note="'+i+'"]'); if(n) n.focus(); }; });
    el.querySelectorAll("[data-note]").forEach(function(n){ n.oninput=function(){ var i=+n.getAttribute("data-note"), cv=V[f.id]||{}; cv[it[i]]=Object.assign({},cv[it[i]]||{},{n:n.value}); V[f.id]=cv; saveDraft(); }; });
    var all=el.querySelector("[data-all]"); if(all) all.onclick=function(){ var cv=Object.assign({},V[f.id]||{}); it.forEach(function(x){ if(!cv[x]||!cv[x].r) cv[x]={r:"Pass"}; }); V[f.id]=cv; rerender(f.id); saveDraft(); refresh(f.id); }; }
  if(f.type==="rows"){
    el.querySelectorAll("[data-c]").forEach(function(inp){ var h2=function(){ var r=+inp.getAttribute("data-r"), rows=V[f.id]||[]; rows[r][inp.getAttribute("data-c")]=inp.value; V[f.id]=rows; saveDraft(); if(C.onChange) C.onChange(f.id,V,ctx); }; inp.oninput=h2; inp.onchange=h2; });
    el.querySelectorAll("[data-del]").forEach(function(b){ b.onclick=function(){ var rows=(V[f.id]||[]).slice(); rows.splice(+b.getAttribute("data-del"),1); V[f.id]=rows; rerender(f.id); saveDraft(); refresh(f.id); }; });
    el.querySelector("[data-add]").onclick=function(){ var rows=(V[f.id]||[]).slice(), last=rows[rows.length-1]||{}, nr={}; (f.cols||[]).forEach(function(c){ if(c.carry&&last[c.id]) nr[c.id]=last[c.id]; }); rows.push(nr); V[f.id]=rows; rerender(f.id); saveDraft(); refresh(f.id); }; }
  if(f.type==="photos") document.querySelectorAll('[data-ph="'+f.id+'"]').forEach(function(inp){ inp.onchange=function(){ Array.prototype.forEach.call(inp.files,function(file){ addPhoto(f.id,file); }); inp.value=""; }; });
}
/* ---------- photos ---------- */
function scale(img,max,q){var w=img.width,h=img.height;if(w>h&&w>max){h=Math.round(h*max/w);w=max;}else if(h>=w&&h>max){w=Math.round(w*max/h);h=max;}var c=document.createElement("canvas");c.width=w;c.height=h;c.getContext("2d").drawImage(img,0,0,w,h);return c.toDataURL("image/jpeg",q);}
function addPhoto(id,file){ if(!/^image\//.test(file.type)) return; var rd=new FileReader(); rd.onload=function(e){ var img=new Image(); img.onload=function(){ (PHOTOS[id]=PHOTOS[id]||[]).push({full:scale(img,1600,0.8),thumb:scale(img,240,0.7)}); drawPhotos(id); }; img.src=e.target.result; }; rd.readAsDataURL(file); }
function drawPhotos(id){ var el=E("f_"+id); if(!el) return; var a=PHOTOS[id]||[]; el.innerHTML=a.map(function(p,i){ return '<div class="ph"><img src="'+p.thumb+'"><button type="button" data-x="'+i+'">&times;</button></div>'; }).join("");
  el.querySelectorAll("[data-x]").forEach(function(b){ b.onclick=function(){ a.splice(+b.getAttribute("data-x"),1); drawPhotos(id); }; }); }
function blobOf(u){var b=atob(u.split(",")[1]),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return new Blob([a],{type:"image/jpeg"});}
var FOLDER=null;
async function uploadPhotos(progress){
  var all=[]; Object.keys(PHOTOS).forEach(function(id){ (PHOTOS[id]||[]).forEach(function(p){ all.push({id:id,p:p}); }); });
  if(!all.length) return [];
  if(!FOLDER){ var d=new Date(); FOLDER=(C.photoRoot||"Form Photos")+"/"+cleanName((V[C.dateField]||today())+" "+(C.photoName?C.photoName(V,ctx):"")+" "+pad(d.getHours())+pad(d.getMinutes()));}
  var n=0, out=[];
  for(var i=0;i<all.length;i++){ var x=all[i]; n++; if(progress) progress(n,all.length);
    if(!x.p.path){ var path=FOLDER+"/"+cleanName((F(x.id)&&F(x.id).label)||x.id)+" "+n+".jpg"; await gx("PUT",SITEURL+"/drive/root:/"+encPath(path)+":/content",blobOf(x.p.full)); x.p.path=path; }
    out.push(x.p.path); }
  return out;
}
/* ---------- values for SharePoint / report ---------- */
function textOf(f,v){
  if(f.type==="chips") return (v||[]).join(", ");
  if(f.type==="confirm") return v?"Yes":"";
  if(f.type==="checks"){ var it=items(f), cv=v||{}; return it.map(function(x){ var r=cv[x]||{}; return x+": "+(r.r==="Fail"?"DEFECT"+(r.n?" — "+r.n:""):(r.r==="Pass"?"OK":(r.r||"—"))); }).join("\n"); }
  if(f.type==="rows") return (v||[]).map(function(r,i){ return (i+1)+". "+f.cols.map(function(c){ return r[c.id]?(c.label+": "+r[c.id]):""; }).filter(Boolean).join(" · "); }).join("\n");
  if(f.type==="photos") return (PHOTOS[f.id]||[]).length?((PHOTOS[f.id].length)+" photo(s)"):"";
  return v==null?"":String(v);
}
function defects(){ var d=[]; allFields().forEach(function(f){ if(f.type!=="checks"||!shown(f)) return; var cv=V[f.id]||{}; items(f).forEach(function(x){ if(cv[x]&&cv[x].r==="Fail") d.push(x+(cv[x].n?" — "+cv[x].n:"")); }); }); return d; }
ctx.defects=defects;
function valHTML(f,v){
  if(f.type==="checks"){ var it=items(f), cv=v||{}; return '<table style="border-collapse:collapse;width:100%;font-size:13px">'+it.map(function(x){ var r=cv[x]||{}; var col=r.r==="Fail"?"#b91c1c":r.r==="Pass"?"#15803d":"#6b7280";
    return '<tr><td style="padding:3px 8px 3px 0;border-bottom:1px solid #eee">'+esc(x)+'</td><td style="padding:3px 0;border-bottom:1px solid #eee;color:'+col+';font-weight:700;white-space:nowrap">'+(r.r==="Fail"?"DEFECT":r.r==="Pass"?"OK":esc(r.r||"—"))+'</td><td style="padding:3px 0 3px 8px;border-bottom:1px solid #eee">'+esc(r.n||"")+'</td></tr>'; }).join("")+'</table>'; }
  if(f.type==="rows"){ var rows=v||[]; if(!rows.length) return "—"; return '<table style="border-collapse:collapse;width:100%;font-size:12.5px"><tr>'+f.cols.map(function(c){return '<th style="text-align:left;border-bottom:2px solid #ddd;padding:4px">'+esc(c.label)+'</th>';}).join("")+'</tr>'+
    rows.map(function(r){ return '<tr>'+f.cols.map(function(c){ return '<td style="border-bottom:1px solid #eee;padding:4px">'+esc(r[c.id]||"")+'</td>'; }).join("")+'</tr>'; }).join("")+'</table>'; }
  var t=textOf(f,v); return t?esc(t).replace(/\n/g,"<br>"):'<span style="color:#9ca3af">—</span>';
}
function reportHTML(paths){
  var d=defects(), H=[];
  H.push('<div style="font-family:Segoe UI,Arial,sans-serif;color:#1f2937;max-width:760px">');
  H.push('<div style="background:#7f1d1d;color:#fff;padding:12px 16px;border-radius:8px 8px 0 0"><div style="font-size:12px;opacity:.85">VISION MECHANICAL</div><div style="font-size:20px;font-weight:700">'+esc(C.reportTitle?C.reportTitle(V,ctx):C.name)+'</div></div>');
  if(C.banner){ var b=C.banner(V,ctx); if(b) H.push('<div style="background:'+(b.crit?'#fde8e8':'#dcfce7')+';color:'+(b.crit?'#b91c1c':'#15803d')+';padding:10px 16px;font-weight:700">'+esc(b.text)+'</div>'); }
  C.sections.forEach(function(s){ if(s.showIf&&!s.showIf(V,ctx)) return; var fs=s.fields.filter(function(f){ return shown(f)&&f.type!=="photos"&&!f.noReport; }); if(!fs.length) return;
    H.push('<h3 style="color:#7f1d1d;margin:16px 0 6px;font-size:15px;border-bottom:1px solid #e5e7eb;padding-bottom:4px">'+esc(s.title)+'</h3>');
    var simple=fs.filter(function(f){return f.type!=="checks"&&f.type!=="rows";}), big=fs.filter(function(f){return f.type==="checks"||f.type==="rows";});
    if(simple.length) H.push('<table style="border-collapse:collapse;width:100%;font-size:13.5px">'+simple.map(function(f){ return '<tr><td style="padding:4px 10px 4px 0;color:#6b7280;width:40%;vertical-align:top">'+esc(f.short||f.label||f.text)+'</td><td style="padding:4px 0;font-weight:600">'+valHTML(f,V[f.id])+'</td></tr>'; }).join("")+'</table>');
    big.forEach(function(f){ if(f.label) H.push('<div style="font-size:12px;color:#6b7280;margin:8px 0 4px">'+esc(f.label)+'</div>'); H.push(valHTML(f,V[f.id])); }); });
  if(paths&&paths.length) H.push('<p style="color:#6b7280;font-size:12px;margin-top:10px">'+paths.length+' photo'+(paths.length>1?"s":"")+' attached.</p>');
  H.push('<p style="color:#6b7280;font-size:12px;margin-top:12px">Submitted '+esc(new Date().toLocaleString())+' by '+esc(ctx.myName||"")+' ('+esc(ctx.loginEmail)+').</p></div>');
  return H.join("");
}
function buildFields(paths){
  var f={Title:C.title?C.title(V,ctx):C.name};
  allFields().forEach(function(x){ if(!x.col||x.type==="photos") return; if(!shown(x)) return; var v=V[x.id];
    if(x.sp==="date"){ if(v) f[x.col]=d10(v)+"T12:00:00Z"; } else if(x.sp==="num"){ var n=parseFloat(v); if(!isNaN(n)) f[x.col]=n; } else { var t=textOf(x,v); if(t!=="") f[x.col]=x.sp==="note"?t:t.slice(0,255); } });
  var d=defects(); f.Defects=d.join("\n"); f.HasDefects=d.length?"Yes":"No";
  f.ReportHTML=reportHTML(paths); f.PhotoPaths=JSON.stringify(paths||[]); f.LoginEmail=ctx.loginEmail; f.SubmittedBy=ctx.myName||ctx.loginEmail; f.SubmittedAt=new Date().toLocaleString();
  if(C.build) Object.assign(f,C.build(V,ctx)||{});
  if(ctx.cols) Object.keys(f).forEach(function(k){ if(k!=="Title"&&!ctx.cols[k]) delete f[k]; });
  Object.keys(f).forEach(function(k){ if(f[k]===null||f[k]===undefined) delete f[k]; });
  return f;
}
/* ---------- drafts ---------- */
function saveDraft(){ if(!C) return; try{ localStorage.setItem(C.draftKey,JSON.stringify({V:V,ts:Date.now()})); }catch(e){} }
function loadDraft(){ try{ var d=JSON.parse(localStorage.getItem(C.draftKey)||"null"); if(d&&d.V&&Date.now()-(d.ts||0)<7*864e5){ Object.keys(d.V).forEach(function(k){ V[k]=d.V[k]; }); return true; } }catch(e){} return false; }
function clearDraft(){ try{ localStorage.removeItem(C.draftKey); }catch(e){} }
ctx.clearDraft=clearDraft;
/* ---------- submit ---------- */
async function submit(){
  var msg=E("vfMsg"), btn=E("vfSubmit"), miss=[];
  document.querySelectorAll(".bad").forEach(function(x){x.classList.remove("bad");});
  allFields().forEach(function(f){ if(!f.req||!shown(f)) return; if(isBlank(f,V[f.id])){ miss.push(f.short||f.label||f.text||(f.rowLabel?("at least one "+f.rowLabel.toLowerCase()):"the checklist")); var el=E("f_"+f.id); if(el) el.classList.add("bad"); } });
  allFields().forEach(function(f){ if(f.type!=="checks"||!shown(f)) return; var cv=V[f.id]||{}; items(f).forEach(function(x){ if(cv[x]&&cv[x].r==="Fail"&&!String(cv[x].n||"").trim()) miss.push("what’s wrong with “"+x+"”"); }); });
  allFields().forEach(function(f){ if(f.type!=="rows"||!shown(f)) return; (V[f.id]||[]).forEach(function(r,i){ f.cols.forEach(function(c){ if(c.req&&!String(r[c.id]||"").trim()) miss.push((f.rowLabel||"Item")+" "+(i+1)+": "+c.label); }); }); });
  if(C.validate) miss=miss.concat(C.validate(V,ctx)||[]);
  if(miss.length){ msg.className="msg err"; msg.innerHTML="Please fill in: "+miss.map(esc).join(", ")+"."; var b=document.querySelector(".bad"); if(b) b.scrollIntoView({behavior:"smooth",block:"center"}); else msg.scrollIntoView({behavior:"smooth",block:"center"}); return; }
  if(!ctx.listId){ msg.className="msg err"; msg.textContent="The “"+C.listName+"” list isn't set up in SharePoint yet. Your entry is saved on this phone."; return; }
  if(navigator.onLine===false){ msg.className="msg err"; msg.textContent="You're offline — your entry is saved. Move to better signal and tap Submit again."; return; }
  btn.disabled=true; msg.className="msg info"; msg.textContent="Submitting…";
  try{
    var paths=await uploadPhotos(function(i,n){ msg.textContent="Uploading photo "+i+" of "+n+"…"; });
    msg.textContent="Saving…";
    var item=await gx("POST",GRAPH+ctx.listId+"/items",{fields:buildFields(paths)});
    var handoff=true; if(C.afterSubmit){ try{ await C.afterSubmit(V,ctx,item); }catch(e){ handoff=false; } }
    if(handoff){ msg.className="msg ok"; msg.innerHTML=esc(C.doneText?C.doneText(V,ctx):"Submitted. Filed to SharePoint."); }
    else { msg.className="msg err"; msg.innerHTML="<b>Saved, but nobody was notified.</b> Your entry is filed, but the action item didn't go through"+(C.notifyWho?(" to "+esc(C.notifyWho(V,ctx))):"")+". Call or text them so they know."; } btn.textContent="Submitted"; clearDraft(); E("vfNew").style.display="block";
    window.scrollTo({top:document.body.scrollHeight,behavior:"smooth"});
  }catch(e){ btn.disabled=false; msg.className="msg err"; msg.textContent="Couldn't submit yet ("+(e.message||e)+"). Your entry is saved — move to better signal and tap Submit again."; }
}
function resetForm(){ Object.keys(V).forEach(function(k){ delete V[k]; }); Object.keys(PHOTOS).forEach(function(k){ delete PHOTOS[k]; }); FOLDER=null; clearDraft(); defaults(); renderForm(); refresh(null);
  E("vfSubmit").disabled=false; E("vfSubmit").textContent=C.submitLabel||"Submit"; E("vfNew").style.display="none"; E("vfMsg").className="msg"; window.scrollTo(0,0); if(C.onReset) C.onReset(V,ctx); }
ctx.reset=resetForm;
function defaults(){ allFields().forEach(function(f){ if(V[f.id]!==undefined&&V[f.id]!=="") return; var d=f.def; if(typeof d==="function") d=d(V,ctx); if(d!==undefined) V[f.id]=d; }); }

/* ---------- boot ---------- */
async function boot(){
  account=msalApp.getActiveAccount()||msalApp.getAllAccounts()[0]; msalApp.setActiveAccount(account);
  ctx.loginEmail=(account.username||"").toLowerCase(); ctx.myName=account.name||"";
  E("vfGate").style.display="none"; E("vfApp").style.display="block"; E("vfFoot").style.display="block";
  try{ var emps=await pullAll(EMP,"EmployeeName,LoginEmail,Active,Admin,Foreman,OfficeStaff,ShopAccess"); ctx.emps=emps.filter(function(f){return (f.Active||"Yes")!=="No"&&f.EmployeeName;});
    ctx.emps.forEach(function(f){ var em=String(f.LoginEmail||"").toLowerCase().trim()||autoEmail(f.EmployeeName); f._email=em; if(em===ctx.loginEmail) ctx.myName=f.EmployeeName.trim(); });
    ctx.people=ctx.emps.map(function(f){return f.EmployeeName.trim();}).sort(); E("vfPeople").innerHTML=ctx.people.map(function(n){return '<option value="'+esc(n)+'">';}).join(""); }catch(e){}
  E("vfWho").textContent=ctx.myName||ctx.loginEmail;
  var had=loadDraft(); defaults(); renderForm();
  if(had){ var m=E("vfMsg"); m.className="msg info"; m.innerHTML='Picked up where you left off. <a href="#" id="vfFresh">Start over</a>'; E("vfFresh").onclick=function(ev){ ev.preventDefault(); resetForm(); }; }
  (async function(){ try{ ctx.listId=await named(C.listName); if(!ctx.listId){ var w=E("vfWarn"); w.style.display="block"; w.textContent="Heads up: the “"+C.listName+"” list isn't set up in SharePoint yet, so this can't be filed. Your entries are saved on this phone."; return; }
      var c=await gx("GET",GRAPH+ctx.listId+"/columns?$select=name,readOnly"); ctx.cols={}; (c.value||[]).forEach(function(x){ if(!x.readOnly) ctx.cols[x.name]=1; }); }catch(e){} })();
  pullAll(JOBTASKS,"JobNo,JobName,Active").then(function(rows){ var seen={},arr=[]; rows.forEach(function(f){ if((f.Active||"Yes")==="No") return; var jn=(f.JobNo||"").trim(); if(!jn||seen[jn]) return; seen[jn]=1; arr.push(jn+" "+(f.JobName||"").trim()); });
    arr.sort(function(a,b){var x=a.slice(a.indexOf(" ")+1).toLowerCase(),y=b.slice(b.indexOf(" ")+1).toLowerCase();return x.localeCompare(y)||a.localeCompare(b);}); ctx.jobs=arr; E("vfJobs").innerHTML=arr.map(function(s){return '<option value="'+esc(s)+'">';}).join(""); }).catch(function(){});
  if(C.load){ try{ await C.load(ctx); }catch(e){} refresh(null); }
  if(C.panel){ try{ await C.panel(ctx,E("vfPanel")); }catch(e){} }
}
function start(cfg){
  C=cfg; var st=document.createElement("style"); st.textContent=CSS+(cfg.css||""); document.head.appendChild(st);
  document.body.innerHTML='<div id="vfGate" class="gate"><div class="box"><img src="'+LOGO+'" alt="Vision Mechanical"><h1>'+esc(cfg.name)+'</h1><p>'+esc(cfg.intro||"Sign in with your Vision Mechanical account.")+'</p><button id="vfSignin">Sign in with Microsoft</button><div id="vfGateMsg" style="margin-top:14px;font-size:13px;opacity:.9"></div></div></div>'+
    '<header class="vf"><div class="row"><img src="'+LOGO+'" alt=""><div><h1>'+esc(cfg.name)+'</h1><div class="sub" id="vfWho"></div></div><a class="home" href="/portal.html">Portal</a></div></header>'+
    '<div class="wrap" id="vfApp" style="display:none"><div class="note warn" id="vfWarn" style="display:none"></div><div id="vfPanel"></div><div id="vfForm"></div><div class="msg" id="vfMsg"></div></div>'+
    '<div class="foot" id="vfFoot" style="display:none"><div class="inner"><button class="btn btn-primary" id="vfSubmit">'+esc(cfg.submitLabel||"Submit")+'</button><button class="btn btn-ghost" id="vfNew" style="display:none">Start a new one</button></div></div>'+
    '<datalist id="vfJobs"></datalist><datalist id="vfPeople"></datalist>'+(cfg.datalists||"");
  E("vfSubmit").onclick=submit; E("vfNew").onclick=resetForm;
  msalApp=new msal.PublicClientApplication({auth:{clientId:"ece3c8e3-0f54-49dc-bf83-b46411ade0aa",authority:"https://login.microsoftonline.com/8d64d0b9-91ba-4959-a83c-2e7e8cf233b3",redirectUri:(window.location.origin+"/auth.html")},cache:{cacheLocation:"localStorage"}});
  E("vfSignin").onclick=function(){ msalApp.loginRedirect({scopes:[SCOPE]}); };
  msalApp.handleRedirectPromise().then(function(r){ var a=r&&r.account?r.account:(msalApp.getAllAccounts()[0]||null); if(a){ msalApp.setActiveAccount(a); boot(); } }).catch(function(e){ E("vfGateMsg").textContent="Sign-in error: "+e.message; });
  document.addEventListener("visibilitychange",function(){ if(document.visibilityState==="hidden") saveDraft(); });
}
window.VMForm={start:start,ctx:ctx,esc:esc,iso:iso,today:today,addDays:addDays,d10:d10,shortD:shortD,yes:yes};
})();
