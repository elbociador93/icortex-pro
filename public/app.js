(function(){
const $=i=>document.getElementById(i),app=$('app'),C=window.CARTE;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k){try{return localStorage.getItem('icx_'+k)}catch(e){return null}},set(k,v){try{v==null?localStorage.removeItem('icx_'+k):localStorage.setItem('icx_'+k,v)}catch(e){}}};
const TVURL=location.pathname==='/tv',KEY=TVURL?'tv':'sess';
let S=null,sess=null,tab=TVURL?'tv':'crea',busy=false,until=0,total=0,lost=0,sound=store.get('mute')!=='1',lastTick=0,sent=-1,ask='',sel=[],peek=-1;
try{sess=JSON.parse(store.get(KEY)||'null')}catch(e){}
const urlCode=(new URLSearchParams(location.search).get('s')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);
let invito=!TVURL&&urlCode; // arrivato con il QR: basta il nome
if(urlCode){if(!TVURL)tab='entra';if(sess&&sess.code!==urlCode)sess=null}
const COL=['#b8a2ec','#d6fb5a','#f4c6a1','#92d8da','#f2a4c2','#ffd15c','#8fb8ff','#9be3a5'];
const ZAP='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 2 4 13.5h6L8.500 22 20 10.500h-6.500z"/></svg>';

// ---- Suoni: onde piene e vicine al massimo, nelle frequenze che gli altoparlanti dei telefoni riproducono meglio.
let ac,out;
function unlock(){try{
  if(navigator.audioSession)navigator.audioSession.type='playback'; // iPhone: suona anche con la levetta su silenzioso, dove supportato
  if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();out=ac.createDynamicsCompressor();out.threshold.value=-10;out.knee.value=4;out.ratio.value=12;out.attack.value=.002;out.release.value=.08;out.connect(ac.destination)}
  if(ac.state!=='running')ac.resume()}catch{}}
['pointerup','touchend','click','keydown'].forEach(e=>addEventListener(e,unlock,true));
const SND={ // [inizio, durata, frequenza iniziale, frequenza finale, volume]
  buzz:[[0,.16,880,880,.95],[.19,.16,880,880,.95],[.38,.5,1320,1320,.95]],
  ok:[[0,.13,1047,1047,.8],[.14,.13,1319,1319,.8],[.28,.13,1568,1568,.8],[.42,.45,2093,2093,.85]],
  ko:[[0,.3,420,380,.95],[.34,.65,330,250,.95]],
  tick:[[0,.09,1500,1500,.75]],
  via:[[0,.12,1200,1200,.7]],
  vince:[[0,.15,1047,1047,.85],[.16,.15,1319,1319,.85],[.32,.15,1568,1568,.85],[.48,.3,2093,2093,.9],[.8,.15,1568,1568,.85],[.96,.8,2093,2093,.9]]};
function notes(c,dest,name,t0){for(const [s,d,f1,f2,v] of SND[name])for(const [type,k,g] of [['square',1,.55],['sawtooth',1.006,.45]]){
  const o=c.createOscillator(),a=c.createGain(),t=t0+s;o.type=type;o.frequency.setValueAtTime(f1*k,t);o.frequency.linearRampToValueAtTime(f2*k,t+d);
  a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(v*g,t+.006);a.gain.setValueAtTime(v*g,t+d-.03);a.gain.linearRampToValueAtTime(0,t+d);o.connect(a);a.connect(dest);o.start(t);o.stop(t+d+.01)}}
function play(n){if(!sound||!ac||ac.state!=='running')return;try{notes(ac,out,n,ac.currentTime+.01)}catch{}}
const vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch{}};
function drawSound(){$('snd').setAttribute('aria-label',sound?'Spegni il suono':'Accendi il suono');$('snd').innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6.500 9H3v6h3.500L11 19z"/>${sound?'<path d="M15 9a4 4 0 0 1 0 6M18 6a9 9 0 0 1 0 12"/>':'<path d="m16 9 6 6M22 9l-6 6"/>'}</svg>`}

// ---- Collegamento
let tt;const toast=m=>{const t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),3200)};
async function api(p,b,signal){let r,j;try{r=await fetch('/api/'+p,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b),signal})}catch(e){throw Error('Collegamento assente. Riprova.')}
  try{j=await r.json()}catch(e){throw Error('Il gioco non risponde. Riprova.')}if(!r.ok)throw Object.assign(Error(j.error||'Errore'),{game:r.status===400});return j}
const act=async(type,x)=>{if(!sess)return;try{await api('act',Object.assign({round:S?S.round:0},sess,x||{},{type}))}catch(e){toast(e.message)}};
let ctl=null,run=0;
async function listen(){const my=++run;if(ctl)ctl.abort();
  while(sess&&my===run){const c=ctl=new AbortController(),to=setTimeout(()=>c.abort(),28000);
    try{const j=await api('state',Object.assign({},sess,{v:S?S.v:0}),c.signal);if(my!==run)return;const was=lost;lost=0;if(!j.same)take(j);else if(was>=2)render()}
    catch(e){if(my!==run)return;if(e.game){quit();toast(e.message);return}if(++lost===2)render();await new Promise(r=>setTimeout(r,Math.min(3000,400*lost)))}
    finally{clearTimeout(to)}}}
function take(j){const o=S;S=j;until=j.left!=null?Date.now()+j.left:0;
  if(o&&(o.phase!==j.phase||o.round!==j.round)){lastTick=0;ask='';sel=[];total=j.left||0;
    if(j.phase==='gioco')play('via');
    if(j.phase==='risposta'){play('buzz');vib(j.r.id===j.me?[200,80,300]:150)}
    if(j.phase==='esito'&&j.r.id)play(j.r.win?'vince':j.r.ok?'ok':'ko');
    if(!j.tv)scrollTo(0,0)}
  else if(!o)total=j.phase==='risposta'?j.secs*1000:j.left||0;
  render()}
function closeAll(){[$('rules'),$('inv')].forEach(d=>{if(d.open)d.close()})}
function quit(){sess=null;S=null;run++;if(ctl)ctl.abort();store.set(KEY,null);closeAll();if(TVURL)startTv();else render()}
// Sulla TV non si scrive niente: la pagina apre da sola una stanza (o entra in quella del link) e mostra il QR.
async function startTv(){let code=urlCode;while(!sess){render();try{sess=await api(code?'screen':'tv',{code});store.set(KEY,JSON.stringify(sess));history.replaceState(null,'','/tv')}catch(e){if(e.game)code='';await new Promise(r=>setTimeout(r,2000))}}S=null;listen();wake()}
const wake=async()=>{try{if(sess&&!document.hidden&&navigator.wakeLock)await navigator.wakeLock.request('screen')}catch(e){}};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&sess){listen();wake()}});
addEventListener('online',()=>{if(sess)listen()});
setInterval(()=>{if(!until||!S)return;const ms=Math.max(0,until-Date.now()),s=Math.ceil(ms/1000),n=$('n');if(!n)return;n.textContent=s;
  const c=$('rc');if(!c)return;c.style.strokeDashoffset=276.5*(1-ms/(total||1));n.parentNode.classList.toggle('low',s<=3);if(s&&s<=3&&s!==lastTick){lastTick=s;play('tick')}},100);

// ---- Pezzi comuni
const P=id=>S.players.find(p=>p.id===id);
const nomeDi=id=>{const p=P(id);return p?esc(p.name):''};
const av=p=>`<span class="av" style="background:${COL[p.look%8]}">${esc(Array.from(p.name)[0].toUpperCase())}</span>`;
const chip=t=>`<span class="chip" style="background:${C.TIPI[t].c}" title="${C.TIPI[t].n}">${C.ico(t)}</span>`;
const badge=t=>`<span class="badge" style="background:${C.TIPI[t].c}">${C.ico(t)}${C.TIPI[t].n}</span>`;
const clock=()=>until?`<div class="clock"><svg viewBox="0 0 100 100" aria-hidden="true"><circle id="rc" cx="50" cy="50" r="44" stroke-dasharray="276.5"/></svg><span id="n">${Math.max(0,Math.ceil((until-Date.now())/1000))}</span></div>`:'';
const pre=t=>`<div class="pre">${C.ico(t)}<b id="n">${Math.max(1,Math.ceil((until-Date.now())/1000))}</b></div>`;
const link=()=>location.origin+'/?s='+S.code;
const qr=t=>{try{const q=qrcode(0,'M');q.addData(t);q.make();return `<div class="qr" role="img" aria-label="Codice QR per entrare">${q.createSvgTag({cellSize:4,margin:0,scalable:true})}</div>`}catch(e){return ''}};
const attende=()=>S.phase==='attesa'||S.phase==='esito'&&!S.r.win;
const mancano=()=>S.players.filter(p=>p.on&&!p.ready);
function elenco(){const m=mancano(),n=m.slice(0,4).map(p=>p.id===S.me?'tu':esc(p.name)).join(', ')+(m.length===5?' e un altro':m.length>5?` e altri ${m.length-4}`:'');
  if(m.length)return `Mancano: ${n}`;if(S.r&&S.r.discard)return `${nomeDi(S.r.discard)} deve scartare una carta`;const h=P(S.host);
  return S.mode==='insieme'&&(!h||!h.on)?'Aspettiamo che il giudice si ricolleghi':S.mode==='insieme'&&!S.screens?'Aspettiamo la TV':'Si parte!'}
function pronto(host){const me=P(S.me);return `<button class="${me&&me.ready?'alt okk':'go'}" data-a="ready" data-v="${me&&me.ready?0:1}">${me&&me.ready?'Sei pronto. Tocca per annullare':'Pronto!'}</button><p class="wait">${elenco()}</p>`+(host&&me&&me.ready&&mancano().length?`<button class="txt" data-a="force">${ask==='force'?'Tocca ancora per partire':'Parti senza aspettare'}</button>`:'')}
function rank(){const host=S.host===S.me;const l=S.players.slice().sort((a,b)=>b.pieces-a.pieces||b.cards.length-a.cards.length);
  return `<ol class="rank">${l.map(p=>{const n=[];if(p.id===S.host)n.push(S.mode==='insieme'?'Giudice':'Ha creato la partita');if(!p.on)n.push('Non collegato');if(p.skip&&!attende())n.push('Salta questa carta');if(attende())n.push(p.ready?'<b class="tvok">Pronto</b>':p.on?'Non ancora pronto':'');const k=n.filter(Boolean);
    return `<li class="${p.on?'':'off'}">${av(p)}<span class="nm">${esc(p.name)}${p.id===S.me?' (tu)':''}${k.length?`<small>${k.join(' · ')}</small>`:''}${p.cards.length?`<span class="hand">${p.cards.map(chip).join('')}</span>`:''}</span>${C.cervello(p.pieces)}${host&&p.id!==S.me?`${S.phase==='lobby'?`<button class="txt" data-a="host" data-v="${p.id}">${S.mode==='insieme'?'Fai giudice':'Passa il comando'}</button>`:''}<button class="rm" data-a="kick" data-v="${p.id}" aria-label="Togli ${esc(p.name)}">×</button>`:''}</li>`}).join('')}</ol>`}
// Testo dell'esito, uguale su telefoni e TV
function esito(){const r=S.r,me=r.id===S.me,n=esc(r.name);
  if(!r.id)return{t:'Nessuna risposta',d:'La carta si scarta.'};
  if(r.win)return{t:r.win===S.me?'Hai vinto!':`Vince ${nomeDi(r.win)}!`,d:'Cervello completato: 4 pezzi su 4.'};
  let d;const chi=r.ok?r.id:r.gave,io=chi===S.me;
  if(r.ok||r.gave){const g=r.ok?(io?'Vinci':`${n} vince`):(io?'La carta va a te':`La carta va a ${esc(r.gaveName)}`);d=r.piece?(r.ok?`${g} un pezzo di cervello!`:`${g}: è un pezzo di cervello!`):r.ok?`${g} la carta.`:`${g}.`}
  else d=r.skipped?(me?'Salti la prossima carta.':`${n} salta la prossima carta.`):'La carta si scarta.';
  if(r.discard)d+=r.discard===S.me?' Hai 5 carte: scartane una.':` ${nomeDi(r.discard)} deve scartare una carta.`;
  return{t:r.ok?'Giusta!':r.late?'Tempo scaduto!':'Sbagliata!',d}}

// ---- Ingresso
const tabs=()=>[['crea','Crea'],['entra','Entra'],['tv','Con la TV']].map(([v,t])=>`<button type="button" data-a="tab" data-v="${v}" class="${tab===v?'on':''}" aria-pressed="${tab===v}">${t}</button>`).join('');
// Collegare una TV a una partita creata dal telefono: il codice si scrive qui, non sulla TV
const tvForm=()=>`<ol><li>Sulla TV apri <b>${esc(location.host)}/tv</b></li><li>Scrivi qui il codice che vedi sulla TV.</li></ol><form id="ft" class="riga"><input id="tvcode" maxlength="6" required autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Codice della TV" value="${esc($('tvcode')?$('tvcode').value:'')}"><button class="go">Collega</button></form>`;
function home(){if(TVURL)return '<section class="home"><div><h1>iCORTEX <span>Preparo la stanza...</span></h1></div></section>';
  if(tab==='tv')return `<section class="home"><div><h1>Si gioca <span>sulla TV.</span></h1><p class="lead">Le carte si vedono sulla TV, i telefoni fanno da pulsante.</p></div><div class="panel stack"><div class="seg">${tabs()}</div>
  <ol><li>Sul browser della TV apri <b>${esc(location.host)}/tv</b></li><li>Inquadra con il telefono il codice che compare.</li><li>Scrivi il tuo nome. Il primo che entra fa da giudice.</li></ol><button class="go" data-a="gotv">Usa questo schermo come TV</button></div></section>`;
  const old=$('name'),oc=$('code'),n=esc(old?old.value:store.get('name')||''),c=esc(oc?oc.value:urlCode);
  if(invito)return `<section class="home"><div><h1>Sei quasi <span>dentro.</span></h1><p class="lead">Stanza <b>${esc(invito)}</b></p></div><div class="panel"><form id="f" style="margin:0"><label>Il tuo nome<input id="name" maxlength="20" required autofocus autocomplete="nickname" value="${n}"></label><input id="code" type="hidden" value="${esc(invito)}"><button class="go" ${busy?'disabled':''}>${busy?'Un attimo...':'Entra'}</button></form><div class="end"><button class="txt" data-a="altra">Non è la tua stanza?</button></div></div></section>`;
  return `<section class="home"><div><h1>La risposta?<span>Conquistala.</span></h1><p class="lead">Tredici tipi di prove, un cervello da completare. Il primo che preme si prende la parola.</p></div>
  <div class="panel"><div class="seg">${tabs()}</div>
  <form id="f"><label>Il tuo nome<input id="name" maxlength="20" required autocomplete="nickname" value="${n}"></label>
  ${tab==='crea'?'':`<label>Codice della stanza<input id="code" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" required value="${c}"></label>`}
  <button class="go" ${busy?'disabled':''}>${busy?'Un attimo...':tab==='crea'?'Crea la partita':'Entra nella stanza'}</button></form></div></section>`}

// ---- Sala d'attesa
function lobby(){const host=S.host===S.me,ins=S.mode==='insieme',few=S.players.filter(p=>p.on).length<2,noTv=ins&&!S.screens,m=(v,t,d)=>`<button data-a="mode" data-v="${v}" class="${S.mode===v?'on':''}" aria-pressed="${S.mode===v}"><b>${t}</b>${d}</button>`;
  const tv=!ins?'':`<div class="panel stack"><h3>La TV</h3>${S.screens?'<p class="tvok">Schermo collegato.</p>':tvForm()+'<button class="txt" data-a="opentv">Questo dispositivo è collegato alla TV: apri qui lo schermo</button>'}</div>`;
  return `<section class="room"><div class="side ${S.screens&&ins?'dopo':''}"><div class="panel stack">${qr(link())}<p class="big">${S.code}</p><button class="go" data-a="share">Manda il link agli amici</button></div>
  ${host?tv:''}</div><div class="side">${host?`<div class="panel stack"><h3>Come giocate?</h3><div class="modes">${m('insieme','Tutti insieme','Carte sulla TV, risposte a voce. Tu fai da giudice.')}${m('distanza','A distanza','Ognuno vede la carta sul suo schermo e risponde toccando.')}</div>
  <h3>Difficoltà</h3><div class="chips quattro">${C.LIVELLI.map((n,i)=>`<button data-a="level" data-v="${i+1}" class="${S.level===i+1?'on':''}" aria-pressed="${S.level===i+1}">${n}</button>`).join('')}</div>
  <h3>Tempo per rispondere</h3><div class="chips">${S.tempi.filter(s=>s||ins).map(s=>`<button data-a="secs" data-v="${s}" class="${S.secs===s?'on':''}" aria-pressed="${S.secs===s}">${s?s+' s':'Senza'}</button>`).join('')}</div>
  <button class="go" data-a="start" ${few||noTv?'disabled':''}>Inizia la partita</button>${few?'<p class="wait">Servono almeno 2 giocatori.</p>':noTv?'<p class="wait">Prima collega la TV.</p>':''}</div>`:`<div class="panel stack"><h3>${ins?'Si gioca tutti insieme':'Si gioca a distanza'}</h3><p class="wait">Livello ${C.LIVELLI[S.level-1]}. ${ins?'Le carte si vedranno sulla TV.':'Le carte si vedranno su questo schermo.'} Aspettiamo che ${nomeDi(S.host)} faccia partire la partita.</p></div>`}
  <div class="panel"><div class="ph"><h2>Giocatori</h2><span>${S.players.length}</span></div>${rank()}</div><div class="end"><button class="txt" data-a="leave">${ask==='leave'?'Tocca ancora per uscire':'Esci dalla stanza'}</button></div></div></section>`}

// ---- Partita sul telefono
function risposte(){const o=S.opts,on=x=>sel.indexOf(x)>=0;
  if(o.kind==='sequenza')return `<div class="opts sequenza">${o.list.map(x=>`<button data-a="pick" data-v="${x}" style="background:${o.col[x]}" class="${on(x)?'on':''}"><i>${on(x)?sel.indexOf(x)+1:'&nbsp;'}</i>${x}</button>`).join('')}</div>`;
  if(o.kind==='testo')return `<div class="opts testo">${o.list.map(x=>`<button data-a="pick" data-v="${x}">${x}</button>`).join('')}</div>`;
  if(o.kind==='lettere')return `<div class="opts lettere">${o.list.map(x=>`<button data-a="pick" data-v="${x}" class="${on(x)?'on':''}" aria-pressed="${on(x)}">${x}</button>`).join('')}</div><button class="go" data-a="send" ${sel.length?'':'disabled'}>${sel.length?'Rispondi '+sel.slice().sort().join(' + '):'Scegli le lettere'}</button>`;
  if(o.kind==='numero')return `<div class="display" aria-live="polite">${sel.join('')||'&nbsp;'}</div><div class="tasti">${[1,2,3,4,5,6,7,8,9].map(x=>`<button data-a="digit" data-v="${x}">${x}</button>`).join('')}<button data-a="digit" data-v="canc" aria-label="Cancella">←</button><button data-a="digit" data-v="0">0</button><button class="ok" data-a="send" ${sel.length?'':'disabled'}>OK</button></div>`;
  return `<div class="opts">${o.list.map(x=>`<button data-a="pick" data-v="${x}" class="${on(x)?'on':''}" aria-pressed="${on(x)}">${C.ogg(x)}${OGG[x].n}</button>`).join('')}</div>`}
function attesa(){const host=S.host===S.me;return `<section class="room"><div class="panel play attesa"><div class="bar"><span>Livello ${C.LIVELLI[S.level-1]}</span><button data-a="invite" aria-label="Invita gli amici, codice ${S.code}">${S.code}</button></div>
  <div class="msg" aria-live="assertive"><h2>${lost>=2?'Collegamento perso':'Siete pronti?'}</h2><p>${lost>=2?'Sto riprovando...':'La prima carta si gira quando tutti danno il pronto.'}</p></div><div class="ctl">${pronto(host)}</div></div>
  <div class="side"><div class="panel"><div class="ph"><h2>Giocatori</h2><span>${S.players.length}</span></div>${rank()}</div><div class="end"><button class="txt" data-a="leave">${ask==='leave'?'Tocca ancora per uscire':'Esci dalla stanza'}</button></div></div></section>`}
function room(){if(S.phase==='attesa')return attesa();const r=S.r,ph=S.phase,host=S.host===S.me,ins=S.mode==='insieme',mine=r&&r.id===S.me,me=P(S.me)||{cards:[]},hn=nomeDi(S.host),q=C.domanda(S.type,S.mode,S.level);let t='',d='',mid='',ctlr='',cls=ph;
  if(ph==='pronti'){t=q;d=ins?'Guarda la TV.':'Preparati.';mid=pre(S.type)}
  else if(ph==='gioco'){t=q;const no=me.skip||lost>=2;mid=(ins?'':C.carta(S.type,S.card))+`<button class="buzz ${ins?'':'wide'}" id="buzz" ${no?'disabled':''}>${me.skip?'Salti questa carta':ZAP+'BUZZ!'}</button>`;
    if(ins)d='La carta è sulla TV.';if(host)ctlr='<button class="txt" data-a="pass">Nessuno la sa: scarta la carta</button>'}
  else if(ph==='risposta'){t=mine?'Tocca a te!':`Risponde ${esc(r.name)}`;mid=clock();
    if(ins){d=mine?(S.type==='coordinazione'?'Fai la posizione, adesso.':'Di\' la risposta ad alta voce.'):'La carta è coperta.';
      if(host){const hid=mine&&peek!==S.round;ctlr=(hid?'<button class="alt" data-a="peek">Ho risposto: mostra la soluzione</button>':`<div class="solbox"><small>Soluzione</small><b>${esc(S.sol)}</b></div>`)+(hid?'':'<div class="two"><button class="go no" data-a="judge" data-v="0">Sbagliata</button><button class="go" data-a="judge" data-v="1">Giusta</button></div>')}
      else ctlr=`<p class="wait">${hn} dirà se è giusta.</p>`}
    else if(mine){d=q+(S.opts.n?` (${sel.length} di ${S.opts.n})`:'');ctlr=risposte()}else d='La carta è coperta.'}
  else{const e=esito();t=e.t;d=e.d;cls=!r.id?'fine':r.ok||r.win?'si':'ko';
    mid=(r.said&&!r.ok?`<p class="wait">Ha risposto: ${esc(r.said)}</p>`:'')+(r.win?`<div style="width:140px">${C.cervello(4).replace('class="brain"','')}</div>`:S.card?C.carta(S.type,S.card,1,S.solv,S.mark):'');
    if(r.discard===S.me)ctlr=`<div class="scarta">${me.cards.map(c=>`<button data-a="discard" data-v="${c}" style="background:${C.TIPI[c].c}">${C.ico(c)}Scarta ${C.TIPI[c].n}</button>`).join('')}</div>`;
    if(!r.win)ctlr+=pronto(host);
    if(host){if(r.win)ctlr+=`<button class="go" data-a="reset1">Nuova partita</button>`;if(ins&&r.id)ctlr+=`<button class="txt" data-a="fix" data-v="${r.ok?0:1}">Ho sbagliato tasto: era ${r.ok?'sbagliata':'giusta'}</button>`}
    else if(r.win)ctlr+=`<p class="wait">${hn} fa partire la nuova partita.</p>`}
  if(lost>=2){t='Collegamento perso';d='Sto riprovando...'}
  const noTv=ins&&!S.screens;
  return `<section class="room"><div class="panel play ${cls}"><div class="bar"><span>Carta ${S.round}</span>${badge(S.type)}<button data-a="invite" aria-label="Invita gli amici, codice ${S.code}">${S.code}</button></div>
  <div class="msg" aria-live="assertive"><h2>${t}</h2><p>${d}</p>${ph==='esito'?`<p class="sol">${esc(S.sol)}</p>`:''}${noTv?'<p class="sol">La TV non è collegata.</p>':''}</div>${noTv&&host?`<div class="ctl stack">${tvForm()}</div>`:''}${mid}<div class="ctl">${ctlr}</div></div>
  <div class="side"><div class="panel"><div class="ph"><h2>Classifica</h2><span>Livello ${C.LIVELLI[S.level-1]}</span></div>${rank()}</div>
  <div class="end">${host?`<button class="txt" data-a="reset">${ask==='reset'?'Tocca ancora: si azzera tutto':'Ricomincia da capo'}</button>`:''}<button class="txt" data-a="leave">${ask==='leave'?'Tocca ancora per uscire':'Esci dalla stanza'}</button></div></div></section>`}

// ---- Schermo TV
function tv(){const r=S.r,ph=S.phase;let m='',cls=ph;
  if(ph==='lobby')m=`<h2>Inquadra il codice con il telefono</h2>${qr(link())}<p>oppure vai su ${esc(location.host)} e scrivi</p><p class="big">${S.code}</p><p class="pr">${P(S.host)?S.players.filter(p=>p.on).length<2?'Entrate tutti: servono almeno 2 giocatori.':`Quando ci siete tutti, ${nomeDi(S.host)} tocca «Inizia la partita».`:'Il primo che entra fa da giudice.'}</p>`;
  else if(ph==='attesa')m=`<h1>Siete pronti?</h1><p>La carta si gira quando tutti toccano «Pronto!» sul telefono.</p><h2>${S.players.filter(p=>p.ready).length} di ${S.players.filter(p=>p.on).length}</h2><p>${elenco()}</p>`;
  else if(ph==='pronti')m=`${badge(S.type)}<h2>${C.domanda(S.type,S.mode,S.level)}</h2>${pre(S.type)}`;
  else if(ph==='gioco')m=`<h2>${C.domanda(S.type,S.mode,S.level)}</h2>${C.carta(S.type,S.card)}`;
  else if(ph==='risposta')m=`${av(P(r.id)||{name:r.name,look:r.look})}<h1>${esc(r.name)}</h1><p>La carta è coperta. ${S.type==='coordinazione'?'Fai la posizione!':'Rispondi a voce!'}</p>${clock()}`;
  else{const e=esito();cls=!r.id?'fine':r.ok||r.win?'si':'ko';m=r.win?`${C.cervello(4)}<h1>${e.t}</h1><p>${e.d}</p>`:`<h2>${e.t} ${esc(S.sol)}</h2>${C.carta(S.type,S.card,1,S.solv,S.mark)}<p>${e.d}</p><p class="pr">Tocca «Pronto!» · ${elenco()}</p>`}
  if(lost>=2)m='<h1>Collegamento perso</h1><p>Sto riprovando...</p>';
  const f=Math.min(3.8,84/(S.players.length*3.1));
  return `<section class="tvs"><div class="tvm ${cls}">${m}</div><div class="tvp" style="--f:${f.toFixed(2)}vh"><div class="ph"><h2>${ph==='lobby'?'Giocatori':'Classifica'}</h2><span>${C.LIVELLI[S.level-1]} · ${S.code}</span></div>${rank()}</div>${ac&&ac.state==='running'||!sound?'':'<button class="alt tvx" id="tvsuono" data-a="tvsuono">Attiva il suono della TV: premi OK</button>'}</section>`}

function render(){const f=document.activeElement?document.activeElement.id:'';document.body.classList.toggle('tv',!!(S&&S.tv));
  app.innerHTML=S?S.tv?tv():S.phase==='lobby'?lobby():room():sess?'<section class="home"><p class="lead">Rientro nella stanza...</p></section>':home();
  const el=f&&$(f);if(el&&el.tagName==='INPUT'){el.focus();try{el.setSelectionRange(99,99)}catch(e){}}else if($('tvsuono'))$('tvsuono').focus();if($('inv').open)invite()}
function invite(){$('invb').innerHTML=`${qr(link())}<p class="big">${S.code}</p><button class="go" data-a="share">Manda il link</button>`}

const buzz=()=>{if(!S||S.phase!=='gioco'||sent===S.round||$('buzz').disabled)return;const n=sent=S.round;$('buzz').classList.add('down');vib(40);act('buzz',{round:n}).then(()=>setTimeout(()=>{if(S&&S.phase==='gioco'&&S.round===n){sent=-1;if($('buzz'))$('buzz').classList.remove('down')}},1500))};
app.addEventListener('pointerdown',e=>{if(e.target.closest('#buzz')&&e.button===0)buzz()});
app.addEventListener('submit',async e=>{e.preventDefault();if(e.target.id==='ft'){const c=$('tvcode').value.trim();$('tvcode').blur();return act('linktv',{tv:c})}if(busy)return;const name=$('name')?$('name').value.trim():'',code=$('code')?$('code').value.trim():'';if(name)store.set('name',name);busy=true;render();
  try{sess=await api(tab==='crea'&&!invito?'create':'join',{name,code});store.set(KEY,JSON.stringify(sess));busy=false;sent=-1;S=null;invito='';history.replaceState(null,'',location.pathname);listen();wake()}catch(x){busy=false;render();toast(x.message)}});
document.addEventListener('click',async e=>{if(e.target.tagName==='DIALOG')return e.target.close();if(e.target.closest('#buzz'))return buzz();
  const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const a=b.dataset.a,v=b.dataset.v;
  if(a==='tab'){tab=v;render()}
  else if(a==='gotv')location.href='/tv';else if(a==='altra'){invito='';render();if($('code'))$('code').value=''}
  else if(a==='tvsuono'){unlock();setTimeout(()=>{play('ok');render()},150)}
  else if(a==='host')act('host',{id:v})
  else if(a==='sound'){sound=!sound;store.set('mute',sound?null:'1');drawSound();if(sound){unlock();setTimeout(()=>play('ok'),60)}}
  else if(a==='test'){if(!sound){sound=true;store.set('mute',null);drawSound()}unlock();setTimeout(()=>play('buzz'),60)}
  else if(a==='rules')$('rules').showModal();else if(a==='close')b.closest('dialog').close();
  else if(a==='invite'){invite();$('inv').showModal()}
  else if(a==='opentv')window.open('/tv?s='+S.code,'_blank');
  else if(a==='share'){try{if(navigator.share)await navigator.share({title:'iCORTEX pro',text:'Entra nella mia partita',url:link()});else{await navigator.clipboard.writeText(link());toast('Link copiato.')}}catch(x){if(x.name!=='AbortError')toast(link())}}
  else if(a==='pick'){const o=S.opts;if(!o)return;if(!o.n&&o.kind!=='lettere')return act('answer',{value:v});const i=sel.indexOf(v);if(i>=0)sel.splice(i,1);else if(!o.n||sel.length<o.n)sel.push(v);if(sel.length===o.n)act('answer',{value:sel.slice()});render()}
  else if(a==='digit'){if(!S.opts)return;if(v==='canc')sel.pop();else if(sel.length<3)sel.push(v);render()}
  else if(a==='send'){if(S.opts&&sel.length)act('answer',{value:S.opts.kind==='numero'?sel.join(''):sel.slice()})}
  else if(a==='ready')act('ready',{value:v==='1'});else if(a==='force'){if(ask==='force'){ask='';act('next')}else{ask='force';render()}}
  else if(a==='judge'||a==='fix')act(a,{ok:v==='1'});else if(a==='mode')act('mode',{mode:v});else if(a==='level')act('level',{level:+v});else if(a==='secs')act('secs',{secs:+v});else if(a==='discard')act('discard',{card:v});
  else if(a==='start'||a==='pass')act(a);else if(a==='peek'){peek=S.round;render()}else if(a==='reset1')act('reset');
  else if(a==='kick'){if(ask===v){ask='';act('kick',{id:v})}else{ask=v;toast('Tocca ancora × per togliere '+P(v).name+'.')}}
  else if(a==='reset'){if(ask==='reset'){ask='';act('reset')}else{ask='reset';render()}}
  else if(a==='leave'){if(S.tv||ask==='leave'){ask='';await act('leave');quit()}else{ask='leave';render()}}});
$('prove').innerHTML=Object.keys(C.TIPI).map(t=>{const x=C.TIPI[t];return `<div>${chip(t)}<span><b>${x.n}.</b> ${x.v}${x.d?' A distanza: '+x.d.charAt(0).toLowerCase()+x.d.slice(1):''}</span></div>`}).join('');
drawSound();render();if(sess){listen();wake()}else if(TVURL)startTv();
})();
