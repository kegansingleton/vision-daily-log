/* Bechtel billing → the real Excel workbook (Invoice / Vision Worksheet / Bechtel Accounting / Employee Wage Rates).
   Opens bechtel-billing-template.xlsx (Kegan's workbook, untouched) and only fills the input cells, so every format,
   formula, shape and print setting stays exactly as it is. Excel recalculates when the file opens. */
var VMXLSX=(function(){
  var NS="http://schemas.openxmlformats.org/spreadsheetml/2006/main";
  var SHEET={inv:"xl/worksheets/sheet1.xml",ws:"xl/worksheets/sheet2.xml",acc:"xl/worksheets/sheet3.xml",rates:"xl/worksheets/sheet4.xml"};
  function loadJSZip(){ if(window.JSZip) return Promise.resolve(); return new Promise(function(ok,bad){ var s=document.createElement("script"); s.src="https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"; s.onload=ok; s.onerror=function(){ bad(new Error("Couldn't load the Excel helper — check your connection.")); }; document.head.appendChild(s); }); }
  function colNum(c){ var n=0; for(var i=0;i<c.length;i++) n=n*26+(c.charCodeAt(i)-64); return n; }
  function colName(n){ var s=""; while(n>0){ var m=(n-1)%26; s=String.fromCharCode(65+m)+s; n=Math.floor((n-1)/26); } return s; }
  function serial(iso){ var p=String(iso||"").slice(0,10).split("-"); if(p.length<3) return null; return Math.round((Date.UTC(+p[0],+p[1]-1,+p[2])-Date.UTC(1899,11,30))/86400000); }
  function Sheet(xml){ this.doc=new DOMParser().parseFromString(xml,"application/xml"); this.sd=this.doc.getElementsByTagName("sheetData")[0]; this.rows={};
    var rs=this.sd.getElementsByTagName("row"); for(var i=0;i<rs.length;i++) this.rows[+rs[i].getAttribute("r")]=rs[i]; }
  Sheet.prototype.row=function(r){ if(this.rows[r]) return this.rows[r]; var el=this.doc.createElementNS(NS,"row"); el.setAttribute("r",r);
    var after=null; Object.keys(this.rows).map(Number).sort(function(a,b){return a-b;}).some(function(k){ if(k>r){ after=k; return true; } return false; });
    this.sd.insertBefore(el,after?this.rows[after]:null); this.rows[r]=el; return el; };
  Sheet.prototype.cell=function(ref){ var m=/^([A-Z]+)(\d+)$/.exec(ref), r=+m[2], c=colNum(m[1]), row=this.row(r), cs=row.getElementsByTagName("c"), before=null;
    for(var i=0;i<cs.length;i++){ var cr=cs[i].getAttribute("r"); if(cr===ref) return cs[i]; if(colNum(/^[A-Z]+/.exec(cr)[0])>c&&!before) before=cs[i]; }
    var el=this.doc.createElementNS(NS,"c"); el.setAttribute("r",ref); row.insertBefore(el,before); return el; };
  Sheet.prototype.set=function(ref,v){ var c=this.cell(ref); while(c.firstChild) c.removeChild(c.firstChild); c.removeAttribute("t");
    if(v===null||v===undefined||v==="") return;
    if(typeof v==="number"&&isFinite(v)){ var e=this.doc.createElementNS(NS,"v"); e.textContent=String(Math.round(v*10000)/10000); c.appendChild(e); return; }
    c.setAttribute("t","inlineStr"); var is=this.doc.createElementNS(NS,"is"), t=this.doc.createElementNS(NS,"t"); t.setAttribute("xml:space","preserve"); t.textContent=String(v); is.appendChild(t); c.appendChild(is); };
  Sheet.prototype.xml=function(){ return new XMLSerializer().serializeToString(this.doc); };

  /* where each billing class goes on Employee Wage Rates (column G/H) — same rows the template's formulas read */
  function classRows(R){ var used={}, out={}, spare=[24,25,27,28], plumb=[29,30,31];
    R.classes.forEach(function(c){ var row=null; if(c.slot>=0&&c.slot<=20) row=2+c.slot; else if(c.slot===21) row=26; else if(c.slot===22) row=23; if(row&&!used[row]){ used[row]=1; out[c.n]=row; } });
    R.classes.forEach(function(c){ if(out[c.n]) return; var pool=c.slot<0?plumb.concat(spare):spare.concat(plumb); var row=pool.filter(function(x){return !used[x];})[0]; if(row){ used[row]=1; out[c.n]=row; } });
    return out; }

  async function build(I,o){ /* o: {S,rates,calc,dates,days} from the billing page */
    var R=o.rates(I), t=o.calc(I), warn=[];
    if(o.days!==28) throw new Error("The Excel workbook is built for 28-day periods.");
    await loadJSZip();
    var buf=await fetch("/bechtel-billing-template.xlsx",{cache:"no-cache"}).then(function(r){ if(!r.ok) throw new Error("Template missing on the site ("+r.status+")."); return r.arrayBuffer(); });
    var zip=await JSZip.loadAsync(buf), sh={};
    for(var k in SHEET) sh[k]=new Sheet(await zip.file(SHEET[k]).async("string"));
    var rt=sh.rates, ws=sh.ws, inv=sh.inv;

    /* Employee Wage Rates: classes + rates, rentals, percentages */
    var crow=classRows(R);
    for(var g=2;g<=31;g++){ rt.set("G"+g,"N/A"); rt.set("H"+g,0); }
    R.classes.forEach(function(c){ var r=crow[c.n]; if(!r){ warn.push("No room in the workbook for class "+c.n); return; } rt.set("G"+r,c.n); rt.set("H"+r,+c.rate||0); });
    var rents=R.rentals.slice(0,11); if(R.rentals.length>11) warn.push("Only the first 11 rental items fit the workbook.");
    for(var j=0;j<11;j++){ var rr=rents[j]; rt.set("J"+(2+j),rr?rr.n:""); rt.set("K"+(2+j),rr?(+rr.cost||0):null); }
    rt.set("K14",(+R.pct.sub||0)/100); rt.set("K15",(+R.pct.mat||0)/100); rt.set("K16",(+R.pct.tax||0)/100);
    /* people list (name / name OT / name DT → class) — only who is on this invoice, 30 rows max */
    var names=[], nameCls={};
    (I.was||[]).forEach(function(w){ (w.rows||[]).forEach(function(r){ var c=R.classes.filter(function(x){return x.n===r.cls;})[0], kind=c?c.kind:"ST";
      var nm=String(r.emp||"").trim()+(kind==="OT"?" OT":kind==="DT"?" DT":""); if(!nameCls[nm]){ nameCls[nm]=r.cls; names.push(nm); } }); });
    if(names.length>30) warn.push("More than 30 person/OT/DT combinations — only 30 fit the workbook's lookup table.");
    for(var p=1;p<=31;p++){ var nm2=names[p-1]; rt.set("A"+p,nm2||"N/A"); rt.set("D"+p,nm2?nameCls[nm2]:"N/A"); }

    /* Vision Worksheet header */
    ws.set("B2",String(I.no||"")); ws.set("A3",serial(I.start)); ws.set("B4",isNaN(+I.payApp)?String(I.payApp||""):+I.payApp); ws.set("B5",serial(I.date));
    /* rental quantities (same order as J2:J12) */
    for(var q=0;q<11;q++){ var it=rents[q]; ws.set("AN"+(12+q),it?(+((I.rent||{})[it.n])||0):0); }
    /* WA blocks: 40 of them, 42 rows apart */
    var was=I.was||[]; if(was.length>40) warn.push("Only the first 40 WAs fit the workbook.");
    was.slice(0,40).forEach(function(w,wi){ var b=7+42*wi;
      ws.set("A"+b,isNaN(+w.wa)||String(w.wa).trim()===""?String(w.wa||""):+w.wa); ws.set("B"+b,String(w.ref||""));
      var rows=w.rows||[]; if(rows.length>21) warn.push("WA "+(w.wa||"")+" has "+rows.length+" rows — only 21 fit.");
      for(var i=0;i<21;i++){ var r=rows[i], R1=b+1+i;
        if(!r){ ws.set("C"+R1,"N/A"); for(var d=0;d<28;d++) ws.set(colName(5+d)+R1,null); continue; }
        var c=R.classes.filter(function(x){return x.n===r.cls;})[0], kind=c?c.kind:"ST";
        ws.set("C"+R1,String(r.emp||"").trim()+(kind==="OT"?" OT":kind==="DT"?" DT":""));
        for(var d2=0;d2<28;d2++){ var h=+((r.h||[])[d2])||0; ws.set(colName(5+d2)+R1,h?h:null); } }
      /* material / freight POs: 4 of each, per day */
      var groups={}, keys=[]; (w.mats||[]).forEach(function(x){ var kk=(x.kind==="Freight"?"F":"M")+"|"+(x.po||"")+"|"+(x.vendor||""); if(!groups[kk]){ groups[kk]={po:x.po,vendor:x.vendor,d:new Array(28).fill(0)}; keys.push(kk); } groups[kk].d[+x.day||0]+=+String(x.amt).replace(/[$,\s]/g,"")||0; });
      var M=keys.filter(function(k2){return k2[0]==="M";}).map(function(k2){return groups[k2];}), F=keys.filter(function(k2){return k2[0]==="F";}).map(function(k2){return groups[k2];});
      if(M.length>4||F.length>4) warn.push("WA "+(w.wa||"")+": more than 4 material or freight POs — the extras were added into the 4th line.");
      var fold=function(list){ if(list.length<=4) return list; var keep=list.slice(0,4); list.slice(4).forEach(function(x){ x.d.forEach(function(v,i){ keep[3].d[i]+=v; }); keep[3].po=(keep[3].po||"")+" +"; }); return keep; };
      M=fold(M); F=fold(F);
      for(var k3=0;k3<4;k3++){ [[M[k3],b+24+2*k3],[F[k3],b+25+2*k3]].forEach(function(pr){ var x=pr[0], row=pr[1];
        ws.set("B"+row,x?String((x.po||"")+(x.vendor?" "+x.vendor:"")).trim():null);
        for(var d3=0;d3<28;d3++) ws.set(colName(5+d3)+row,x&&x.d[d3]?Math.round(x.d[d3]*100)/100:null); }); }
      /* lower-tier subs: 5 lines, amount in AH */
      var subs=w.subs||[]; if(subs.length>5) warn.push("WA "+(w.wa||"")+": more than 5 sub POs — extras added into the 5th line.");
      for(var s=0;s<5;s++){ var row2=b+35+s, sx=subs[s], amt=sx?+String(sx.amt).replace(/[$,\s]/g,"")||0:0;
        if(s===4) subs.slice(5).forEach(function(y){ amt+=+String(y.amt).replace(/[$,\s]/g,"")||0; });
        ws.set("B"+row2,sx?String((sx.po||"")+(sx.vendor?" "+sx.vendor:"")).trim():null); ws.set("AH"+row2,sx?amt:null); } });

    /* Invoice header boxes */
    var H=I.hdr||{};
    inv.set("E12",(H.name||"")+(H.name2?"       "+H.name2:"")); inv.set("E13",H.addr||""); inv.set("E14",H.city||""); inv.set("G14",H.state||""); inv.set("I14",H.zip||""); inv.set("E15",H.attn||"");
    inv.set("L13",H.jobNo||""); inv.set("L14",H.po||""); inv.set("L15",H.jobName||""); inv.set("E17",H.l1||""); inv.set("E18",H.l2||""); inv.set("E19",H.l3||"");

    for(var k4 in SHEET) zip.file(SHEET[k4],sh[k4].xml());
    /* make Excel recalculate everything when it opens */
    var wb=await zip.file("xl/workbook.xml").async("string");
    wb=wb.replace(/<calcPr([^>]*?)\/>/,function(m,a){ return "<calcPr"+a.replace(/\s*fullCalcOnLoad="[^"]*"/,"")+' fullCalcOnLoad="1"/>'; });
    zip.file("xl/workbook.xml",wb);
    var blob=await zip.generateAsync({type:"blob",compression:"DEFLATE",mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
    return {blob:blob,warn:warn,total:t.total};
  }
  return {build:build};
})();
