'use strict';
(()=>{
  const camera=$('scan-camera'),gallery=$('scan-gallery'),month=$('scan-month'),analyze=$('scan-analyze');
  const status=$('scan-status'),error=$('scan-error'),review=$('scan-review'),rowBox=$('scan-rows'),saveButton=$('scan-save');
  const progress=$('scan-progress'),bar=$('scan-progress-bar');
  let file=null,photoUrl=null,rows=[],busy=false,enginePromise=null;
  month.value=$('mois').value||today.slice(0,7);
  document.querySelectorAll('[data-go="scanner"]').forEach(b=>b.addEventListener('click',()=>{if(!file&&!rows.length)month.value=$('mois').value||today.slice(0,7)}));
  const say=message=>{status.textContent=message};
  function validMonth(){return /^\d{4}-(0[1-9]|1[0-2])$/.test(month.value)}
  function monthDays(){return validMonth()?new Date(Number(month.value.slice(0,4)),Number(month.value.slice(5,7)),0).getDate():31}
  function newRow(data={}){return {day:data.day||'',a:data.a||'',b:data.b||'',c:data.c||'',d:data.d||'',candidates:data.candidates||[],note:data.note||'',source:data.source||''}}
  function validate(r){
    const d=Number(r.day);if(!validMonth()||!r.day||!Number.isInteger(d)||d<1||d>monthDays())return 'Jour non valide';
    if(bad(r.a,r.b)||bad(r.c,r.d))return 'Horaires incomplets ou incorrects';
    if(!r.a&&!r.c)return 'Aucun horaire renseigné';
    if(rows.filter(v=>Number(v.day)===d).length>1)return 'Jour en double';
    return '';
  }
  function updateTotal(){
    let t=0,n=0;rows.forEach(r=>{
      const problem=validate(r);if(!problem){n++;t+=total(r)}
      if(r.elStatus){r.elStatus.textContent=problem||hm(total(r));r.elStatus.classList.toggle('invalid',!!problem)}
    });
    $('scan-total').textContent=$('scan-review-total').textContent=hm(t);$('scan-count').textContent=n+(n===1?' journée valide':' journées valides')+(rows.length>n?' · '+(rows.length-n)+' à vérifier':'');
    saveButton.disabled=busy||!rows.length||n!==rows.length;
  }
  function renderRows(){
    rowBox.replaceChildren();review.hidden=!rows.length;
    rows.forEach((r,index)=>{
      const box=document.createElement('div'),head=document.createElement('div'),dayLabel=document.createElement('label'),dayInput=document.createElement('input'),lineStatus=document.createElement('span'),del=document.createElement('button'),fields=document.createElement('div');
      box.className='scan-row';head.className='scan-row-head';dayLabel.textContent='Jour du mois';dayInput.type='number';dayInput.min='1';dayInput.max=String(monthDays());dayInput.step='1';dayInput.value=r.day;dayInput.setAttribute('aria-label','Jour de la ligne '+(index+1));dayLabel.append(dayInput);
      lineStatus.className='scan-row-status';r.elStatus=lineStatus;
      del.type='button';del.className='scan-row-remove';del.setAttribute('aria-label','Supprimer la ligne '+(index+1));del.append(icon('trash'));del.onclick=()=>{rows=rows.filter(v=>v!==r);error.textContent='';renderRows()};
      dayInput.oninput=()=>{r.day=dayInput.value;error.textContent='';updateTotal()};head.append(dayLabel,lineStatus,del);box.append(head);
      fields.className='scan-fields';const inputs={};
      [['a','Arrivée matin'],['b','Départ matin'],['c','Arrivée soir'],['d','Départ soir']].forEach(([k,label])=>{
        const l=document.createElement('label'),i=document.createElement('input');l.textContent=label;i.type='time';i.value=r[k];i.setAttribute('aria-label',label+' de la ligne '+(index+1));i.oninput=()=>{r[k]=i.value;error.textContent='';updateTotal()};inputs[k]=i;l.append(i);fields.append(l)
      });box.append(fields);
      if(r.note){const p=document.createElement('p');p.className='scan-row-note';p.textContent=r.note;box.append(p)}
      if(r.candidates.length===2){
        const group=document.createElement('div');group.className='scan-assignment';const caption=document.createElement('span');caption.className='muted';caption.textContent=r.candidates.join(' – ');group.append(caption);
        [['a','b','Matin'],['c','d','Soir']].forEach(([a,b,label])=>{const btn=document.createElement('button');btn.type='button';btn.className='outline';btn.textContent='Placer '+label.toLowerCase();btn.onclick=()=>{r[a]=inputs[a].value=r.candidates[0];r[b]=inputs[b].value=r.candidates[1];r.note='Deux horaires placés : à vérifier.';r.candidates=[];renderRows()};group.append(btn)});box.append(group)
      }
      rowBox.append(box);
    });
    updateTotal();
  }
  function addRow(){rows.push(newRow());error.textContent='';renderRows();rowBox.lastElementChild?.querySelector('input')?.focus()}
  $('scan-manual').onclick=addRow;$('scan-add-row').onclick=addRow;
  month.onchange=()=>{if(!validMonth()){error.textContent='Choisissez un mois valide.'}else error.textContent='';renderRows()};
  function setBusy(v){busy=v;camera.disabled=gallery.disabled=$('scan-camera-btn').disabled=$('scan-gallery-btn').disabled=month.disabled=$('scan-manual').disabled=$('scan-add-row').disabled=v;analyze.disabled=v||!file;progress.hidden=!v;rowBox.querySelectorAll('input,button').forEach(el=>el.disabled=v);updateTotal()}
  $('scan-camera-btn').onclick=()=>camera.click();$('scan-gallery-btn').onclick=()=>gallery.click();
  function receive(input){
    const selected=input.files?.[0];input.value='';if(!selected||busy)return;
    if(selected.size>25*1024*1024){say('L’image est trop grande (25 Mo maximum).');return}
    if(selected.type&&!selected.type.startsWith('image/')){say('Choisissez une image (JPG, PNG, WebP…).');return}
    if(rows.length&&!window.confirm('Remplacer les horaires non enregistrés par une nouvelle photo ?'))return;
    if(photoUrl)URL.revokeObjectURL(photoUrl);file=selected;photoUrl=URL.createObjectURL(file);
    const image=$('scan-image');image.src=photoUrl;image.hidden=false;$('scan-placeholder').hidden=true;
    image.onerror=()=>{say('Cette image ne peut pas être affichée. Essayez une photo au format JPG ou PNG.');file=null;analyze.disabled=true;image.hidden=true;$('scan-placeholder').hidden=false};
    rows=[];renderRows();$('scan-raw').hidden=true;error.textContent='';analyze.disabled=false;say('Photo prête. Lancez l’analyse.');
  }
  camera.onchange=()=>receive(camera);gallery.onchange=()=>receive(gallery);
  function engine(){
    if(window.Tesseract)return Promise.resolve(window.Tesseract);
    if(enginePromise)return enginePromise;
    enginePromise=new Promise((resolve,reject)=>{
      const s=document.createElement('script');s.src=new URL('ocr/tesseract.min.js',location.href).href;
      s.onload=()=>window.Tesseract?resolve(window.Tesseract):reject(Error('Moteur non chargé'));
      s.onerror=()=>reject(Error('Moteur indisponible'));document.head.append(s);
    }).catch(e=>{enginePromise=null;throw e});
    return enginePromise;
  }
  async function raster(imageFile){
    const bitmap=await createImageBitmap(imageFile);
    try{const k=Math.min(1,2700/Math.max(bitmap.width,bitmap.height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*k));canvas.height=Math.max(1,Math.round(bitmap.height*k));const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);return canvas}finally{bitmap.close()}
  }
  analyze.onclick=async()=>{
    if(!file||busy)return;if(!validMonth()){say('Choisissez le mois de la fiche.');return}
    if(rows.length&&!window.confirm('Relancer l’analyse et remplacer les résultats non enregistrés ?'))return;
    error.textContent='';setBusy(true);bar.value=0;say('Préparation de la reconnaissance…');
    let worker,timer,failed=false;
    const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Temps d’analyse dépassé')),90000)});
    let reportFailure;const failure=new Promise((_,reject)=>{reportFailure=reject});
    try{
      const T=await Promise.race([engine(),timeout]);
      const base=new URL('ocr/',location.href).href;
      worker=await Promise.race([T.createWorker('eng',1,{workerPath:base+'worker.min.js',corePath:base+'tesseract-core-lstm.js',langPath:base,gzip:false,cacheMethod:'none',workerBlobURL:false,
        logger:m=>{if(m.status==='recognizing text'){bar.value=.35+.65*m.progress;say('Lecture de la fiche… '+Math.round(m.progress*100)+' %')}else{bar.value=Math.min(.35,bar.value+.04);say('Chargement du moteur de lecture…')}},
        errorHandler:e=>reportFailure(e instanceof Error?e:Error(String(e)))
      }),timeout,failure]);
      await worker.setParameters({tessedit_pageseg_mode:6,preserve_interword_spaces:'1'});
      const canvas=await raster(file);
      const result=await Promise.race([worker.recognize(canvas,{}, {text:true}),timeout,failure]);
      const raw=result?.data?.text||'';
      $('scan-raw-text').textContent=raw||'Aucun texte détecté.';$('scan-raw').hidden=false;
      rows=ScanParser.parse(raw,month.value).map(newRow);renderRows();
      if(rows.length)say(rows.length+' ligne'+(rows.length>1?'s':'')+' détectée'+(rows.length>1?'s':'')+'. Vérifiez les heures avant d’enregistrer.');
      else{say('Aucune ligne complète détectée. Reprenez la photo ou saisissez les horaires manuellement.');addRow()}
      bar.value=1;
    }catch(e){failed=true;say('La lecture n’a pas abouti. Essayez une image plus nette ou saisissez les horaires manuellement.')}
    finally{clearTimeout(timer);if(worker)try{await worker.terminate()}catch(e){}setBusy(false);if(!failed&&rows.length)review.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})}
  };
  saveButton.onclick=()=>{
    error.textContent='';if(!rows.length||rows.some(r=>validate(r))){error.textContent='Corrigez les lignes avant d’enregistrer.';return}
    const records=rows.map(({day,a,b,c,d})=>({date:month.value+'-'+String(Number(day)).padStart(2,'0'),a,b,c,d}));
    const conflicts=records.filter(r=>jours.some(j=>j.date===r.date)).length;
    if(conflicts&&!window.confirm(conflicts+' journée(s) existent déjà. Voulez-vous remplacer ces horaires par ceux de la fiche ?'))return;
    const previous=jours;jours=jours.filter(j=>!records.some(r=>r.date===j.date)).concat(records);
    if(!save()){jours=previous;error.textContent='L’enregistrement a échoué. Les résultats restent à l’écran.';return}
    $('mois').value=month.value;render();rows=[];renderRows();if(photoUrl)URL.revokeObjectURL(photoUrl);file=null;photoUrl=null;$('scan-image').removeAttribute('src');$('scan-image').hidden=true;$('scan-placeholder').hidden=false;$('scan-raw').hidden=true;analyze.disabled=true;say('');go('accueil');toast(records.length+' journée'+(records.length>1?'s':'')+' enregistrée'+(records.length>1?'s':'')+'.');
  };
  updateTotal();
})();
