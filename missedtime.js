/* Missed time for field employees (Employees list: Active, not Office staff).
   Expected = 40 hours per pay week (Wednesday-Tuesday, same as payroll).
   Per pay week: missed = 40 - (worked + holiday), never below 0. Worked = Regular hours, OT included.
   Sick and Vacation are shown separately but still count as missed (they are under 40 worked).
   Only completed pay weeks count (through the last Tuesday). "Last 30/60/90 days" = the pay weeks that started within that many days.
   New hires count from the first pay week that starts on or after their first timecard.
   Used by Timecard Admin (30/60/90-day report) and the Executive Dashboard (top 10). */
(function(){
  var WEEKH=40;
  function p(d){ var a=String(d).slice(0,10).split("-"); return new Date(+a[0],+a[1]-1,+a[2]); }
  function iso(d){ return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
  function add(s,n){ var d=p(s); d.setDate(d.getDate()+n); return iso(d); }
  function payStart(s){ var d=p(s), back=(d.getDay()+4)%7; d.setDate(d.getDate()-back); return iso(d); }   /* Wednesday on or before */
  function yes(v){ return v===true||v==="Yes"||v==="true"||v===1||v==="1"; }
  function nk(s){ return String(s||"").toLowerCase().replace(/[^a-z0-9]/g,""); }
  /* last day counted = the Tuesday that ends the last completed pay week */
  function lastDay(){ var t=iso(new Date()); return add(payStart(t),-1); }
  /* emps: [{num,name}]  entries: [{WorkDate,EmployeeNumber,EmployeeName,PayType,Hours}]  end: a Tuesday  windows: [30,60,90] */
  function compute(emps,entries,end,windows){
    windows=windows||[30,60,90]; var maxW=Math.max.apply(null,windows), from=payStart(add(end,-(maxW-1)));
    var byNum={}, byName={}; emps.forEach(function(e){ var o={num:String(e.num||""),name:e.name||("#"+e.num),wk:{},first:null}; if(o.num) byNum[o.num]=o; byName[nk(o.name)]=o; });
    entries.forEach(function(t){ var d=String(t.WorkDate||"").slice(0,10); if(!d||d<from||d>end) return;
      var o=byNum[String(t.EmployeeNumber||"")]||byName[nk(t.EmployeeName)]; if(!o) return;
      var k=payStart(d), x=o.wk[k]||(o.wk[k]={w:0,sick:0,vac:0,hol:0}), h=parseFloat(t.Hours)||0, pt=String(t.PayType||"Regular");
      if(pt==="Sick") x.sick+=h; else if(pt==="Vacation") x.vac+=h; else if(pt==="Holiday") x.hol+=h; else x.w+=h;
      if(!o.first||d<o.first) o.first=d; });
    var rows=[], none=[], r1=function(v){ return Math.round(v*10)/10; };
    Object.keys(byName).forEach(function(k){ var o=byName[k]; if(!o.first){ none.push({num:o.num,name:o.name}); return; }
      var r={num:o.num,name:o.name,first:o.first,w:{}}, startOk=payStart(o.first)===o.first?o.first:add(payStart(o.first),7);
      windows.forEach(function(W){ var s=payStart(add(end,-(W-1))); if(s<add(end,-(W-1))) s=add(s,7); if(startOk>s) s=startOk;
        var weeks=0, short=0, missed=0, sick=0, vac=0, worked=0;
        for(var ws=s; add(ws,6)<=end; ws=add(ws,7)){ var x=o.wk[ws]||{w:0,sick:0,vac:0,hol:0}, m=Math.max(0,WEEKH-x.w-x.hol);
          weeks++; if(m>0) short++; missed+=m; sick+=x.sick; vac+=x.vac; worked+=x.w; }
        r.w[W]={missed:r1(missed),short:short,weeks:weeks,sick:r1(sick),vac:r1(vac),worked:r1(worked),from:s}; });
      rows.push(r); });
    none.sort(function(a,b){ return a.name.localeCompare(b.name); });
    return {rows:rows,none:none,end:end,windows:windows};
  }
  function fieldEmps(list){ return (list||[]).filter(function(e){ return String(e.Active||"Yes")!=="No"&&!yes(e.OfficeStaff)&&String(e.EmployeeName||"").trim(); })
    .map(function(e){ return {num:e.EmployeeNumber,name:String(e.EmployeeName).trim()}; }); }
  window.VMMissed={compute:compute,fieldEmps:fieldEmps,lastDay:lastDay,yesterday:lastDay,add:add,payStart:payStart,WEEKH:WEEKH};
})();
