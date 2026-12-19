(function(){
'use strict';
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const icon=name=>'<svg class="icon" aria-hidden="true"><use href="#i-'+name+'"/></svg>';
const put=(id,t)=>$('#'+id).textContent=t;
const currency=n=>n.toLocaleString('it-IT')+' €';
function mark(key,index){
 all('button[data-'+key+']').forEach(el=>el.setAttribute('aria-pressed',String(+el.getAttribute('data-'+key)===index)));
}
// Eventi di interazione della home.
const eventFor=(kind,details={})=>document.dispatchEvent(new CustomEvent('orizon:'+kind,{detail:details}));
const menu=$('#menu'),nav=$('#nav');
function showMenu(open){
 nav.classList.toggle('show',open);
 menu.setAttribute('aria-expanded',String(open));
 menu.setAttribute('aria-label',open?'Chiudi il menu':'Apri il menu');
 menu.innerHTML=icon(open?'close':'menu');
}
menu.onclick=()=>showMenu(!nav.classList.contains('show'));
document.addEventListener('click',e=>{if(nav.classList.contains('show')&&!e.composedPath().includes(menu))showMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('show')){showMenu(false);menu.focus()}});

const data=[
 {question:'Buongiorno, dov’è il mio ordine? Quando arriva?',msg:'Ciao! Il pacco è già partito? Quando arriva?',
  phone:'Il pacco è in viaggio. Il corriere prevede la consegna per domani, tra le 9 e le 13.',
  text:'Ciao! Il tuo pacco è in viaggio. Il corriere prevede di consegnarlo domani tra le 9 e le 13. Trovi il link per seguirlo nell’email di spedizione.',
  order:'Ordine #10482',tracking:'Corriere · In viaggio, consegna prevista domani 9–13',rule:'Comunica la stima del corriere come previsione.'},
 {question:'Il mio pacco arriva domani? Devo organizzarmi per il ritiro.',msg:'Mi confermate che arriva domani?',
  phone:'Il corriere ha ritirato il pacco, ma non ha ancora indicato la data. Puoi seguire gli aggiornamenti dal link che hai ricevuto via email.',
  text:'Il corriere ha ritirato il pacco. Non c’è ancora una data prevista, quindi non posso confermarti domani. Il link nell’email di spedizione è già attivo.',
  order:'Ordine #10483',tracking:'Corriere · Ritirato, data non disponibile',rule:'Se manca una stima, indica come controllare il tracciamento.'},
 {question:'Risulta consegnato, ma qui non è arrivato nulla. Potete controllare?',msg:'Vedo “consegnato” ma non ho ricevuto il pacco.',
  phone:'Mi dispiace. Ti passo una persona del negozio con il riepilogo della spedizione, così non devi rispiegare tutto.',
  text:'Mi dispiace per il problema. Ho passato al team il numero dell’ordine e l’esito del tracciamento per una verifica con il corriere.',
  order:'Ordine #10484',tracking:'Corriere · Consegnato, cliente senza pacco',rule:'Apri una verifica con il team. Nessun rimborso automatico.'}
];

function renderPlayer(){
 const heard=locale===0||canSpeak();
 $('#speak').innerHTML=icon(playing?'stop':heard?'play':'wave')+'<span>'+(playing?'Ferma':heard?'Ascolta la chiamata':'Segui il dialogo')+'</span>';

 $('#audioStatus').textContent=channel?'':heard?'Voci sintetiche di esempio':'Voce locale assente. Scegli IT per ascoltare la chiamata.';
}
function stop(){
 const running=playing&&!recording;if(recording){recording.pause();recording=null}
 epoch++;playing=false;clearTimeout(guard);
 if(running&&synth)synth.cancel();
 $('#desk').classList.remove('speaking');$('#ask').classList.remove('saying');$('#reply').classList.remove('saying');
 renderPlayer();
}
function run(){
 if(playing){stop();return}
 const id=++epoch;
 playing=true;$('#desk').classList.add('speaking');part=0;renderPlayer();
 const voices=localVoices();
 let voice=canSpeak();
 function playLine(){
  if(id!==epoch)return;
  if(part>1){stop();return}
  const el=part?$('#reply'):$('#ask');
  el.classList.add('saying');
  let done=false;
  function follow(){if(id!==epoch||done)return;done=true;clearTimeout(guard);el.classList.remove('saying');part++;guard=setTimeout(playLine,320)}
  function showText(){if(id!==epoch||done)return;voice=false;clearTimeout(guard);put('audioStatus','Simulazione testuale');guard=setTimeout(follow,Math.max(2600,el.textContent.length*49))}
  if(!voice){showText();return}
  try{
   const u=new SpeechSynthesisUtterance(el.textContent);u.lang=languages[locale];u.voice=voices[part%voices.length];u.rate=part?1.02:1.04;u.pitch=part?1.07:.95;
   u.onend=follow;u.onerror=showText;guard=setTimeout(showText,3500);
   u.onstart=()=>{if(id===epoch&&!done){clearTimeout(guard);guard=setTimeout(follow,18500)}};
   synth.speak(u)
  }catch{showText()}
 }
 eventFor('demo_play',{ticket,audio:voice});playLine();
}

// Local, simulated conversations. Only voices already on the device may speak.
let channel=1,ticket=0,locale=1,playing=false,part=0,epoch=0,guard;
const synth=window.speechSynthesis;
let pickedLanguage=false,recording;
const recordings=["/assets/crescita/phone15-0.mp3", "/assets/crescita/phone15-1.mp3", "/assets/crescita/phone15-2.mp3"];
function recordPlayback(){
 if(playing){stop();return}
 const rec=recording=new Audio(recordings[ticket]);
 const cut=[4.20,4.50,5.37][ticket];
 playing=true;part=0;renderPlayer();
 $('#desk').classList.add('speaking');$('#ask').classList.add('saying');
 rec.ontimeupdate=()=>{
  if(rec!==recording||rec.currentTime<cut||part===1)return;
  part=1;$('#ask').classList.remove('saying');$('#reply').classList.add('saying')
 };
 rec.onended=()=>{if(rec===recording)stop()};
 rec.play().catch(()=>{if(rec===recording){stop();put('audioStatus','Audio non disponibile. Puoi leggere la conversazione.')}});
 eventFor('demo_play',{ticket,audio:true,locale})
}
const languages=['it-IT','fr-FR','de-DE'];
function localVoices(){
 return synth?synth.getVoices().filter(v=>v.localService&&v.lang.toLowerCase().slice(0,2)===languages[locale].slice(0,2)):[]
}
const canSpeak=()=>Boolean(synth&&window.SpeechSynthesisUtterance&&localVoices().length);
const examples=[
 data.map(d=>[d.msg,d.text,d.question,d.phone]),
 [
  ['Bonjour, où est ma commande ?','Votre colis est en route. La livraison est prévue demain entre 9 h et 13 h. Le lien de suivi est dans votre e-mail d’expédition.','Bonjour, où est ma commande ? Quand arrive-t-elle ?','Votre colis est en route. Le transporteur prévoit de vous livrer demain entre neuf heures et treize heures.'],
  ['Vous confirmez la livraison pour demain ?','Le transporteur a pris votre colis en charge. La date n’est pas encore confirmée. Vous pouvez suivre votre colis grâce au lien reçu par e-mail.','Est-ce que je serai livré demain ?','Le transporteur a bien récupéré votre colis. Il n’a pas encore confirmé la date de livraison.'],
  ['Mon colis est indiqué comme livré, mais je n’ai rien reçu.','Je transmets votre demande à notre équipe. Elle vérifiera la preuve de livraison auprès du transporteur.','Le suivi indique que mon colis a été livré, mais je n’ai rien reçu.','Je vous mets en relation avec notre équipe et lui transmets les détails de votre commande.']
 ],
 [
  ['Hallo, wo ist meine Bestellung?','Ihr Paket ist unterwegs. Es kommt voraussichtlich morgen zwischen 9 und 13 Uhr an. Den Link zur Sendungsverfolgung finden Sie in der Versandbestätigung.','Hallo, wo ist meine Bestellung? Wann kommt sie an?','Ihr Paket ist unterwegs. Der Paketdienst erwartet die Zustellung morgen zwischen neun und dreizehn Uhr.'],
  ['Kommt mein Paket morgen an?','Der Paketdienst hat Ihr Paket abgeholt, aber noch keinen Termin bestätigt. Den aktuellen Stand finden Sie in der Sendungsverfolgung.','Können Sie mir die Lieferung für morgen bestätigen?','Der Paketdienst hat Ihr Paket abgeholt. Es gibt noch keinen bestätigten Liefertermin.'],
  ['Laut Sendungsverfolgung wurde das Paket zugestellt. Ich habe es aber nicht bekommen.','Ich leite Ihre Anfrage an unser Team weiter. Wir prüfen den Zustellnachweis mit dem Paketdienst.','Mein Paket ist als zugestellt markiert. Ich habe aber nichts erhalten.','Ich verbinde Sie mit unserem Team und gebe die Angaben zur Bestellung direkt weiter.']
 ]
];
function renderDesk(){
 stop();
 const packet=data[ticket],rows=examples[locale][ticket];
 mark('channel',channel);mark('ticket',ticket);mark('locale',locale);
 $('#desk').dataset.mode=channel?'chat':'voice';
 $('#desk').dataset.request=ticket;
 $('.lookup span').textContent=['In transito','Ritirato dal corriere','Consegna da verificare'][ticket];
 const ask=$('#ask'),reply=$('#reply');
 ask.lang=reply.lang=languages[locale];
 ask.textContent=rows[channel?0:2];reply.textContent=rows[channel?1:3];
 $('#order').innerHTML=icon('box')+' '+packet.order;
 put('carrier',['In viaggio','Ritirato','Consegnato'][ticket]);
 put('eta',['Domani, 9–13','Da confermare','Contestata'][ticket]);
 put('rule',packet.rule);
 $('#outcome').classList.toggle('team',ticket===2);
 $('#outcome').innerHTML=icon(ticket===2?'user':'check')+(ticket===2?channel?'In verifica con il team':'Passaggio a una persona':channel?'Risposta inviata in automatico':'Risposta telefonica AI');
 $('#speak').hidden=Boolean(channel);
 if(channel)put('audioStatus','');
 if(!reduced.matches){update($('.chatFlow'));update($('.orderInfo'))}
}
for(const [i,t] of [15,28,12,43,35,75,31,45,20,60,95,52,29,60,67,48,20,29,85,58,18,47,63,42,30,61,71,35,92,55,24,16,47,19,30,12].entries()){
 const stick=document.createElement('i');stick.style.cssText='height:'+t+'%;animation-delay:-'+((i*97)%540)+'ms';$('.waves').append(stick)
}
for(const key of ['ticket','channel','locale']){
 for(const b of all('[data-'+key+']'))b.onclick=()=>{
  const n=+b.dataset[key];
  if(key==='ticket')ticket=n;
  else if(key==='channel'){channel=n;if(!pickedLanguage)locale=channel?1:0}
  else{locale=n;pickedLanguage=true}
  renderDesk();eventFor('care_demo',{channel,ticket,locale})
 }
}
$('#speak').onclick=()=>locale===0?recordPlayback():run();window.addEventListener('pagehide',stop);
if(synth)synth.addEventListener('voiceschanged',()=>{if(!playing)renderPlayer()});
const terms=[
 ['Francese','fr','Chaudière gaz à condensation'],['Tedesco','de','Gas-Brennwerttherme'],
 ['Francese · Belgio','fr-BE','Chaudière à condensation au gaz'],['Neerlandese','nl','HR-combiketel op gas'],
 ['Portoghese','pt-PT','Caldeira de condensação a gás'],['Tedesco · Austria','de-AT','Gasbrennwertgerät'],
 ['Spagnolo · Spagna','es','Caldera de gas de condensación']
];
function localTerm(i){
 const [name,lang,term]=terms[i];
 put('marketLang',name+' · Esempio di ricerca');put('marketTerm',term);$('#marketTerm').lang=lang;
 if(!reduced.matches)update($('.language'))
}





let from='diretto';
all('[data-source]').forEach(a=>a.addEventListener('click',()=>{from=a.dataset.source;eventFor('contact_click',{from})}));
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const animations=matchMedia('(min-width:1000px) and (min-height:690px) and (prefers-reduced-motion:no-preference)');
const clamp=v=>Math.min(Math.max(0,v),1);
function update(el){el.classList.remove('update');void el.offsetWidth;el.classList.add('update')}
function press(selector,fn){
 for(const el of all('button[data-'+selector+']'))el.addEventListener('click',()=>fn(Number(el.dataset[selector])));
}
function gesture(el,fn){
 let start;
 el.addEventListener('pointerdown',e=>{if(e.isPrimary)start=[e.clientX,e.clientY]});
 el.addEventListener('pointercancel',()=>start=null);
 el.addEventListener('pointerup',e=>{
  if(!start||!e.isPrimary)return;
  const dx=e.clientX-start[0],dy=Math.abs(e.clientY-start[1]);start=null;
  if(Math.abs(dx)>32&&dy<Math.abs(dx)*.8)fn(dx>0?-1:1);
 });
}
const charts=[
 ['Climando','7.373.609 € di vendite (+72%) · 10.301 ordini','/img/home/grafico-climando.webp'],
 ['Manfrellotti','336.831 € di vendite (+36%) · 4.054 ordini','/img/home/grafico-manfrellotti.webp'],
 ['F.lli Fontana','123.792 € di vendite · Da meno di 1.000 a oltre 20.000 € al mese','/img/home/grafico-fontana.webp'],
 ['London Store','855.012 € di vendite (+65%) · 13.224 ordini','/img/home/grafico-london.webp']
];
const zoom=$('#zoom');
let report=0;
function viewChart(i){
 report=(i+charts.length)%charts.length;
 const [shop,key,photo]=charts[report];
 const period=report===2?'Dal 1° gennaio al 5 novembre 2026.':'Dal 1° gennaio al 26 ottobre 2026, confronto con lo stesso periodo del 2025.';
 put('chartTitle',shop+' · Shopify');put('chartKey',key);
 put('chartNote',period+' Vendite totali del negozio su tutti i canali.');
 $('#large').alt=shop+' · '+key+'. '+period;
 $('#large').src=photo;
 if(!zoom.open)zoom.showModal();
 $('.zoomScroll').scrollLeft=0;
 eventFor('case_view',{shop})
}
press('proof',viewChart);
press('report',d=>viewChart(report+d));
zoom.addEventListener('keydown',e=>{if(e.target===$('.zoomScroll'))return;if(e.key==='ArrowLeft')viewChart(report-1);if(e.key==='ArrowRight')viewChart(report+1)});
for(const el of [zoom]){
 el.querySelector('.x').onclick=()=>el.close();
 el.addEventListener('click',e=>{if(e.target!==el)return;const r=el.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)el.close()});
}
press('year',i=>{
 mark('year',i);$('.graph').dataset.yr=i;
 $('.graphReadout').textContent=i?'A luglio 2026 le vendite superano 1,2 milioni di euro. È il picco della stagione.':'Anche nel 2025 le vendite salgono in estate. Il picco era a giugno, un mese prima.';
 update($('.graphReadout'));eventFor('chart_compare',{year:2025+i})
});
const values=["89.403 \u20ac", "85.662 \u20ac", "16.071 \u20ac", "12.291 \u20ac", "7.501 \u20ac", "5.244 \u20ac", "4.321 \u20ac"];
const locations=[[4,39],[51,25],[11,28],[16,18],[3,56],[63,52],[0,20]];
const countries=all('[data-land]'),tag=$('.mapTag');
function route(i){
 mark('land',i);
 all('[data-route]').forEach(n=>n.classList.toggle('selected',+n.dataset.route===i));
 tag.style.left=locations[i][0]+'%';tag.style.top=locations[i][1]+'%';tag.classList.toggle('group',i===6);
 put('country',i===6?'Spagna, Irlanda, Ungheria, Finlandia e Cechia':countries[i].textContent);
 put('amount',values[i]);localTerm(i);
}
route(0);
press('land',i=>{route(i);eventFor('market_view',{i})});
all('.market,.dots [data-route]').forEach(n=>{n.style.cursor='pointer';n.addEventListener('click',()=>countries[+n.dataset.route].click())});
let shot=0;
const looks=all('.look img');
function flipLook(d){
 shot=(shot+d+looks.length)%looks.length;
 looks.forEach((im,i)=>im.classList.toggle('visible',i===shot));
 put('lookName',['London Store · Donna','London Store · Uomo','Il negozio di Napoli'][shot]);
 eventFor('london_photo',{shot})
}
press('look',flipLook);gesture($('#london'),flipLook);

renderDesk();
const months=[
 ['Gennaio','Le vendite partono da meno di 1.000 €.'],
 ['Febbraio','Le vendite iniziano a salire.'],
 ['Marzo','La curva prende slancio.'],
 ['Aprile','Le vendite superano i 10.000 €.'],
 ['Maggio','Primo mese sopra i 20.000 €.'],
 ['Giugno','Il fatturato resta intorno ai 20.000 €.'],
 ['Luglio','La domanda rallenta rispetto a giugno.'],
 ['Agosto','Il mese chiude sui livelli di luglio.'],
 ['Settembre','Ripartono le vendite dopo l’estate.'],
 ['Ottobre','Il picco del periodo, oltre 20.000 €.']
];
let month=9;
function showMonth(n){
 month=(n+10)%10;mark('month',month);
 put('fontMonth',months[month][0]);put('fontNote',months[month][1]);
 $('#fontRay').setAttribute('d','M'+all('[data-month]')[month].dataset.xy+'V241');
 if(!reduced.matches)update($('.readFont>div'))
}
showMonth(9);
press('month',showMonth);press('point',d=>showMonth(month+d));
gesture($('.plot15'),d=>showMonth(month+d));
$('.plot15').addEventListener('keydown',e=>{
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();showMonth(month+(e.key==='ArrowRight'?1:-1));all('[data-month]')[month].focus({preventScroll:true})}
});
const rateButton=$('#rateButton'),shipChange=$('#shipChange');
rateButton.setAttribute('aria-expanded','false');rateButton.setAttribute('aria-controls','shipChange');
rateButton.onclick=()=>{
 shipChange.hidden=!shipChange.hidden;rateButton.setAttribute('aria-expanded',String(!shipChange.hidden));
 $('#rateButton span').textContent=shipChange.hidden?'Confronta le tariffe di spedizione':'Chiudi il confronto';
 if(!shipChange.hidden&&!reduced.matches)update(shipChange)
};
const jobs=[
 [
  "Leonardo scrive la scheda.",
  "Nel titolo del listino c’è solo il modello. Leonardo recupera potenza e tecnologia dalla scheda tecnica.",
  "Dal listino",
  "Ferroli Bluehelix Theta 24C",
  "Titolo per la ricerca",
  "Caldaia a condensazione Ferroli Bluehelix Theta 24C, 24 kW"
 ],
 [
  "Holmes controlla la spedizione.",
  "Senza il peso imballato, il costo di consegna in Francia può azzerare il margine. Holmes chiede una verifica prima della pubblicazione.",
  "Peso imballato",
  "Dato mancante",
  "Azione",
  "Verificare il peso con il magazzino"
 ],
 [
  "Galileo traduce per la Francia.",
  "Adatta il titolo alla ricerca di chi acquista in Francia e conserva modello, unità di misura e potenza.",
  "In italiano",
  "Caldaia a condensazione",
  "In francese",
  "Chaudière gaz à condensation Ferroli 24 kW"
 ],
 [
  "Volta prepara Google Shopping.",
  "Collega la variante da 24 kW al feed francese. Controlla che la pagina di destinazione mostri lo stesso modello e prezzo.",
  "Mercato",
  "Francia · EUR",
  "Prodotto nel feed",
  "Ferroli · Theta 24C · 24 kW"
 ],
 [
  "Archimede segue l’ordine.",
  "Il cliente compra la caldaia. Browser e server segnalano la stessa vendita. Archimede abbina gli identificativi per evitare un doppio conteggio.",
  "Segnali ricevuti",
  "Browser + server",
  "Acquisti registrati",
  "1 ordine in Francia"
 ],
 [
  "Fibonacci calcola il margine.",
  "Dal ricavo netto sottrae prodotto, consegna e pubblicità. Il team decide se conviene aumentare il budget in Francia.",
  "Esempio al netto IVA",
  "600 € − 420 € di prodotto − 60 € di consegna − 45 € di annunci",
  "Margine di contribuzione",
  "75 € su questo ordine"
 ]
];
const crew=$('#strumenti'),bots=all('[data-robot]'),sequence=$('#sequence');
let selected=0,timer=null;
function pauseCrew(){
 clearTimeout(timer);timer=null;
 sequence.setAttribute('aria-pressed','false');
 sequence.innerHTML=icon('play')+'<span>'+(selected===5?'Rivedi':selected?'Continua':'Avvia la sequenza')+'</span>';
 crew.classList.remove('playing')
}
function robot(n){
 selected=(n+6)%6;const job=jobs[selected];
 crew.style.setProperty('--beam',bots[selected].style.getPropertyValue('--color'));
 mark('robot',selected);
 put('partNo','0'+(selected+1)+' / 06');
 ['jobTitle','jobDetail','jobInput','jobBefore','jobTag span','jobAfter'].forEach((id,i)=>put(id,job[i]));
 $('.scan').dataset.scene=selected;
 put('sceneTag',['24 kW','Peso?','IT → FR','Shopping','1 ordine','75 €'][selected]);
 if(!reduced.matches){update($('.output'));update($('#fieldNote'));update($('.plate'))}
 const touch=innerWidth<=760;
 const x=touch?(selected%3+.5)/3:(selected+.5)/6;
 crew.style.setProperty('--spot',x*100+'%');
 crew.style.setProperty('--floor',touch&&selected<3?'48%':'97%');
}
function pickRobot(n){
 robot(n);pauseCrew();eventFor('agent_select',{selected})
}
function advanceCrew(){
 if(selected===5){pauseCrew();return}
 timer=setTimeout(()=>{robot(selected+1);advanceCrew()},5200)
}
press('robot',pickRobot);press('skip',delta=>pickRobot(selected+delta));
gesture($('.lineup'),d=>pickRobot(selected+d));
$('.lineup').addEventListener('keydown',e=>{
 const move=innerWidth<=760?3:1;
 const choices={ArrowLeft:selected-1,ArrowRight:selected+1,ArrowDown:selected+move,ArrowUp:selected-move,Home:0,End:5};
 if(e.key in choices){e.preventDefault();pickRobot(choices[e.key]);bots[selected].focus({preventScroll:true})}
});
sequence.onclick=()=>{
 if(timer){pauseCrew();return}
 if(selected===5)robot(0);
 const mission=$('.mission').getBoundingClientRect(),lineTop=$('.lineup').getBoundingClientRect().top;
 if(mission.bottom>innerHeight-12){
  const shift=Math.min(mission.bottom-innerHeight+18,Math.max(0,lineTop-78));
  if(shift>5)scrollBy({top:shift,behavior:reduced.matches?'instant':'smooth'})
 }
 sequence.setAttribute('aria-pressed','true');sequence.innerHTML=icon('stop')+'<span>Pausa</span>';
 crew.classList.add('playing');advanceCrew()
};
robot(0);
document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();pauseCrew()}});
const mast=$('#mast'),orbit=$('.orbit'),opening=$('.opening'),graph=$('.graph'),mapWrap=$('.mapWrap');
const scenes=all('.chapter,.shipping,.atlas,.london,.care,.crew'),panels=all('.chapter'),sectionLinks=all('#nav a');
const variables=(el,key,value)=>el.style.setProperty('--'+key,value.toFixed(3));
const partEls=[$('#metodo'),$('#buytutto'),$('#assistenza'),crew,$('#climando')];
const closure=$('#parliamone'),fontGraph=$('.plot15');
let frame=0,px=0,py=0;
function paint(){
 frame=0;
 const vh=innerHeight,top=scrollY,openingHeight=opening.offsetHeight;
 const positions=scenes.map(el=>el.getBoundingClientRect());
 const fold=vh*.44,at=partEls.map(el=>el.getBoundingClientRect().top);
 const active=closure.getBoundingClientRect().top<fold||at[0]>fold?-1:at[4]<fold?1:at[3]<fold?3:at[2]<fold?2:at[1]<fold?1:0;
 mast.classList.toggle('compact',top>28);mast.classList.toggle('atContact',closure.getBoundingClientRect().top<=100);
 sectionLinks.forEach((a,i)=>{a.classList.toggle('current',i===active);if(i===active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
 if(reduced.matches)return;
 if(top<openingHeight+150){
  variables(orbit,'fly',clamp(top/openingHeight*1.35));variables(orbit,'x',px);variables(orbit,'y',py)
 }
 for(let i=0;i<positions.length;i++){
  const el=scenes[i],r=positions[i];
  const visible=r.bottom>=-vh*.3&&r.top<vh+50;
  if(visible||!el.dataset.init){
   el.dataset.init='1';
   const show=clamp((vh-r.top)/Math.min(vh*.7,r.height*.84));
   variables(el,'show',1-Math.pow(1-show,2));variables(el,'travel',clamp((vh-r.top)/(vh+r.height))*2-1);
  }
  if(el.classList.contains('chapter')&&panels.indexOf(el)<panels.length-1&&animations.matches)variables(el,'out',clamp((vh-positions[i+1].top)/Math.min(vh,r.height)))
 }
 for(const item of [graph,mapWrap,fontGraph]){
  const r=item.getBoundingClientRect();
  const fraction=clamp((vh*.99-r.top)/Math.min(vh*.5,r.height*1.29));
  variables(item,'trace',fraction)
 }

}
function queue(){if(!frame)frame=requestAnimationFrame(paint)}
let prevMobile=null;
function sizes(){
 const vh=innerHeight;
 for(const el of panels){
  const h=el.offsetHeight;
  const enabled=animations.matches&&h+54<=vh;
  el.classList.toggle('pinned',enabled);el.style.setProperty('--pin',Math.max(0,vh-h)+'px');delete el.dataset.init
 }
 if(prevMobile!== (innerWidth<=760)){prevMobile=innerWidth<=760;robot(selected)}
 if(reduced.matches){pauseCrew()}
 queue()
}
if('IntersectionObserver' in window){
 const watch=new IntersectionObserver(items=>items.forEach(item=>{
  item.target.classList.toggle('onstage',item.isIntersecting);
  if(item.isIntersecting){
   if(item.target.id==='andamento')item.target.classList.add('chartIn');
   if(item.target.id==='desk'&&!item.target.classList.contains('seen')&&!reduced.matches){
    update($('.chatFlow')); update($('.orderInfo'))
   }
   item.target.classList.add('seen')
  }
  else if(item.target===crew)pauseCrew();else if(item.target.id==='desk'&&playing)stop()
 }),{threshold:0});
 for(const el of [crew,$('#andamento'),$('#desk'),$('.marginCompare'),$('.mfTag'),$('.lineup'),$('.methodList')])watch.observe(el)
}
if(matchMedia('(pointer:fine)').matches){
 opening.addEventListener('pointermove',e=>{px=(e.clientX/innerWidth-.5)*17;py=(e.clientY/innerHeight-.5)*15;queue()});
 opening.addEventListener('pointerleave',()=>{px=py=0;queue()});
 $('.lineup').addEventListener('pointermove',e=>{
  const r=e.currentTarget.getBoundingClientRect();
  variables(crew,'tilt',((e.clientX-r.left)/r.width-.5)*12)
 });
 $('.lineup').addEventListener('pointerleave',()=>variables(crew,'tilt',0))
}
reduced.addEventListener('change',sizes);
window.addEventListener('resize',sizes,{passive:true});
window.addEventListener('scroll',queue,{passive:true});
window.addEventListener('pageshow',sizes);
document.fonts.ready.then(sizes);
sizes();


// Ignition. Media playback starts only after an explicit selection.
const cinema=$('#cinema'),movie=$('#film'),playback=$('#playback'),chapters=all('.sceneNav [data-play]');
let chapter=-1,lastTrigger=null;
function notePlayback(text){
 playback.hidden=!text;playback.textContent=text
}
function highlightChapter(){
 const next=chapters.reduce((n,el,i)=>movie.currentTime+.05>=+el.dataset.play?i:n,0);
 if(next===chapter)return;
 chapter=next;chapters.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===next)));
}
function playFilm(sec,trigger){
 stop(); pauseCrew();
 if(!cinema.open){
  lastTrigger=trigger;
  if(nav.classList.contains('show')){showMenu(false);lastTrigger=menu}
  cinema.showModal();cinema.scrollTop=0;
 }
 notePlayback('');
 if(sec||movie.currentTime||movie.ended)movie.currentTime=sec;
 const request=movie.play();
 if(request)request.catch(e=>{
  if(!cinema.open||e.name==='AbortError')return;
  notePlayback(e.name==='NotAllowedError'?'Premi Riproduci nel lettore per iniziare.':'Il video non è disponibile qui. Puoi aprirlo dal sito Orizon con il link in basso.')
 });
 eventFor('video_chapter',{second:sec})
}
for(const btn of all('[data-play]'))btn.onclick=()=>playFilm(Number(btn.dataset.play),btn);
movie.addEventListener('timeupdate',highlightChapter);
movie.addEventListener('seeked',highlightChapter);
movie.addEventListener('playing',()=>notePlayback(''));
movie.addEventListener('ended',()=>eventFor('video_completed'));
cinema.addEventListener('close',()=>{movie.pause();if(lastTrigger?.offsetWidth)lastTrigger.focus({preventScroll:true})});
cinema.querySelector('.x').onclick=()=>cinema.close();
cinema.addEventListener('click',e=>{
 if(e.target!==cinema)return;
 const r=cinema.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)cinema.close()
});
cinema.querySelector('[data-source]').addEventListener('click',()=>{lastTrigger=null;cinema.close()});
if(location.hash==='#video-ignition')cinema.showModal();



// Two independent Shopify comparisons. Each bar is a complete week.
for(const panel of all('.salesWindow')){
 const bars=Array.from(panel.querySelectorAll('.sPlot button'));
 let current=bars.findIndex(b=>b.getAttribute('aria-pressed')==='true');
 const choose=(i,focus=false)=>{
  bars[current].setAttribute('aria-pressed','false');
  current=(i+bars.length)%bars.length;
  const bar=bars[current];
  bar.setAttribute('aria-pressed','true');
  panel.querySelector('.sRead span').textContent=bar.getAttribute('aria-label');
  if(focus)bar.focus({preventScroll:true})
 };
 bars.forEach((b,i)=>{
  b.onclick=()=>choose(i);
  b.onkeydown=e=>{
   if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();choose(i+(e.key==='ArrowRight'?1:-1),true)}
  }
 });
 panel.querySelectorAll('.sRead button').forEach((btn,i)=>btn.onclick=()=>choose(current+(i?1:-1)))
}
press('era',i=>{
 mark('era',i);
 all('.salesWindow').forEach((el,k)=>el.hidden=i!==k);
 eventFor('shopify_sales_window',{index:i})
});
const demoMode=i=>{
 if(!i)stop();
 mark('care',i);
 $('#realDesk').hidden=!!i;
 $('#desk').hidden=$('#demoHint').hidden=!i;
 put('careLabel',i?'Simulazione con ordini di esempio':'Interfaccia reale di Buytutto con dati di esempio');
 queue()
};
press('care',demoMode);
$('#tryDemo').onclick=()=>{
 demoMode(1);
 $('[data-care="1"]').focus({preventScroll:true});
 $('#customer-care').scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'})
};
const screenBox=$('#careZoom'),scrollBox=$('.careScroll');
function showDetail(i){
 mark('detail',i);
 const parts=all('.mobileCare img');
 parts.forEach((img,n)=>img.hidden=n!==i);
 const panel=$('.mobileCare');
 panel.scrollTop=i===1 ? Math.max(0,parts[1].clientHeight*.77-panel.clientHeight*.8) : 0;
 const left=scrollBox.scrollWidth*[.12,.505,.89][i]-scrollBox.clientWidth/2;
 scrollBox.scrollTo({left,top:0,behavior:'instant'})
}
$('#enlargeDesk').onclick=()=>{
 screenBox.showModal();
 showDetail(1);
 eventFor('care_preview')
};
press('detail',showDetail);
screenBox.addEventListener('keydown',e=>{
 if(e.target.closest('.viewChoices')&&['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault();
  const index=(Number(e.target.dataset.detail)+(e.key==='ArrowRight'?1:2))%3;
  showDetail(index);all('.viewChoices button')[index].focus()
 }
});
screenBox.querySelector('.x').onclick=()=>screenBox.close();
screenBox.addEventListener('click',e=>{if(e.target===screenBox){
 const r=screenBox.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)screenBox.close()
}});
const form=$('#modulo'), fields=form.elements;
let contactPhase=false, counted=false, sending=false;
const callInstead=()=>fields.budget.value==='Preferisco dirlo a voce';
function storeAddress(v){
 if(!v||/[\s\\]/.test(v)||(/:\/\//.test(v)&&!/^https?:\/\//i.test(v)))return '';
 try{
  const u=new URL(/^https?:\/\//i.test(v)?v:'https://'+v);
  if(u.username||u.password||u.port||!/^([a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/i.test(u.hostname))return '';
  return u.origin+u.pathname.replace(/\/$/,'')
 }catch{return ''}
}
function problem(key,msg){
 const els=Array.from(form.querySelectorAll('[name="'+key+'"]'));
 for(const el of els){
  if(msg)el.setAttribute('aria-invalid','true');
  else el.removeAttribute('aria-invalid');
 }
 put(key+'Error',msg);
 return msg?els[0]:null
}
function validate(){
 const problems=[];
 function test(k,invalid,msg){const e=problem(k,invalid?msg:'');if(e)problems.push(e)}
 if(!contactPhase){
  test('sito',!storeAddress(fields.sito.value.trim()),'Inserisci il dominio del negozio, per esempio negozio.it.');
  test('budget',!fields.budget.value,'Scegli una fascia o indica che preferisci parlarne a voce.');
 }else{
  const phone=fields.telefono.value.trim();
  test('nome',fields.nome.value.trim().length<2,'Scrivi il tuo nome.');
  test('email',!fields.email.validity.valid||!/^.+@[^@ ]+\.[^@. ]{2,}$/.test(fields.email.value.trim()),'Controlla l’indirizzo email a cui vuoi ricevere la risposta.');
  test('telefono',phone?!/^\+?[\d ()\/.-]+$/.test(phone)||!/^\d{6,16}$/.test(phone.replace(/\D/g,'')):callInstead(),phone?'Controlla il numero, incluso il prefisso.':'Inserisci il numero a cui posso chiamarti.')
 }
 if(!problems.length)return true;
 problems[0].focus();
 problems[0].closest('.formField,fieldset').scrollIntoView({block:'nearest'});
 return false
}
function switchPhase(next){
 contactPhase=next;
 $('#storeStep').hidden=next;
 $('#personStep').hidden=!next;
 $('#nextStep').type=next?'button':'submit';
 $('#nextStep').disabled=next;
 $('#invia').disabled=!next;
 $('#sendFail').hidden=true;
 all('.phases div').forEach((el,i)=>{
  if(i===Number(next))el.setAttribute('aria-current','step');
  else el.removeAttribute('aria-current')
 });
 if(next){
  put('summarySite',storeAddress(fields.sito.value.trim()).replace(/^https?:\/\//,''));
  put('summarySpend',fields.budget.value);
  fields.telefono.required=callInstead();
  put('optional',callInstead()?'per richiamarti':'facoltativo');
  problem('telefono','');
  if(!counted){counted=true;window.orizonPasso?.({budget:fields.budget.value})}
 }
 const first=next?fields.nome:fields.sito;
 first.focus({preventScroll:true});
 if(form.getBoundingClientRect().top<80||form.getBoundingClientRect().bottom>innerHeight)form.scrollIntoView({block:'start',behavior:'instant'})
}
function afterReceipt(d){
 let saved=false;
 try{
  sessionStorage.setItem('orizon-ricevuto',JSON.stringify({
   email:d.email, sito:d.sito.replace(/^https?:\/\//,'').replace(/\/$/,''),
   budget:d.budget,alto:!['Niente, ancora','Meno di 5.000 €'].includes(d.budget)
  }));
  saved=true
 }catch{}
 setTimeout(()=>location.assign('/ricevuto'),saved?150:600);
 if(!saved)window.orizonLead?.(d)
}
function busy(value){
 sending=value;
 form.setAttribute('aria-busy',String(value));
 for(const el of form.querySelectorAll('#personStep input,#personStep button'))el.disabled=value;
 $('#invia span').textContent=value?'Invio in corso…':'Invia ad Antonio'
}
form.oninput=e=>{
 const k=e.target.name;
 if(k&&$('#'+k+'Error'))problem(k,'');
 $('#sendFail').hidden=true
};
$('#changeSite').onclick=()=>switchPhase(false);
$('#invia').disabled=true;
form.onsubmit=async e=>{
 e.preventDefault();
 if(sending||fields._gotcha.value||!validate())return;
 if(!contactPhase){switchPhase(true);return}
 const d=Object.fromEntries(new FormData(form));
 d.sito=storeAddress(d.sito.trim());
 if(!d.sito||!d.budget){switchPhase(false);validate();return}
 d.nome=d.nome.trim(); d.email=d.email.trim(); d.telefono=d.telefono.trim();
 d._subject='Parliamone: '+d.sito;
 d.pagina=location.origin+location.pathname+location.hash;
 busy(true);
 $('#sendFail').hidden=true;
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),15000);
 try{
  const r=await fetch(form.action,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(d),signal:controller.signal});
  if(!r.ok)throw Error('Invio');
  afterReceipt(d)
 }catch{
  busy(false);
  $('#sendFail').hidden=false;
  $('#sendFail').scrollIntoView({block:'nearest'})
 }finally{clearTimeout(timeout)}
};
window.addEventListener('pageshow',e=>{
 if(e.persisted&&sending){busy(false);form.reset();counted=false;switchPhase(false)}
});
const oldSections={'atto-conti':'metodo','m-conti':'metodo','m-risultato':'risultati','squadra':'strumenti','ignition':'strumenti','come-lavoriamo':'metodo','m-catalogo':'strumenti','m-chi':'chi-guida','atto-catalogo':'strumenti','piatto-feed':'strumenti','magazzino':'buytutto'};
function goToLegacySection(){
 const target=oldSections[location.hash.slice(1)];
 if(typeof target==='string')document.getElementById(target)?.scrollIntoView({behavior:'instant'})
}
goToLegacySection();
window.addEventListener('hashchange',goToLegacySection);


// The native rail supports touch scrolling, keyboard navigation and a static expanded view.
const track=$('#clientTrack'),brandRoot=$('.brands'),toggle=$('#brandExpand'),auto=$('#brandAuto');
let rolling=!reduced.matches,railTimer,railVisible=false,railHover=false,expanded=false;
const pauseMark=auto.innerHTML;
function moveRail(dir){
 const extent=track.scrollWidth-track.clientWidth;
 const jump=track.children[1].offsetLeft-track.children[0].offsetLeft;
 const origin=track.scrollLeft;
 const wrap=dir>0&&origin>extent-3||dir<0&&origin<3;
 track.scrollTo({left:wrap?(dir>0?0:extent):origin+dir*jump,behavior:reduced.matches||wrap?'instant':'smooth'})
}
function schedule(){
 clearTimeout(railTimer);
 auto.innerHTML=rolling?pauseMark:icon('play');
 auto.setAttribute('aria-label',rolling?'Pausa scorrimento clienti':'Avvia scorrimento clienti');
 if(rolling&&!expanded&&railVisible&&!railHover&&!document.hidden)railTimer=setTimeout(()=>{moveRail(1);schedule()},2400)
}
function halt(){rolling=false;schedule()}
$('#prevBrand').onclick=()=>{halt();moveRail(-1)};
$('#nextBrand').onclick=()=>{halt();moveRail(1)};
auto.onclick=()=>{rolling=!rolling;schedule()};
track.addEventListener('pointerdown',halt,{passive:true});
track.addEventListener('wheel',e=>{if(Math.abs(e.deltaX)>5)halt()},{passive:true});
track.addEventListener('focusin',halt);
track.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){railHover=true;schedule()}});
track.addEventListener('pointerleave',()=>{railHover=false;schedule()});
track.addEventListener('keydown',e=>{
 if(!expanded&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();halt();moveRail(e.key==='ArrowRight'?1:-1)}
});
toggle.onclick=()=>{
 expanded=!expanded;
 halt();
 brandRoot.classList.toggle('showAll',expanded);
 toggle.setAttribute('aria-expanded',String(expanded));
 toggle.innerHTML=expanded?'Riduci elenco '+icon('close'):'Tutti i 30 clienti '+icon('plus');
 track.scrollLeft=0;
 brandRoot.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
 sizes()
};
document.addEventListener('visibilitychange',schedule);
reduced.addEventListener('change',()=>{if(reduced.matches)halt()});
if('IntersectionObserver' in window)new IntersectionObserver(items=>{
 railVisible=items[0].isIntersecting;schedule()
}).observe(brandRoot);
schedule();

})();
