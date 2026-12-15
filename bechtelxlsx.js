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
  function Sheet(xml){ this.doc=new DOMParser().parseFromString(xml,"application/xml"); this.sd=this.doc.getElementsByTagName("sheetData")[0]; this.rows={}; this.cells={};
    var rs=this.sd.getElementsByTagName("row"); for(var i=0;i<rs.length;i++) this.rows[+rs[i].getAttribute("r")]=rs[i];
    var cs=this.sd.getElementsByTagName("c"); for(var j=0;j<cs.length;j++) this.cells[cs[j].getAttribute("r")]=cs[j]; }
  Sheet.prototype.row=function(r){ if(this.rows[r]) return this.rows[r]; var el=this.doc.createElementNS(NS,"row"); el.setAttribute("r",r);
    var after=null; Object.keys(this.rows).map(Number).sort(function(a,b){return a-b;}).some(function(k){ if(k>r){ after=k; return true; } return false; });
    this.sd.insertBefore(el,after?this.rows[after]:null); this.rows[r]=el; return el; };
  Sheet.prototype.cell=function(ref){ if(this.cells[ref]) return this.cells[ref]; var m=/^([A-Z]+)(\d+)$/.exec(ref), r=+m[2], c=colNum(m[1]), row=this.row(r), cs=row.getElementsByTagName("c"), before=null;
    for(var i=0;i<cs.length;i++){ var cr=cs[i].getAttribute("r"); if(cr===ref) return cs[i]; if(colNum(/^[A-Z]+/.exec(cr)[0])>c&&!before) before=cs[i]; }
    var el=this.doc.createElementNS(NS,"c"); el.setAttribute("r",ref); row.insertBefore(el,before); this.cells[ref]=el; return el; };
  Sheet.prototype.set=function(ref,v){ var c=this.cell(ref); while(c.firstChild) c.removeChild(c.firstChild); c.removeAttribute("t");
    if(v===null||v===undefined||v==="") return;
    if(typeof v==="number"&&isFinite(v)){ var e=this.doc.createElementNS(NS,"v"); e.textContent=String(Math.round(v*10000)/10000); c.appendChild(e); return; }
    c.setAttribute("t","inlineStr"); var is=this.doc.createElementNS(NS,"is"), t=this.doc.createElementNS(NS,"t"); t.setAttribute("xml:space","preserve"); t.textContent=String(v); is.appendChild(t); c.appendChild(is); };
  Sheet.prototype.xml=function(){ return new XMLSerializer().serializeToString(this.doc); };

  /* ---------- a small formula engine (IF / SUM / SUMIF / VLOOKUP, + - * / & and comparisons) ----------
     Excel shows the values saved in the file until editing is enabled (Protected View), so we work out every
     formula's value here and save it — the file is right the moment it opens. Excel recalculates again on edit. */
  function ERR(c){ this.c=c; } ERR.prototype.toString=function(){ return this.c; };
  var NA=new ERR("#N/A"), NAME=new ERR("#NAME?"), VAL=new ERR("#VALUE!"), DIV0=new ERR("#DIV/0!");
  function tokenize(f){ var t=[], i=0, re;
    while(i<f.length){ var ch=f[i];
      if(ch===" "){ i++; continue; }
      if(ch==='"'){ var j=i+1, str=""; while(j<f.length){ if(f[j]==='"'){ if(f[j+1]==='"'){ str+='"'; j+=2; continue; } break; } str+=f[j]; j++; } t.push({k:"s",v:str}); i=j+1; continue; }
      re=/^(?:'((?:[^']|'')+)'|([A-Za-z_][A-Za-z0-9_. ]*?))!(\$?[A-Z]{1,3}\$?\d+)(?::(\$?[A-Z]{1,3}\$?\d+))?/.exec(f.slice(i));
      if(re){ t.push({k:"r",sh:(re[1]||re[2]).replace(/''/g,"'"),a:re[3],b:re[4]||null,raw:re[0]}); i+=re[0].length; continue; }
      re=/^(\$?[A-Z]{1,3}\$?\d+)(?::(\$?[A-Z]{1,3}\$?\d+))?(?![A-Za-z0-9_(])/.exec(f.slice(i));
      if(re){ t.push({k:"r",sh:null,a:re[1],b:re[2]||null}); i+=re[0].length; continue; }
      re=/^\d+(\.\d+)?([eE][+-]?\d+)?/.exec(f.slice(i)); if(re){ t.push({k:"n",v:parseFloat(re[0])}); i+=re[0].length; continue; }
      re=/^(TRUE|FALSE)(?![A-Za-z0-9_(])/.exec(f.slice(i)); if(re){ t.push({k:"b",v:re[1]==="TRUE"}); i+=re[0].length; continue; }
      re=/^[A-Za-z_][A-Za-z0-9_.]*/.exec(f.slice(i)); if(re){ var nm=re[0]; i+=nm.length; if(f[i]==="(") { t.push({k:"f",v:nm.toUpperCase()}); i++; } else t.push({k:"name",v:nm}); continue; }
      re=/^(<>|<=|>=|[-+*\/&=<>(),^%])/.exec(f.slice(i)); if(re){ t.push({k:"o",v:re[1]}); i+=re[1].length; continue; }
      throw new Error("bad formula char "+ch+" in "+f); }
    return t; }
  function shiftRef(a,dr,dc){ var m=/^(\$?)([A-Z]{1,3})(\$?)(\d+)$/.exec(a); var c=m[1]?m[2]:colName(colNum(m[2])+dc), r=m[3]?m[4]:String(+m[4]+dr); return m[1]+c+m[3]+r; }
  function shiftFormula(f,dr,dc){ return tokenize(f).map(function(x){
      if(x.k==="s") return '"'+x.v.replace(/"/g,'""')+'"'; if(x.k==="n") return String(x.v); if(x.k==="b") return x.v?"TRUE":"FALSE";
      if(x.k==="f") return x.v+"("; if(x.k==="name"||x.k==="o") return x.v;
      var pre=x.sh!=null?("'"+x.sh.replace(/'/g,"''")+"'!"):""; return pre+shiftRef(x.a,dr,dc)+(x.b?":"+shiftRef(x.b,dr,dc):""); }).join(""); }
  function Engine(sheets,names,sst){ this.S=sheets; this.names=names; this.sst=sst; this.memo={}; this.busy={}; this.F={};
    var self=this;
    Object.keys(sheets).forEach(function(nm){ var sh=sheets[nm], master={}, F=self.F[nm]={};
      Object.keys(sh.cells).forEach(function(ref){ var c=sh.cells[ref], f=c.getElementsByTagName("f")[0]; if(!f) return;
        if(f.getAttribute("t")==="shared"&&f.textContent) master[f.getAttribute("si")]={ref:ref,f:f.textContent}; });
      Object.keys(sh.cells).forEach(function(ref){ var c=sh.cells[ref], f=c.getElementsByTagName("f")[0]; if(!f) return;
        if(f.textContent) F[ref]=f.textContent;
        else if(f.getAttribute("t")==="shared"){ var ms=master[f.getAttribute("si")]; if(!ms) return; var a=/^([A-Z]+)(\d+)$/.exec(ref), b=/^([A-Z]+)(\d+)$/.exec(ms.ref);
          F[ref]=shiftFormula(ms.f,+a[2]-+b[2],colNum(a[1])-colNum(b[1])); } }); }); }
  Engine.prototype.raw=function(sh,ref){ var c=this.S[sh].cells[ref]; if(!c) return null; var t=c.getAttribute("t");
    if(t==="inlineStr"){ var is=c.getElementsByTagName("t")[0]; return is?is.textContent:""; }
    var v=c.getElementsByTagName("v")[0]; if(!v) return null; var x=v.textContent;
    if(t==="s") return this.sst[+x]; if(t==="str") return x; if(t==="b") return x==="1"; if(t==="e") return new ERR(x); return x===""?null:parseFloat(x); };
  Engine.prototype.val=function(sh,ref){ ref=ref.replace(/\$/g,""); var key=sh+"!"+ref;
    if(key in this.memo) return this.memo[key];
    var f=this.F[sh]&&this.F[sh][ref]; if(!f) return this.raw(sh,ref);
    if(this.busy[key]) return this.raw(sh,ref); this.busy[key]=1;
    var v; try{ v=this.evalStr(f,sh); }catch(e){ v=VAL; }
    if(Array.isArray(v)) v=v[0]&&v[0][0]; if(v&&v.k==="range") v=null;
    delete this.busy[key]; this.memo[key]=v; return v; };
  Engine.prototype.evalStr=function(f,sh){ var t=tokenize(f), p=0, self=this;
    function peek(){ return t[p]; } function eat(){ return t[p++]; }
    function cmpLvl(){ var a=cat(); while(peek()&&peek().k==="o"&&/^(=|<>|<|>|<=|>=)$/.test(peek().v)){ var o=eat().v, b=cat(); a=compare(sc(a),sc(b),o); } return a; }
    function cat(){ var a=add(); while(peek()&&peek().k==="o"&&peek().v==="&"){ eat(); var b=add(); a=sc(a); b=sc(b); if(a instanceof ERR) return a; if(b instanceof ERR) return b; a=str(a)+str(b); } return a; }
    function add(){ var a=mul(); while(peek()&&peek().k==="o"&&(peek().v==="+"||peek().v==="-")){ var o=eat().v, b=mul(); a=arith(a,b,o); } return a; }
    function mul(){ var a=unary(); while(peek()&&peek().k==="o"&&(peek().v==="*"||peek().v==="/")){ var o=eat().v, b=unary(); a=arith(a,b,o); } return a; }
    function unary(){ if(peek()&&peek().k==="o"&&peek().v==="-"){ eat(); return arith(0,unary(),"-"); } if(peek()&&peek().k==="o"&&peek().v==="+"){ eat(); return unary(); } return prim(); }
    function prim(){ var x=eat(); if(!x) throw new Error("end");
      if(x.k==="n"||x.k==="s"||x.k==="b") return x.v;
      if(x.k==="name") return NAME;
      if(x.k==="o"&&x.v==="("){ var v=cmpLvl(); eat(); return v; }
      if(x.k==="r") return {k:"range",sh:x.sh||sh,a:x.a.replace(/\$/g,""),b:(x.b||x.a).replace(/\$/g,""),single:!x.b};
      if(x.k==="f"){ var args=[]; if(!(peek().k==="o"&&peek().v===")")){ args.push(cmpLvl()); while(peek().k==="o"&&peek().v===","){ eat(); args.push(cmpLvl()); } } eat(); return call(x.v,args); }
      throw new Error("unexpected "+JSON.stringify(x)); }
    function cellsOf(rg){ var a=/^([A-Z]+)(\d+)$/.exec(rg.a), b=/^([A-Z]+)(\d+)$/.exec(rg.b), out=[];
      for(var r=+a[2];r<=+b[2];r++){ var row=[]; for(var c=colNum(a[1]);c<=colNum(b[1]);c++) row.push(colName(c)+r); out.push(row); } return out; }
    function sc(v){ if(v&&v.k==="range") return self.val(v.sh,v.a); return v; }
    function num(v){ v=sc(v); if(v instanceof ERR) return v; if(v==null||v==="") return 0; if(typeof v==="boolean") return v?1:0; if(typeof v==="number") return v; var n=parseFloat(v); return isNaN(n)?VAL:n; }
    function str(v){ if(v==null) return ""; if(typeof v==="boolean") return v?"TRUE":"FALSE"; if(typeof v==="number") return String(Math.round(v*1e10)/1e10); return String(v); }
    function arith(a,b,o){ a=num(a); b=num(b); if(a instanceof ERR) return a; if(b instanceof ERR) return b; if(o==="+") return a+b; if(o==="-") return a-b; if(o==="*") return a*b; if(b===0) return DIV0; return a/b; }
    function compare(a,b,o){ if(a instanceof ERR) return a; if(b instanceof ERR) return b; if(a==null) a=(typeof b==="string")?"":0; if(b==null) b=(typeof a==="string")?"":0;
      var x=a,y=b; if(typeof x==="string"&&typeof y==="string"){ x=x.toLowerCase(); y=y.toLowerCase(); } else if(typeof x!==typeof y){ var rk=function(v){ return typeof v==="number"?0:typeof v==="string"?1:2; }; x=rk(a); y=rk(b); }
      switch(o){ case "=": return x===y; case "<>": return x!==y; case "<": return x<y; case ">": return x>y; case "<=": return x<=y; case ">=": return x>=y; } }
    function wild(crit){ var esc2=String(crit).replace(/[.+^${}()|[\]\\]/g,"\\$&").replace(/~\*/g,"\u0001").replace(/~\?/g,"\u0002").replace(/\*/g,".*").replace(/\?/g,".").replace(/\u0001/g,"\\*").replace(/\u0002/g,"\\?"); return new RegExp("^"+esc2+"$","i"); }
    function matcher(crit){ crit=sc(crit); if(crit instanceof ERR) return function(){ return false; };
      if(typeof crit==="number") return function(v){ return typeof v==="number"&&v===crit; };
      var m=/^(<>|<=|>=|=|<|>)(.*)$/.exec(String(crit));
      if(m){ var rhs=m[2], n=parseFloat(rhs); if(rhs!==""&&!isNaN(n)) return function(v){ return typeof v==="number"&&compare(v,n,m[1]); }; var rx=wild(rhs); return function(v){ var s2=v==null?"":String(v); var hit=rx.test(s2); return m[1]==="<>"?!hit:m[1]==="="?hit:compare(s2,rhs,m[1]); }; }
      var rx2=wild(crit); return function(v){ return typeof v==="string"&&rx2.test(v); }; }
    function call(fn,a){
      if(fn==="IF"){ var c=sc(a[0]); if(c instanceof ERR) return c; var tr=(typeof c==="string")?c!=="":!!num(c); return tr?(a.length>1?sc(a[1]):true):(a.length>2?sc(a[2]):false); }
      if(fn==="SUM"){ var s=0; for(var i=0;i<a.length;i++){ var x=a[i];
          if(x&&x.k==="range"){ var cs=cellsOf(x); for(var r=0;r<cs.length;r++) for(var c2=0;c2<cs[r].length;c2++){ var v=self.val(x.sh,cs[r][c2]); if(v instanceof ERR) return v; if(typeof v==="number") s+=v; } }
          else { var n=num(x); if(n instanceof ERR) return n; s+=n; } } return s; }
      if(fn==="SUMIF"){ var rg=cellsOf(a[0]), sr=a.length>2?cellsOf(a[2]):rg, mt=matcher(a[1]), tot=0;
        for(var r2=0;r2<rg.length;r2++) for(var c3=0;c3<rg[r2].length;c3++){ if(mt(self.val(a[0].sh,rg[r2][c3]))){ var vv=self.val((a.length>2?a[2]:a[0]).sh,sr[r2][c3]); if(typeof vv==="number") tot+=vv; } } return tot; }
      if(fn==="VLOOKUP"){ var key=sc(a[0]); if(key instanceof ERR) return key; var tb=cellsOf(a[1]), col=num(a[2]); if(col instanceof ERR) return col;
        var exact=a.length>3?!num(sc(a[3])):false;
        for(var r3=0;r3<tb.length;r3++){ var v3=self.val(a[1].sh,tb[r3][0]); if(v3 instanceof ERR) continue;
          var eq=(typeof key==="string"&&typeof v3==="string")?key.toLowerCase()===v3.toLowerCase():key===v3;
          if(eq) { var out=self.val(a[1].sh,tb[r3][col-1]); return out==null?0:out; } }
        return NA; }
      return NAME; }
    var v=cmpLvl(); return sc(v); };
  function writeCached(sheet,ref,v){ var c=sheet.cells[ref]; if(!c) return; var vs=c.getElementsByTagName("v"); while(vs.length) c.removeChild(vs[0]);
    var e=sheet.doc.createElementNS(NS,"v");
    if(v instanceof ERR){ c.setAttribute("t","e"); e.textContent=v.c; }
    else if(typeof v==="number"){ c.removeAttribute("t"); e.textContent=String(isFinite(v)?Math.round(v*1e9)/1e9:0); }
    else if(typeof v==="boolean"){ c.setAttribute("t","b"); e.textContent=v?"1":"0"; }
    else if(v==null){ c.removeAttribute("t"); e.textContent="0"; }
    else { c.setAttribute("t","str"); e.textContent=String(v); }
    c.appendChild(e); }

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
    /* the workbook has 11 rental slots: fill them with the rentals used on THIS invoice first */
    var qOf=function(r){ return +((I.rent||{})[r.n])||0; }, usedR=R.rentals.filter(function(r){ return qOf(r)>0; });
    var rents=usedR.concat(R.rentals.filter(function(r){ return !(qOf(r)>0); })).slice(0,11);
    if(usedR.length>11) warn.push("This invoice uses "+usedR.length+" rental items but the workbook only has 11 rental lines. Left off the workbook: "+usedR.slice(11).map(function(r){return r.n;}).join(", ")+" (they are still on the invoice).");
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

    /* work out every formula so the file shows the right numbers even before Excel recalculates */
    var sstXml=zip.file("xl/sharedStrings.xml")?await zip.file("xl/sharedStrings.xml").async("string"):"", sst=[];
    if(sstXml){ var sd=new DOMParser().parseFromString(sstXml,"application/xml"), si=sd.getElementsByTagName("si"); for(var q2=0;q2<si.length;q2++){ var ts=si[q2].getElementsByTagName("t"), txt=""; for(var q3=0;q3<ts.length;q3++){ var par=ts[q3].parentNode; if(par.localName==="rPh") continue; txt+=ts[q3].textContent; } sst.push(txt); } }
    var byName={"Invoice":sh.inv,"Vision Worksheet":sh.ws,"Bechtel Accounting":sh.acc,"Employee Wage Rates":sh.rates}, eng=new Engine(byName,{},sst), skipped=0;
    Object.keys(byName).forEach(function(nm){ Object.keys(eng.F[nm]).forEach(function(ref){ if(/\b(dflt|vital|data)\d/.test(eng.F[nm][ref])){ skipped++; return; } writeCached(byName[nm],ref,eng.val(nm,ref)); }); });
    o.engine=eng;
    for(var k4 in SHEET) zip.file(SHEET[k4],sh[k4].xml());
    /* make Excel recalculate everything when it opens */
    var wb=await zip.file("xl/workbook.xml").async("string");
    wb=wb.replace(/<calcPr([^>]*?)\/>/,function(m,a){ return "<calcPr"+a.replace(/\s*fullCalcOnLoad="[^"]*"/,"")+' fullCalcOnLoad="1"/>'; });
    zip.file("xl/workbook.xml",wb);
    var blob=await zip.generateAsync({type:"blob",compression:"DEFLATE",mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
    var xt=eng.val("Invoice","L51");
    if(typeof xt==="number"&&Math.abs(xt-t.total)>0.02) warn.push("The workbook total ("+xt.toFixed(2)+") doesn't match the portal total ("+t.total.toFixed(2)+") — tell Kegan.");
    return {blob:blob,warn:warn,total:t.total,xlTotal:xt};
  }
  return {build:build};
})();
