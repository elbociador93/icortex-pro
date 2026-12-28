// Disegno delle carte (telefono e TV usano lo stesso codice). Sintassi semplice, per i browser delle TV.
(function(W){
var OGG=W.OGG,ICO=W.ICO,INK='#1b2023',OK='#1f9d48';
var TIPI={
 memoria:{n:'Memoria',c:'#ff8f6b',v:'Nomina tutti gli oggetti della carta.',d:'Tocca tutti gli oggetti della carta.'},
 labirinto:{n:'Labirinto',c:'#5cc8f2',v:'Dalla freccia, a quale uscita si arriva?'},
 colori:{n:'Colori',c:'#f58fc0',v:'Quale parola è scritta nel suo colore?'},
 coordinazione:{n:'Coordinazione',c:'#8fd97a',v:'Rifai la posizione della carta.',d:'Tocca i colori seguendo i numeri.'},
 doppione:{n:'Doppione',c:'#ffd15c',v:'Quale oggetto compare due volte?'},
 frequenza:{n:'Frequenza',c:'#b8a2ec',v:'Quale oggetto compare più volte?'},
 logica:{n:'Logica',c:'#7fe0c3',v:'Quale pezzo completa lo schema?'},
 calcolo:{n:'Calcolo',c:'#9fb4ff',v:'Parti da un numero rosso e gira in senso orario: quanto fa?',d:'Parti da un numero rosso, gira in senso orario e scrivi il risultato.'},
 costellazioni:{n:'Costellazioni',c:'#f4c6a1',v:'Quale costellazione ha più punti?'},
 puzzle:{n:'Puzzle',c:'#f08a7d',v:'Quali lettere unite formano la figura?'},
 intruso:{n:'Intruso',c:'#d3ab7f',v:'Qual è la figura diversa dalle altre?'},
 animale:{n:'Animale',c:'#c9d1d3',v:'Quale animale ha il colore dello sfondo cerchiato di rosso?'},
 dettaglio:{n:'Dettaglio',c:'#d6fb5a',v:'Di quale oggetto è questo particolare?'}};
function ico(t,cls){return '<svg class="'+(cls||'')+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICO[t]+'</svg>'}
function ogg(k){return '<svg viewBox="0 0 32 32" aria-hidden="true">'+OGG[k].s+'</svg>'}
function at(k,x,y,s,r){return '<g transform="translate('+x+' '+y+') rotate('+(r||0)+') scale('+s/32+') translate(-16 -16)">'+OGG[k].s+'</g>'}
function ring(x,y,r){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="none" stroke="'+OK+'" stroke-width="1.8"/>'}
function txt(x,y,s,t,o){return '<text x="'+x+'" y="'+y+'" font-size="'+s+'" font-weight="700" text-anchor="middle" fill="'+INK+'" '+(o||'')+'>'+t+'</text>'}
function forma(f,c,x,y,s){var a;
 if(f==='cerchio')a='<circle r="10"/>';else if(f==='quadrato')a='<rect x="-9" y="-9" width="18" height="18" rx="2"/>';
 else if(f==='triangolo')a='<path d="M0-10.500 10.500 8.500H-10.500Z" stroke-linejoin="round"/>';
 else a='<path d="M0-11 3.200-3.800 11-3 5.200 2.200 6.900 10 0 6-6.900 10-5.200 2.200-11-3-3.200-3.800Z"/>';
 return '<g transform="translate('+x+' '+y+') scale('+s/22+')" fill="'+c+'">'+a+'</g>'}
function cella(g,x,y,s){var o='',i,p={1:[[0,0,.62]],2:[[-.21,-.2,.42],[.21,.2,.42]],3:[[0,-.23,.38],[-.23,.2,.38],[.23,.2,.38]]}[g.n];
 for(i=0;i<p.length;i++)o+=forma(g.f,g.c,x+p[i][0]*s,y+p[i][1]*s,p[i][2]*s);return o}
var BG=['#fff','#ffe08a','#bfe3f7'];
var D={
 memoria:function(p){var a=p.items.length,P={4:[[28,28],[72,28],[28,72],[72,72]],5:[[26,27],[74,27],[50,50],[26,75],[74,75]],6:[[27,21],[73,21],[27,50],[73,50],[27,79],[73,79]],7:[[24,21],[72,21],[50,35],[24,51],[76,53],[32,79],[68,81]]}[a];return p.items.map(function(k,i){return at(k,P[i][0],P[i][1],a>5?25:31,0)}).join('')},
 labirinto:function(p,m){var N=p.n,s=73/N,o=13.5,w='',i,x,y,e=p.exits,has=function(sd,q){return e.some(function(a){return a.s===sd&&a.p===q})};
  function L(a,b,c,d){w+='M'+(o+a*s)+' '+(o+b*s)+'L'+(o+c*s)+' '+(o+d*s)}
  for(i=0;i<N*N;i++){x=i%N;y=(i-x)/N;if(x<N-1&&!(p.cells[i]&1))L(x+1,y,x+1,y+1);if(y<N-1&&!(p.cells[i]&2))L(x,y+1,x+1,y+1)}
  for(i=0;i<N;i++){if(!has('t',i))L(i,0,i+1,0);if(!has('b',i))L(i,N,i+1,N);if(i!==p.start)L(0,i,0,i+1);if(!has('r',i))L(N,i,N,i+1)}
  var out='',sy=o+(p.start+.5)*s;
  if(m)out+='<polyline fill="none" stroke="'+OK+'" stroke-width="'+s*.36+'" stroke-linecap="round" stroke-linejoin="round" points="'+m.map(function(c){return (o+(c%N+.5)*s)+','+(o+(Math.floor(c/N)+.5)*s)}).join(' ')+'"/>';
  out+='<path d="'+w+'" stroke="'+INK+'" stroke-width="'+(N>12?1:1.3)+'" stroke-linecap="round" fill="none"/><path d="M2 '+(sy-1.4)+'h4v-2.600l5 4-5 4v-2.600h-4z" fill="#d92b2b"/>';
  e.forEach(function(a,i){var X=a.s==='r'?93.800:o+(a.p+.5)*s,Y=a.s==='t'?11.500:a.s==='b'?94.500:o+(a.p+.5)*s+2.800;out+=txt(X,Y,8,'ABCD'[i])});return out},
 colori:function(p,m,sol){return p.items.map(function(q,i){var x=i%2?74:26,h=94/Math.ceil(p.items.length/2),y=3+(Math.floor(i/2)+.5)*h;return (sol===q.w?'<rect x="'+(x-23.500)+'" y="'+(y-9.500)+'" width="47" height="17" rx="5" fill="none" stroke="'+OK+'" stroke-width="1.8"/>':'')+txt(x,y+2.500,q.s*.86,q.w,'style="fill:'+q.c+'" transform="rotate('+(q.r||0)+' '+x+' '+y+')"')}).join('')},
 coordinazione:function(p){
  if(p.dots)return p.dots.map(function(d){return '<circle cx="'+d.x+'" cy="'+d.y+'" r="11" fill="'+d.c+'"/>'+txt(d.x,d.y+4.600,13,d.n,'style="fill:#fff"')}).join('');
  return p.rows.map(function(r,i){var y=(p.inv?25:p.extra.length>1?21:24)+i*(p.extra.length>1?29:32),part;
   if(r.p==='orecchio')part='<g transform="translate('+(r.l==='destro'?0:148)+' 0) scale('+(r.l==='destro'?1:-1)+' 1)">'+at('orecchio',74,y-3,21)+'</g>';
   else if(r.p==='naso')part=at('naso',74,y-3,21);
   else part='<g fill="none" stroke="'+INK+'" stroke-width="1.4"><circle cx="74" cy="'+(y-5)+'" r="7.500" fill="#ffd9b0"/><path d="M61 '+(y+9)+'q1-6 13-6t13 6" fill="#b8a2ec"/></g><circle cx="'+(r.p==='spalla'?(r.l==='destra'?64:84):74)+'" cy="'+(r.p==='fronte'?y-10:r.p==='mento'?y+1:y+5)+'" r="3" fill="#d92b2b"/>';
   return '<g transform="translate('+(i?0:52)+' 0) scale('+(i?1:-1)+' 1)">'+at('mano',26,y-3,20)+'</g>'+txt(26,y+13,5.600,r.m)+txt(50,y,11,'→')+part+txt(73,y+15,4.500,(r.p+' '+r.l).trim().toUpperCase())}).join('')+p.extra.map(function(t,i){var two=p.extra.length>1,y=two?73+i*11.500:79;return '<rect x="8" y="'+y+'" width="84" height="'+(two?9.500:14)+'" rx="4.700" fill="#d6fb5a"/>'+txt(50,y+(two?6.800:9.600),two?5.400:7.500,t.toUpperCase())}).join('')+(p.inv?'<rect x="20" y="3" width="60" height="8" rx="4" fill="#d92b2b"/>'+txt(50,8.800,5,'SCAMBIA LE MANI','style="fill:#fff"'):'')},
 sparsi:function(p,m,sol){return p.items.map(function(q){return at(q.k,q.x,q.y,q.s,q.r)+(sol===q.k?ring(q.x,q.y,q.s*.6):'')}).join('')},
 logica:function(p,m){var o='',i,x,y;for(i=0;i<9;i++){x=23+(i%3)*18;y=4+Math.floor(i/3)*18;var g=p.grid[i]||(m&&m.g);
   o+='<rect x="'+x+'" y="'+y+'" width="17" height="17" rx="2.500" fill="'+(g?BG[g.b||0]:'#d6fb5a')+'" stroke="#c9c6b8" stroke-width=".5"/>'+(g?cella(g,x+8.500,y+8.500,16):txt(x+8.500,y+12.500,11,'?'))}
  p.o.forEach(function(g,i){var n=p.o.length,w=n>4?15:21.500;x=n>4?2+i*16.200:4+i*23.500;var ok=m&&JSON.stringify(g)===JSON.stringify(m.g);o+='<rect x="'+x+'" y="64" width="'+w+'" height="32" rx="3" fill="'+BG[g.b||0]+'" stroke="'+(ok?OK:'#c9c6b8')+'" stroke-width="'+(ok?1.8:.5)+'"/>'+cella(g,x+w/2,75.500,n>4?14:18)+txt(x+w/2,93.500,7.500,'ABCDEF'[i])});return o},
 calcolo:function(p){var n=p.t.length,o='<circle cx="50" cy="50" r="46" fill="#fff"/><circle cx="50" cy="50" r="17" fill="#9fb4ff"/>'+txt(50,58,23,'?'),i,a,s=n>6?13:16;
  for(i=0;i<n;i++){a=(i/n*360-90)*Math.PI/180;o+=txt((50+34*Math.cos(a)).toFixed(2),(50+34*Math.sin(a)+s*.35).toFixed(2),s,p.t[i].n,'style="fill:'+(p.t[i].s>0?'#d92b2b':'#2457d6')+'"');
   a-=Math.PI/n;var x=50+34*Math.cos(a),y=50+34*Math.sin(a);o+='<path d="M'+(x-2.700)+' '+y+'h5.400'+(p.t[i].s>0?'M'+x+' '+(y-2.700)+'v5.400':'')+'" stroke="'+INK+'" stroke-width="2" stroke-linecap="round"/>'}
  return o},
 costellazioni:function(p,m,sol){var K={BIANCA:'#fff',GIALLA:'#ffd23f',ROSSA:'#ff5a4e'},o='<rect x="1.500" y="1.500" width="97" height="97" rx="5" fill="#16263f"/>';
  p.g.forEach(function(g){var c=K[g.c],d=m&&sol!==g.c?.3:1;o+='<g opacity="'+d+'">'+g.e.map(function(e){var a=g.p[e[0]],b=g.p[e[1]];return '<path d="M'+a.x+' '+a.y+'L'+b.x+' '+b.y+'" stroke="'+c+'" stroke-width=".9" stroke-dasharray="1.800 1.400"/>'}).join('')+
   g.p.map(function(q,i){return '<circle cx="'+q.x+'" cy="'+q.y+'" r="2.300" fill="'+c+'"/>'}).join('')+'</g>'});return o},
 puzzle:function(p,m,sol){var N=p.N,o='',n=p.o.length;
  function gr(b,x,y,w,c){var s=w/N,r='';for(var i=0;i<N*N;i++)r+='<rect x="'+(x+(i%N)*s+s*.06)+'" y="'+(y+Math.floor(i/N)*s+s*.06)+'" width="'+s*.88+'" height="'+s*.88+'" rx="'+s*.14+'" fill="'+(b>>i&1?c:'#fff')+'" stroke="#c9c6b8" stroke-width=".4"/>';return r}
  o+=gr(p.target,n>4?35:32,n>4?4:6,n>4?30:36,'#2457d6');
  p.o.forEach(function(b,i){var w=n>4?19:n>3?17.500:25,cols=n>4?3:n,row=n>4?Math.floor(i/3):0,inrow=n>4?(row?n-3:3):n,sp=n===4?23.500:100/cols,x=(100-inrow*sp)/2+(i%cols+.5)*sp-w/2+(n>4?3.500:0),y=n>4?39+row*30:60,L='ABCDEF'[i],ok=m&&sol.indexOf(L)>=0;
   if(ok)o+='<rect x="'+(x-2)+'" y="'+(y-2)+'" width="'+(w+4)+'" height="'+(w+4)+'" rx="3" fill="none" stroke="'+OK+'" stroke-width="1.8"/>';
   o+=gr(b,x,y,w,m&&!ok?'#c9cdd0':'#f07c13')+(n>4?txt(x-5.500,y+w/2+3,8,L):txt(x+w/2,y-3.500,8,L))});return o},
 intruso:function(p,m,sol){var n=p.items.length,pos=n===3?[[27,27],[73,27],[50,72]]:n===4?[[27,27],[73,27],[27,74],[73,74]]:[[21,27],[79,27],[50,50],[21,75],[79,75]],R=n===5?15:18.500,o='<rect x="1.500" y="1.500" width="97" height="97" rx="5" fill="#1f5f6b"/>';
  p.items.forEach(function(f,i){var x=pos[i][0],y=pos[i][1],L='ABCDE'[i],lx=x<50?x-R-2:x+R+2,ok=sol===L;if(n!==5&&x===50)lx=x+R+3;lx=Math.max(7,Math.min(93,lx));var ly=y-R+(n===5&&x===50?-2:1);if(n===5&&x===50)lx=50;
   if(ok)o+='<circle cx="'+x+'" cy="'+y+'" r="'+(R+3)+'" fill="#ffffff22" stroke="#d6fb5a" stroke-width="1.8"/>';
   o+='<polyline points="'+f.map(function(q){return (x+q[0]*R).toFixed(2)+','+(y+q[1]*R).toFixed(2)}).join(' ')+'" fill="none" stroke="#fff" stroke-width="'+(n===5?1.5:1.8)+'" stroke-linecap="round" stroke-linejoin="round"/><circle cx="'+lx+'" cy="'+ly+'" r="4.500" fill="'+(ok?'#d6fb5a':'#111416')+'"/>'+txt(lx,ly+2.200,6.200,L,'style="fill:'+(ok?'#111416':'#fff')+'"')});return o},
 animale:function(p,m,sol){var n=p.items.length,c=n<5?2:3,rows=Math.ceil(n/c),s=n<5?46:31,o='';
  p.items.forEach(function(q,i){var r=Math.floor(i/c),k=r===rows-1?n-r*c:c,x=50+(i%c-(k-1)/2)*s*1.040,y=50+(r-(rows-1)/2)*s*1.040,R=s*.44;
   o+='<circle cx="'+x+'" cy="'+y+'" r="'+R+'" fill="'+q.b+'"/>'+(i===p.i?'<circle cx="'+x+'" cy="'+y+'" r="'+R+'" fill="none" stroke="#e0202a" stroke-width="'+s*.07+'"/>':'')+'<g style="color:'+q.f+'">'+at(q.k,x,y,R*1.300,q.r)+'</g>'+(m&&sol===q.k?'<circle cx="'+x+'" cy="'+y+'" r="'+(R+1)+'" fill="none" stroke="'+OK+'" stroke-width="2" stroke-dasharray="4 2"/>':'')});return o},
 dettaglio:function(p,m){if(m)return at(p.k,50,50,80,0);
  return '<g transform="rotate('+p.r+' 50 50)"><svg x="12" y="12" width="76" height="76" viewBox="'+p.z[0]+' '+p.z[1]+' '+p.z[2]+' '+p.z[2]+'">'+OGG[p.k].s+'</svg></g><rect x="12" y="12" width="76" height="76" rx="3" fill="none" stroke="'+INK+'" stroke-width="1.2"/>'}
};
D.doppione=D.frequenza=D.sparsi;
W.CARTE={TIPI:TIPI,ico:ico,ogg:ogg,
 LIVELLI:['Facile','Medio','Difficile','Genio'],
 domanda:function(t,mode,l){return t==='coordinazione'&&mode!=='distanza'&&l===4?'Rifai la posizione, ma scambia le mani.':mode==='distanza'&&TIPI[t].d||TIPI[t].v},
 carta:function(t,p,solved,sol,mark){return '<svg class="card" viewBox="0 0 100 100" role="img" aria-label="Carta '+TIPI[t].n+'"><rect width="100" height="100" rx="6" fill="#f7f5ec"/>'+D[t](p,solved?(t==='dettaglio'?1:mark):null,solved?sol:null)+'<rect x=".75" y=".75" width="98.500" height="98.500" rx="5.500" fill="none" stroke="'+TIPI[t].c+'" stroke-width="1.5"/></svg>'},
 cervello:function(n){var P=['M47 47V13C41 4 27 7 25 17 14 17 9 27 13 35 8 38 6 43 6 47Z','M53 47V13C59 4 73 7 75 17 86 17 91 27 87 35 92 38 94 43 94 47Z','M47 53V86C41 95 27 92 25 82 13 82 8 72 12 64 8 61 6 57 6 53Z','M53 53V86C59 95 73 92 75 82 87 82 92 72 88 64 92 61 94 57 94 53Z'],F=['M47 27C38 27 35 32 35 38M13 35C18 33 23 34 26 38','M53 27C62 27 65 32 65 38M87 35C82 33 77 34 74 38','M47 72C38 72 34 68 34 62M12 64C17 66 21 65 24 62','M53 72C62 72 66 68 66 62M88 64C83 66 79 65 76 62'],C=['#ff8f6b','#5cc8f2','#d6fb5a','#b8a2ec'],o='';
  for(var i=0;i<4;i++)o+='<path d="'+P[i]+'" fill="'+(i<n?C[i]:'none')+'" stroke="'+(i<n?C[i]:'#6b767a')+'" stroke-width="3" stroke-linejoin="round"/><path d="'+F[i]+'" fill="none" stroke="'+(i<n?'#1b2023':'#6b767a')+'" stroke-width="3" stroke-linecap="round"/>';
  return '<svg class="brain" viewBox="0 0 100 98" role="img" aria-label="'+n+' pezzi su 4">'+o+'</svg>'}};
})(window);
