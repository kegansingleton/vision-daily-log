/* Vision fitting drawing tool, shared by fitting.html (crew), fab.html (outside customers) and fabrequests.html (review).
   Change a fitting here and all three change. The page supplies: #addBtn #items #cnt #barCnt #supAdd #sups #supCnt, and saveDraft().
   window.VM_HIDE_LBS=true hides shop pounds (customer page). Load after those elements exist. */
document.body.insertAdjacentHTML("beforeend",`<div class="modal" id="supModal"><div class="box" style="max-width:560px">
  <h2>Hardware &amp; supplies <button class="btn btn-g btn-s" id="spClose">Close</button></h2>
  <div class="seg" id="spCats" style="flex-wrap:wrap"></div>
  <label>Item</label><select id="spItem"></select>
  <div id="spOther" style="display:none"><label>What is it?</label><input type="text" id="spName" placeholder="Describe the item"></div>
  <div id="spSizeW"><label>Size</label><select id="spSize"></select></div>
  <div id="spModeW"><label>How</label><div class="seg" id="spMode"></div></div>
  <div id="spLenW"><label id="spLenL">Length</label><input type="text" id="spLen" placeholder='e.g. 3/4", 24"'></div>
  <div class="g2">
    <div><label id="spQtyL">Qty</label><input type="number" id="spQty" inputmode="numeric" min="1" value="1"></div>
    <div><label>Unit</label><select id="spUnit"></select></div>
  </div>
  <label>Note (optional)</label><input type="text" id="spNote" placeholder="e.g. HDG, for 3/8 rod, color">
  <label>Photo (optional) — show the shop exactly what you need</label>
  <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
    <label class="btn btn-g btn-s" style="margin:0;cursor:pointer">&#128247; Take photo<input type="file" id="spCam" accept="image/*" capture="environment" style="display:none"></label>
    <label class="btn btn-g btn-s" style="margin:0;cursor:pointer">&#128444;&#65039; Gallery / file<input type="file" id="spFile" accept="image/*" style="display:none"></label>
    <button type="button" class="btn btn-g btn-s" id="spPhX" style="display:none;color:#b91c1c;border-color:#b91c1c">Remove photo</button>
  </div>
  <img id="spImg" alt="" style="display:none;max-width:100%;max-height:220px;margin-top:8px;border:1px solid #e5e7eb;border-radius:8px">
  <div class="msg" id="spMsg"></div>
  <div class="row-b"><button class="btn btn-g" id="spCancel">Cancel</button><button class="btn btn-p" id="spSave">Add to ticket</button></div>
</div></div>
<div class="modal" id="typeModal"><div class="box">
  <h2>Pick a fitting <button class="btn btn-g btn-s" id="tmClose">Close</button></h2>
  <div class="types" id="typeGrid"></div>
</div></div>

<div class="modal" id="edModal"><div class="box">
  <h2><span id="edTitle">Fitting</span><button class="btn btn-g btn-s" id="edType">Change type</button></h2>
  <div class="edgrid">
    <div>
      <div class="g3">
        <div><label>Mark / tag</label><input type="text" id="eMark" placeholder="F-1"></div>
        <div><label>Qty</label><input type="number" id="eQty" inputmode="numeric" min="1" value="1"></div>
        <div><label>Gauge</label><select id="eGa"></select></div>
      </div>
      <div id="eDims"></div>
      <div id="eSketch" style="display:none">
        <label>Sketch it (finger or mouse)</label>
        <canvas class="sk" id="skc" width="700" height="480"></canvas>
        <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap"><button class="btn btn-g btn-s" id="skUndo">Undo</button><button class="btn btn-g btn-s" id="skClear">Clear</button><label class="btn btn-g btn-s" style="margin:0;color:var(--vm)">&#128247; Photo of a paper sketch<input type="file" id="skPhoto" accept="image/*" style="display:none"></label></div>
        <img id="skImg" style="max-width:100%;margin-top:6px;border-radius:8px;display:none">
        <label>Describe it (sizes, what it connects to)</label><textarea id="skDesc" rows="3"></textarea>
      </div>
      <label>Connections</label><div id="eConn" class="conn"></div>
      <label>Liner</label><select id="eLiner"></select>
      <label>Dimensions are</label><select id="eDimsAre"><option>Sheet metal (outside)</option><option>Inside clear — add liner</option></select>
      <label>Notes for this fitting</label><textarea id="eNotes" rows="2" placeholder="e.g. 2&quot; standing seam, insulate, access door"></textarea>
    </div>
    <div>
      <div class="prev"><div id="ePrev"></div><div class="est" id="eEst"></div></div>
    </div>
  </div>
  <div class="msg" id="edMsg"></div>
  <div class="row-b"><button class="btn btn-g" id="edCancel">Cancel</button><button class="btn btn-p" id="edSave">Save fitting</button></div>
</div></div>`);
/* ===================== Fitting geometry, drawings & weights =====================
   All dims in inches. Each type: fields [key,label,default,kind] (kind n=number, s=select:opts, b=checkbox),
   draw(d) -> primitives in inch coords (y down), area(d) -> sq in of sheet (before seam allowance). */
var GA_LB={"26":0.906,"24":1.156,"22":1.406,"20":1.656,"18":2.156,"16":2.656};
var GAUGES=["26","24","22","20","18","16"];
var CONN_R=["TDF","TDC","S&D","Raw",'1" in','1" out','2" in','2" out',"Inside tap","Outside tap","Ductmate / angle flange","Bar slip","Cap / closed"],
    CONN_O=["Crimp","Bead","Crimp & bead","Raw","Spin-in","Spiral coupling",'1" in','1" out','2" in','2" out',"Inside tap","Outside tap","Cap / closed"];
/* flat-side options for transitions: [label, vertical(top|bottom|c), horizontal(left|right|c)] */
var FLAT=[["Concentric (no flat side)","c","c"],["Flat top","top","c"],["Flat bottom","bottom","c"],["Flat left","c","left"],["Flat right","c","right"],["Flat top & left","top","left"],["Flat top & right","top","right"],["Flat bottom & left","bottom","left"],["Flat bottom & right","bottom","right"]];
function flatOf(v){ return FLAT.filter(function(f){return f[0]===v;})[0]||FLAT[0]; }
function shiftV(fl,a,b){ return fl[1]==="top"?0:(fl[1]==="bottom"?(a-b):(a-b)/2); }
function shiftH(fl,a,b){ return fl[2]==="left"?0:(fl[2]==="right"?(a-b):(a-b)/2); }
function q4(n){ return Math.round(n*4)/4; }
/* straight duct: full joint off a 60" sheet, less what each end's connection uses (TDF 56-1/4", S&D 59", raw 60") */
var JOINT_TAKE={"TDF":1.875,"TDC":1.875,"S&D":0.5};
function jointLen(c){ c=c||{}; var take=0; ["End 1","End 2"].forEach(function(e){ take+=JOINT_TAKE[c[e]||"TDF"]||0; }); return 60-take; }
var LINERS=["None",'1/2"','1"','1-1/2"','2"'];
var SEAM=1.15; /* +15% for seams, connections, waste */
function rad(a){return a*Math.PI/180;}
function arcPts(cx,cy,r,a0,a1,n){ var p=[]; n=n||24; for(var i=0;i<=n;i++){ var a=rad(a0+(a1-a0)*i/n); p.push([cx+r*Math.cos(a),cy-r*Math.sin(a)]); } return p; }
function P(pts,o){ return Object.assign({t:"poly",pts:pts,closed:true},o||{}); }
function Ln(a,b,o){ return Object.assign({t:"poly",pts:[a,b],closed:false},o||{}); }
function D(a,b,off,label){ return {t:"dim",a:a,b:b,off:off,label:label}; }
function T(p,s,o){ return Object.assign({t:"text",p:p,s:s},o||{}); }
function f1(n){ n=+n||0; return (Math.round(n*100)/100)+'"'; }

var FT=[
 {k:"straight",name:"Straight duct",grp:"Rectangular",phase:"1230",ends:[["End 1","r"],["End 2","r"]],
  fields:[["W","Width",24],["H","Height",12],["L","Length",56.25,null,function(d,c){ return jointLen(c); },"full joint from connections"]],
  draw:function(d){ var g=Math.max(d.W,d.H)*0.5+6; var x2=d.L+g;
    return [P([[0,0],[d.L,0],[d.L,d.H],[0,d.H]]),T([d.L/2,d.H/2],"SIDE",{c:1,muted:1}),D([0,0],[d.L,0],-18,f1(d.L)),D([0,d.H],[0,0],-18,f1(d.H)),
      P([[x2,0],[x2+d.W,0],[x2+d.W,d.H],[x2,d.H]]),T([x2+d.W/2,d.H/2],"FACE",{c:1,muted:1}),D([x2,d.H],[x2+d.W,d.H],18,f1(d.W))]; },
  area:function(d){return 2*(d.W+d.H)*d.L;}, max:function(d){return Math.max(d.W,d.H);}, desc:function(d){return d.W+"x"+d.H+" × "+d.L+'" long'+(d.CUT?" (cut joint)":"");}},
 {k:"elbow",name:"Radius elbow",grp:"Rectangular",phase:"1250",ends:[["Inlet","r"],["Outlet","r"]],
  fields:[["W","Width (in the turn)",24],["H","Depth",12],["A","Angle °",90],["CLR","Centerline radius",36,null,function(d){return q4(1.5*d.W);},"auto 1.5 × width"],["T1","Throat — inlet side",2],["T2","Throat — outlet side",2]],
  draw:function(d){ var R=Math.max(0,d.CLR-d.W/2), O=R+d.W, A=Math.min(Math.max(d.A,5),180), a=rad(A), tx=-Math.sin(a), ty=-Math.cos(a);
    var Ra=[R*Math.cos(a),-R*Math.sin(a)], Oa=[O*Math.cos(a),-O*Math.sin(a)], t1=d.T1||0, t2=d.T2||0;
    var pts=[[R,t1],[O,t1]].concat(arcPts(0,0,O,0,A,30)).concat([[Oa[0]+tx*t2,Oa[1]+ty*t2],[Ra[0]+tx*t2,Ra[1]+ty*t2]]).concat(arcPts(0,0,R,A,0,30));
    var pr=[P(pts),Ln([0,0],[R,0],{dash:1}),Ln([0,0],Ra,{dash:1}),D([R,t1],[O,t1],18,f1(d.W)),Object.assign(D([0,0],[R,0],22,"throat R "+f1(R)),{keep:1}),
      T([O*0.55*Math.cos(a/2),-O*0.55*Math.sin(a/2)],A+"° · CLR "+f1(d.CLR),{c:1}),T([O*0.5,-O*1.05],"Depth "+f1(d.H),{c:1,muted:1})];
    if(t1>0) pr.push(D([O,0],[O,t1],18,f1(t1)));
    if(t2>0) pr.push(D(Oa,[Oa[0]+tx*t2,Oa[1]+ty*t2],18,f1(t2)));
    if(t1>0) pr.push(Ln([R,0],[O,0],{thin:1,dash:1})); if(t2>0) pr.push(Ln(Ra,Oa,{thin:1,dash:1}));
    return pr; },
  area:function(d){ var th=rad(d.A), R=Math.max(0,d.CLR-d.W/2); return 2*(d.A/360*Math.PI*(Math.pow(R+d.W,2)-R*R))+d.H*th*(R+d.W)+d.H*th*R+2*(d.W+d.H)*((d.T1||0)+(d.T2||0)); },
  max:function(d){return Math.max(d.W,d.H);}, desc:function(d){return d.W+"x"+d.H+" "+d.A+"° elbow, CLR "+d.CLR+'", throats '+(d.T1||0)+'"/'+(d.T2||0)+'"';}},
 {k:"sqelbow",name:"Square elbow (vanes)",grp:"Rectangular",phase:"1250",ends:[["Inlet","r"],["Outlet","r"]],
  fields:[["W1","Inlet width",24],["W2","Outlet width",24],["H","Depth",12],["T1","Throat — inlet side",2],["T2","Throat — outlet side",2],["V","Turning vanes","Yes","s:Yes,No"]],
  draw:function(d){ var a=d.W1, b=d.W2, e1=d.T1||0, e2=d.T2||0;
    var pr=[P([[0,0],[a+e2,0],[a+e2,b],[a,b],[a,b+e1],[0,b+e1]]),D([0,b+e1],[a,b+e1],18,f1(a)),D([a+e2,0],[a+e2,b],18,f1(b)),T([a/2+4,b/2],"Depth "+f1(d.H),{c:1,muted:1}),
      T([a/2,b+e1-3],"IN",{c:1,muted:1}),T([a+e2-5,b/2-10],"OUT",{c:1,muted:1})];
    if(e1>0) pr.push(D([a,b],[a,b+e1],18,f1(e1)),Ln([0,b],[a,b],{thin:1,dash:1})); if(e2>0) pr.push(D([a,b],[a+e2,b],18,f1(e2)),Ln([a,0],[a,b],{thin:1,dash:1}));
    if(d.V==="Yes"){ var n=Math.max(3,Math.round(Math.max(a,b)/4)); for(var i=1;i<n;i++){ var t=i/n, cx=a*t, cy=b*t, r=Math.min(a,b)*0.12; pr.push({t:"poly",pts:arcPts(cx+r,cy+r,r,90,180,8),closed:false,thin:1}); } }
    return pr; },
  area:function(d){return 2*d.W1*d.W2+d.H*(d.W1+d.W2)*1.4+2*((d.W1+d.H)*(d.T1||0)+(d.W2+d.H)*(d.T2||0));}, max:function(d){return Math.max(d.W1,d.W2,d.H);}, desc:function(d){return d.W1+"→"+d.W2+" x"+d.H+" square elbow"+(d.V==="Yes"?" w/ vanes":"")+', throats '+(d.T1||0)+'"/'+(d.T2||0)+'"';}},
 {k:"offset",name:"Offset",grp:"Rectangular",phase:"1250",ends:[["Inlet","r"],["Outlet","r"]],
  fields:[["W","Width (offset side)",24],["H","Depth",12],["L","Length",36],["O","Offset",12]],
  draw:function(d){ var L=d.L, O=d.O, W=d.W, s=L*0.18;
    return [P([[0,0],[s,0],[L-s,O],[L,O],[L,O+W],[L-s,O+W],[s,W],[0,W]]),D([0,W],[0,0],-18,f1(W)),D([0,O+W],[L,O+W],18,f1(L)),D([L,0],[L,O],18,"Off "+f1(O)),Ln([s,0],[L,0],{dash:1}),T([L/2,-6],"Depth "+f1(d.H),{c:1,muted:1})]; },
  area:function(d){return 2*(d.W+d.H)*Math.sqrt(d.L*d.L+d.O*d.O);}, max:function(d){return Math.max(d.W,d.H);}, desc:function(d){return d.W+"x"+d.H+", "+d.O+'" offset in '+d.L+'"';}},
 {k:"trans",name:"Transition",grp:"Rectangular",phase:"1250",ends:[["Inlet","r"],["Outlet","r"]],
  fields:[["W1","Inlet width",24],["H1","Inlet height",12],["W2","Outlet width",18],["H2","Outlet height",12],["L","Length",24],["AL","Flat side(s)","Concentric (no flat side)","s:Concentric (no flat side),Flat top,Flat bottom,Flat left,Flat right,Flat top & left,Flat top & right,Flat bottom & left,Flat bottom & right"]],
  draw:function(d){ var L=d.L, fl=flatOf(d.AL), y2=shiftV(fl,d.H1,d.H2), gy=d.H1+Math.max(14,d.H1*0.7), sx=shiftH(fl,d.W1,d.W2);
    return [P([[0,0],[L,y2],[L,y2+d.H2],[0,d.H1]]),T([L/2,d.H1/2],"SIDE · flow →",{c:1,muted:1}),D([0,d.H1],[0,0],-18,f1(d.H1)),D([L,y2],[L,y2+d.H2],18,f1(d.H2)),Object.assign(D([0,Math.min(0,y2)],[L,Math.min(0,y2)],-14,f1(L)),{keep:1}),
      P([[0,gy],[L,gy+sx],[L,gy+sx+d.W2],[0,gy+d.W1]]),T([L/2,gy+d.W1/2],"TOP VIEW",{c:1,muted:1}),T([L/2,gy+Math.min(0,sx)-4],"left",{c:1,muted:1}),T([L/2,gy+Math.max(d.W1,sx+d.W2)+8],"right",{c:1,muted:1}),
      D([0,gy+d.W1],[0,gy],-18,f1(d.W1)),D([L,gy+sx],[L,gy+sx+d.W2],18,f1(d.W2))]; },
  area:function(d){return (2*(d.W1+d.H1)+2*(d.W2+d.H2))/2*Math.sqrt(d.L*d.L+Math.pow(Math.max(Math.abs(d.W1-d.W2),Math.abs(d.H1-d.H2))/2,2));},
  max:function(d){return Math.max(d.W1,d.H1,d.W2,d.H2);}, desc:function(d){return d.W1+"x"+d.H1+" → "+d.W2+"x"+d.H2+" × "+d.L+'" ('+String(d.AL).toLowerCase()+")";}},
 {k:"endcap",name:"End cap",grp:"Rectangular",phase:"1250",ends:[["Open end","r"]],
  fields:[["W","Width",24],["H","Height",12],["DP","Cap depth",2]],
  draw:function(d){ return [P([[0,0],[d.W,0],[d.W,d.H],[0,d.H]]),Ln([0,0],[d.W,d.H],{thin:1}),Ln([d.W,0],[0,d.H],{thin:1}),D([0,d.H],[d.W,d.H],18,f1(d.W)),D([0,d.H],[0,0],-18,f1(d.H)),T([d.W/2,d.H*0.3],"Cap depth "+f1(d.DP),{c:1})]; },
  area:function(d){return d.W*d.H+2*(d.W+d.H)*d.DP;}, max:function(d){return Math.max(d.W,d.H);}, desc:function(d){return d.W+"x"+d.H+" end cap";}},
 {k:"tee",name:"Tee",grp:"Rect branches",phase:"1250",ends:[["Main in","r"],["Main out","r"],["Branch","r"]],
  fields:[["W","Main width",24],["H","Main depth",12],["L","Main length",36],["WB","Branch width",12],["HB","Branch depth",12],["LB","Branch length",8]],
  draw:function(d){ var x0=(d.L-d.WB)/2;
    return [P([[0,0],[x0,0],[x0,-d.LB],[x0+d.WB,-d.LB],[x0+d.WB,0],[d.L,0],[d.L,d.W],[0,d.W]]),D([0,d.W],[d.L,d.W],18,f1(d.L)),D([0,d.W],[0,0],-18,f1(d.W)),D([x0,-d.LB],[x0+d.WB,-d.LB],-16,f1(d.WB)),D([x0+d.WB,-d.LB],[x0+d.WB,0],18,f1(d.LB)),
      T([d.L/2,d.W/2],"Depth "+f1(d.H)+" / branch "+f1(d.HB),{c:1,muted:1})]; },
  area:function(d){return 2*(d.W+d.H)*d.L+2*(d.WB+d.HB)*d.LB;}, max:function(d){return Math.max(d.W,d.H);}, desc:function(d){return d.W+"x"+d.H+" main × "+d.L+'", '+d.WB+"x"+d.HB+" branch";}},
 {k:"wye",name:"Wye (45°)",grp:"Rect branches",phase:"1250",ends:[["Inlet","r"],["Run","r"],["Branch","r"]],
  fields:[["W","Inlet width",24],["H","Depth",12],["W1","Run outlet width",16],["W2","Branch width",12],["L","Run length",30],["LB","Branch length",18]],
  draw:function(d){ var c=Math.SQRT1_2, P0=[0,d.W], P1=[P0[0]+d.LB*c,P0[1]+d.LB*c], n=[c,-c], P2=[P1[0]+n[0]*d.W2,P1[1]+n[1]*d.W2], t=(P2[1]-d.W1)/c, P3=[P2[0]-t*c,d.W1];
    var Y=function(p){return [p[0],-p[1]];};
    return [P([[0,0],[d.L,0],[d.L,d.W1],P3,P2,P1,P0].map(Y)),D(Y([0,0]),Y([d.L,0]),18,f1(d.L)),D(Y([0,0]),Y([0,d.W]),18,f1(d.W)),D(Y([d.L,0]),Y([d.L,d.W1]),-18,f1(d.W1)),D(Y(P1),Y(P2),16,f1(d.W2)),T([d.L*0.45,-d.W1*0.4],"Depth "+f1(d.H),{c:1,muted:1})]; },
  area:function(d){return 2*(d.W+d.H)*d.L+2*(d.W2+d.H)*d.LB;}, max:function(d){return Math.max(d.W,d.H);}, desc:function(d){return d.W+"x"+d.H+" wye, run "+d.W1+", branch "+d.W2;}},
 {k:"shoe",name:"Shoe tap / takeoff",grp:"Rect branches",phase:"1250",ends:[["Tap to main","r","Inside tap"],["Outlet","r"]],
  fields:[["W","Outlet width",12],["H","Outlet depth",10],["L","Height (length)",6],["S","Shoe (45° lead)",4]],
  draw:function(d){ return [Ln([-6,0],[d.W+d.S+6,0],{dash:1}),T([d.W+d.S+4,8],"main duct",{muted:1}),P([[0,0],[d.S+d.W,0],[d.S+d.W,-d.L],[d.S,-d.L]]),D([d.S,-d.L],[d.S+d.W,-d.L],-16,f1(d.W)),D([d.S+d.W,-d.L],[d.S+d.W,0],18,f1(d.L)),D([0,0],[d.S,0],16,"shoe "+f1(d.S)),T([d.S+d.W/2,-d.L/2],"Depth "+f1(d.H),{c:1,muted:1})]; },
  area:function(d){return 2*((2*d.W+d.S)/2*d.L)+d.H*(d.L+Math.sqrt(d.L*d.L+d.S*d.S));}, max:function(d){return Math.max(d.W,d.H);}, desc:function(d){return d.W+"x"+d.H+' shoe tap, '+d.L+'" high';}},
 {k:"boot",name:"Register boot",grp:"Rect branches",phase:"1250",ends:[["Inlet","o"],["Register","r"]],
  fields:[["D","Round inlet dia.",8],["W","Register width",12],["H","Register height",6],["L","Boot height",10]],
  draw:function(d){ var x0=(d.W-d.D)/2; return [P([[x0,0],[x0+d.D,0],[d.W,d.L],[0,d.L]]),D([x0,0],[x0+d.D,0],-16,"Ø"+f1(d.D)),D([0,d.L],[d.W,d.L],18,f1(d.W)),D([d.W,0],[d.W,d.L],18,f1(d.L)),T([d.W/2,d.L/2],"Reg. "+d.W+"x"+d.H,{c:1,muted:1})]; },
  area:function(d){return (Math.PI*d.D+2*(d.W+d.H))/2*d.L;}, max:function(d){return Math.max(d.W,d.H,d.D);}, desc:function(d){return "Ø"+d.D+" to "+d.W+"x"+d.H+" boot, "+d.L+'" high';}},
 {k:"rpipe",name:"Round pipe",grp:"Round",phase:"1230",ends:[["End 1","o"],["End 2","o"]],
  fields:[["D","Diameter",10],["L","Length",60]],
  draw:function(d){ return [P([[0,0],[d.L,0],[d.L,d.D],[0,d.D]]),Ln([0,d.D/2],[d.L,d.D/2],{dash:1}),D([0,0],[d.L,0],-16,f1(d.L)),D([0,d.D],[0,0],-18,"Ø"+f1(d.D))]; },
  area:function(d){return Math.PI*d.D*d.L;}, max:function(d){return d.D;}, round:1, desc:function(d){return "Ø"+d.D+" × "+d.L+'" pipe';}},
 {k:"relbow",name:"Round elbow (gored)",grp:"Round",phase:"1250",ends:[["Inlet","o"],["Outlet","o"]],
  fields:[["D","Diameter",10],["A","Angle °",90],["G","Gores (pieces)",5],["CLR","Centerline radius",15,null,function(d){return q4(1.5*d.D);},"auto 1.5 × dia."]],
  draw:function(d){ var R=d.CLR, ri=R-d.D/2, ro=R+d.D/2, A=Math.min(Math.max(d.A,5),180), n=Math.max(2,Math.round(d.G));
    var pr=[P(arcPts(0,0,ro,0,A,30).concat(arcPts(0,0,ri,A,0,30))),{t:"poly",pts:arcPts(0,0,R,0,A,30),closed:false,dash:1}];
    var seg=A/(n-1); for(var k=1;k<n;k++){ var a=rad(seg*(k-0.5)); pr.push(Ln([ri*Math.cos(a),-ri*Math.sin(a)],[ro*Math.cos(a),-ro*Math.sin(a)],{thin:1})); }
    pr.push(D([ri,0],[ro,0],16,"Ø"+f1(d.D))); pr.push(Object.assign(D([0,0],[R,0],36,"CLR "+f1(R)),{keep:1})); pr.push(T([ri*0.5*Math.cos(rad(A/2)),-ri*0.5*Math.sin(rad(A/2))],A+"° · "+n+" pc",{c:1}));
    return pr; },
  area:function(d){return Math.PI*d.D*rad(d.A)*d.CLR;}, max:function(d){return d.D;}, round:1, desc:function(d){return "Ø"+d.D+" "+d.A+"° "+d.G+"-pc elbow";}},
 {k:"reducer",name:"Round reducer",grp:"Round",phase:"1250",ends:[["Large end","o"],["Small end","o"]],
  fields:[["D1","Large dia.",12],["D2","Small dia.",8],["L","Length",12],["AL","Type","Concentric","s:Concentric,Eccentric"]],
  draw:function(d){ var y=d.AL==="Eccentric"?0:(d.D1-d.D2)/2; return [P([[0,0],[d.L,y],[d.L,y+d.D2],[0,d.D1]]),D([0,d.D1],[0,0],-18,"Ø"+f1(d.D1)),D([d.L,y],[d.L,y+d.D2],18,"Ø"+f1(d.D2)),D([0,d.D1],[d.L,d.D1],18,f1(d.L))]; },
  area:function(d){return Math.PI*(d.D1+d.D2)/2*d.L;}, max:function(d){return d.D1;}, round:1, desc:function(d){return "Ø"+d.D1+"→Ø"+d.D2+" × "+d.L+'" '+d.AL.toLowerCase()+" reducer";}},
 {k:"sq2r",name:"Square-to-round",grp:"Round",phase:"1250",ends:[["Rect end","r"],["Round end","o"]],
  fields:[["W","Rect width",24],["H","Rect height",12],["D","Round dia.",12],["L","Length",16],["AL","Flat side(s)","Concentric (no flat side)","s:Concentric (no flat side),Flat top,Flat bottom,Flat left,Flat right,Flat top & left,Flat top & right,Flat bottom & left,Flat bottom & right"]],
  draw:function(d){ var fl=flatOf(d.AL), gy=d.H+Math.max(14,d.H*0.7), yh=shiftV(fl,d.H,d.D), yw=shiftH(fl,d.W,d.D);
    return [P([[0,0],[d.L,yh],[d.L,yh+d.D],[0,d.H]]),T([d.L/2,d.H/2],"SIDE",{c:1,muted:1}),D([0,d.H],[0,0],-18,f1(d.H)),D([d.L,yh],[d.L,yh+d.D],18,"Ø"+f1(d.D)),Object.assign(D([0,Math.min(0,yh)],[d.L,Math.min(0,yh)],-14,f1(d.L)),{keep:1}),
      P([[0,gy],[d.L,gy+yw],[d.L,gy+yw+d.D],[0,gy+d.W]]),T([d.L/2,gy+d.W/2],"TOP VIEW",{c:1,muted:1}),T([d.L/2,gy+Math.min(0,yw)-4],"left",{c:1,muted:1}),D([0,gy+d.W],[0,gy],-18,f1(d.W))]; },
  area:function(d){return (2*(d.W+d.H)+Math.PI*d.D)/2*d.L;}, max:function(d){return Math.max(d.W,d.H,d.D);}, desc:function(d){return d.W+"x"+d.H+" to Ø"+d.D+" × "+d.L+'" ('+String(d.AL).toLowerCase()+")";}},
 {k:"spin",name:"Spin-in / collar",grp:"Round",phase:"1250",ends:[["Tap","o","Spin-in"],["Outlet","o"]],
  fields:[["D","Diameter",8],["L","Length",6],["DM","Damper","Yes","s:Yes,No"]],
  draw:function(d){ var pr=[P([[0,0],[d.D,0],[d.D,d.L],[0,d.L]]),P([[-1.5,d.L],[d.D+1.5,d.L],[d.D+1.5,d.L+1],[-1.5,d.L+1]]),D([0,0],[d.D,0],-16,"Ø"+f1(d.D)),D([d.D,0],[d.D,d.L],22,f1(d.L))];
    if(d.DM==="Yes") pr.push(Ln([0,d.L*0.65],[d.D,d.L*0.35],{thin:1}),T([d.D/2,d.L*0.3],"damper",{c:1,muted:1})); return pr; },
  area:function(d){return Math.PI*d.D*d.L;}, max:function(d){return d.D;}, round:1, desc:function(d){return "Ø"+d.D+" spin-in"+(d.DM==="Yes"?" w/ damper":"");}},
 {k:"roffset",name:"Round offset",grp:"Round",phase:"1250",v2:1,ends:[["Inlet","o"],["Outlet","o"]],
  fields:[["D","Diameter",10],["L","Length",30],["O","Offset",8]],
  draw:function(d){ var L=d.L, O=d.O, W=d.D, s=L*0.18; return [P([[0,0],[s,0],[L-s,O],[L,O],[L,O+W],[L-s,O+W],[s,W],[0,W]]),Ln([s,0],[s,W],{thin:1}),Ln([L-s,O],[L-s,O+W],{thin:1}),D([0,W],[0,0],-18,"Ø"+f1(W)),D([0,O+W],[L,O+W],18,f1(L)),D([L,0],[L,O],18,"Off "+f1(O)),Ln([s,0],[L,0],{dash:1})]; },
  area:function(d){return Math.PI*d.D*Math.sqrt(d.L*d.L+d.O*d.O);}, max:function(d){return d.D;}, round:1, desc:function(d){return "Ø"+d.D+", "+d.O+'" offset in '+d.L+'"';}},
 {k:"rcap",name:"Round end cap",grp:"Round",phase:"1250",v2:1,ends:[["Open end","o"]],
  fields:[["D","Diameter",10],["DP","Cap depth",2]],
  draw:function(d){ var R=d.D/2, x=d.D+Math.max(10,d.D*0.6); return [P(arcPts(R,R,R,0,360,40)),T([R,R],"FACE",{c:1,muted:1}),D([0,d.D],[d.D,d.D],18,"Ø"+f1(d.D)),P([[x,0],[x+d.DP,0],[x+d.DP,d.D],[x,d.D]]),Object.assign(D([x,d.D],[x+d.DP,d.D],18,"depth "+f1(d.DP)),{keep:1})]; },
  area:function(d){return Math.PI*d.D*d.D/4+Math.PI*d.D*d.DP;}, max:function(d){return d.D;}, round:1, desc:function(d){return "Ø"+d.D+" end cap, "+d.DP+'" deep';}},
 /* v91 (Kegan 12/26/2026). v2:1 = the customer page shows it only once the vision-fab service knows it. */
 {k:"flex",name:"Flex connector",grp:"Flex & UV guards",phase:"1250",v2:1,ends:[["End 1","r"],["End 2","r"]],
  fields:[["W","Duct width",24],["H","Duct height",12],["FW","Fabric width",3],["MW","Metal each side",3],["MT","Fabric","Neoprene","s:Neoprene,Hypalon (outdoor),Silicone (high temp),Vinyl"]],
  draw:function(d){ var L=d.FW+2*d.MW, k=Math.max(1,d.W/L/1.6), m=d.MW*k, f=d.FW*k, x=2*m+f, x2=x+Math.max(d.W,d.H)*0.5+8, z=[], n=6; for(var i=0;i<=n;i++) z.push([m+f*(i%2?0.75:0.25),d.H*i/n]);
    return [P([[0,0],[m,0],[m,d.H],[0,d.H]]),P([[m,0],[m+f,0],[m+f,d.H],[m,d.H]],{dash:1}),P([[m+f,0],[x,0],[x,d.H],[m+f,d.H]]),{t:"poly",pts:z,closed:false,thin:1},
      Object.assign(D([0,0],[m,0],-16,f1(d.MW)),{keep:1}),Object.assign(D([m,0],[m+f,0],-32,"fabric "+f1(d.FW)),{keep:1}),Object.assign(D([m+f,0],[x,0],-16,f1(d.MW)),{keep:1}),Object.assign(D([0,d.H],[x,d.H],18,"overall "+f1(L)),{keep:1}),
      P([[x2,0],[x2+d.W,0],[x2+d.W,d.H],[x2,d.H]]),T([x2+d.W/2,d.H/2],"FACE",{c:1,muted:1}),D([x2,d.H],[x2+d.W,d.H],18,f1(d.W)),Object.assign(D([x2+d.W,0],[x2+d.W,d.H],-18,f1(d.H)),{keep:1})]; },
  area:function(d){return 2*(d.W+d.H)*2*d.MW;}, max:function(d){return Math.max(d.W,d.H);}, desc:function(d){return d.W+"x"+d.H+" flex connector, "+d.MW+"-"+d.FW+"-"+d.MW+", "+String(d.MT).toLowerCase();}},
 {k:"flexr",name:"Round flex connector",grp:"Flex & UV guards",phase:"1250",v2:1,ends:[["End 1","o"],["End 2","o"]],
  fields:[["D","Diameter",12],["FW","Fabric width",3],["MW","Metal each side",3],["MT","Fabric","Neoprene","s:Neoprene,Hypalon (outdoor),Silicone (high temp),Vinyl"]],
  draw:function(d){ var m=d.MW, f=d.FW, x=2*m+f, k=Math.max(1,d.D/x), z=[], n=6; m*=k; f*=k; x*=k; for(var i=0;i<=n;i++) z.push([m+f*(i%2?0.75:0.25),d.D*i/n]);
    return [P([[0,0],[m,0],[m,d.D],[0,d.D]]),P([[m,0],[m+f,0],[m+f,d.D],[m,d.D]],{dash:1}),P([[m+f,0],[x,0],[x,d.D],[m+f,d.D]]),{t:"poly",pts:z,closed:false,thin:1},
      Object.assign(D([0,0],[m,0],-16,f1(d.MW)),{keep:1}),Object.assign(D([m,0],[m+f,0],-32,"fabric "+f1(d.FW)),{keep:1}),Object.assign(D([m+f,0],[x,0],-16,f1(d.MW)),{keep:1}),Object.assign(D([0,d.D],[x,d.D],18,"overall "+f1(d.FW+2*d.MW)),{keep:1}),Object.assign(D([0,d.D],[0,0],-18,"Ø"+f1(d.D)),{keep:1})]; },
  area:function(d){return Math.PI*d.D*2*d.MW;}, max:function(d){return d.D;}, round:1, desc:function(d){return "Ø"+d.D+" flex connector, "+d.MW+"-"+d.FW+"-"+d.MW+", "+String(d.MT).toLowerCase();}},
 {k:"uv",name:"UV guard (over flex)",grp:"Flex & UV guards",phase:"1250",v2:1,ends:[],
  fields:[["W","Duct width",24],["H","Duct height",12],["L","Guard length (along duct)",10],["G","Gap off the duct",1],["FL","Fastening flange",1],["SD","Covers","Top & both sides","s:Top & both sides,All 4 sides,Top only"]],
  draw:function(d){ var g=d.G, w=d.W, h=d.H, x2=w+2*g+Math.max(w,h)*0.5+10, t=[-g,-g], pr=[P([[0,0],[w,0],[w,h],[0,h]],{dash:1}),T([w/2,h/2],"duct "+w+"x"+h,{c:1,muted:1})];
    if(d.SD==="All 4 sides") pr.push({t:"poly",pts:[[-g,-g],[w+g,-g],[w+g,h+g],[-g,h+g],[-g,-g]],closed:false});
    else if(d.SD==="Top only") pr.push(Ln([-g,-g],[w+g,-g])); else pr.push({t:"poly",pts:[[-g,h],[-g,-g],[w+g,-g],[w+g,h]],closed:false});
    var yb=d.SD==="Top only"?0:(d.SD==="All 4 sides"?h+g:h), T0=-g;
    pr.push(Object.assign(D([-g,T0],[w+g,T0],-16,"guard "+f1(w+2*g)),{keep:1}),T([w/2,(d.SD==="All 4 sides"?h+g:h)+Math.max(3,h*0.18)],"END · gap "+f1(g),{c:1,muted:1}));
    pr.push(P([[x2,T0],[x2+d.L,T0],[x2+d.L,yb],[x2,yb]]),P([[x2-d.FL,0],[x2,0],[x2,Math.max(yb,0.5)],[x2-d.FL,Math.max(yb,0.5)]],{thin:1}),T([x2+d.L/2,d.SD==="Top only"?d.H*0.75:(T0+yb)/2],"SIDE",{c:1,muted:1}),Object.assign(D([x2,T0],[x2+d.L,T0],-16,f1(d.L)),{keep:1}),Object.assign(D([x2-d.FL,yb],[x2,yb],16,"flange "+f1(d.FL)),{keep:1}));
    if(d.SD!=="Top only") pr.push(Object.assign(D([x2+d.L,T0],[x2+d.L,yb],-18,f1(yb+g)),{keep:1})); return pr; },
  area:function(d){ var top=d.W+2*d.G, p=d.SD==="Top only"?top:(d.SD==="All 4 sides"?2*top+2*(d.H+2*d.G):top+2*(d.H+d.G)); return p*(d.L+d.G+d.FL); },
  max:function(d){return Math.max(d.W,d.H);}, desc:function(d){return "UV guard for "+d.W+"x"+d.H+" duct × "+d.L+'" long, '+String(d.SD).toLowerCase()+", "+d.G+'" gap';}},
 {k:"saddle",name:"Saddle tap (round on round)",grp:"Taps on round duct",phase:"1250",v2:1,ends:[["Outlet","o"]],
  fields:[["MD","Main duct dia.",16],["D","Tap dia.",8],["L","Tap length (throat side if 45°)",6],["FL","Saddle flange",1.5],["AN","Tap angle","90°","s:90°,45°"],["DM","Damper","No","s:No,Yes"]],
  check:function(d){ return d.D>d.MD?"The tap can't be bigger than the main duct.":""; },
  draw:function(d){ var R=d.MD/2, r=d.D/2, dip=R-Math.sqrt(Math.max(0,R*R-r*r)), a45=d.AN==="45°", c=Math.SQRT1_2, up=a45?(d.L+d.D)*c:d.L, half=Math.min(R*0.98,r+d.FL), a0=Math.acos(half/R)*180/Math.PI, sad=arcPts(R,R,R+0.35,a0,180-a0,16), x2=d.MD+Math.max(12,d.MD*0.8), ML=d.D*(a45?1.42:1)+2*d.FL+d.MD*0.7+(a45?up:0), xa=x2+d.MD*0.35+d.FL, w=a45?d.D/c:d.D;
    var pr=[P(arcPts(R,R,R,0,360,40)),T([R,R+1+dip*0.55],"main Ø"+f1(d.MD),{c:1}),P([[R-r,dip],[R-r,-up],[R+r,-up],[R+r,dip]]),{t:"poly",pts:sad,closed:false},T([R,d.MD+Math.max(3,d.MD*0.14)],"END",{c:1,muted:1}),Object.assign(D([R-r,-up],[R+r,-up],-16,"Ø"+f1(d.D)),{keep:1})];
    pr.push(P([[x2,0],[x2+ML,0],[x2+ML,d.MD],[x2,d.MD]]),T([x2+ML/2,d.MD+Math.max(3,d.MD*0.14)],"SIDE"+(d.DM==="Yes"?" · damper in tap":""),{c:1,muted:1}),{t:"poly",pts:arcPts(xa+w/2,0,1,0,180,16).map(function(q){return [xa+w/2+(q[0]-xa-w/2)*(w/2+d.FL),-q[1]*(dip+d.FL*0.6)];}),closed:false,thin:1});
    if(a45){ /* length is the short (throat) side; the end is cut square */ var e=[xa+up,-up], n=[xa+w+d.L*c,-d.L*c]; pr.push(P([[xa,0],e,n,[xa+w,0]]),Object.assign(D(n,[xa+w,0],-18,"throat "+f1(d.L)),{keep:1}),T([x2+ML/2,d.MD*0.6],"45° lateral",{c:1})); }
    else pr.push(P([[xa,0],[xa,-up],[xa+w,-up],[xa+w,0]]),Object.assign(D([xa+w,-up],[xa+w,0],-18,f1(d.L)),{keep:1}));
    if(d.DM==="Yes") pr.push(Ln([R-r,-up*0.35],[R+r,-up*0.65],{thin:1}));
    return pr; },
  area:function(d){ var r=d.D/2, R=d.MD/2, dip=R-Math.sqrt(Math.max(0,R*R-r*r)); return Math.PI*d.D*(d.L+dip/2+(d.AN==="45°"?r:0))+Math.PI*(Math.pow(r+d.FL,2)-r*r)*(d.AN==="45°"?1.42:1); },
  max:function(d){return d.D;}, round:1, desc:function(d){return "Ø"+d.D+" "+d.AN+" saddle tap on Ø"+d.MD+' main, '+d.L+'" '+(d.AN==="45°"?"throat":"long")+', '+d.FL+'" flange'+(d.DM==="Yes"?", w/ damper":"");}},
 {k:"sqsaddle",name:"Square tap off round",grp:"Taps on round duct",phase:"1250",v2:1,ends:[["Outlet","r"]],zero:["S"],
  fields:[["MD","Main duct dia.",20],["W","Tap width (across the main)",12],["H","Tap length (along the main)",12],["L","Tap height",6],["FL","Saddle flange",1.5],["S","Lead at 45° (inches, 0 = none)",0],["DM","Damper","No","s:No,Yes"]],
  check:function(d){ return d.W>d.MD?"The tap can't be wider than the main duct.":(d.S>d.L?"The 45° lead can't be bigger than the tap height.":""); },
  draw:function(d){ var R=d.MD/2, r=Math.min(R,d.W/2), dip=R-Math.sqrt(Math.max(0,R*R-r*r)), half=Math.min(R*0.98,r+d.FL), a0=Math.acos(half/R)*180/Math.PI, x2=d.MD+Math.max(12,d.MD*0.8), xa=x2+d.MD*0.35+d.FL+d.S, ML=d.H+d.S+2*d.FL+d.MD*0.7, S=d.S||0;
    var pr=[P(arcPts(R,R,R,0,360,40)),T([R,R+1+dip*0.55],"main Ø"+f1(d.MD),{c:1}),P([[R-r,dip],[R-r,-d.L],[R+r,-d.L],[R+r,dip]]),{t:"poly",pts:arcPts(R,R,R+0.35,a0,180-a0,16),closed:false},T([R,d.MD+Math.max(3,d.MD*0.14)],"END",{c:1,muted:1}),Object.assign(D([R-r,-d.L],[R+r,-d.L],-16,f1(d.W)),{keep:1}),
      P([[x2,0],[x2+ML,0],[x2+ML,d.MD],[x2,d.MD]]),T([x2+ML/2,d.MD+Math.max(3,d.MD*0.14)],"SIDE"+(d.DM==="Yes"?" · damper in tap":""),{c:1,muted:1}),P([[xa-S,dip],[xa-S,0],[xa,-S],[xa,-d.L],[xa+d.H,-d.L],[xa+d.H,dip]]),Object.assign(D([xa,-d.L],[xa+d.H,-d.L],-16,f1(d.H)),{keep:1}),Object.assign(D([xa+d.H,-d.L],[xa+d.H,0],-18,f1(d.L)),{keep:1})];
    if(S>0) pr.push(Object.assign(D([xa-S,0],[xa,0],26,"lead "+f1(S)),{keep:1})); if(d.DM==="Yes") pr.push(Ln([R-r,-d.L*0.35],[R+r,-d.L*0.65],{thin:1})); return pr; },
  area:function(d){ var R=d.MD/2, r=Math.min(R,d.W/2), dip=R-Math.sqrt(Math.max(0,R*R-r*r)), S=d.S||0; return 2*(d.W+d.H)*(d.L+dip/2)+S*S+0.42*S*d.W+2*d.FL*(d.W+d.H+S+2*d.FL); },
  max:function(d){return Math.max(d.W,d.H);}, desc:function(d){return d.W+"x"+d.H+" tap on Ø"+d.MD+' round main, '+d.L+'" high, '+d.FL+'" flange'+(d.S>0?", "+d.S+'" 45° lead':"")+(d.DM==="Yes"?", w/ damper":"");}},
 {k:"curb",name:"RTU curb adapter",grp:"RTU",phase:"1250",ends:[["Supply opening","r"],["Return opening","r"]],
  fields:[["OL","Old curb length (outside)",92],["OW","Old curb width (outside)",58],["NL","New unit curb length",88],["NW","New unit curb width",50],["HT","Adapter height",14],
    ["SW","Supply opening W",28],["SH","Supply opening H",14],["RW","Return opening W",28],["RH","Return opening H",18],["IN","Insulated","Yes","s:Yes,No"],["GSK","Gasket top & bottom","Yes","s:Yes,No"]],
  draw:function(d){ var ox=(d.OL-d.NL)/2, oy=(d.OW-d.NW)/2, pr=[P([[0,0],[d.OL,0],[d.OL,d.OW],[0,d.OW]],{dash:1}),P([[ox,oy],[ox+d.NL,oy],[ox+d.NL,oy+d.NW],[ox,oy+d.NW]])];
    var sx=ox+d.NL*0.12, sy=oy+(d.NW-d.SH)/2, rx=ox+d.NL*0.88-d.RW, ry=oy+(d.NW-d.RH)/2;
    pr.push(P([[sx,sy],[sx+d.SW,sy],[sx+d.SW,sy+d.SH],[sx,sy+d.SH]],{thin:1}),T([sx+d.SW/2,sy+d.SH/2],"S "+d.SW+"x"+d.SH,{c:1}),P([[rx,ry],[rx+d.RW,ry],[rx+d.RW,ry+d.RH],[rx,ry+d.RH]],{thin:1}),T([rx+d.RW/2,ry+d.RH/2],"R "+d.RW+"x"+d.RH,{c:1}));
    pr.push(Object.assign(D([0,0],[d.OL,0],-16,"old "+f1(d.OL)),{keep:1}),Object.assign(D([0,d.OW],[0,0],-18,"old "+f1(d.OW)),{keep:1}),Object.assign(D([ox,oy+d.NW],[ox+d.NL,oy+d.NW],-14,"new "+f1(d.NL)),{keep:1}),Object.assign(D([ox+d.NL,oy],[ox+d.NL,oy+d.NW],-14,"new "+f1(d.NW)),{keep:1}),
      T([d.OL/2,d.OW+10],"PLAN · height "+f1(d.HT)+(d.IN==="Yes"?" · insulated":""),{c:1,muted:1}));
    return pr; },
  area:function(d){ return (d.OL+d.OW+d.NL+d.NW)*d.HT + d.NL*d.NW + 2*(d.SW+d.SH+d.RW+d.RH)*d.HT; },
  max:function(d){return 100;}, desc:function(d){ return "Curb adapter "+d.OL+"x"+d.OW+" old → "+d.NL+"x"+d.NW+" new, "+d.HT+'" tall, S '+d.SW+"x"+d.SH+" / R "+d.RW+"x"+d.RH+(d.IN==="Yes"?", insulated":"")+(d.GSK==="Yes"?", gasket":""); }},
 {k:"sketch",name:"Freehand sketch / other",grp:"Other",phase:"1250",ends:[],fields:[["EL","Est. lbs (optional)",0]],
  draw:null, area:function(d){return 0;}, max:function(){return 0;}, desc:function(d){return "Custom — see sketch";}}
];
function ftype(k){ return FT.filter(function(t){return t.k===k;})[0]; }
function suggestGauge(t,d){ if(t.k==="curb") return "18"; var m=t.max(d); if(t.round) return m<=12?"26":m<=24?"24":m<=36?"22":"20"; return m<=12?"26":m<=30?"24":m<=54?"22":m<=84?"20":"18"; }
function estLbs(it){ var t=ftype(it.type); if(!t) return 0; if(t.k==="sketch") return (+it.d.EL||0)*(+it.qty||1); var a=t.area(it.d)/144*SEAM; return a*(GA_LB[it.gauge]||1.156)*(+it.qty||1); }

/* ===== SVG renderer: fits primitives into a w×h box with dimension lines ===== */
function renderSVG(prims,w,h){ w=w||360; h=h||250; var m=50, xs=[], ys=[], gx=[], gy=[];
  prims.forEach(function(p){ if(p.pts) p.pts.forEach(function(q){xs.push(q[0]);ys.push(q[1]); if(p.closed){gx.push(q[0]);gy.push(q[1]);} }); if(p.t==="dim"){ xs.push(p.a[0],p.b[0]); ys.push(p.a[1],p.b[1]); } });
  if(!gx.length){ gx=xs; gy=ys; }
  if(!xs.length) return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'"></svg>';
  var x0=Math.min.apply(null,xs), x1=Math.max.apply(null,xs), y0=Math.min.apply(null,ys), y1=Math.max.apply(null,ys);
  var bw=Math.max(x1-x0,1), bh=Math.max(y1-y0,1), s=Math.min((w-2*m)/bw,(h-2*m)/bh), ox=(w-bw*s)/2-x0*s, oy=(h-bh*s)/2-y0*s;
  var X=function(x){return +(ox+x*s).toFixed(1);}, Y=function(y){return +(oy+y*s).toFixed(1);};
  /* dims go on the outside: flip the offset away from the nearest shape's middle */
  var shapes=prims.filter(function(p){return p.t==="poly"&&p.closed;}).map(function(p){ var sx=0,sy=0; p.pts.forEach(function(q){sx+=q[0];sy+=q[1];}); return [X(sx/p.pts.length),Y(sy/p.pts.length)]; });
  var o=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" font-family="Arial,Helvetica,sans-serif"><rect width="'+w+'" height="'+h+'" fill="#ffffff"/>'];
  prims.forEach(function(p){
    if(p.t==="poly"){ var d=p.pts.map(function(q,i){return (i?"L":"M")+X(q[0])+" "+Y(q[1]);}).join(" ")+(p.closed?" Z":"");
      o.push('<path d="'+d+'" fill="'+(p.closed?"#eef3fa":"none")+'" stroke="'+(p.thin?"#64748b":"#1f2937")+'" stroke-width="'+(p.thin?1:1.8)+'"'+(p.dash?' stroke-dasharray="5 4"':'')+' stroke-linejoin="round"/>'); }
    else if(p.t==="text"){ o.push('<text x="'+X(p.p[0])+'" y="'+(Y(p.p[1])+4)+'" font-size="11" fill="'+(p.muted?"#64748b":"#1f2937")+'"'+(p.c?' text-anchor="middle"':'')+' font-weight="'+(p.muted?400:700)+'">'+escx(p.s)+'</text>'); }
    else if(p.t==="dim"){ var ax=X(p.a[0]), ay=Y(p.a[1]), bx=X(p.b[0]), by=Y(p.b[1]), dx=bx-ax, dy=by-ay, L=Math.sqrt(dx*dx+dy*dy)||1, nx=-dy/L, ny=dx/L, off=p.off;
      if(!p.keep&&shapes.length){ var mx0=(ax+bx)/2, my0=(ay+by)/2, best=null, bd=1e9; shapes.forEach(function(c){ var dd=(c[0]-mx0)*(c[0]-mx0)+(c[1]-my0)*(c[1]-my0); if(dd<bd){bd=dd;best=c;} });
        var side=nx*(mx0-best[0])+ny*(my0-best[1]); off=Math.abs(off)*(side>=0?1:-1); }
      var a2=[ax+nx*off,ay+ny*off], b2=[bx+nx*off,by+ny*off], ux=dx/L, uy=dy/L, ah=6;
      o.push('<g stroke="#c0392b" stroke-width="1" fill="#c0392b"><line x1="'+ax+'" y1="'+ay+'" x2="'+(a2[0]+nx*3*Math.sign(off))+'" y2="'+(a2[1]+ny*3*Math.sign(off))+'" stroke-dasharray="2 2"/><line x1="'+bx+'" y1="'+by+'" x2="'+(b2[0]+nx*3*Math.sign(off))+'" y2="'+(b2[1]+ny*3*Math.sign(off))+'" stroke-dasharray="2 2"/>'+
        '<line x1="'+a2[0]+'" y1="'+a2[1]+'" x2="'+b2[0]+'" y2="'+b2[1]+'"/>'+
        '<path d="M'+a2[0]+' '+a2[1]+' L'+(a2[0]+ux*ah+nx*2.5)+' '+(a2[1]+uy*ah+ny*2.5)+' L'+(a2[0]+ux*ah-nx*2.5)+' '+(a2[1]+uy*ah-ny*2.5)+' Z"/>'+
        '<path d="M'+b2[0]+' '+b2[1]+' L'+(b2[0]-ux*ah+nx*2.5)+' '+(b2[1]-uy*ah+ny*2.5)+' L'+(b2[0]-ux*ah-nx*2.5)+' '+(b2[1]-uy*ah-ny*2.5)+' Z"/></g>');
      var mx=(a2[0]+b2[0])/2+nx*9*Math.sign(off||1), my=(a2[1]+b2[1])/2+ny*9*Math.sign(off||1), ang=Math.atan2(dy,dx)*180/Math.PI; if(ang>89.9) ang-=180; if(ang<-90.1) ang+=180;
      o.push('<text x="'+mx.toFixed(1)+'" y="'+(my+4).toFixed(1)+'" font-size="12" font-weight="700" fill="#b91c1c" text-anchor="middle" transform="rotate('+ang.toFixed(1)+' '+mx.toFixed(1)+' '+(my).toFixed(1)+')" paint-order="stroke" stroke="#fff" stroke-width="3">'+escx(p.label)+'</text>'); }
  });
  o.push('</svg>'); return o.join(""); }
function escx(s){ return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
function drawItem(it,w,h){ var t=ftype(it.type); if(!t||!t.draw) return ""; try{ return renderSVG(t.draw(it.d),w,h); }catch(e){ return ""; } }
/* SVG → JPEG data URL (for the emailed / printed ticket) */
function svgToJpeg(svg,w,h){ return new Promise(function(res){ if(!svg){ res(""); return; } var img=new Image(); img.onload=function(){ var c=document.createElement("canvas"); c.width=w*1.5; c.height=h*1.5; var g=c.getContext("2d"); g.fillStyle="#fff"; g.fillRect(0,0,c.width,c.height); g.drawImage(img,0,0,c.width,c.height); res(c.toDataURL("image/jpeg",0.8)); }; img.onerror=function(){ res(""); }; img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg); }); }
function E(id){return document.getElementById(id);}
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function pad(n){return (n<10?"0":"")+n;}
function iso(d){return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());}
function addDays(d,n){var x=new Date(d);x.setDate(x.getDate()+n);return x;}
function nice(s){ s=String(s||"").slice(0,10); if(!s) return ""; var p=s.split("-"); return (+p[1])+"/"+(+p[2])+"/"+p[0]; }
function showMsg(id,cls,t){ var m=E(id); m.className="msg "+cls; m.textContent=t; }
var ITEMS=[], ED=null, EDI=-1;
/* ===== type picker ===== */
/* what the vision-fab service can take; older services don't say, so leave out the newer fittings */
function setTypes(list){ window.VM_TYPES=list||FT.filter(function(t){return !t.v2;}).map(function(t){return t.k;}); buildTypeGrid(); }
function defaults(t){ var d={}; t.fields.forEach(function(f){ d[f[0]]=f[3]?f[2]:+f[2]; }); var c0=connDefaults(t); t.fields.forEach(function(f){ if(f[4]) d[f[0]]=f[4](d,c0); }); return d; }
function connDefaults(t){ var c={}; (t.ends||[]).forEach(function(e){ c[e[0]]=e[2]||(e[1]==="o"?"Crimp":"TDF"); }); return c; }
function connText(it){ var t=ftype(it.type), c=it.conn||{}; if(typeof c==="string") return c; var ends=(t.ends||[]).map(function(e){return e[0];}); if(!ends.length) return "";
  var vals=ends.map(function(e){return c[e]||"";}); if(vals.every(function(v){return v===vals[0];})) return vals[0]+(ends.length>1?" all ends":"");
  return ends.map(function(e,i){return e+" "+vals[i];}).join(" / "); }
function buildTypeGrid(){ var groups={}; FT.forEach(function(t){ if(window.VM_TYPES&&window.VM_TYPES.indexOf(t.k)<0) return; (groups[t.grp]=groups[t.grp]||[]).push(t); });
  E("typeGrid").innerHTML=Object.keys(groups).map(function(g){ return '<div class="gh">'+esc(g)+'</div><div class="tg">'+groups[g].map(function(t){
    var pic=t.draw?renderSVG(t.draw(defaults(t)),240,150):'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 150"><rect width="240" height="150" fill="#fff"/><path d="M40 110 C70 40,110 130,150 60 S200 50,205 95" fill="none" stroke="#1f2937" stroke-width="3"/><text x="120" y="140" font-size="14" text-anchor="middle" fill="#64748b">✎</text></svg>';
    return '<button data-k="'+t.k+'">'+pic+esc(t.name)+'</button>'; }).join("")+'</div>'; }).join("");
  E("typeGrid").querySelectorAll("button").forEach(function(b){ b.onclick=function(){ pickType(b.getAttribute("data-k")); }; }); }
E("addBtn").onclick=function(){ EDI=-1; ED=null; E("typeModal").style.display="block"; };
E("tmClose").onclick=function(){ E("typeModal").style.display="none"; };
E("edType").onclick=function(){ E("typeModal").style.display="block"; };
function nextMark(){ var n=0; ITEMS.forEach(function(it){ var m=/^F-(\d+)$/i.exec(it.mark||""); if(m) n=Math.max(n,+m[1]); }); return "F-"+(n+1); }
function pickType(k){ var t=ftype(k); E("typeModal").style.display="none";
  if(ED&&EDI>-1&&ED.type!==k){ ED.type=k; ED.d=Object.assign(defaults(t),{}); ED.conn=connDefaults(t); ED.over={}; }
  else if(!ED){ ED={type:k,d:defaults(t),qty:1,mark:nextMark(),gauge:"",gaugeSet:false,conn:connDefaults(t),over:{},liner:"None",dimsAre:"Sheet metal (outside)",notes:"",sketch:"",photo:"",desc:""}; }
  else { ED.type=k; ED.d=defaults(t); ED.conn=connDefaults(t); ED.over={}; }
  openEditor(); }
/* ===== editor ===== */
function openEditor(){ var it=ED, t=ftype(it.type);
  E("edTitle").textContent=t.name; E("edMsg").className="msg";
  E("eMark").value=it.mark; E("eQty").value=it.qty;
  it.over=it.over||{}; if(typeof it.conn!=="object"||!it.conn){ var old=it.conn; it.conn=connDefaults(t); if(old) Object.keys(it.conn).forEach(function(k){ it.conn[k]=old; }); }
  var ends=t.ends||[], opt=function(list,v){ return list.map(function(c){return '<option'+(c===v?" selected":"")+'>'+esc(c)+'</option>';}).join(""); };
  var sameKind=ends.every(function(e){return e[1]===(ends[0]||[])[1];});
  E("eConn").innerHTML=!ends.length?'<div class="hint" style="padding:6px 0">'+(t.k==="sketch"?'Put connections in the description.':'No duct connections on this piece. Put how it fastens in the notes.')+'</div>':
    ((ends.length>1&&sameKind)?'<div class="cr all"><span>All ends</span><select data-all="1"><option value="">— set all —</option>'+opt(ends[0][1]==="o"?CONN_O:CONN_R,"")+'</select></div>':'')+
    ends.map(function(e){ var list=e[1]==="o"?CONN_O:CONN_R, v=it.conn[e[0]]||list[0]; if(list.indexOf(v)<0) list=list.concat([v]); return '<div class="cr"><span>'+esc(e[0])+'</span><select data-end="'+esc(e[0])+'">'+opt(list,v)+'</select></div>'; }).join("");
  E("eLiner").value=it.liner; E("eDimsAre").value=it.dimsAre; E("eNotes").value=it.notes;
  var isSk=t.k==="sketch"; E("eSketch").style.display=isSk?"block":"none";
  E("eDims").innerHTML=(isSk?'':'<div class="g3">')+t.fields.map(function(f){ var v=it.d[f[0]];
      if(f[3]&&f[3].indexOf("s:")===0) return '<div><label>'+esc(f[1])+'</label><select data-k="'+f[0]+'">'+f[3].slice(2).split(",").map(function(o){return '<option'+(o===v?" selected":"")+'>'+esc(o)+'</option>';}).join("")+'</select></div>';
      var au=f[4]?(' data-auto="1"'):'', lab=esc(f[1])+((isSk||/°|pieces|lbs/i.test(f[1]))?'':' (in)')+(f[4]?(it.over[f[0]]?' <span class="autoreset" data-reset="'+f[0]+'">'+(t.k==="straight"?"cut joint · ↺ full joint":"↺ "+esc(f[5]||"auto"))+'</span>':' <span style="font-weight:600;color:#1d4ed8">· '+esc(f[5]||"auto")+'</span>'):'');
      return '<div><label>'+lab+'</label><input type="number" step="any" inputmode="decimal" data-k="'+f[0]+'"'+au+' value="'+esc(v)+'"'+(f[4]&&!it.over[f[0]]?' style="background:#e8f1fd;border-color:#7aa7e0"':'')+'></div>'; }).join("")+(isSk?'':'</div>');
  if(isSk){ E("skDesc").value=it.desc||""; skLoad(it.sketch); E("skImg").src=it.photo||""; E("skImg").style.display=it.photo?"block":"none"; }
  if(!it.gaugeSet) it.gauge=t.draw?suggestGauge(t,it.d):"24"; E("eGa").value=it.gauge;
  E("edModal").style.display="block"; preview(); }
function readEditor(){ var it=ED, t=ftype(it.type);
  it.mark=E("eMark").value.trim(); it.qty=Math.max(1,parseInt(E("eQty").value,10)||1); it.liner=E("eLiner").value;
  E("eConn").querySelectorAll("[data-end]").forEach(function(el){ it.conn[el.getAttribute("data-end")]=el.value; }); it.dimsAre=E("eDimsAre").value; it.notes=E("eNotes").value.trim();
  E("eDims").querySelectorAll("[data-k]").forEach(function(el){ var k=el.getAttribute("data-k"); it.d[k]=el.tagName==="SELECT"?el.value:(parseFloat(el.value)||0); });
  t.fields.forEach(function(f){ if(f[4]&&!it.over[f[0]]){ var v=f[4](it.d,it.conn); it.d[f[0]]=v; var el=E("eDims").querySelector('[data-k="'+f[0]+'"]'); if(el&&document.activeElement!==el) el.value=v; } });
  if(t.k==="sketch"){ it.desc=E("skDesc").value.trim(); it.sketch=skData(); }
  if(t.k==="straight") it.d.CUT=!!it.over.L;
  if(!it.gaugeSet&&t.draw) it.gauge=suggestGauge(t,it.d); E("eGa").value=it.gauge; }
function preview(){ readEditor(); var it=ED, t=ftype(it.type);
  E("ePrev").innerHTML=t.draw?drawItem(it,360,250):'<div class="hint" style="padding:30px 14px;text-align:center">Your sketch and photo go to the shop as drawn.</div>';
  var lb=estLbs(it); E("eEst").innerHTML=(t.draw?esc(t.desc(it.d))+" · ":"")+it.qty+" pc · "+it.gauge+" ga"+(window.VM_HIDE_LBS?"":" · ≈ "+(Math.round(lb*10)/10)+" lb")+(it.liner!=="None"?" · liner "+esc(it.liner):"")+(t.draw?'<div class="hint">'+(it.gaugeSet?"Gauge set by you":"Gauge suggested from size (SMACNA-style) — change it if the job calls for different")+'</div>':''); }
["eMark","eQty","eLiner","eDimsAre","eNotes","skDesc"].forEach(function(id){ E(id).addEventListener("input",preview); E(id).addEventListener("change",preview); });
E("eDims").addEventListener("input",function(e){ var el=e.target; if(el.getAttribute&&el.getAttribute("data-auto")&&ED&&!ED.over[el.getAttribute("data-k")]){ ED.over[el.getAttribute("data-k")]=true; el.style.background=""; el.style.borderColor=""; var lab=el.parentNode.querySelector("label span"); if(lab){ lab.outerHTML='<span class="autoreset" data-reset="'+el.getAttribute("data-k")+'">'+(ED.type==="straight"?"cut joint · ↺ full joint":"↺ back to auto")+'</span>'; } } preview(); });
E("eDims").addEventListener("change",preview);
E("eDims").addEventListener("click",function(e){ var r=e.target.closest("[data-reset]"); if(!r||!ED) return; readEditor(); delete ED.over[r.getAttribute("data-reset")]; openEditor(); });
E("eConn").addEventListener("change",function(e){ var el=e.target; if(el.getAttribute("data-all")&&el.value){ E("eConn").querySelectorAll("[data-end]").forEach(function(s){ s.value=el.value; }); el.value=""; } preview(); });
E("eGa").onchange=function(){ ED.gauge=E("eGa").value; ED.gaugeSet=true; preview(); };
E("edCancel").onclick=function(){ E("edModal").style.display="none"; ED=null; };
E("edSave").onclick=function(){ readEditor(); var it=ED, t=ftype(it.type);
  if(t.draw){ var bad=t.fields.filter(function(f){ return !f[3]&&!(+it.d[f[0]]>0)&&(t.zero||[]).indexOf(f[0])<0; }); if(bad.length){ showMsg("edMsg","err","Fill in: "+bad.map(function(f){return f[1];}).join(", ")+"."); return; } var ck=t.check?t.check(it.d):""; if(ck){ showMsg("edMsg","err",ck); return; } }
  else if(!it.sketch&&!it.photo&&!it.desc){ showMsg("edMsg","err","Sketch it, add a photo, or describe it."); return; }
  if(!it.mark) it.mark=nextMark();
  if(EDI>-1) ITEMS[EDI]=it; else ITEMS.push(it);
  E("edModal").style.display="none"; ED=null; renderItems(); saveDraft(); };
/* ===== sketch pad ===== */
var SK=[], skCur=null, skBg=null;
var cv=E("skc"), cx=cv.getContext("2d");
function skDraw(){ cx.fillStyle="#fff"; cx.fillRect(0,0,cv.width,cv.height); cx.strokeStyle="#e5e7eb"; cx.lineWidth=1; for(var x=0;x<cv.width;x+=35){cx.beginPath();cx.moveTo(x,0);cx.lineTo(x,cv.height);cx.stroke();} for(var y=0;y<cv.height;y+=35){cx.beginPath();cx.moveTo(0,y);cx.lineTo(cv.width,y);cx.stroke();}
  if(skBg) cx.drawImage(skBg,0,0,cv.width,cv.height);
  cx.strokeStyle="#111"; cx.lineWidth=3.5; cx.lineCap="round"; cx.lineJoin="round";
  SK.forEach(function(s){ cx.beginPath(); s.forEach(function(p,i){ if(i) cx.lineTo(p[0],p[1]); else cx.moveTo(p[0],p[1]); }); if(s.length===1) cx.lineTo(s[0][0]+0.1,s[0][1]); cx.stroke(); }); }
function skPos(e){ var r=cv.getBoundingClientRect(); return [(e.clientX-r.left)*cv.width/r.width,(e.clientY-r.top)*cv.height/r.height]; }
cv.addEventListener("pointerdown",function(e){ e.preventDefault(); cv.setPointerCapture(e.pointerId); skCur=[skPos(e)]; SK.push(skCur); skDraw(); });
cv.addEventListener("pointermove",function(e){ if(!skCur) return; e.preventDefault(); skCur.push(skPos(e)); skDraw(); });
cv.addEventListener("pointerup",function(){ skCur=null; preview(); });
E("skUndo").onclick=function(){ SK.pop(); skDraw(); preview(); };
E("skClear").onclick=function(){ SK=[]; skBg=null; skDraw(); preview(); };
function skData(){ if(!SK.length&&!skBg) return ""; var c=document.createElement("canvas"); c.width=700; c.height=480; var g=c.getContext("2d"); g.drawImage(cv,0,0); return c.toDataURL("image/jpeg",0.7); }
function skLoad(data){ SK=[]; skBg=null; if(data){ var im=new Image(); im.onload=function(){ skBg=im; skDraw(); }; im.src=data; } skDraw(); }
E("skPhoto").onchange=function(){ var f=E("skPhoto").files[0]; if(!f) return; var rd=new FileReader(); rd.onload=function(e){ var im=new Image(); im.onload=function(){ var m=1100,w=im.width,h=im.height; if(Math.max(w,h)>m){ var s=m/Math.max(w,h); w=Math.round(w*s); h=Math.round(h*s); } var c=document.createElement("canvas"); c.width=w; c.height=h; c.getContext("2d").drawImage(im,0,0,w,h); ED.photo=c.toDataURL("image/jpeg",0.72); E("skImg").src=ED.photo; E("skImg").style.display="block"; preview(); }; im.src=e.target.result; }; rd.readAsDataURL(f); E("skPhoto").value=""; };
/* ===== list ===== */
function itemLine(it){ var t=ftype(it.type); return [t.draw?t.desc(it.d):(it.desc||"Custom"),connText(it),it.liner!=="None"?"liner "+it.liner+(it.dimsAre.indexOf("Inside")===0?" (dims clear inside)":""):"",it.gauge+" ga"].filter(Boolean).join(" · "); }
function renderItems(){
  var n=ITEMS.length, pcs=0, lb=0; ITEMS.forEach(function(it){ pcs+=it.qty; lb+=estLbs(it); });
  E("cnt").textContent=n?"("+n+")":""; E("barCnt").textContent=n+" fitting"+(n===1?"":"s")+" · "+pcs+" pc"+(window.VM_HIDE_LBS?"":" · ≈ "+Math.round(lb)+" lb")+(SUPS.length?" · "+SUPS.length+" supply line"+(SUPS.length===1?"":"s"):"");
  if(!n){ E("items").innerHTML='<div class="empty">Tap <b>+ Add fitting</b>. Pick the type, type the dimensions — it draws it for you.</div>'; return; }
  E("items").innerHTML=ITEMS.map(function(it,i){ var t=ftype(it.type);
    var pic=t.draw?drawItem(it,360,250):(it.sketch?'<img src="'+it.sketch+'">':(it.photo?'<img src="'+it.photo+'">':''));
    return '<div class="item"><div class="th">'+pic+'</div><div class="m"><div class="t"><span class="mark">'+esc(it.mark)+'</span>'+esc(t.name)+' <span style="color:#6b7280;font-weight:700">× '+it.qty+'</span></div><div class="s">'+esc(itemLine(it))+'</div>'+(it.notes?'<div class="s">'+esc(it.notes)+'</div>':'')+(window.VM_HIDE_LBS?'':'<div class="s">≈ '+(Math.round(estLbs(it)*10)/10)+' lb</div>')+'</div>'+
      '<div class="acts"><button class="btn btn-g btn-s" data-ed="'+i+'">Edit</button><button class="btn btn-g btn-s" data-dup="'+i+'">Copy</button><button class="btn btn-g btn-s" data-del="'+i+'" style="color:#b91c1c;border-color:#b91c1c">✕</button></div></div>'; }).join("");
}
E("items").addEventListener("click",function(e){ var b=e.target.closest("button"); if(!b) return;
  if(b.hasAttribute("data-ed")){ EDI=+b.getAttribute("data-ed"); ED=JSON.parse(JSON.stringify(ITEMS[EDI])); openEditor(); }
  else if(b.hasAttribute("data-dup")){ var c=JSON.parse(JSON.stringify(ITEMS[+b.getAttribute("data-dup")])); c.mark=nextMark(); ITEMS.splice(+b.getAttribute("data-dup")+1,0,c); renderItems(); saveDraft(); }
  else if(b.hasAttribute("data-del")){ if(confirm("Remove "+ITEMS[+b.getAttribute("data-del")].mark+"?")){ ITEMS.splice(+b.getAttribute("data-del"),1); renderItems(); saveDraft(); } } });
/* ===== Hardware & supplies ===== */
var ROD=['1/4"','3/8"','1/2"','5/8"','3/4"','1"'];
var SUPCAT=[
 {c:"Screws",items:[{n:'1/4" zip screws',len:"Length (optional)",u:["box","ea"]},{n:'1/4" tek screws',len:"Length (optional)",u:["box","ea"]},{n:'5/16" zip screws',len:"Length (optional)",u:["box","ea"]},{n:'5/16" tek screws',len:"Length (optional)",u:["box","ea"]},{n:"Super tek screws",len:"Length (optional)",u:["box","ea"]}]},
 {c:"Sealant & tape",items:[{n:"Duct sealer",u:["gal","5-gal pail","tube"]},{n:"Sikaflex",u:["tube","case"]},{n:"Tacky tape",u:["roll","box"]},{n:"RTU curb gasket",len:"Width / thickness (optional)",u:["roll","ft"]},{n:"Pookie brushes",u:["ea","box"]}]},
 {c:"Hangers & anchors",items:[{n:"Sammy — metal deck",s:ROD.slice(0,3),u:["ea","box"]},{n:"Sammy — wood",s:ROD.slice(0,3),u:["ea","box"]},{n:"Sammy — side winder",s:ROD.slice(0,3),u:["ea","box"]},{n:"Sammy — purlin",s:ROD.slice(0,3),u:["ea","box"]},{n:"Sammy — concrete",s:ROD.slice(0,3),u:["ea","box"]},{n:"Knock-in anchors",s:ROD.slice(0,4),u:["ea","box"]},{n:"Shot pins",len:"Length (optional)",u:["box","ea"]},{n:"Beam clamps",s:ROD.slice(0,4),u:["ea","box"]},{n:"Swivels",s:ROD.slice(0,4),u:["ea","box"]},{n:"Hanger strap",s:['1" × 22 ga','1" × 20 ga','1" × 18 ga','1-1/2" × 18 ga','2" × 16 ga'],m:{full:"Full 10' lengths",cut:"Cut to length",uf:"lengths"},u:["lengths","pcs"]}]},
 {c:"Rod & hardware",items:[{n:"All thread",s:ROD,m:{full:"Full 10' sticks",cut:"Cut to length"},u:["sticks","pcs"]},{n:"Bolts",s:ROD,len:"Bolt length",u:["ea","box"]},{n:"Nuts",s:ROD,u:["ea","box"]},{n:"Washers",s:ROD,u:["ea","box"]},{n:"Fender washers",s:ROD,u:["ea","box"]},{n:"Strut nuts (spring)",s:ROD.slice(0,4),u:["ea","box"]}]},
 {c:"Unistrut",items:[{n:'Unistrut 1-5/8" (P1000)',m:{full:"Full 20' sticks",cut:"Cut to length"},u:["sticks","pcs"]},{n:'Unistrut 1-5/8" deep (P1001)',m:{full:"Full 20' sticks",cut:"Cut to length"},u:["sticks","pcs"]},{n:'Unistrut 13/16" half (P4000)',m:{full:"Full 20' sticks",cut:"Cut to length"},u:["sticks","pcs"]}]},
 {c:"Other",items:[{n:"Other",other:1,len:"Size / length (optional)",u:["ea","box","ft","roll","gal"]}]}
];
var SUPS=[], SPI=-1, SPC=0, SPMODE="full", SPPHOTO="";
function spSetPhoto(d){ SPPHOTO=d||""; E("spImg").src=SPPHOTO; E("spImg").style.display=SPPHOTO?"block":"none"; E("spPhX").style.display=SPPHOTO?"":"none"; }
function spPick(inp){ var f=inp.files[0]; if(!f) return; var rd=new FileReader(); rd.onload=function(e){ var im=new Image(); im.onload=function(){ var m=900,w=im.width,h=im.height; if(Math.max(w,h)>m){ var k=m/Math.max(w,h); w=Math.round(w*k); h=Math.round(h*k); } var c=document.createElement("canvas"); c.width=w; c.height=h; c.getContext("2d").drawImage(im,0,0,w,h); spSetPhoto(c.toDataURL("image/jpeg",0.68)); }; im.src=e.target.result; }; rd.readAsDataURL(f); inp.value=""; }
E("spCam").onchange=function(){ spPick(E("spCam")); }; E("spFile").onchange=function(){ spPick(E("spFile")); }; E("spPhX").onclick=function(){ spSetPhoto(""); };
function supDef(cat,name){ var c=SUPCAT.filter(function(x){return x.c===cat;})[0]; return c?(c.items.filter(function(i){return i.n===name;})[0]||c.items[0]):null; }
function supText(x){ var d=supDef(x.cat,x.item)||{}; var nm=d.other?(x.name||"Other"):x.item;
  var bits=[x.size,nm]; if(d.m) bits.push(x.mode==="cut"?("cut to "+(x.len||"?")):d.m.full.toLowerCase()); else if(x.len) bits.push(x.len);
  return (x.qty+" "+x.unit+" · ")+bits.filter(Boolean).join(" ")+(x.note?" — "+x.note:""); }
function renderSups(){ E("supCnt").textContent=SUPS.length?"("+SUPS.length+")":"";
  if(!SUPS.length){ E("sups").innerHTML='<div class="empty">Screws, sealer, Sikaflex, tacky tape, gasket, sammys, knock-ins, shot pins, rod, bolts, nuts, washers, Unistrut…</div>'; return; }
  E("sups").innerHTML=SUPS.map(function(x,i){ return '<div class="item" style="padding:8px 10px"><div class="m"><div class="t" style="font-size:14.5px">'+esc(supText(x))+'</div><div class="s">'+esc(x.cat)+(x.photo?' · &#128247; photo':'')+'</div>'+(x.photo?'<img src="'+x.photo+'" style="max-width:140px;max-height:100px;border-radius:6px;margin-top:4px;border:1px solid #e5e7eb">':'')+'</div><div class="acts" style="flex-direction:row"><button class="btn btn-g btn-s" data-sed="'+i+'">Edit</button><button class="btn btn-g btn-s" data-sdel="'+i+'" style="color:#b91c1c;border-color:#b91c1c">✕</button></div></div>'; }).join(""); }
E("sups").addEventListener("click",function(e){ var b=e.target.closest("button"); if(!b) return;
  if(b.hasAttribute("data-sed")){ SPI=+b.getAttribute("data-sed"); openSup(SUPS[SPI]); }
  else if(b.hasAttribute("data-sdel")){ SUPS.splice(+b.getAttribute("data-sdel"),1); renderSups(); saveDraft(); renderItems(); } });
function spCatBtns(){ E("spCats").innerHTML=SUPCAT.map(function(c,i){ return '<button data-c="'+i+'"'+(i===SPC?' class="on"':'')+' style="flex:0 0 auto;padding:8px 10px;font-size:13px">'+esc(c.c)+'</button>'; }).join("");
  E("spCats").querySelectorAll("button").forEach(function(b){ b.onclick=function(){ SPC=+b.getAttribute("data-c"); spCatBtns(); spFillItems(); spItemChanged(); }; }); }
function spFillItems(sel){ E("spItem").innerHTML=SUPCAT[SPC].items.map(function(i){ return '<option'+(i.n===sel?" selected":"")+'>'+esc(i.n)+'</option>'; }).join(""); }
function spItemChanged(keep){ var d=supDef(SUPCAT[SPC].c,E("spItem").value);
  E("spOther").style.display=d.other?"block":"none";
  E("spSizeW").style.display=d.s?"block":"none"; if(d.s) E("spSize").innerHTML=d.s.map(function(z){return '<option'+(keep&&keep.size===z?" selected":"")+'>'+esc(z)+'</option>';}).join("");
  E("spModeW").style.display=d.m?"block":"none";
  if(d.m){ if(!keep) SPMODE="full"; E("spMode").innerHTML=["full","cut"].map(function(k){return '<button data-m="'+k+'"'+(SPMODE===k?' class="on"':'')+'>'+esc(d.m[k])+'</button>';}).join("");
    E("spMode").querySelectorAll("button").forEach(function(b){ b.onclick=function(){ SPMODE=b.getAttribute("data-m"); spItemChanged({size:E("spSize").value,unit:E("spUnit").value,keepMode:1}); }; }); }
  var showLen=d.m?(SPMODE==="cut"):!!d.len; E("spLenW").style.display=showLen?"block":"none"; E("spLenL").textContent=d.m?"Cut length (each piece)":(d.len||"Length");
  E("spQtyL").textContent=d.m?(SPMODE==="cut"?"Pieces":(d.m.uf?"Lengths":"Sticks")):"Qty";
  var units=d.m?[SPMODE==="cut"?"pcs":(d.m.uf||"sticks")]:d.u; E("spUnit").innerHTML=units.map(function(u){return '<option'+(keep&&keep.unit===u?" selected":"")+'>'+esc(u)+'</option>';}).join(""); }
function openSup(x){ E("spMsg").className="msg";
  if(x){ SPC=Math.max(0,SUPCAT.map(function(c){return c.c;}).indexOf(x.cat)); SPMODE=x.mode||"full"; } else { SPMODE="full"; }
  spCatBtns(); spFillItems(x?x.item:null); spItemChanged(x||null);
  spSetPhoto(x?(x.photo||""):""); E("spName").value=x?(x.name||""):""; E("spLen").value=x?(x.len||""):""; E("spQty").value=x?x.qty:1; E("spNote").value=x?(x.note||""):"";
  E("spSave").textContent=x?"Save":"Add to ticket"; E("supModal").style.display="block"; }
E("supAdd").onclick=function(){ SPI=-1; openSup(null); };
E("spClose").onclick=E("spCancel").onclick=function(){ E("supModal").style.display="none"; };
E("spItem").onchange=function(){ spItemChanged(); };
E("spSave").onclick=function(){ var cat=SUPCAT[SPC].c, d=supDef(cat,E("spItem").value), q=parseFloat(E("spQty").value)||0;
  var x={cat:cat,item:d.n,name:d.other?E("spName").value.trim():"",size:d.s?E("spSize").value:"",mode:d.m?SPMODE:"",len:E("spLen").value.trim(),qty:q,unit:E("spUnit").value,note:E("spNote").value.trim(),photo:SPPHOTO};
  if(d.other&&!x.name){ showMsg("spMsg","err","Describe the item."); return; }
  if(!(q>0)){ showMsg("spMsg","err","Enter a quantity."); return; }
  if(d.m&&SPMODE==="cut"&&!x.len){ showMsg("spMsg","err","Enter the cut length."); return; }
  if(!(d.m&&SPMODE==="cut")&&!(d.len)) x.len="";
  if(SPI>-1) SUPS[SPI]=x; else SUPS.push(x);
  E("supModal").style.display="none"; renderSups(); saveDraft(); renderItems(); if(SPI<0){ E("supAdd").textContent="+ Add another"; } };
function groupsOf(list){ var g={}; (list||ITEMS).forEach(function(it){ var t=ftype(it.type), k=t.phase+"|"+it.gauge; g[k]=g[k]||{phase:t.phase,gauge:it.gauge,lbs:0,pcs:0,liner:{}}; g[k].lbs+=estLbs(it); g[k].pcs+=it.qty; if(it.liner!=="None") g[k].liner[it.liner]=(g[k].liner[it.liner]||0)+it.qty; }); return Object.keys(g).map(function(k){return g[k];}); }
/* ===== the finished ticket: drawings as JPEGs, for the shop queue, print and email =====
   h = {title, no, job, by, need, deliver, stratus, notes, rush, hideLbs}. h.items / h.sups draw a saved ticket; h.jobLabel and h.date override the first rows. */
async function buildReportHTML(h){ var ITEMS=h.items||window.ITEMS, SUPS=h.sups||window.SUPS;   /* a saved ticket, or the one being drawn */
  var rows=[], hl=!!h.hideLbs; for(var i=0;i<ITEMS.length;i++){ var it=ITEMS[i], t=ftype(it.type), img="";
    if(t.draw) img=await svgToJpeg(drawItem(it,360,250),360,250); var extra=[];
    if(!t.draw){ if(it.sketch) extra.push('<img src="'+it.sketch+'" style="width:300px;border:1px solid #ddd;border-radius:6px">'); if(it.photo) extra.push('<img src="'+it.photo+'" style="width:300px;border:1px solid #ddd;border-radius:6px;margin-left:4px">'); }
    rows.push('<tr style="page-break-inside:avoid"><td style="padding:6px;border:1px solid #ddd;font-weight:800;font-size:15px;vertical-align:top">'+esc(it.mark)+'</td><td style="padding:4px;border:1px solid #ddd;vertical-align:top">'+(img?'<img src="'+img+'" style="width:300px">':extra.join(""))+'</td>'+
      '<td style="padding:6px;border:1px solid #ddd;vertical-align:top"><b>'+esc(t.name)+'</b><br>'+esc(itemLine(it))+(it.notes?'<br><i>'+esc(it.notes)+'</i>':'')+'</td><td style="padding:6px;border:1px solid #ddd;text-align:center;font-weight:800;font-size:15px;vertical-align:top">'+it.qty+'</td>'+(hl?'':'<td style="padding:6px;border:1px solid #ddd;text-align:right;vertical-align:top">'+(Math.round(estLbs(it)*10)/10)+'</td>')+'</tr>'); }
  var gs=groupsOf(ITEMS), tot=0, pcs=0; gs.forEach(function(g){ tot+=g.lbs; pcs+=g.pcs; });
  var row=function(a,b){ return '<tr><td style="padding:3px 12px 3px 0;color:#6b7280">'+esc(a)+'</td><td style="padding:3px 0;font-weight:700">'+b+'</td></tr>'; };
  return '<h2 style="color:#7f1d1d;margin:0 0 6px">'+esc(h.title||"Fitting Ticket")+' '+esc(h.no)+(h.rush?' <span style="background:#b91c1c;color:#fff;border-radius:6px;padding:2px 8px;font-size:14px">RUSH</span>':'')+'</h2>'+
    '<table style="border-collapse:collapse;font-size:14px">'+row(h.jobLabel||"Job",esc(h.job))+row("Requested by",esc(h.by)+" · "+esc(h.date||new Date().toLocaleDateString()))+row("Needed by",esc(nice(h.need)))+(h.deliver?row("Deliver to",esc(h.deliver)):"")+(h.stratus?row("Stratus package",esc(h.stratus)):"")+row("Totals",ITEMS.length+" fittings · "+pcs+" pc"+(hl?"":" · ≈ "+Math.round(tot)+" lb")+(SUPS.length?" · "+SUPS.length+" supply lines":""))+'</table>'+
    (h.notes?'<div style="margin:8px 0;padding:8px;background:#fef3c7;border-radius:6px;white-space:pre-wrap">'+esc(h.notes)+'</div>':'')+
    (ITEMS.length?'<table style="border-collapse:collapse;font-size:13px;width:100%;margin-top:10px"><tr style="background:#f3f4f6"><th style="padding:6px;border:1px solid #ddd">Mark</th><th style="padding:6px;border:1px solid #ddd">Drawing</th><th style="padding:6px;border:1px solid #ddd;text-align:left">Fitting</th><th style="padding:6px;border:1px solid #ddd">Qty</th>'+(hl?'':'<th style="padding:6px;border:1px solid #ddd">Est lb</th>')+'</tr>'+rows.join("")+'</table>':'')+
    (SUPS.length?'<h3 style="color:#7f1d1d;margin:14px 0 4px">Hardware &amp; supplies</h3><table style="border-collapse:collapse;font-size:13px;width:100%"><tr style="background:#f3f4f6"><th style="padding:6px;border:1px solid #ddd;text-align:left">Item</th><th style="padding:6px;border:1px solid #ddd">Qty</th><th style="padding:6px;border:1px solid #ddd;text-align:left">Category</th><th style="padding:6px;border:1px solid #ddd">✓</th></tr>'+SUPS.map(function(x){ var t=supText(x).split(" · "); return '<tr><td style="padding:6px;border:1px solid #ddd;font-weight:700">'+esc(t.slice(1).join(" · "))+(x.photo?'<br><img src="'+x.photo+'" style="width:260px;margin-top:4px;border:1px solid #ddd;border-radius:6px">':'')+'</td><td style="padding:6px;border:1px solid #ddd;text-align:center;font-weight:800">'+esc(t[0])+'</td><td style="padding:6px;border:1px solid #ddd;color:#6b7280">'+esc(x.cat)+'</td><td style="padding:6px;border:1px solid #ddd;width:30px"></td></tr>'; }).join("")+'</table>':'')+
    (ITEMS.length&&!hl?'<p style="font-size:12px;color:#6b7280">By gauge: '+gs.map(function(g){return g.phase+" "+(g.phase==="1230"?"duct":"fittings")+" "+g.gauge+" ga ≈ "+Math.round(g.lbs)+" lb ("+g.pcs+" pc)";}).join(" · ")+'. Weights are estimates (+15% seams/waste).</p>':''); }

/* ===== the Fitting Tickets list row. h = {job, jobName, by, email, need, prio, deliver, stratus, notes, log} ===== */
function ticketFields(h){ var gs=groupsOf(), tot=0, pcs=0; gs.forEach(function(g){ tot+=g.lbs; pcs+=g.pcs; });
  return {Title:"New ticket | "+h.job+" | "+h.by, JobNo:h.job, JobName:h.jobName, RequestedBy:h.by, LoginEmail:h.email, SubmittedDate:iso(new Date())+"T12:00:00Z", NeededBy:h.need+"T12:00:00Z",
      Priority:h.prio, Status:"New", DeliverTo:h.deliver, StratusPkg:h.stratus, Notes:h.notes, ItemCount:String(ITEMS.length), PieceCount:String(pcs), EstLbs:String(Math.round(tot)),
      GaugeSummary:gs.map(function(g){return g.phase+" "+g.gauge+"ga "+Math.round(g.lbs)+"lb";}).join(", "),
      Items:JSON.stringify(ITEMS.map(function(it){ var t=ftype(it.type); return {mark:it.mark,type:it.type,name:t.name,d:it.d,qty:it.qty,gauge:it.gauge,conn:it.conn,liner:it.liner,dimsAre:it.dimsAre,notes:it.notes,desc:it.desc||"",phase:t.phase,lbs:Math.round(estLbs(it)*10)/10,line:itemLine(it)}; })),
      Supplies:JSON.stringify(SUPS.map(function(x){ var o={}; for(var k in x) if(k!=="photo") o[k]=x[k]; if(x.photo) o.hasPhoto=true; return o; })), SupplyCount:String(SUPS.length),
      StatusLog:new Date().toLocaleString()+" · New · "+(h.log||("sent by "+h.by)) };
}
