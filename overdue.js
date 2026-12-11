/* Overdue responses (same rules as the connector's daily job, app/overdue.py):
   a submittal, RFI or change order sent more than 15 days ago with no answer. */
(function(){
  var DAYS=15, SUB_DONE=/^(A|MCN|RR|R|SS|RECORD COPY|NOT REQUIRED|NOT SENT)$/i, CO_DONE=/^(APPROVED|NOT ACCEPTED|VOID|REJECTED)$/i, RFI_DONE=/^(ANSWERED|CLOSED)$/i;
  function d(v){ var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(v||"")); return m?Date.UTC(+m[1],+m[2]-1,+m[3]):null; }
  function today(){ var t=new Date(); return Date.UTC(t.getFullYear(),t.getMonth(),t.getDate()); }
  function age(v){ var x=d(v); return x==null?null:Math.round((today()-x)/864e5); }
  function list(data){
    var out=[]; data=data||{};
    (data.submittals||[]).forEach(function(r){ var rs=!!r.resub, sent=rs?r.resub:r.sent, back=rs?r.returned2:r.returned, st=String((rs?r.status2:r.status)||"").trim(), a=age(sent);
      if(a!=null&&a>DAYS&&!back&&!SUB_DONE.test(st)) out.push({kind:"Submittal",log:"submittals",no:r.no||"",what:r.item||r.spec||"",sent:sent,days:a,ball:r.ball||"GC",resub:rs}); });
    (data.rfis||[]).forEach(function(r){ var a=age(r.sent); if(a!=null&&a>DAYS&&!r.recd&&!RFI_DONE.test(String(r.status||"").trim())) out.push({kind:"RFI",log:"rfis",no:r.no||"",what:r.subject||"",sent:r.sent,days:a,ball:"GC"}); });
    (data.cos||[]).forEach(function(r){ var a=age(r.sent); if(a!=null&&a>DAYS&&!r.approved&&!CO_DONE.test(String(r.status||"").trim())) out.push({kind:"Change order",log:"cos",no:r.no||"",what:r.desc||"",sent:r.sent,days:a,ball:"GC / owner"}); });
    return out.sort(function(a,b){ return b.days-a.days; });
  }
  function isLate(log,r){ var o=list((function(){ var x={}; x[log]=[r]; return x; })()); return o.length?o[0].days:0; }
  window.vmOverdue={DAYS:DAYS,list:list,late:isLate};
})();
