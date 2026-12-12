(function(){

var FOLDERS=[
 {key:'Event',name:'Event Studies',note:'A specific incident, miracle, or scene'},
 {key:'Book',name:'Book Studies',note:'A book or large section as a whole'},
 {key:'Person',name:'Person Studies',note:'A person traced across Scripture'},
 {key:'Topical',name:'Topical Studies',note:'A theme traced across the Bible'}
];
var app=document.getElementById('app');
var state={folder:null,q:''};

function strip(h){var d=document.createElement('div');d.innerHTML=h;return d.textContent||''}
function norm(s){return s.toLowerCase().replace(/[‐-―−]/g,'-').replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/\s+/g,' ')}
function esc(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function listTitle(s){return s.listTitle||s.title}
STUDIES.forEach(function(s){
  s.text=strip(s.body); s.ntext=norm(s.title+' '+s.subtitle+' '+s.text); s.ntitle=norm(s.title+' '+s.subtitle);
  s.blocks=[];
  var d=document.createElement('div');d.innerHTML=s.body;
  d.querySelectorAll('p,li,blockquote,td,h2,h3,h4').forEach(function(e){var t=e.textContent.trim();if(t)s.blocks.push(t)});
});

function terms(q){
  var n=norm(q).trim(); if(!n) return null;
  var toks=n.split(' ').filter(function(t){return t.length>0});
  return {phrase:n,toks:toks};
}
function count(hay,needle){var c=0,i=0;while((i=hay.indexOf(needle,i))>-1){c++;i+=needle.length}return c}
function search(q){
  var T=terms(q); if(!T) return null;
  var res=[];
  STUDIES.forEach(function(s){
    var ph=count(s.ntext,T.phrase), all=T.toks.every(function(t){return s.ntext.indexOf(t)>-1});
    if(!ph&&!all) return;
    var tb=s.ntitle.indexOf(T.phrase)>-1?1:0;
    var snips=[], key=ph?T.phrase:T.toks[0];
    for(var i=0;i<s.blocks.length&&snips.length<3;i++){
      var nb=norm(s.blocks[i]);
      var ok=ph?nb.indexOf(T.phrase)>-1:T.toks.every(function(t){return nb.indexOf(t)>-1});
      if(ok) snips.push(s.blocks[i]);
    }
    if(!snips.length){for(var j=0;j<s.blocks.length&&snips.length<3;j++){if(norm(s.blocks[j]).indexOf(T.toks[0])>-1)snips.push(s.blocks[j])}}
    res.push({s:s,score:tb*1000+ph*10+(all?1:0),snips:snips,n:ph||0});
  });
  res.sort(function(a,b){return b.score-a.score});
  return res;
}
function snippet(txt,T){
  var n=norm(txt),k=n.indexOf(T.phrase),len=T.phrase.length;
  if(k<0){for(var i=0;i<T.toks.length;i++){k=n.indexOf(T.toks[i]);if(k>-1){len=T.toks[i].length;break}}}
  if(k<0)k=0;
  var a=Math.max(0,k-70),b=Math.min(txt.length,k+len+110);
  var pre=(a>0?'…':''),post=(b<txt.length?'…':'');
  var h=esc(txt.slice(a,k))+'<mark>'+esc(txt.slice(k,k+len))+'</mark>'+esc(txt.slice(k+len,b));
  return pre+h+post;
}
function card(s,snips,T){
  var h='<a class="card" href="#study-'+s.id+'"'+(T?' data-q="'+esc(state.q)+'"':'')+'>'+
    '<div class="t">'+esc(listTitle(s))+'</div>'+(s.subtitle?'<div class="s">'+esc(s.subtitle)+'</div>':'')+
    '<div class="d">Saved '+esc(s.saved)+'</div>';
  if(snips) snips.forEach(function(x){h+='<div class="sn">'+snippet(x,T)+'</div>'});
  return h+'</a>';
}
function home(){
  var h='<div class="home"><div class="brand">Personal study notes</div><h1>Bible study library</h1>'+
   '<p class="lede">'+STUDIES.length+' finished studies, each shown in full.</p>'+
   '<div class="search"><input id="q" type="search" inputmode="search" autocomplete="off" enterkeyhint="search" placeholder="Search title, verse, or any word" aria-label="Search the library" value="'+esc(state.q)+'">'+
   '<p class="hint">Try a verse such as 1 Peter 3:21, or a word such as leper.</p></div>'+
   '<div class="folders" role="group" aria-label="Folders">';
  FOLDERS.forEach(function(f){
    var n=STUDIES.filter(function(s){return s.folder===f.key}).length;
    h+='<button class="fbtn" type="button" data-f="'+f.key+'" aria-pressed="'+(state.folder===f.key)+'"><b>'+f.name+'</b><span>'+n+(n===1?' study':' studies')+'</span></button>';
  });
  h+='</div><div id="results"></div></div>';
  app.innerHTML=h;
  var qi=document.getElementById('q');
  qi.addEventListener('input',function(){state.q=qi.value;renderResults()});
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
    r.forEach(function(x){h+=card(x.s,x.snips,T)});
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
  var useTok=false;
  var found=nodes.some(function(x){return norm(x.nodeValue).indexOf(needle)>-1});
  var keys=found?[needle]:T.toks;
  nodes.forEach(function(node){
    var v=node.nodeValue, nv=norm(v);
    if(nv.length!==v.length){return}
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
function study(id,q){
  var s=STUDIES.filter(function(x){return x.id===id})[0];
  if(!s){home();return}
  var f=FOLDERS.filter(function(x){return x.key===s.folder})[0];
  var toc='';
  if(s.heads&&s.heads.length>2){
    toc='<details class="toc"><summary>In this study ('+s.heads.length+' sections)</summary><ol>';
    s.heads.forEach(function(t,i){toc+='<li><a href="#" data-j="'+s.id+'-s'+(i+1)+'">'+esc(t)+'</a></li>'});
    toc+='</ol></details>';
  }
  app.innerHTML='<div class="study">'+
   '<div class="nav"><a class="back" href="#library">← Library</a><span class="crumb">'+f.name+'</span></div>'+
   '<h1>'+esc(s.title)+'</h1>'+(s.subtitle?'<p class="sub">'+esc(s.subtitle)+'</p>':'')+
   '<p class="saved">Saved '+esc(s.saved)+'</p>'+toc+
   '<div class="body">'+s.body+'</div>'+
   '<div class="foot"><a class="back" href="#library">← Back to library</a></div></div>';
  window.scrollTo(0,0);
  app.querySelectorAll('[data-j]').forEach(function(a){a.addEventListener('click',function(e){
    e.preventDefault();var t=document.getElementById(a.dataset.j);if(t)t.scrollIntoView();});});
  if(q){var m=highlight(app.querySelector('.body'),q);if(m){setTimeout(function(){m.scrollIntoView({block:'center'})},50)}}
}
function route(){
  var h=(location.hash||'').replace('#','');
  if(h.indexOf('study-')===0){var id=h.slice(6);study(id,pendingQ);pendingQ=''}
  else home();
}
var pendingQ='';
document.addEventListener('click',function(e){
  var a=e.target.closest&&e.target.closest('a.card');
  if(a&&a.dataset.q) pendingQ=a.dataset.q;
});
window.addEventListener('hashchange',route);
route();
})();
