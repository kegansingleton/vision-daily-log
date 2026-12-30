/* ===== Bechtel Billing — editor, fill from daily reports, double-check, setup and the three printouts ===== */

/* ---------- math (same as the workbook) ---------- */
function rates(inv){ return (inv&&inv.frozen)?inv.frozen:S; }       /* a Final invoice keeps the rates it was sent with */
function dayCount(){ return DAYS; }
function calc(inv){
  var R=rates(inv), byCls={}, waOut=[], nonInv={};
  R.classes.forEach(function(c){ byCls[c.n]=0; });
  (inv.was||[]).forEach(function(w){
    var o={wa:w.wa,ref:w.ref,cls:{},hrs:0,cost:{ST:0,OT:0,DT:0},mat:0,frt:0,sub:0};
    (w.rows||[]).forEach(function(r){ var h=(r.h||[]).reduce(function(a,b){return a+num(b);},0); if(!h) return;
      var c=R.classes.filter(function(x){return x.n===r.cls;})[0];
      o.cls[r.cls]=(o.cls[r.cls]||0)+h; o.hrs+=h; byCls[r.cls]=(byCls[r.cls]||0)+h;
      if(c){ o.cost[c.kind||"ST"]+=h*c.rate; if(!c.inv) nonInv[r.cls]=(nonInv[r.cls]||0)+h; } else nonInv[r.cls||"(no classification)"]=(nonInv[r.cls||"(no classification)"]||0)+h; });
    (w.mats||[]).forEach(function(m){ if(m.kind==="Freight") o.frt+=num(m.amt); else o.mat+=num(m.amt); });
    (w.subs||[]).forEach(function(s){ o.sub+=num(s.amt); });
    o.matSub=o.mat+o.frt; o.matMk=o.matSub*num(R.pct.mat)/100; o.tax=(o.matSub+o.matMk)*num(R.pct.tax)/100; o.matTot=o.matSub+o.matMk+o.tax;
    o.subMk=o.sub*num(R.pct.sub)/100; o.subTot=o.sub+o.subMk; o.labor=o.cost.ST+o.cost.OT+o.cost.DT;
    waOut.push(o); });
  var lines=R.classes.filter(function(c){return c.inv;}).map(function(c){ var q=r2(byCls[c.n]||0); return {n:c.n,qty:q,rate:c.rate,tot:r2(q*c.rate),kind:c.kind,slot:c.slot}; });
  var labor=lines.reduce(function(a,l){return a+l.tot;},0);
  var mat=0,matMk=0,tax=0,sub=0,subMk=0; waOut.forEach(function(o){ mat+=o.matSub; matMk+=o.matMk; tax+=o.tax; sub+=o.sub; subMk+=o.subMk; });
  var rental=0, rentLines=R.rentals.map(function(r){ var q=num((inv.rent||{})[r.n]); rental+=q*r.cost; return {n:r.n,qty:q,cost:r.cost,tot:q*r.cost}; });
  var total=labor+mat+matMk+tax+sub+subMk+rental;
  return {lines:lines,labor:r2(labor),mat:r2(mat),matMk:r2(matMk),tax:r2(tax),sub:r2(sub),subMk:r2(subMk),rental:r2(rental),rentLines:rentLines,total:r2(total),was:waOut,byCls:byCls,nonInv:nonInv};
}

/* ---------- editor ---------- */
function dates(){ var a=[]; for(var i=0;i<DAYS;i++) a.push(addDays(INV.start,i)); return a; }
function clsOpts(cur){ var h='<option value=""></option>'; S.classes.forEach(function(c){ h+='<option'+(c.n===cur?' selected':'')+'>'+esc(c.n)+'</option>'; }); if(cur&&!cls(cur)) h+='<option selected>'+esc(cur)+'</option>'; return h; }
function empOpts(cur){ var h='<option value=""></option>'; S.people.forEach(function(p){ h+='<option'+(p.n===cur?' selected':'')+'>'+esc(p.n)+'</option>'; }); if(cur&&!person(cur)) h+='<option selected>'+esc(cur)+'</option>'; return h; }
var OPENWA={};
function rowKind(r){ if(r.k) return r.k; var c=cls(r.cls); return c&&/^(OT|DT)$/.test(c.kind)?c.kind.toLowerCase():"st"; }
/* classification always follows the person on Rates & setup (not on a Final invoice) */
function syncCls(I){ if(I.status==="Final") return false; var ch=false; (I.was||[]).forEach(function(w){ (w.rows||[]).forEach(function(r){ var k=rowKind(r), pp=person(r.emp); r.k=k; if(pp&&pp[k]&&pp[k]!==r.cls){ r.cls=pp[k]; ch=true; } }); }); return ch; }
function sortWas(I){ (I.was||[]).sort(function(a,b){ var x=String(a.wa||"").trim(), y=String(b.wa||"").trim(); if(!x!==!y) return x?-1:1; return x.localeCompare(y,undefined,{numeric:true})||String(a.ref||"").localeCompare(String(b.ref||""),undefined,{numeric:true}); }); }
function renderEdit(){
  if(INV&&syncCls(INV)) setDirty(true);
  if(!INV){ E("vEdit").innerHTML=""; return; }
  var I=INV, H=I.hdr, ds=dates(), fin=I.status==="Final";
  var h='<div class="note" id="eNote" style="display:none"></div>';
  h+='<div class="card"><h2>Invoice '+esc(I.no||"")+' <span class="pill '+(fin?"f":"d")+'">'+esc(I.status||"Draft")+'</span><span class="r">'+
     (S.key==="bechtel"?'<button class="btn" id="eFill">&#8635; Fill from daily reports</button>':'<button class="btn" id="eFillTc">&#8635; Fill from timecards ('+esc(S.tcJob)+')</button>')+'<button class="btn g2" id="eSaveF">'+(fin?"Re-save Final":"Mark Final (sent)")+'</button>'+(fin?'<button class="btn g2" id="eReopen">Back to Draft</button>':'')+(INV_ID?'<button class="btn x" id="eDel" title="Delete this invoice">&#128465; Delete</button>':'')+'</span></h2>'+
     '<div class="g g6">'+
     fld("Invoice #","no",I.no)+fld("Invoice date","date",I.date,"date")+fld("Pay application #","payApp",I.payApp)+fld("Pay period start","start",I.start,"date")+
     '<div><label>Pay period end</label><input value="'+mdy(addDays(I.start,DAYS-1))+'" disabled></div>'+fld("Job # on invoice","h.jobNo",H.jobNo)+'</div>'+
     '<details style="margin-top:8px"><summary style="cursor:pointer;font-weight:800;color:#7f1d1d;font-size:13px">Customer / header lines (kept from the last invoice)</summary><div class="g g4" style="margin-top:6px">'+
     fld("Name","h.name",H.name)+fld("Name (2)","h.name2",H.name2)+fld("Address","h.addr",H.addr)+fld("City","h.city",H.city)+fld("State","h.state",H.state)+fld("Zip","h.zip",H.zip)+fld("Phone line (Attn)","h.attn",H.attn)+
     fld("PO #","h.po",H.po)+fld("Job name","h.jobName",H.jobName)+fld("Line 1","h.l1",H.l1)+fld("Line 2","h.l2",H.l2)+fld("Line 3","h.l3",H.l3)+'</div></details></div>';
  /* WAs */
  h+='<div class="card"><h2>Work authorizations (WA)<span class="r"><button class="btn sm" id="eAddWa">+ Add WA</button><button class="btn sm g2" id="eExpand">Open all</button><button class="btn sm g2" id="eCollapse">Close all</button></span></h2>';
  if(!(I.was||[]).length) h+='<p style="color:#6b7280">No WAs yet. Tap <b>'+(S.key==="bechtel"?'Fill from daily reports':'Fill from timecards')+'</b> or <b>+ Add WA</b>.</p>';
  var t=calc(I);
  (I.was||[]).forEach(function(w,wi){ var o=t.was[wi], open=!!OPENWA[wi];
    h+='<div class="wa '+(open?"open":"closed")+'" data-wa="'+wi+'"><div class="wh"><button class="btn sm g2" data-tog="'+wi+'">'+(open?"&#9660;":"&#9654;")+'</button><b>WA</b><input data-w="'+wi+'" data-wf="wa" value="'+esc(w.wa)+'" placeholder="WA #"><input class="ref" data-w="'+wi+'" data-wf="ref" value="'+esc(w.ref)+'" placeholder="WO # or See Attached">'+
       '<span class="sum" id="waSum'+wi+'">'+hrs(o.hrs)+' hrs · '+money(o.labor+o.matTot+o.subTot)+'</span><button class="btn x" data-wdel="'+wi+'">Delete WA</button></div><div class="body">';
    if(open){
      h+='<div class="scroll"><table class="grid"><tr><th>Employee</th><th>Classification</th>'+ds.map(function(d){ var we=[0,6].indexOf(pd(d).getDay())>-1; return '<th class="'+(we?"we":"")+'">'+dmon(d)+'</th>'; }).join("")+'<th>Hrs</th><th></th></tr>';
      (w.rows||[]).forEach(function(r,ri){ var tot=(r.h||[]).reduce(function(a,b){return a+num(b);},0);
        h+='<tr><td class="nm"><select data-r="'+wi+'.'+ri+'" data-rf="emp">'+empOpts(r.emp)+'</select></td><td class="cl" style="white-space:nowrap;padding:0 8px;font-size:12.5px'+(r.cls&&cls(r.cls)?'':';background:#fde8e8;color:#991b1b')+'" title="Comes from this person on Rates &amp; setup">'+(r.cls?esc(r.cls):'No '+rowKind(r).toUpperCase()+' class — set it on Rates &amp; setup')+'</td>'+
          ds.map(function(d,di){ var v=(r.h||[])[di]; return '<td class="day"><input inputmode="decimal" data-h="'+wi+'.'+ri+'.'+di+'" value="'+(num(v)?hrs(num(v)):"")+'"></td>'; }).join("")+
          '<td class="tot" id="rt'+wi+'_'+ri+'">'+hrs(tot)+'</td><td><button class="btn x sm" data-rdel="'+wi+'.'+ri+'">&times;</button></td></tr>'; });
      h+='</table></div><div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap"><select data-addp="'+wi+'" style="width:220px"><option value="">+ Add person (straight time)…</option>'+S.people.map(function(p){return '<option>'+esc(p.n)+'</option>';}).join("")+'</select>'+
        '<select data-addot="'+wi+'" style="width:220px"><option value="">+ Add OT / DT row for…</option>'+S.people.map(function(p){return '<option value="'+esc(p.n)+'|ot">'+esc(p.n)+' — OT</option><option value="'+esc(p.n)+'|dt">'+esc(p.n)+' — DT</option>';}).join("")+'</select></div>';
      h+='<div style="margin-top:10px"><div class="mrow mh"><div>PO #</div><div>Vendor</div><div>Type</div><div>Day</div><div>Amount</div><div></div></div>';
      (w.mats||[]).forEach(function(m,mi){ h+='<div class="mrow"><input data-m="'+wi+'.'+mi+'" data-mf="po" value="'+esc(m.po)+'"><input data-m="'+wi+'.'+mi+'" data-mf="vendor" value="'+esc(m.vendor)+'"><select data-m="'+wi+'.'+mi+'" data-mf="kind"><option'+(m.kind!=="Freight"?" selected":"")+'>Material</option><option'+(m.kind==="Freight"?" selected":"")+'>Freight</option></select><select data-m="'+wi+'.'+mi+'" data-mf="day">'+ds.map(function(d,di){return '<option value="'+di+'"'+((+m.day||0)===di?" selected":"")+'>'+mdy(d)+'</option>';}).join("")+'</select><input inputmode="decimal" class="usd" data-m="'+wi+'.'+mi+'" data-mf="amt" value="'+usd(m.amt)+'" placeholder="$0.00" style="text-align:right"><button class="btn x sm" data-mdel="'+wi+'.'+mi+'">&times;</button></div>'; });
      h+='<button class="btn sm g2" data-madd="'+wi+'">+ Material / freight PO</button></div>';
      h+='<div style="margin-top:10px"><div class="srow mh"><div>Sub PO #</div><div>Lower-tier sub</div><div>Amount</div><div></div></div>';
      (w.subs||[]).forEach(function(m,mi){ h+='<div class="srow"><input data-s="'+wi+'.'+mi+'" data-sf="po" value="'+esc(m.po)+'"><input data-s="'+wi+'.'+mi+'" data-sf="vendor" value="'+esc(m.vendor)+'"><input inputmode="decimal" class="usd" data-s="'+wi+'.'+mi+'" data-sf="amt" value="'+usd(m.amt)+'" placeholder="$0.00" style="text-align:right"><button class="btn x sm" data-sdel="'+wi+'.'+mi+'">&times;</button></div>'; });
      h+='<button class="btn sm g2" data-sadd="'+wi+'">+ Sub PO</button></div>';
    }
    h+='</div></div>'; });
  h+='</div>';
  /* rentals */
  h+='<div class="card"><h2>Rentals (one "Monthly Rental" line on the invoice)</h2><table class="list" style="max-width:640px"><tr><th>Item</th><th class="n">Cost each</th><th class="n" style="width:110px">Qty</th><th class="n">Total</th></tr>'+
     rates(I).rentals.map(function(r){ var q=num((I.rent||{})[r.n]); return '<tr><td>'+esc(r.n)+(r.from?' <span style="color:#6b7280;font-size:11.5px">(days from daily reports)</span>':'')+'</td><td class="n">'+money(r.cost)+'</td><td class="n"><input inputmode="decimal" data-rent="'+esc(r.n)+'" value="'+(q?hrs(q):"")+'" style="text-align:right"></td><td class="n" data-rentt="'+esc(r.n)+'">'+money(q*r.cost)+'</td></tr>'; }).join("")+
     '</table><div id="rAddBox" style="margin-top:8px"><button class="btn sm g2" id="rAddOpen">+ Add rental item</button></div></div>';
  /* summary */
  h+='<div class="card"><h2>Invoice summary</h2><div id="eSum"></div></div>';
  h+='<div class="card"><h2>Notes (not printed)</h2><textarea id="eNotes" rows="3" placeholder="Anything the next person should know about this draft">'+esc(I.notes||"")+'</textarea></div>';
  E("vEdit").innerHTML=h; wireEdit(); drawSum();
}
function fld(lab,key,val,type){ return '<div><label>'+esc(lab)+'</label><input data-k="'+key+'" type="'+(type||"text")+'" value="'+esc(val||"")+'"></div>'; }
function drawSum(){ var t=calc(INV), el=E("eSum"); if(!el) return; var R=rates(INV);
  var w=[]; Object.keys(t.nonInv).forEach(function(k){ w.push(hrs(t.nonInv[k])+' hrs on "'+k+'" — that classification is not on the invoice'); });
  (INV.was||[]).forEach(function(x){ if(!String(x.wa||"").trim()) w.push("A WA has no WA #"); (x.rows||[]).forEach(function(r){ var s=(r.h||[]).reduce(function(a,b){return a+num(b);},0); if(s&&!r.emp) w.push("WA "+(x.wa||"?")+": a row with hours has no employee"); }); });
  el.innerHTML=(w.length?'<div class="note warn">'+w.map(esc).join("<br>")+'</div>':'')+
   '<div class="sumbox">'+t.lines.filter(function(l){return l.qty;}).map(function(l){ return '<span>'+esc(l.n)+' · '+hrs(l.qty)+' × '+money(l.rate)+'</span><b>'+money(l.tot)+'</b>'; }).join("")+
   '<span>Labor</span><b>'+money(t.labor)+'</b><span>Materials</span><b>'+money(t.mat)+'</b><span>Material mark-up '+num(R.pct.mat)+'%</span><b>'+money(t.matMk)+'</b><span>Tax '+num(R.pct.tax)+'%</span><b>'+money(t.tax)+'</b>'+
   '<span>Lower tier subtotal</span><b>'+money(t.sub)+'</b><span>Sub mark-up '+num(R.pct.sub)+'%</span><b>'+money(t.subMk)+'</b><span>Monthly rental</span><b>'+money(t.rental)+'</b><span class="t">TOTAL</span><b class="t">'+money(t.total)+'</b></div>';
  t.was.forEach(function(o,wi){ var s=E("waSum"+wi); if(s) s.textContent=hrs(o.hrs)+" hrs · "+money(o.labor+o.matTot+o.subTot); });
}
function changed(){ setDirty(true); drawSum(); }
function wireEdit(){ var V=E("vEdit"), I=INV;
  V.querySelectorAll("[data-k]").forEach(function(el){ el.oninput=function(){ var k=el.getAttribute("data-k"); if(k.indexOf("h.")===0) I.hdr[k.slice(2)]=el.value; else I[k]=el.value; setDirty(true); if(k==="start"&&el.value){ el.onchange=function(){ renderEdit(); }; } }; });
  E("eNotes").oninput=function(){ I.notes=E("eNotes").value; setDirty(true); };
  E("eAddWa").onclick=function(){ I.was=I.was||[]; I.was.push({wa:"",ref:"",rows:[],mats:[],subs:[]}); OPENWA[I.was.length-1]=true; changed(); renderEdit(); };
  E("eExpand").onclick=function(){ (I.was||[]).forEach(function(w,i){ OPENWA[i]=true; }); renderEdit(); };
  E("eCollapse").onclick=function(){ OPENWA={}; renderEdit(); };
  if(E("eFill")) E("eFill").onclick=fillFromDaily; if(E("eFillTc")) E("eFillTc").onclick=fillFromTimecards;
  if(E("eDel")) E("eDel").onclick=function(){ deleteInvoice(INV_ID,I.no,I.status); };
  E("eSaveF").onclick=function(){ if(!confirm("Mark invoice "+(I.no||"")+" Final? This locks in today's rates for this invoice.")) return; I.frozen={classes:clone(S.classes),rentals:clone(S.rentals),pct:clone(S.pct),acctGroups:clone(S.acctGroups),co:clone(S.co)}; saveInvoice(true).then(renderEdit); };
  if(E("eReopen")) E("eReopen").onclick=function(){ if(!confirm("Put this invoice back to Draft? It will use the current rates again.")) return; I.status="Draft"; delete I.frozen; changed(); renderEdit(); };
  V.querySelectorAll("[data-tog]").forEach(function(b){ b.onclick=function(){ var i=+b.getAttribute("data-tog"); OPENWA[i]=!OPENWA[i]; renderEdit(); }; });
  V.querySelectorAll("[data-w]").forEach(function(el){ el.oninput=function(){ I.was[+el.getAttribute("data-w")][el.getAttribute("data-wf")]=el.value; setDirty(true); };
    el.onchange=function(){ var w=I.was[+el.getAttribute("data-w")], open={}; I.was.forEach(function(x,i){ if(OPENWA[i]) open[i]=x; }); sortWas(I); OPENWA={}; I.was.forEach(function(x,i){ Object.keys(open).forEach(function(k){ if(open[k]===x) OPENWA[i]=true; }); }); renderEdit(); }; });
  V.querySelectorAll("[data-wdel]").forEach(function(b){ b.onclick=function(){ var i=+b.getAttribute("data-wdel"); if(!confirm("Delete WA "+(I.was[i].wa||"")+" and everything in it?")) return; I.was.splice(i,1); OPENWA={}; changed(); renderEdit(); }; });
  V.querySelectorAll("[data-r]").forEach(function(el){ el.onchange=function(){ var p=el.getAttribute("data-r").split("."), r=I.was[+p[0]].rows[+p[1]], f=el.getAttribute("data-rf"); r[f]=el.value;
      if(f==="emp"){ r.k=rowKind(r); var pp=person(el.value); r.cls=pp?(pp[r.k]||""):""; } changed(); renderEdit(); }; });
  V.querySelectorAll("[data-h]").forEach(function(el){ el.oninput=function(){ var p=el.getAttribute("data-h").split("."), r=I.was[+p[0]].rows[+p[1]]; r.h=r.h||[]; while(r.h.length<DAYS) r.h.push(0); r.h[+p[2]]=num(el.value);
      var tt=E("rt"+p[0]+"_"+p[1]); if(tt) tt.textContent=hrs(r.h.reduce(function(a,b){return a+num(b);},0)); changed(); };
    el.onkeydown=function(e){ if(e.key==="Enter"||e.key==="ArrowDown"||e.key==="ArrowUp"){ var p=el.getAttribute("data-h").split("."), n=V.querySelector('[data-h="'+p[0]+"."+(+p[1]+(e.key==="ArrowUp"?-1:1))+"."+p[2]+'"]'); if(n){ e.preventDefault(); n.focus(); n.select(); } } }; });
  V.querySelectorAll("[data-rdel]").forEach(function(b){ b.onclick=function(){ var p=b.getAttribute("data-rdel").split("."); I.was[+p[0]].rows.splice(+p[1],1); changed(); renderEdit(); }; });
  V.querySelectorAll("[data-addp]").forEach(function(sel){ sel.onchange=function(){ var w=I.was[+sel.getAttribute("data-addp")], pp=person(sel.value); if(!pp) return; w.rows.push({emp:pp.n,cls:pp.st,k:"st",h:zeros()}); changed(); renderEdit(); }; });
  V.querySelectorAll("[data-addot]").forEach(function(sel){ sel.onchange=function(){ var w=I.was[+sel.getAttribute("data-addot")], v=sel.value.split("|"), pp=person(v[0]); if(!pp) return; w.rows.push({emp:pp.n,cls:v[1]==="dt"?pp.dt:pp.ot,k:v[1]==="dt"?"dt":"ot",h:zeros()}); changed(); renderEdit(); }; });
  V.querySelectorAll("[data-m]").forEach(function(el){ var h=function(){ var p=el.getAttribute("data-m").split("."); I.was[+p[0]].mats[+p[1]][el.getAttribute("data-mf")]=el.value; changed(); }; el.oninput=h; el.onchange=h; });
  V.querySelectorAll("[data-mdel]").forEach(function(b){ b.onclick=function(){ var p=b.getAttribute("data-mdel").split("."); I.was[+p[0]].mats.splice(+p[1],1); changed(); renderEdit(); }; });
  V.querySelectorAll("[data-madd]").forEach(function(b){ b.onclick=function(){ var w=I.was[+b.getAttribute("data-madd")]; w.mats=w.mats||[]; w.mats.push({po:"",vendor:"",kind:"Material",day:0,amt:""}); changed(); renderEdit(); }; });
  V.querySelectorAll("input.usd").forEach(function(el){ el.addEventListener("focus",function(){ var n=num(el.value); el.value=n?String(n):""; el.select(); }); el.addEventListener("blur",function(){ el.value=usd(el.value); }); });
  V.querySelectorAll("[data-s]").forEach(function(el){ el.oninput=function(){ var p=el.getAttribute("data-s").split("."); I.was[+p[0]].subs[+p[1]][el.getAttribute("data-sf")]=el.value; changed(); }; });
  V.querySelectorAll("[data-sdel]").forEach(function(b){ b.onclick=function(){ var p=b.getAttribute("data-sdel").split("."); I.was[+p[0]].subs.splice(+p[1],1); changed(); renderEdit(); }; });
  V.querySelectorAll("[data-sadd]").forEach(function(b){ b.onclick=function(){ var w=I.was[+b.getAttribute("data-sadd")]; w.subs=w.subs||[]; w.subs.push({po:"",vendor:"",amt:""}); changed(); renderEdit(); }; });
  V.querySelectorAll("[data-rent]").forEach(function(el){ el.oninput=function(){ var n=el.getAttribute("data-rent"); I.rent=I.rent||{}; I.rent[n]=num(el.value); var r=rates(I).rentals.filter(function(x){return x.n===n;})[0], c=V.querySelector('[data-rentt="'+n.replace(/"/g,'\\"')+'"]'); if(c&&r) c.textContent=money(I.rent[n]*r.cost); changed(); }; });
  E("rAddOpen").onclick=function(){ E("rAddBox").innerHTML='<div class="g g4" style="max-width:760px;align-items:end"><div><label>Item (as it should print)</label><input id="raN" placeholder="e.g. Generator Daily"></div><div><label>Cost each</label><input id="raC" inputmode="decimal" placeholder="$"></div><div><label>Unit</label><select id="raU"><option>Hourly</option><option>Daily</option><option>Weekly</option><option selected>Monthly</option></select></div><div><label>Daily report item</label><select id="raF"><option value="">— typed on invoice</option>'+DR_RENT.map(function(x){ return '<option>'+x+'</option>'; }).join("")+'</select></div><div><label>Qty on this invoice</label><input id="raQ" inputmode="decimal" value="1"></div></div>'+
      '<div style="margin-top:6px"><button class="btn sm" id="raGo">Add to the list</button> <button class="btn sm g2" id="raX">Cancel</button> <span class="msg" id="raMsg"></span></div>';
    E("raN").focus(); E("raX").onclick=function(){ renderEdit(); };
    E("raGo").onclick=async function(){ var n=E("raN").value.trim(), c=num(E("raC").value), u=E("raU").value, q=num(E("raQ").value);
      if(!n||!c){ E("raMsg").textContent="Enter the item and its cost."; return; }
      if(S.rentals.some(function(r){ return r.n.toLowerCase()===n.toLowerCase(); })){ E("raMsg").textContent="That item is already on the list."; return; }
      var it={n:n,cost:c,unit:u,from:(E("raF")&&E("raF").value)||""}; S.rentals.push(it); if(I.frozen&&I.frozen.rentals) I.frozen.rentals.push(clone(it));
      I.rent=I.rent||{}; I.rent[n]=q; E("raMsg").textContent="Saving…";
      try{ await saveSettings(); }catch(e){ E("raMsg").textContent="Added to this invoice, but couldn't save it to the list for next time ("+e.message+")."; changed(); return; }
      changed(); renderEdit(); }; };
  var st=V.querySelector('[data-k="start"]'); if(st) st.onchange=function(){ INV.start=st.value; renderEdit(); };
}
function zeros(){ var a=[]; for(var i=0;i<DAYS;i++) a.push(0); return a; }

/* ---------- name matching (daily report / timecard names → billing people) ---------- */
function matchPerson(name,field){
  var n=norm(name); if(!n) return null;
  var hit=S.people.filter(function(p){ return norm(p.n)===n||(p[field]&&norm(p[field])===n); })[0]; if(hit) return hit;
  var t=n.split(" "); if(String(name).indexOf(",")>-1){ var q=String(name).split(","); t=norm(q[1]+" "+q[0]).split(" "); }
  var last=t[t.length-1], fi=t[0]&&t[0][0];
  return S.people.filter(function(p){ var u=norm(p.n).split(" "); return u[u.length-1]===last&&u[0]&&u[0][0]===fi; })[0]||null;
}
async function dailyReports(){ var a=INV.start, b=addDays(INV.start,DAYS-1);
  var rows=await pull(DAILY,"Title,ReportDate,ReportDateText,ReportNumber,Crew,WOHours,RentalsUsed,UsedToday,WorkLines,ReportedBy","fields/ReportDate ge '"+a+"T00:00:00Z' and fields/ReportDate le '"+b+"T23:59:59Z'")
    .catch(function(){ return pull(DAILY,"Title,ReportDate,ReportDateText,ReportNumber,Crew,WOHours,RentalsUsed,UsedToday,WorkLines,ReportedBy"); });
  return liveDaily(rows).filter(function(r){ var d=d10(r.ReportDateText||r.ReportDate); return d>=a&&d<=b; }).map(function(r){
    var o={date:d10(r.ReportDateText||r.ReportDate),no:r.ReportNumber||"",by:r.ReportedBy||"",id:r._id,title:r.Title||""};
    try{ o.crew=JSON.parse(r.Crew||"[]"); }catch(e){ o.crew=[]; } try{ o.wo=r.WOHours?JSON.parse(r.WOHours):null; }catch(e){ o.wo=null; }
    try{ o.work=JSON.parse(r.WorkLines||"[]"); }catch(e){ o.work=[]; } try{ o.rent=r.RentalsUsed?JSON.parse(r.RentalsUsed):null; }catch(e){ o.rent=null; }
    o.used=String(r.UsedToday||""); return o; }); }

/* two or more daily reports for one day: their hours are added together, so somebody has to say whether that's right */
function dupDays(reps){ var by={}; reps.forEach(function(r){ (by[r.date]=by[r.date]||[]).push(r); }); return Object.keys(by).sort().filter(function(d){ return by[d].length>1; }).map(function(d){ return by[d]; }); }
function dupHrs(r){ return r2((r.crew||[]).reduce(function(s,p){ return s+num(p.std)+num(p.ot)+num(p.dt); },0)); }
function dupText(reps){ var D=dupDays(reps); return D.length?" CHECK: more than one daily report for "+D.map(function(g){ return mdy(g[0].date); }).join(", ")+", so those hours may be counted twice. Open the double-check to drop the extra one, then fill again.":""; }
function dupHtml(reps){ return dupDays(reps).map(function(g){ return '<div class="note crit"><b>'+g.length+' daily reports for '+mdy(g[0].date)+'.</b> Their hours are added together. If one is a repeat, drop it, then fill the invoice again.'+
    g.map(function(r){ return '<div style="margin-top:6px">'+(r.no?'#'+esc(r.no):'No report number')+', '+esc(r.by)+', '+dupHrs(r)+' hrs (record '+esc(r.id)+') <button class="btn sm g2" data-dropdr="'+esc(r.id)+'" data-drt="'+esc(r.title)+'">Don\'t count this one</button></div>'; }).join("")+'</div>'; }).join(""); }
document.addEventListener("click",async function(e){ var b=e.target.closest&&e.target.closest("[data-dropdr]"); if(!b) return;
  if(!confirm("Stop counting this daily report? It stays on file in Admin Review, marked Replaced.")) return; b.disabled=true;
  try{ await gx("PATCH",G+DAILY+"/items/"+b.getAttribute("data-dropdr")+"/fields",{Title:("REPLACED | "+b.getAttribute("data-drt")).slice(0,250)}); if(E("cRe")) E("cRe").click(); }
  catch(err){ b.disabled=false; alert("Didn't save: "+err.message); } });

/* ---------- fill hours: from the daily reports, or from timecards (WA taken from the daily report's WO split) ---------- */
async function tcRows(){ var a=INV.start, b=addDays(INV.start,DAYS-1);
  var rows=await pull(TC,"WorkDate,JobNo,EmployeeName,Hours,PayType,Overtime","fields/WorkDate ge '"+a+"T00:00:00Z' and fields/WorkDate le '"+b+"T23:59:59Z'");
  var job=norm(S.tcJob).replace(/ /g,""); return rows.filter(function(t){ return norm(t.JobNo).replace(/ /g,"")===job&&num(t.Hours)>0; }); }
async function fillFromDaily(){ return fillHours("daily"); }
async function fillFromTimecards(){ return fillHours("tc"); }
async function fillHours(src){
  var hasHrs=(INV.was||[]).some(function(w){ return (w.rows||[]).some(function(r){ return (r.h||[]).some(function(x){return num(x);}); }); });
  if(hasHrs&&!confirm("Replace the hours already on this invoice with the hours from the "+(src==="tc"?"timecards":"daily reports")+"?\n\nWA numbers, references, material POs, subs and monthly rentals are kept.")) return;
  flash("Reading "+(src==="tc"?"timecards for job "+S.tcJob+(S.key==="bechtel"?" and ":" "):"")+(S.key==="bechtel"?"the Bechtel daily reports ":"")+"for "+mdy(INV.start)+" – "+mdy(addDays(INV.start,DAYS-1))+"…","");
  var reps=[], tcs=[];
  var bech=S.key==="bechtel";
  if(bech){ try{ reps=await dailyReports(); }catch(e){ if(src==="daily"){ flash("Couldn't read the daily reports: "+e.message,"crit"); return; } } }
  if(src==="tc"){ try{ tcs=await tcRows(); }catch(e){ flash("Couldn't read the timecards: "+e.message,"crit"); return; } if(!tcs.length){ flash("No timecard hours on job "+S.tcJob+" for this pay period.","warn"); return; } }
  else if(!reps.length){ flash("No Bechtel daily reports were turned in for this pay period.","warn"); return; }
  /* WO split per person per day, from the daily reports */
  var split={};   /* "name|date" -> [{wo,st,ot}] */
  reps.forEach(function(r){
    var entries=r.wo&&r.wo.length?r.wo:(r.crew||[]).filter(function(p){ return num(p.std)>0||num(p.ot)>0||num(p.dt)>0; }).map(function(p){ var wos=(r.work||[]).map(function(w){return String(w.wo||"").trim();}).filter(Boolean); var ls=(r.work||[]).filter(function(w){ return String(w.wo||"").trim(); }); return {name:p.name,alloc:[{wa:ls.length===1?String(ls[0].wa||"").trim():"",wo:ls.length===1?String(ls[0].wo).trim():"",st:num(p.std),ot:num(p.ot),dt:num(p.dt)}]}; });
    entries.forEach(function(e){ var pp=matchPerson(e.name,"dr"), k=(pp?pp.n:e.name)+"|"+r.date; split[k]=(split[k]||[]).concat(e.alloc||[]); }); });
  /* person-day hours */
  var pdays={}, unknown={};
  if(src==="tc") tcs.forEach(function(t){ var pp=matchPerson(t.EmployeeName,"tc"), n=pp?pp.n:t.EmployeeName; if(!pp) unknown[t.EmployeeName]=1; var k=n+"|"+d10(t.WorkDate);
    var o=pdays[k]||(pdays[k]={n:n,d:d10(t.WorkDate),st:0,ot:0}); if(yes(t.Overtime)) o.ot+=num(t.Hours); else o.st+=num(t.Hours); });
  else Object.keys(split).forEach(function(k){ var p=k.split("|"); var o=pdays[k]={n:p[0],d:p[1],st:0,ot:0,dt:0}; split[k].forEach(function(a){ o.st+=num(a.st); o.ot+=num(a.ot); o.dt+=num(a.dt); }); if(!person(p[0])) unknown[p[0]]=1; });
  var map={}, order=[], unassigned=0, splitDays=0, woOf={};
  function cell(wa,emp,clsName){ if(!bech&&!wa) wa=((INV.was||[])[0]&&INV.was[0].wa)||"1"; var k=String(wa||"UNASSIGNED").trim()||"UNASSIGNED"; if(!map[k]){ map[k]={}; order.push(k); } var kk=emp+"|"+clsName; if(!map[k][kk]) map[k][kk]={emp:emp,cls:clsName,k:(cls(clsName)&&cls(clsName).kind||"ST").toLowerCase(),h:zeros()}; return map[k][kk]; }
  Object.keys(pdays).forEach(function(k){ var o=pdays[k], di=Math.round((pd(o.d)-pd(INV.start))/864e5); if(di<0||di>=DAYS) return;
    var pp=person(o.n), al=(split[k]||[]).filter(function(a){ return num(a.st)||num(a.ot)||num(a.dt); });
    var put=function(kind,hrsTotal){ if(!hrsTotal) return; var clsName=pp?(pp[kind]||""):"";
      var base=al.map(function(a){ var wa=String(a.wa||"").trim(), wo=String(a.wo||"").trim(); if(wa&&wo){ woOf[wa]=woOf[wa]||{}; woOf[wa][wo]=1; } return {wo:wa||wo,w:num(a[kind])}; }), tot=base.reduce(function(s,x){return s+x.w;},0);
      if(!base.length||(!tot&&base.length>1)){ if(bech&&(!base.length||!base[0].wo)) unassigned+=hrsTotal; cell(base.length?base[0].wo:"",o.n,clsName).h[di]+=hrsTotal; return; }
      if(!tot){ cell(base[0].wo,o.n,clsName).h[di]+=hrsTotal; if(!base[0].wo) unassigned+=hrsTotal; return; }
      if(base.length>1) splitDays++;
      var left=hrsTotal; base.forEach(function(x,i){ var hh=i===base.length-1?left:r2(Math.round(hrsTotal*x.w/tot*4)/4); left=r2(left-hh); if(!x.wo) unassigned+=hh; cell(x.wo,o.n,clsName).h[di]+=hh; }); };
    put("st",o.st); put("ot",o.ot); put("dt",o.dt||0); });
  /* daily-report rental days */
  /* daily-report rentals: item + how it's billed (Hourly / Daily / Weekly / Monthly) */
  var use={}; reps.forEach(function(r){ var used=r.rent||legacyRent(r.used); used.forEach(function(u){ var o=typeof u==="string"?{item:u,unit:"Daily",qty:1}:u, base=String(o.item||"").split(":")[0].trim(), unit=o.unit||"Daily", k=base+"|"+unit;
    var x=use[k]||(use[k]={item:base,unit:unit,days:{},hrs:0}); x.days[r.date]=1; x.hrs+=num(o.qty); }); });
  INV.was=INV.was||[]; INV.was.forEach(function(w){ w.rows=[]; });
  order.forEach(function(k){ var w=INV.was.filter(function(x){ return String(x.wa||"").trim().toUpperCase()===k.toUpperCase()||String(x.ref||"").trim().toUpperCase()===k.toUpperCase()||(k==="UNASSIGNED"&&/^UNASSIGNED/.test(x.ref||"")); })[0];
    var wos=woOf[k]?Object.keys(woOf[k]).sort(function(a,b){ return a.localeCompare(b,undefined,{numeric:true}); }):[];
    if(!w){ w={wa:k==="UNASSIGNED"?"":k,ref:k==="UNASSIGNED"?"UNASSIGNED — pick the WA":(bech?wos.join(", "):(INV.hdr.jobName||S.tcJob||"")),rows:[],mats:[],subs:[]}; INV.was.push(w); }
    else if(bech&&wos.length&&!String(w.ref||"").trim()) w.ref=wos.join(", ");
    Object.keys(map[k]).forEach(function(kk){ var c=map[k][kk]; c.h=c.h.map(r2); if(c.h.some(function(x){return x;})) w.rows.push(c); });
    w.rows.sort(function(a,b){ var ia=S.people.findIndex(function(p){return p.n===a.emp;}), ib=S.people.findIndex(function(p){return p.n===b.emp;}); return (ia<0?99:ia)-(ib<0?99:ib)||String(a.cls).localeCompare(String(b.cls)); }); });
  INV.was=INV.was.filter(function(w){ return (w.rows||[]).length||(w.mats||[]).length||(w.subs||[]).length||String(w.wa||"").trim(); });
  INV.was.sort(function(a,b){ return String(a.wa||"zzz").localeCompare(String(b.wa||"zzz"),undefined,{numeric:true}); });
  var R0=rates(INV), usedK={}; INV.rent=INV.rent||{};
  R0.rentals.forEach(function(r){ if(!r.from) return; var unit=r.unit||"Daily", x=use[r.from+"|"+unit]; usedK[r.from+"|"+unit]=1;
    if(!x){ INV.rent[r.n]=0; return; }
    var days=Object.keys(x.days).sort();
    INV.rent[r.n]=unit==="Hourly"?r2(x.hrs):unit==="Monthly"?1:unit==="Weekly"?Object.keys(days.reduce(function(m,d){ m[Math.floor((pd(d)-pd(INV.start))/864e5/7)]=1; return m; },{})).length:days.length; });
  var noLine=Object.keys(use).filter(function(k){ return !usedK[k]; }).map(function(k){ var x=use[k]; return x.item+" ("+x.unit.toLowerCase()+(x.unit==="Hourly"?", "+r2(x.hrs)+" hrs":", "+Object.keys(x.days).length+" days")+")"; });
  OPENWA={}; setDirty(true); renderEdit();
  var msg=(src==="tc"?tcs.length+" timecard lines":reps.length+" daily reports")+" read. Hours placed on "+order.length+" WA"+(order.length===1?"":"s")+"."+(src==="tc"&&splitDays?" "+splitDays+" person-days were split across WOs using the daily report's split.":"");
  var warn=[]; if(unassigned) warn.push(hrs(unassigned)+" hrs have no WO "+(src==="tc"?"(no daily report, or no WO picked on it)":"on the daily report")+" — they're on an UNASSIGNED WA. Move them, or set the WA #.");
  if(dupText(reps)) warn.push(dupText(reps).trim());
  if(noLine.length) warn.push("Rentals on the daily reports with no matching rental line on Rates & setup (add one with that daily-report item and unit): "+noLine.join(", ")+".");
  var noCls=[]; (INV.was||[]).forEach(function(w){ (w.rows||[]).forEach(function(r){ if(!r.cls||!cls(r.cls)) if(noCls.indexOf(r.emp)<0) noCls.push(r.emp); }); });
  if(noCls.length) warn.push("No billing class for: "+noCls.join(", ")+" — their hours won't reach the Invoice or Accounting until they have one on Rates & setup.");
  if(Object.keys(unknown).length) warn.push("Names not on the billing people list (Rates & setup): "+Object.keys(unknown).join(", ")+". Their rows need a classification.");
  flash(msg+(warn.length?" "+warn.join(" "):" Check the Double-check tab before printing."),warn.length?"warn":"ok");
}
var DR_RENT=["Pump Trailer","Sewer Camera","Power Snake","Stake Bed","Pressure Washer","Connex","Van","Truck","UTV"];
function legacyRent(s){ var out=[]; s=String(s||""); if(/Pump/i.test(s)) out.push("Pump Trailer"); if(/Snake/i.test(s)) out.push("Power Snake"); if(/Camera/i.test(s)) out.push("Sewer Camera"); if(/Stake/i.test(s)) out.push("Stake Bed"); if(/Washer/i.test(s)) out.push("Pressure Washer"); return out; }

/* ---------- double-check: invoice vs daily reports vs timecards ---------- */
async function renderCheck(){
  var V=E("vCheck"); V.innerHTML='<div class="card"><h2>Double-check</h2><p>Reading daily reports and timecards…</p></div>';
  var a=INV.start, b=addDays(INV.start,DAYS-1), ds=dates();
  var reps=[], tcs=[];
  var bech=S.key==="bechtel";
  if(bech){ try{ reps=await dailyReports(); }catch(e){} }
  try{ tcs=await pull(TC,"WorkDate,JobNo,EmployeeName,Hours,PayType,Overtime","fields/WorkDate ge '"+a+"T00:00:00Z' and fields/WorkDate le '"+b+"T23:59:59Z'"); }catch(e){ tcs=[]; }
  var job=norm(S.tcJob).replace(/ /g,"");
  tcs=tcs.filter(function(t){ return norm(t.JobNo).replace(/ /g,"")===job; });
  var P={}; function P_(n){ return P[n]||(P[n]={inv:zeros(),invOT:zeros(),dr:zeros(),drOT:zeros(),tc:zeros(),tcOT:zeros()}); }
  var R=rates(INV);
  (INV.was||[]).forEach(function(w){ (w.rows||[]).forEach(function(r){ var c=R.classes.filter(function(x){return x.n===r.cls;})[0], ot=c&&c.kind!=="ST";
    (r.h||[]).forEach(function(v,i){ if(num(v)){ P_(r.emp||"(blank)").inv[i]+=num(v); if(ot) P_(r.emp||"(blank)").invOT[i]+=num(v); } }); }); });
  var unk={};
  reps.forEach(function(r){ var i=Math.round((pd(r.date)-pd(a))/864e5); (r.crew||[]).forEach(function(p){ var h=num(p.std)+num(p.ot)+num(p.dt); if(!h) return; var pp=matchPerson(p.name,"dr"), n=pp?pp.n:p.name; if(!pp) unk[p.name]="daily report"; P_(n).dr[i]+=h; P_(n).drOT[i]+=num(p.ot)+num(p.dt); }); });
  tcs.forEach(function(t){ var i=Math.round((pd(d10(t.WorkDate))-pd(a))/864e5); if(i<0||i>=DAYS) return; var pp=matchPerson(t.EmployeeName,"tc"), n=pp?pp.n:t.EmployeeName; if(!pp) unk[t.EmployeeName]="timecard"; var h=num(t.Hours); P_(n).tc[i]+=h; if(yes(t.Overtime)) P_(n).tcOT[i]+=h; });
  if(!bech) Object.keys(P).forEach(function(n){ P[n].dr=P[n].inv.slice(); P[n].drOT=P[n].invOT.slice(); });   /* T&M jobs: no daily report to compare */
  var names=Object.keys(P).sort(function(x,y){ var ix=S.people.findIndex(function(p){return p.n===x;}), iy=S.people.findIndex(function(p){return p.n===y;}); return (ix<0?99:ix)-(iy<0?99:iy)||x.localeCompare(y); });
  var bad=[]; names.forEach(function(n){ var p=P[n]; for(var i=0;i<DAYS;i++){ var A=r2(p.inv[i]),B=r2(p.dr[i]),C=r2(p.tc[i]); if(A!==B||A!==C) bad.push({n:n,d:ds[i],A:A,B:B,C:C,ao:r2(p.invOT[i]),bo:r2(p.drOT[i]),co:r2(p.tcOT[i])}); else if(r2(p.invOT[i])!==r2(p.drOT[i])) bad.push({n:n,d:ds[i],A:A,B:B,C:C,ao:r2(p.invOT[i]),bo:r2(p.drOT[i]),co:r2(p.tcOT[i]),otOnly:true}); } });
  var sum=function(a){return a.reduce(function(x,y){return x+y;},0);};
  /* WA check against the WO hours on the daily reports */
  var woD={}; reps.forEach(function(r){ (r.wo||[]).forEach(function(e){ (e.alloc||[]).forEach(function(x){ var k=String(x.wo||"(none)").trim().toUpperCase(); woD[k]=(woD[k]||0)+num(x.st)+num(x.ot)+num(x.dt); }); }); });
  var t=calc(INV);
  var days=reps.map(function(r){return r.date;}), missing=!bech?[]:ds.filter(function(d){ var wd=pd(d).getDay(); var anyTc=names.some(function(n){ return P[n].tc[ds.indexOf(d)]>0; }); return anyTc&&days.indexOf(d)<0; });
  var h='<div class="card"><h2>Double-check — '+mdy(a)+' to '+mdy(b)+'<span class="r"><button class="btn sm g2" id="cRe">&#8635; Re-check</button></span></h2>';
  h+='<div class="note">Compares, person by person and day by day: hours on this invoice'+(bech?', hours on the Bechtel daily reports ('+reps.length+' reports),':'')+' and hours on timecards for job <b>'+esc(S.tcJob)+'</b> ('+tcs.length+' timecard lines).'+(bech?'':' (Daily report columns repeat the invoice — there is no daily report for T&amp;M jobs.)')+'</div>';
  if(bech) h+=dupHtml(reps);
  h+=bad.length?'<div class="note crit"><b>'+bad.length+' day'+(bad.length===1?"":"s")+' don\'t match.</b> Fix the invoice, or check the daily report / timecard.</div>':'<div class="note ok"><b>Everything matches.</b> Invoice hours = '+(bech?'daily reports = ':'')+'timecards for every person, every day.</div>';
  if(missing.length) h+='<div class="note warn">Timecards show Bechtel time but there is no daily report for: '+missing.map(mdy).join(", ")+'</div>';
  if(Object.keys(unk).length) h+='<div class="note warn">Names not matched to a billing person: '+Object.keys(unk).map(function(k){return esc(k)+" ("+unk[k]+")";}).join(", ")+'. Add them (or their name as it appears there) under Rates &amp; setup → People.</div>';
  h+='<h3 style="font-size:14px;margin:12px 0 6px">Totals by person</h3><div class="scroll"><table class="chk"><tr><th>Person</th><th>Invoice hrs</th><th>Daily report hrs</th><th>Timecard hrs</th><th>Invoice OT/DT</th><th>Daily OT/DT</th><th>Timecard OT</th></tr>'+
    names.map(function(n){ var p=P[n], A=r2(sum(p.inv)),B=r2(sum(p.dr)),C=r2(sum(p.tc)); return '<tr><td>'+esc(n)+'</td><td>'+hrs(A)+'</td><td class="'+(A===B?"okc":"bad")+'">'+hrs(B)+'</td><td class="'+(A===C?"okc":"bad")+'">'+hrs(C)+'</td><td>'+hrs(sum(p.invOT))+'</td><td class="'+(r2(sum(p.invOT))===r2(sum(p.drOT))?"okc":"bad")+'">'+hrs(sum(p.drOT))+'</td><td>'+hrs(sum(p.tcOT))+'</td></tr>'; }).join("")+'</table></div>';
  if(bad.length) h+='<h3 style="font-size:14px;margin:14px 0 6px">Days that don\'t match</h3><div class="scroll"><table class="chk"><tr><th>Date</th><th>Person</th><th>Invoice</th><th>Daily report</th><th>Timecard</th><th>Invoice OT/DT</th><th>Daily OT/DT</th></tr>'+
    bad.map(function(x){ return '<tr><td>'+mdy(x.d)+'</td><td>'+esc(x.n)+'</td><td>'+hrs(x.A)+'</td><td class="'+(x.A===x.B?"okc":"bad")+'">'+hrs(x.B)+'</td><td class="'+(x.A===x.C?"okc":"bad")+'">'+hrs(x.C)+'</td><td>'+hrs(x.ao)+'</td><td class="'+(x.ao===x.bo?"okc":"bad")+'">'+hrs(x.bo)+'</td></tr>'; }).join("")+'</table></div>';
  if(bech) h+='<h3 style="font-size:14px;margin:16px 0 6px">Straight time &amp; overtime by WA / WO — daily reports vs. this invoice <button class="btn sm g2" id="cWaPrint" style="margin-left:8px">&#128424; Print</button></h3>'+waWoHTML(reps);
  /* rentals by day, straight from the daily reports, to check the rental quantities */
  if(bech){ var rU={}; reps.forEach(function(r){ (r.rent||legacyRent(r.used)).forEach(function(u){ var o=typeof u==="string"?{item:u,unit:"Daily",qty:1}:u, nm=String(o.item||"").split(":")[0].trim(), un=o.unit||"Daily", k=nm+"|"+un;
      var x=rU[k]||(rU[k]={item:nm,unit:un,days:[],qty:0}); x.days.push(mdy(r.date).slice(0,5)+(r.no?" (#"+r.no+")":"")+(un==="Hourly"&&num(o.qty)?" "+num(o.qty)+"h":"")); x.qty+=un==="Hourly"?num(o.qty):1; }); });
    var rk=Object.keys(rU).sort();
    h+='<h2 style="margin-top:16px">Rentals on the daily reports</h2><div class="note">Each rental the foreman checked on a daily report this period, with the dates (and report #). Compare these to the rental quantities on the invoice.</div>'+
      (rk.length?'<table class="list"><tr><th>Item</th><th>Billed</th><th>Days / hours</th><th>Dates on the daily reports</th><th>On the invoice</th></tr>'+rk.map(function(k){ var x=rU[k], line=rates(INV).rentals.filter(function(r){ return r.from&&String(r.from).toLowerCase()===x.item.toLowerCase()&&(r.unit||"Daily")===x.unit; })[0];
        return '<tr><td>'+esc(x.item)+'</td><td>'+esc(x.unit)+'</td><td>'+(x.unit==="Hourly"?r2(x.qty)+" hrs":x.days.length+" day"+(x.days.length===1?"":"s"))+'</td><td style="font-size:12px">'+esc(x.days.join(", "))+'</td><td>'+(line?esc(line.n)+": "+num((INV.rent||{})[line.n]):'<span style="color:#991b1b">no matching rental line</span>')+'</td></tr>'; }).join("")+'</table>':'<p style="color:#6b7280">No rentals checked on the daily reports this period.</p>'); }
  h+='</div>'; V.innerHTML=h; E("cRe").onclick=renderCheck;
  if(E("cWaPrint")) E("cWaPrint").onclick=function(){ var w=window.open("","_blank"); if(!w){ alert("Allow pop-ups to print."); return; }
    w.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>Bechtel hours by WA-WO '+mdy(a).replace(/\//g,"-")+' to '+mdy(b).replace(/\//g,"-")+'</title><style>@page{size:letter portrait;margin:.45in}body{font-family:Arial,Helvetica,sans-serif;font-size:10.5pt;-webkit-print-color-adjust:exact;print-color-adjust:exact}h1{font-size:15pt;margin:0 0 2px}table{border-collapse:collapse;width:100%;margin:6px 0 14px;break-inside:avoid}th,td{border:1px solid #999;padding:3px 6px}th{background:#eee;font-size:9pt}td.n{text-align:right}tr.tot td{font-weight:700;background:#f6f6f6}.bad{background:#fde2e2;font-weight:700}.okc{color:#15803d}h3{font-size:12pt;margin:10px 0 2px}.sub{color:#555;font-size:9.5pt}</style></head><body><h1>Bechtel — straight time &amp; overtime by WA / WO</h1><div class="sub">Daily reports '+mdy(a)+' – '+mdy(b)+' vs. invoice '+esc(INV.no||"draft")+' &bull; printed '+new Date().toLocaleString()+'</div>'+waWoHTML(reps)+'<script>window.onload=function(){setTimeout(function(){window.print();},300);};<\/script></body></html>'); w.document.close(); };
}

/* daily-report ST / OT by WA → WO → person, next to what's on the invoice for that WA */
function waWoHTML(reps){
  var R=rates(INV), D={}, I={}, woSet={};
  reps.forEach(function(r){ (r.wo||[]).forEach(function(e){ var pp=matchPerson(e.name,"dr"), n=pp?pp.n:e.name;
    (e.alloc||[]).forEach(function(x){ var wa=String(x.wa||"").trim()||"(no WA)", wo=String(x.wo||"").trim()||"(no WO)";
      woSet[wa]=woSet[wa]||{}; woSet[wa][wo]=1; var k=wa+"\u0001"+n; var o=D[k]||(D[k]={st:0,ot:0,wo:{}}); o.st+=num(x.st); o.ot+=num(x.ot);
      var q=o.wo[wo]||(o.wo[wo]={st:0,ot:0}); q.st+=num(x.st); q.ot+=num(x.ot); }); }); });
  (INV.was||[]).forEach(function(w){ var wa=String(w.wa||"").trim()||"(no WA)"; (w.rows||[]).forEach(function(r){ var c=R.classes.filter(function(x){return x.n===r.cls;})[0], ot=c?c.kind!=="ST":r.k&&r.k!=="st";
    var h=(r.h||[]).reduce(function(s2,v){return s2+num(v);},0); if(!h) return; var k=wa+"\u0001"+(r.emp||"(blank)"); var o=I[k]||(I[k]={st:0,ot:0}); if(ot) o.ot+=h; else o.st+=h; }); });
  var was={}; Object.keys(D).concat(Object.keys(I)).forEach(function(k){ was[k.split("\u0001")[0]]=1; });
  var list=Object.keys(was).sort(function(x,y){ return x.localeCompare(y,undefined,{numeric:true}); });
  if(!list.length) return '<p style="color:#6b7280">No WA / WO hours on the daily reports or the invoice yet.</p>';
  var order=function(n){ var i=S.people.findIndex(function(p){return p.n===n;}); return i<0?99:i; };
  var GD={st:0,ot:0}, GI={st:0,ot:0}, nBad=0;
  var h=list.map(function(wa){ var wos=Object.keys(woSet[wa]||{}).sort(function(x,y){ return x.localeCompare(y,undefined,{numeric:true}); });
    var ppl={}; Object.keys(D).concat(Object.keys(I)).forEach(function(k){ var q=k.split("\u0001"); if(q[0]===wa) ppl[q[1]]=1; });
    var names=Object.keys(ppl).sort(function(x,y){ return order(x)-order(y)||x.localeCompare(y); }), TD={st:0,ot:0}, TI={st:0,ot:0}, TW={};
    var t='<h3>WA '+esc(wa)+(wos.length?' <span style="font-weight:400;color:#555">— '+wos.map(esc).join(", ")+'</span>':'')+'</h3><table class="chk"><tr><th rowspan="2" style="text-align:left">Person</th>'+wos.map(function(wo){ return '<th colspan="2">'+esc(wo)+'</th>'; }).join("")+'<th colspan="2">Daily reports</th><th colspan="2">Invoice</th><th rowspan="2"></th></tr><tr>'+wos.map(function(){ return '<th>ST</th><th>OT</th>'; }).join("")+'<th>ST</th><th>OT</th><th>ST</th><th>OT</th></tr>';
    names.forEach(function(n){ var d=D[wa+"\u0001"+n]||{st:0,ot:0,wo:{}}, iv=I[wa+"\u0001"+n]||{st:0,ot:0}, ok=r2(d.st)===r2(iv.st)&&r2(d.ot)===r2(iv.ot); if(!ok) nBad++;
      TD.st+=d.st; TD.ot+=d.ot; TI.st+=iv.st; TI.ot+=iv.ot;
      t+='<tr><td>'+esc(n)+'</td>'+wos.map(function(wo){ var q=d.wo[wo]||{st:0,ot:0}; TW[wo]=TW[wo]||{st:0,ot:0}; TW[wo].st+=q.st; TW[wo].ot+=q.ot; return '<td class="n">'+(q.st?hrs(q.st):'')+'</td><td class="n">'+(q.ot?hrs(q.ot):'')+'</td>'; }).join("")+
        '<td class="n"><b>'+hrs(d.st)+'</b></td><td class="n"><b>'+hrs(d.ot)+'</b></td><td class="n '+(r2(d.st)===r2(iv.st)?'':'bad')+'">'+hrs(iv.st)+'</td><td class="n '+(r2(d.ot)===r2(iv.ot)?'':'bad')+'">'+hrs(iv.ot)+'</td><td class="'+(ok?'okc':'bad')+'">'+(ok?'&#10003;':'&#10007;')+'</td></tr>'; });
    GD.st+=TD.st; GD.ot+=TD.ot; GI.st+=TI.st; GI.ot+=TI.ot;
    t+='<tr class="tot"><td>Total</td>'+wos.map(function(wo){ var q=TW[wo]||{st:0,ot:0}; return '<td class="n">'+hrs(q.st)+'</td><td class="n">'+hrs(q.ot)+'</td>'; }).join("")+'<td class="n">'+hrs(TD.st)+'</td><td class="n">'+hrs(TD.ot)+'</td><td class="n">'+hrs(TI.st)+'</td><td class="n">'+hrs(TI.ot)+'</td><td></td></tr></table>';
    return t; }).join("");
  var top='<div class="note '+(nBad?'crit':'ok')+'">'+(nBad?'<b>'+nBad+' person / WA line'+(nBad===1?'':'s')+' don\'t match</b> between the daily reports and the invoice.':'<b>Every person matches on every WA</b> — straight time and overtime.')+
    ' Daily reports: '+hrs(GD.st)+' ST + '+hrs(GD.ot)+' OT &bull; Invoice: '+hrs(GI.st)+' ST + '+hrs(GI.ot)+' OT/DT.</div>';
  return top+h; }

/* ---------- setup ---------- */
function renderSetup(){
  var h=notBilledHtml()+'<div class="note" id="sNote" style="display:none"></div>';
  if(S.key!=="bechtel") h+='<div class="card"><h2>This T&amp;M job'+(S.archived?' <span class="pill d">Archived</span>':'')+'<span class="r"><button class="btn sm g2" id="sArch">'+(S.archived?"Restore to the job list":"Archive this job (done billing)")+'</button></span></h2><div class="g g4"><div><label>Name</label><input id="sPName" value="'+esc(S.name||"")+'"></div><div><label>Billing period (days)</label><input id="sPDays" inputmode="numeric" value="'+(+S.periodDays||28)+'"></div><div><label>Customer (bill to)</label><input id="sPCust" value="'+esc(S.hdr.name||"")+'"></div><div><label>Job name</label><input id="sPJob" value="'+esc(S.hdr.jobName||"")+'"></div></div></div>';
  h+='<div class="card"><h2>Bill rates by classification<span class="r"><button class="btn sm g2" id="sAddC">+ Classification</button></span></h2><div class="note">These print on the invoice in this order. "Acct col" is the column it fills on the Bechtel Accounting sheet (0–22). Draft invoices use these rates; Final invoices keep the rates they were sent with.</div>'+
   '<table class="list"><tr><th>Classification (as printed)</th><th class="n">Rate</th><th>Type</th><th>On invoice</th><th>Acct col</th><th></th></tr>'+
   S.classes.map(function(c,i){ return '<tr><td><input data-c="'+i+'" data-cf="n" value="'+esc(c.n)+'"></td><td style="width:110px"><input data-c="'+i+'" data-cf="rate" value="'+c.rate+'" style="text-align:right"></td><td style="width:90px"><select data-c="'+i+'" data-cf="kind">'+["ST","OT","DT"].map(function(k){return '<option'+(c.kind===k?" selected":"")+'>'+k+'</option>';}).join("")+'</select></td><td style="width:90px;text-align:center"><input type="checkbox" data-c="'+i+'" data-cf="inv"'+(c.inv?" checked":"")+' style="width:auto"></td><td style="width:80px"><input data-c="'+i+'" data-cf="slot" value="'+(c.slot>=0?c.slot:"")+'"></td><td style="width:40px"><button class="btn x sm" data-cdel="'+i+'">&times;</button></td></tr>'; }).join("")+'</table></div>';
  h+='<div class="card"><h2>People on '+esc(S.key==="bechtel"?"Bechtel":S.name)+'<span class="r"><button class="btn sm g2" id="sAddP">+ Person</button></span></h2><div class="note">This list is also the crew on the Bechtel daily report: add someone here and they show up on the daily; remove them (&times;) and they drop off. Pick each person from the employee list (start typing to narrow it down), then their straight / OT / DT classification. Changes save automatically. "Daily report name" and "Timecard name" are only needed when the name is spelled differently there (e.g. Mike Loia).</div>'+
   '<div class="scroll"><table class="list"><tr><th>Name (as billed)</th><th>Straight time</th><th>OT</th><th>DT</th><th>Daily report name</th><th>Timecard name</th><th></th></tr>'+
   S.people.map(function(p,i){ var o=function(f){ return '<select data-p="'+i+'" data-pf="'+f+'">'+clsOpts(p[f])+'</select>'; }; return '<tr><td><input data-p="'+i+'" data-pf="n" list="empList" autocomplete="off" placeholder="Start typing a name…" value="'+esc(p.n)+'"></td><td>'+o("st")+'</td><td>'+o("ot")+'</td><td>'+o("dt")+'</td><td><input data-p="'+i+'" data-pf="dr" value="'+esc(p.dr||"")+'"></td><td><input data-p="'+i+'" data-pf="tc" value="'+esc(p.tc||"")+'"></td><td><button class="btn x sm" data-pdel="'+i+'">&times;</button></td></tr>'; }).join("")+'</table></div></div>';
  h+='<div class="card"><h2>Rental items<span class="r"><button class="btn sm g2" id="sAddR">+ Rental item</button></span></h2><div class="note">Lines with a "Daily report item" fill in from the Bechtel daily reports: Hourly = hours entered, Daily = days checked, Weekly = weeks used, Monthly = 1 if used. Make one line per item and unit you bill (e.g. Van Monthly and Van Daily). Lines without one are typed on each invoice.</div>'+
   '<table class="list"><tr><th>Item (as printed)</th><th class="n">Cost each</th><th>Unit</th><th>Daily report item</th><th></th></tr>'+
   S.rentals.map(function(r,i){ return '<tr><td><input data-rr="'+i+'" data-rf="n" value="'+esc(r.n)+'"></td><td style="width:120px"><input data-rr="'+i+'" data-rf="cost" value="'+r.cost+'" style="text-align:right"></td><td style="width:120px"><select data-rr="'+i+'" data-rf="unit">'+["Hourly","Daily","Weekly","Monthly"].map(function(u){return '<option'+(r.unit===u?" selected":"")+'>'+u+'</option>';}).join("")+'</select></td><td><select data-rr="'+i+'" data-rf="from"><option value="">— (typed on invoice)</option>'+DR_RENT.map(function(u){return '<option'+(r.from===u?" selected":"")+'>'+u+'</option>';}).join("")+'</select></td><td><button class="btn x sm" data-rrdel="'+i+'">&times;</button></td></tr>'; }).join("")+'</table></div>';
  h+='<div class="card"><h2>Mark-ups, tax &amp; timecard job</h2><div class="g g4">'+
   '<div><label>Material mark-up %</label><input data-pct="mat" value="'+num(S.pct.mat)+'"></div><div><label>Tax %</label><input data-pct="tax" value="'+num(S.pct.tax)+'"></div><div><label>Subcontract (lower tier) mark-up %</label><input data-pct="sub" value="'+num(S.pct.sub)+'"></div>'+
   '<div><label>Timecard job # (hours pull from this)</label><input id="sTc" value="'+esc(S.tcJob)+'"></div></div>'+
   '<div class="g g4" style="margin-top:6px"><div><label>Last invoice #</label><input id="sLno" value="'+esc(S.last.no||"")+'"></div><div><label>Last pay app #</label><input id="sLpa" value="'+esc(S.last.payApp||"")+'"></div><div><label>Last pay period ended</label><input type="date" id="sLend" value="'+esc(S.last.end||"")+'"></div></div></div>';
  h+='<div class="card"><button class="btn" id="sSave">Save setup</button> <span class="msg" id="sMsg"></span></div>';
  E("vSetup").innerHTML=h;
  var V=E("vSetup");
  V.querySelectorAll("[data-c]").forEach(function(el){ el.onchange=function(){ var c=S.classes[+el.getAttribute("data-c")], f=el.getAttribute("data-cf"), old=c.n;
    if(f==="inv") c.inv=el.checked; else if(f==="rate") c.rate=num(el.value); else if(f==="slot") c.slot=el.value===""?-1:parseInt(el.value,10); else c[f]=el.value;
    if(f==="n"&&old!==c.n) S.people.forEach(function(p){ ["st","ot","dt"].forEach(function(k){ if(p[k]===old) p[k]=c.n; }); }); }; });
  V.querySelectorAll("[data-p]").forEach(function(el){ el.onchange=function(){ S.people[+el.getAttribute("data-p")][el.getAttribute("data-pf")]=el.value; }; });
  V.querySelectorAll("[data-rr]").forEach(function(el){ el.onchange=function(){ var r=S.rentals[+el.getAttribute("data-rr")], f=el.getAttribute("data-rf"); r[f]=f==="cost"?num(el.value):el.value; }; });
  V.querySelectorAll("[data-pct]").forEach(function(el){ el.onchange=function(){ S.pct[el.getAttribute("data-pct")]=num(el.value); }; });
  V.querySelectorAll("[data-cdel]").forEach(function(b){ b.onclick=function(){ S.classes.splice(+b.getAttribute("data-cdel"),1); renderSetup(); }; });
  V.querySelectorAll("[data-pdel]").forEach(function(b){ b.onclick=function(){ S.people.splice(+b.getAttribute("data-pdel"),1); renderSetup(); }; });
  V.querySelectorAll("[data-rrdel]").forEach(function(b){ b.onclick=function(){ S.rentals.splice(+b.getAttribute("data-rrdel"),1); renderSetup(); }; });
  var tSave=null; function autoSave(){ clearTimeout(tSave); E("sMsg").textContent="Saving…"; tSave=setTimeout(async function(){ try{ await saveSettings(); E("sMsg").textContent="Saved "+new Date().toLocaleTimeString([], {hour:"numeric",minute:"2-digit"})+"."; if(INV) drawSum(); }catch(e){ E("sMsg").textContent="Didn't save: "+e.message; } },900); }
  V.querySelectorAll("[data-c],[data-p],[data-rr],[data-pct]").forEach(function(el){ el.addEventListener("change",autoSave); });
  V.querySelectorAll("[data-p][data-pf='n']").forEach(function(el){ el.addEventListener("change",function(){ var p=S.people[+el.getAttribute("data-p")], exact=EMPS.filter(function(n){ return n.toLowerCase()===el.value.trim().toLowerCase(); })[0]; if(exact&&exact!==el.value){ el.value=exact; p.n=exact; } }); });
  V.querySelectorAll("[data-cdel],[data-pdel],[data-rrdel]").forEach(function(b){ b.addEventListener("click",function(){ setTimeout(function(){ var m=E("sMsg"); if(m) m.textContent=""; autoSave(); },0); }); });
  if(E("sArch")) E("sArch").onclick=async function(){ var to=!S.archived;
    if(to&&!confirm("Archive "+S.name+"? It comes off the job switcher. Its invoices are kept, and you can bring it back any time with \"Show archived jobs\".")) return;
    S.archived=to; E("sMsg").textContent="Saving…"; try{ await saveSettings(); }catch(e){ S.archived=!to; E("sMsg").textContent="Didn't save: "+e.message; return; }
    if(to){ var b=ALLSET.filter(function(x){return x.d.key==="bechtel";})[0]; useProfile(b); INV=null; INV_ID=null; setDirty(false); drawProfSel(); await loadList(); showTab("list"); }
    else { drawProfSel(); renderSetup(); } };
  E("sAddC").onclick=function(){ S.classes.push({n:"",rate:0,kind:"ST",slot:-1,inv:true}); renderSetup(); };
  E("sAddP").onclick=function(){ S.people.push({n:"",st:"",ot:"",dt:"",dr:"",tc:""}); renderSetup(); var ins=E("vSetup").querySelectorAll("[data-pf='n']"); if(ins.length){ ins[ins.length-1].focus(); ins[ins.length-1].scrollIntoView({block:"center"}); } };
  E("sAddR").onclick=function(){ S.rentals.push({n:"",cost:0,unit:"Monthly",from:""}); renderSetup(); };
  E("sSave").onclick=async function(){ S.tcJob=E("sTc").value.trim();
    if(E("sPName")){ S.name=E("sPName").value.trim()||S.name; S.periodDays=Math.max(1,Math.min(31,parseInt(E("sPDays").value,10)||28)); S.hdr.name=E("sPCust").value.trim(); S.hdr.jobName=E("sPJob").value.trim(); if(!INV) DAYS=S.periodDays; useProfile({id:S_ID,d:S}); drawProfSel(); } S.last={no:E("sLno").value.trim(),payApp:+E("sLpa").value||0,end:E("sLend").value};
    E("sMsg").textContent="Saving…"; try{ await saveSettings(); E("sMsg").textContent="Saved."; if(INV) drawSum(); }catch(e){ E("sMsg").textContent="Didn't save: "+e.message; } };
}

function usd(v){ var s=String(v==null?"":v).trim(); if(!s) return ""; return money(num(s)); }
/* ---------- printing ---------- */
var LOGO_URL="data:image/jpeg;base64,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";
function printDoc(title,body,landscape,size){
  var w=window.open("","_blank"); if(!w){ alert("Allow pop-ups for this page to print."); return; }
  w.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>'+esc(title)+'</title><style>@page{size:'+(size||"letter")+(landscape?" landscape":"")+';margin:'+(landscape?"0.3in":"0.45in")+'}body{margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact;font-family:Arial,Helvetica,sans-serif;color:#000}.pg{page-break-after:always}.pg:last-child{page-break-after:auto}</style></head><body>'+body+
    '<script>window.onload=function(){setTimeout(function(){window.print();},350);};<\/script></body></html>');
  w.document.close(); }
/* the real Excel workbook, filled in */
E("bXlsx").onclick=async function(){ if(!INV) return; var b=E("bXlsx"), was=b.innerHTML; b.disabled=true; b.textContent="Building…";
  try{ var P=clone(INV); sortWas(P); var r=await VMXLSX.build(P,{rates:rates,calc:calc,days:DAYS});
    var a=document.createElement("a"); a.href=URL.createObjectURL(r.blob); a.download="Inv. "+String(INV.no||"draft").replace(/[\\/:*?"<>|]/g,"-")+" Bechtel Billing Workbook.xlsx"; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); },4000);
    if(r.warn.length) alert("Workbook downloaded. Check these:\n\n• "+r.warn.join("\n• ")); }
  catch(e){ alert("Couldn't build the workbook: "+e.message); }
  b.disabled=false; b.innerHTML=was; };
/* Bechtel daily reports for the invoice period, one per page, oldest first, then by WO — save as PDF */
E("bPrintDR").onclick=async function(){ if(!INV) return;
  var w=window.open("","_blank"); if(!w){ alert("Allow pop-ups for this page to print."); return; }
  w.document.write('<p style="font:16px Arial;padding:30px">Pulling the daily reports…</p>');
  var a=INV.start, b=addDays(INV.start,DAYS-1), sel="Title,ReportDate,ReportDateText,ReportNumber,ReportedBy,WorkLines,ReportHTML", rows;
  try{ rows=await pull(DAILY,sel,"fields/ReportDate ge '"+a+"T00:00:00Z' and fields/ReportDate le '"+b+"T23:59:59Z'").catch(function(){ return pull(DAILY,sel); }); }
  catch(e){ w.document.body.innerHTML='<p style="font:16px Arial;padding:30px;color:#b91c1c">Couldn\'t load the daily reports: '+esc(e.message)+'</p>'; return; }
  var firstWo=function(r){ var l=[]; try{ l=JSON.parse(r.WorkLines||"[]"); }catch(e){} l=l.map(function(x){ return String(x.wo||"").trim(); }).filter(Boolean).sort(function(x,y){ return x.localeCompare(y,undefined,{numeric:true}); }); return l[0]||"~"; };
  rows=liveDaily(rows).map(function(r){ return {d:d10(r.ReportDateText||r.ReportDate),wo:firstWo(r),no:r.ReportNumber||"",by:r.ReportedBy||"",html:r.ReportHTML||""}; })
    .filter(function(r){ return r.d>=a&&r.d<=b; })
    .sort(function(x,y){ return x.d.localeCompare(y.d)||x.wo.localeCompare(y.wo,undefined,{numeric:true})||String(x.no).localeCompare(String(y.no),undefined,{numeric:true}); });
  var title='Bechtel Daily Reports '+mdy(a)+' - '+mdy(b)+(INV.no?' (Inv. '+INV.no+')':'');
  w.document.open();
  w.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>'+esc(title.replace(/\//g,"-"))+'</title><style>@page{size:letter portrait;margin:.4in}body{margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact;font-family:Arial,Helvetica,sans-serif}.dr{break-after:page}.dr:last-child{break-after:auto}@media screen{.dr{max-width:7.7in;margin:0 auto 24px;border-bottom:3px dashed #bbb;padding-bottom:20px}}</style></head><body>'+
    (rows.length?rows.map(function(r){ return '<div class="dr">'+(r.html||'<p style="font:13px Arial">Report '+esc(r.no)+' ('+esc(mdy(r.d))+', '+esc(r.by)+') was sent before the portal kept a print copy.</p>')+'</div>'; }).join(""):'<p style="font:16px Arial;padding:30px">No Bechtel daily reports between '+mdy(a)+' and '+mdy(b)+'.</p>')+
    (rows.length?'<script>window.onload=function(){setTimeout(function(){window.print();},500);};<\/script>':'')+'</body></html>');
  w.document.close(); };
/* one file: invoice (letter portrait), then Bechtel Accounting and the Vision Worksheet on 11x17 landscape, one WA per page */
E("bPrintAll").onclick=function(){ if(!INV) return;
  var w=window.open("","_blank"); if(!w){ alert("Allow pop-ups for this page to print."); return; }
  var P=clone(INV); sortWas(P);
  var css='@page{size:letter;margin:.45in}@page inv{size:letter portrait;margin:.35in}@page acc{size:17in 11in;margin:.35in}@page ws{size:17in 11in;margin:.35in}'+
    '.pacc,.pg{width:16.3in;box-sizing:border-box}.pinv{width:7.8in;box-sizing:border-box}'+
    'body{margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact;font-family:Arial,Helvetica,sans-serif;color:#000}'+
    '.pinv{page:inv;break-after:page}.pacc{page:acc;break-after:page}.pg{page:ws;break-after:page}.pg:last-child{break-after:auto}'+
    '@media screen{.pinv,.pacc,.pg{border-bottom:3px dashed #bbb;padding:20px 0;margin-bottom:20px}}';
  w.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>Inv. '+esc(INV.no||"")+' '+esc(S.key==="bechtel"?"Bechtel":S.name)+' Invoice Package</title><style>'+css+'</style></head><body>'+
    '<div class="pinv">'+invoiceHTML(P)+'</div>'+((S.includeAcct&&(rates(P).acctGroups||S.acctGroups||[]).length)?'<div class="pacc">'+accountingHTML(P)+'</div>':'')+worksheetHTML(P)+
    /* shrink any 11x17 page that would spill onto a second sheet, so each page prints whole */
    '<script>window.onload=function(){ document.querySelectorAll(".pinv,.pacc,.pg").forEach(function(el){ var inv=el.className==="pinv", W=(inv?7.8:16.3)*96, H=(inv?10.25:10.25)*96, k=Math.min(1,W/el.scrollWidth,H/el.scrollHeight); if(k<1) el.style.zoom=(k*0.99).toFixed(3); }); setTimeout(function(){window.print();},400);};<\/script></body></html>');
  w.document.close(); };

/* Invoice — laid out like the Excel "Invoice" sheet (Inv. 11568) */
function invoiceHTML(I){
  var t=calc(I), H=I.hdr, R=rates(I), co=R.co||S.co;
  var blue='<div style="height:5px;border-top:3px solid #3157d5;border-bottom:1px solid #3157d5"></div>';
  var u=function(v,w){ return '<span style="display:inline-block;border-bottom:1px solid #000;min-width:'+w+'px;padding:0 2px">'+esc(v)+'</span>'; };
  var money2=function(n){ return n?"$"+r2(n).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2}):"$0.00"; };
  var up=function(n){ return '<span style="float:left">$</span>'+(r2(n)?r2(n).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2}):'-&nbsp;&nbsp;'); };
  var q=function(n){ return hrs(n); };
  var row=function(qty,desc,unit,tot,extra){ return '<tr><td style="text-align:center">'+qty+'</td><td>'+desc+'</td><td style="text-align:right">'+unit+'</td><td style="background:#ccfcfc;text-align:right">'+tot+'</td></tr>'; };
  var h='<div style="width:7.1in;margin:0 auto;font-size:10.5pt">';
  h+='<table style="width:100%;border-collapse:collapse"><tr><td style="width:1.25in;vertical-align:top"><img src="'+LOGO_URL+'" style="width:1.15in"></td><td style="vertical-align:top"><div style="font-size:20pt;line-height:1.05">'+esc(co.n)+'</div><div style="font-size:9.5pt;line-height:1.25">'+esc(co.a1)+'<br>'+esc(co.a2)+'<br>'+esc(co.ph)+'</div></td>'+
     '<td style="vertical-align:top;text-align:right;padding-top:6px;font-size:10pt"><b>Invoice No.</b>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<b style="color:#e00">'+esc(I.no)+'</b></td></tr></table>';
  h+='<div style="display:flex;align-items:center;gap:8px;margin:4px 0 6px"><div style="flex:1">'+blue+'</div><div style="font-size:17pt;font-weight:800;font-style:italic">INVOICE</div><div style="width:24px">'+blue+'</div></div>';
  h+='<div style="display:flex;gap:10px;font-size:9.5pt"><div style="flex:1.45;border:1.2px solid #3157d5;border-radius:14px;padding:3px 10px 5px;position:relative"><div style="position:absolute;top:-9px;left:14px;background:#fff;padding:0 18px;font-weight:700">Customer</div><table style="width:100%;margin-top:6px">'+
     '<tr><td style="width:62px">Name</td><td colspan="5">'+'<span style="display:inline-block;border-bottom:1px solid #000;min-width:330px;padding:0 2px">'+esc(H.name)+'&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;'+esc(H.name2)+'</span>'+'</td></tr><tr><td>Address</td><td colspan="5">'+u(H.addr,330)+'</td></tr>'+
     '<tr><td>City</td><td>'+u(H.city,110)+'</td><td style="text-align:right">State</td><td>'+u(H.state,36)+'</td><td style="text-align:right">Zip</td><td>'+u(H.zip,70)+'</td></tr><tr><td>Phone</td><td colspan="5">'+u(H.attn,330)+'</td></tr></table></div>'+
     '<div style="flex:1;border:1.2px solid #3157d5;border-radius:14px;padding:8px 10px 5px"><table style="width:100%"><tr><td style="width:80px;white-space:nowrap">Date</td><td>'+u(mdyy(I.date),110)+'</td></tr><tr><td>Job #</td><td>'+u(H.jobNo,110)+'</td></tr><tr><td>PO#</td><td><span style="display:inline-block;border-bottom:1px solid #000;min-width:110px;font-size:6pt;font-weight:700">'+esc(H.po)+'</span></td></tr><tr><td style="white-space:nowrap">Job Name</td><td>'+u(H.jobName,110)+'</td></tr></table></div></div>';
  h+='<table style="width:100%;border-collapse:collapse;margin-top:12px;font-size:9.5pt" class="it"><style>.it td,.it th{padding:0 4px;line-height:1.34}.it th{border:1.2px solid #000;font-weight:700}.it td{border-left:1.2px solid #000;border-right:1.2px solid #000}</style>'+
     '<tr><th style="width:.85in">Qty</th><th>'+esc(H.l1)+'</th><th style="width:1.1in">Unit Price</th><th style="width:1.4in">TOTAL</th></tr>'+
     row("",'<div style="text-align:center;font-weight:700">'+esc(H.l2)+'</div>',"","")+row("",'<div style="text-align:center;font-weight:700">'+esc(H.l3)+'</div>',"","")+
     row("","Pay application #&nbsp;&nbsp;&nbsp;"+esc(I.payApp),"","")+row("",'Pay Period<span style="display:inline-block;width:72px"></span>'+mdy(I.start)+'<span style="display:inline-block;width:46px;text-align:center">-</span>'+mdy(addDays(I.start,DAYS-1)),"","");
  t.lines.forEach(function(l){ h+=row(q(l.qty),esc(l.n),'<span style="float:left">$</span>'+r2(l.rate).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2}),money2(l.tot)); });
  h+=row(1,"Materials",up(t.mat),money2(t.mat))+row(1,'Mark Up<span style="display:inline-block;width:80px"></span>'+num(R.pct.mat)+'%',up(t.matMk),money2(t.matMk))+row(1,'Tax<span style="display:inline-block;width:106px"></span>'+(num(R.pct.tax)/100),up(t.tax),money2(t.tax))+
     row(1,"Lower Tier Subtotal",up(t.sub),money2(t.sub))+row(1,'Mark Up<span style="display:inline-block;width:110px"></span>'+num(R.pct.sub)+'%',up(t.subMk),money2(t.subMk));
  h+='<tr><td style="text-align:center;border-bottom:1.2px solid #000">1</td><td style="border:1.2px solid #000">Monthly Rental</td><td style="border-bottom:1.2px solid #000;text-align:right">'+up(t.rental)+'</td><td style="background:#ccfcfc;text-align:right;border-bottom:1.2px solid #000">'+money2(t.rental)+'</td></tr>'+
     '<tr><td style="border:none"></td><td style="border:none"></td><td style="border:2px solid #000;text-align:center;font-weight:700">TOTAL</td><td style="border:2px solid #000;background:#ccfcfc;text-align:right">'+money2(t.total)+'</td></tr></table>';
  var radio=function(on){ return '<span style="display:inline-block;width:11px;height:11px;border:1px solid #000;border-radius:50%;vertical-align:-1px;position:relative">'+(on?'<span style="position:absolute;left:2px;top:2px;width:7px;height:7px;border-radius:50%;background:#000"></span>':'')+'</span>'; };
  h+='<div style="display:flex;gap:40px;margin-top:6px;font-size:9.5pt;align-items:flex-start"><div style="width:3.4in;border:1.2px solid #3157d5;border-radius:16px;padding:12px 12px 6px;position:relative"><div style="position:absolute;top:-9px;left:30px;background:#fff;padding:0 16px;font-weight:700">Payment Details</div>'+
     '<div style="margin-left:30px;line-height:1.45">'+radio(false)+'&nbsp;&nbsp;&nbsp;Cash<br>'+radio(true)+'&nbsp;&nbsp;&nbsp;Check<br>'+radio(false)+'&nbsp;&nbsp;&nbsp;Credit Card</div>'+
     '<div style="margin-top:6px">Name <span style="display:inline-block;border-bottom:1px solid #000;width:2.3in"></span><br>CC # <span style="display:inline-block;border-bottom:1px solid #000;width:2.3in"></span><br><span style="display:inline-block;width:1.3in;text-align:right">Expires</span> <span style="display:inline-block;border-bottom:1px solid #000;width:1.1in"></span></div></div>'+
     '<div style="flex:1;margin-top:68px;background:#fecb98;border:1px solid #c07a3a;height:.52in;padding:3px 5px">Office Use Only</div></div>';
  h+='<div style="text-align:center;font-style:italic;font-size:9.5pt;margin:24px 60px 22px">Invoices are due NET 30. Past due amounts shall bear interest at the rate of 18% per annum. Vision Mechanical is entitled to all costs of collection, including reasonable attorney\'s fees.</div>'+blue+'<div style="text-align:center;font-style:italic;font-size:9.5pt;margin-top:18px">Thank You.</div></div>';
  return h;
}

/* Bechtel Accounting sheet */
function accountingHTML(I){
  var t=calc(I), R=rates(I), groups=(R.acctGroups||S.acctGroups);
  var bySlot={}; R.classes.forEach(function(c){ if(c.slot>=0) bySlot[c.slot]=c; });
  var cols=[]; groups.forEach(function(g){ g[1].forEach(function(s){ cols.push({g:g[0],slot:s,c:bySlot[s]}); }); });
  var td="border:1px solid #bbb;padding:1px 3px;font-size:9pt;text-align:right;white-space:nowrap", th=td+";text-align:center;font-weight:700;background:#f2f2f2";
  var m=function(n){ return n?'$&nbsp;'+r2(n).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2}):'$&nbsp;&nbsp;-&nbsp;'; };
  var h='<div style="font-family:Arial;font-size:9pt"><table style="border-collapse:collapse;width:100%">';
  h+='<tr><td style="'+th+';background:#fde9a9">Invoice</td>'+cols.map(function(c){ return '<td style="'+td+'">'+(c.c?m(c.c.rate):"")+'</td>'; }).join("")+'<td colspan="3" style="'+td+'"></td><td style="border:none"></td><td colspan="4" style="'+th+'">Labor Costs</td></tr>';
  h+='<tr><td style="'+th+'">'+esc(I.no)+'</td>'; var gi=0; groups.forEach(function(g){ h+='<td colspan="'+g[1].length+'" style="'+th+'">'+esc(g[0])+'</td>'; }); h+='<td colspan="3" style="'+th+'">TOTALS</td><td style="border:none"></td><td colspan="4" style="border:none"></td></tr>';
  h+='<tr><td style="'+th+'">WA</td>'+cols.map(function(c){ var lab=c.c?c.c.kind:""; if(c.g==="Rental"&&c.c) lab=c.c.n; return '<td style="'+th+'">'+esc(lab)+'</td>'; }).join("")+'<td style="'+th+'">ST</td><td style="'+th+'">OT</td><td style="'+th+'">DT</td><td style="border:none"></td><td style="'+th+'">ST</td><td style="'+th+'">OT</td><td style="'+th+'">DT</td><td style="'+th+'">Totals</td></tr>';
  var tot=cols.map(function(){return 0;}), TS=0,TO=0,TD=0,CS=0,CO=0,CD=0;
  for(var i=0;i<40;i++){ var o=t.was[i];
    var vals=cols.map(function(c,ci){ var v=o&&c.c?(o.cls[c.c.n]||0):0; tot[ci]+=v; return v; });
    var s=0,ot=0,dt=0; cols.forEach(function(c,ci){ if(!c.c) return; if(c.c.kind==="OT") ot+=vals[ci]; else if(c.c.kind==="DT") dt+=vals[ci]; else s+=vals[ci]; });
    TS+=s; TO+=ot; TD+=dt; var cs=o?o.cost.ST:0, co=o?o.cost.OT:0, cd=o?o.cost.DT:0; CS+=cs; CO+=co; CD+=cd;
    h+='<tr><td style="'+td+';text-align:center">'+(o?esc(o.wa):(i<15?"0":"-"))+'</td>'+vals.map(function(v){ return '<td style="'+td+'">'+hrs(v)+'</td>'; }).join("")+'<td style="'+td+'">'+hrs(s)+'</td><td style="'+td+'">'+hrs(ot)+'</td><td style="'+td+'">'+hrs(dt)+'</td><td style="border:none"></td><td style="'+td+'">'+m(cs)+'</td><td style="'+td+'">'+m(co)+'</td><td style="'+td+'">'+m(cd)+'</td><td style="'+td+'">'+m(cs+co+cd)+'</td></tr>'; }
  h+='<tr><td style="'+td+';text-align:left">Total hours</td>'+tot.map(function(v){ return '<td style="'+td+'">'+hrs(v)+'</td>'; }).join("")+'<td style="'+td+'">'+hrs(TS)+'</td><td style="'+td+'">'+hrs(TO)+'</td><td style="'+td+'">'+hrs(TD)+'</td><td style="border:none"></td><td style="'+td+'">'+m(CS)+'</td><td style="'+td+'">'+m(CO)+'</td><td style="'+td+'">'+m(CD)+'</td><td style="'+td+'">'+m(CS+CO+CD)+'</td></tr>';
  h+='<tr><td colspan="'+(cols.length+1)+'" style="border:none"></td><td style="'+td+'" colspan="3">'+hrs(TS+TO+TD)+'</td></tr></table>';
  /* lower section */
  var labCls=R.classes.filter(function(c){return c.slot>=0;}).sort(function(a,b){return a.slot-b.slot;});
  var W=t.was, L=function(i){ return W[i]||null; };
  var sumW=function(a,b,f){ var s=0; for(var i=a;i<b;i++){ if(W[i]) s+=W[i][f]; } return s; };
  h+='<table style="border-collapse:collapse;width:100%;margin-top:8px"><tr>'+["Labor Category","Hours","Rate","Subtotal","WA","Materials","Freight","Subtotal","Mat. Mark Up","Tax","Total Materials","Lower Tiers","Mark Up","Total Lower Tiers","WA","Materials","Freight","Subtotal","Mat. Mark Up","Tax","Total Materials","Lower Tiers","Mark Up","Total Lower Tiers","Invoice Total"].map(function(x){ return '<td style="'+th+';white-space:normal">'+x+'</td>'; }).join("")+'<td style="border:none;width:6px"></td><td colspan="2" style="'+td+';text-align:left">Materials</td><td style="'+td+'">'+m(t.mat+t.matMk+t.tax)+'</td></tr>';
  var rent=t.rentLines, nL=labCls.length;
  for(var k=0;k<nL;k++){ var c=labCls[k], q=t.byCls[c.n]||0, o1=L(k), o2=k<18?L(22+k):null, last=k===nL-1;
    var wcells=function(o,isTot,a,b){ if(isTot) return '<td style="'+td+'"></td><td style="'+td+'">'+m(sumW(a,b,"mat"))+'</td><td style="'+td+'">'+m(sumW(a,b,"frt"))+'</td><td style="'+td+'">'+m(sumW(a,b,"matSub"))+'</td><td style="'+td+'">'+m(sumW(a,b,"matMk"))+'</td><td style="'+td+'">'+m(sumW(a,b,"tax"))+'</td><td style="'+td+'">'+m(sumW(a,b,"matTot"))+'</td><td style="'+td+'">'+m(sumW(a,b,"sub"))+'</td><td style="'+td+'">'+m(sumW(a,b,"subMk"))+'</td><td style="'+td+'">'+m(sumW(a,b,"subTot"))+'</td>';
      return '<td style="'+td+';text-align:center">'+(o?esc(o.wa):(isNaN(a)?"":"-"))+'</td><td style="'+td+'">'+m(o?o.mat:0)+'</td><td style="'+td+'">'+m(o?o.frt:0)+'</td><td style="'+td+'">'+m(o?o.matSub:0)+'</td><td style="'+td+'">'+m(o?o.matMk:0)+'</td><td style="'+td+'">'+m(o?o.tax:0)+'</td><td style="'+td+'">'+m(o?o.matTot:0)+'</td><td style="'+td+'">'+m(o?o.sub:0)+'</td><td style="'+td+'">'+m(o?o.subMk:0)+'</td><td style="'+td+'">'+m(o?o.subTot:0)+'</td>'; };
    h+='<tr><td style="'+td+';text-align:left">'+esc(c.n)+'</td><td style="'+td+'">'+hrs(q)+'</td><td style="'+td+'">'+m(c.rate)+'</td><td style="'+td+'">'+m(q*c.rate)+'</td>'+
       (last?wcells(null,true,0,22):wcells(o1,false,0,0))+(k<18?wcells(o2,false,0,0):(last?wcells(null,true,22,40):'<td colspan="10" style="border:none"></td>'))+
       '<td style="'+td+'">'+(last?m(t.labor+t.mat+t.matMk+t.tax+t.sub+t.subMk):"")+'</td><td style="border:none"></td>';
    var side={14:['Lower Tiers',m(t.sub+t.subMk)],16:['Labor',m(t.labor)],18:['Monthly Rental',m(t.rental)],21:['Total Invoice',m(t.total)]}[k];
    var rr=k>=1&&k<=rent.length?rent[k-1]:null;
    if(k===0) h+='<td style="'+td+';text-align:center">QTY</td><td colspan="2" style="'+th+'">Monthly Rental</td>';
    else if(rr) h+='<td style="'+td+'">'+hrs(rr.qty)+'</td><td style="'+td+';text-align:left">'+esc(rr.n)+'</td><td style="'+td+'">'+m(rr.cost)+'</td>';
    else if(k===rent.length+1) h+='<td style="'+td+'"></td><td style="'+td+';text-align:left;font-weight:700">Total</td><td style="'+td+'">'+m(t.rental)+'</td>';
    else if(side) h+='<td style="border:none"></td><td style="'+td+';text-align:left">'+side[0]+'</td><td style="'+td+'">'+side[1]+'</td>';
    else h+='<td colspan="3" style="border:none"></td>';
    h+='</tr>'; }
  h+='</table></div>'; return h;
}

/* Vision Worksheet — one WA per 11x17 page */
function worksheetHTML(I){
  var t=calc(I), R=rates(I), ds=dates(), co=R.co||S.co;
  var td="border:1px solid #9a9a9a;padding:1px 2px;font-size:8.6pt;white-space:nowrap;height:14px", tdr=td+";text-align:right", g="background:#b6dd8e", y="background:#fff2cc", gr="background:#a9d18e", yy="background:#fde68a";
  var m=function(n){ return n?'$ '+r2(n).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2}):'$ -'; };
  var head='<div style="font-size:9pt;line-height:1.25;margin-bottom:4px">'+esc(co.legal||"Vision Air HVAC Inc.")+'<br>5 William White BLVD<br>Pueblo, CO 81001<br>'+esc(co.email||"")+'<br>'+esc(co.ph)+'<br>'+esc(I.hdr.jobNo)+'</div>';
  var top='<table style="border-collapse:collapse;margin-bottom:6px"><tr><td style="'+td+';'+yy+';font-weight:700">Invoice</td><td style="'+td+';'+yy+'">'+esc(I.no)+'</td><td style="'+td+'"></td><td style="'+td+'"></td><td style="'+td+'">Labor</td><td style="'+tdr+';'+g+'">'+m(t.labor)+'</td></tr>'+
    '<tr><td style="'+td+';'+yy+'">'+mdy(I.start)+'</td><td style="'+td+'">through</td><td style="'+td+'">'+mdy(addDays(I.start,DAYS-1))+'</td><td style="'+td+'"></td><td style="'+td+'">Sub</td><td style="'+tdr+'">'+m(t.sub)+'</td></tr>'+
    '<tr><td style="'+td+';'+yy+';font-weight:700">Pay App #</td><td style="'+td+';'+yy+'">'+esc(I.payApp)+'</td><td style="'+td+'"></td><td style="'+td+'"></td><td style="'+td+'">Mark Up</td><td style="'+tdr+'">'+m(t.subMk)+' &nbsp;'+num(R.pct.sub)+'%</td></tr>'+
    '<tr><td style="'+td+';'+yy+';font-weight:700">Date</td><td style="'+td+';'+yy+'">'+mdy(I.date)+'</td><td style="'+td+'"></td><td style="'+td+'"></td><td style="'+td+'">Material</td><td style="'+tdr+';'+g+'">'+m(t.mat)+'</td></tr>'+
    '<tr><td colspan="4" style="'+td+'"></td><td style="'+td+'">Mark Up</td><td style="'+tdr+'">'+m(t.matMk)+' &nbsp;'+num(R.pct.mat)+'%</td></tr><tr><td colspan="4" style="'+td+'"></td><td style="'+td+'">Tax</td><td style="'+tdr+'">'+m(t.tax)+' &nbsp;'+num(R.pct.tax)+'%</td></tr>'+
    '<tr><td colspan="4" style="'+td+'"></td><td style="'+td+';font-weight:700">Total</td><td style="'+tdr+';font-weight:700">'+m(t.total)+'</td></tr></table>'+
    '<table style="border-collapse:collapse;margin:0 0 8px"><tr><td colspan="3" style="'+td+';font-weight:700">Rental Breakdown &nbsp; (Monthly Rental Per Contract '+m(t.rental)+')</td></tr>'+t.rentLines.map(function(r){ return '<tr><td style="'+td+'">'+esc(r.n)+'</td><td style="'+tdr+';'+yy+'">'+hrs(r.qty)+'</td><td style="'+tdr+'">'+m(r.cost)+'</td></tr>'; }).join("")+'</table>';
  var blocks=(I.was||[]).map(function(w,wi){ var o=t.was[wi];
    var b='<table style="border-collapse:collapse;width:100%;margin-bottom:8px;table-layout:auto"><tr><td style="'+td+';'+yy+';font-weight:700;text-align:center">'+esc(w.wa)+'</td><td style="'+td+';'+yy+'">'+esc(w.ref||"")+'</td><td style="'+td+';'+gr+';font-weight:700">Employee</td><td style="'+td+';'+gr+';font-weight:700">Classification</td>'+ds.map(function(d){ var p=dmon(d).split("-"); return '<td style="'+td+';'+gr+';text-align:center;line-height:1.1">'+esc(p[0])+'<br>'+esc(p[1]||"")+'</td>'; }).join("")+
      '<td style="'+td+';'+gr+';white-space:normal;text-align:center;line-height:1.1">Hrs by emp</td><td style="'+td+';'+gr+';white-space:normal;text-align:center;line-height:1.1">Total Wages</td><td style="'+td+';'+gr+';white-space:normal;text-align:center;line-height:1.1">Wage Rate</td><td style="'+td+'"></td><td style="'+td+';font-weight:700">Class</td><td style="'+td+';font-weight:700">Wage</td><td style="'+td+';font-weight:700">Hours</td></tr>';
    var rows=(w.rows||[]).slice(); while(rows.length<21) rows.push(null);
    var classes=R.classes.slice();
    var colT=zeros(), totH=0, totW=0;
    rows.forEach(function(r,ri){ var c=r&&R.classes.filter(function(x){return x.n===r.cls;})[0], h=r?(r.h||[]).reduce(function(a,x){return a+num(x);},0):0, rate=c?c.rate:0;
      if(r) (r.h||[]).forEach(function(v,i){ colT[i]+=num(v); }); totH+=h; totW+=h*rate;
      var cc=classes[ri];
      b+='<tr><td style="'+td+'"></td><td style="'+td+'"></td><td style="'+td+'">'+(r?esc(r.emp+(c&&c.kind!=="ST"?" "+c.kind:"")):"N/A")+'</td><td style="'+td+'">'+(r?esc(r.cls):"N/A")+'</td>'+ds.map(function(d,i){ var v=r?num((r.h||[])[i]):0; return '<td style="'+tdr+'">'+(v?v.toFixed(2):"")+'</td>'; }).join("")+
        '<td style="'+tdr+'">'+hrs(h)+'</td><td style="'+tdr+'">'+m(h*rate)+'</td><td style="'+tdr+'">'+(r?m(rate):"$ -")+'</td><td style="'+td+'"></td>'+
        (cc?'<td style="'+td+'">'+esc(cc.n)+'</td><td style="'+tdr+'">'+m((o.cls[cc.n]||0)*cc.rate)+'</td><td style="'+tdr+'">'+hrs(o.cls[cc.n]||0)+'</td>':'<td colspan="3" style="'+td+'"></td>')+'</tr>'; });
    b+='<tr><td style="'+td+'"></td><td style="'+td+'"></td><td style="'+td+'">Total</td><td style="'+td+'"></td>'+colT.map(function(v){ return '<td style="'+tdr+'">'+v.toFixed(2)+'</td>'; }).join("")+'<td style="'+tdr+';'+g+'">'+hrs(totH)+'</td><td style="'+tdr+';'+g+'">'+m(totW)+'</td><td colspan="5" style="'+td+'"></td></tr>';
    /* material / freight POs: up to 4 pairs as on the sheet (extra lines are added if needed) */
    var mats=(w.mats||[]), groups={}, keys=[]; mats.forEach(function(x){ var k=(x.kind==="Freight"?"F":"M")+"|"+(x.po||"")+"|"+(x.vendor||""); if(!groups[k]){ groups[k]={po:x.po,vendor:x.vendor,kind:x.kind==="Freight"?"Freight":"Material",d:zeros()}; keys.push(k); } groups[k].d[+x.day||0]+=num(x.amt); });
    var M=keys.filter(function(k){return k[0]==="M";}).map(function(k){return groups[k];}), F=keys.filter(function(k){return k[0]==="F";}).map(function(k){return groups[k];});
    var n=Math.max(4,M.length,F.length), side=[["Labor",m(o.labor)],["Sub",m(o.sub)],["Mark Up",m(o.subMk)+" "+num(R.pct.sub)+"%"],["Material",m(o.matSub)],["Mark Up",m(o.matMk)+" "+num(R.pct.mat)+"%"],["Tax",m(o.tax)+" "+num(R.pct.tax)+"%"],["W/A Total",m(o.labor+o.matTot+o.subTot)]];
    var line=function(x,kind,si){ var s=x?x.d.reduce(function(a,v){return a+v;},0):0; var sd=side[si];
      return '<tr><td style="'+td+';'+y+'">PO</td><td style="'+td+';'+y+'">'+(x?esc((x.po||"")+(x.vendor?" "+x.vendor:"")):"")+'</td><td style="'+td+';'+y+'"></td><td style="'+td+';'+y+'">'+kind+'</td>'+ds.map(function(d,i){ var v=x?x.d[i]:0; return '<td style="'+tdr+';'+y+'">'+(v?m(v):"")+'</td>'; }).join("")+'<td style="'+td+';'+y+'"></td><td style="'+tdr+';'+y+'">'+m(s)+'</td><td style="'+td+'"></td><td style="'+td+'"></td>'+(sd?'<td style="'+td+'">'+sd[0]+'</td><td colspan="2" style="'+tdr+'">'+sd[1]+'</td>':'<td colspan="3" style="'+td+'"></td>')+'</tr>'; };
    var si=0; for(var k=0;k<n;k++){ b+=line(M[k]||null,"Material",si++); b+=line(F[k]||null,"Freight",si++); }
    var mt=zeros(), ft=zeros(); M.forEach(function(x){ x.d.forEach(function(v,i){ mt[i]+=v; }); }); F.forEach(function(x){ x.d.forEach(function(v,i){ ft[i]+=v; }); });
    b+='<tr><td style="'+td+';'+y+';font-weight:700">Material Total</td><td style="'+td+';'+y+'"></td><td style="'+td+';'+y+'"></td><td style="'+td+';'+y+'">Material Total</td>'+mt.map(function(v){ return '<td style="'+tdr+';'+y+'">'+(v?m(v):'')+'</td>'; }).join("")+'<td style="'+td+';'+y+'"></td><td style="'+tdr+';'+y+'">'+m(o.mat)+'</td><td colspan="5" style="'+td+'"></td></tr>';
    b+='<tr><td style="'+td+';'+y+';font-weight:700">Freight Total</td><td style="'+td+';'+y+'"></td><td style="'+td+';'+y+'"></td><td style="'+td+';'+y+'">Freight Total</td>'+ft.map(function(v){ return '<td style="'+tdr+';'+y+'">'+(v?m(v):'')+'</td>'; }).join("")+'<td style="'+td+';'+y+'"></td><td style="'+tdr+';'+y+'">'+m(o.frt)+'</td><td colspan="5" style="'+td+'"></td></tr>';
    var subs=(w.subs||[]).slice(); while(subs.length<5) subs.push(null);
    subs.forEach(function(s){ b+='<tr><td style="'+td+';'+gr+'">SUB PO</td><td style="'+td+';'+gr+'">'+(s?esc((s.po||"")+(s.vendor?" "+s.vendor:"")):"")+'</td><td colspan="'+(DAYS+3)+'" style="'+td+';'+gr+'"></td><td style="'+tdr+';'+gr+'">'+m(s?num(s.amt):0)+'</td><td colspan="5" style="'+td+'"></td></tr>'; });
    b+='<tr><td style="'+td+';'+gr+';font-weight:700">Total</td><td colspan="'+(DAYS+4)+'" style="'+td+';'+gr+'"></td><td style="'+tdr+';'+gr+';font-weight:700">'+m(o.sub)+'</td><td colspan="5" style="'+td+'"></td></tr></table>';
    return b; });
  var out='', i=0;
  out+='<div class="pg"><div style="display:flex;gap:24px;align-items:flex-start">'+head+top+'</div>'+(blocks[0]||"")+'</div>';
  for(i=1;i<blocks.length;i++) out+='<div class="pg">'+head+blocks[i]+'</div>';
  return out;
}
