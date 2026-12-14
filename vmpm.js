/* ===== Vision portal — shared helpers for forms that hand work to the PM (v72) =====
   VMPM.pmFor(ctx, job)        -> {name, email} of the job's PM (Jobs list PMName -> Employees email), Kegan if none.
   VMPM.action(ctx, o)         -> creates one Action Item (shows on the PM's My Tasks). o.to = {name,email} sends it to someone else.
   VMPM.stuart(ctx)            -> {name, email} for Stuart Snow (material returns, checkouts & inspections go to him).
   VMPM.tracker(ctx, job)      -> {id, data} of the job's PM Job Tracker item (equipment register, logs), or null.
   VMPM.saveTracker(ctx, t, note) -> writes the tracker back, with a dated entry in its change history.
   Everything is best-effort: a form is already filed before these run, so a failure here never loses the entry. */
(function(){
var JOBS="836523ba-cd20-4736-98ce-5716668b8973", ACTIONS="25279cba-004d-4b8c-8356-4b32f24d9cc8",
    TRACKER="f9d9d198-7f52-4dae-9d48-2882a9ed3e8e", FALLBACK={name:"Kegan Singleton",email:"kegan.singleton@visionmech.net"};
function jobNo(s){ return String(s||"").trim().split(/\s+/)[0].toUpperCase(); }
function jobName(s){ var t=String(s||"").trim(), i=t.indexOf(" "); return i<0?"":t.slice(i+1).trim(); }
function q(s){ return String(s).replace(/'/g,"''"); }
async function pmFor(ctx,job){
  var jn=jobNo(job); if(!jn) return FALLBACK;
  try{ var rows=await ctx.pullAll(JOBS,"Title,PMName","fields/Title eq '"+q(jn)+"'");
    var pm=rows.filter(function(r){ return String(r.Title||"").trim().toUpperCase()===jn; })[0];
    var name=pm&&String(pm.PMName||"").trim(); if(!name) return FALLBACK;
    var em=""; (ctx.emps||[]).forEach(function(e){ if(String(e.EmployeeName||"").trim().toLowerCase()===name.toLowerCase()) em=e._email||""; });
    return em?{name:name,email:em}:FALLBACK;
  }catch(e){ return FALLBACK; }
}
function person(ctx,name,email){ var em=""; (ctx.emps||[]).forEach(function(e){ if(String(e.EmployeeName||"").trim().toLowerCase()===String(name).toLowerCase()) em=e._email||""; });
  return {name:name,email:em||email}; }
var STUART=["Stuart Snow","ssnow@visionmech.net"];
async function action(ctx,o){
  var pm=o.to||await pmFor(ctx,o.job);
  var due=o.due||VMForm.addDays(VMForm.today(),2);
  var f={Title:String(o.title||"").slice(0,250),JobNo:jobNo(o.job),JobName:jobName(o.job)||jobNo(o.job),AssignedTo:pm.email,AssignedToName:pm.name,
    DueDate:String(due).slice(0,10)+"T12:00:00Z",Priority:o.priority||"Medium",Status:"Open",Details:o.details||"",
    CreatedByEmail:ctx.loginEmail,CreatedByName:ctx.myName||ctx.loginEmail};
  await ctx.gx("POST",ctx.GRAPH+ACTIONS+"/items",{fields:f});
  return pm;
}
async function tracker(ctx,job){
  var jn=jobNo(job); if(!jn) return null;
  var rows=await ctx.pullAll(TRACKER,"JobNo,Data","fields/JobNo eq '"+q(jn)+"'");
  var r=rows.filter(function(x){ return String(x.JobNo||"").trim().toUpperCase()===jn; })[0]; if(!r) return null;
  var d={}; try{ d=JSON.parse(r.Data||"{}"); }catch(e){}
  return {id:r._id,data:d};
}
async function saveTracker(ctx,t,note){
  var d=t.data; d.changed=d.changed||[];
  if(note) d.changed.push({at:new Date().toISOString(),by:ctx.myName||ctx.loginEmail,what:note});
  await ctx.gx("PATCH",ctx.GRAPH+TRACKER+"/items/"+t.id+"/fields",{Data:JSON.stringify(d),EditedBy:ctx.myName||ctx.loginEmail,EditedAt:new Date().toISOString()});
}
window.VMPM={pmFor:pmFor,action:action,person:person,stuart:function(ctx){ return person(ctx,STUART[0],STUART[1]); },tracker:tracker,saveTracker:saveTracker,jobNo:jobNo,jobName:jobName};
})();
