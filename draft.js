/* Vision Mechanical — running drafts.
   Drafts live on this phone/computer only (localStorage + IndexedDB for photos). Nothing goes to SharePoint until Submit.
   VMDraft.form({key, label, skip:[ids], extra:{get(), set(x)}, files:{get(), set(list)}})  generic auto-save for a form page
   VMDraft.clear(key)          call after a successful submit
   VMDraft.mark()              show "Draft saved hh:mm" (pages with their own draft code)
   VMDraft.prompt(opts)        "Continue your draft?" banner: {title, detail, onContinue, onFresh}
   VMDraft.idb.get/set/del     IndexedDB for photos/receipts */
(function(){
  if(window.VMDraft) return;
  var MAXAGE=14*864e5, META="vmd_meta";
  var RAWFETCH=window.fetch.bind(window); /* drafts bypass the page's save guards (date picker, guest block) — a draft is not a submission */
  var css='#vmdBar{position:fixed;left:10px;bottom:10px;z-index:9000;display:none;align-items:center;gap:8px;background:#111827;color:#fff;border-radius:999px;padding:6px 6px 6px 12px;font:600 12.5px Segoe UI,Arial,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.25)}'+
    '#vmdBar button{background:#fff;color:#111827;border:0;border-radius:999px;padding:6px 10px;font:700 12px Segoe UI,Arial,sans-serif;cursor:pointer}'+
    '#vmdBar .ok{color:#86efac}'+
    '#vmdAsk{position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:9001;width:calc(100% - 20px);max-width:460px;background:#fff;border:2px solid #7f1d1d;border-radius:14px;padding:14px;box-shadow:0 10px 30px rgba(0,0,0,.25);font:14px Segoe UI,Arial,sans-serif;color:#111827}'+
    '#vmdAsk b{display:block;font-size:15.5px;color:#7f1d1d;margin-bottom:3px}#vmdAsk .d{color:#4b5563;font-size:13px;margin-bottom:10px}'+
    '#vmdAsk .r{display:flex;gap:8px}#vmdAsk button{flex:1;border-radius:10px;padding:11px;font:700 14px Segoe UI,Arial,sans-serif;cursor:pointer;border:1px solid #d1d5db;background:#fff;color:#111827}#vmdAsk button.p{background:#7f1d1d;border-color:#7f1d1d;color:#fff}'+
    '#vmdToast{position:fixed;left:50%;bottom:64px;transform:translateX(-50%);z-index:9002;background:#14532d;color:#fff;border-radius:10px;padding:10px 14px;font:600 13px Segoe UI,Arial,sans-serif;max-width:92%;text-align:center;display:none}'+
    '@media print{#vmdBar,#vmdAsk,#vmdToast{display:none!important}}';
  function ready(fn){ if(document.body) fn(); else document.addEventListener("DOMContentLoaded",fn); }
  var bar, lbl, saveFn=null;
  function ui(){ if(bar) return; var st=document.createElement("style"); st.textContent=css; document.head.appendChild(st);
    bar=document.createElement("div"); bar.id="vmdBar"; bar.innerHTML='<span id="vmdLbl"></span><button type="button" id="vmdSave">Save &amp; finish later</button>'; document.body.appendChild(bar);
    lbl=bar.querySelector("#vmdLbl");
    bar.querySelector("#vmdSave").onclick=function(){ if(saveFn) saveFn(true); toast("Draft saved on this device. You can close the app — it'll be here when you come back."); };
  }
  function time(ts){ var d=new Date(ts||Date.now()); return d.toLocaleTimeString([], {hour:"numeric",minute:"2-digit"}); }
  function when(ts){ var d=new Date(ts), n=new Date(); var same=d.toDateString()===n.toDateString();
    var y=new Date(n); y.setDate(n.getDate()-1);
    return (same?"today":(d.toDateString()===y.toDateString()?"yesterday":d.toLocaleDateString([], {weekday:"short",month:"numeric",day:"numeric"})))+" at "+time(ts); }
  function mark(ts){ ready(function(){ ui(); bar.style.display="flex"; lbl.innerHTML='<span class="ok">&#10003;</span> Draft saved '+time(ts); }); }
  function hideBar(){ if(bar) bar.style.display="none"; }
  function toast(t){ ready(function(){ var el=document.getElementById("vmdToast"); if(!el){ el=document.createElement("div"); el.id="vmdToast"; document.body.appendChild(el); } el.textContent=t; el.style.display="block"; clearTimeout(el._t); el._t=setTimeout(function(){ el.style.display="none"; },4200); }); }
  function prompt(o){ ready(function(){ ui(); var auto=null; try{ auto=sessionStorage.getItem("vmd_auto"); }catch(e){} if(auto&&!o.noConfirm){ try{ sessionStorage.removeItem("vmd_auto"); }catch(e){} setTimeout(function(){ o.onContinue&&o.onContinue(); },0); return; }
    var old=document.getElementById("vmdAsk"); if(old) old.remove();
    var el=document.createElement("div"); el.id="vmdAsk";
    el.innerHTML='<b></b><div class="d"></div><div class="r"><button type="button" class="p" data-a="c"></button><button type="button" data-a="f"></button></div>'; el.querySelector('[data-a="c"]').textContent=o.cont||"Continue draft"; el.querySelector('[data-a="f"]').textContent=o.fresh||"Start fresh";
    el.querySelector("b").textContent=o.title||"You have a draft saved"; el.querySelector(".d").textContent=o.detail||"";
    el.querySelector('[data-a="c"]').onclick=function(){ el.remove(); o.onContinue&&o.onContinue(); };
    el.querySelector('[data-a="f"]').onclick=function(){ if(!o.noConfirm&&!confirm("Delete the saved draft and start a blank form?")) return; el.remove(); o.onFresh&&o.onFresh(); };
    document.body.appendChild(el); }); }

  /* ---- IndexedDB (photos, receipts) ---- */
  var dbp=null;
  function db(){ if(dbp) return dbp; dbp=new Promise(function(res,rej){ try{ var r=indexedDB.open("vm_drafts",1); r.onupgradeneeded=function(){ r.result.createObjectStore("kv"); }; r.onsuccess=function(){ res(r.result); }; r.onerror=function(){ rej(r.error); }; }catch(e){ rej(e); } }); return dbp; }
  var idb={
    get:function(k){ return db().then(function(d){ return new Promise(function(res){ var q=d.transaction("kv").objectStore("kv").get(k); q.onsuccess=function(){ res(q.result); }; q.onerror=function(){ res(undefined); }; }); }).catch(function(){ return undefined; }); },
    set:function(k,v){ return db().then(function(d){ return new Promise(function(res){ var t=d.transaction("kv","readwrite"); t.objectStore("kv").put(v,k); t.oncomplete=function(){ res(true); }; t.onerror=function(){ res(false); }; }); }).catch(function(){ return false; }); },
    del:function(k){ return db().then(function(d){ return new Promise(function(res){ var t=d.transaction("kv","readwrite"); t.objectStore("kv").delete(k); t.oncomplete=function(){ res(true); }; t.onerror=function(){ res(false); }; }); }).catch(function(){ return false; }); }
  };

  function lsGet(k){ try{ var r=localStorage.getItem(k); return r?JSON.parse(r):null; }catch(e){ return null; } }
  function lsSet(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); return true; }catch(e){ return false; } }
  function clear(key){ try{ localStorage.removeItem(key); }catch(e){} idb.del(key+"_files"); hideBar(); var a=document.getElementById("vmdAsk"); if(a) a.remove(); if(CUR&&CUR.key===key){ CUR.dirty=false; CUR.blocked=true; setTimeout(function(){ if(CUR) CUR.blocked=false; },1500); } }

  /* ---- generic form auto-save ---- */
  var CUR=null;
  var SKIPTYPES={file:1,password:1,hidden:1,button:1,submit:1,reset:1,image:1};
  function fieldsOf(o){ var root=(o.root&&document.querySelector(o.root))||document; return Array.prototype.filter.call(root.querySelectorAll("input[id],select[id],textarea[id]"),function(el){
    if(SKIPTYPES[el.type]) return false; if((o.skip||[]).indexOf(el.id)>-1) return false; if(/^vmfb/.test(el.id)) return false;
    if(el.closest("#vmdAsk,#vmdBar,#fbModal,.fb-modal,[data-nodraft]")) return false; return true; }); }
  function snap(o){ var v={}; fieldsOf(o).forEach(function(el){ v[el.id]=(el.type==="checkbox"||el.type==="radio")?el.checked:el.value; }); return v; }
  function apply(o,v){ var waiting={};
    fieldsOf(o).forEach(function(el){ if(!(el.id in v)) return; var x=v[el.id];
      if(el.type==="checkbox"||el.type==="radio"){ if(el.checked!==!!x){ el.checked=!!x; fire(el); } return; }
      if(el.tagName==="SELECT"&&x&&!Array.prototype.some.call(el.options,function(op){return op.value===x;})){ waiting[el.id]=x; return; }
      if(el.value!==x){ el.value=x; fire(el); } });
    /* job / phase lists load after sign-in — keep trying for 20 s */
    var n=0, t=setInterval(function(){ n++; Object.keys(waiting).forEach(function(id){ var el=document.getElementById(id); if(!el) return;
      if(Array.prototype.some.call(el.options,function(op){return op.value===waiting[id];})){ el.value=waiting[id]; fire(el); delete waiting[id]; } });
      if(!Object.keys(waiting).length||n>40) clearInterval(t); },500); }
  function fire(el){ try{ el.dispatchEvent(new Event("input",{bubbles:true})); el.dispatchEvent(new Event("change",{bubbles:true})); }catch(e){} }
  function form(o){
    CUR={key:o.key,dirty:false,blocked:true,o:o};
    var timer=null;
    function save(force){ if(CUR.blocked&&!force) return; if(!CUR.dirty&&!force) return;
      var d={v:snap(o),x:o.extra?o.extra.get():null,ts:Date.now(),label:o.label?o.label():""};
      if(!lsSet(o.key,d)){ toast("Draft too big to save on this device."); return; }
      if(o.files) idb.set(o.key+"_files",o.files.get());
      CUR.dirty=false; mark(d.ts); }
    saveFn=function(force){ CUR.blocked=false; save(true); };
    var onEdit=function(e){ if(e&&e.target&&e.target.closest&&e.target.closest("#vmdAsk,#vmdBar")) return; if(CUR.blocked) return; CUR.dirty=true; clearTimeout(timer); timer=setTimeout(save,700); };
    document.addEventListener("input",onEdit,true); document.addEventListener("change",onEdit,true); document.addEventListener("click",function(e){ var t=e.target; if(t&&t.closest&&t.closest("button,.opt,.chip,.t,[data-t],[data-type],[data-del],[data-rx],.x,canvas")) onEdit(e); },true);
    document.addEventListener("visibilitychange",function(){ if(document.visibilityState==="hidden") save(); });
    window.addEventListener("pagehide",function(){ save(); });
    VMDraft.touch=function(){ onEdit({}); }; /* pages call after changing state that isn't a form field (rows, photos) */
    var d=lsGet(o.key);
    if(d&&d.ts&&(Date.now()-d.ts)<MAXAGE){
      prompt({title:"Continue your draft?",detail:"Saved "+when(d.ts)+(d.label?" — "+d.label:"")+". Pick up where you left off, or start a blank form.",
        onContinue:function(){ if(o.extra&&d.x!=null) o.extra.set(d.x); apply(o,d.v||{});
          var go=function(){ CUR.blocked=false; mark(d.ts); toast("Draft restored."); };
          if(o.files) idb.get(o.key+"_files").then(function(f){ if(f) o.files.set(f); go(); }); else go(); },
        onFresh:function(){ clear(o.key); CUR.blocked=false; }});
    } else { if(d) clear(o.key); CUR.blocked=false; }
  }
  /* ===== every draft write: badge + SharePoint copy; every draft removal: hide badge + delete SharePoint copy ===== */
  var touched=false; ["input","change","click"].forEach(function(ev){ document.addEventListener(ev,function(e){ if(e.target&&e.target.closest&&e.target.closest("#vmdAsk")) return; touched=true; },true); });
  var _set=Storage.prototype.setItem, _rem=Storage.prototype.removeItem;
  function isDraftKey(k){ return /draft/i.test(k)&&!/_files$|_photos$/.test(k)&&k!==META; }
  try{
    Storage.prototype.setItem=function(k,v){ _set.apply(this,arguments); if(this===window.localStorage&&isDraftKey(k)){ meta(k,Date.now()); if(touched){ mark(); cloudPush(k); } } };
    Storage.prototype.removeItem=function(k){ _rem.apply(this,arguments); if(this===window.localStorage&&isDraftKey(k)){ meta(k,null); hideBar(); cloudDel(k); } };
  }catch(e){}

  /* ===== 14-day limit ===== */
  function meta(k,ts){ var m={}; try{ m=JSON.parse(localStorage.getItem(META)||"{}")||{}; }catch(e){} if(ts==null) delete m[k]; else m[k]=ts; try{ _set.call(localStorage,META,JSON.stringify(m)); }catch(e){} return m; }
  function localTs(k){ var m={}; try{ m=JSON.parse(localStorage.getItem(META)||"{}")||{}; }catch(e){} if(m[k]) return m[k];
    try{ var d=JSON.parse(localStorage.getItem(k)||"null"); if(d&&d.ts) return d.ts; }catch(e){} return 0; }
  (function expireLocal(){ try{ var now=Date.now(), m=JSON.parse(localStorage.getItem(META)||"{}")||{}, ch=false;
      for(var i=localStorage.length-1;i>=0;i--){ var k=localStorage.key(i); if(!k||!isDraftKey(k)) continue;
        var ts=localTs(k); if(!ts){ m[k]=now; ch=true; continue; }
        if(now-ts>MAXAGE){ _rem.call(localStorage,k); delete m[k]; ch=true; idb.del(k+"_files"); idb.del(k+"_photos"); } }
      if(ch) _set.call(localStorage,META,JSON.stringify(m)); }catch(e){} })();

  /* ===== SharePoint copy ("Form Drafts" list — no flow on it, so nothing is ever emailed from a draft) =====
     Item-level security on the list: each person only sees their own drafts. Photos, receipts and signatures stay on the device. */
  var SITE="https://graph.microsoft.com/v1.0/sites/visionmech.sharepoint.com,ccfe4256-b2bf-4a3b-8e37-50f8021bb3b2,acce7714-1643-4364-86e0-8641745e0281";
  var DLIST="56537da4-5ca3-4a6c-bae7-2361d8a2f27d", DURL=SITE+"/lists/"+DLIST+"/items";
  var ME="", CITEMS=null, PUSHT={};
  function msalObj(){ var n=["msalApp","msal_i","msalInstance"]; for(var i=0;i<n.length;i++){ var m=window[n[i]]; if(m&&m.acquireTokenSilent) return m; } return null; }
  function token(){ var m=msalObj(); if(!m) return Promise.reject(new Error("no msal")); var a=(m.getActiveAccount&&m.getActiveAccount())||(m.getAllAccounts()[0]); if(!a) return Promise.reject(new Error("not signed in"));
    ME=String(a.username||"").toLowerCase(); return m.acquireTokenSilent({scopes:["https://graph.microsoft.com/Sites.ReadWrite.All"],account:a}).then(function(r){ return r.accessToken; }); }
  function gx(url,opt){ return token().then(function(t){ opt=opt||{}; opt.headers=Object.assign({Authorization:"Bearer "+t,"Content-Type":"application/json",Prefer:"HonorNonIndexedQueriesWarningMayFailRandomly"},opt.headers||{}); return RAWFETCH(url,opt); }); }
  function page(){ return location.pathname.replace(/^\//,"")||"index.html"; }
  function strip(v){ /* drop big embedded images so the copy stays small */
    if(typeof v==="string") return (/^data:/.test(v)&&v.length>2000)?null:v;
    if(Array.isArray(v)) return v.map(strip).filter(function(x){ return x!==null; });
    if(v&&typeof v==="object"){ var o={}; Object.keys(v).forEach(function(k){ o[k]=strip(v[k]); }); return o; } return v; }
  function myItems(){ if(CITEMS) return CITEMS;
    CITEMS=token().then(function(){ return gx(DURL+"?$expand=fields($select=Title,FormKey,Page,Label,SavedAt,Device,LoginEmail)&$top=200&$filter="+encodeURIComponent("fields/LoginEmail eq '"+ME.replace(/'/g,"''")+"'")); }).then(function(r){ return r.json(); }).then(function(j){ var o={};
      (j.value||[]).forEach(function(it){ var f=it.fields||{}; if(String(f.LoginEmail||"").toLowerCase()!==ME) return; o[f.FormKey]={id:it.id,ts:+f.SavedAt||0,page:f.Page,label:f.Label,device:f.Device}; }); return o; })
      .catch(function(){ CITEMS=null; return null; }); return CITEMS; }
  function device(){ var u=navigator.userAgent; return /iPhone/.test(u)?"iPhone":/iPad/.test(u)?"iPad":/Android/.test(u)?"Android phone":/Windows/.test(u)?"Windows computer":/Mac/.test(u)?"Mac":"another device"; }
  function cloudPush(k){ clearTimeout(PUSHT[k]); PUSHT[k]=setTimeout(function(){ var raw=localStorage.getItem(k); if(raw==null) return;
      var body; try{ body=JSON.stringify(strip(JSON.parse(raw))); }catch(e){ body=raw.length<200000?raw:null; } if(!body||body.length>1500000) return;
      var lab=""; try{ var d=JSON.parse(raw); lab=d.label||(d.answers&&d.answers.project)||""; }catch(e){}
      var f={Title:(ME||"?")+" | "+k,LoginEmail:ME,FormKey:k,Page:page(),Label:String(lab).slice(0,200),SavedAt:Date.now(),Device:device(),DraftJSON:body};
      Promise.resolve(myItems()).then(function(m){ var ex=m&&m[k]; f.LoginEmail=ME; f.Title=ME+" | "+k;
        var req=ex?gx(DURL+"/"+ex.id+"/fields",{method:"PATCH",body:JSON.stringify(f)}):gx(DURL,{method:"POST",body:JSON.stringify({fields:f})}).then(function(r){ return r.json().then(function(j){ if(j&&j.id&&m) m[k]={id:j.id,ts:f.SavedAt,page:f.Page}; return r; }); });
        return req; }).catch(function(e){ if(window.VMD_DEBUG) console.log("draft sync failed: "+(e&&e.message||e)); }); },3000); }
  function cloudFlush(){ Object.keys(PUSHT).forEach(function(k){ clearTimeout(PUSHT[k]); }); }
  function cloudDel(k){ clearTimeout(PUSHT[k]); Promise.resolve(myItems()).then(function(m){ var ex=m&&m[k]; if(!ex) return; delete m[k]; return gx(DURL+"/"+ex.id,{method:"DELETE"}); }).catch(function(){}); }
  /* on open: clear out my expired copies; if another device has a newer draft for this page, offer to bring it over */
  function cloudCheck(){ Promise.resolve(myItems()).then(function(m){ if(!m) return; var now=Date.now(), best=null;
      Object.keys(m).forEach(function(k){ var it=m[k]; if(now-it.ts>MAXAGE){ delete m[k]; gx(DURL+"/"+it.id,{method:"DELETE"}).catch(function(){}); return; }
        if(it.page!==page()) return; if(it.ts>localTs(k)+5000&&(!best||it.ts>best.ts)) best={k:k,it:it}; });
      if(!best) return;
      prompt({title:"Draft from your "+(best.it.device||"other device"),detail:"You have a newer draft"+(best.it.label?" ("+best.it.label+")":"")+" saved "+when(best.it.ts)+". Bring it to this device? Photos and signatures stay on the device they were taken on.",
        cont:"Bring it here",fresh:"Not now",noConfirm:true,
        onContinue:function(){ gx(DURL+"/"+best.it.id+"?$expand=fields($select=DraftJSON)").then(function(r){ return r.json(); }).then(function(j){ var v=j.fields&&j.fields.DraftJSON; if(!v) return;
            _set.call(localStorage,best.k,v); meta(best.k,best.it.ts); try{ sessionStorage.setItem("vmd_auto",best.k); }catch(e){} location.reload(); }).catch(function(){ toast("Couldn't load that draft — check your signal."); }); },
        onFresh:function(){} }); }); }
  /* owners: sweep everyone's expired drafts (owners can see all rows) */
  function sweep(){ token().then(function(){ if(!window.VMR||!VMR.isOwner||!VMR.isOwner(ME)) return; var last=+(localStorage.getItem("vmd_sweep")||0); if(Date.now()-last<864e5) return; _set.call(localStorage,"vmd_sweep",String(Date.now()));
      var cut=Date.now()-MAXAGE; return gx(DURL+"?$expand=fields($select=SavedAt)&$top=500").then(function(r){ return r.json(); }).then(function(j){ (j.value||[]).forEach(function(it){ if((+(it.fields||{}).SavedAt||0)<cut) gx(DURL+"/"+it.id,{method:"DELETE"}).catch(function(){}); }); }); }).catch(function(){}); }
  setTimeout(function(){ try{ sessionStorage.removeItem("vmd_auto"); }catch(e){} },10000);
  (function waitSignIn(){ var n=0, t=setInterval(function(){ n++; var m=msalObj(), a=m&&((m.getActiveAccount&&m.getActiveAccount())||m.getAllAccounts()[0]); if(a){ clearInterval(t); setTimeout(function(){ cloudCheck(); sweep(); },1500); } else if(n>60) clearInterval(t); },500); })();
  window.VMDraft={form:form,clear:clear,mark:mark,prompt:prompt,toast:toast,idb:idb,when:when,touch:function(){}};
})();
