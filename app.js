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
  s.text=strip(s.body); s.ntext=norm(s.title+' '+s.subtitle+' '+s.text); s.ntitle=norm(s.title+' '+s.subtitle);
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
function terms(q){
  var n=norm(q).trim(); if(!n) return null;
  return {phrase:n,toks:n.split(' ').filter(function(t){return t.length>0}),verse:parseVerseQuery(q)};
}
function count(hay,needle){var c=0,i=0;while((i=hay.indexOf(needle,i))>-1){c++;i+=needle.length}return c}
function search(q){
  var T=terms(q); if(!T) return null;
  var res=[];
  STUDIES.forEach(function(s){
    var ph=count(s.ntext,T.phrase), all=T.toks.every(function(t){return s.ntext.indexOf(t)>-1});
    var rb=[],rt=false;
    if(T.verse){
      s.refs.forEach(function(rs,i){for(var j=0;j<rs.length;j++){if(refCovers(rs[j],T.verse)){rb.push({i:i,r:rs[j]});break}}});
      rt=s.titleRefs.some(function(r){return refCovers(r,T.verse)});
    }
    if(!ph&&!all&&!rb.length&&!rt) return;
    var tb=s.ntitle.indexOf(T.phrase)>-1||rt?1:0;
    var snips=[],blocksHit=[],n=0,i;
    if(rb.length){
      n=rb.length;
      for(i=0;i<rb.length&&snips.length<3;i++)snips.push({t:s.blocks[rb[i].i],s:rb[i].r.s,e:rb[i].r.e});
      rb.forEach(function(x){blocksHit.push(x.i)});
    }
    if(!snips.length){
      var key=ph?T.phrase:T.toks[0];
      for(i=0;i<s.blocks.length;i++){
        var nb=norm(s.blocks[i]);
        var ok=ph?nb.indexOf(T.phrase)>-1:T.toks.every(function(t){return nb.indexOf(t)>-1});
        if(ok){n++;if(snips.length<3)snips.push({t:s.blocks[i]})}
      }
      if(!n){for(var j=0;j<s.blocks.length;j++){if(norm(s.blocks[j]).indexOf(T.toks[0])>-1){n++;if(snips.length<3)snips.push({t:s.blocks[j]})}}}
    }
    res.push({s:s,score:tb*1000+(rb.length?500+rb.length:0)+ph*10+(all?1:0),snips:snips,n:n,hit:blocksHit});
  });
  res.sort(function(a,b){return b.score-a.score});
  return res;
}
function snippet(x,T){
  var txt=x.t,k,len;
  if(x.s!==undefined){k=x.s;len=x.e-x.s}
  else{
    var n=map1(txt);k=n.indexOf(T.phrase);len=T.phrase.length;
    if(k<0){for(var i=0;i<T.toks.length;i++){k=n.indexOf(T.toks[i]);if(k>-1){len=T.toks[i].length;break}}}
    if(k<0){k=0;len=0}
  }
  var a=Math.max(0,k-70),b=Math.min(txt.length,k+len+110);
  var pre=(a>0?'…':''),post=(b<txt.length?'…':'');
  return pre+esc(txt.slice(a,k))+'<mark>'+esc(txt.slice(k,k+len))+'</mark>'+esc(txt.slice(k+len,b))+post;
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
var TOUR=[
 ['Welcome','This library keeps your finished studies in one place, grouped by folder: Event, Book, Person, and Topical. Each study is shown in full.'],
 ['Search','Type a title, any word, or a verse in the search box. A verse such as 1 Peter 3:21 finds the study that covers it. Tap × to clear.'],
 ['Reading a study','Tap a study to open it. Tap a section heading to fold or unfold it. The Sections button jumps to any section, and Back returns you to where you were. Share this study sends a link to it.'],
 ['See Also','The study names in a See Also box are links. Tap one to open that study, then tap Back to return.'],
 ['Settings','Settings has the reading themes, text size, line spacing, and font. Continue reading on the home screen brings you back to where you stopped.']
];
var NEWS={v:'1.4',items:[
 'A short tour for new readers. Replay it anytime from Settings.',
 'Four new reading themes: Sepia, Soft gray, Night, and High contrast.',
 'Line spacing (Snug, Normal, Roomy) and font choice (Serif or Sans).',
 'A reading progress bar at the top of each study.',
 'Keep screen awake while reading (off by default, in Settings).',
 'A Share button on each study that sends a link to it.',
 'What\u2019s new notes appear after each update.'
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
function showTour(){
  var i=0;
  function finish(){lsSet('sl.tour','1');lsSet('sl.ver',NEWS.v);closeModal()}
  function render(){
    var last=i===TOUR.length-1;
    var h='<h2 class="mt">'+esc(TOUR[i][0])+'</h2><p>'+esc(TOUR[i][1])+'</p><div class="dots" aria-hidden="true">'+
      TOUR.map(function(_,k){return '<i'+(k===i?' class="on"':'')+'></i>'}).join('')+'</div><p class="mstep">Step '+(i+1)+' of '+TOUR.length+'</p>'+
      '<div class="mbtns"><button type="button" class="wide" data-skip="1">Skip</button><button type="button" class="wide pri" data-next="1">'+(last?'Start reading':'Next')+'</button></div>';
    var o=openModal(h,finish);
    o.querySelector('[data-skip]').addEventListener('click',finish);
    var nx=o.querySelector('[data-next]');
    nx.addEventListener('click',function(){if(last)finish();else{i++;render()}});
    nx.focus();
  }
  render();
}
function showNews(){
  lsSet('sl.ver',NEWS.v);
  var h='<h2 class="mt">What\u2019s new in version '+esc(NEWS.v)+'</h2><ul class="news">'+NEWS.items.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul>'+
    '<div class="mbtns"><button type="button" class="wide pri" data-ok="1">Got it</button></div>';
  var o=openModal(h,null);
  var b=o.querySelector('[data-ok]');b.addEventListener('click',closeModal);b.focus();
}
function startup(){
  if(lsGet('sl.tour')!=='1')showTour();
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
    var h='<div class="set col"><div class="set-l">Theme</div><div class="seg segw">'+
      THEMES.map(function(x){return '<button type="button" data-t="'+x[0]+'" aria-pressed="'+(th===x[0])+'"><i class="sw" style="background:'+x[2]+';border-color:'+x[3]+'"></i>'+x[1]+'</button>'}).join('')+'</div></div>'+
      '<div class="set"><div class="set-l">Text size</div><div class="seg">'+
      '<button type="button" data-a="sm"'+(i===0?' disabled':'')+' aria-label="Smaller text">A−</button>'+
      '<span class="seg-v">'+sz+'%</span>'+
      '<button type="button" data-a="lg"'+(i===SIZES.length-1?' disabled':'')+' aria-label="Larger text">A+</button></div></div>'+
      '<div class="set col"><div class="set-l">Line spacing</div><div class="seg segw">'+seg(SPACING,getSpacing(),'lh')+'</div></div>'+
      '<div class="set col"><div class="set-l">Font</div><div class="seg segw">'+seg([['serif','Serif'],['sans','Sans']],getFont(),'font')+'</div></div>'+
      '<div class="set"><div class="set-l">Reading progress bar</div><div class="seg">'+seg([['on','On'],['off','Off']],progOn()?'on':'off','prog')+'</div></div>'+
      '<div class="set"><div class="set-l">Keep screen awake<div class="note">While a study is open</div></div>'+
      (wlSupported()?'<div class="seg">'+seg([['on','On'],['off','Off']],awakeOn()?'on':'off','awake')+'</div>':'<span class="note">Not available on this device</span>')+'</div>'+
      '<div class="set"><div class="set-l">Tour</div><button type="button" class="wide" data-a="tour">Show the tour again</button></div>'+
      '<div class="set"><div class="set-l">Latest update</div><button type="button" class="wide" data-a="news">What’s new</button></div>'+
      '<div class="set"><div class="set-l">Reading places</div><button type="button" class="wide" data-a="forget">Forget reading places</button></div>';
    h+='<div class="set"><div class="set-l">Scripture quotations</div></div>'+NOTICE;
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
        if(a==='tour'){closeSheet();showTour();return}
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
function gearBtn(){return '<button type="button" class="gear" data-gear="1" aria-label="Settings">Settings</button>'}
function wireGear(root){root.querySelectorAll('[data-gear]').forEach(function(b){b.addEventListener('click',openSettings)})}
function card(s,r,T){
  var h='<a class="card" href="#study-'+s.id+'"'+(T?' data-q="'+esc(state.q)+'"':'')+'>'+
    '<div class="t">'+esc(listTitle(s))+'</div>'+(s.subtitle?'<div class="s">'+esc(s.subtitle)+'</div>':'')+
    '<div class="d">Saved '+esc(s.saved)+(r&&r.n?' · '+r.n+(r.n===1?' match':' matches'):'')+'</div>';
  if(r)r.snips.forEach(function(x){h+='<div class="sn">'+snippet(x,T)+'</div>'});
  return h+'</a>';
}
function home(){
  currentStudy=null;ensureProg();wlSync();
  var last=lsGet('sl.last'),pos=getPos(),ls=STUDIES.filter(function(x){return x.id===last})[0],cont='';
  if(ls&&pos[last]&&pos[last].y>300){
    cont='<a class="cont" href="#study-'+ls.id+'"><span class="cont-l">Continue reading</span><span class="cont-t">'+esc(listTitle(ls))+'</span><span class="cont-p">'+pos[last].p+'% through</span></a>';
  }
  var h='<div class="home"><div class="toprow"><div class="brand">Personal study notes</div>'+gearBtn()+'</div><h1>Bible study library</h1>'+
   '<p class="lede">'+STUDIES.length+' finished studies, each shown in full.</p>'+cont+
   '<div class="search"><div class="sfield"><input id="q" type="search" inputmode="search" autocomplete="off" enterkeyhint="search" placeholder="Search title, verse, or any word" aria-label="Search the library" value="'+esc(state.q)+'">'+
   '<button type="button" id="qclear" class="qclear" aria-label="Clear search"'+(state.q?'':' hidden')+'>×</button></div>'+
   '<p class="hint">Try a verse such as 1 Peter 3:21, or a word such as leper.</p></div>'+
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
  qc.addEventListener('click',function(){state.q='';qi.value='';qc.hidden=true;renderResults();qi.focus()});
  app.querySelectorAll('.fbtn').forEach(function(b){b.addEventListener('click',function(){
    state.folder=(state.folder===b.dataset.f)?null:b.dataset.f;
    app.querySelectorAll('.fbtn').forEach(function(x){x.setAttribute('aria-pressed',String(x.dataset.f===state.folder))});
    renderResults();});});
  renderResults();
}
function renderResults(){
  var box=document.getElementById('results'),T=terms(state.q),h='';
  if(T){
    var r=search(state.q).filter(function(x){return !state.folder||x.s.folder===state.folder});
    h+='<p class="count">'+r.length+(r.length===1?' study matches':' studies match')+' “'+esc(state.q.trim())+'”</p>';
    if(!r.length) h+='<p class="empty">No study contains that. Try fewer words, or just the book and chapter.</p>';
    r.forEach(function(x){h+=card(x.s,x,T)});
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
}
function highlight(root,q){
  var T=terms(q); if(!T) return null;
  var needle=T.phrase, first=null;
  var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null), nodes=[], n;
  while(n=w.nextNode()) nodes.push(n);
  var found=nodes.some(function(x){return map1(x.nodeValue).indexOf(needle)>-1});
  var keys=found?[needle]:T.toks;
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
  closeSheet();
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
   '<div class="tools"><button type="button" data-share="1">Share this study</button>'+(many?'<button type="button" data-all="open">Open all</button><button type="button" data-all="close">Close all</button>':'')+'</div>'+
   '<div class="body">'+s.body+'</div>'+
   '<div class="foot">'+NOTICE+'<button type="button" class="back" data-back="1">'+backLabel().replace('Library','Back to library')+'</button></div>'+
   (many?'<button type="button" class="fab" data-sections="1">Sections</button>':'')+
   '</div>';
  var body=app.querySelector('.body');
  linkSeeAlso(body,s);
  if(many)foldify(body);
  app.querySelectorAll('[data-back]').forEach(function(b){b.addEventListener('click',goBack)});
  var sh=app.querySelector('[data-share]');if(sh)sh.addEventListener('click',function(){shareStudy(s,sh)});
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
    if(!moved){var m=highlight(body,q);if(m){openSec(m);setTimeout(function(){m.scrollIntoView({block:'center'})},50);moved=true}}
  }
  if(!moved){
    var p=getPos()[id];
    if(p&&p.y>0)jump(p.y);else jump(0);
  }
  ensureProg();wlSync();setTimeout(updateProg,80);
}

/* ---------- routing ---------- */
function track(h){
  var n=navStack.length;
  if(n>1&&navStack[n-2]===h)navStack.pop();
  else if(navStack[n-1]!==h)navStack.push(h);
}
function route(){
  var h=(location.hash||'').replace('#','');
  if(currentStudy)savePos(currentStudy);
  track(h||'library');
  if(h.indexOf('study-')===0){var id=h.slice(6);study(id,pendingQ);pendingQ=''}
  else{closeSheet();home();jump(0)}
}
document.addEventListener('click',function(e){
  var a=e.target.closest&&e.target.closest('a.card');
  if(a&&a.dataset.q) pendingQ=a.dataset.q;
});
window.addEventListener('hashchange',route);
route();
startup();
})();
