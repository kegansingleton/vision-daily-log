/* Price Alerts: HPH "Upcoming Changes" list matched to our own order history. */
(function(){
  function csvRows(t){ var out=[],r=[],c="",q=false; for(var i=0;i<t.length;i++){ var ch=t[i];
    if(q){ if(ch==='"'){ if(t[i+1]==='"'){c+='"';i++;} else q=false; } else c+=ch; }
    else if(ch==='"') q=true; else if(ch===','){ r.push(c); c=""; } else if(ch==='\n'){ r.push(c); out.push(r); r=[]; c=""; } else if(ch!=='\r') c+=ch; }
    if(c||r.length){ r.push(c); out.push(r); } return out; }
  function isoOf(s){ var m=/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/.exec(String(s).trim()); if(!m) return ""; var y=+m[3]; if(y<100) y+=2000; return y+"-"+("0"+m[1]).slice(-2)+"-"+("0"+m[2]).slice(-2); }
  /* top of the range: "3 - 4%" -> 4, "up to 7%" -> 7, "varied" or "$100/Ton" -> null */
  function topPct(s){ if(!/%/.test(s)) return null; var n=(String(s).match(/\d+(\.\d+)?/g)||[]).map(Number); return n.length?Math.max.apply(null,n):null; }
  /* a lone name starts a manufacturer section; a row with a date is a change */
  function parse(t){ var mfr="",out=[]; csvRows(t).forEach(function(r){ var v=r.map(function(x){return x.trim();}).filter(Boolean); if(!v.length) return;
      var di=-1; v.forEach(function(x,i){ if(di<0&&isoOf(x)) di=i; });
      if(di>0&&mfr) out.push({mfr:mfr,prod:v[di-1],eff:isoOf(v[di]),chg:v[di+1]||"Unknown",pct:topPct(v[di+1]||""),status:v[di+2]||""});
      else if(v.length===1&&di<0&&!/future price changes/i.test(v[0])) mfr=v[0]; }); return out; }
  /* last Mon-Thu workday before the change, skipping New Year's Day, July 4 and Christmas */
  function orderBy(eff){ var p=eff.split("-"),d=new Date(+p[0],+p[1]-1,+p[2]); do{ d.setDate(d.getDate()-1); var k=(d.getMonth()+1)+"/"+d.getDate(); }while([0,5,6].indexOf(d.getDay())>-1||["1/1","7/4","12/25"].indexOf(k)>-1);
    return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2); }
  /* first hit wins, so the specific ones come first */
  var TYPES=[[/webstone/i,/WEBSTONE/],[/flare/i,/FLARE/],[/strut fitting/i,/STRUT.*(FITTING|CLAMP|BRACKET|\bNUT|BASE|\bELL|PLATE|ANGLE|\bTEE|WASHER|END CAP|HOLE)|HOLE.*STRUT|CLAMP.*STRUT/],[/strut/i,/STRUT/],[/dwv/i,/\bDWV\b/],[/refrigeration/i,/REFRIG|\bACR\b|SCHRADER/],[/pureflow|\bpex\b/i,/\bPEX\b|PUREFLOW/],[/regulator/i,/\bPRV\b|REGULATOR/],
    [/\brod\b/i,/ALL ?THREAD|\bATR\b|THREADED ROD/],[/stainless.*nipple/i,/(\bSS\b|STAINLESS).*NIPPLE|NIPPLE.*(\bSS\b|STAINLESS)/],[/brass.*nipple/i,/BRASS.*NIPPLE|NIPPLE.*BRASS/],[/chrome.*nipple/i,/CHROME.*NIPPLE|NIPPLE.*CHROME/],[/nipple/i,/NIPPLE/],[/brass (flare )?fitting/i,/BRASS/],
    [/gruvlok|grooved/i,/GROOVED|GRUVLOK/],[/valve|\bstrainer/i,/VALVE|\bVLV\b|\bBV\b|\bBFV\b|STRAINER/],[/\bpress\b/i,/PRO ?PRESS|\bPRESS\b/],[/hanger/i,/HANGER|CLEVIS/],[/coupling|gasket/i,/NO ?HUB|HUSKY/]];
  var FIT=TYPES[2], STRUT=TYPES[3];
  var MAIN={"B-LINE":/B-?LINE/,"WATTS":/WATTS|LF009/,"FEBCO":/FEBCO/,"NIBCO":/NIBCO/,"APOLLO":/APOLLO/,"VIEGA":/VIEGA/,"HAMMOND VALVE":/HAMMOND/,"MILWAUKEE VALVE":/MILWAUKEE/,"SLOAN VALVE":/SLOAN/,"MERIT BRASS":/MERIT/,"DELTA FAUCET":/\bDELTA\b/,"JR SMITH":/J\.? ?R\.? SMITH/};
  function brandRe(m){ return MAIN[m.toUpperCase()]||new RegExp("\\b"+m.toUpperCase().split(/[\/(]/)[0].trim().replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"\\b"); }
  var GEN=/^(general|select|all products|import products)/i, OTHER=/\b(KITZ|CRANE|VICTAULIC|APOLLO|BELL ?& ?GOSSETT|B&G|HONEYWELL|BELIMO|CASH ACME|ZURN|WILKINS|STOCKHAM|LEGEND)\b/;
  /* sure = our order names the brand and the product fits. maybe = the brand fits but the product isn't confirmed, or the product fits and the order names no brand.
     An order that names a different brand never counts. mfrs = every maker on the list */
  function match(a,lines,mfrs){ var br=brandRe(a.mfr), valve=/^(Hammond|Milwaukee) Valve$/i.test(a.mfr), ty=TYPES.filter(function(t){return t[0].test(a.prod);})[0]||(valve?TYPES.filter(function(t){return t[0].test("valve");})[0]:null);
    var rest=(mfrs||[]).filter(function(m){return m!==a.mfr;}).map(brandRe), sure=[],maybe=[];
    lines.forEach(function(l){ var s=l.item.toUpperCase(), b=br.test(s), t=ty?ty[1].test(s):false; if(t&&ty===STRUT&&FIT[1].test(s)) t=false;
      if(b&&(t||(!ty&&GEN.test(a.prod)))) sure.push(l);
      else if(b&&!ty) maybe.push(l);
      else if(!b&&t&&!OTHER.test(s)&&!rest.some(function(r){return r.test(s);})) maybe.push(l); });
    return {sure:sure,maybe:maybe}; }
  /* Harrison's public list, read straight from Google (free, no sign-in, nothing of ours is sent). Keeps the last good copy on this device. */
  var URL_="https://docs.google.com/spreadsheets/d/1NynHnNm36w4jJt6fCU07527fqImJJhvvULIa4XgYrP0/gviz/tq?tqx=out:csv", KEY="vm_hph_list_v1", mem=null;
  function build(t){ var rows=parse(t), asOf=""; csvRows(t).slice(0,4).forEach(function(r){ r.forEach(function(x){ if(!asOf) asOf=isoOf(x); }); }); if(!rows.length) throw new Error("no price changes found in the list"); return {asOf:asOf,rows:rows,stale:false}; }
  async function feed(){ if(mem&&Date.now()-mem.at<36e5) return mem.d;
    var ctl=new AbortController(), tm=setTimeout(function(){ctl.abort();},15000);
    try{ var r=await fetch(URL_,{credentials:"omit",referrerPolicy:"no-referrer",signal:ctl.signal}); if(!r.ok) throw new Error("HTTP "+r.status); var t=await r.text(), d=build(t); mem={at:Date.now(),d:d}; try{ localStorage.setItem(KEY,t); }catch(e){} return d; }
    catch(e){ var old=null; try{ old=localStorage.getItem(KEY); }catch(x){} if(!old) throw e; var o=build(old); o.stale=true; return o; }
    finally{ clearTimeout(tm); } }
  window.VMPrice={feed:feed,parse:parse,orderBy:orderBy,match:match};
})();
