/* One local audio element. No network services, autoplay or timed preferences. */
'use strict';
window.ListeningRoom=(()=>{
 const audio=document.createElement('audio');audio.id='roomAudio';audio.preload='none';audio.hidden=true;
 const icons={play:'M8 4.7 20 12 8 19.3Z',pause:'M8 5h2.8v14H8zM14 5h2.8v14H14z',previous:'M6 5v14M19 5 8 12l11 7Z',next:'M18 5v14M5 5l11 7-11 7Z',disc:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM5.6 12A6.4 6.4 0 0 1 12 5.6M18.4 12a6.4 6.4 0 0 1-6.4 6.4'};
 const glyph=g=>'<svg class="ico room-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[g]+'"'+(g==='play'||g==='pause'?' fill="currentColor" stroke="none"':'')+'/></svg>';
 let area=null,ctx=null,tracks=[],index=-1,key='',error=false,pending=0;
 const lengths=new Map(),mounts=new WeakSet();
 const get=id=>document.getElementById(id);
 const t=(zh,en)=>ctx.t(zh,en),esc=x=>ctx.esc(x);
 const current=()=>tracks[index];
 const usable=()=>Number.isFinite(audio.duration)&&audio.duration>0;
 const time=v=>Number.isFinite(v)&&v>=0?Math.floor(v/60)+':'+String(Math.floor(v%60)).padStart(2,'0'):'—';
 const label=(b,s)=>{if(b){b.setAttribute('aria-label',s);b.title=s}};
 const trackName=(track,i)=>track?.title||t('音频 ','Audio ')+(i+1);
 function paintProgress(){
  if(!area||!current()||!get('roomSeek'))return;
  const good=usable(),clock=good?time(audio.duration):'—';
  const pos=Number.isFinite(audio.currentTime)?audio.currentTime:0;
  get('roomElapsed').textContent=time(pos);get('roomDuration').textContent=clock;
  const seek=get('roomSeek');seek.disabled=!good;seek.max=good?String(audio.duration):'1';seek.value=good?String(Math.min(pos,audio.duration)):'0';
  seek.setAttribute('aria-label',t('播放进度','Playback progress'));seek.setAttribute('aria-valuetext',t('已播放 ','Elapsed ')+time(pos)+t('，共 ',' of ')+clock);
 }
 function paint(){
  if(!area||!current()||!get('roomSeek'))return;
  const playing=!audio.paused&&!audio.ended,track=current();
  get('roomTrackName').textContent=trackName(track,index);
  const artist=get('roomArtist');artist.textContent=track.artist;artist.hidden=!track.artist;
  const cover=get('roomCover');
  if(cover.dataset.track!==key){cover.dataset.track=key;cover.innerHTML=track.cover?'<img src="'+esc(track.cover)+'" alt="">':glyph('disc')}
  paintProgress();
  const previous=get('roomPrevious'),next=get('roomNext'),play=get('roomPlay');
  previous.disabled=index===0;next.disabled=index===tracks.length-1;
  label(previous,t('上一首','Previous track'));label(next,t('下一首','Next track'));
  label(play,playing?t('暂停','Pause'):t('播放','Play'));play.innerHTML=glyph(playing?'pause':'play');
  const status=get('roomStatus');status.textContent=error?t('无法播放这段音频，可以试试其他曲目。','This audio could not be played. Try a different track.'):'';
  status.hidden=!error;audio.controls=error;audio.hidden=!error;label(audio,t('原生音频播放器','Native audio player'));
  area.querySelectorAll('.room-track').forEach(row=>{
   const ix=Number(row.dataset.index),p=tracks[ix],selected=ix===index,playRow=selected&&playing;
   row.classList.toggle('selected',selected);
   const select=row.querySelector('[data-track-select]'),action=row.querySelector('[data-track-play]');
   select.textContent=trackName(p,ix);select.setAttribute('aria-pressed',String(selected));
   row.querySelector('.room-track-length').textContent=lengths.has(p.key)?time(lengths.get(p.key)):'—';
   row.querySelector('.room-track-state').textContent=selected?(playRow?t('播放中','Playing'):t('已暂停','Paused')):'';
   label(action,(playRow?t('暂停：','Pause: '):t('播放：','Play: '))+trackName(p,ix));action.innerHTML=glyph(playRow?'pause':'play');
  });
 }
 function choose(i,play=false){
  if(i<0||i>=tracks.length)return;
  if(i!==index||key!==tracks[i].key){
   ++pending;audio.pause();index=i;key=tracks[i].key;error=false;if(audio.hasAttribute('src')){audio.removeAttribute('src');audio.load()}
  }
  paint();if(play)start();
 }
 function start(){
  if(!current()||!area)return;
  if(!audio.hasAttribute('src'))audio.src=current().src;
  if(audio.ended)try{audio.currentTime=0}catch(_){}
  const token=++pending;
  try{const work=audio.play();work?.catch(e=>{if(token!==pending||!area||e.name==='AbortError')return;error=true;paint()})}catch(_){if(token===pending){error=true;paint()}}
 }
 function toggle(){
  if(audio.paused||audio.ended)start();else{++pending;audio.pause()}
 }
 function click(e){
  if(e.currentTarget!==area)return;
  const b=e.target.closest('button');if(!b)return;
  if(b.id==='roomPlay'){toggle();return}
  if(b.id==='roomPrevious'||b.id==='roomNext'){choose(index+(b.id==='roomPrevious'?-1:1));return}
  if(b.hasAttribute('data-track-select')){choose(Number(b.dataset.trackSelect));return}
  if(b.hasAttribute('data-track-play')){const i=Number(b.dataset.trackPlay);if(i===index)toggle();else choose(i,true)}
 }
 function handleRange(e){
  if(e.currentTarget!==area||e.target.id!=='roomSeek'||!usable())return;
  try{audio.currentTime=Math.max(0,Math.min(audio.duration,Number(e.target.value)))}catch(_){}
  paintProgress();
 }
 function localize(){
  if(!area)return;
  const assign=(id,a,b)=>{const node=get(id);if(node)node.textContent=t(a,b)};
  assign('roomHeading','音乐','Music');
  assign('roomNow','正在播放','Now playing');
  assign('roomCatalog','播放列表','Playlist');
  assign('roomEmptyTitle','还没有音频','No audio yet');
  paint();
 }
 function mount(host,rows,options){
  area=host;ctx=options;
  tracks=rows;
  if(!mounts.has(host)){mounts.add(host);host.addEventListener('click',click);host.addEventListener('input',handleRange)}
  if(!tracks.length){
   area.innerHTML='<section class="collection listening-room"><div class="collection-head"><h1 id="roomHeading"></h1></div>'+
    '<div class="room-empty">'+glyph('disc')+'<div><h2 id="roomEmptyTitle"></h2></div></div></section>';
   localize();return;
  }
  area.innerHTML='<section class="collection listening-room"><div class="collection-head"><h1 id="roomHeading"></h1></div>'+
   '<section class="room-player" aria-labelledby="roomNow"><div id="roomCover" aria-hidden="true"></div><div class="room-meta"><p class="room-kicker" id="roomNow"></p><h2 id="roomTrackName"></h2><p id="roomArtist" class="room-artist"></p></div>'+
   '<div class="room-progress"><input id="roomSeek" type="range" min="0" max="1" step=".05" disabled><div class="room-times"><span id="roomElapsed"></span><span id="roomDuration"></span></div></div>'+
   '<div class="room-transport"><button type="button" id="roomPrevious">'+glyph('previous')+'</button><button type="button" id="roomPlay"></button><button type="button" id="roomNext">'+glyph('next')+'</button></div><p id="roomStatus" role="status" hidden></p></section>'+
   '<section class="room-catalog" aria-labelledby="roomCatalog"><h2 id="roomCatalog"></h2>'+
   tracks.map((m,i)=>'<div class="room-track" data-index="'+i+'"><span class="room-number" aria-hidden="true">'+String(i+1).padStart(2,'0')+'</span><div class="room-track-text">'+
    '<button type="button" data-track-select="'+i+'"></button>'+(m.artist?'<span class="room-artist">'+esc(m.artist)+'</span>':'')+'</div>'+
    '<span class="room-track-info"><span class="room-track-state"></span><span class="room-track-length">—</span></span><button type="button" class="room-track-play" data-track-play="'+i+'"></button></div>').join('')+'</section></section>';
  get('roomStatus').after(audio);
  const same=tracks.findIndex(m=>m.key===key);index=same;
  choose(same<0?0:same);
  localize();
 }
 function leave(){
  if(!area)return;
  ++pending;audio.pause();area=null;
 }
 audio.addEventListener('timeupdate',paintProgress);
 for(const event of ['play','pause','loadedmetadata','durationchange','ended','emptied','error']){
  audio.addEventListener(event,()=>{
   if(!current()||!area)return;
   if((event==='loadedmetadata'||event==='durationchange')&&usable())lengths.set(key,audio.duration);
   if(event==='error')error=true;
   paint();
  });
 }
 return {mount,leave,localize,isMounted:()=>!!area};
})();
