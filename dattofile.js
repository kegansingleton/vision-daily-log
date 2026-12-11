/* Open a Datto (H drive) file from the portal through the Vision Datto connector.
   The connector checks the signed-in portal user with Microsoft and only serves job submittal files.
   Rows store the file as {file:{id,name}}; older rows may have a pasted Datto link with fileId=... */
(function(){
  var CONNECTOR="https://vision-datto.thankfulpebble-e0927ebd.centralus.azurecontainerapps.io";
  function dattoId(row){
    if(!row) return null;
    if(row.file && row.file.id) return +row.file.id;
    var m=/fileId=(\d+)/i.exec(String(row.link||"")); return m?+m[1]:null;
  }
  function toast(msg){
    var t=document.getElementById("vmDattoToast");
    if(!t){ t=document.createElement("div"); t.id="vmDattoToast"; t.style.cssText="position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#1f2937;color:#fff;padding:10px 16px;border-radius:10px;font:14px -apple-system,Segoe UI,Arial;z-index:99999;box-shadow:0 4px 14px rgba(0,0,0,.3);max-width:90%"; document.body.appendChild(t); }
    t.textContent=msg; t.style.display=msg?"block":"none";
  }
  async function openDatto(id, getToken){
    var w=null; try{ w=window.open("","_blank"); if(w){ w.document.title="Opening file…"; w.document.body.innerHTML='<p style="font:16px Arial;padding:30px;color:#555">Opening the file from the H drive…</p>'; } }catch(e){ w=null; }
    toast("Opening the file… (the first one can take about 20 seconds)");
    try{
      var tok=await getToken();
      var r=await fetch(CONNECTOR+"/files/api/file/"+encodeURIComponent(id),{headers:{Authorization:"Bearer "+tok}});
      if(!r.ok){ var msg=await r.text(); throw new Error(msg||("Error "+r.status)); }
      var blob=await r.blob(), url=URL.createObjectURL(blob);
      if(w && !w.closed) w.location.href=url; else window.location.href=url;
      toast(""); setTimeout(function(){ URL.revokeObjectURL(url); },10*60*1000);
    }catch(e){
      if(w && !w.closed) w.close();
      toast("Couldn't open the file: "+(e.message||e)); setTimeout(function(){ toast(""); },6000);
    }
  }
  window.vmDatto={id:dattoId, open:openDatto, connector:CONNECTOR};
})();
