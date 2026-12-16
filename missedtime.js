/* Missed time for field employees (Employees list: Active, not Office staff).
   Expected week = 4 x 10s: Monday-Thursday, 10 hours a day = 40 hours.
   Per Mon-Sun week: missed = expected - (worked + holiday), never below 0.
   Worked = Regular hours (OT included); Friday/Saturday hours count toward the week.
   Sick and Vacation are shown separately but still count as missed (they are under 40 worked).
   "Days with no time" = Monday-Thursday days with no timecard entry at all.
   Counting starts at the employee's first timecard in the loaded data, so a new hire isn't charged for days before they started.
   The last day counted is yesterday (today's time may not be in yet).
   Used by Timecard Admin (30/60/90-day report) and the Executive Dashboard (top 10). */
(function(){
  var DAYH=10;
  function p(d){ var a=String(d).slice(0,10).split("-"); return new Date(+a[0],+a[1]-1,+a[2]); }
  function iso(d){ return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
  function add(s,n){ var d=p(s); d.setDate(d.getDate()+n); return iso(d); }
  function monThu(s){ var g=p(s).getDay(); return g>=1&&g<=4; }
  function weekKey(s){ var d=p(s), g=d.getDay(), back=(g+6)%7; d.setDate(d.getDate()-back); return iso(d); }
  function yes(v){ return v===true||v==="Yes"||v==="true"||v===1||v==="1"; }
  function nk(s){ return String(s||"").toLowerCase().replace(/[^a-z0-9]/g,""); }
  /* emps: [{num,name}]  entries: [{WorkDate,EmployeeNumber,EmployeeName,PayType,Hours}]  end: last ISO day counted  windows: [30,60,90] */
  function compute(emps,entries,end,windows){
    windows=windows||[30,60,90]; var maxW=Math.max.apply(null,windows), from=add(end,-(maxW-1));
    var byNum={}, byName={}; emps.forEach(function(e){ var o={num:String(e.num||""),name:e.name||("#"+e.num),days:{},first:null}; if(o.num) byNum[o.num]=o; byName[nk(o.name)]=o; });
    entries.forEach(function(t){ var d=String(t.WorkDate||"").slice(0,10); if(!d||d<from||d>end) return;
      var o=byNum[String(t.EmployeeNumber||"")]||byName[nk(t.EmployeeName)]; if(!o) return;
      var x=o.days[d]||(o.days[d]={w:0,sick:0,vac:0,hol:0,any:false}), h=parseFloat(t.Hours)||0, pt=String(t.PayType||"Regular");
      x.any=true; if(pt==="Sick") x.sick+=h; else if(pt==="Vacation") x.vac+=h; else if(pt==="Holiday") x.hol+=h; else x.w+=h;
      if(!o.first||d<o.first) o.first=d; });
    var rows=[], none=[];
    Object.keys(byName).forEach(function(k){ var o=byName[k]; if(!o.first){ none.push({num:o.num,name:o.name}); return; }
      var r={num:o.num,name:o.name,first:o.first,w:{}};
      windows.forEach(function(W){ var s=add(end,-(W-1)); if(o.first>s) s=o.first;
        var wk={}, nodays=0, sick=0, vac=0, worked=0, exp=0;
        for(var d=s; d<=end; d=add(d,1)){ var k2=weekKey(d), x=o.days[d]||{w:0,sick:0,vac:0,hol:0,any:false}, z=wk[k2]||(wk[k2]={exp:0,cov:0});
          if(monThu(d)){ z.exp+=DAYH; exp+=DAYH; if(!x.any) nodays++; }
          z.cov+=x.w+x.hol; worked+=x.w; sick+=x.sick; vac+=x.vac; }
        var missed=0; Object.keys(wk).forEach(function(k3){ missed+=Math.max(0,wk[k3].exp-wk[k3].cov); });
        r.w[W]={missed:Math.round(missed*10)/10,nodays:nodays,sick:Math.round(sick*10)/10,vac:Math.round(vac*10)/10,worked:Math.round(worked*10)/10,exp:exp,from:s}; });
      rows.push(r); });
    none.sort(function(a,b){ return a.name.localeCompare(b.name); });
    return {rows:rows,none:none,end:end,windows:windows};
  }
  function fieldEmps(list){ return (list||[]).filter(function(e){ return String(e.Active||"Yes")!=="No"&&!yes(e.OfficeStaff)&&String(e.EmployeeName||"").trim(); })
    .map(function(e){ return {num:e.EmployeeNumber,name:String(e.EmployeeName).trim()}; }); }
  function yesterday(){ var d=new Date(); d.setDate(d.getDate()-1); return iso(d); }
  window.VMMissed={compute:compute,fieldEmps:fieldEmps,yesterday:yesterday,add:add,DAYH:DAYH};
})();
