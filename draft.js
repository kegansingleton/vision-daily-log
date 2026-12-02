/* Vision Mechanical — running drafts.
   Drafts live on this phone/computer only (localStorage + IndexedDB for photos). Nothing goes to SharePoint until Submit.
   VMDraft.form({key, label, skip:[ids], extra:{get(), set(x)}, files:{get(), set(list)}})  generic auto-save for a form page
   VMDraft.clear(key)          call after a successful submit
   VMDraft.mark()              show "Draft saved hh:mm" (pages with their own draft code)
   VMDraft.prompt(opts)        "Continue your draft?" banner: {title, detail, onContinue, onFresh}
   VMDraft.idb.get/set/del     IndexedDB for photos/receipts */
(function(){
  if(window.VMDraft) return;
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
  function prompt(o){ ready(function(){ ui(); var old=document.getElementById("vmdAsk"); if(old) old.remove();
    var el=document.createElement("div"); el.id="vmdAsk";
    el.innerHTML='<b></b><div class="d"></div><div class="r"><button type="button" class="p" data-a="c">Continue draft</button><button type="button" data-a="f">Start fresh</button></div>';
    el.querySelector("b").textContent=o.title||"You have a draft saved"; el.querySelector(".d").textContent=o.detail||"";
    el.querySelector('[data-a="c"]').onclick=function(){ el.remove(); o.onContinue&&o.onContinue(); };
    el.querySelector('[data-a="f"]').onclick=function(){ if(!confirm("Delete the saved draft and start a blank form?")) return; el.remove(); o.onFresh&&o.onFresh(); };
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
    if(SKIPTYPES[el.type]) return false; if((o.skip||[]).indexOf(el.id)>-1) return false;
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
    if(d&&d.ts&&(Date.now()-d.ts)<21*864e5){
      prompt({title:"Continue your draft?",detail:"Saved "+when(d.ts)+(d.label?" — "+d.label:"")+". Pick up where you left off, or start a blank form.",
        onContinue:function(){ if(o.extra&&d.x!=null) o.extra.set(d.x); apply(o,d.v||{});
          var go=function(){ CUR.blocked=false; mark(d.ts); toast("Draft restored."); };
          if(o.files) idb.get(o.key+"_files").then(function(f){ if(f) o.files.set(f); go(); }); else go(); },
        onFresh:function(){ clear(o.key); CUR.blocked=false; }});
    } else { if(d) clear(o.key); CUR.blocked=false; }
  }
  /* pages with their own draft code: show the saved badge whenever they write a draft (after the user has touched something) */
  var touched=false; ["input","change"].forEach(function(ev){ document.addEventListener(ev,function(){ touched=true; },true); });
  try{ var _set=Storage.prototype.setItem, _rem=Storage.prototype.removeItem;
    Storage.prototype.setItem=function(k,v){ _set.apply(this,arguments); if(this===window.localStorage&&touched&&/draft/i.test(k)&&!/_files$|_photos$/.test(k)) mark(); };
    Storage.prototype.removeItem=function(k){ _rem.apply(this,arguments); if(this===window.localStorage&&/draft/i.test(k)) hideBar(); };
  }catch(e){}
  window.VMDraft={form:form,clear:clear,mark:mark,prompt:prompt,toast:toast,idb:idb,when:when,touch:function(){}};
})();
