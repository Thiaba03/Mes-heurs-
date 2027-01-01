/* Parsing conservative : no inferred dates, no invented missing times. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ScanParser=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
  function parse(text,month){
    const limit=new Date(Number(month.slice(0,4)),Number(month.slice(5,7)),0).getDate();
    const out=[];
    const timeRe=/(?:^|[^\d])([01]?\d|2[0-3])\s*([:.hH])\s*([0-5]\d)(?!\d)/g;
    for(const source of String(text||'').split(/\r?\n/)){
      const line=source.trim();if(!line||/^total\b/i.test(line))continue;
      // The line must begin with the printed day number, optionally preceded by a weekday.
      const head=line.match(/^(?:[\p{L}.]{2,15}\s+)?(0?[1-9]|[12]\d|3[01])(?:(?:[\/.\-])(0?[1-9]|1[0-2])(?:(?:[\/.\-])(\d{4}|\d{2}))?)?(?=\s|[|;]|$)/u);
      if(!head)continue;const day=Number(head[1]);if(day>limit)continue;
      const candidates=[];let m;
      const rest=line.slice(head[0].length);
      timeRe.lastIndex=0;
      while((m=timeRe.exec(rest))!==null)candidates.push({time:m[1].padStart(2,'0')+':'+m[3],type:m[2].toLowerCase()});
      if(!candidates.length)continue;
      const clock=candidates.filter(t=>t.type!== 'h').map(t=>t.time);const all=candidates.map(t=>t.time);
      const row={day,a:'',b:'',c:'',d:'',candidates:[],note:'',source:line};
      if(head[2]&&Number(head[2])!==Number(month.slice(5,7)))row.note='Le mois détecté diffère du mois choisi. ';
      if(clock.length===4){
        [row.a,row.b,row.c,row.d]=clock;
        row.note+='Quatre horaires détectés : à vérifier.';
      }else if(clock.length===2){
        row.candidates=clock;row.note+='Deux horaires détectés : choisissez Matin ou Soir.';
      }else if(clock.length===0&&all.length===4){
        [row.a,row.b,row.c,row.d]=all;row.note+='Horaires au format h : vérifiez qu’il ne s’agit pas de totaux.';
      }else if(clock.length===0&&all.length===2){
        row.candidates=all;row.note+='Deux valeurs détectées : vérifiez s’il s’agit d’horaires ou de totaux.';
      }else{
        row.candidates=all;row.note+='Lecture ambiguë : '+all.join(' · ')+'. Renseignez les horaires corrects.';
      }
      out.push(row);
    }
    const seen=new Set(),duplicates=new Set();
    out.forEach(r=>seen.has(r.day)?duplicates.add(r.day):seen.add(r.day));
    out.forEach(r=>{if(duplicates.has(r.day))r.note+=' Plusieurs lignes portent ce jour.'});
    return out;
  }
  return {parse};
});
