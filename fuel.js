/* Vision Mechanical — fleet fuel analysis, shared by dashboard.html, display.html (owner TV), compliance.html and fleetfuel.html.
   VMFuel.REPORT_FIELDS / FLEET_FIELDS  — $select lists for the "Vehicle Fuel Reports" and "Fleet" SharePoint lists
   VMFuel.analyze(reports, fleet, {days:90, missingDays:14, alarmDays:14, today:"YYYY-MM-DD"})
     → { trucks:[...], alarms:[...], missing:[...], oil:[...], models:[...], spend, gallons, reports }
   Read-only: nothing here writes. */
(function(){
  if(window.VMFuel) return;
  var REPORT_FIELDS="Vehicle,Driver,LoginEmail,FillDate,Mileage,Gallons,TotalCost,PricePerGallon,MPG,OilDueMiles,OilStatus,Flags,VYear,Make,Model";
  var FLEET_FIELDS="Title,Plate,AssignedTo,UnitType,YearMakeModel,OutOfService,OilDueMiles,Archived";
  var MISSING_DAYS=14, OIL_SOON=500;
  function pad(n){ return (n<10?"0":"")+n; }
  function iso(d){ return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate()); }
  function dkey(v){ return String(v||"").slice(0,10); }
  function days(a,b){ var p=function(s){ var x=s.split("-"); return new Date(+x[0],+x[1]-1,+x[2]); }; return Math.round((p(b)-p(a))/864e5); }
  function n(v){ var x=parseFloat(v); return isNaN(x)?0:x; }
  function yes(v){ if(v&&typeof v==="object"&&"Value" in v) v=v.Value; return v===true||v==="Yes"||v==="yes"||v==="true"||v===1; }
  function vkey(v){ return String(v||"").toUpperCase().replace(/^\s*(UNIT|TRUCK|VEHICLE|VEH|VISION|NO\.?)\s*#?\s*/,"").replace(/[^A-Z0-9]/g,""); }
  var MAKES={FORD:"Ford",CHEVY:"Chevrolet",CHEVROLET:"Chevrolet",GMC:"GMC",RAM:"Ram",DODGE:"Ram",TOYOTA:"Toyota",NISSAN:"Nissan",JEEP:"Jeep",HONDA:"Honda",ISUZU:"Isuzu",FREIGHTLINER:"Freightliner",INTERNATIONAL:"International",HINO:"Hino",MERCEDES:"Mercedes-Benz",SPRINTER:"Mercedes-Benz"};
  function niceMake(m){ var k=String(m||"").trim().toUpperCase().split(/[\s-]/)[0]; return MAKES[k]||(m?String(m).trim().replace(/\b\w/g,function(c){return c.toUpperCase();}):""); }
  function niceModel(m){ var s=String(m||"").trim(); if(!s) return "";
    s=s.replace(/\bF\s*-?\s*(\d{3})\b/i,"F-$1").replace(/\bE\s*-?\s*(\d{3})\b/i,"E-$1").replace(/\bsilverado\s*(\d{4})/i,"Silverado $1").replace(/\bsierra\s*(\d{4})/i,"Sierra $1");
    return s.replace(/\b([a-z])([a-z]+)\b/g,function(w,a,b){ return /^(hd|xl|xlt|lt|ls|sle|slt|xd|sr|sr5)$/i.test(w)?w.toUpperCase():a.toUpperCase()+b; }); }
  /* "2019 Ford F-150 XLT" → {year:"2019", make:"Ford", model:"F-150 XLT"} */
  function parseYMM(s){ s=String(s||"").trim(); if(!s) return {year:"",make:"",model:""};
    var y=/^((?:19|20)\d{2})\s+/.exec(s), year=""; if(y){ year=y[1]; s=s.slice(y[0].length); }
    var p=s.split(/\s+/), make=niceMake(p.shift()||""); if(/^mercedes/i.test(make)&&/^benz$/i.test(p[0]||"")) p.shift();
    return {year:year, make:make, model:niceModel(p.join(" "))}; }
  /* grouping key for a make/model: "Ford F-150 XLT" and "ford f150" both → FORD|F150 (trim level dropped) */
  function modelBase(model){ var m=String(model||"").toUpperCase().replace(/[\s-]/g,"");
    var x=/^(F\d{3}|E\d{3}|SILVERADO\d{4}|SIERRA\d{4}|RAM\d{4}|\d{4}|TACOMA|TUNDRA|COLORADO|CANYON|RANGER|TRANSIT\w*|EXPRESS\d*|SAVANA\d*|PROMASTER\d*|SPRINTER\d*|FRONTIER|TITAN|NPR\w*|MAVERICK|EXPLORER|EXPEDITION|TAHOE|SUBURBAN)/.exec(m);
    return x?x[1]:m.replace(/(XLT|XL|LARIAT|PLATINUM|KINGRANCH|LIMITED|LT|LTZ|LS|WT|SLE|SLT|DENALI|TRADESMAN|BIGHORN|LARAMIE|SR5|SR|PRO|HD)$/,""); }
  function modelLabel(make,model){ var b=modelBase(model), nm=String(model||"");
    var m=/^(F-\d{3}|E-\d{3}|Silverado \d{4}|Sierra \d{4}|\d{4})/i.exec(nm); return (make?make+" ":"")+(m?m[1]:(nm||"(model not set)")); }

  /* lifts, forklifts, telehandlers, cranes, excavators and trailers are on the Fleet list but don't get fuel reports */
  function isEquip(t){ return /lift|telehandler|crane|excavator|trailer/i.test(String(t||"")); }
  function analyze(reports, fleet, opt){
    opt=opt||{}; var today=opt.today||iso(new Date()), win=opt.days||90, miss=opt.missingDays||MISSING_DAYS, alarmDays=opt.alarmDays||14;
    var from=iso(new Date(Date.now()-win*864e5));
    var T={};
    function truck(v){ var k=vkey(v); if(!k) return null; return T[k]||(T[k]={key:k,unit:String(v).trim(),plate:"",driver:"",assigned:"",type:"",year:"",make:"",model:"",inFleet:false,active:true,reps:[]}); }
    (fleet||[]).forEach(function(f){ if(isEquip(f.UnitType)) return; var t=truck(f.Title); if(!t) return; var y=parseYMM(f.YearMakeModel);
      t.unit=String(f.Title).trim(); t.inFleet=true; t.archived=yes(f.Archived); t.active=!yes(f.OutOfService)&&!t.archived; t.plate=f.Plate||""; t.fleetOil=n(f.OilDueMiles); t.assigned=String(f.AssignedTo||"").trim(); t.type=f.UnitType||""; t.year=y.year; t.make=y.make; t.model=y.model; });
    var byPlate={}; Object.keys(T).forEach(function(k){ if(T[k].plate) byPlate[vkey(T[k].plate)]=T[k]; });
    (reports||[]).forEach(function(r){ var t=byPlate[vkey(r.Vehicle)]||truck(r.Vehicle); if(!t) return;
      t.reps.push({date:dkey(r.FillDate),miles:n(r.Mileage),gal:n(r.Gallons),cost:n(r.TotalCost),ppg:n(r.PricePerGallon),mpg:n(r.MPG),oil:n(r.OilDueMiles),flags:String(r.Flags||"").trim(),driver:r.Driver||"",email:String(r.LoginEmail||"").toLowerCase(),make:r.Make||"",model:r.Model||"",year:r.VYear||""}); });
    var out={trucks:[],alarms:[],missing:[],oil:[],models:[],spend:0,gallons:0,reports:0,from:from,today:today,windowDays:win};
    /* trucks never reported only count as missing once the program has been running longer than the missing window */
    var first=(reports||[]).map(function(r){return dkey(r.FillDate);}).filter(Boolean).sort()[0], live=first?days(first,today)>miss:false;
    Object.keys(T).forEach(function(k){ var t=T[k];
      t.reps.sort(function(a,b){ return a.date.localeCompare(b.date)||a.miles-b.miles; });
      var last=t.reps[t.reps.length-1]||null;
      if(!t.make&&last){ for(var i=t.reps.length-1;i>=0;i--){ if(t.reps[i].make){ t.make=niceMake(t.reps[i].make); t.model=niceModel(t.reps[i].model); t.year=t.reps[i].year||t.year; break; } } }
      t.last=last; t.lastDate=last?last.date:""; t.lastMiles=last?Math.max.apply(null,t.reps.map(function(r){return r.miles;})):0; t.driver=last?last.driver:""; t.driverEmail=last?last.email:"";
      t.daysSince=last?days(last.date,today):null;
      t.oilDue=t.fleetOil||0; for(var j=t.reps.length-1;j>=0;j--){ if(t.reps[j].oil){ t.oilDue=t.reps[j].oil; break; } }
      t.oilLeft=(t.oilDue&&t.lastMiles)?t.oilDue-t.lastMiles:null;
      t.oilStatus=t.oilLeft==null?"":(t.oilLeft<=0?"Overdue":(t.oilLeft<=OIL_SOON?"Due soon":"OK"));
      /* window stats: miles between first and last report in the window; fuel/cost of every report after the first */
      var w=t.reps.filter(function(r){ return r.date>=from&&r.date<=today; }).sort(function(a,b){ return a.miles-b.miles; });
      t.wSpend=w.reduce(function(s,r){return s+r.cost;},0); t.wGal=w.reduce(function(s,r){return s+r.gal;},0); t.wReports=w.length;
      t.wMiles=0; t.wFuelGal=0; t.wFuelCost=0;
      if(w.length>=2){ var span=w[w.length-1].miles-w[0].miles; if(span>0&&span<20000){ t.wMiles=span; w.slice(1).forEach(function(r){ t.wFuelGal+=r.gal; t.wFuelCost+=r.cost; }); } }
      t.mpg=(t.wMiles&&t.wFuelGal)?t.wMiles/t.wFuelGal:0; t.cpm=(t.wMiles&&t.wFuelCost)?t.wFuelCost/t.wMiles:0;
      out.spend+=t.wSpend; out.gallons+=t.wGal; out.reports+=t.wReports;
      /* alarms */
      if(t.active){
        if(t.oilStatus==="Overdue") out.alarms.push({unit:t.unit,key:k,sev:"crit",kind:"oil",text:"Oil change overdue by "+Math.round(-t.oilLeft).toLocaleString()+" mi",date:t.lastDate,driver:t.driver});
        else if(t.oilStatus==="Due soon") out.alarms.push({unit:t.unit,key:k,sev:"warn",kind:"oil",text:"Oil change due in "+Math.round(t.oilLeft).toLocaleString()+" mi",date:t.lastDate,driver:t.driver});
        if(last&&last.flags&&days(last.date,today)<=alarmDays) last.flags.split(/;\s*/).forEach(function(f){ if(!f||/^Oil change/i.test(f)) return; out.alarms.push({unit:t.unit,key:k,sev:"warn",kind:"flag",text:f,date:last.date,driver:last.driver}); });
        if(t.inFleet&&((t.daysSince==null&&live)||(t.daysSince!=null&&t.daysSince>miss))) out.missing.push({unit:t.unit,key:k,days:t.daysSince,lastDate:t.lastDate,assigned:t.assigned,driver:t.driver});
        if(t.oilStatus==="Overdue"||t.oilStatus==="Due soon") out.oil.push(t);
      }
      out.trucks.push(t);
    });
    out.alarms.sort(function(a,b){ return (a.sev==="crit"?0:1)-(b.sev==="crit"?0:1)||String(b.date).localeCompare(String(a.date)); });
    out.missing.sort(function(a,b){ return (b.days==null?1e9:b.days)-(a.days==null?1e9:a.days); });
    out.oil.sort(function(a,b){ return a.oilLeft-b.oilLeft; });
    out.trucks.sort(function(a,b){ return a.unit.localeCompare(b.unit,undefined,{numeric:true}); });
    /* make / model comparison */
    var M={}; out.trucks.forEach(function(t){ if(!t.wMiles) return; var key=(t.make||"?").toUpperCase()+"|"+modelBase(t.model), m=M[key]||(M[key]={key:key,label:modelLabel(t.make,t.model),make:t.make,trucks:0,units:[],miles:0,gal:0,cost:0});
      m.trucks++; m.units.push(t.unit); m.miles+=t.wMiles; m.gal+=t.wFuelGal; m.cost+=t.wFuelCost; });
    out.models=Object.keys(M).map(function(k){ var m=M[k]; m.mpg=m.gal?m.miles/m.gal:0; m.cpm=m.miles?m.cost/m.miles:0; return m; }).sort(function(a,b){ return b.mpg-a.mpg; });
    var tm=0,tg=0,tc=0; out.models.forEach(function(m){ tm+=m.miles; tg+=m.gal; tc+=m.cost; }); out.fleetMpg=tg?tm/tg:0; out.fleetCpm=tm?tc/tm:0; out.fleetMiles=tm;
    return out;
  }
  window.VMFuel={REPORT_FIELDS:REPORT_FIELDS,FLEET_FIELDS:FLEET_FIELDS,MISSING_DAYS:MISSING_DAYS,OIL_SOON:OIL_SOON,analyze:analyze,parseYMM:parseYMM,niceMake:niceMake,niceModel:niceModel,vkey:vkey,modelLabel:modelLabel};
})();
