/* Vision Mechanical — shared clean report layout for emailed PDFs and in-portal viewers.
   Output is one line of HTML (the flows turn line breaks into <br>), inline styles only (Outlook / PDF safe).
   VMRep.doc({title, info:[[label,value],...], sections:[{h, rows:[[label,value],...]} | {h, html} | {h, text}],
              sign:{name, label, certified, img}, foot})
   A value may be a string, number, array (joined with ", ") or {html:"..."} for trusted markup. Empty values are skipped. */
(function(){
  var RED="#7f1d1d";
  function esc(x){ return String(x==null?"":x).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function empty(v){ return v==null||v===""||(Array.isArray(v)&&!v.length)||(v&&typeof v==="object"&&!Array.isArray(v)&&!v.html); }
  function val(v){
    if(v&&typeof v==="object"&&!Array.isArray(v)) return String(v.html||"").replace(/\r?\n/g," ");
    if(Array.isArray(v)) v=v.join(", ");
    if(v===true) v="Yes"; if(v===false) v="No";
    return esc(v).replace(/\r?\n/g,"<br>");
  }
  function nice(d){ var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(d||"")); return m?(+m[2])+"/"+(+m[3])+"/"+m[1]:(d||""); }
  function info(pairs){
    var p=(pairs||[]).filter(function(x){return !empty(x[1]);}); if(!p.length) return "";
    var cell=function(x){ return x?'<td style="padding:3px 14px 3px 0;color:#6b7280;font-size:11.5px;white-space:nowrap;vertical-align:top">'+esc(x[0])+'</td><td style="padding:3px 28px 3px 0;font-weight:700;font-size:13px;vertical-align:top">'+val(x[1])+'</td>':'<td></td><td></td>'; };
    var h='<table style="border-collapse:collapse;margin:0 0 14px">';
    for(var i=0;i<p.length;i+=2) h+='<tr>'+cell(p[i])+cell(p[i+1])+'</tr>';
    return h+'</table>';
  }
  function head(t){ return '<div style="margin:16px 0 6px;padding-bottom:3px;border-bottom:2px solid '+RED+';color:'+RED+';font-size:11.5px;font-weight:800;text-transform:uppercase;letter-spacing:.06em">'+esc(t)+'</div>'; }
  function rows(r){
    var p=(r||[]).filter(function(x){return !empty(x[1]);}); if(!p.length) return "";
    return '<table style="border-collapse:collapse;width:100%">'+p.map(function(x){
      return '<tr><td style="padding:5px 12px 5px 0;width:30%;color:#4b5563;font-size:12px;vertical-align:top;border-bottom:1px solid #f1f5f9">'+esc(x[0])+'</td><td style="padding:5px 0;font-size:13px;vertical-align:top;border-bottom:1px solid #f1f5f9">'+val(x[1])+'</td></tr>';
    }).join("")+'</table>';
  }
  /* table({cols:["Date",...], right:[5], rows:[[...],...], total:["Total","$1.00"]}) */
  function table(o){
    var th='padding:6px 8px;border-bottom:2px solid #111827;text-align:left;font-size:10.5px;text-transform:uppercase;letter-spacing:.04em;color:#374151',
        td='padding:6px 8px;border-bottom:1px solid #e5e7eb;vertical-align:top;font-size:12.5px', R=o.right||[];
    var h='<table style="border-collapse:collapse;width:100%"><tr>'+o.cols.map(function(c,i){return '<th style="'+th+(R.indexOf(i)>-1?';text-align:right':'')+'">'+esc(c)+'</th>';}).join("")+'</tr>';
    (o.rows||[]).forEach(function(r,k){ h+='<tr style="background:'+(k%2?'#fafafa':'#fff')+'">'+r.map(function(c,i){return '<td style="'+td+(R.indexOf(i)>-1?';text-align:right;white-space:nowrap':'')+'">'+val(c)+'</td>';}).join("")+'</tr>'; });
    if(o.total) h+='<tr><td colspan="'+(o.cols.length-1)+'" style="padding:8px;text-align:right;font-weight:800;border-top:2px solid #111827">'+esc(o.total[0])+'</td><td style="padding:8px;text-align:right;font-weight:800;border-top:2px solid #111827;white-space:nowrap">'+val(o.total[1])+'</td></tr>';
    return h+'</table>';
  }
  function doc(o){
    var h='<div style="font-family:Segoe UI,Arial,sans-serif;color:#111827;line-height:1.4">';
    h+='<div style="font-size:20px;font-weight:800;color:'+RED+';margin:2px 0 10px">'+esc(o.title||"Report")+'</div>';
    h+=info(o.info);
    (o.sections||[]).forEach(function(s){
      var body=s.html!=null?String(s.html).replace(/\r?\n/g," "):(s.text!=null?(empty(s.text)?"":'<div style="font-size:13px">'+val(s.text)+'</div>'):rows(s.rows));
      if(body) h+=head(s.h)+body;
    });
    var g=o.sign;
    if(g){
      h+='<table style="width:100%;margin-top:26px;border-collapse:collapse"><tr><td style="width:60%;padding-right:24px;vertical-align:bottom">'+
        (g.img?'<img src="'+esc(g.img)+'" style="max-height:60px;max-width:260px;display:block">':'')+
        '<div style="font-size:14px;font-weight:700;padding:2px 0;min-height:22px">'+esc(g.name||'')+'</div>'+
        '<div style="border-top:1px solid #111827;padding-top:3px;font-size:11px;color:#6b7280">'+esc(g.label||"Signed")+'</div></td>'+
        '<td style="vertical-align:bottom;font-size:11.5px;color:'+(g.certified===false?'#b91c1c':'#374151')+'">'+(g.certified==null?'':(g.certified?'&#10003; Certified true and accurate by signer':'Not certified'))+'</td></tr></table>';
    }
    if(o.foot) h+='<div style="margin-top:16px;font-size:10.5px;color:#9ca3af">'+esc(o.foot)+'</div>';
    return h+'</div>';
  }
  function photos(list,folderUrl){ /* list: [{thumb,url}] or [dataUrl] */
    var h='';
    if(folderUrl) h+='<div style="font-size:12.5px;margin-bottom:6px">'+(list.length?list.length+' photo'+(list.length===1?'':'s')+' &middot; ':'')+'<a href="'+esc(folderUrl)+'" style="color:#1d4ed8">Full size in SharePoint</a></div>';
    h+=(list||[]).map(function(p){ var src=typeof p==="string"?p:p.thumb, im='<img src="'+esc(src)+'" style="width:170px;margin:0 6px 6px 0;border:1px solid #d1d5db;border-radius:4px;vertical-align:top">'; return (p&&p.url)?'<a href="'+esc(p.url)+'">'+im+'</a>':im; }).join("");
    return h;
  }
  /* photos for the emailed PDF: sharp copies in the report, full size attached to the email (no SharePoint links) */
  function photoBlock(list,count){ count=count||list.length; if(!count) return "";
    return '<div style="font-size:12.5px;color:#4b5563;margin-bottom:6px">'+count+' photo'+(count===1?'':'s')+' attached to this email at full size.</div>'+
      list.slice(0,12).map(function(p){ var src=typeof p==="string"?p:p.thumb; return src?'<img src="'+esc(src)+'" style="width:300px;max-width:48%;margin:0 6px 6px 0;border:1px solid #d1d5db;border-radius:4px;vertical-align:top">':''; }).join("")+
      (list.length>12?'<div style="font-size:12px;color:#6b7280">+'+(list.length-12)+' more attached</div>':''); }
  function link(url,text){ return url?{html:'<a href="'+esc(url)+'" style="color:#1d4ed8">'+esc(text||"Open")+'</a>'}:""; }
  window.VMRep={doc:doc,table:table,rows:rows,photos:photos,photoBlock:photoBlock,link:link,esc:esc,nice:nice};
})();
/* Service daily report — shared by servicereport.html (new) and adminreview.html (corrections) */
(function(){ var R=window.VMRep;
  R.service=function(d){
    var lab=(d.labor||[]).map(function(r){return [r.tech||"",String(r.hrs||0),r.ot?"Overtime":"Regular"];});
    var mat=(d.materials||[]).map(function(r){return [r.qty||"",r.item||"",r.source||"",r.po||""];});
    var rf=(d.refrigerant||[]).map(function(r){return ["Refrigerant",(r.type||"")+" — "+(r.lbs||0)+" lbs"];}).concat((d.filters||[]).map(function(r){return ["Filters",(r.size||"")+" — qty "+(r.qty||"")];}));
    return R.doc({title:"Service Daily Report",
      info:[["Date",R.nice(d.date)],["Job no.",d.jobNo],["Customer / job",d.jobName],["Phase",d.phase],["Lead technician",d.tech],["Status",d.status]],
      sections:[
        {h:"Reason for call",text:d.reason},
        {h:"Work performed / issues",text:d.work},
        {h:"Labor",html:lab.length?R.table({cols:["Technician","Hours","Type"],right:[1],rows:lab})+'<div style="font-size:12.5px;margin-top:6px;text-align:right"><b>Regular:</b> '+(d.reg||0)+' hr &nbsp; <b>Overtime:</b> '+(d.ot||0)+' hr</div>':'<div style="font-size:12.5px;color:#6b7280">No labor entered</div>'},
        {h:"Materials",html:mat.length?R.table({cols:["Qty","Item","Source","PO"],rows:mat}):""},
        {h:"Refrigerant & filters",rows:rf},
        {h:"Equipment",rows:[["Manufacturer",d.mfr],["Model",d.model],["Serial",d.serial],["Belt",d.belt]]},
        {h:"Data plate",html:d.dataPlateImg?'<img src="'+R.esc(d.dataPlateImg)+'" style="width:340px;max-width:100%;border:1px solid #d1d5db;border-radius:4px">':""},
        {h:"Photos",html:R.photoBlock(d.photos||[],d.photoCount)}
      ],
      sign:{name:d.sig,label:"Technician signature"},
      foot:"Submitted "+(d.submitted||"")+(d.corrected?" \u00b7 Corrected "+d.corrected:"")+" \u00b7 dailylog.visionmech.net"});
  };
})();
