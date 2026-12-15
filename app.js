(function(){
var STUDIES=window.STUDIES||JSON.parse(document.getElementById('data').textContent);
var FOLDERS=[
 {key:'Event',name:'Event Studies',note:'A specific incident, miracle, or scene'},
 {key:'Book',name:'Book Studies',note:'A book or large section as a whole'},
 {key:'Person',name:'Person Studies',note:'A person traced across Scripture'},
 {key:'Topical',name:'Topical Studies',note:'A theme traced across the Bible'}
];
var app=document.getElementById('app');
var state={folder:null,q:''};
var pendingQ='';
var navStack=[];
var SIZES=[85,100,115,130,150];
var NOTICE='<p class="notice">Scripture quotations taken from the (NASB\u00ae) New American Standard Bible\u00ae, Copyright \u00a9 1960, 1971, 1977, 1995, 2020 by The Lockman Foundation. Used by permission. All rights reserved. <a href="https://www.lockman.org" target="_blank" rel="noopener">www.Lockman.org</a></p>';

/* ---------- storage (this phone only) ---------- */
function jump(y){try{window.scrollTo({top:y,left:0,behavior:'instant'})}catch(e){window.scrollTo(0,y)}}
function lsGet(k){try{return localStorage.getItem(k)}catch(e){return null}}
function lsSet(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function lsDel(k){try{localStorage.removeItem(k)}catch(e){}}
function jget(k,d){var v=lsGet(k);if(!v)return d;try{return JSON.parse(v)}catch(e){return d}}
function getSize(){var n=parseInt(lsGet('sl.size'),10);return SIZES.indexOf(n)>-1?n:100}
var THEMES=[['','Auto','linear-gradient(90deg,#fbfaf7 50%,#14171e 50%)','#888'],['light','Light','#fbfaf7','#1d2330'],['sepia','Sepia','#f4ecd8','#3b3226'],['gray','Soft gray','#e9eaec','#22252b'],['dark','Dark','#14171e','#e6e8ee'],['night','Night','#0b0b0c','#cbbfae'],['contrast','High contrast','#ffffff','#000000']];
var SPACING=[['snug','Snug',1.5],['normal','Normal',1.65],['roomy','Roomy',1.9]];
function getTheme(){var t=lsGet('sl.theme');return t&&THEMES.some(function(x){return x[0]===t})?t:''}
function getSpacing(){var t=lsGet('sl.lh');return SPACING.some(function(x){return x[0]===t})?t:'normal'}
function getFont(){return lsGet('sl.font')==='sans'?'sans':'serif'}
function progOn(){return lsGet('sl.prog')!=='0'}
function awakeOn(){return lsGet('sl.awake')==='1'}
function applySettings(){
  document.documentElement.style.fontSize=getSize()+'%';
  var t=getTheme();
  if(t)document.documentElement.setAttribute('data-theme',t);else document.documentElement.removeAttribute('data-theme');
  var sp=SPACING.filter(function(x){return x[0]===getSpacing()})[0];
  document.documentElement.style.setProperty('--lh',String(sp[2]));
  if(getFont()==='sans')document.documentElement.setAttribute('data-font','sans');else document.documentElement.removeAttribute('data-font');
}
applySettings();

/* ---------- text helpers ---------- */
function strip(h){var d=document.createElement('div');d.innerHTML=h;return d.textContent||''}
function norm(s){return s.toLowerCase().replace(/[‐-―−]/g,'-').replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/\s+/g,' ')}
function map1(s){return s.toLowerCase().replace(/[‐-―−]/g,'-').replace(/[‘’]/g,"'").replace(/[“”]/g,'"')}
function esc(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function listTitle(s){return s.listTitle||s.title}

/* ---------- verse references ---------- */
var BK=[['gen','genesis','gen'],['exo','exodus','exod'],['lev','leviticus','lev'],['num','numbers','num'],['deu','deuteronomy','deut'],['jos','joshua','josh'],['jdg','judges','judg'],['rut','ruth'],['1sa','1 samuel','1 sam'],['2sa','2 samuel','2 sam'],['1ki','1 kings','1 kgs'],['2ki','2 kings','2 kgs'],['1ch','1 chronicles','1 chron','1 chr'],['2ch','2 chronicles','2 chron','2 chr'],['ezr','ezra'],['neh','nehemiah','neh'],['est','esther','esth'],['job','job'],['psa','psalms','psalm','ps'],['pro','proverbs','prov'],['ecc','ecclesiastes','eccl'],['sng','song of songs','song of solomon'],['isa','isaiah','isa'],['jer','jeremiah','jer'],['lam','lamentations','lam'],['eze','ezekiel','ezek'],['dan','daniel','dan'],['hos','hosea','hos'],['joe','joel'],['amo','amos'],['oba','obadiah','obad'],['jon','jonah'],['mic','micah','mic'],['nah','nahum','nah'],['hab','habakkuk','hab'],['zep','zephaniah','zeph'],['hag','haggai','hag'],['zec','zechariah','zech'],['mal','malachi','mal'],['mat','matthew','matt'],['mar','mark'],['luk','luke'],['joh','john'],['act','acts'],['rom','romans','rom'],['1co','1 corinthians','1 cor'],['2co','2 corinthians','2 cor'],['gal','galatians','gal'],['eph','ephesians','eph'],['php','philippians','phil'],['col','colossians','col'],['1th','1 thessalonians','1 thess'],['2th','2 thessalonians','2 thess'],['1ti','1 timothy','1 tim'],['2ti','2 timothy','2 tim'],['tit','titus'],['phm','philemon','philem'],['heb','hebrews','heb'],['jas','james'],['1pe','1 peter','1 pet'],['2pe','2 peter','2 pet'],['1jo','1 john'],['2jo','2 john'],['3jo','3 john'],['jud','jude'],['rev','revelation','rev']];
var BKMAP={};
BK.forEach(function(r){for(var i=1;i<r.length;i++)BKMAP[r[i]]=r[0]});
function bookKey(name){
  if(!name)return null;
  var n=name.toLowerCase().replace(/\./g,'').replace(/\s+/g,' ').trim();
  return BKMAP[n]||null;
}
var REFRE=/((?:[1-3]\s?)?[A-Z][a-z]+(?:\s(?:of\s)?[A-Z][a-z]+)?\.?\s)?(\d{1,3}):(\d{1,3})(?:\s?[–—-]\s?(?:(\d{1,3}):)?(\d{1,3}))?/g;
function defaultBook(title){
  var m=/^((?:[1-3]\s)?[A-Z][a-z]+)\s\d/.exec(title);
  return m?bookKey(m[1]):null;
}
function extractRefs(text,def){
  var refs=[],cur=def,m;
  REFRE.lastIndex=0;
  while((m=REFRE.exec(text))){
    var bk=m[1]?bookKey(m[1]):null;
    if(bk)cur=bk;
    var b=bk||cur; if(!b)continue;
    var c1=+m[2],v1=+m[3],c2=m[4]?+m[4]:c1,v2=m[5]?+m[5]:v1;
    var start=m.index+(m[1]&&!bk?m[1].length:0);
    refs.push({b:b,lo:c1*1000+v1,hi:c2*1000+v2,s:start,e:m.index+m[0].length});
  }
  return refs;
}
function parseVerseQuery(q){
  var m=/^\s*((?:[1-3]\s?)?[a-z][a-z .]*?)\s*(\d{1,3})(?:\s*:\s*(\d{1,3}))?\s*$/i.exec(q);
  if(!m)return null;
  var b=bookKey(m[1]); if(!b)return null;
  return {b:b,c:+m[2],v:m[3]?+m[3]:null};
}
function refCovers(r,V){
  if(r.b!==V.b)return false;
  if(V.v===null){var c=V.c;return Math.floor(r.lo/1000)<=c&&c<=Math.floor(r.hi/1000)}
  var k=V.c*1000+V.v;return r.lo<=k&&k<=r.hi;
}

/* ---------- prepare studies ---------- */
STUDIES.forEach(function(s){
  s.text=strip(s.body);s.words=s.text.split(/\s+/).filter(Boolean).length; s.ntext=norm(s.title+' '+s.subtitle+' '+s.text); s.ntitle=norm(s.title+' '+s.subtitle);
  s.blocks=[];
  var d=document.createElement('div');d.innerHTML=s.body;
  d.querySelectorAll('p,li,blockquote,td,h2,h3,h4').forEach(function(e){var t=e.textContent.trim();if(t)s.blocks.push(t)});
  var def=defaultBook(s.title);
  s.refs=s.blocks.map(function(t){return extractRefs(t,def)});
  s.titleRefs=extractRefs(s.title,def);
  s.names=[norm(s.title)];
  if(s.subtitle)s.names.push(norm(s.title+' — '+s.subtitle));
  if(s.listTitle)s.names.push(norm(s.listTitle));
});

/* ---------- search ---------- */
var STOP={};
'the a an of in on at to is was were be been are and or but for with about that this it its he she they them his her their who whom what which when where how i me my we our you your from by as so if then than do does did into over'.split(' ').forEach(function(w){STOP[w]=1});
var ALIASES=[
 [['skin disease'],['leper','leprosy','unclean']],
 [['demon','demons','demonic','possessed','possession'],['unclean spirit','exorcism','demon']],
 [['weak faith','small faith'],['little faith','meager faith']],
 [['immerse','immersion','immersed'],['baptism','baptiz','washing']],
 [['outsider','outsiders','foreigner','foreigners','non-jew','non-jews','nations'],['gentile','sojourner','stranger','foreigner','nations']],
 [['adopted','child of god','children of god'],['sons','daughters','children','adoption']],
 [['persecution','persecuted','hardship','hardships','trial','trials'],['suffering','affliction','testing','persecution']],
 [['cure','cured','cures'],['heal','healing','healed']],
 [['doctrine','instruction'],['teaching']],
 [['multitude','multitudes'],['crowd']],
 [['marriage','married'],['husband','wife','wives']],
 [['slave','slaves','servant','servants'],['slave','servant']]
];
var TRIG=[];
ALIASES.forEach(function(a){a[0].forEach(function(w){TRIG.push({w:w,alts:[w].concat(a[1])})})});
TRIG.sort(function(a,b){return b.w.length-a.w.length});
var VOCAB=null;
function vocab(){
  if(VOCAB)return VOCAB;
  var m={};
  STUDIES.forEach(function(s){s.ntext.split(/[^a-z0-9'\-]+/).forEach(function(w){if(w.length>=4)m[w]=(m[w]||0)+1})});
  VOCAB=Object.keys(m).map(function(w){return {w:w,n:m[w]}});
  return VOCAB;
}
function dist(a,b,max){
  var la=a.length,lb=b.length;if(Math.abs(la-lb)>max)return max+1;
  var d=[],i,j;
  for(i=0;i<=la;i++){d[i]=[i]}
  for(j=0;j<=lb;j++)d[0][j]=j;
  for(i=1;i<=la;i++)for(j=1;j<=lb;j++){
    var c=a[i-1]===b[j-1]?0:1;
    d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+c);
    if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1);
  }
  return d[la][lb];
}
function nearest(w){
  var max=w.length>=8?2:1,best=null,bd=99,bn=0;
  vocab().forEach(function(v){
    if(Math.abs(v.w.length-w.length)>max)return;
    var x=dist(w,v.w,max);
    if(x<=max&&(x<bd||(x===bd&&v.n>bn))){best=v.w;bd=x;bn=v.n}
  });
  return best;
}
function terms(q){
  var n=norm(q).trim(); if(!n) return null;
  return {phrase:n,toks:n.split(' ').filter(function(t){return t.length>0}),verse:parseVerseQuery(q)};
}
function buildTokens(T,q){
  var corr={},toks=[];
  if(T.verse){T.toks.forEach(function(w){toks.push({label:w,alts:[w]})});return {toks:toks,corr:corr}}
  var rest=' '+norm(q).replace(/[^a-z0-9'\-\s]/g,' ').replace(/\s+/g,' ').trim()+' ';
  TRIG.forEach(function(g){
    var key=' '+g.w+' ';
    if(rest.indexOf(key)>-1){toks.push({label:g.w,alts:g.alts});rest=rest.split(key).join(' ')}
  });
  var words=rest.split(' ').filter(function(w){return w});
  var keep=words.filter(function(w){return !STOP[w]});
  if(!keep.length)keep=words;
  keep.forEach(function(w){
    var present=STUDIES.some(function(s){return s.ntext.indexOf(w)>-1});
    if(!present&&w.length>=5){var f=nearest(w);if(f){corr[w]=f;toks.push({label:f,alts:[f]});return}}
    toks.push({label:w,alts:[w]});
  });
  return {toks:toks,corr:corr};
}
function count(hay,needle){var c=0,i=0;while((i=hay.indexOf(needle,i))>-1){c++;i+=needle.length}return c}
function has(text,tok){for(var i=0;i<tok.alts.length;i++){if(text.indexOf(tok.alts[i])>-1)return true}return false}
function firstHit(nb,toks){
  var best=-1,len=0;
  toks.forEach(function(tk){tk.alts.forEach(function(a){var i=nb.indexOf(a);if(i>-1&&(best<0||i<best)){best=i;len=a.length}})});
  return best<0?null:{s:best,e:best+len};
}
function search(q){
  var T=terms(q); if(!T) return null;
  var B=buildTokens(T,q),toks=B.toks,N=toks.length,res=[];
  if(!N)return [];
  var phrase=toks.map(function(x){return x.label}).join(' ');
  STUDIES.forEach(function(s){
    var matched=toks.filter(function(tk){return has(s.ntext,tk)}),m=matched.length;
    var ph=N>1?count(s.ntext,phrase):count(s.ntext,toks[0].alts[0]);
    var rb=[],rt=false;
    if(T.verse){
      s.refs.forEach(function(rs,i){for(var j=0;j<rs.length;j++){if(refCovers(rs[j],T.verse)){rb.push({i:i,r:rs[j]});break}}});
      rt=s.titleRefs.some(function(r){return refCovers(r,T.verse)});
    }
    var full=m===N,close=!T.verse&&!full&&N>=3&&m/N>=0.6;
    if(!full&&!close&&!rb.length&&!rt) return;
    var kind=(full||rb.length||rt)?'full':'close';
    var tb=(s.ntitle.indexOf(phrase)>-1||rt||(N===1&&matched.some(function(tk){return has(s.ntitle,tk)})))?1:0;
    var snips=[],blocksHit=[],n=0,i;
    if(rb.length){
      n=rb.length;
      for(i=0;i<rb.length&&snips.length<3;i++)snips.push({t:s.blocks[rb[i].i],s:rb[i].r.s,e:rb[i].r.e});
      rb.forEach(function(x){blocksHit.push(x.i)});
    }else{
      var sc=[];
      s.blocks.forEach(function(b,bi){
        var nb=map1(b),c=0;
        matched.forEach(function(tk){if(has(nb,tk))c++});
        if(c)sc.push({bi:bi,c:c,nb:nb});
      });
      var top=sc.filter(function(x){return x.c===m}).length;
      n=kind==='full'?(top||sc.length):0;
      sc.sort(function(a,b){return b.c-a.c||a.bi-b.bi});
      sc.slice(0,3).forEach(function(x){var h=firstHit(x.nb,matched);snips.push({t:s.blocks[x.bi],s:h?h.s:0,e:h?h.e:0})});
    }
    var keys=[];
    if(N>1&&ph>0)keys=[phrase];else matched.forEach(function(tk){tk.alts.forEach(function(a){if(s.ntext.indexOf(a)>-1)keys.push(a)})});
    res.push({s:s,kind:kind,m:m,N:N,score:kind==='full'?(tb*1000+(rb.length?500+rb.length:0)+ph*10+m):(m*100+ph),snips:snips,n:n,hit:blocksHit,keys:keys});
  });
  res.sort(function(a,b){return (a.kind===b.kind?0:(a.kind==='full'?-1:1))||b.score-a.score});
  res.corr=B.corr;
  return res;
}
function snippet(x){
  var txt=x.t,k=x.s||0,len=(x.e||0)-k;
  var a=Math.max(0,k-70),b=Math.min(txt.length,k+len+110);
  var pre=(a>0?'…':''),post=(b<txt.length?'…':'');
  return pre+esc(txt.slice(a,k))+(len>0?'<mark>'+esc(txt.slice(k,k+len))+'</mark>':'')+esc(txt.slice(k+len,b))+post;
}
function rd(s){return Math.max(1,Math.round(s.words/230))}
function getRecent(){return jget('sl.recent',[])}
function addRecent(q){
  q=(q||'').trim();if(q.length<2)return;
  var r=getRecent().filter(function(x){return x.toLowerCase()!==q.toLowerCase()});
  r.unshift(q);lsSet('sl.recent',JSON.stringify(r.slice(0,5)));
}

/* ---------- reading places ---------- */
function getPos(){return jget('sl.pos',{})}
function savePos(id){
  var max=Math.max(1,document.documentElement.scrollHeight-window.innerHeight);
  var y=Math.round(window.scrollY||0);
  var pos=getPos();pos[id]={y:y,p:Math.min(100,Math.round(y/max*100))};
  lsSet('sl.pos',JSON.stringify(pos));if(y>300)lsSet('sl.last',id);
}
var scrollTimer=null,currentStudy=null;
window.addEventListener('scroll',function(){
  if(!currentStudy)return;
  updateProg();
  var tt=document.querySelector('.totop');if(tt)tt.classList.toggle('show',(window.scrollY||0)>900);
  clearTimeout(scrollTimer);var id=currentStudy;
  scrollTimer=setTimeout(function(){if(currentStudy===id)savePos(id)},250);
},{passive:true});

/* ---------- progress bar, keep awake ---------- */
function updateProg(){
  var p=document.getElementById('prog');if(!p)return;
  var max=Math.max(1,document.documentElement.scrollHeight-window.innerHeight);
  p.style.width=Math.min(100,Math.max(0,(window.scrollY||0)/max*100))+'%';
}
function ensureProg(){
  var p=document.getElementById('prog');
  if(currentStudy&&progOn()){
    if(!p){p=document.createElement('div');p.id='prog';p.className='prog';p.setAttribute('role','presentation');document.body.appendChild(p)}
    updateProg();
  }else if(p)p.remove();
}
var wl=null;
function wlSupported(){return !!(navigator.wakeLock&&navigator.wakeLock.request)}
function wlSync(){
  var want=!!currentStudy&&awakeOn()&&wlSupported()&&document.visibilityState==='visible';
  if(want&&!wl){
    wl='pending';
    navigator.wakeLock.request('screen').then(function(s){
      if(wl==='pending'&&currentStudy&&awakeOn()){wl=s;s.addEventListener('release',function(){if(wl===s)wl=null})}
      else{wl=null;s.release().catch(function(){})}
    }).catch(function(){wl=null});
  }else if(!want&&wl&&wl!=='pending'){var s=wl;wl=null;s.release().catch(function(){})}
}
document.addEventListener('visibilitychange',wlSync);

/* ---------- tour and what's new ---------- */
var NEWS={v:'1.5',items:[
 'Smarter search: finds studies from part of what you remember, forgives small spelling mistakes, and links related words.',
 'Recent searches under the search box.',
 'A Help button, and typing help in the search bar. Each topic has a Show me button that points to the spot.',
 'Tours that point at the real buttons, plus a short tour the first time you open a study.',
 'Find inside a study, a Back to top button, and an estimated reading time on each study.',
 'An Install on this phone button in Settings.'
]};
function closeModal(){var m=document.getElementById('modal');if(m)m.remove();document.removeEventListener('keydown',modalEsc)}
var modalCb=null;
function modalEsc(e){if(e.key==='Escape'){var cb=modalCb;closeModal();if(cb)cb()}}
function openModal(html,onClose){
  closeModal();closeSheet();modalCb=onClose;
  var o=document.createElement('div');o.id='modal';o.className='sheet-wrap modal-wrap';
  o.innerHTML='<div class="sheet-bg"></div><div class="mbox" role="dialog" aria-modal="true">'+html+'</div>';
  document.body.appendChild(o);
  document.addEventListener('keydown',modalEsc);
  return o;
}
/* ---------- pointing tours and help ---------- */
var spotState=null,suppressPTour=false;
function visible(el){return !!(el&&el.getClientRects&&el.getClientRects().length)}
function pick(sel){return typeof sel==='function'?sel():(sel?document.querySelector(sel):null)}
function spotClose(how){
  if(!spotState)return;
  var s=spotState;spotState=null;
  window.removeEventListener('scroll',s.rp,true);window.removeEventListener('resize',s.rp);document.removeEventListener('keydown',s.kd,true);
  s.el.remove();
  if(s.done)s.done(how||'done');
}
function spot(steps,opts){
  spotClose('skip');opts=opts||{};
  var list=[];
  steps.forEach(function(st){
    if(!st.sel){list.push({title:st.title,text:st.text,el:null});return}
    var el=pick(st.sel);
    if(visible(el))list.push({title:st.title,text:st.text,el:el,sel:st.sel});
    else if(st.miss)list.push({title:st.title,text:st.miss,el:null});
  });
  if(!list.length){if(opts.done)opts.done('skip');return}
  var i=0,root=document.createElement('div');root.id='spot';root.className='spot';
  root.innerHTML='<div class="spot-ring"></div><div class="spot-tip" role="dialog" aria-modal="true"></div>';
  document.body.appendChild(root);
  var ring=root.querySelector('.spot-ring'),tip=root.querySelector('.spot-tip');
  function place(){
    var st=list[i],el=st.sel?pick(st.sel):st.el;
    var vw=window.innerWidth,vh=window.innerHeight,tw=tip.offsetWidth,th=tip.offsetHeight;
    if(!el||!visible(el)){
      root.classList.add('dim');
      tip.style.left=Math.max(12,(vw-tw)/2)+'px';tip.style.top=Math.max(12,(vh-th)/2)+'px';return;
    }
    root.classList.remove('dim');
    var r=el.getBoundingClientRect(),pad=6;
    var top=Math.max(4,r.top-pad),left=Math.max(4,r.left-pad),bottom=Math.min(vh-4,r.bottom+pad),right=Math.min(vw-4,r.right+pad);
    ring.style.top=top+'px';ring.style.left=left+'px';ring.style.width=(right-left)+'px';ring.style.height=(bottom-top)+'px';
    var below=vh-bottom,above=top,y;
    if(below>=th+16)y=bottom+12;else if(above>=th+16)y=top-th-12;else y=Math.max(8,vh-th-12);
    tip.style.top=y+'px';tip.style.left=Math.max(12,Math.min(r.left,vw-tw-12))+'px';
  }
  function render(first){
    var st=list[i],last=i===list.length-1,n=list.length;
    tip.innerHTML='<h3>'+esc(st.title)+'</h3><p>'+esc(st.text)+'</p>'+
      (n>1?'<div class="dots" aria-hidden="true">'+list.map(function(_,k){return '<i'+(k===i?' class="on"':'')+'></i>'}).join('')+'</div><p class="mstep">Step '+(i+1)+' of '+n+'</p>':'')+
      '<div class="mbtns">'+(n>1?'<button type="button" class="wide" data-skip="1">Skip</button>':'')+'<button type="button" class="wide pri" data-next="1">'+(last?(opts.last||(n>1?'Done':'Got it')):'Next')+'</button></div>';
    var sk=tip.querySelector('[data-skip]');if(sk)sk.addEventListener('click',function(){spotClose('skip')});
    var nx=tip.querySelector('[data-next]');nx.addEventListener('click',next);
    if(st.el){try{st.el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})}catch(e){st.el.scrollIntoView()}}
    place();
    requestAnimationFrame(function(){place();requestAnimationFrame(place)});
    nx.focus();
  }
  function next(){if(i>=list.length-1)spotClose('done');else{i++;render()}}
  var raf=0;
  function rp(){if(raf)return;raf=requestAnimationFrame(function(){raf=0;place()})}
  function kd(e){
    if(e.key==='Escape'){e.preventDefault();spotClose('skip')}
    else if(e.key==='Enter'||e.key==='ArrowRight'){if(e.target&&e.target.getAttribute&&e.target.getAttribute('data-skip'))return;e.preventDefault();next()}
  }
  window.addEventListener('scroll',rp,true);window.addEventListener('resize',rp);document.addEventListener('keydown',kd,true);
  spotState={el:root,rp:rp,kd:kd,done:opts.done};
  render(true);
}
function waitFor(test,cb,n){n=n==null?30:n;(function t(){if(test())cb();else if(n-->0)setTimeout(t,100)})()}
function goHome(cb){
  if(currentStudy){location.hash='library';waitFor(function(){return document.querySelector('.home')},function(){jump(0);setTimeout(cb,120)})}
  else{if(window.scrollY)jump(0);setTimeout(cb,60)}
}
function homeTour(){
  closeModal();closeSheet();
  goHome(function(){
    spot([
      {title:'Welcome',text:'This library keeps your finished studies in one place, grouped by folder. Each study is shown in full. This quick tour points out the main parts.'},
      {sel:'.sfield',title:'Search',text:'Type a title, any word, or a verse such as 1 Peter 3:21. If you only remember part of what you read, type that and the closest studies are listed. Typing help shows how to do anything in the app.',miss:'Search is at the top of the library.'},
      {sel:'.folders',title:'Folders',text:'Tap a folder to show only those studies. Tap it again to show them all.'},
      {sel:'.card',title:'A study',text:'Tap a study to read it. Each card shows when it was saved and about how long it takes to read.'},
      {sel:'[data-help]',title:'Help',text:'Tap Help anytime for how-to topics. Each one has a Show me button that points to the spot.'},
      {sel:'[data-gear]',title:'Settings',text:'Settings has the reading themes, text size, line spacing, and font.'}
    ],{last:'Start reading',done:function(){lsSet('sl.tour','1');lsSet('sl.ver',NEWS.v)}});
  });
}
function showTour(){homeTour()}
function studyEl(sel){return function(){return document.querySelector(sel)}}
function pageTour(){
  closeModal();closeSheet();
  function run(){
    spot([
      {sel:'.nav .back',title:'Back',text:'Back returns you to the library, or to the study you came from.'},
      {sel:'details.toc',title:'Contents',text:'Open In this study to jump straight to a section.'},
      {sel:'[data-share]',title:'Share',text:'Share this study sends a link that opens this study.'},
      {sel:'[data-find]',title:'Find in this study',text:'Find looks for a word inside this study and steps through each place it appears.'},
      {sel:function(){return document.querySelector('.sec>h2')||document.querySelector('.body h2')},title:'Fold sections',text:'Tap a section heading to fold or unfold that section.'},
      {sel:'aside.seealso',title:'See Also',text:'Tap a study name here to open the related study. Back brings you back.'},
      {sel:'.fab',title:'Sections',text:'Sections jumps to any part of a long study.'}
    ],{last:'Done',done:function(){lsSet('sl.ptour','1')}});
  }
  if(currentStudy)run();
  else{suppressPTour=true;location.hash='study-matthew-17-14-20';waitFor(function(){return document.querySelector('.study')},function(){setTimeout(run,200)})}
}
var HELP=[
 {g:'Finding studies',id:'search',title:'Search',kw:['search','looking for'],text:'Type a title, any word, or a verse. If you only remember part of what you read, type that and the closest studies are listed.',scene:'home',sel:'.sfield'},
 {g:'Finding studies',id:'verse',title:'Search by verse',kw:['verse','verses'],text:'Type a verse such as 1 Peter 3:21. Studies that cover that verse come first, and opening one jumps to it.',scene:'home',sel:'.sfield'},
 {g:'Finding studies',id:'folders',title:'Folders',kw:['folder','folders','event studies','book studies','topical studies','person studies'],text:'Tap a folder to show only those studies. Tap it again to show them all.',scene:'home',sel:'.folders'},
 {g:'Finding studies',id:'open',title:'Open a study',kw:['open a study','read a study'],text:'Tap a study card to read it. Each card shows when it was saved and about how long it takes to read.',scene:'home',sel:'.card'},
 {g:'Finding studies',id:'continue',title:'Continue reading',kw:['continue reading','resume','where i left off'],text:'After you read part of a study, a Continue reading card at the top of the library takes you back to your place.',miss:'The Continue reading card appears here after you read part of a study.',scene:'home',sel:'.cont'},
 {g:'Finding studies',id:'recent',title:'Recent searches',kw:['recent searches'],text:'Your last five searches appear under the search box. Tap one to search again, or tap Clear to remove them.',scene:'home',sel:'.sfield'},
 {g:'Reading a study',id:'fold',title:'Fold and unfold sections',kw:['fold','unfold','collapse','expand'],text:'Tap a section heading to fold or unfold that section. Open all and Close all do every section at once.',scene:'study',sel:function(){return document.querySelector('.sec>h2')||document.querySelector('.body h2')}},
 {g:'Reading a study',id:'sections',title:'Jump to a section',kw:['sections','jump to section'],text:'The Sections button, and the In this study list at the top, jump to any part of a long study.',scene:'study',sel:'.fab'},
 {g:'Reading a study',id:'seealso',title:'See Also links',kw:['see also','related studies'],text:'The study names in a See Also box are links. Tap one to open that study, then tap Back to return.',miss:'See Also boxes sit near the end of a study.',scene:'study',sel:'aside.seealso'},
 {g:'Reading a study',id:'back',title:'Go back',kw:['back','go back'],text:'Back returns you to the library, or to the study you came from.',scene:'study',sel:'.nav .back'},
 {g:'Reading a study',id:'find',title:'Find inside a study',kw:['find in study','find in a study','find on page','find inside'],text:'Find looks for a word inside the study you are reading and steps through each place it appears.',scene:'study',sel:'[data-find]'},
 {g:'Reading a study',id:'share',title:'Share a study',kw:['share','send a link'],text:'Share this study sends a link that opens this study. The link opens the whole library to that study.',scene:'study',sel:'[data-share]'},
 {g:'Reading a study',id:'top',title:'Back to top',kw:['back to top','top button'],text:'After you scroll down in a study, a Top button appears at the bottom left. Tap it to return to the beginning.',miss:'The Top button appears after you scroll down in a study.',scene:'study',sel:'.totop.show'},
 {g:'Settings',id:'settings',title:'Settings',kw:['settings','preferences'],text:'Settings has the themes, text size, spacing, font, and other choices. They stay on this phone.',scene:'home',sel:'[data-gear]'},
 {g:'Settings',id:'theme',title:'Themes and dark mode',kw:['theme','themes','dark mode','night mode','sepia','appearance','high contrast','light mode'],text:'Choose Auto, Light, Sepia, Soft gray, Dark, Night, or High contrast.',scene:'settings',sel:'#sheet [data-row="theme"]'},
 {g:'Settings',id:'size',title:'Text size',kw:['text size','bigger','larger','smaller','font size','zoom','bigger text'],text:'A+ makes the text larger and A− makes it smaller.',scene:'settings',sel:'#sheet [data-row="size"]'},
 {g:'Settings',id:'lh',title:'Line spacing and font',kw:['spacing','line spacing','font','serif','sans'],text:'Choose Snug, Normal, or Roomy spacing, and a Serif or Sans font.',scene:'settings',sel:'#sheet [data-row="lh"]'},
 {g:'Settings',id:'prog',title:'Reading progress bar',kw:['progress','progress bar'],text:'A thin line at the top of a study shows how far you have read. Turn it on or off here.',scene:'settings',sel:'#sheet [data-row="prog"]'},
 {g:'Settings',id:'awake',title:'Keep screen awake',kw:['awake','keep awake','stay on','screen awake'],text:'Keeps the screen on while a study is open, so you do not have to keep tapping it.',scene:'settings',sel:'#sheet [data-row="awake"]'},
 {g:'Settings',id:'install',title:'Install on this phone',kw:['install','home screen','add to home'],text:'Installing puts the library on your home screen. It works without a signal once it has loaded.',scene:'settings',sel:'#sheet [data-row="install"]'},
 {g:'About',id:'tour',title:'Replay the tour',kw:['tour','tutorial','walkthrough'],text:'The tour points out the search, folders, studies, Help, and Settings.',scene:'tour'},
 {g:'About',id:'news',title:'What’s new',kw:['whats new','what’s new','updates','version'],text:'Shows what changed in the latest update.',scene:'settings',sel:'#sheet [data-row="news"]'},
 {g:'About',id:'copyright',title:'Scripture copyright',kw:['copyright','nasb','lockman','license'],text:'The Scripture quotation notice appears at the bottom of every study and in Settings.',scene:'settings',sel:'#sheet [data-row="notice"]'}
];
function runTopic(t){
  closeSheet();closeModal();spotClose('skip');
  if(t.scene==='tour'){homeTour();return}
  function go(prefix){
    spot([{sel:t.sel,title:t.title,text:(prefix||'')+t.text,miss:(prefix||'')+(t.miss||t.text)}],{last:'Got it'});
  }
  if(t.scene==='home'){goHome(function(){go()})}
  else if(t.scene==='study'){
    if(currentStudy)go();
    else{suppressPTour=true;location.hash='study-matthew-17-14-20';waitFor(function(){return document.querySelector('.study')},function(){setTimeout(function(){go('Here is a sample study. ')},250)})}
  }else if(t.scene==='settings'){
    openSettings();
    waitFor(function(){return pick(t.sel)},function(){setTimeout(go,150)});
  }
}
function helpFor(q){
  var n=norm(q).replace(/[^a-z0-9'’\s-]/g,' ').replace(/\s+/g,' ').trim();
  if(n.length<3)return [];
  var words=n.split(' ');
  if(words[0]==='help'&&words.length<=2)return HELP.slice();
  if(words.length>3)return [];
  var padded=' '+n+' ',out=[];
  HELP.forEach(function(t){if(t.kw.some(function(k){return padded.indexOf(' '+k+' ')>-1}))out.push(t)});
  return out.slice(0,4);
}
function helpCard(t){return '<div class="hcard"><b>'+esc(t.title)+'</b><p>'+esc(t.text)+'</p><button type="button" data-hs="'+t.id+'">Show me</button></div>'}
function wireHelpBtns(root){root.querySelectorAll('[data-hs]').forEach(function(b){b.addEventListener('click',function(){
  var t=HELP.filter(function(x){return x.id===b.getAttribute('data-hs')})[0];if(t)runTopic(t)})})}
function openHelp(){
  var h='<div class="hbtns"><button type="button" class="wide pri" data-a="tour">Replay the tour</button><button type="button" class="wide" data-a="ptour">Tour of a study page</button></div>',g='';
  HELP.forEach(function(t){if(t.g!==g){g=t.g;h+='<div class="hgh">'+esc(g)+'</div>'}h+=helpCard(t)});
  openSheet('Help',h,function(o){
    wireHelpBtns(o);
    o.querySelectorAll('[data-a]').forEach(function(b){b.addEventListener('click',function(){
      var a=b.getAttribute('data-a');closeSheet();if(a==='tour')homeTour();else pageTour()})});
  });
}
var deferredInstall=null;
window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();deferredInstall=e});
window.addEventListener('appinstalled',function(){deferredInstall=null});
function isStandalone(){return !!((window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)||navigator.standalone)}
/* ---------- find inside a study ---------- */
function closeFind(){var f=document.getElementById('findbar');if(f){var b=app.querySelector('.body');if(b)clearFind(b);f.remove()}}
function clearFind(body){
  body.querySelectorAll('mark.fnd').forEach(function(m){var p=m.parentNode;p.replaceChild(document.createTextNode(m.textContent),m);p.normalize()});
}
function openFind(){
  var body=app.querySelector('.body');if(!body)return;
  var ex=document.getElementById('findbar');if(ex){ex.querySelector('input').focus();return}
  var f=document.createElement('div');f.id='findbar';f.className='findbar';
  f.innerHTML='<input type="search" id="fq" placeholder="Find in this study" aria-label="Find in this study" autocomplete="off" enterkeyhint="search"><span class="fc" id="fc" aria-live="polite"></span><button type="button" data-fp aria-label="Previous match">↑</button><button type="button" data-fn aria-label="Next match">↓</button><button type="button" data-fx>Done</button>';
  document.body.appendChild(f);
  var inp=f.querySelector('input'),fc=f.querySelector('#fc'),marks=[],cur=-1;
  function go(k){
    if(!marks.length)return;
    marks.forEach(function(m){m.classList.remove('cur')});
    cur=(k+marks.length)%marks.length;var m=marks[cur];m.classList.add('cur');
    openSec(m);m.scrollIntoView({block:'center',behavior:'instant'});
    fc.textContent=(cur+1)+' of '+marks.length;
  }
  function run(){
    clearFind(body);marks=[];cur=-1;
    var term=map1(inp.value.trim());
    if(term.length<2){fc.textContent='';return}
    var w=document.createTreeWalker(body,NodeFilter.SHOW_TEXT,null),nodes=[],n;
    while(n=w.nextNode())nodes.push(n);
    var total=0;
    nodes.forEach(function(node){
      if(total>=500)return;
      var v=node.nodeValue,nv=map1(v),pos=0,i,frag=null;
      while((i=nv.indexOf(term,pos))>-1&&total<500){
        if(!frag)frag=document.createDocumentFragment();
        frag.appendChild(document.createTextNode(v.slice(pos,i)));
        var m=document.createElement('mark');m.className='fnd';m.textContent=v.slice(i,i+term.length);frag.appendChild(m);
        pos=i+term.length;total++;
      }
      if(frag){frag.appendChild(document.createTextNode(v.slice(pos)));node.parentNode.replaceChild(frag,node)}
    });
    marks=Array.prototype.slice.call(body.querySelectorAll('mark.fnd'));
    if(!marks.length){fc.textContent='Not found';return}
    go(0);
  }
  inp.addEventListener('input',run);
  inp.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();go(cur+(e.shiftKey?-1:1))}else if(e.key==='Escape'){closeFind()}});
  f.querySelector('[data-fn]').addEventListener('click',function(){go(cur+1)});
  f.querySelector('[data-fp]').addEventListener('click',function(){go(cur-1)});
  f.querySelector('[data-fx]').addEventListener('click',closeFind);
  inp.focus();
}
function showNews(){
  lsSet('sl.ver',NEWS.v);
  var h='<h2 class="mt">What\u2019s new in version '+esc(NEWS.v)+'</h2><ul class="news">'+NEWS.items.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul>'+
    '<div class="mbtns"><button type="button" class="wide pri" data-ok="1">Got it</button></div>';
  var o=openModal(h,null);
  var b=o.querySelector('[data-ok]');b.addEventListener('click',closeModal);b.focus();
}
function startup(){
  if(lsGet('sl.tour')!=='1'&&!currentStudy)homeTour();
  else if(lsGet('sl.ver')!==NEWS.v)showNews();
}
function shareStudy(s,btn){
  var url=location.href.split('#')[0]+'#study-'+s.id;
  if(navigator.share){navigator.share({title:listTitle(s),url:url}).catch(function(){})}
  else if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(url).then(function(){var o=btn.textContent;btn.textContent='Link copied';setTimeout(function(){btn.textContent=o},2500)},function(){openSheet('Link to this study','<p>'+esc(url)+'</p>')});
  }else openSheet('Link to this study','<p>'+esc(url)+'</p>');
}

/* ---------- sheets (settings, sections) ---------- */
function closeSheet(){var s=document.getElementById('sheet');if(s)s.remove();document.removeEventListener('keydown',escClose)}
function escClose(e){if(e.key==='Escape')closeSheet()}
function openSheet(title,html,mount){
  closeSheet();
  var o=document.createElement('div');o.id='sheet';o.className='sheet-wrap';
  o.innerHTML='<div class="sheet-bg" data-x="1"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="'+esc(title)+'"><div class="sheet-head"><b>'+esc(title)+'</b><button type="button" class="sheet-x" data-x="1" aria-label="Close">Close</button></div><div class="sheet-body">'+html+'</div></div>';
  document.body.appendChild(o);
  o.addEventListener('click',function(e){if(e.target.getAttribute&&e.target.getAttribute('data-x'))closeSheet()});
  document.addEventListener('keydown',escClose);
  if(mount)mount(o);
  var x=o.querySelector('.sheet-x');if(x)x.focus();
}
function openSettings(){
  function seg(arr,cur,key){return arr.map(function(x){return '<button type="button" data-a="'+key+':'+x[0]+'" aria-pressed="'+(cur===x[0])+'">'+x[1]+'</button>'}).join('')}
  function body(){
    var sz=getSize(),i=SIZES.indexOf(sz),th=getTheme();
    var h='<div class="set col" data-row="theme"><div class="set-l">Theme</div><div class="seg segw">'+
      THEMES.map(function(x){return '<button type="button" data-t="'+x[0]+'" aria-pressed="'+(th===x[0])+'"><i class="sw" style="background:'+x[2]+';border-color:'+x[3]+'"></i>'+x[1]+'</button>'}).join('')+'</div></div>'+
      '<div class="set" data-row="size"><div class="set-l">Text size</div><div class="seg">'+
      '<button type="button" data-a="sm"'+(i===0?' disabled':'')+' aria-label="Smaller text">A−</button>'+
      '<span class="seg-v">'+sz+'%</span>'+
      '<button type="button" data-a="lg"'+(i===SIZES.length-1?' disabled':'')+' aria-label="Larger text">A+</button></div></div>'+
      '<div class="set col" data-row="lh"><div class="set-l">Line spacing</div><div class="seg segw">'+seg(SPACING,getSpacing(),'lh')+'</div></div>'+
      '<div class="set col"><div class="set-l">Font</div><div class="seg segw">'+seg([['serif','Serif'],['sans','Sans']],getFont(),'font')+'</div></div>'+
      '<div class="set" data-row="prog"><div class="set-l">Reading progress bar</div><div class="seg">'+seg([['on','On'],['off','Off']],progOn()?'on':'off','prog')+'</div></div>'+
      '<div class="set" data-row="awake"><div class="set-l">Keep screen awake<div class="note">While a study is open</div></div>'+
      (wlSupported()?'<div class="seg">'+seg([['on','On'],['off','Off']],awakeOn()?'on':'off','awake')+'</div>':'<span class="note">Not available on this device</span>')+'</div>'+
      '<div class="set" data-row="install"><div class="set-l">Install</div>'+(isStandalone()?'<span class="note">Installed on this phone</span>':(deferredInstall?'<button type="button" class="wide" data-a="install">Install on this phone</button>':'<span class="note">In your browser menu, choose Add to Home screen or Install app.</span>'))+'</div>'+
      '<div class="set" data-row="help"><div class="set-l">Help</div><button type="button" class="wide" data-a="help">Open Help</button></div>'+
      '<div class="set" data-row="tour"><div class="set-l">Tour</div><button type="button" class="wide" data-a="tour">Show the tour again</button></div>'+
      '<div class="set" data-row="news"><div class="set-l">Latest update</div><button type="button" class="wide" data-a="news">What’s new</button></div>'+
      '<div class="set"><div class="set-l">Reading places</div><button type="button" class="wide" data-a="forget">Forget reading places</button></div>';
    h+='<div data-row="notice"><div class="set"><div class="set-l">Scripture quotations</div></div>'+NOTICE+'</div>';
    var info=window.LIBRARY_INFO;
    if(info)h+='<p class="verline">Library version '+esc(info.version)+' · updated '+esc(info.updated)+'</p>';
    h+='<p class="verline">These settings stay on this phone.</p>';
    return h;
  }
  function mount(o){
    var box=o.querySelector('.sheet-body');
    function redraw(){box.innerHTML=body();wire()}
    function wire(){
      box.querySelectorAll('button').forEach(function(b){b.addEventListener('click',function(){
        var a=b.getAttribute('data-a'),t=b.getAttribute('data-t');
        if(t!==null){lsSet('sl.theme',t);applySettings();redraw();return}
        if(a==='sm'||a==='lg'){var i=SIZES.indexOf(getSize())+(a==='lg'?1:-1);i=Math.max(0,Math.min(SIZES.length-1,i));lsSet('sl.size',String(SIZES[i]));applySettings();redraw();return}
        if(a==='tour'){closeSheet();homeTour();return}
        if(a==='help'){closeSheet();openHelp();return}
        if(a==='install'){if(deferredInstall){var d=deferredInstall;deferredInstall=null;d.prompt();if(d.userChoice)d.userChoice.then(function(){redraw()})}redraw();return}
        if(a==='news'){closeSheet();showNews();return}
        if(a==='forget'){
          if(b.getAttribute('data-c')){lsDel('sl.pos');lsDel('sl.last');b.textContent='Cleared';b.removeAttribute('data-c');if(!currentStudy)home()}
          else{b.setAttribute('data-c','1');b.textContent='Tap again to clear';setTimeout(function(){if(b.getAttribute('data-c')){b.removeAttribute('data-c');b.textContent='Forget reading places'}},4000)}
          return;
        }
        var p=(a||'').split(':'),k=p[0],v=p[1];
        if(k==='lh'){lsSet('sl.lh',v);applySettings()}
        else if(k==='font'){lsSet('sl.font',v);applySettings()}
        else if(k==='prog'){lsSet('sl.prog',v==='on'?'1':'0');ensureProg()}
        else if(k==='awake'){lsSet('sl.awake',v==='on'?'1':'0');wlSync()}
        else return;
        redraw();
      })});
    }
    wire();
  }
  openSheet('Settings',body(),mount);
}

/* ---------- views ---------- */
function gearBtn(){return '<span class="tb"><button type="button" class="gear" data-help="1" aria-label="Help">Help</button><button type="button" class="gear" data-gear="1" aria-label="Settings">Settings</button></span>'}
function wireGear(root){root.querySelectorAll('[data-gear]').forEach(function(b){b.addEventListener('click',openSettings)});root.querySelectorAll('[data-help]').forEach(function(b){b.addEventListener('click',openHelp)})}
function card(s,r,T){
  var more='';
  if(r&&r.kind==='close')more=' · Matches '+r.m+' of '+r.N+' words';
  else if(r&&r.n)more=' · '+r.n+(r.n===1?' match':' matches');
  var h='<a class="card" href="#study-'+s.id+'"'+(T?' data-q="'+esc(state.q)+'"':'')+'>'+
    '<div class="t">'+esc(listTitle(s))+'</div>'+(s.subtitle?'<div class="s">'+esc(s.subtitle)+'</div>':'')+
    '<div class="d">Saved '+esc(s.saved)+' · about '+rd(s)+' min read'+more+'</div>';
  if(r)r.snips.forEach(function(x){h+='<div class="sn">'+snippet(x)+'</div>'});
  return h+'</a>';
}
function home(){
  currentStudy=null;ensureProg();wlSync();closeFind();
  var last=lsGet('sl.last'),pos=getPos(),ls=STUDIES.filter(function(x){return x.id===last})[0],cont='';
  if(ls&&pos[last]&&pos[last].y>300){
    cont='<a class="cont" href="#study-'+ls.id+'"><span class="cont-l">Continue reading</span><span class="cont-t">'+esc(listTitle(ls))+'</span><span class="cont-p">'+pos[last].p+'% through</span></a>';
  }
  var h='<div class="home"><div class="toprow"><div class="brand">Personal study notes</div>'+gearBtn()+'</div><h1>Bible study library</h1>'+
   '<p class="lede">'+STUDIES.length+' finished studies, each shown in full.</p>'+cont+
   '<div class="search"><div class="sfield"><input id="q" type="search" inputmode="search" autocomplete="off" enterkeyhint="search" placeholder="Search title, verse, or any word" aria-label="Search the library" value="'+esc(state.q)+'">'+
   '<button type="button" id="qclear" class="qclear" aria-label="Clear search"'+(state.q?'':' hidden')+'>×</button></div>'+
   '<p class="hint">Try a verse such as 1 Peter 3:21, or a word such as leper. Need help? Type help.</p><div id="recent" class="recent"></div></div>'+
   '<div class="folders" role="group" aria-label="Folders">';
  FOLDERS.forEach(function(f){
    var n=STUDIES.filter(function(s){return s.folder===f.key}).length;
    h+='<button class="fbtn" type="button" data-f="'+f.key+'" aria-pressed="'+(state.folder===f.key)+'"><b>'+f.name+'</b><span>'+n+(n===1?' study':' studies')+'</span></button>';
  });
  h+='</div><div id="results"></div>'+NOTICE+'</div>';
  app.innerHTML=h;
  wireGear(app);
  var qi=document.getElementById('q'),qc=document.getElementById('qclear');
  qi.addEventListener('input',function(){state.q=qi.value;qc.hidden=!qi.value;renderResults()});
  qi.addEventListener('keydown',function(e){if(e.key==='Enter'){addRecent(qi.value);qi.blur()}});
  qc.addEventListener('click',function(){state.q='';qi.value='';qc.hidden=true;renderResults();qi.focus()});
  app.querySelectorAll('.fbtn').forEach(function(b){b.addEventListener('click',function(){
    state.folder=(state.folder===b.dataset.f)?null:b.dataset.f;
    app.querySelectorAll('.fbtn').forEach(function(x){x.setAttribute('aria-pressed',String(x.dataset.f===state.folder))});
    renderResults();});});
  renderResults();
}
function renderRecent(){
  var box=document.getElementById('recent');if(!box)return;
  var r=getRecent();
  if(state.q||!r.length){box.innerHTML='';return}
  box.innerHTML='<p class="rl">Recent searches</p>'+r.map(function(x,i){return '<button type="button" data-r="'+i+'">'+esc(x)+'</button>'}).join('')+'<button type="button" class="rc" data-rc="1">Clear</button>';
  box.querySelectorAll('[data-r]').forEach(function(b){b.addEventListener('click',function(){
    var qi=document.getElementById('q'),qc=document.getElementById('qclear');state.q=getRecent()[+b.getAttribute('data-r')];qi.value=state.q;qc.hidden=false;renderResults()})});
  box.querySelector('[data-rc]').addEventListener('click',function(){lsDel('sl.recent');renderRecent()});
}
function renderResults(){
  var box=document.getElementById('results'),T=terms(state.q),h='';
  renderRecent();
  if(T){
    var hs=helpFor(state.q);
    if(hs.length){h+='<div class="hgroup"><div class="hgh">Help</div>'+hs.map(helpCard).join('')+'</div>'}
    var all=search(state.q),corr=all.corr||{};
    var r=all.filter(function(x){return !state.folder||x.s.folder===state.folder});
    var full=r.filter(function(x){return x.kind==='full'}),close=r.filter(function(x){return x.kind==='close'});
    var ck=Object.keys(corr);
    if(ck.length)h+='<p class="corr">Showing results for '+ck.map(function(k){return '“'+esc(corr[k])+'” (you typed “'+esc(k)+'”)'}).join(', ')+'.</p>';
    if(full.length||(!close.length&&!hs.length))h+='<p class="count">'+full.length+(full.length===1?' study matches':' studies match')+' “'+esc(state.q.trim())+'”</p>';
    else if(close.length)h+='<p class="count">No study contains all your words.</p>';
    if(!full.length&&!close.length&&!hs.length) h+='<p class="empty">No study contains that. Try fewer words, or just the book and chapter. Type help for help.</p>';
    if(full.length&&close.length)h+='<div class="sub-h">Contains all your words</div>';
    full.forEach(function(x){h+=card(x.s,x,T)});
    if(close.length){h+='<div class="sub-h">Closest matches</div>';close.forEach(function(x){h+=card(x.s,x,T)})}
  }else{
    FOLDERS.forEach(function(f){
      if(state.folder&&state.folder!==f.key) return;
      var list=STUDIES.filter(function(s){return s.folder===f.key});
      h+='<section class="group"><h2>'+f.name+'</h2>';
      if(!list.length) h+='<p class="empty">No finished studies in this folder yet.</p>';
      list.forEach(function(s){h+=card(s)});
      h+='</section>';
    });
  }
  box.innerHTML=h;
  wireHelpBtns(box);
}
function highlight(root,keys){
  if(!keys||!keys.length) return null;
  var first=null;
  var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null), nodes=[], n;
  while(n=w.nextNode()) nodes.push(n);
  nodes.forEach(function(node){
    var v=node.nodeValue, nv=map1(v);
    var hits=[];
    keys.forEach(function(k){var i=0;while((i=nv.indexOf(k,i))>-1){hits.push([i,i+k.length]);i+=k.length}});
    if(!hits.length) return;
    hits.sort(function(a,b){return a[0]-b[0]});
    var frag=document.createDocumentFragment(),pos=0;
    hits.forEach(function(h){
      if(h[0]<pos) return;
      frag.appendChild(document.createTextNode(v.slice(pos,h[0])));
      var m=document.createElement('mark');m.textContent=v.slice(h[0],h[1]);frag.appendChild(m);
      if(!first) first=m; pos=h[1];
    });
    frag.appendChild(document.createTextNode(v.slice(pos)));
    node.parentNode.replaceChild(frag,node);
  });
  return first;
}
function foldify(body){
  var kids=Array.prototype.slice.call(body.children),cur=null,out=document.createDocumentFragment();
  kids.forEach(function(k){
    if(k.tagName==='H2'){
      var sec=document.createElement('section');sec.className='sec';
      var bd=document.createElement('div');bd.className='sec-body';
      k.setAttribute('role','button');k.setAttribute('tabindex','0');k.setAttribute('aria-expanded','true');
      sec.appendChild(k);sec.appendChild(bd);out.appendChild(sec);cur=sec;
      var tog=function(){var c=sec.classList.toggle('closed');k.setAttribute('aria-expanded',String(!c))};
      k.addEventListener('click',tog);
      k.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();tog()}});
    }else if(cur){cur.lastChild.appendChild(k)}
    else out.appendChild(k);
  });
  body.innerHTML='';body.appendChild(out);
}
function setAll(body,open){
  body.querySelectorAll('.sec').forEach(function(s){s.classList.toggle('closed',!open);var h=s.firstChild;if(h)h.setAttribute('aria-expanded',String(open))});
}
function openSec(el){
  var s=el&&el.closest?el.closest('.sec'):null;
  if(s&&s.classList.contains('closed')){s.classList.remove('closed');var h=s.firstChild;if(h)h.setAttribute('aria-expanded','true')}
}
function linkSeeAlso(body,self){
  var cands=[];
  STUDIES.forEach(function(s){if(s.id===self.id)return;s.names.forEach(function(n){cands.push({n:map1(n),id:s.id})})});
  cands.sort(function(a,b){return b.n.length-a.n.length});
  body.querySelectorAll('aside.seealso p').forEach(function(p){
    var low=map1(p.textContent),hit=null,i;
    for(i=0;i<cands.length;i++){if(low.indexOf(cands[i].n)===0){hit=cands[i];break}}
    if(!hit)return;
    var L=hit.n.length,w=document.createTreeWalker(p,NodeFilter.SHOW_TEXT,null),pos=0,node,sn=null,en=null,eo=0;
    while((node=w.nextNode())){
      var len=node.nodeValue.length;
      if(!sn)sn=node;
      if(pos+len>=L){en=node;eo=L-pos;break}
      pos+=len;
    }
    if(!sn||!en)return;
    var r=document.createRange();r.setStart(sn,0);r.setEnd(en,eo);
    var a=document.createElement('a');a.className='xref';a.href='#study-'+hit.id;
    a.appendChild(r.extractContents());r.insertNode(a);
  });
}
function backLabel(){return navStack.length>1?'← Back':'← Library'}
function goBack(){if(navStack.length>1)history.back();else location.hash='library'}
function study(id,q){
  closeSheet();closeFind();
  var s=STUDIES.filter(function(x){return x.id===id})[0];
  if(!s){home();return}
  currentStudy=id;
  var f=FOLDERS.filter(function(x){return x.key===s.folder})[0];
  var many=s.heads&&s.heads.length>2,toc='';
  if(many){
    toc='<details class="toc"><summary>In this study ('+s.heads.length+' sections)</summary><ol>';
    s.heads.forEach(function(t,i){toc+='<li><a href="#" data-j="'+s.id+'-s'+(i+1)+'">'+esc(t)+'</a></li>'});
    toc+='</ol></details>';
  }
  app.innerHTML='<div class="study">'+
   '<div class="nav"><button type="button" class="back" data-back="1">'+backLabel()+'</button><span class="crumb">'+f.name+'</span>'+gearBtn()+'</div>'+
   '<h1>'+esc(s.title)+'</h1>'+(s.subtitle?'<p class="sub">'+esc(s.subtitle)+'</p>':'')+
   '<p class="saved">Saved '+esc(s.saved)+'</p>'+toc+
   '<div class="tools"><button type="button" data-share="1">Share this study</button><button type="button" data-find="1">Find in study</button>'+(many?'<button type="button" data-all="open">Open all</button><button type="button" data-all="close">Close all</button>':'')+'</div>'+
   '<div class="body">'+s.body+'</div>'+
   '<div class="foot">'+NOTICE+'<button type="button" class="back" data-back="1">'+backLabel().replace('Library','Back to library')+'</button></div>'+
   (many?'<button type="button" class="fab" data-sections="1">Sections</button>':'')+'<button type="button" class="totop" data-top="1" aria-label="Back to top">↑ Top</button>'+
   '</div>';
  var body=app.querySelector('.body');
  linkSeeAlso(body,s);
  if(many)foldify(body);
  app.querySelectorAll('[data-back]').forEach(function(b){b.addEventListener('click',goBack)});
  var sh=app.querySelector('[data-share]');if(sh)sh.addEventListener('click',function(){shareStudy(s,sh)});
  var fd=app.querySelector('[data-find]');if(fd)fd.addEventListener('click',openFind);
  var tp=app.querySelector('[data-top]');if(tp)tp.addEventListener('click',function(){jump(0)});
  wireGear(app);
  app.querySelectorAll('[data-j]').forEach(function(a){a.addEventListener('click',function(e){
    e.preventDefault();var t=document.getElementById(a.dataset.j);if(t){openSec(t);t.scrollIntoView()}});});
  app.querySelectorAll('[data-all]').forEach(function(b){b.addEventListener('click',function(){setAll(body,b.getAttribute('data-all')==='open')})});
  var fab=app.querySelector('[data-sections]');
  if(fab)fab.addEventListener('click',function(){
    var h='<ol class="jump">';
    s.heads.forEach(function(t,i){h+='<li><a href="#" data-j="'+s.id+'-s'+(i+1)+'">'+esc(t)+'</a></li>'});
    h+='</ol>';
    openSheet('Sections',h,function(o){o.querySelectorAll('[data-j]').forEach(function(a){a.addEventListener('click',function(e){
      e.preventDefault();var t=document.getElementById(a.dataset.j);closeSheet();if(t){openSec(t);t.scrollIntoView()}})})});
  });
  var moved=false;
  if(q){
    var T=terms(q),r=T?search(q):null,mine=r?r.filter(function(x){return x.s.id===id})[0]:null;
    var els=Array.prototype.filter.call(body.querySelectorAll('p,li,blockquote,td,h2,h3,h4'),function(e){return e.textContent.trim()});
    if(mine&&mine.hit&&mine.hit.length){
      mine.hit.forEach(function(i){if(els[i])els[i].classList.add('hit')});
      var fe=els[mine.hit[0]];
      if(fe){openSec(fe);setTimeout(function(){fe.scrollIntoView({block:'center'})},50);moved=true}
    }
    if(!moved){var m=highlight(body,mine&&mine.keys&&mine.keys.length?mine.keys:(T?T.toks:[]));if(m){openSec(m);setTimeout(function(){m.scrollIntoView({block:'center'})},50);moved=true}}
  }
  if(!moved){
    var p=getPos()[id];
    if(p&&p.y>0)jump(p.y);else jump(0);
  }
  ensureProg();wlSync();setTimeout(updateProg,80);
  var sp=suppressPTour;suppressPTour=false;
  if(!sp&&!q&&lsGet('sl.ptour')!=='1'){
    setTimeout(function(){if(currentStudy===id&&!document.getElementById('modal')&&!document.getElementById('spot')&&!document.getElementById('sheet'))pageTour()},600);
  }
}

/* ---------- routing ---------- */
function track(h){
  var n=navStack.length;
  if(n>1&&navStack[n-2]===h)navStack.pop();
  else if(navStack[n-1]!==h)navStack.push(h);
}
function route(){
  var h=(location.hash||'').replace('#','');
  spotClose('skip');
  if(currentStudy)savePos(currentStudy);
  track(h||'library');
  if(h.indexOf('study-')===0){var id=h.slice(6);study(id,pendingQ);pendingQ=''}
  else{closeSheet();home();jump(0)}
}
document.addEventListener('click',function(e){
  var a=e.target.closest&&e.target.closest('a.card');
  if(a&&a.dataset.q){pendingQ=a.dataset.q;addRecent(a.dataset.q)}
});
window.addEventListener('hashchange',route);
route();
startup();
})();
