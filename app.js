'use strict';
const $=id=>document.getElementById(id);
const KEY='heures-v2';
const keys=['date','a','b','c','d'];
const hours=['a','b','c','d'];
const validTime=t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t||'');
const min=t=>{const[h,m]=t.split(':').map(Number);return h*60+m};
const duree=(x,y)=>validTime(x)&&validTime(y)?min(y)-min(x):0;
const total=j=>duree(j.a,j.b)+duree(j.c,j.d);
const hm=m=>Math.floor(m/60)+' h '+String(m%60).padStart(2,'0');
const bad=(x,y)=>(x||y)&&!(validTime(x)&&validTime(y)&&min(y)>min(x));
const fr=d=>new Date(d+'T12:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
const iso=d=>new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
const today=iso(new Date());
let jours=[],recap='',editing=null,toastTimer,view='accueil';
try{const saved=JSON.parse(localStorage.getItem(KEY));if(Array.isArray(saved))jours=saved}catch(e){}
function toast(message){clearTimeout(toastTimer);$('toast').textContent=message;$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,3400)}
function save(){try{localStorage.setItem(KEY,JSON.stringify(jours));return true}catch(e){toast('Impossible d’enregistrer sur cet appareil.');return false}}
function go(v){
  view=v;
  document.querySelectorAll('[data-v]').forEach(x=>x.hidden=x.dataset.v!==v);
  document.querySelectorAll('.bottom-nav [data-go]').forEach(b=>b.dataset.go===v?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  if(v==='fiche')render();
  window.scrollTo(0,0);
}
// A single short greeting on each page load, followed by the dashboard.
const reducedMotion=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
let splashTimer;
function start(){
  const intro=$('intro');
  if(intro.hidden||intro.dataset.closing==='true')return;
  clearTimeout(splashTimer);
  $('app').hidden=false;
  go('accueil');
  intro.dataset.closing='true';
  if(reducedMotion)intro.hidden=true;
  else setTimeout(()=>intro.hidden=true,420);
}
$('intro').onclick=start;
splashTimer=setTimeout(start,reducedMotion?450:2200);
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{
  if(b.hasAttribute('data-new')&&view!=='ajouter')resetForm();
  go(b.dataset.go);
});
$('today-label').textContent=new Date(today+'T12:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
$('date').value=today;$('mois').value=today.slice(0,7);$('report-month').value=$('mois').value;
function icon(name){const s=document.createElementNS('http://www.w3.org/2000/svg','svg'),u=document.createElementNS(s.namespaceURI,'use');u.setAttribute('href','#i-'+name);s.setAttribute('aria-hidden','true');s.append(u);return s}
function txt(j){return [j.a?'Matin '+j.a+' – '+j.b+' ('+hm(duree(j.a,j.b))+')':'',j.c?'Soir '+j.c+' – '+j.d+' ('+hm(duree(j.c,j.d))+')':''].filter(Boolean).join(' · ')}
function selected(){return jours.filter(j=>j.date.startsWith($('mois').value)).sort((x,y)=>x.date.localeCompare(y.date))}
function renderWeek(){
  const monday=new Date(today+'T12:00');monday.setDate(monday.getDate()-(monday.getDay()+6)%7);
  const days=Array.from({length:7},(_,i)=>{const d=new Date(monday);d.setDate(d.getDate()+i);const date=iso(d),j=jours.find(v=>v.date===date);return {date,d,t:j?total(j):0}});
  const max=Math.max(1,...days.map(d=>d.t));
  $('week-total').textContent=hm(days.reduce((s,d)=>s+d.t,0));
  const short=d=>d.toLocaleDateString('fr-FR',{day:'numeric',month:'short'});
  $('week-range').textContent=short(days[0].d)+' – '+short(days[6].d);
  $('week-chart').replaceChildren(...days.map(({d,date,t})=>{
    const col=document.createElement('div'),num=document.createElement('strong'),track=document.createElement('div'),fill=document.createElement('div'),label=document.createElement('span');
    col.className='bar-day'+(date===today?' today':'');num.textContent=t?hm(t):'—';track.className='bar-track';fill.className='bar-fill';fill.style.height=t?Math.max(7,t/max*100)+'%':'0';track.append(fill);
    label.textContent=d.toLocaleDateString('fr-FR',{weekday:'short'}).replace('.','');col.setAttribute('aria-label',fr(date)+' : '+hm(t));col.append(num,track,label);return col;
  }));
}
function edit(j){
  editing=j.date;for(const k of keys)$(k).value=j[k]||'';
  $('form-title').textContent='Modifier ma journée';$('add-label').textContent='Enregistrer la modification';$('cancel-edit').hidden=false;$('msg').textContent='';preview();go('ajouter');
}
function resetForm(){editing=null;$('date').value=today;hours.forEach(k=>$(k).value='');$('form-title').textContent='Saisir mes heures';$('add-label').textContent='Enregistrer la journée';$('cancel-edit').hidden=true;$('msg').textContent='';preview()}
$('cancel-edit').onclick=()=>{resetForm();go('accueil')};
function render(){
  const list=selected(),t=list.reduce((s,j)=>s+total(j),0);
  $('total').textContent=$('report-total').textContent=hm(t);
  $('detail').textContent=$('report-detail').textContent=list.length+(list.length>1?' journées':' journée');
  $('average').textContent='Moyenne : '+(list.length?hm(Math.round(t/list.length)):'—');
  $('report-month').value=$('mois').value;
  $('liste').replaceChildren(...list.map(j=>{
    const li=document.createElement('li'),date=document.createElement('div'),day=document.createElement('span'),mo=document.createElement('small'),desc=document.createElement('div'),name=document.createElement('strong'),sm=document.createElement('small'),tm=document.createElement('span'),actions=document.createElement('div'),m=document.createElement('button'),x=document.createElement('button');
    date.className='day-date';day.textContent=String(Number(j.date.slice(-2)));mo.textContent=new Date(j.date+'T12:00').toLocaleDateString('fr-FR',{month:'short'});date.append(day,mo);
    desc.className='day-desc';name.textContent=fr(j.date);sm.textContent=txt(j);desc.append(name,sm);
    tm.className='day-hours';tm.textContent=hm(total(j));actions.className='day-actions';
    m.type=x.type='button';m.setAttribute('aria-label','Modifier '+fr(j.date));m.title='Modifier';m.append(icon('edit'));m.onclick=()=>edit(j);
    x.setAttribute('aria-label','Supprimer '+fr(j.date));x.title='Supprimer';x.append(icon('trash'));
    x.onclick=()=>{if(x.dataset.confirm){jours=jours.filter(v=>v!==j);const ok=save();render();if(ok)toast('Journée supprimée.')}else{x.dataset.confirm='1';x.textContent='Confirmer';x.setAttribute('aria-label','Confirmer la suppression du '+fr(j.date));x.focus()}};
    actions.append(m,x);li.append(date,desc,tm,actions);return li;
  }));
  if(!list.length){const li=document.createElement('li'),tile=document.createElement('span'),title=document.createElement('strong'),p=document.createElement('span');li.className='empty';tile.className='icon-tile';tile.append(icon('calendar'));title.textContent='Aucune journée enregistrée';p.textContent='Ajoutez vos premiers horaires pour ce mois.';li.append(tile,title,p);$('liste').append(li)}
  $('report-days').replaceChildren(...list.map(j=>{const li=document.createElement('li'),d=document.createElement('span'),h=document.createElement('strong');d.textContent=fr(j.date);h.textContent=hm(total(j));li.append(d,h);return li}));
  if(!list.length){const li=document.createElement('li');li.textContent='Aucune journée pour ce mois.';$('report-days').append(li)}
  recap='Heures de '+$('mois').value+'\n'+list.map(j=>fr(j.date)+' : '+txt(j)+' = '+hm(total(j))).join('\n')+'\nTotal : '+hm(t);
  $('recap').hidden=true;renderWeek();
}
function preview(){
  const j=Object.fromEntries(hours.map(k=>[k,$(k).value]));
  const morning=!bad(j.a,j.b)&&j.a&&j.b,evening=!bad(j.c,j.d)&&j.c&&j.d;
  $('morning-total').textContent=morning?hm(duree(j.a,j.b)):'—';$('evening-total').textContent=evening?hm(duree(j.c,j.d)):'—';
  $('live-total').textContent=hm((morning?duree(j.a,j.b):0)+(evening?duree(j.c,j.d):0));
}
hours.forEach(k=>$(k).addEventListener('input',preview));
$('form').onsubmit=e=>{
  e.preventDefault();
  const j=Object.fromEntries(keys.map(k=>[k,$(k).value]));
  if(!j.date||bad(j.a,j.b)||bad(j.c,j.d)||!(j.a||j.c)){$('msg').textContent='Vérifiez les horaires : il faut une arrivée, puis un départ plus tard.';return}
  if(jours.some(v=>v.date===j.date)&&editing!==j.date&&!window.confirm('Une journée existe déjà pour cette date. Voulez-vous la remplacer ?'))return;
  const wasEditing=editing!==null;
  jours=jours.filter(v=>v.date!==j.date&&v.date!==editing).concat(j);
  $('mois').value=j.date.slice(0,7);const ok=save();render();resetForm();go('accueil');if(ok)toast(wasEditing?'Modification enregistrée.':'Journée enregistrée.');
};
const DEC='1 11:05,2 11:35,3 11:10,4 11:10,5 11:10,7 11:47,8 11:00,9 10:30 20:06,10 11:05,11 11:30,12 11:43,14 11:37,15 11:14 19:35,16 11:48,17 11:00,18 10:30 20:07,19 11:30,21 11:20,22 11:38 20:10,23 10:30,24 10:30,25 11:30,26 11:30,28 11:00,29 11:25,30 11:00,31 11:42';
$('dec').onclick=()=>{
  let count=0;for(const l of DEC.split(',')){const[n,b,d='20:00']=l.split(' '),date='2026-12-'+n.padStart(2,'0');
    if(!jours.some(v=>v.date===date)){jours.push({date,a:n==='1'?'08:28':'08:30',b,c:'18:00',d});count++}}
  $('mois').value='2026-12';const ok=save();render();if(ok)toast(count?count+' journées importées.':'La fiche est déjà chargée.');
};
$('mois').onchange=()=>{if(!$('mois').value)$('mois').value=today.slice(0,7);render()};
$('report-month').onchange=()=>{if($('report-month').value)$('mois').value=$('report-month').value;render()};
$('copier').onclick=async()=>{
  try{await navigator.clipboard.writeText(recap);toast('Récapitulatif copié.')}
  catch(e){$('recap').value=recap;$('recap').hidden=false;$('recap').select();toast('Sélectionnez le texte pour le copier.')}
};

/* PDF A4 autonome, sans CDN, incluant la totalité des journées du mois.
   Les polices standard PDF utilisent WinAnsi ; les caractères français sont encodés en octal. */
function fichePDF(){
  const mois=$('mois').value,[an,m]=mois.split('-').map(Number),nb=new Date(an,m,0).getDate();
  const esc=s=>Array.from(String(s).replace(/[’]/g,"'").replace(/[–—]/g,'-')).map(c=>{const n=c.charCodeAt(0);return n>127&&n<256?'\\'+n.toString(8).padStart(3,'0'):n>255?'?':/[\\()]/.test(c)?'\\'+c:c}).join('');
  let stream='';
  const text=(x,y,s,size=10,bold=false)=>{stream+='BT /'+(bold?'F2':'F1')+' '+size+' Tf '+x+' '+y+' Td ('+esc(s)+') Tj ET\n'};
  const rect=(x,y,w,h,fill=false)=>{stream+=x+' '+y+' '+w+' '+h+' re '+(fill?'f':'S')+'\n'};
  stream+='0.85 0.96 0.30 rg\n';rect(34,758,527,46,true);stream+='0.10 0.12 0.10 rg\n';text(48,783,'Mes Heures',19,true);text(48,767,'Fiche mensuelle - '+String(m).padStart(2,'0')+'/'+an,10);
  const cols=[34,141,203,265,327,389,450,506,561];
  stream+='0.93 0.94 0.91 rg\n';rect(34,722,527,24,true);stream+='0.12 0.12 0.12 rg\n';
  ['Jour','Arr. matin','Dép. matin','Arr. soir','Dép. soir','Matin','Soir','Total'].forEach((v,i)=>text(cols[i]+5,730,v,9,true));
  let y=722,T=0;
  stream+='0.75 G 0.5 w\n';
  for(let n=1;n<=nb;n++){
    y-=20;const date=mois+'-'+String(n).padStart(2,'0'),j=jours.find(v=>v.date===date)||{},t=total(j);T+=t;
    const nom=new Date(date+'T12:00').toLocaleDateString('fr-FR',{weekday:'long'});
    [nom+' '+n,j.a||'',j.b||'',j.c||'',j.d||'',j.a?hm(duree(j.a,j.b)):'',j.c?hm(duree(j.c,j.d)):'',t?hm(t):''].forEach((v,i)=>{rect(cols[i],y,cols[i+1]-cols[i],20);text(cols[i]+5,y+7,v,9,i===7)});
  }
  stream+='0.85 0.96 0.30 rg\n';rect(34,y-40,527,34,true);stream+='0.10 0.12 0.10 rg\n';text(48,y-28,'Total du mois : '+hm(T),15,true);
  const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream'];
  let pdf='%PDF-1.4\n',offset=[0];objects.forEach((obj,i)=>{offset.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+obj+'\nendobj\n'});
  const xref=pdf.length;pdf+='xref\n0 '+offset.length+'\n0000000000 65535 f \n'+offset.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offset.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
  return new Blob([pdf],{type:'application/pdf'});
}
$('pdf').onclick=async()=>{
  try{const filename='fiche-heures-'+$('mois').value+'.pdf',data=fichePDF();if(window.claude){const dl=await claude.use('downloads');if(dl){await dl.save({filename,data});toast('Fiche PDF exportée.');return}}
    const a=document.createElement('a'),url=URL.createObjectURL(data);a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);toast('Fiche PDF exportée.');
  }catch(e){$('etat').textContent='La fiche n’a pas été téléchargée.'}
};
render();preview();

const NOMS={a:'Arrivée matin',b:'Départ matin',c:'Arrivée soir',d:'Départ soir'};
let lues=[];
function verifier(data){
  const ok=t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t)?t:'';
  lues=[];$('lignes').replaceChildren();
  for(const r of (data&&data.jours)||[]){
    const date=data.mois+'-'+String(r.jour).padStart(2,'0');
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||isNaN(new Date(date+'T12:00')))continue;
    const box=document.createElement('div'),g=document.createElement('div'),t=document.createElement('strong'),inputs={date};
    box.className='jour';g.className='grid';
    t.textContent=fr(date)+(r.doute?' (lecture incertaine)':'')+(jours.some(v=>v.date===date)?' (remplacera la journée déjà saisie)':'');
    for(const k in NOMS){const l=document.createElement('label'),i=document.createElement('input');l.textContent=NOMS[k];i.type='time';i.value=ok(r[k]);inputs[k]=i;l.append(i);g.append(l)}
    box.append(t,g);$('lignes').append(box);lues.push(inputs);
  }
  $('verif').hidden=!lues.length;
  $('etat').textContent=lues.length?'':'Aucune journée lue. Reprends la photo bien à plat, avec plus de lumière.';
}
$('annuler').onclick=()=>{$('verif').hidden=true;lues=[]};
$('valider').onclick=()=>{
  const neuves=lues.map(l=>({date:l.date,a:l.a.value,b:l.b.value,c:l.c.value,d:l.d.value}));
  const bad=(x,y)=>(x||y)&&!(x&&y&&min(y)>min(x));
  const err=neuves.find(j=>bad(j.a,j.b)||bad(j.c,j.d)||!(j.a||j.c));
  if(err){$('etat').textContent='Vérifie les horaires du '+fr(err.date)+'.';return}
  jours=jours.filter(v=>!neuves.some(n=>n.date===v.date)).concat(neuves);
  $('mois').value=neuves[0].date.slice(0,7);save();render();$('annuler').onclick();$('etat').textContent='Journées ajoutées.';
};
async function reduire(file){
  const img=await createImageBitmap(file),k=Math.min(1,2000/Math.max(img.width,img.height)),c=document.createElement('canvas');
  c.width=img.width*k;c.height=img.height*k;c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  return new Promise(r=>c.toBlob(r,'image/jpeg',.9));
}
(async()=>{
  if(!window.claude)return;
  const sample=await claude.use('sample');
  if(!sample||!(await sample.limits()).images)return;
  $('photo-bloc').hidden=false;
  $('photo').onchange=async()=>{
    const file=$('photo').files[0];if(!file)return;
    $('etat').textContent='Lecture de la photo en cours…';$('photo').disabled=true;
    try{
      const data=await sample.json('Cette photo est une fiche d’heures manuscrite (arrivée et départ, matin et soir). Recopie uniquement les horaires d’arrivée et de départ, sans reprendre les totaux et sans rien inventer ni arrondir. Réponds en JSON seul : {"mois":"AAAA-MM","jours":[{"jour":1,"a":"08:30","b":"11:05","c":"18:00","d":"20:00","doute":false}]}. a et b = matin, c et d = soir, format 24 h. Chaîne vide si illisible ou absent, doute true si un chiffre est incertain. Si le mois n’est pas écrit, utilise '+$('mois').value+'.',{images:[await reduire(file)],modelTier:'complex',cache:false});
      verifier(data);
    }catch(e){$('etat').textContent='La photo n’a pas pu être lue. Réessaie dans un moment.'}
    $('photo').disabled=false;$('photo').value='';
  };
})();
