/* Bechtel daily reports: which ones still count.
   A correction is filed as a NEW row (that is what makes the PDF email go out) with "Replaces #<old id>" in its Title;
   the old row's Title then gets "REPLACED | " in front. Nothing is deleted. Either mark alone is enough to drop the old one. */
(function(){
  function old(t){ return /^REPLACED\b/.test(String(t||"")); }
  function live(rows,idOf,titleOf){ var gone={}; rows.forEach(function(r){ var m=/Replaces #(\d+)/.exec(String(titleOf(r)||"")); if(m) gone[m[1]]=1; });
    return rows.filter(function(r){ return !old(titleOf(r))&&!gone[String(idOf(r))]; }); }
  window.VMBD={isReplaced:old,live:live};
})();
