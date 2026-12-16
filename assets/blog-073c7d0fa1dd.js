/* 日签、预设标签与本地媒体格式。所有内容随网页离线打包。
 * 每日一言是本项目原创短句；每次进入主页时抽取，切换语言时保留同一句。 */
'use strict';
window.BlogChrome=(()=>{
 const tags=Object.freeze(['科普','分享','教程','博客','整活']);
 const mediaTypes=Object.freeze({jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',svg:'image/svg+xml',webp:'image/webp',gif:'image/gif',avif:'image/avif',wav:'audio/wav',mp3:'audio/mpeg',ogg:'audio/ogg',m4a:'audio/mp4',mp4:'video/mp4',webm:'video/webm',vtt:'text/vtt'});
 const quotes=Object.freeze([
  '给好奇心留个座。','小路也通向风景。','留白也是一句话。','把今天留一页。',
  '让笔记慢慢发芽。','先写一句真的。','走慢些，也在走。','光沿桌角进来。',
  '从一件小事写起。','给灵感一个抽屉。','窗外还有一页。','写完就去散步。',
  '挑个好问题带走。','见过的光值得记。','别急着翻到最后。','旧笔记有新路。',
  '再试一个小办法。','翻一页，透口气。','想通以前先记下。','空一行，再继续。',
  '今天适合看云。','把远方写得很近。','慢读才听见回声。','给小事一张椅子。',
  '让未完成留一晚。','把想法放在桌上。','写下你看见的。','轻轻合上这一页。',
  '细节总比想象多。','再往窗边走一点。','把问号留下来。','下一步不必很远。']);
 const english=Object.freeze([
 'Save a seat for curiosity.','Small paths lead somewhere.','Blank space says something.','Keep a page for today.',
 'Let your notes grow.','Write one true sentence.','Slow is still moving.','Light slips over the desk.',
 'Start with one small thing.','Give ideas a drawer.','A page beyond the window.','Write, then take a walk.',
 'Take a good question along.','Remember the light.','The last page can wait.','Old notes, new paths.',
 'Try a small variation.','Turn a page and breathe.','Write it before it makes sense.','Leave a line, then go on.',
 'A good day to watch clouds.','Write faraway things close.','Read slowly for the echo.','Give small things a chair.',
 'Let unfinished things rest.','Set an idea on the table.','Write what you saw.','Close the page gently.',
 'Details outnumber guesses.','Step a little closer.','Keep the question mark.','The next step can be small.']);
 const storageKey='done334.blog.lastQuote';
 let current=-1;
 function nextQuote(){
  // Prefer this tab's last line; on reload, use the last saved index.
  let last=current;
  if(last<0)try{last=Number(localStorage.getItem(storageKey)??-1)}catch(_){}
  const skip=Number.isInteger(last)&&last>=0&&last<quotes.length;
  let index=Math.floor(Math.random()*(quotes.length-(skip?1:0)));
  if(skip&&index>=last)index++;
  current=index;
  try{localStorage.setItem(storageKey,String(index))}catch(_){}
  return index;
 }
 function dailyLine(language,index=current){
  return (language==='en'?english:quotes)[index<0?nextQuote():index];
 }
 return Object.freeze({tags,mediaTypes,dailyLine,nextQuote});
})();

;
/* Classic scripts and relative URLs let the same archive run on Pages, subpaths
   and via file://. Only a small menu of per-section filenames is loaded at boot. */
'use strict';
window.Done334Parts = Object.create(null);
window.Book = (() => {
 const files={"music":"assets/player-e3d60e7e782b.js","reader":"assets/reader-f339e1f4d74c.js","katex":"assets/katex-fa140498b8cf.js","highlight":"assets/highlight-06304a5de1d3.js","equations":"assets/equations-b1814cb94de4.css"};
 const data=window.Done334Contents||{posts:[],counts:{gallery:0,music:0}},pending=new Map();
 function request(path){
  if(!path)return Promise.resolve();
  if(pending.has(path))return pending.get(path);
  const css=path.endsWith('.css');
  const task=new Promise((resolve,reject)=>{
   const el=document.createElement(css?'link':'script');
   if(css){el.rel='stylesheet';el.href=path}
   else{el.async=true;el.src=path}
   el.onload=()=>resolve();
   el.onerror=()=>{el.remove();pending.delete(path);reject(new Error('Could not read '+path))};
   document.head.append(el);
  });
  pending.set(path,task);return task;
 }
 async function read(path,empty=[]){
  if(!path)return empty;
  await request(path);
  if(!Object.hasOwn(window.Done334Parts,path)){pending.delete(path);throw new Error('Missing local data')}
  return window.Done334Parts[path];
 }
 const book={
  posts:data.posts,counts:data.counts,media:new Map(),gallery:null,music:null,
  hasText:!data.search,
  async ensureText(){
   if(book.hasText)return;
   const entries=await read(data.search);
   book.posts.forEach((p,i)=>{p.searchText=entries[i]||''});
   book.hasText=true;
  },
  async ensureMedia(kind){
   if(book[kind])return;
   const [items]=await Promise.all([read(data[kind]),kind==='music'?request(files.music):null]);
   if(kind==='music'&&!window.ListeningRoom)throw new Error('Music player unavailable');
   book[kind]=items;
  },
  async ensurePost(post){
   if(post.loaded)return;
   const [detail,aliases]=await Promise.all([
    read(post.file,{}),post.media?read(data.files):null,request(files.reader),
    post.code?request(files.highlight).catch(()=>{}):null,
    post.math?request(files.katex).catch(()=>{}):null,
    post.math?request(files.equations).catch(()=>{}):null
   ]);
   if(!book.render||typeof detail.body!=='string')throw new Error('Article unavailable');
   if(aliases&&!book.media.size)book.media=new Map(aliases);
   Object.assign(post,detail,{loaded:true});
  }
 };
 return book;
})();

;
'use strict';
(()=>{
 const $=id=>document.getElementById(id),app=$('app'),input=$('input'),dialog=$('dialog'),pop=$('popover'),pane=$('messages'),library=$('library'),text=$('transcript');
 const book=window.Book,L=window.BlogLocale,t=L.t,{tags}=window.BlogChrome,guide=[];
 const narrow=matchMedia('(max-width:760px)'),lessMotion=matchMedia('(prefers-reduced-motion: reduce)'),positions=new Map();
 const paths={
  bulb:'M9 20h6m-5 2h4M9 17c0-3-4-3.8-4-8A7 7 0 0 1 19 9c0 4.2-4 5-4 8Zm3-1v-4l-2.2-2m2.2 2 2.2-2',
  panel:'M4 4.5h16a1.7 1.7 0 0 1 1.7 1.7v11.6a1.7 1.7 0 0 1-1.7 1.7H4a1.7 1.7 0 0 1-1.7-1.7V6.2A1.7 1.7 0 0 1 4 4.5ZM9 4.5v15',
  search:'M17.5 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM15.6 15.7l5.5 5.6',
  close:'m6 6 12 12M6 18 18 6',
  up:'M12 20V4m-6.3 6.5L12 4l6.3 6.5',
  down:'m5.5 9.3 6.5 6.4 6.5-6.4',
  right:'m9 5.5 6.5 6.5L9 18.5',
  back:'M19 12H4m6-6-6 6 6 6',
  learn:'M1 8.5 12 3l11 5.5L12 14ZM5 10.5v5c3.5 4 10.5 4 14 0v-5M12 9l9 4.5V21',
  tag:'M3 5v6l9 9 8-8-9-9H5a2 2 0 0 0-2 2zm4 2h.02',
  file:'M6 2.5h8l5 5v14H5v-19Zm8 0v5h5M9 12h6m-6 4h5',
  sun:'M16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  moon:'M20.5 15a9 9 0 0 1-11-11A9 9 0 1 0 20.5 15Z',
  gear:'M9.4 3.1 10 1.9h4l.6 1.2.5 2 1.4.8 2-.5 1.4.2 2 3.4-.9 1.1-1.5 1.4v1.7l1.5 1.4.9 1.1-2 3.4-1.4.2-2-.5-1.4.8-.5 2L14 22h-4l-.6-1.4-.5-2-1.4-.8-2 .5-1.4-.2-2-3.4.9-1.1L4.5 13v-1.7L3 9.9l-.9-1.1 2-3.4 1.4-.2 2 .5 1.4-.8ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  home:'m3 10.8 9-7.6 9 7.6M5.5 9.4v10.1a1 1 0 0 0 1 1h4v-5.8h3v5.8h4a1 1 0 0 0 1-1V9.4',
  sparkles:'M12.2 3.5 13.7 8l4.5 1.6-4.5 1.5-1.5 4.5-1.5-4.5-4.5-1.5L10.7 8ZM19 13l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9ZM5 15l.7 2.2 2.3.8-2.3.8L5 21l-.8-2.2-2.2-.8 2.2-.8Z',
  bili:'M7.5 3.3 11 7m5.5-3.7L13 7M6 7h12a3 3 0 0 1 3 3v7.5a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V10a3 3 0 0 1 3-3Zm2 5v2m8-2v2',
  gallery:'M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM3 16l5-5 3 3 3.5-4L21 17M16.5 7.5h.01',
  music:'M9 18a3 2.5 0 1 1-3-2.5c1.66 0 3 1.12 3 2.5Zm0 0V6l11-3v12m0 0a3 2.5 0 1 1-3-2.5c1.66 0 3 1.12 3 2.5Z',
  github:'M12 .8a11.2 11.2 0 0 0-3.54 21.83c.56.1.76-.24.76-.54v-2.09c-3.12.68-3.78-1.32-3.78-1.32-.51-1.29-1.24-1.64-1.24-1.64-1.02-.7.08-.69.08-.69 1.13.08 1.72 1.15 1.72 1.15 1 1.71 2.62 1.22 3.25.94.1-.73.39-1.22.71-1.51-2.49-.28-5.1-1.25-5.1-5.55 0-1.23.44-2.23 1.15-3.01-.11-.28-.5-1.43.11-2.97 0 0 .94-.3 3.08 1.15A10.7 10.7 0 0 1 12 6.18c.96 0 1.91.13 2.8.38 2.14-1.45 3.08-1.15 3.08-1.15.61 1.54.23 2.69.12 2.97.71.78 1.15 1.78 1.15 3.01 0 4.31-2.62 5.26-5.12 5.54.4.35.76 1.03.76 2.08v3.08c0 .3.2.65.77.54A11.2 11.2 0 0 0 12 .8Z'
 };
 const icon=name=>'<svg class="ico i-'+name+'" viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[name]+'"'+(name==='github'?' stroke="none" fill="currentColor"':'')+'/></svg>';
 const esc=v=>String(v??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[k]);
 const btn=(action,label,inner=esc(label),cls='',value='')=>'<button type="button" data-action="'+action+'" aria-label="'+esc(label)+'" class="'+cls+'" data-value="'+esc(value)+'">'+inner+'</button>';
 const ib=(action,label,g,value='',cls='icon-btn')=>btn(action,label,icon(g),cls,value).replace('<button ','<button title="'+esc(label)+'" ');
 const item=(a,label,g,v='',desc='',cls='')=>btn(a,label,icon(g)+'<span class="label">'+esc(label)+(desc?'<small>'+esc(desc)+'</small>':'')+'</span>'+icon('right'),'menu-item '+cls,v);
 const clear=()=>{if(dialog.open)dialog.close();closePop()};
 const byId=id=>book.posts.find(p=>p.id===id);
 const labels=()=>({home:t('主页','Home'),gallery:t('画廊','Gallery'),music:t('音乐','Music'),tags:t('标签','Tags'),all:t('全部文章','All articles'),guide:t('博客导览','Blog guide')});
 const groups=()=>({pinned:t('置顶','Pinned'),recent:t('最近文章','Recent articles')});
 const allTags=()=>[...new Set([...tags,...book.posts.flatMap(p=>p.tags)])];
 const forTag=v=>book.posts.filter(p=>p.tags.includes(v));
 const searchPosts=(rows,q)=>{
  const parts=q.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  return rows.filter(p=>{const text=[p.title,p.summary,p.date,p.category,p.tags.join(' '),p.tags.map(L.tag).join(' '),p.searchText??p.body??''].join(' ').toLocaleLowerCase();return parts.every(w=>text.includes(w))});
 };
 let homeScroll=0,screen='home',post=null,filter='',fold={pinned:false,recent:false},lastFocus=null,anchor=null,toastTimer,photos=[],photo=0;
 function setLabel(b,label){b.setAttribute('aria-label',label);b.title=label}
 function toast(message){$('toast').textContent=message;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3800)}
 function applyLabels(){
  const theme=$('themeToggle'),isDark=L.theme==='dark';
  setLabel($('settingsToggle'),t('设置','Settings'));
  theme.innerHTML=icon(isDark?'sun':'moon');setLabel(theme,isDark?t('切换浅色主题','Switch to light theme'):t('切换深色主题','Switch to dark theme'));theme.setAttribute('aria-pressed',String(isDark));
  document.querySelectorAll('button[data-action=search]').forEach(b=>setLabel(b,t('搜索文章','Search articles')));
  $('sidebar').setAttribute('aria-label',t('侧栏','Sidebar'));$('modes').setAttribute('aria-label',t('页面','Pages'));
  document.querySelectorAll('[data-icon=github]').forEach(a=>setLabel(a,t('Done334 的 GitHub 主页（新标签页）',"Done334’s GitHub (new tab)")));
  document.querySelectorAll('[data-icon=bili]').forEach(a=>setLabel(a,t('Done334 的哔哩哔哩主页（新标签页）',"Done334’s Bilibili (new tab)")));
  setLabel($('shade'),t('关闭侧栏','Close sidebar'));setLabel($('openSide'),t('打开侧栏','Open sidebar'));
  setLabel(document.querySelector('#sidebar [data-action=toggleSide]'),t('关闭侧栏','Close sidebar'));
  setLabel($('send'),t('发送问题','Send question'));
  pane.setAttribute('aria-label',post?t('阅读文章','Read article'):labels().guide);
  input.setAttribute('aria-label',t('向本地博客导览提问','Ask the local blog guide'));
  input.placeholder=screen==='home'?t('这里是Done334的个人博客。我在这里写各种我想要写的东西。你想看什么？',"This is Done334’s personal blog. I write whatever I feel like here. What would you like to read?"):t('继续查找文章…','Keep exploring…');
  syncTyping();
 }
 let typedOnce=false,hintCopy='',typeFrame=0,routeMotionKey,routeMotionFrame=0;
 const hint=$('typingHint'),prompt=$('promptBox');
 function completeTyping(){
  if(typeFrame)cancelAnimationFrame(typeFrame);typeFrame=0;
  if(hint.classList.contains('typing')){
   hint.classList.remove('typing');
   hint.textContent=hintCopy;
  }
 }
 function syncTyping(){
  const on=screen==='home';
  hint.hidden=!on;prompt.classList.toggle('has-typing-hint',on);
  if(!on){completeTyping();return}
  const copy=input.placeholder;
  if(hintCopy===copy)return;
  completeTyping();hintCopy=copy;hint.textContent=copy;
  if(typedOnce||lessMotion.matches||input.value){typedOnce=true;return}
  typedOnce=true;
  const chars=Array.from(copy),fragment=document.createDocumentFragment(),units=[];
  for(const char of chars){const unit=document.createElement('span');unit.textContent=char;fragment.append(unit);units.push(unit)}
  hint.replaceChildren(fragment);
  hint.classList.add('typing');
  const step=Math.min(28,1500/units.length);let start=null,done=0;
  function frame(stamp){
   start??=stamp;const n=Math.min(units.length,1+Math.floor((stamp-start)/step));
   while(done<n)units[done++].classList.add('typed');
   typeFrame=done===units.length?0:requestAnimationFrame(frame);
   if(!typeFrame)completeTyping();
  }
  typeFrame=requestAnimationFrame(frame);
 }
 lessMotion.addEventListener('change',()=>{if(lessMotion.matches)completeTyping()});
 function animateRoute(){
  const key=screen+(post?.id||'');
  if(key===routeMotionKey)return;routeMotionKey=key;
  if(routeMotionFrame)cancelAnimationFrame(routeMotionFrame);
  const target=screen==='home'?$('entry'):screen==='guide'||screen==='post'?pane:library;
  document.querySelectorAll('.view-enter').forEach(el=>el.classList.remove('view-enter'));
  if(lessMotion.matches)return;
  routeMotionFrame=requestAnimationFrame(()=>{routeMotionFrame=0;target.classList.add('view-enter')});
 }
 let quoteIndex=-1;
 function daily(){
  const line=window.BlogChrome.dailyLine(L.language,quoteIndex);
  if($('greeting').textContent===line&&$('greeting').title)return;
  $('greeting').textContent=line;
  $('greeting').lang=t('zh-Hans','en');$('greeting').title=t('每日一言 · 原创','Daily line · original');
  $('greeting').setAttribute('aria-label',t('每日一言：','Daily line: ')+line);
 }
 function rail(){
  const nav=labels(),active=screen==='music'||screen==='gallery'?screen:'home';
  $('modes').innerHTML=['home','gallery','music'].map(id=>btn('tab',nav[id],icon(id)+'<span>'+esc(nav[id])+'</span>','',id).replace('<button ','<button title="'+esc(nav[id])+'" aria-pressed="'+(active===id)+'" ')).join('');
  $('recent').innerHTML=['pinned','recent'].map(g=>{
   const list=book.posts.filter(p=>!!p.pinned===(g==='pinned'));
   return '<div class="recent-group">'+btn('fold',groups()[g],esc(groups()[g])+icon('down'),'recent-label',g).replace('<button ','<button aria-expanded="'+!fold[g]+'" ')+
    (fold[g]?'':'<div class="recent-list">'+(list.length?list.map(p=>'<div class="recent-row '+(p===post?'active':'')+'">'+btn('article',p.title,esc(p.title),'recent-btn',p.id)+'</div>').join(''):'<p class="recent-empty">'+(g==='pinned'?t('没有置顶文章','No pinned articles'):t('还没有文章','No articles yet'))+'</p>')+'</div>')+'</div>';
  }).join('');
 }
 function drawer(open){
  app.classList.toggle('drawer',narrow.matches&&open);
  app.classList.toggle('collapsed',!narrow.matches&&!open);
  $('workspace').inert=narrow.matches&&open;
  $('openSide').setAttribute('aria-expanded',String(open));
 }
 drawer(!narrow.matches);narrow.addEventListener('change',()=>drawer(!narrow.matches));
 const closeDrawer=()=>{if(narrow.matches&&app.classList.contains('drawer'))drawer(false)};
 function autosize(){input.style.height='auto';input.style.height=input.scrollHeight+'px';$('send').disabled=!input.value.trim();app.classList.toggle('tall',!!input.value&&input.scrollHeight>Math.max(72,parseFloat(getComputedStyle(input).minHeight)||0)+2)}
 let generation=0;
 function deferredView(host,title,operation,ready){
  const token=generation;
  const status=(message,failed=false)=>'<section class="load-state" role="status"><h2>'+esc(title)+'</h2><p>'+esc(message)+'</p>'+(failed?btn('retry',t('重试','Retry'),esc(t('重试','Retry')),'button'):'')+'</section>';
  host.innerHTML=status(t('加载中…','Loading…'));
  operation.then(()=>{if(generation===token)ready()}).catch(()=>{
   if(generation===token)host.innerHTML=status(t('暂时无法加载，请重试。','Could not load this page. Please try again.'),true);
  });
 }
 function render(){
  generation++;closePop();
  const thread=screen==='guide'||screen==='post',list=!thread&&screen!=='home';
  app.dataset.screen=thread?'thread':screen;
  $('entry').hidden=list;pane.hidden=!thread;library.hidden=!list;
  $('home').hidden=thread;$('suggestions').hidden=thread;$('disclosure').hidden=screen!=='guide';
  const name=$('conversationName');
  name.hidden=!thread;
  if(screen==='guide'){
   name.innerHTML=btn('guideMenu',t('导览选项','Guide options'),'<span class="ellipsis">'+esc(labels().guide)+'</span>'+icon('down'));
  }else name.textContent=post?.title||'';
  $('suggestions').innerHTML=tags.map((tag,i)=>btn('tag',L.tag(tag),icon(['bulb','file','learn','tag','sparkles'][i])+esc(L.tag(tag)),'chip notebook-chip',tag)).join('');
  $('disclosure').textContent=t('本地博客导览 · 不连接模型，不上传输入','Local blog guide · No AI connection or uploads');
  pane.setAttribute('aria-live',post?'off':'polite');
  applyLabels();if(screen==='home')daily();rail();autosize();
  const listHome=$('homeArticles');listHome.hidden=screen!=='home';
  if(screen==='home')renderHomeArticles();
  stopMasonry();
  if(screen!=='music')releaseMusic();
  if(thread){if(post)renderPost();else renderGuide();library.replaceChildren()}
  else{ text.replaceChildren();if(screen==='tags')renderTags();else if(list)renderMedia();else library.replaceChildren()}
 }
 function go(route){clear();closeDrawer();const next='#/'+route;if(location.hash===next)readRoute();else location.hash=next}
 function readRoute(){
  if(screen==='home')homeScroll=$('workspace').scrollTop;
  if(post?.loaded)positions.set(post.id,pane.scrollTop);
  const [value,args='']=location.hash.replace(/^#\/?/,'').split('?'),[s,id='']=value.split('/');
  const params=new URLSearchParams(args),tag=params.get('tag')||'';
  post=s==='post'?byId(decode(id)):null;filter=allTags().includes(tag)?tag:'';
  screen=post?'post':s==='guide'&&guide.length?'guide':['gallery','music','tags'].includes(s)?s:'home';
  if(screen==='home')quoteIndex=window.BlogChrome.nextQuote();
  clear();closeDrawer();input.value='';
  render();library.scrollTop=0;
  if(screen==='home')$('workspace').scrollTop=homeScroll;
  if(post?.loaded)restorePost();
  animateRoute();
 }
 const decode=value=>{try{return decodeURIComponent(value)}catch(_){return ''}};
 function article(p){if(p)go('post/'+encodeURIComponent(p.id))}
 function jump(section){
  const id=decode(section),nodes=[...text.querySelectorAll('[id]')];
  (nodes.find(e=>e.id===id||e.id==='section-'+id||e.id==='section-'+book.slugify?.(id)))?.scrollIntoView({block:'start'});
 }
 function restorePost(){
  const section=new URLSearchParams(location.hash.split('?')[1]||'').get('section');
  const token=generation;
  pane.scrollTop=positions.get(post.id)||0;
  if(section)requestAnimationFrame(()=>{if(token===generation)jump(section)});
 }
 function renderPost(){
  if(!post.loaded){
   deferredView(text,post.title,book.ensurePost(post),()=>{renderPost();restorePost()});
   return;
  }
  const p=post,html=book.render(p),related=book.posts.filter(q=>q!==p&&q.tags.some(tag=>p.tags.includes(tag))).slice(0,3);
  const sourceLink=(url,label)=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">'+esc(label)+'</a>';
  const credit=p.source||p.author||p.license?'<div class="post-credit">'+(p.author?'<span>'+esc(p.author)+'</span>':'')+(p.source?sourceLink(p.source,p.sourceTitle||t('原文','Source')):'')+(p.license?(p.licenseURL?sourceLink(p.licenseURL,p.license):esc(p.license)):'')+(p.adaptation?'<small>'+esc(p.adaptation)+'</small>':'')+'</div>':'';
  text.innerHTML='<article class="md-page"><header class="post-heading"><div class="post-meta">'+(guide.length?btn('tab',t('返回导览','Back to guide'),icon('back')+t('返回导览','Back to guide'),'back-guide','guide'):'')+
   '<span>'+esc(p.category==='文章'?t('文章','Article'):p.category)+'</span>'+(p.date?'<time>'+esc(p.date)+'</time>':'')+'</div><h1>'+esc(p.title)+'</h1>'+
   (p.tags.length?'<div class="post-tags">'+p.tags.map(tag=>btn('tag',L.tag(tag),'# '+esc(L.tag(tag)),'',tag)).join('')+'</div>':'')+credit+
   (p.headings.length>1?'<details class="toc"><summary>'+t('本文目录','Contents')+'</summary>'+p.headings.map(h=>btn('jump',h.title,esc(h.title),'toc-level-'+h.depth,h.id)).join('')+'</details>':'')+
   '</header><div class="md-body">'+html+'</div>'+(related.length?'<footer class="post-end"><div class="guide-links">'+related.map(postButton).join('')+'</div></footer>':'')+'</article>';
  book.finish(text);
  text.querySelectorAll('.heading-link').forEach(a=>{a.href='#/post/'+encodeURIComponent(p.id)+'?section='+a.getAttribute('href').slice(1)});
 }
 const postButton=p=>btn('article',p.title,'<span>'+esc(p.title)+'</span>'+icon('right'),'guide-link',p.id);
 const pageButton=id=>btn(id==='all'?'browse':'tab',labels()[id],'<span>'+esc(labels()[id])+'</span>'+icon('right'),'guide-link page-link',id);
 function response(q,quote){
  const word=q.trim().replace(/^[#＃]\s*/,'').replace(/[？?。！! ]+$/,'');
  const tag=allTags().find(x=>L.originalTag(word)===x||[x,L.tag(x)].some(v=>v.toLocaleLowerCase()===word.toLocaleLowerCase()||['想看','想读','找','推荐','有哪些','看看'].some(k=>word.includes(k+v))));
  if(tag){const rows=forTag(tag);return [rows.length?t('找到了这个标签的文章。','Here are the articles with this tag.'):t('这个标签还没有文章。','No articles have this tag yet.'),rows.slice(0,4),['tags'],tag]}
  if(/画廊|图集|图片|gallery|image|photo/i.test(word))return [book.counts.gallery?t('去画廊看看吧。','Take a look at the gallery.'):t('画廊还没有图片。','There are no photos in the gallery yet.'),[],['gallery']];
  if(/音乐|音频|歌曲|录音|music|audio|song/i.test(word))return [book.counts.music?t('选一首喜欢的歌吧。','Choose a track to play.'):t('歌单还是空的。','The playlist is empty for now.'),[],['music']];
  if(/标签|目录|分类|tags|categories/i.test(word))return [t('打开标签可按主题筛选。','Open Tags to filter by topic.'),[],['tags','all']];
  if(/日签|每日一言|daily line/i.test(word))return [window.BlogChrome.dailyLine(L.language,quote),[],['all']];
  if(/帮助|怎么用|help|how to/.test(word))return [t('按标签浏览、搜索关键词，或打开画廊与音乐。','Browse by tag, search for keywords, or open Gallery and Music.'),[],['tags','gallery','music']];
  if(!book.posts.length)return [t('目前还没有发布文章。可以先浏览标签。','No articles have been published yet. You can browse the tags.'),[],['tags','all']];
  if(/有哪些文章|有什么文章|全部文章|最新|最近|what can i read|latest|all articles/i.test(word))return [t('这里是最近发布的文章。','Here are the latest articles.'),book.posts.slice(0,4),['all']];
  if(!book.hasText&&!skipText){
   waitingForText=true;return [t('正在查找相关文章…','Searching the posts…'),[],[]];
  }
  const rows=searchPosts(book.posts,word);
  return [rows.length?t('找到了相关文章。','Here are the matching articles.'):t('未找到匹配的文章。试试更短的关键词，或浏览标签。','No matches. Try a shorter search or browse the tags.'),rows.slice(0,4),rows.length?['all']:['tags']];
 }
 let waitingForText=false,skipText=false;
 function renderGuide(){
  waitingForText=false;
  text.innerHTML=guide.map(({q,quote})=>{
   const [reply,posts,pages,tag]=response(q,quote);
   return '<div class="message user"><div class="bubble">'+esc(q)+'</div></div><div class="message assistant"><div class="answer">'+esc(reply)+'</div><div class="guide-links">'+posts.map(postButton).join('')+(tag?btn('tag',L.tag(tag),esc(L.tag(tag))+icon('right'),'guide-link',tag):'')+pages.map(pageButton).join('')+'</div></div>';
  }).join('');
  pane.scrollTop=pane.scrollHeight;
  if(waitingForText){
   const token=generation;
   book.ensureText().then(()=>{if(token===generation)renderGuide()}).catch(()=>{
    if(token===generation){skipText=true;renderGuide();skipText=false;toast(t('暂时只能搜索标题、标签与摘要。','Search is currently limited to titles, tags and summaries.'))}
   });
  }
 }
 function send(){
  const q=input.value.trim();if(!q)return;
  if(quoteIndex<0)quoteIndex=window.BlogChrome.nextQuote();
  guide.push({q:q.slice(0,3600),quote:quoteIndex});if(guide.length>32)guide.shift();
  go('guide');
 }
 function renderHomeArticles(){
  // Stable sort preserves reverse chronology within each group.
  const articleRows=book.posts.slice().sort((a,b)=>Number(b.pinned)-Number(a.pinned)).map(p=>{
   const excerpt=p.summary||p.excerpt||'';
   return '<a class="home-article" href="#/post/'+encodeURIComponent(p.id)+'"><div class="home-article-main"><h3>'+esc(p.title)+'</h3>'+
    (excerpt?'<p>'+esc(excerpt)+'</p>':'')+(p.tags.length?'<div class="home-article-tags">'+p.tags.map(v=>'<span># '+esc(L.tag(v))+'</span>').join('')+'</div>':'')+
    '</div>'+((p.pinned||p.date)?'<span class="home-article-info">'+(p.pinned?'<span class="pin-label">'+t('置顶','Pinned')+'</span>':'')+
     (p.date?'<time datetime="'+esc(p.date)+'">'+esc(p.date)+'</time>':'')+'</span>':'')+'</a>';
  }).join('');
  $('homeArticles').innerHTML='<div class="home-articles-heading"><h2 id="homeArticlesTitle">'+t('最新文章','Latest articles')+'</h2></div>'+
   (articleRows?'<div class="home-article-list">'+articleRows+'</div>':'<p class="home-empty">'+t('还没有文章。','No articles yet.')+'</p>');
 }
 function renderTags(){
  const rows=filter?forTag(filter):book.posts;
  library.innerHTML='<section class="collection notebook-collection"><div class="collection-head"><h1>'+esc(labels().tags)+'</h1>'+btn('browse',labels().all,esc(labels().all),'button')+'</div>'+
   '<nav class="tag-strip" aria-label="'+t('按标签筛选','Filter by tag')+'">'+['',...allTags()].map(tag=>'<a class="filter-tag" href="#/tags'+(tag?'?tag='+encodeURIComponent(tag):'')+'"'+(filter===tag?' aria-current="page"':'')+'>'+esc(tag?L.tag(tag):t('全部','All'))+'<span>'+(tag?forTag(tag).length:book.posts.length)+'</span></a>').join('')+'</nav>'+
   '<div class="tag-results">'+(rows.length?rows.map(p=>item('article',p.title,'file',p.id,[p.date,p.summary].filter(Boolean).join(' · '))).join(''):'<p class="subtle">'+(filter?t('这个标签还没有文章。','No articles have this tag yet.'):t('还没有文章。','No articles yet.'))+'</p>')+'</div></section>';
 }
 let masonry=null,masonryFrame=0;
 function stopMasonry(){if(masonry)masonry.disconnect();masonry=null;if(masonryFrame)cancelAnimationFrame(masonryFrame);masonryFrame=0}
 function layoutMasonry(){
  const grid=$('galleryGrid');if(!grid)return;
  const apply=()=>{masonryFrame=0;const gap=14;[...grid.children].forEach(card=>{
   const rows=Math.ceil((card.getBoundingClientRect().height+gap)/4);
   if(rows>4&&card.style.gridRowEnd!=='span '+rows)card.style.gridRowEnd='span '+rows;
  })};
  apply();if(typeof ResizeObserver==='function'){masonry=new ResizeObserver(()=>{if(!masonryFrame)masonryFrame=requestAnimationFrame(apply)});[...grid.children].forEach(c=>masonry.observe(c))}
  grid.querySelectorAll('img').forEach(i=>{if(!i.complete)i.addEventListener('load',apply,{once:true})});
 }
 const releaseMusic=()=>window.ListeningRoom?.leave();
 function renderMedia(){
  if(!book[screen]){
   deferredView(library,labels()[screen],book.ensureMedia(screen),renderMedia);
   return;
  }
  if(screen==='music'){
   window.ListeningRoom.mount(library,book.music,{t,esc});
   return;
  }
  library.innerHTML='<section class="collection notebook-collection"><div class="collection-head"><h1>'+esc(labels().gallery)+'</h1></div>'+
   (book.gallery.length?'<div id="galleryGrid" class="media-grid gallery-grid">'+book.gallery.map(m=>'<figure class="gallery-item">'+
    btn('zoom',t('放大图片：','Enlarge image: ')+m.caption,'<img loading="lazy" decoding="async" alt="'+esc(m.caption)+'"'+(m.width&&m.height?' width="'+m.width+'" height="'+m.height+'"':'')+' data-original="'+esc(m.src)+'" src="'+esc(m.thumb||m.src)+'">','media-preview')+
    '<figcaption>'+esc(m.caption)+'</figcaption></figure>').join('')+'</div>':
    '<div class="media-empty">'+icon('gallery')+'<h2>'+t('还没有图片','No images yet')+'</h2></div>')+'</section>';
  layoutMasonry();
 }
 function showDialog(title,body,kind=''){
  closePop();if(!dialog.open)lastFocus=document.activeElement;
  dialog.className=kind==='photo'?'photo-open':'';
  dialog.dataset.kind=kind;
  $('settingsToggle').setAttribute('aria-expanded',String(kind==='settings'));
  $('dialogBody').innerHTML='<div class="dialog-head"><h2 id="dialogTitle">'+esc(title)+'</h2>'+ib('close',t('关闭','Close'),'close')+'</div>'+body;
  if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
 }
 function settings(focus=L.language){
  showDialog(t('设置','Settings'),'<fieldset class="language-options"><legend>'+t('界面语言','Interface language')+'</legend>'+
   [['zh','简体中文','zh-Hans'],['en','English','en']].map(([id,name,lang])=>'<button type="button" class="button language-choice" lang="'+lang+'" data-action="setLanguage" data-value="'+id+'" aria-pressed="'+(id===L.language)+'">'+name+'</button>').join('')+
   '</fieldset>','settings');
  dialog.querySelector('button[data-action="setLanguage"][data-value="'+focus+'"]')?.focus();
 }
 function setLanguage(value){
  if(!dialog.open||dialog.dataset.kind!=='settings'||!['zh','en'].includes(value))return;
  if(L.language===value)return;
  const scroller=screen==='home'?$('workspace'):post?pane:library;
  const scroll=scroller.scrollTop;
  L.setLanguage(value);
  if(screen==='music'&&window.ListeningRoom?.isMounted()){
   applyLabels();rail();window.ListeningRoom.localize();
  }else render();
  scroller.scrollTop=scroll;
  settings(value);
 }
 function search(all=false){
  closeDrawer();
  showDialog(all?labels().all:t('搜索文章','Search articles'),'<div class="search-wrap">'+icon('search')+'<input id="query" class="field" aria-label="'+t('搜索文章','Search articles')+'" placeholder="'+t('输入标题、标签或关键词…','Search titles, tags, or text…')+'"></div><div id="results" aria-live="polite"></div>','search');
  const field=$('query'),results=$('results');
  let i=0;
  let waiting=false;
  function update(){
   if(!field.isConnected)return;
   if(field.value.trim()&&!book.hasText&&!waiting){
    waiting=true;
    book.ensureText().then(()=>{waiting=false;update()}).catch(()=>{
     waiting=false;
     if(field.isConnected)toast(t('暂时只能搜索标题、标签与摘要。','Search is currently limited to titles, tags and summaries.'));
    });
   }
   const rows=searchPosts(book.posts,field.value);
   if(waiting&&!rows.length){results.innerHTML='<p class="subtle">'+t('正在搜索正文…','Searching post text…')+'</p>';return}
   i=0;results.innerHTML=rows.length?rows.map((p,j)=>item('article',p.title,'file',p.id,[p.date,p.summary].filter(Boolean).join(' · '),j===0?'selected':'')).join(''):'<p class="subtle">'+(book.posts.length?t('没有匹配的文章。','No matching articles.'):t('还没有发布文章。','No articles have been published yet.'))+'</p>'}
  field.addEventListener('input',update);field.addEventListener('keydown',e=>{
   if(e.isComposing)return;
   const rows=[...results.querySelectorAll('button')];if(!rows.length)return;
   if(e.key==='Enter'){e.preventDefault();rows[i].click()}
   if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();rows[i].classList.remove('selected');i=(i+(e.key==='ArrowDown'?1:-1)+rows.length)%rows.length;rows[i].classList.add('selected');rows[i].scrollIntoView({block:'nearest'})}
  });
  update();field.focus();
 }
 function lightbox(step){
  if(!photos.length)return;photo=(photo+step+photos.length)%photos.length;const image=photos[photo];
  const title=screen==='gallery'?labels().gallery:t('图片','Image');
  showDialog(title+' · '+(photo+1)+' / '+photos.length,'<img class="full-photo" alt="'+esc(image.alt)+'" src="'+esc(image.dataset.original||image.getAttribute('src'))+'"><div class="photo-bar">'+(photos.length>1?ib('photo',t('上一张','Previous image'),'back','-1'):'')+'<span>'+esc(image.alt)+'</span>'+(photos.length>1?ib('photo',t('下一张','Next image'),'right','1'):'')+'</div>','photo');
 }
 function closePop(){if(anchor)anchor.setAttribute('aria-expanded','false');anchor=null;pop.hidden=true}
 function menu(b,body){if(anchor===b&&!pop.hidden){closePop();return}
  anchor=b;anchor.setAttribute('aria-expanded','true');pop.innerHTML=body;pop.hidden=false;pop.style.width='235px';placePop();
 }
 function placePop(){
  if(!anchor||pop.hidden)return;if(!anchor.isConnected){closePop();return}
  const r=anchor.getBoundingClientRect(),w=pop.offsetWidth,h=pop.offsetHeight;
  pop.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left))+'px';pop.style.top=Math.max(8,Math.min(innerHeight-h-8,r.bottom+6+h>innerHeight?r.top-h-6:r.bottom+6))+'px';
 }
 function guideMenu(b){
  menu(b,item('tab',labels().home,'home','home')+item('reset',t('清空导览','Clear guide'),'back'));
 }
 async function copy(s){
  try{await navigator.clipboard.writeText(s);toast(t('已复制','Copied'))}
  catch(_){showDialog(t('复制文本','Copy text'),'<textarea class="field" readonly aria-label="'+t('待复制内容','Text to copy')+'">'+esc(s)+'</textarea>');dialog.querySelector('textarea').select()}
 }
 document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
 document.addEventListener('click',e=>{
  const a=e.target.closest('a[href]');
  if(a&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){
   const href=a.getAttribute('href');
   if(href.startsWith('#')&&!href.startsWith('#/')){e.preventDefault();jump(href.slice(1));return}
   if(href===location.hash&&href.startsWith('#/')){e.preventDefault();readRoute();return}
  }
  const b=e.target.closest('button[data-action]');if(!b)return;const action=b.dataset.action,v=b.dataset.value;
  if(pop.contains(b))closePop();
  switch(action){
   case 'toggleSide':drawer(narrow.matches?!app.classList.contains('drawer'):app.classList.contains('collapsed'));return;
   case 'closeSide':drawer(false);$('openSide').focus();return;
   case 'theme':L.toggleTheme();applyLabels();return;
   case 'settings':settings();return;
   case 'setLanguage':setLanguage(v);return;
   case 'tab':go(v==='home'?'':v);return;
   case 'tag':go('tags?tag='+encodeURIComponent(v));return;
   case 'fold':fold[v]=!fold[v];rail();$('recent').querySelector('button[data-value="'+v+'"]')?.focus();return;
   case 'article':article(byId(v));return;
   case 'guideMenu':guideMenu(b);return;
   case 'retry':render();return;
   case 'send':send();return;
   case 'reset':guide.length=0;go('');return;
   case 'search':search();return;
   case 'browse':search(true);return;
   case 'close':dialog.close();return;
   case 'jump':jump(v);return;
   case 'copyCode':copy(b.closest('.code-box').querySelector('code').textContent);return;
   case 'lightbox':case 'zoom':{const area=action==='zoom'?library:text;
    photos=[...area.querySelectorAll(action==='zoom'?'.media-preview img':'.md-zoom img')];
    photo=Math.max(0,photos.indexOf(b.querySelector('img')));lightbox(0);return}
   case 'photo':lightbox(Number(v));return;
  }
 });
 document.addEventListener('pointerdown',e=>{if(!pop.hidden&&!pop.contains(e.target)&&!anchor?.contains(e.target))closePop()},true);
 document.addEventListener('keydown',e=>{
  if(e.isComposing||e.keyCode===229)return;
  if(dialog.open){if(dialog.classList.contains('photo-open')&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();lightbox(e.key==='ArrowRight'?1:-1)}return}
  if(e.key==='Escape'){if(!pop.hidden){const b=anchor;closePop();b?.focus();return}if(app.classList.contains('drawer')){drawer(false);$('openSide').focus()}}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();search();return}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='b'){e.preventDefault();drawer(narrow.matches?!app.classList.contains('drawer'):app.classList.contains('collapsed'));return}
  if((e.ctrlKey||e.metaKey)&&e.shiftKey&&e.key.toLowerCase()==='o'){e.preventDefault();guide.length=0;go('');return}
  if(e.target===input&&e.key==='Enter'&&!e.shiftKey){e.preventDefault();send()}
 });
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
 dialog.addEventListener('close',()=>{
  if(dialog.open)return;
  dialog.className='';delete dialog.dataset.kind;$('dialogBody').replaceChildren();
  $('settingsToggle').setAttribute('aria-expanded','false');
  photos=[];if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});lastFocus=null;
 });
 input.addEventListener('input',()=>{if(input.value)completeTyping();autosize()});
 $('promptBox').addEventListener('click',e=>{if(!e.target.closest('button'))input.focus()});
 window.addEventListener('resize',()=>{placePop();autosize()});
 window.addEventListener('hashchange',readRoute);
 window.addEventListener('pageshow',e=>{
  if(e.persisted&&screen==='home'){quoteIndex=window.BlogChrome.nextQuote();daily()}
 });
 readRoute();
 if(!window.Done334Contents)toast(t('文章索引未加载，请检查网站文件是否完整。','The article list could not load. Check your site files.'));
})();
