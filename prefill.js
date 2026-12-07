/* ===== Vision portal — shared auto-fill helpers (timecards, service reports, crew, Order Log) =====
   Every page that uses this keeps whatever the person types: we only fill blanks, or values we filled ourselves. */
(function(){
  var SITE="https://graph.microsoft.com/v1.0/sites/visionmech.sharepoint.com,ccfe4256-b2bf-4a3b-8e37-50f8021bb3b2,acce7714-1643-4364-86e0-8641745e0281";
  var TC="91c4a3db-97f6-4b52-a855-516d5c414124", SVC="1aec5cfa-db5b-47f2-adba-6b23a42e02af";
  var ORDER_ID=null;
  function H(t){ return {Authorization:"Bearer "+t,Prefer:"HonorNonIndexedQueriesWarningMayFailRandomly"}; }
  function d10(v){ return String(v||"").slice(0,10); }
  function up(s){ return String(s||"").trim().toUpperCase(); }
  function jobOf(s){ return up(String(s||"").trim().split(/\s+/)[0]); }
  function yes(v){ return v===true||v==="Yes"||v==="true"||v==="TRUE"; }
  function r2(n){ return Math.round(n*100)/100; }
  function pad(n){ return (n<10?"0":"")+n; }
  function iso(d){ return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate()); }
  function addDays(s,n){ var p=s.split("-"),d=new Date(+p[0],+p[1]-1,+p[2]); d.setDate(d.getDate()+n); return iso(d); }

  async function pull(t,list,sel,filter){
    var url=SITE+"/lists/"+list+"/items?$expand=fields($select="+sel+")&$top=999"+(filter?"&$filter="+encodeURIComponent(filter):"");
    var out=[];
    while(url){
      var r=await fetch(url,{headers:H(t)}); var j=await r.json();
      if(j.error) throw new Error(j.error.message);
      (j.value||[]).forEach(function(it){ if(it.fields){ it.fields._id=it.id; out.push(it.fields); } });
      url=j["@odata.nextLink"]||null;
    }
    return out;
  }
  function dayFilter(d){ return "fields/WorkDate ge '"+d+"T00:00:00Z' and fields/WorkDate le '"+d+"T23:59:59Z'"; }

  /* all timecard lines for one work day */
  async function timecards(t,date){
    var sel="WorkDate,JobNo,JobName,PhaseCode,LineNum,EmployeeNumber,EmployeeName,PayType,Hours,Overtime,Foreman,ForemanEmail";
    var rows=await pull(t,TC,sel,dayFilter(date));
    return rows.filter(function(f){ return d10(f.WorkDate)===date; });
  }
  /* crew + man-hours for one job from that day's timecards. Uses the foreman's own entries when there are any, else everyone's on that job. */
  function crewFor(rows,jobNo,email){
    var j=jobOf(jobNo), em=String(email||"").toLowerCase();
    var onJob=rows.filter(function(f){ return up(f.JobNo)===j && (f.PayType||"Regular")==="Regular"; });
    var mine=onJob.filter(function(f){ return String(f.ForemanEmail||"").toLowerCase()===em; });
    var use=mine.length?mine:onJob, names={}, reg=0, ot=0;
    use.forEach(function(f){ var h=parseFloat(f.Hours)||0; if(f.EmployeeName) names[String(f.EmployeeName).trim()]=1; if(yes(f.Overtime)) ot+=h; else reg+=h; });
    var list=Object.keys(names).sort();
    return {names:list,count:list.length,reg:r2(reg),ot:r2(ot),lines:use.length,own:!!mine.length};
  }
  /* a tech's service reports for one day (submitted by them) */
  async function serviceReports(t,date,email){
    var rows=await pull(t,SVC,"WorkDate,JobNo,JobName,PhaseCode,Technician,LaborHours,OvertimeHours,LineItems,SubmittedBy",dayFilter(date));
    var em=String(email||"").toLowerCase();
    return rows.filter(function(f){ return d10(f.WorkDate)===date && String(f.SubmittedBy||"").toLowerCase()===em; });
  }
  /* people this foreman has put on timecards lately, most-frequent first */
  async function recentCrew(t,email,days){
    var from=addDays(iso(new Date()),-(days||14));
    var rows;
    try{ rows=await pull(t,TC,"WorkDate,EmployeeName,ForemanEmail,JobNo","fields/ForemanEmail eq '"+String(email).replace(/'/g,"''")+"' and fields/WorkDate ge '"+from+"T00:00:00Z'"); }
    catch(e){ rows=(await pull(t,TC,"WorkDate,EmployeeName,ForemanEmail,JobNo","fields/WorkDate ge '"+from+"T00:00:00Z'")).filter(function(f){ return String(f.ForemanEmail||"").toLowerCase()===String(email).toLowerCase(); }); }
    var cnt={}, last={}, lastDay="";
    rows.forEach(function(f){ var n=String(f.EmployeeName||"").trim(); if(!n) return; cnt[n]=(cnt[n]||0)+1; var d=d10(f.WorkDate); if(d>lastDay) lastDay=d; });
    rows.forEach(function(f){ if(d10(f.WorkDate)===lastDay&&f.EmployeeName) last[String(f.EmployeeName).trim()]=1; });
    var names=Object.keys(cnt).sort(function(a,b){ return (last[b]?1:0)-(last[a]?1:0)||cnt[b]-cnt[a]||a.localeCompare(b); });
    return {names:names,lastDay:lastDay,lastCrew:Object.keys(last).sort()};
  }
  /* ----- Order Log ----- */
  async function orderLogId(t){
    if(ORDER_ID) return ORDER_ID;
    var r=await fetch(SITE+"/lists?$select=id,displayName&$top=999",{headers:H(t)}); var j=await r.json();
    var l=(j.value||[]).filter(function(x){ return String(x.displayName||"").toLowerCase()==="order log"; })[0];
    ORDER_ID=l?l.id:null; return ORDER_ID;
  }
  /* open lines for a job that are due by the given day (or have no date), plus anything that arrived that day */
  async function openOrders(t,jobNo,date){
    var id=await orderLogId(t); if(!id) return [];
    var j=jobOf(jobNo); if(!j) return [];
    var sel="Title,Vendor,JobNo,PONumber,ExpectedDate,QtyOrdered,QtyReceived,Status,DeliverTo,ReceivedDate,Notes,Urgency";
    var rows;
    try{ rows=await pull(t,id,sel,"fields/JobNo eq '"+j.replace(/'/g,"''")+"'"); }
    catch(e){ rows=[]; }
    var horizon=addDays(date,2);
    return rows.filter(function(f){
      if(up(f.JobNo)!==j) return false;
      var st=String(f.Status||"Ordered");
      if(st==="Received") return d10(f.ReceivedDate)===date;   /* show what was checked in today */
      if(st==="Cancelled"||st==="Canceled"||st==="Returned") return false;
      var e=d10(f.ExpectedDate); return !e || e<=horizon;
    }).map(function(f){
      return {id:f._id,item:String(f.Title||"").trim(),vendor:String(f.Vendor||"").trim(),po:String(f.PONumber||"").trim(),exp:d10(f.ExpectedDate),
        qo:parseFloat(f.QtyOrdered)||0,qr:parseFloat(f.QtyReceived)||0,st:String(f.Status||"Ordered"),to:String(f.DeliverTo||""),notes:String(f.Notes||""),urg:f.Urgency||"",rec:d10(f.ReceivedDate)};
    }).sort(function(a,b){ return (a.st==="Received")-(b.st==="Received")||(a.exp||"9").localeCompare(b.exp||"9")||a.item.localeCompare(b.item); });
  }
  async function receiveOrder(t,line,qty,who,date,where){
    var id=await orderLogId(t); if(!id) throw new Error("Order Log not found");
    var tot=r2((line.qr||0)+qty), full=tot>=(line.qo||0);
    var p=date.split("-"), stamp=(+p[1])+"/"+(+p[2])+"/"+p[0].slice(2)+" "+String(who||"").split("@")[0];
    var f={QtyReceived:tot,Status:full?"Received":"Partial",ReceivedDate:date+"T12:00:00Z",ReceivedBy:who,BinLocation:where||"JOBSITE",
      Notes:(line.notes?line.notes+" | ":"")+stamp+": received "+qty+" on site (daily log)"};
    if(full) f.Locked="Yes";
    var r=await fetch(SITE+"/lists/"+id+"/items/"+line.id+"/fields",{method:"PATCH",headers:Object.assign(H(t),{"Content-Type":"application/json"}),body:JSON.stringify(f)});
    if(!r.ok){ var tx=""; try{ tx=await r.text(); }catch(e){} throw new Error("HTTP "+r.status+" "+tx.slice(0,140)); }
    line.qr=tot; line.st=f.Status; line.rec=date; line.notes=f.Notes;
    return line;
  }
  window.VMPrefill={timecards:timecards,crewFor:crewFor,serviceReports:serviceReports,recentCrew:recentCrew,openOrders:openOrders,receiveOrder:receiveOrder,jobOf:jobOf,yes:yes,d10:d10};
})();
