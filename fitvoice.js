/* Vision fitting talk-in: turns "3 12x12 elbows, 6 inch throats, transition 24 long 18x12 to 14x12" into ticket fittings.
   Runs in the browser: no AI service, no cost, works offline. Needs fitedit.js (FT, defaults, connDefaults, suggestGauge).
   RULE: never guess silently. Every reading returns
     missing[]  sizes nobody said (blocks adding),
     check[]    readings that could be wrong (person must look),
     assumed[]  standard values filled in,
     unused[]   words with numbers that were heard but not used. */
var FV=(function(){
  var ONES={zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19};
  var TENS={twenty:20,thirty:30,forty:40,fourty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90};
  var FRAC={"¼":.25,"½":.5,"¾":.75,"⅛":.125,"⅜":.375,"⅝":.625,"⅞":.875};

  /* ---------- 1. clean up what the phone heard ---------- */
  function normalize(s){
    s=" "+String(s||"").toLowerCase()+" ";
    s=s.replace(/[“”″]/g,'"').replace(/[‘’′]/g,"'").replace(/''/g,'"').replace(/×|\*/g," x ").replace(/[ø]/g," round ").replace(/°/g," degree ").replace(/&/g," and ");
    s=s.replace(/(\d)?\s?([¼½¾⅛⅜⅝⅞])/g,function(m,a,f){ return (a||"0")+String(FRAC[f]).slice(1); });
    s=s.replace(/\bs\s*(?:and|n)\s*d\b/g," s&d ").replace(/\bslips?\s*(?:and|n)\s*drives?\b/g," s&d ").replace(/\bt\.?\s?d\.?\s?f\b\.?/g," tdf ").replace(/\bt\.?\s?d\.?\s?c\b\.?/g," tdc ");
    /* spelled-out numbers: "twenty four", "twenty-four", "a hundred" */
    s=s.replace(/\b(twenty|thirty|fou?rty|fifty|sixty|seventy|eighty|ninety)[\s-]+(one|two|three|four|five|six|seven|eight|nine)\b/g,function(m,a,b){ return String(TENS[a]+ONES[b]); });
    s=s.replace(/\b(nineties|90's|90s|nineteys)\b/g," 90 degree elbows ").replace(/\b(forty[\s-]?fives|45's|45s)\b/g," 45 degree elbows ").replace(/\b(30's|30s|thirties)\b/g," 30 degree elbows ");
    s=s.replace(/\b[a-z]+\b/g,function(w){ return w in ONES?String(ONES[w]):(w in TENS?String(TENS[w]):w); });
    /* fractions: "6 and a half", "56 and 1 quarter", "24 1/2", "24-1/2", "3 quarter" */
    var fr={half:.5,quarter:.25,quarters:.25,eighth:.125,eighths:.125};
    s=s.replace(/(\d+)\s*(?:and\s+)?(?:a|an|1)\s+(half|quarter|eighth)\b/g,function(m,a,f){ return String(+a+fr[f]); });
    s=s.replace(/(\d+)\s+and\s+(3|5|7)\s+(quarters?|eighths?)\b/g,function(m,a,n,f){ return String(+a+n*fr[f]); });
    s=s.replace(/\b(3)\s+quarters?\b/g,"0.75").replace(/\b(?:a|1)\s+half\b/g,"0.5").replace(/\bhalf[\s-]inch\b/g,"0.5 inch").replace(/\bquarter[\s-]inch\b/g,"0.25 inch");
    s=s.replace(/(\d+)(?:\s+|\s*-\s*|\s+and\s+)(\d+)\s*\/\s*(\d+)/g,function(m,a,n,d){ return +d?String(+a+n/d):m; });
    s=s.replace(/(\d+)\s*\/\s*(\d+)/g,function(m,n,d){ return +d?String(+n/+d):m; });
    /* feet to inches, inch marks off the number (kept as a hint word) */
    s=s.replace(/(\d+(?:\.\d+)?)\s*(?:feet|foot|ft\b\.?|')\s*(?:and\s+)?(?:(\d+(?:\.\d+)?)\s*(?:inches|inch|in\b\.?|"))?/g,function(m,a,b){ return " "+(+a*12+(+b||0))+" inch "; });
    s=s.replace(/(\d)\s*"/g,"$1 inch ").replace(/\b(inches|in\.)(?=\s|,)/g,"inch").replace(/(\d)\s+in\b(?!\s+(?:the|a|an|\d+\s*x))/g,"$1 inch").replace(/"/g," ");
    s=s.replace(/(\d)\s*(?:by|buy|bye|x|ex)\s*(?=\d)/g,"$1x").replace(/(\d)\s*inch\s*(?:by|buy|bye|x|ex)\s*(?=\d)/g,"$1x").replace(/(\d)\s*(?:->|→)\s*(?=\d)/g,"$1 to ");
    /* things phones mishear */
    s=s.replace(/\btrans(?:istion|mission|missions|ission|ision|ations?|lation|ion|ition's|its?)\b/g,"transition").replace(/\btransitions\b/g,"transition")
      .replace(/\b(?:throw|throwed|threw|throughs?|throats|throws|troats?)\b/g,"throat")
      .replace(/\b(?:el bows?|elbos?|ells?|l's|elbow's|elbows|albows?)\b/g,"elbow").replace(/\b(?:off set|offsets|off-sets?|offset's|upset)\b/g,"offset")
      .replace(/\b(?:reducers|reduce her)\b/g,"reducer").replace(/\b(?:tees|t's|t|tea)\b/g,"tee").replace(/\b(?:wyes|why's?|y's?|why)\b/g,"wye")
      .replace(/\b(?:gage|guage|gauges|ga)\b/g,"gauge").replace(/(\d)ga\b/g,"$1 gauge").replace(/\bdegrees\b/g,"degree")
      .replace(/\b(?:veins?|vanes|vain|vains|vaned)\b/g,"vane").replace(/\b(?:spin ins|spin in|spin-ins?|spinnins?|spin ends?)\b/g,"spin-in")
      .replace(/\b(?:concentrics?)\b/g,"concentric").replace(/\blining|lined|line r|liners\b/g,"liner").replace(/\bdiameter|dia\b\.?/g,"round");
    s=s.replace(/[,;]/g," , ").replace(/\.(?!\d)/g," , ").replace(/\n/g," , ").replace(/[:()!?]/g," ").replace(/\s-\s/g," ").replace(/\s+/g," ").trim();
    return s;
  }

  /* ---------- 2. tokens ---------- */
  function tokenize(s){
    return s.split(" ").filter(Boolean).map(function(w){
      var m=/^(\d+(?:\.\d+)?|\.\d+)x(\d+(?:\.\d+)?)(?:x(\d+(?:\.\d+)?))?$/.exec(w);
      if(m) return {k:"size",a:+m[1],b:+m[2],c:m[3]?+m[3]:null,w:w,raw:m[1]};
      if(/^\.?\d+(\.\d+)?$/.test(w)) return {k:"num",n:+w,w:w};
      return {k:w===","?"cut":"word",w:w};
    });
  }

  /* ---------- 3. fitting names (longest first). n = tokens it covers ---------- */
  var NAMES=[
    ["square to round","sq2r"],["square-to-round","sq2r"],["square to rounds","sq2r"],["squares to rounds","sq2r"],["square to round transition","sq2r"],["rectangle to round","sq2r"],["rectangular to round","sq2r"],["rect to round","sq2r"],["round to square","sq2r"],
    ["round square elbow",null],
    ["square throat elbow","sqelbow"],["square elbow","sqelbow"],["mitered elbow","sqelbow"],["vane elbow","sqelbow"],
    ["radius elbow","elbow"],["round elbow","relbow"],["gored elbow","relbow"],["spiral elbow","relbow"],["pipe elbow","relbow"],["elbow","elbow"],
    ["round offset","roffset"],["offset","offset"],
    ["round transition","reducer"],["transition","trans"],
    ["round reducer","reducer"],["reducer","reducer"],
    ["round end cap","rcap"],["end caps","endcap"],["end cap","endcap"],["endcap","endcap"],["endcaps","endcap"],["cap","endcap"],["caps","endcap"],
    ["shoe tap","shoe"],["shoe taps","shoe"],["shoe takeoff","shoe"],["high efficiency takeoff","shoe"],["takeoff","shoe"],["take off","shoe"],["take offs","shoe"],["takeoffs","shoe"],
    ["saddle tap","saddle"],["saddle taps","saddle"],["saddle","saddle"],["saddles","saddle"],["lateral","saddle"],
    ["square tap off round","sqsaddle"],["square tap","sqsaddle"],
    ["register boot","boot"],["register boots","boot"],["boot","boot"],["boots","boot"],
    ["spin-in","spin"],["collar","spin"],["collars","spin"],
    ["round flex connector","flexr"],["round flex connectors","flexr"],["flex connector","flex"],["flex connectors","flex"],["canvas connector","flex"],
    ["uv guard","uv"],["uv guards","uv"],
    ["round pipe","rpipe"],["spiral pipe","rpipe"],["round duct","rpipe"],["spiral duct","rpipe"],["snap lock","rpipe"],["spiral","rpipe"],["pipe","rpipe"],
    ["straight duct","straight"],["straight joints","straight"],["straight joint","straight"],["joints of duct","straight"],["joint of duct","straight"],["pieces of duct","straight"],["piece of duct","straight"],["joints","straight"],["joint","straight"],["straights","straight"],["straight","straight"],["duct","straight"],
    ["wye","wye"],["tee","tee"],["curb adapter","curb"],["curb adaptor","curb"]
  ].filter(function(n){return n[1];}).map(function(n){ return {p:n[0].split(" "),k:n[1]}; }).sort(function(a,b){ return b.p.length-a.p.length; });

  function markNames(tk){
    /* "a 14x14 45", "14 inch round 90": the angle alone means an elbow */
    for(var z=0;z<tk.length;z++){ var tz=tk[z], pv=tk[z-1], nw=tk[z+1]; if(tz.k!=="num"||(tz.n!==45&&tz.n!==90)||!pv||!(pv.k==="size"||/^(a|an|round)$/.test(pv.w)||(pv.k==="num"&&pv.n===1))) continue;
      if(nw&&!(nw.k==="cut"||/^(and|then|with|same|raw|tdf|tdc|s&d|also|plus|next|next)$/.test(nw.w)||nw.k==="num"||nw.k==="size")) continue;
      if(nw&&nw.k==="num"&&tk[z+2]&&/^(degree)$/.test(tk[z+2].w)) continue;
      tk.splice(z+1,0,{k:"word",w:"degree"},{k:"word",w:"elbow"}); z+=2; }
    for(var i=0;i<tk.length;i++){ if(tk[i].used) continue;
      for(var j=0;j<NAMES.length;j++){ var N=NAMES[j], ok=true; for(var q=0;q<N.p.length;q++){ var t=tk[i+q]; if(!t||t.w!==N.p[q]||t.used){ ok=false; break; } }
        if(!ok) continue;
        /* "flat"/"rushing" words never collide; skip "duct" when it's just describing something: "main duct" */
        if(N.k==="straight"&&N.p[0]==="duct"&&i&&/^(main|round|of)$/.test(tk[i-1].w)) break;
        if(N.k==="straight"&&N.p[0]==="straight"&&tk[i+1]&&/^(throat|end|side|run|off|through|down|up)$/.test(tk[i+1].w)) break;
        for(q=0;q<N.p.length;q++){ tk[i+q].used=1; tk[i+q].name=1; } tk[i].type=N.k; tk[i].typeLen=N.p.length; i+=N.p.length-1; break; } }
    /* "elbow" with "square" or "vane" a word or two away, "round 10 inch elbow" */
    return tk; }

  /* ---------- 4. read one fitting out of a run of tokens ---------- */
  var FILLER=/^(a|an|the|of|and|then|next|also|with|w\/|has|have|having|i|we|need|needs|want|give|me|us|get|got|gonna|going|to|be|is|are|it|its|it's|that|that's|them|they|for|at|on|by|please|ok|okay|um|uh|like|so|make|made|just|each|ea|piece|pieces|pcs|pc|total|qty|quantity|count|inch|in|long|length|wide|tall|high|deep|size|sized|duct|,|plus|another|one's|ones|from|go|goes|down|up|over|off|add|let's|lets|do|will|now|fitting|fittings|type|standard|regular|normal|metal|sheet|thing|other|all|end|ends|both|side|sides|degree|too|throat|there|here|same|again|which|this|these|those|or|as|into|out|kind)$/;
  function isFill(t){ return t.k==="cut"||(t.k==="word"&&FILLER.test(t.w)); }
  function W(tk,i){ return tk[i]&&!tk[i].cutHard?tk[i].w:""; }
  function numBefore(tk,i){ /* number right before position i, allowing "inch" / "degree" / "a" between */ var j=i-1, hop=0; while(j>=0&&hop<2&&(tk[j].w==="inch"||tk[j].w==="a"||tk[j].w==="degree"||tk[j].w==="round")){ j--; hop++; } return j>=0&&tk[j].k==="num"&&!tk[j].used?j:-1; }
  function numAfter(tk,i){ var j=i+1, hop=0; while(j<tk.length&&hop<3&&/^(of|is|are|at|to|a|be|about|equals|both|sides?|,)$/.test(tk[j].w)&&tk[j].w!==","){ j++; hop++; } return j<tk.length&&tk[j].k==="num"&&!tk[j].used?j:-1; }
  function take(tk,i){ tk[i].used=1; return tk[i].n; }
  /* "24 inch long", "length of 24", "24 length": before wins unless a cut sits there */
  function grab(tk,re,from){ for(var i=from||0;i<tk.length;i++){ if(tk[i].k!=="word"||!re.test(tk[i].w)||tk[i].grabbed) continue; var b=numBefore(tk,i), a=numAfter(tk,i), j=b>=0?b:a; if(j<0) continue; tk[i].used=1; tk[i].grabbed=1; return {n:take(tk,j),at:i,j:j}; } return null; }
  function has(tk,re){ for(var i=0;i<tk.length;i++) if(tk[i].k==="word"&&re.test(tk[i].w)){ tk[i].used=1; return i+1; } return 0; }
  function phrase(tk,re){ var s=tk.map(function(t){return t.w;}).join(" "); return re.test(s); }
  function eat(tk,words){ var set=words.split(" "); tk.forEach(function(t){ if(set.indexOf(t.w)>=0) t.used=1; }); }

  var LINERV={"0.5":'1/2"',"1":'1"',"1.5":'1-1/2"',"2":'2"'};
  var CONNW=[["tdf","TDF"],["tdc","TDC"],["s&d","S&D"],["raw","Raw"],["ductmate","Ductmate / angle flange"],["ductmates","Ductmate / angle flange"],["crimp","Crimp"],["crimped","Crimp"],["bead","Bead"],["beaded","Bead"]];

  /* a "312x12" or "224x12" size at the front is often "3 12x12" / "2 24x12" run together by the phone */
  function splitRun(t){ var s=String(t.raw||""); if(s.indexOf(".")>=0||s.length<3) return null; var q=+s.slice(0,s.length-2), w=+s.slice(-2); if(!q||w<4) return null; return {q:q,w:w}; }

  function common(tk,r){ /* gauge, liner, connections: same words on every fitting and on "everything ..." lines */
    var i,g;
    if((g=grab(tk,/^gauge$/))) { if(GAUGES.indexOf(String(g.n))>=0) r.gauge=String(g.n); else r.check.push("Heard "+g.n+" gauge, which isn't on the list. Pick the gauge."); }
    for(i=0;i<tk.length;i++) if(tk[i].w==="liner"&&!tk[i].grabbed){ var j=numBefore(tk,i); if(j<0) j=numAfter(tk,i); tk[i].used=1; tk[i].grabbed=1;
      if(i&&/^(no|not|un)$/.test(tk[i-1].w)){ tk[i-1].used=1; r.liner="None"; }
      else if(j>=0){ var v=LINERV[String(tk[j].n)]; take(tk,j); if(v) r.liner=v; else r.check.push("Heard "+tk[j].n+'" liner, which isn\'t on the list.'); }
      else r.missing.push("Liner thickness"); }
    if(phrase(tk,/\binside clear\b|\bclear inside\b|\binside dimensions?\b/)){ r.dimsAre="Inside clear — add liner"; eat(tk,"inside clear dimension dimensions"); }
    var hits=[]; tk.forEach(function(t,ix){ CONNW.forEach(function(c){ if(t.w===c[0]&&!t.used){ t.used=1; hits.push([c[1],ix]); } }); });
    if(hits.length===1){ r.conn=[hits[0][0]]; var after=tk.slice(hits[0][1]+1,hits[0][1]+4).map(function(t){return t.w;}).join(" "); if(/^(on )?(1|one) (end|side)/.test(after)){ r.connOne=1; tk.slice(hits[0][1]+1,hits[0][1]+4).forEach(function(t){t.used=1;}); } }
    else if(hits.length>1){ r.conn=hits.map(function(h){return h[0];}); tk.forEach(function(t,ix){ if(t.k==="num"&&t.n===1&&tk[ix+1]&&/^(end|side)$/.test(tk[ix+1].w)) t.used=1; }); }
  }

  function readSeg(src,prev){
    var tk=src.map(function(t){ var c={}; for(var k in t) c[k]=t[k]; return c; });
    var ti=-1; tk.forEach(function(t,i){ if(t.type&&ti<0) ti=i; }); if(ti<0) return null;
    var r={type:tk[ti].type,d:{},qty:1,qtySaid:false,missing:[],check:[],assumed:[],unused:[],gauge:"",liner:"",conn:null,said:{},notes:""};
    var k=r.type, i, g, sizes, text=tk.map(function(t){return t.w;}).join(" ");
    /* words that change which fitting it is */
    var saysRound=/\b(round|spiral)\b/.test(text);
    if(k==="elbow"&&/\bround\b|\bgores?\b|\bgored\b|\bspiral\b/.test(text)&&!tk.some(function(t){return t.k==="size";})) k="relbow";
    if(k==="elbow"&&/\b(square|vane|mitered)\b/.test(text)&&!/\b(radius)\b/.test(text)) k="sqelbow";
    if(k==="offset"&&saysRound&&!tk.some(function(t){return t.k==="size";})) k="roffset";
    if(k==="endcap"&&saysRound&&!tk.some(function(t){return t.k==="size";})) k="rcap";
    if(k==="flex"&&saysRound&&!tk.some(function(t){return t.k==="size";})) k="flexr";
    if(k==="straight"&&saysRound&&!tk.some(function(t){return t.k==="size";})) k="rpipe";
    if(k==="reducer"||k==="trans"){ var ns=tk.filter(function(t){return t.k==="size";}).length; if(ns>=2) k="trans"; else if(ns===1&&saysRound) k="sq2r"; else if(ns===0&&(k==="reducer"||saysRound)) k="reducer"; }
    r.type=k; tk.forEach(function(t){ if(/^(round|spiral|square|rectangular|rectangle|radius|gored|mitered)$/.test(t.w)) t.used=1; });
    var T=ftype(k), D=r.d, S=function(f,v){ D[f]=v; r.said[f]=1; };

    /* "same size": borrow the last fitting's size */
    var same=/\bsame (size|thing|dimensions?)\b|\bthose\b|\bsame\b/.test(text);

    common(tk,r);

    /* quantity said outright: "quantity 3", "3 of them" */
    var qx=/\b(?:quantity|qty)(?: of)? (\d+)\b/.exec(text)||/\b(\d+) (?:of (?:those|them|these)|each|total)\b/.exec(text);
    if(qx) for(i=0;i<tk.length;i++) if(tk[i].k==="num"&&!tk[i].used&&tk[i].n===+qx[1]&&(/^(quantity|qty|of)$/.test(W(tk,i-1))||/^(of|each|total)$/.test(W(tk,i+1)))){ r.qty=take(tk,i); r.qtySaid=true; break; }

    /* angle */
    for(i=0;i<tk.length;i++) if(tk[i].w==="degree"){ g=i&&tk[i-1].k==="num"&&!tk[i-1].used?i-1:-1; if(g>=0){ r.angle=take(tk,g); tk[i].used=1; } }
    if(r.angle==null&&/elbow|saddle/.test(k)) for(i=0;i<tk.length;i++) if(tk[i].k==="num"&&!tk[i].used&&(tk[i].n===90||tk[i].n===45)&&!(tk[i+1]&&tk[i+1].w==="inch")){ r.angle=take(tk,i); break; }

    /* throats and radius */
    if(/^(elbow|sqelbow)$/.test(k)){
      var tr=/\bthroat (inside )?radius\b|\bradius throat\b|\binside radius\b/.exec(text), cl=/\bcenter ?line\b|\bclr\b/.test(text);
      /* Kegan 12/27/2026: "6 inch throats" = straight metal on each end; a radius throat is always 1.5 x width */
      if(tr) for(i=0;i<tk.length-1;i++){ var w1=tk[i].w, w2=tk[i+1].w; if(!((w1==="throat"&&w2==="radius")||(w1==="radius"&&w2==="throat")||(w1==="inside"&&w2==="radius"))) continue;
        tk[i].used=tk[i+1].used=tk[i].grabbed=tk[i+1].grabbed=1; if(i&&tk[i-1].w==="throat"&&w1==="inside") tk[i-1].used=tk[i-1].grabbed=1;
        var rb=numBefore(tk,i), ra=numAfter(tk,i+1); if(rb<0&&ra>=0&&!/^throat$/.test(W(tk,ra+1))&&!(W(tk,ra+1)==="inch"&&W(tk,ra+2)==="throat")) rb=ra; if(rb>=0) r.throatR=take(tk,rb); }
      for(i=0;i<tk.length;i++) if((tk[i].w==="1.5x"||(tk[i].k==="num"&&tk[i].n===1.5&&!tk[i].used&&/^(radius|times|x)$/.test(W(tk,i+1))))){ tk[i].used=1; if(/^(times|x)$/.test(W(tk,i+1))) tk[i+1].used=1; }
      if(cl){ g=grab(tk,/^(centerline|center|radius|clr)$/); if(g) r.clr=g.n; eat(tk,"centerline center line radius clr"); }
      else { /* "6 and 4 inch throats", "6 inch throat one side 2 the other", "6 inch throats" */
        for(i=0;i<tk.length;i++) if(tk[i].w==="throat"&&!tk[i].grabbed){ var b=numBefore(tk,i); if(b<0) b=numAfter(tk,i); if(b<0) continue; tk[i].grabbed=1; tk[i].used=1;
          var first=take(tk,b), p=b-1; while(p>=0&&/^(and|by|inch)$/.test(tk[p].w)) p--;
          var pairWord=b-1>=0&&(tk[b-1].w==="and"||(tk[b-1].w==="inch"&&0));
          if(r.t1==null&&pairWord&&p>=0&&tk[p].k==="num"&&!tk[p].used&&p>0&&!tk[p].lead){ r.t1=take(tk,p); r.t2=first; }
          else if(r.t1==null) r.t1=first; else if(r.t2==null) r.t2=first; }
        if(r.t1!=null&&r.t2==null){ var q=/\b(\d+(?:\.\d+)?)(?: inch)?(?: on)? (?:the )?other\b/.exec(text); if(q){ for(i=0;i<tk.length;i++) if(tk[i].k==="num"&&!tk[i].used&&tk[i].n===+q[1]){ r.t2=take(tk,i); break; } eat(tk,"other"); tk.forEach(function(t,ix){ if(t.k==="num"&&t.n===1&&!t.used&&tk[ix+1]&&/^(end|side)$/.test(tk[ix+1].w)) t.used=1; }); } }
      }
    }
    /* length, offset, height, depth, damper, flats */
    if(k==="offset"||k==="roffset"){ var oi=-1; tk.forEach(function(t,ix){ if(t.type) oi=ix; });
      /* "12 inch offset" = the offset; "offset 12" = the offset; "offsets 12 in 36 long" */
      var ob=numBefore(tk,oi); if(ob>=0&&!tk.some(function(t){return t.second;})&&(tk[ob+1].w==="inch"||ob>0)&&!(k==="roffset"&&tk[ob+1].w==="round")) S("O",take(tk,ob));
      g=grab(tk,/^(long|length)$/); if(g) S("L",g.n);
      if(D.O==null){ g=grab(tk,/^offset$/); if(g) S("O",g.n); }
      if(D.O==null){ var oa=numAfter(tk,oi+tk[oi].typeLen-1); if(oa>=0) S("O",take(tk,oa)); }
    } else if(T.fields.some(function(f){return f[0]==="L";})){ g=grab(tk,/^(long|length)$/); if(g) S("L",g.n); }
    if(/^(shoe|boot|saddle|sqsaddle|spin)$/.test(k)&&D.L==null){ g=grab(tk,/^(high|tall|height)$/); if(g) S("L",g.n); }
    if(/^(endcap|rcap)$/.test(k)){ g=grab(tk,/^(deep|depth)$/); if(g) S("DP",g.n); }
    if(k==="relbow"){ g=grab(tk,/^(gores?|gore|piece|pieces|pc)$/); if(g) S("G",g.n); if(/center ?line|clr/.test(text)){ g=grab(tk,/^(centerline|center|radius|clr)$/); if(g) S("CLR",g.n); eat(tk,"centerline center line clr"); } }
    if(/^(spin|saddle|sqsaddle)$/.test(k)){ if(/\b(no|without)( a)? dampers?\b/.test(text)){ S("DM","No"); eat(tk,"no without damper dampers"); } else if(/\bdampers?\b/.test(text)){ S("DM","Yes"); eat(tk,"damper dampers"); } }
    if(k==="sqelbow"){ if(/\b(no|without) vane\b/.test(text)){ S("V","No"); eat(tk,"no without vane turning"); } else if(/\bvane\b/.test(text)){ S("V","Yes"); eat(tk,"vane turning"); } }
    if(k==="shoe"){ for(i=0;i<tk.length;i++) if(/^(shoe|lead)$/.test(tk[i].w)){ var sb=numAfter(tk,i); if(sb>=0&&W(tk,sb+1)==="inch"&&W(tk,sb+2)==="lead") S("S",take(tk,sb)); } g=grab(tk,/^lead$/); if(g) S("S",g.n); }
    if(/^(saddle|sqsaddle)$/.test(k)){ var mi=-1; tk.forEach(function(t,ix){ if(t.w==="main") mi=ix; }); if(mi>=0){ var mb=numBefore(tk,mi); if(mb<0) mb=numAfter(tk,mi); if(mb>=0) S("MD",take(tk,mb)); tk[mi].used=1; } g=grab(tk,/^flange$/); if(g) S("FL",g.n); }
    if(k==="trans"||k==="sq2r"){
      var fm=/\b(?:flat|level)\s+(?:on\s+)?(?:the\s+)?(top|bottom|left|right)(?:\s+(?:and|,)?\s*(?:the\s+)?(top|bottom|left|right))?/.exec(text)||/\b(top|bottom|left|right)\s+(?:and\s+(top|bottom|left|right)\s+)?flat\b/.exec(text);
      if(fm){ var v=[fm[1],fm[2]].filter(function(x){return x==="top"||x==="bottom";})[0], h=[fm[1],fm[2]].filter(function(x){return x==="left"||x==="right";})[0];
        var lab=v&&h?"Flat "+v+" & "+h:(fm[1]&&fm[2]&&fm[1]!==fm[2]&&!(v&&h)?"":"Flat "+(v||h)); if(lab) S("AL",lab); else r.check.push("Two opposite flat sides don't work on a "+T.name.toLowerCase()+". Pick the flat side."); eat(tk,"flat level top bottom left right"); }
      else if(/\bconcentric\b|\bcentered\b/.test(text)){ S("AL","Concentric (no flat side)"); eat(tk,"concentric centered"); }
      else if(/\bflat\b/.test(text)){ eat(tk,"flat"); r.check.push("Heard \"flat\" but not which side. Pick the flat side."); }
    }
    if(k==="reducer"){ if(/\beccentric\b/.test(text)){ S("AL","Eccentric"); eat(tk,"eccentric"); } else if(/\bconcentric\b/.test(text)){ S("AL","Concentric"); eat(tk,"concentric"); } }
    if(k==="flex"||k==="flexr"){ [["neoprene","Neoprene"],["hypalon","Hypalon (outdoor)"],["silicone","Silicone (high temp)"],["vinyl","Vinyl"]].forEach(function(m){ if(text.indexOf(m[0])>=0){ S("MT",m[1]); eat(tk,m[0]); } }); }

    /* sizes, in the order said */
    sizes=tk.filter(function(t){return t.k==="size";});
    var needs={straight:1,elbow:1,sqelbow:1,offset:1,trans:2,endcap:1,tee:2,wye:1,shoe:1,boot:1,sq2r:1,flex:1,uv:1,sqsaddle:1,curb:2}[k]||0;
    /* no "by" heard: "12 12 elbow", "1212 elbow", "18 12 to 14 12" */
    if(needs&&sizes.length<needs){ for(i=0;i<tk.length&&sizes.length<needs;i++){ var u=tk[i]; if(u.k!=="num"||u.used) continue; var m4=/^(\d{0,2})(\d\d)(\d\d)$/.exec(u.w), pa=0, pb=0, pq=0, nn=tk[i+1];
        if(m4&&W(tk,i+1)!=="inch"){ pa=+m4[2]; pb=+m4[3]; pq=+m4[1]||0; }
        else if(nn&&nn.k==="num"&&!nn.used&&W(tk,i+2)!=="inch"&&!(tk[i+2]&&tk[i+2].k==="num")&&!(tk[i+2]&&/^(long|length|throat|degree|gauge|wide|high|deep|offset)$/.test(tk[i+2].w))&&u.n>=4&&nn.n>=4){ pa=u.n; pb=nn.n; }
        if(pa<4||pb<4) continue; r.check.push("Heard \""+u.w+(m4?"":" "+nn.w)+"\". Reading it as "+(pq?pq+" pieces of ":"")+pa+"x"+pb+". Right?"); if(pq){ r.qty=pq; r.qtySaid=true; }
        u.k="size"; u.a=pa; u.b=pb; u.c=null; u.raw=String(pa); if(!m4){ nn.used=1; } sizes.push(u); } sizes.sort(function(a,b){return tk.indexOf(a)-tk.indexOf(b);}); }
    /* one plain number on an elbow, cap or flex: that's round */
    if(!sizes.length&&!same&&/^(elbow|endcap|flex)$/.test(k)){ var ri=-1; tk.forEach(function(t,ix){ if(ri<0&&t.k==="num"&&!t.used&&W(tk,ix+1)==="inch") ri=ix; }); if(ri>=0){ r.type=k={elbow:"relbow",endcap:"rcap",flex:"flexr"}[k]; T=ftype(k); needs=0; S("D",take(tk,ri)); r.check.push("Only one size heard ("+D.D+'"), so read as round.'); } }
    /* qty run into the size: "312x12 elbows" */
    if(sizes.length&&needs){ var s0=sizes[0], sp=splitRun(s0), lead0=tk.indexOf(s0)<=1||tk.slice(0,tk.indexOf(s0)).every(isFill);
      if(sp&&s0.a>=100&&lead0){ r.check.push("Heard \""+s0.w+"\". Reading it as "+sp.q+" pieces of "+sp.w+"x"+s0.b+". Right?"); s0.a=sp.w; r.qty=sp.q; r.qtySaid=true; } }
    /* "18x12 2 14x12": the phone wrote "to" as 2 */
    if(needs===2&&k==="trans"&&sizes.length>=2){ var x1=tk.indexOf(sizes[0]), x2=tk.indexOf(sizes[1]); for(i=x1+1;i<x2;i++) if(tk[i].k==="num"&&tk[i].n===2&&!tk[i].used&&x2-x1<=3) tk[i].used=1; }
    if(k==="offset"&&sizes.length>=2) r.check.push("Heard two sizes on an offset. If it also changes size, tell the shop in the notes.");
    sizes.slice(0,Math.max(needs,0)).forEach(function(t){ t.used=1; });
    var A=sizes[0], B=sizes[1];
    if(same&&!A&&prev&&needs===1&&prev.box){ A={a:prev.box[0],b:prev.box[1],c:null}; r.check.push("\"Same size\" read as "+A.a+"x"+A.b+", from the fitting before it."); }
    if(A&&needs){ r.box=[A.a,A.b];
      if(k==="straight"||k==="elbow"||k==="offset"||k==="endcap"||k==="tee"||k==="shoe"||k==="boot"||k==="sq2r"||k==="flex"||k==="uv"||k==="wye"||k==="sqsaddle"){ S("W",A.a); S("H",A.b); }
      if(k==="sqelbow"){ S("W1",A.a); S("W2",A.a); S("H",A.b); if(B){ B.used=1; S("W2",B.a); if(B.b!==A.b) r.check.push("Outlet depth heard as "+B.b+", inlet as "+A.b+". This elbow has one depth."); } }
      if(k==="trans"){ S("W1",A.a); S("H1",A.b); if(B){ S("W2",B.a); S("H2",B.b); r.box=[B.a,B.b]; } }
      if(k==="tee"&&B){ S("WB",B.a); S("HB",B.b); }
      if(k==="curb"){ S("OL",A.a); S("OW",A.b); if(B){ S("NL",B.a); S("NW",B.b); } }
      if(A.c&&T.fields.some(function(f){return f[0]==="L";})&&D.L==null) S("L",A.c); else if(A.c) r.check.push("Heard a third number, "+A.c+", in the size. Not used."); }
    if(/^(elbow|sqelbow)$/.test(k)&&A&&A.a!==A.b){ var hard=/\bhard ?way\b/.test(text), easy=/\beasy ?way\b/.test(text); eat(tk,"hard easy way hardway easyway"); var hi=Math.max(A.a,A.b), lo=Math.min(A.a,A.b);
      if(hard||easy){ var turn=hard?hi:lo, dep=hard?lo:hi; if(k==="elbow"){ S("W",turn); S("H",dep); } else { S("W1",turn); S("W2",turn); S("H",dep); } }
      else r.check.push("Turning on the "+A.a+'" side, '+A.b+'" deep. Say "hard way" or "easy way" to be sure.'); }

    /* round sizes: numbers left over, in order */
    var free=function(){ for(var q=0;q<tk.length;q++) if(tk[q].k==="num"&&!tk[q].used) return q; return -1; };
    var nums=tk.map(function(t,ix){return ix;}).filter(function(ix){return tk[ix].k==="num"&&!tk[ix].used;});
    /* quantity: a whole number before the name or size that isn't followed by "inch", with another number or size after it to be the size */
    function lookQty(){ if(r.qtySaid) return; for(i=0;i<tk.length;i++){ var t=tk[i]; if(t.type||t.k==="size") break; if(t.k==="num"){ if(t.used) break; var nx=W(tk,i+1), roundOne=!needs&&D.D==null&&nums.length<({reducer:3,saddle:3}[k]||2);
          if(nx==="inch"||nx==="round"||t.n!==Math.floor(t.n)||t.n<1||t.n>500) break;
          if(roundOne&&!(/^(of|pieces|pcs|each)$/.test(nx))) break;
          take(tk,i); r.qty=t.n; r.qtySaid=true; break; } }
      if(!r.qtySaid){ var qm=/\b(?:quantity|qty|need|times)\s+(\d+)\b/.exec(text)||/\b(\d+)\s+(?:of those|of them|of these|each|pieces|pcs|total)\b/.exec(text); if(qm) for(i=0;i<tk.length;i++) if(tk[i].k==="num"&&!tk[i].used&&tk[i].n===+qm[1]){ r.qty=take(tk,i); r.qtySaid=true; break; } }
      if(!r.qtySaid&&/\b(pair|couple)\b/.test(text)){ r.qty=2; r.qtySaid=true; eat(tk,"pair couple"); } }
    lookQty();
    function nextNum(f){ var q=free(); if(q>=0) S(f,take(tk,q)); }
    if(k==="relbow"||k==="rpipe"||k==="roffset"||k==="rcap"||k==="flexr"||k==="spin"){ if(D.D==null) nextNum("D"); if(D.D==null&&same&&prev&&prev.dia){ S("D",prev.dia); r.check.push("\"Same size\" read as "+prev.dia+'" round.'); } }
    if(k==="sq2r"||k==="boot"){ nextNum("D"); }
    if(k==="saddle"){ nextNum("D"); if(D.MD==null) nextNum("MD"); }
    if(k==="sqsaddle"&&D.MD==null) nextNum("MD");
    if(k==="reducer"){ var n1=free(); if(n1>=0){ S("D1",take(tk,n1)); var n2=free(); if(n2>=0&&tk[n2].n===2&&tk.slice(n2+1).some(function(t){return t.k==="num"&&!t.used;})) { take(tk,n2); n2=free(); } if(n2>=0) S("D2",take(tk,n2)); }
      if(D.D1!=null&&D.D2!=null&&D.D1<D.D2){ var sw=D.D1; D.D1=D.D2; D.D2=sw; } }
    if(D.D!=null) r.dia=D.D; if(D.D2!=null) r.dia=D.D2;
    if(k==="offset"||k==="roffset"){ var m1=/\boffset\b/.test(text); if(D.O==null) nextNum("O"); if(D.L==null) nextNum("L"); }
    if(D.L==null&&/^(straight|trans|sq2r|reducer|rpipe|tee|shoe|boot)$/.test(k)){ /* one leftover number with an inch mark is most likely the length */
      var lf=free(); if(lf>=0&&W(tk,lf+1)==="inch"){ S("L",take(tk,lf)); r.check.push("Read "+D.L+'" as the length.'); } }

    /* finish: what's required, what's standard */
    if(k==="elbow"){ if(r.angle!=null) S("A",r.angle); if(r.t1!=null){ S("T1",r.t1); S("T2",r.t2!=null?r.t2:r.t1); } if(r.throatR!=null&&r.throatR!==1.5&&D.W!=null&&D.W!==r.throatR) r.check.push("Heard a "+r.throatR+'" throat radius. Using the standard 1.5x, which makes the throat radius '+D.W+'".'); if(r.clr!=null) S("CLR",r.clr); }
    if(k==="sqelbow"){ if(r.angle!=null&&r.angle!==90) r.check.push("Heard "+r.angle+"°, but the square elbow is 90° only."); if(r.t1!=null){ S("T1",r.t1); S("T2",r.t2!=null?r.t2:r.t1); } }
    if(k==="relbow"&&r.angle!=null) S("A",r.angle);
    if(k==="saddle"&&r.angle!=null) S("AN",r.angle===45?"45°":"90°");
    var REQ={straight:["W","H"],elbow:["W","H"],sqelbow:["W1","H"],offset:["W","H","L","O"],trans:["W1","H1","W2","H2","L"],endcap:["W","H"],tee:["W","H","L","WB","HB"],wye:["W","H","W1","W2","L"],shoe:["W","H"],boot:["D","W","H"],rpipe:["D","L"],relbow:["D"],reducer:["D1","D2"],sq2r:["W","H","D","L"],spin:["D"],roffset:["D","L","O"],rcap:["D"],flex:["W","H"],flexr:["D"],uv:["W","H"],saddle:["MD","D"],sqsaddle:["MD","W","H"],curb:["OL","OW","NL","NW","HT","SW","SH","RW","RH"]}[k];
    var std=defaults(T), full={}; T.fields.forEach(function(f){ full[f[0]]=f[0] in D?D[f[0]]:std[f[0]]; });
    var connD=connDefaults(T); applyConn(T,connD,r);
    T.fields.forEach(function(f){ if(f[4]&&!(f[0] in D)) full[f[0]]=f[4](full,connD); });
    r.missKeys=[]; REQ.forEach(function(f){ if(!(f in D)){ r.missKeys.push(f); r.missing.push(T.fields.filter(function(x){return x[0]===f;})[0][1].replace(/ \(.*\)/,"")); } });
    T.fields.forEach(function(f){ if(f[0] in D||REQ.indexOf(f[0])>=0) return; var v=full[f[0]]; r.assumed.push(f[1].replace(/ \(.*\)$/,"")+" "+v+(typeof v==="number"&&!/°|pieces/i.test(f[1])?'"':"")); });
    r.full=full; r.connFull=connD;
    if(T.check&&!r.missing.length){ var ck=T.check(full); if(ck) r.check.push(ck); }
    /* sizes nobody would build on purpose */
    T.fields.forEach(function(f){ var v=D[f[0]]; if(typeof v==="number"&&k!=="curb"&&/^(W|H|W1|W2|H1|H2|WB|HB|D|D1|D2|MD)$/.test(f[0])&&(v>120||v<3)) r.check.push(f[1]+" "+v+'" looks off.'); });
    if(r.qty>50) r.check.push("Quantity "+r.qty+" looks high.");
    tk.forEach(function(t,ix){ if(t.used||t.name) return; if(t.k==="num"||t.k==="size") r.unused.push(t.w+(W(tk,ix+1)==="inch"?'"':"")); else if(!isFill(t)) r.extra=(r.extra||[]).concat(t.w); });
    /* score for choosing where one fitting stops and the next starts */
    r.score=REQ.filter(function(f){return f in D;}).length*6-REQ.filter(function(f){return !(f in D);}).length*6-r.unused.length*7-(r.extra||[]).length*0.4+(r.qtySaid?1.5:0);
    if(r.qtySaid&&r.qty>50) r.score-=3;
    r.text=src.map(function(t){return t.w;}).join(" ").replace(/ ,/g,",").replace(/^[, ]+|[, ]+$/g,"");
    return r; }

  function applyConn(T,c,r){ if(!r.conn) return; var ends=T.ends||[], ok=function(e,v){ return (e[1]==="o"?CONN_O:CONN_R).indexOf(v)>=0; }, bad=[];
    if(r.conn.length===1){ (r.connOne?ends.slice(0,1):ends).forEach(function(e){ if(ok(e,r.conn[0])) c[e[0]]=r.conn[0]; else bad.push(e[0]); }); if(r.connOne) r.check.push(r.conn[0]+" on one end: put it on the "+(ends[0]||["first end"])[0].toLowerCase()+". Check which end."); }
    else { ends.forEach(function(e,i){ var v=r.conn[Math.min(i,r.conn.length-1)]; if(ok(e,v)) c[e[0]]=v; else bad.push(e[0]); }); r.check.push("Connections read as "+ends.map(function(e,i){return e[0]+" "+c[e[0]];}).join(", ")+"."); }
    if(bad.length===ends.length&&ends.length) r.check.push(r.conn.join(" / ")+" isn't a connection for this fitting."); }

  /* ---------- 5. split the whole talk into fittings ---------- */
  function parse(text){
    var s=normalize(text), out={items:[],all:null,loose:[],clean:s};
    /* "scratch that" drops what came right before it, back to the last pause */
    /* whole-ticket line: "everything 22 gauge", "all of it TDC", "all one inch liner" */
    var glob={check:[],missing:[],conn:null,gauge:"",liner:""}, gfound=false;
    s=s.replace(/(?:^|,|\band\b|\bthen\b)\s*(?:make |and )?(?:everything|every thing|all of it|all of them|all of these|all fittings|whole ticket|all)\b([^,]*)/g,function(m,rest){ var tk=markNames(tokenize(rest)); if(tk.some(function(t){return t.type&&t.type!=="straight";})) return m; common(tk,glob); if(glob.gauge||glob.liner||glob.conn){ gfound=true; var left=tk.filter(function(t){return !t.used&&(t.k==="num"||t.k==="size");}); left.forEach(function(t){ out.loose.push(t.w); }); return " , "; } return m; });
    if(gfound) out.all=glob;
    var parts=s.split(/\b(?:scratch that|delete that|cancel that|never mind|nevermind|forget that)\b/), tail=parts.pop(), res=[];
    parts.forEach(function(p){ var a=segments(p); a.pop(); res=res.concat(a); out.scratched=(out.scratched||0)+1; });
    res=res.concat(segments(tail,res[res.length-1])); out.items=res;
    if(!res.length){ out.loose=out.loose.concat(tokenize(s).filter(function(t){return t.k==="num"||t.k==="size";}).map(function(t){return t.w;})); }
    res.forEach(function(r){ if(!out.all) return; var T=ftype(r.type); if(glob.gauge&&!r.gauge) r.gauge=glob.gauge; if(glob.liner&&!r.liner) r.liner=glob.liner; if(glob.conn&&!r.conn){ r.conn=glob.conn; applyConn(T,r.connFull,r); T.fields.forEach(function(f){ if(f[4]&&!(f[0] in r.d)) r.full[f[0]]=f[4](r.full,r.connFull); }); r.assumed=r.assumed.filter(function(a){return !/^Length/.test(a)||T.k!=="straight";}); if(T.k==="straight"&&!("L" in r.d)) r.assumed.push("Length "+r.full.L+'"'); } });
    return out; }

  /* the same fitting named twice ("4 joints of straight duct", "offset 12 inch offset") is one fitting if that reads better */
  function segments(s,before){
    var tk=markNames(tokenize(s)), out=solve(tk,before), tot=function(o){ return o.reduce(function(a,r){return a+r.score-r.missing.length*2;},0); };
    for(var n=1;n<out.length;n++){ if(out[n].type!==out[n-1].type||!(out[n].missing.length||out[n-1].missing.length)) continue;
      var seen=-1, at=-1; tk.forEach(function(t,i){ if(t.type){ seen++; if(seen===n) at=i; } }); if(at<0) continue;
      var t2=tk.map(function(t){ return Object.assign({},t); }); delete t2[at].type; if(t2[at].w==="offset"){ t2[at].name=0; t2[at].used=0; t2[at].second=1; }
      var o2=solve(t2,before); if(o2.length===out.length-1&&tot(o2)>=tot(out)&&o2.reduce(function(a,r){return a+r.missing.length;},0)<out.reduce(function(a,r){return a+r.missing.length;},0)){ tk=t2; out=o2; n=0; } }
    return out; }
  function solve(tk,before){
    tk=tk.map(function(t){ return Object.assign({},t); }); var names=[]; tk.forEach(function(t,i){ if(t.type) names.push(i); });
    if(!names.length) return [];
    /* a second name inside one fitting ("transition ... duct") : drop plain "duct"/"straight" that has no size or number of its own */
    names=names.filter(function(ix,n){ var t=tk[ix]; if(t.type!=="straight") return true; var lo=n?names[n-1]+1:0, hi=n+1<names.length?names[n+1]:tk.length; var hasSize=tk.slice(lo,hi).some(function(x){return x.k==="size";}); if(!hasSize||(names.length>1&&t.w==="duct"&&!tk.slice(Math.max(0,ix-3),ix+3).some(function(x){return x.k==="size"||x.w==="straight";}))){ if(names.length>1){ delete t.type; return false; } } return true; });
    var N=names.length, end=tk.length;
    if(N===1) return [readSeg(tk,before)].filter(Boolean);
    /* cuts[n] = possible starts of fitting n */
    var cuts=[[0]]; for(var n=1;n<N;n++){ var a=names[n-1]+tk[names[n-1]].typeLen, b=names[n], c=[]; for(var i=a;i<=b;i++) c.push(i); cuts.push(c); }
    var best=[{0:{s:0,prev:null}}];
    for(n=1;n<=N;n++){ var row={}, starts=n<N?cuts[n]:[end]; starts.forEach(function(e){ var top=null; cuts[n-1].forEach(function(st){ var p=best[n-1][st]; if(!p) return; var r=readSeg(tk.slice(st,e),null); if(!r) return;
          var bonus=0; if(n<N){ var L=tk[e-1], R=tk[e]; if(L&&L.k==="cut") bonus=2.5; else if(R&&/^(and|then|next|also|plus|another)$/.test(R.w)) bonus=1.2; else if(L&&/^(and|then|next|also|plus)$/.test(L.w)) bonus=1.2; if(R&&/^(inch|long|degree|throat|by|to|gauge|liner)$/.test(R.w)) bonus-=6; if(R&&R.k==="cut") bonus-=0.5; }
          var sc=p.s+r.score+bonus; if(!top||sc>top.s) top={s:sc,prev:st}; }); if(top) row[e]=top; }); best.push(row); }
    var ends=[end], e=end; for(n=N;n>=1;n--){ e=best[n][e].prev; ends.unshift(e); }
    var out=[], prev=before; for(n=0;n<N;n++){ var r=readSeg(tk.slice(ends[n],ends[n+1]),prev); if(r){ out.push(r); prev=r; } }
    return out; }

  /* ---------- 6. a reading becomes a normal ticket item ---------- */
  function toItem(r,mark){ var T=ftype(r.type), over={}; T.fields.forEach(function(f){ if(f[4]&&(f[0] in r.d)&&r.d[f[0]]!==f[4](r.full,r.connFull)) over[f[0]]=true; });
    var d=Object.assign({},r.full); if(r.type==="straight") d.CUT=!!over.L;
    return {type:r.type,d:d,qty:r.qty,mark:mark||"",gauge:r.gauge||suggestGauge(T,d),gaugeSet:!!r.gauge,conn:r.connFull,over:over,liner:r.liner||"None",dimsAre:r.dimsAre||"Sheet metal (outside)",notes:"Talked in: \""+String(r.said0||r.text).slice(0,240)+"\"",sketch:"",photo:"",desc:""}; }
  return {parse:parse,normalize:normalize,toItem:toItem};
})();

/* ===== The "Talk it in" window. Nothing goes on the ticket until the person taps Add. ===== */
(function(){
  if(!document.getElementById("addBtn")) return;
  var SR=window.SpeechRecognition||window.webkitSpeechRecognition, AND=/Android/i.test(navigator.userAgent||""), quick=0, rec=null, on=false, R=null, tmr=null, base="", wantOn=false;
  document.head.insertAdjacentHTML("beforeend",'<style>.fv-card{border:1.5px solid var(--line);border-radius:11px;padding:10px;margin:10px 0}.fv-card.miss{border-color:var(--red)}.fv-card.chk{border-color:#d97706}.fv-top{display:flex;gap:10px;align-items:flex-start}.fv-top .th{width:130px;flex:0 0 130px}.fv-top .th svg{width:100%;height:auto;display:block}.fv-t{font-weight:800;font-size:16px}.fv-s{font-size:14px;margin-top:2px}.fv-h{font-size:12.5px;color:var(--mut);margin-top:3px}.fv-m{background:var(--redbg);color:var(--red);border-radius:8px;padding:8px 10px;margin-top:8px;font-size:14px;font-weight:700}.fv-m label{color:var(--red)}.fv-c{background:var(--ambbg);color:#7c3f00;border-radius:8px;padding:8px 10px;margin-top:8px;font-size:14px}.fv-c ul{margin:0;padding-left:18px}.fv-ok{display:flex;align-items:center;gap:8px;margin:8px 0 0;font-size:14px;color:#7c3f00;min-height:32px;cursor:pointer}.fv-ok input{width:22px;height:22px;flex:none}.fv-mic{width:100%;padding:15px;font-size:16px;margin-top:8px}.fv-mic.on{background:#15803d}#fvText{min-height:96px}#fvFoot{position:sticky;bottom:0;background:#fff;padding:10px 0 2px}</style>');
  document.body.insertAdjacentHTML("beforeend",'<div class="modal" id="fvModal"><div class="box"><h2>Talk it in <button class="btn btn-g btn-s" id="fvClose">Close</button></h2><div class="hint" id="fvHint"></div><button class="btn btn-p fv-mic" id="fvMic" style="display:none">Start talking</button><label for="fvText">What it heard (fix any word here)</label><textarea id="fvText" rows="4" placeholder="3 12x12 elbows, 6 inch throats, transition 24 long 18x12 to 14x12"></textarea><div id="fvOut"></div><div class="msg" id="fvMsg"></div><div class="row-b" id="fvFoot"><button class="btn btn-g" id="fvClear">Clear</button><button class="btn btn-p" id="fvAdd" disabled>Add to ticket</button></div></div></div>');
  var b=document.createElement("button"); b.className="btn btn-g btn-s"; b.id="fvBtn"; b.type="button"; b.textContent="Talk it in"; var w=document.createElement("span"); w.style.cssText="display:flex;gap:6px"; E("addBtn").parentNode.insertBefore(w,E("addBtn")); w.appendChild(b); w.appendChild(E("addBtn"));
  /* the mic button needs browser speech; the phone keyboard's own mic works everywhere */
  var micOK=!!SR&&!window.FV_NO_MIC; E("fvMic").style.display=micOK?"block":"none";
  E("fvHint").textContent=micOK?"Say how many, the fitting, then the sizes. Pause between fittings. If the button doesn't work, use the microphone on your phone's keyboard.":"Tap the box, then the microphone on your phone's keyboard. Say how many, the fitting, then the sizes.";
  function state(r){ return r.missKeys.length?"miss":((r.check.length||r.unused.length)&&!r.ok?"chk":"ok"); }
  function read(){ var t=E("fvText").value; if(!t.trim()){ R=null; draw(); return; } try{ R=FV.parse(t); }catch(e){ R={items:[],loose:[],err:1}; } draw(); }
  function draw(){ var out=E("fvOut"); E("fvMsg").className="msg"; if(!R){ out.innerHTML=""; foot(); return; }
    var h=""; if(R.loose.length||!R.items.length) h+='<div class="fv-c">'+(R.items.length?"":"No fitting recognized yet. ")+(R.loose.length?"Heard but not used: <b>"+esc(R.loose.join(", "))+"</b>":"Name the fitting: elbow, transition, offset, tee, straight duct…")+'</div>';
    if(R.scratched) h+='<div class="fv-h">Dropped '+R.scratched+' you scratched.</div>';
    h+=R.items.map(function(r,i){ var T=ftype(r.type), it=FV.toItem(r,""), st=state(r), c=r.check.concat(r.unused.length?["Heard "+r.unused.join(", ")+" but didn't use it."]:[]);
      return '<div class="fv-card '+(st==="ok"?"":st)+'"><div class="fv-top"><div class="th">'+(r.missKeys.length?"":drawItem(it,360,250))+'</div><div style="flex:1;min-width:0"><div class="fv-t">'+r.qty+' × '+esc(T.name)+'</div>'+(r.missKeys.length?'<div class="fv-s">Heard: '+esc(r.text)+'</div>':'<div class="fv-s">'+esc(itemLine(it))+'</div>')+(r.assumed.length?'<div class="fv-h">Not said, using standard: '+esc(r.assumed.join(", "))+'</div>':'')+(r.extra?'<div class="fv-h">Skipped words: '+esc(r.extra.join(" "))+'</div>':'')+'</div><button class="btn btn-g btn-s" data-x="'+i+'" aria-label="Remove">✕</button></div>'+
        (r.missKeys.length?'<div class="fv-m">Still needs:<div class="g2">'+r.missKeys.map(function(k,n){ return '<div><label>'+esc(r.missing[n])+' (in)</label><input type="number" step="any" inputmode="decimal" data-i="'+i+'" data-f="'+k+'" value="'+(r.fix&&r.fix[k]||"")+'"></div>'; }).join("")+'</div></div>':'')+
        (c.length?'<div class="fv-c"><ul>'+c.map(function(x){return '<li>'+esc(x)+'</li>';}).join("")+'</ul><label class="fv-ok"><input type="checkbox" data-ok="'+i+'"'+(r.ok?" checked":"")+'>I checked it, it\'s right</label></div>':'')+'</div>'; }).join("");
    out.innerHTML=h; foot(); }
  function foot(){ var n=R?R.items.length:0, bad=R?R.items.filter(function(r){return state(r)!=="ok";}).length:0, a=E("fvAdd"); a.disabled=!n||bad>0; a.style.opacity=a.disabled?.5:1; a.textContent=!n?"Add to ticket":(bad?bad+" to check first":"Add "+n+" fitting"+(n===1?"":"s")); }
  E("fvOut").addEventListener("click",function(e){ var x=e.target.closest("[data-x]"); if(x){ R.items.splice(+x.getAttribute("data-x"),1); draw(); } });
  E("fvOut").addEventListener("change",function(e){ var el=e.target; if(el.hasAttribute("data-ok")){ R.items[+el.getAttribute("data-ok")].ok=el.checked; draw(); return; }
    if(el.hasAttribute("data-f")){ var r=R.items[+el.getAttribute("data-i")], v=parseFloat(el.value); r.fix=r.fix||{}; r.fix[el.getAttribute("data-f")]=v>0?v:""; if(r.missKeys.every(function(k){return r.fix[k]>0;})){ var T=ftype(r.type); r.missKeys.forEach(function(k){ r.d[k]=r.full[k]=r.fix[k]; }); T.fields.forEach(function(f){ if(f[4]&&!(f[0] in r.d)) r.full[f[0]]=f[4](r.full,r.connFull); }); r.missKeys=[]; r.missing=[]; var ck=T.check?T.check(r.full):""; if(ck) r.check.push(ck); draw(); } } });
  E("fvText").addEventListener("input",function(){ clearTimeout(tmr); tmr=setTimeout(read,350); });
  function stop(){ wantOn=false; if(rec) try{ rec.stop(); }catch(e){} on=false; E("fvMic").classList.remove("on"); E("fvMic").textContent="Start talking"; }
  function startRec(){ rec=new SR(); rec.lang="en-US"; rec.continuous=!AND; var t0=Date.now(); rec.interimResults=true; base=E("fvText").value.replace(/[\s,]+$/,"").trim(); if(base) base+=", ";
    rec.onresult=function(ev){ var fin="", mid=""; for(var i=0;i<ev.results.length;i++){ var t=ev.results[i][0].transcript.trim(); if(ev.results[i].isFinal) fin+=t+", "; else mid+=t+" "; } E("fvText").value=base+(fin+mid).trim(); clearTimeout(tmr); tmr=setTimeout(read,250); };
    rec.onerror=function(ev){ if(ev.error==="no-speech"||ev.error==="aborted") return; stop(); showMsg("fvMsg","err",ev.error==="not-allowed"||ev.error==="service-not-allowed"?"The microphone is blocked here. Tap the box and use the microphone on your phone's keyboard.":"The microphone stopped ("+ev.error+"). Use the keyboard's microphone instead."); };
    rec.onend=function(){ if(!wantOn){ stop(); return; } quick=Date.now()-t0<700?quick+1:0; if(quick>3){ stop(); quick=0; showMsg("fvMsg","err","The microphone won't stay on here. Tap the box and use the microphone on your phone's keyboard."); return; } startRec(); };
    try{ rec.start(); on=true; E("fvMic").classList.add("on"); E("fvMic").textContent="Listening. Tap when done"; }catch(e){ stop(); } }
  E("fvMic").onclick=function(){ if(on){ stop(); read(); } else { E("fvMsg").className="msg"; wantOn=true; quick=0; startRec(); } };
  E("fvBtn").onclick=function(){ E("fvModal").style.display="block"; read(); };
  E("fvClose").onclick=function(){ stop(); E("fvModal").style.display="none"; };
  E("fvClear").onclick=function(){ stop(); E("fvText").value=""; R=null; draw(); };
  E("fvAdd").onclick=function(){ stop(); if(E("fvAdd").disabled||!R) return; R.items.forEach(function(r){ ITEMS.push(FV.toItem(r,nextMark())); }); E("fvText").value=""; R=null; draw(); E("fvModal").style.display="none"; renderItems(); saveDraft(); };
})();
