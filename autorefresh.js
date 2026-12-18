/* Vision portal: auto-refresh for pages people leave open (v84, Kegan 12/18/2026).
   VMAutoRefresh.start({
     refresh: async function(){...},   // reloads the page's data and re-renders (required)
     minutes: 3,                       // how often (default 3)
     button: element,                  // an existing Refresh button to reuse; otherwise one is added to the header
     label:  false,                    // leave out the "Updated h:mm" line (the page shows its own time)
     watch:  element,                  // the part of the page a refresh redraws: typed text in it means "wait"
     busy:   ".upbox.open,.mvbox.open" // CSS for open edit boxes etc.: if any is on the page, wait
   });
   It never refreshes while someone is typing, has an edit box or pop-up open, has typed text that isn't saved,
   or touched the page in the last 45 seconds. A refresh it had to skip happens as soon as the page is idle.
   Coming back to the tab after the time is up refreshes right away. */
(function(){
  var S=null;
  function fmt(d){ return d.toLocaleTimeString([], {hour:"numeric",minute:"2-digit"}); }
  function visible(el){ if(!el) return false; var cs=getComputedStyle(el); return cs.display!=="none"&&cs.visibility!=="hidden"&&el.getClientRects().length>0; }
  function openOverlay(){
    /* pop-ups: fixed full-screen layers that are showing (Order Log .ov, etc.) */
    var els=document.querySelectorAll(".ov,.modal-bg,.overlay,[role=dialog]");
    for(var i=0;i<els.length;i++){ var cs=getComputedStyle(els[i]); if(cs.position==="fixed"&&cs.display!=="none"&&cs.visibility!=="hidden") return true; }
    return false;
  }
  function typing(){
    var a=document.activeElement; if(!a||a===document.body) return false;
    var t=(a.tagName||"").toLowerCase();
    if(a.isContentEditable) return true;
    if(t==="textarea"||t==="select") return true;
    if(t==="input"){ var ty=(a.type||"text").toLowerCase(); return ["button","submit","checkbox","radio","reset"].indexOf(ty)<0; }
    return false;
  }
  function unsaved(){
    if(!S.watch) return false;
    var f=S.watch.querySelectorAll("textarea,input");
    for(var i=0;i<f.length;i++){ var e=f[i], ty=(e.type||"text").toLowerCase();
      if(e.hasAttribute("data-ar-ignore")||["button","submit","checkbox","radio","reset","hidden","search"].indexOf(ty)>-1) continue;
      if(String(e.value||"").trim()&&e.defaultValue!==e.value) return true; }
    return false;
  }
  function busy(){
    if(typing()||openOverlay()||unsaved()) return "busy";
    if(S.busy&&document.querySelector(S.busy)) return "busy";
    if(String(window.getSelection?window.getSelection():"").length) return "busy";
    if(Date.now()-S.touched<45000) return "busy";
    return "";
  }
  function label(txt,warn){ if(!S.lbl) return; S.lbl.textContent=txt; S.lbl.style.color=warn?"#b45309":""; }
  async function run(manual){
    if(S.running) return; if(!manual&&navigator.onLine===false) return;
    S.running=true; if(S.btn) S.btn.disabled=true; label("Refreshing\u2026");
    var y=window.scrollY;
    try{ await S.refresh(); S.last=Date.now(); label("Updated "+fmt(new Date())); window.scrollTo(0,y); }
    catch(e){ label("Couldn't refresh ("+(e&&e.message?e.message:"error")+")",true); S.last=Date.now()-S.ms+60000; }
    finally{ S.running=false; if(S.btn) S.btn.disabled=false; }
  }
  function tick(){
    if(!S||document.visibilityState!=="visible") return;
    if(Date.now()-S.last<S.ms) return;
    if(busy()){ label("Updated "+fmt(new Date(S.last))+" \u00b7 will refresh when you're done",false); return; }
    run(false);
  }
  function addButton(){
    var row=document.querySelector("header .row")||document.querySelector("header .inner")||document.querySelector("header");
    var b=document.createElement("button"); b.type="button"; b.className="vm-ar-btn"; b.innerHTML="&#8635; Refresh";
    b.style.cssText="margin-left:auto;font-size:13px;font-weight:700;border:1px solid rgba(255,255,255,.5);background:rgba(255,255,255,.14);color:#fff;border-radius:9px;padding:7px 11px;cursor:pointer;white-space:nowrap";
    if(row) row.appendChild(b); else document.body.insertBefore(b,document.body.firstChild);
    return b;
  }
  function addLabel(after){
    var s=document.createElement("div"); s.className="vm-ar-lbl";
    s.style.cssText="font-size:11px;opacity:.85;margin-top:3px;text-align:right;white-space:nowrap";
    var holder=document.createElement("div"); holder.style.cssText="display:flex;flex-direction:column;align-items:flex-end;margin-left:auto";
    after.parentNode.insertBefore(holder,after); holder.appendChild(after); after.style.marginLeft="0"; holder.appendChild(s);
    return s;
  }
  window.VMAutoRefresh={
    start:function(o){
      if(S) return S;
      S={refresh:o.refresh, ms:Math.max(1,o.minutes||3)*60000, watch:o.watch||null, busy:o.busy||"", last:Date.now(), touched:0, running:false};
      S.btn=o.button||addButton();
      S.lbl=(o.label===false)?null:addLabel(S.btn); label("Updated "+fmt(new Date()));
      S.btn.onclick=function(){ run(true); };
      ["pointerdown","keydown","wheel","touchstart"].forEach(function(ev){ document.addEventListener(ev,function(){ S.touched=Date.now(); },{passive:true,capture:true}); });
      document.addEventListener("visibilitychange",function(){ if(document.visibilityState==="visible") { S.touched=0; tick(); } });
      window.addEventListener("online",function(){ tick(); });
      setInterval(tick,20000);
      return S;
    },
    markUpdated:function(){ if(S){ S.last=Date.now(); label("Updated "+fmt(new Date())); } }
  };
})();
