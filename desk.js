'use strict';
const $=id=>document.getElementById(id), app=$('app'), dlg=$('dialog');
const api='https://cuuvzdndtowqmgsuhxak.supabase.co/rest/v1/rpc/desk_board', apikey='sb_publishable_XWydwfzczZOd73_QAZpV7g_Kvb-6Mke';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const brand='<div class="brand"><div class="logo">A</div>AXIOM<span>Desk</span></div>';
const hex=a=>Array.from(new Uint8Array(a),v=>v.toString(16).padStart(2,'0')).join('');
const random=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const keyName='axiomDeskTeacherV1', url=location.origin+location.pathname;
let k='',data,selected,archived=false,room=null,timer;
const params=new URLSearchParams(location.hash.slice(1));
let guest=params.has('join'), invite=params.get('join'), studentToken=params.get('access');
if(guest){history.replaceState(null,'',url+'#join='+encodeURIComponent(invite));try{if(validInvite())sessionStorage.setItem('p:'+invite,studentToken)}catch{}}
function validInvite(){return /^[a-f0-9-]{36}$/.test(invite)&&/^[a-f0-9]{64}$/.test(studentToken)}
const valid=s=>/^[a-f0-9]{64}$/.test(s);
const toast=s=>{let el=$('toast');el.textContent=s;el.hidden=false;clearTimeout(timer);timer=setTimeout(()=>el.hidden=true,3200)};
const messages={denied:'Доступ закрыт. Проверьте ключ или попросите новую ссылку.',quota:'Достигнут лимит. Для большой доски начните новую страницу.',invalid:'Проверьте размер и формат данных.',readonly:'Преподаватель включил просмотр.',protected:'Этот объект принадлежит преподавателю.'};
async function call(op,p={},key=k){
 const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),28000);
 try{
  const res=await fetch(api,{method:'POST',headers:{apikey,'content-type':'application/json'},body:JSON.stringify({k:key,op,p}),signal:ctrl.signal,cache:'no-store'});
  const j=await res.json();
  if(!res.ok){let e=new Error(messages[j.message]||'Сервер не принял запрос ('+res.status+'). Повторите ещё раз.');e.code=j.message;throw e}
  return j
 }catch(e){if(e.code&&typeof e.code==='string')throw e;throw new Error('Нет связи. Проверьте интернет и повторите.')}finally{clearTimeout(timeout)}
}
function err(e){if(dlg.open)$('error').textContent=e.message;else if($('loginErr'))$('loginErr').textContent=e.message;else toast(e.message)}
function on(id,fn){let el=$(id);if(!el)return;el.onclick=async e=>{try{el.disabled=true;await fn(e)}catch(ex){err(ex)}finally{el.disabled=false}}}
function button(id,title,css=''){return '<button type="button" class="'+css+'" id="'+id+'">'+title+'</button>'}
function field(id,label,value='',max=60,type='text'){
 return '<label for="'+id+'">'+label+'</label>'+(type==='area'?'<textarea id="'+id+'" maxlength="'+max+'">'+esc(value)+'</textarea>':'<input id="'+id+'" type="'+type+'" maxlength="'+max+'" value="'+esc(value)+'">')
}
function modal(title,body,save,ok='Сохранить'){
 if(dlg.open)dlg.close();
 dlg.innerHTML='<div class="split"><h2>'+esc(title)+'</h2>'+button('close','✕','ghost')+'</div><form>'+body+'<div class="error" role="alert" id="error"></div>'+(save?'<div class="row"><button id="submit" class="primary wide">'+ok+'</button></div>':'')+'</form>';
 on('close',()=>dlg.close());dlg.querySelector('form').onsubmit=async e=>{e.preventDefault();if(!save||$('submit').disabled)return;let btn=$('submit');btn.disabled=true;try{await save()}catch(ex){err(ex)}finally{btn.disabled=false}};dlg.showModal()
}
function required(id){let s=$(id).value.trim();if(!s)throw Error('Заполните поле.');return s}
async function copy(id){let el=$(id);el.select();try{await navigator.clipboard.writeText(el.value);$('error').style.color='#137153';$('error').textContent='Скопировано'}catch{$('error').textContent='Выделено. Выберите «Копировать».'}}
const art='<svg class="art" viewBox="0 0 450 435" aria-hidden="true"><defs><pattern id="grid" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0V22" fill="none" stroke="#d3deef"/></pattern></defs><rect width="450" height="435" fill="#eaf1ff"/><rect width="450" height="435" fill="url(#grid)"/><g stroke-linejoin="round" stroke-width="4"><path d="M63 253L171 65 288 253Z" fill="#ffffffb0" stroke="#243754"/><path d="M171 65V253" stroke="#e04643" stroke-dasharray="7 7"/><path d="M171 235h18v18" stroke="#e04643" fill="none"/><path d="M95 253A32 32 0 0 0 79 225" stroke="#2965dc" fill="none"/><path d="M329 158l-53-31V67l53-30 53 30v60Z" stroke="#285bd9" fill="#bfdbff"/><circle cx="352" cy="329" r="64" stroke="#cd3337" fill="#ffdad5"/><path d="M352 329l45-45" stroke="#cd3337"/><circle cx="352" cy="329" r="4" fill="#cd3337"/></g><g font-family="Georgia,serif" font-size="24" font-style="italic" fill="#233859"><text x="40" y="273">A</text><text x="162" y="51">B</text><text x="286" y="273">C</text><text x="145" y="181" fill="#cd3337">h</text><text x="100" y="236" fill="#215bd6">α</text><text x="359" y="298">r</text></g><g transform="rotate(-6 140 340)"><rect x="38" y="303" width="196" height="76" rx="14" fill="#fff"/><text x="63" y="352" font-family="Georgia" font-style="italic" font-size="32" fill="#203653">S = ½ a · h</text></g></svg>';
function start(msg=''){
 app.innerHTML='<header class="top">'+brand+'<span class="tag" id="health" role="status">Проверяем связь…</span></header><div class="start"><div>'+art+'</div><section class="panel stack"><div class="over">Для преподавателя</div><h1>Ваш кабинет</h1><p>Ученики, доски и домашние задания в одном месте. Для урока отправьте ученику ссылку на его доску.</p>'+button('new','Создать кабинет','primary wide')+button('enter','Войти по ключу','wide')+button('demo','Попробовать доску без входа →','ghost')+'<div id="loginErr" class="error">'+esc(msg)+'</div><small>Если вы ученик, откройте ссылку от преподавателя.</small></section></div>';
 const health=$('health');
 call('check',{},null).then(v=>{if(!v.online)throw Error();health.className='tag green';health.textContent='● Сервер доступен'}).catch(()=>{health.className='tag warn';health.textContent='Нет связи · пробная доска доступна'});
 on('new',()=>{modal('Новый кабинет',field('name','Как назвать кабинет?','Мои занятия')+'<p class="hint">Для входа вы получите личный ключ. Сохраните его в надёжном месте.</p>',async()=>{
  let title=required('name'),secret=random();await call('create',{title},secret);k=secret;remember();dlg.close();showKey();await home()
 },'Создать и получить ключ')});
 on('enter',()=>modal('Вход по ключу',field('secret','Личный ключ преподавателя','',90,'password'),async()=>{
  let key=required('secret');if(!valid(key))throw Error('Нужен ключ из 64 символов.');let d=await call('list',{},key);k=key;remember();dlg.close();renderHome(d)
 },'Войти'));
 on('demo',()=>openBoard({id:'demo',title:'Пробная доска'},true))
}
function remember(){try{localStorage.setItem(keyName,k)}catch{toast('Браузер не запомнил ключ. Сохраните его отдельно.')}}
function showKey(){
 modal('Личный ключ', '<p>Сохраните его в менеджере паролей. Он открывает весь кабинет на любом устройстве. Ученикам передавайте только ссылку с доски.</p>'+field('copy','Ключ преподавателя',k,64,'area')+button('copyBtn','Скопировать ключ','wide primary')+'<p class="hint">На этом устройстве вход сохранён до выхода или очистки данных браузера. Без ключа восстановить вход нельзя.</p><div class="row">'+button('rotateKey','Заменить ключ','tiny warn')+'</div>');
 $('copy').readOnly=true;$('copy').className='secret';on('copyBtn',()=>copy('copy'));
 on('rotateKey',async()=>{if(!confirm('Старый ключ и все ссылки учеников перестанут работать. Заменить?'))return;let next=random();await call('key',{next});k=next;remember();showKey();await home()})
}
async function home(){renderHome(await call('list'))}
function renderHome(d){
 data=d;let pupils=d.pupils.filter(x=>x.archived===archived),u=pupils.find(x=>x.id===selected)||pupils[0];selected=u?.id;
 let sheets=d.sheets.filter(x=>x.pupil===selected);
 app.innerHTML='<header class="top">'+brand+'<div class="row">'+button('key','Мой ключ')+button('logout','Выйти','ghost')+'</div></header><div class="wrap"><div class="split"><div><div class="over">Кабинет преподавателя</div><h1>'+esc(d.title)+'</h1></div>'+button('add','＋ Добавить ученика','primary')+'</div><div class="spacer"></div><div class="workspace"><aside class="panel roster"><div class="split"><h3>'+(archived?'Архив':'Ученики')+' · '+pupils.length+'</h3>'+button('archive',archived?'К списку':'Архив','tiny ghost')+'</div><input id="find" placeholder="Поиск по имени" aria-label="Поиск по имени"><div class="people" id="people"></div></aside><div class="stack" id="details"></div></div></div>';
 on('key',showKey);on('logout',()=>{if(confirm('Ключ сохранён у вас отдельно? Он понадобится для входа.')){localStorage.removeItem(keyName);k='';data=null;selected=null;start()}});
 on('archive',()=>{archived=!archived;renderHome(d)});on('add',()=>editPupil());
 function roster(){
  let list=pupils.filter(x=>x.title.toLowerCase().includes($('find').value.toLowerCase()));
  $('people').innerHTML=list.map((x,i)=>'<button class="person '+(x.id===selected?'active':'')+'" id="p'+i+'"><span class="avatar">'+esc(x.title.slice(0,1).toUpperCase())+'</span><span class="grow">'+esc(x.title)+'<br><small>'+esc(x.info||'Занятия')+'</small></span></button>').join('')||'<p class="hint">Нет учеников</p>';
  list.forEach((x,i)=>on('p'+i,()=>{selected=x.id;renderHome(d)}))
 }
 roster();$('find').oninput=roster;
 if(!u){$('details').innerHTML='<div class="panel stack empty"><h2>'+(archived?'Архив пуст':'Добавьте первого ученика')+'</h2>'+(archived?'':'<p>Достаточно псевдонима. Первая доска появится автоматически.</p>'+button('first','＋ Добавить','primary'))+'</div>';on('first',()=>editPupil());return}
 $('details').innerHTML='<section class="panel stack"><div class="split"><div><h2>'+esc(u.title)+'</h2><p>'+esc(u.info)+'</p></div><div class="row compact">'+button('edit','Карточка')+button('hide',archived?'Вернуть':'В архив','ghost')+'</div></div>'+(u.lesson?'<p>Ближайшее занятие · '+esc(u.lesson.replace('T',' '))+'</p>':'')+(u.note?'<div><div class="over">Только для вас</div><div class="note">'+esc(u.note)+'</div></div>':'')+'</section>'+(archived?'':'<div class="split"><h2>Доски · '+sheets.length+'</h2>'+button('plus','＋ Новая доска')+'</div><div class="tile">'+sheets.map((s,i)=>'<div class="box"><button id="open'+i+'"><span class="primary" style="border-radius:11px;padding:11px 20px">Открыть доску ↗</span></button><div class="pad stack"><div><h3>'+esc(s.title)+'</h3><small>'+new Date(s.updated).toLocaleDateString('ru')+' · '+(s.access==='off'?'Только вы':s.access==='edit'?'Можно рисовать':'Просмотр')+'</small></div>'+(s.homework?'<p class="note">ДЗ · '+esc(s.homework)+'</p>':'')+'<div class="row compact">'+button('invite'+i,'Ссылка')+button('edit'+i,'Тема и ДЗ')+'</div></div></div>').join('')+'</div>');
 on('edit',()=>editPupil(u));on('hide',async()=>{if(!archived&&!confirm('Перенести в архив и отключить ссылки на доски?'))return;await call('archive',{pupil:u.id});archived=false;await home()});on('plus',()=>editSheet());
 sheets.forEach((s,i)=>{on('open'+i,()=>openBoard(s));on('invite'+i,()=>sharing(s));on('edit'+i,()=>editSheet(s))})
}
function editPupil(u={}){
 modal(u.id?'Карточка ученика':'Новый ученик',field('name','Имя или псевдоним',u.title)+'<small>Используйте псевдоним без фамилии и контактов.</small>'+field('info','Класс и предмет',u.info,100)+field('lesson','Ближайшее занятие',u.lesson,30,'datetime-local')+field('note','Личные заметки',u.note,2000,'area'),async()=>{
  let res=await call('pupil',{pupil:u.id,title:required('name'),info:$('info').value,lesson:$('lesson').value,note:$('note').value});selected=res.pupil;archived=false;dlg.close();await home()
 })
}
function editSheet(s={}){
 modal(s.id?'Тема и задание':'Новая доска',field('title','Тема занятия',s.title,80)+(s.id?field('hw','Задание для ученика',s.homework,2000,'area'):''),async()=>{
  let title=required('title'),homework=$('hw')?.value||'';
  await call(s.id?'rename':'sheet',{pupil:selected,board:s.id,title,homework});Object.assign(s,{title,homework});dlg.close();if(room)$('topic').textContent=title;else await home()
 })
}
async function sharing(s){
 const enc=new TextEncoder(),key=await crypto.subtle.importKey('raw',enc.encode(k),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const secret=hex(await crypto.subtle.sign('HMAC',key,enc.encode(s.id+'.'+s.salt)));
 const link=url+'#join='+s.id+'&access='+secret;
 modal('Доступ ученика','<p>'+esc(s.title)+'</p><p class="hint">Каждый, у кого есть ссылка, получит доступ к этой доске. Отправьте её ученику лично.</p><div class="row">'+button('view','Просмотр',s.access==='view'?'active':'')+button('allow','Рисовать вместе',s.access==='edit'?'active':'')+'</div>'+(s.access==='off'?'<p>Ссылка отключена. Выберите режим доступа.</p>':field('link','Ссылка для ученика',link,250,'area')+button('copyBtn','Скопировать ссылку','primary wide')+'<div class="row">'+button('stop','Отключить ссылку','warn tiny')+'</div>'));
 if($('link')){$('link').readOnly=true;$('link').className='secret'}
 on('copyBtn',()=>copy('link'));
 async function mode(m){let p={board:s.id,pupil:s.pupil,mode:m,salt:s.salt,secret};await call(m==='off'?'rotate':'share',p);let updated=await call('list');Object.assign(s,updated.sheets.find(x=>x.id===s.id));if(!room)renderHome(updated);await sharing(s)}
 on('view',()=>mode('view'));on('allow',()=>mode('edit'));on('stop',()=>mode('off'))
}

const shapes={
 triangle:['Треугольник','M50 0L100 100H0Z'],right:['Прямоугольный','M0 0L100 100H0Z'],
 rect:['Прямоугольник','M0 0H100V100H0Z'],square:['Квадрат','M0 0H100V100H0Z'],
 diamond:['Ромб','M50 0L100 50 50 100 0 50Z'],trapezoid:['Трапеция','M24 0H76L100 100H0Z'],
 parallelogram:['Параллелограмм','M26 0L100 0 74 100 0 100Z'],
 pentagon:['Пятиугольник','M50 0L100 38 81 100 19 100 0 38Z'],
 hexagon:['Шестиугольник','M25 0H75L100 50 75 100H25L0 50Z'],
 octagon:['Восьмиугольник','M29 0H71L100 29V71L71 100H29L0 71V29Z'],
 circle:['Окружность','M0 50A50 50 0 1 0 100 50A50 50 0 1 0 0 50Z'],
 ellipse:['Эллипс','M0 50A50 50 0 1 0 100 50A50 50 0 1 0 0 50Z'],
 angle:['Угол','M100 0L0 100H100M25 100A25 25 0 0 0 18 82'],
 cube:['Куб','M0 26H74V100H0ZM0 26L26 0H100V74L74 100M74 26L100 0M26 0V74L0 100M26 74H100'],
 parallelepiped:['Параллелепипед','M0 29H80V100H0ZM0 29L20 0H100V71L80 100M80 29L100 0','M0 100L20 71H100M20 71V0'],
 pyramid:['Пирамида','M50 0L0 100H73L100 73 50 0 73 100M0 100L25 73H100M25 73L50 0'],
 line:['Отрезок','M0 0L100 100'],arrow:['Стрелка','M0 0L100 100M65 100H100V65']
};
const types=new Set([...Object.keys(shapes),'pen','marker','text','image','fraction','root','graph']);
const colors=['#1b2b45','#d53543','#275fda','#13865f','#9634c2','#f09719'];
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function clean(o){
 if(!o||!types.has(o.type))return null;
 let z={type:o.type,color:/^#[0-9a-f]{6}$/i.test(o.color)?o.color:colors[0],width:clamp(+o.width||3,0.5,50)};
 for(let a of ['x','y','w','h'])z[a]=clamp(Number(o[a])||0,-1e7,1e7);
 if(['pen','marker'].includes(z.type)){
  if(!Array.isArray(o.points)||!o.points.length||o.points.length>16000)return null;
  z.points=o.points.map(p=>({x:clamp(+p?.x||0,-1e7,1e7),y:clamp(+p?.y||0,-1e7,1e7)}))
 }
 if(z.type==='image'){if(typeof o.src!=='string'||!/^data:image\/(jpeg|png|webp);base64,/.test(o.src)||o.src.length>680000)return null;z.src=o.src;z.fixed=o.fixed===true}
 for(let a of ['text','bottom'])z[a]=String(o[a]??'').slice(0,1200);
 return z
}
function bounds(o){
 if(o.points){let l=Infinity,r=-Infinity,t=l,b=r;for(let p of o.points){l=Math.min(l,p.x);r=Math.max(r,p.x);t=Math.min(t,p.y);b=Math.max(b,p.y)}return [l,t,r,b]}
 return [Math.min(o.x,o.x+o.w),Math.min(o.y,o.y+o.h),Math.max(o.x,o.x+o.w),Math.max(o.y,o.y+o.h)]
}
function render(c,o,images,draw){
 c.save();c.lineWidth=o.width;c.strokeStyle=c.fillStyle=o.color;c.lineCap='round';c.lineJoin='round';
 let {x,y,w,h,type:t}=o;
 if(t==='arrow'){let a=Math.atan2(h,w),l=Math.min(22,Math.hypot(w,h)*.3);c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y+h);for(let f of [-.5,.5]){c.moveTo(x+w,y+h);c.lineTo(x+w-l*Math.cos(a+f),y+h-l*Math.sin(a+f))}c.stroke()
 }else if(o.points){
  c.globalAlpha=t==='marker'?.32:1;c.beginPath();c.moveTo(o.points[0].x,o.points[0].y);for(let p of o.points)c.lineTo(p.x,p.y);
  if(o.points.length===1)c.lineTo(o.points[0].x+.01,o.points[0].y);c.stroke()
 }else if(Object.hasOwn(shapes,t)){
  let [,visible,hidden]=shapes[t],matrix=new DOMMatrix([w/100,0,0,h/100,x,y]);
  function edges(d){let path=new Path2D();path.addPath(new Path2D(d),matrix);c.stroke(path)}
  edges(visible);
  if(hidden){
   const dash=Math.max(o.width*1.5,Math.min(8,Math.min(Math.abs(w),Math.abs(h))*.055));
   c.setLineDash([dash,dash]);edges(hidden)
  }
 }else if(t==='image'){
  let im=images.get(o.src);
  if(!im){im=new Image();im.onload=draw;im.src=o.src;images.set(o.src,im)}
  if(im.naturalWidth)c.drawImage(im,x,y,w,h)
 }else if(t==='graph'){
  c.translate(x+w/2,y+h/2);c.scale(w/400,h/300);c.beginPath();c.rect(-200,-150,400,300);c.clip();c.lineWidth=1;
  for(let i=-6;i<=6;i++){c.strokeStyle=i?'#cfdaed':'#31435c';c.beginPath();c.moveTo(i*30,-150);c.lineTo(i*30,150);c.moveTo(-200,i*30);c.lineTo(200,i*30);c.stroke()}
  c.font='14px sans-serif';c.fillText('x',185,-7);c.fillText('y',6,-136);c.fillText('1',26,17);c.fillText('1',-13,-26);
  c.beginPath();c.strokeStyle=o.color;c.lineWidth=2.6;
  for(let i=-200;i<=200;i++){let a=i/30;if(o.text==='1/x'&&i===0)continue;let f=o.text==='x²'?a*a:o.text==='sin x'?Math.sin(a):o.text==='1/x'?1/a:a;if(i===1&&o.text==='1/x')c.moveTo(i,-30*f);else c.lineTo(i,-30*f)}
  c.stroke();c.fillText('y = '+o.text,-190,-126)
 }else{
  c.translate(x,y);let lines=o.text.split('\n'),size=Math.abs(h)/(t==='fraction'?2.6:1.28*lines.length);
  c.font=size+'px '+(t==='text'?'Arial':'Georgia');c.textBaseline='top';
  if(t==='fraction'){c.textAlign='center';c.fillText(o.text,w/2,0,w);c.fillText(o.bottom,w/2,h*.55,w);c.fillRect(0,h/2,w,size*.065)}
  else{if(t==='root')c.fillRect(size*.62,0,w-size*.62,size*.055);lines.forEach((s,i)=>c.fillText((t==='root'?'√':'')+s,0,i*size*1.28,Math.max(1,w)))}
 }
 c.restore()
}
const icons={pen:'M4 20l5-1L21 7l-4-4L5 15Z M14 6l4 4',select:'M5 3l15 10-7 1-4 7Z',pan:'M7 12V6a1.5 1.5 0 0 1 3 0v5-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v8q-1 6-7 6t-9-9q0-3 4 1Z',shapes:'M8 3l7 12H1ZM13 10h9v11H11v-6',erase:'M3 14L14 3l7 7-11 11H9ZM8 9l7 7M10 21h11',marker:'M3 21h8M5 17l3-4 4 4-4 3ZM7 12l9-10 6 6-9 10Z'};
const icon=id=>icons[id]?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.8"><path d="'+icons[id]+'"/></svg>':'';
// Read drag and clipboard data synchronously during the browser event.
const imageType=t=>/^image\/(?!svg|x-icon)/i.test(t||'');
const imageFile=f=>imageType(f.type)||(!f.type&&/\.(png|jpe?g|gif|webp|avif|bmp|heic|heif|tiff?)$/i.test(f.name||''));
function attachments(dt){
 const files=Array.from(dt.files||[]);
 if(!files.length)for(const item of Array.from(dt.items||[])){
  if(item.kind==='file'){let f=item.getAsFile();if(f)files.push(f)}
 }
 if(files.length)return {files};
 const html=dt.getData?.('text/html')||'';
 // Never load arbitrary pasted URLs. Embedded PNG/JPEG/WebP data is decoded locally.
 if(html&&html.length<28000000){
  const found=html.match(/<img\b[^>]*?\s+src=["'](data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=]+)["']/i);
  if(found)try{
   let raw=atob(found[1].split(',')[1]),bytes=new Uint8Array(raw.length);
   for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
   return {files:[new Blob([bytes],{type:found[1].slice(5,found[1].indexOf(';'))})]}
  }catch{}
 }
 return {files:[],text:dt.getData?.('text/plain')||'',link:/<img\b/i.test(html)||!!dt.getData?.('text/uri-list')}
}
async function decodePhoto(file){
 if(!imageFile(file))throw Error('Нужна картинка. Из PDF можно скопировать снимок нужной области.');
 if(file.size>20000000)throw Error('Выберите картинку до 20 МБ.');
 if(typeof createImageBitmap==='function'){
  try{return await createImageBitmap(file)}catch{}
 }
 let u=URL.createObjectURL(file);
 try{let im=new Image();im.src=u;await im.decode();return im}
 catch{throw Error('Не удалось открыть изображение. Попробуйте PNG, JPEG или скриншот.')}
 finally{URL.revokeObjectURL(u)}
}
function compressPhoto(img,x=0,y=0,iw=img.width,ih=img.height){
 if(!(iw>0&&ih>0))throw Error('Не удалось определить размер.');
 const tmp=document.createElement('canvas'),g=tmp.getContext('2d');
 let ratio=Math.min(1,2100/Math.max(iw,ih)),src;
 for(let step=0;step<12;step++){
  tmp.width=Math.max(1,Math.round(iw*ratio));tmp.height=Math.max(1,Math.round(ih*ratio));
  g.imageSmoothingQuality='high';
  g.drawImage(img,x,y,iw,ih,0,0,tmp.width,tmp.height);
  // Lossless for worksheets and glyphs, then WebP or JPEG for photographs.
  if(!step){
   src=tmp.toDataURL('image/png');
   if(src.length<300000&&src.startsWith('data:image/png;'))break
  }
  src=tmp.toDataURL('image/webp',.9);
  if(!src.startsWith('data:image/webp;')){
   g.globalCompositeOperation='destination-over';g.fillStyle='white';g.fillRect(0,0,tmp.width,tmp.height);
   src=tmp.toDataURL('image/jpeg',.9)
  }
  if(src.length<=605000&&src.startsWith('data:image/'))break;
  ratio*=.78
 }
 if(!src?.startsWith('data:image/')||src.length>605000)throw Error('Изображение слишком велико. Попробуйте вырезать нужную часть.');
 return {src,w:tmp.width,h:tmp.height}
}
function gridPhotos(list,point,w,h,z){
 const cols=Math.min(list.length,Math.max(1,Math.ceil(Math.sqrt(list.length*(w>h?1:.6))))),rows=Math.ceil(list.length/cols);
 const gap=14/z,cw=Math.max(60,Math.min(720,(w*.88-14*(cols-1))/cols))/z,ch=Math.max(50,(h*.72-14*(rows-1))/rows)/z;
 return list.map((a,i)=>{
  let f=Math.min(cw/a.w,ch/a.h,Math.max(1,190/Math.max(a.w,a.h))/z);
  let width=a.w*f,height=a.h*f;
  return {type:'image',src:a.src,w:width,h:height,width:1,color:'#1b2b45',
   x:point.x+(i%cols-(cols-1)/2)*(cw+gap)-width/2,
   y:point.y+(Math.floor(i/cols)-(rows-1)/2)*(ch+gap)-height/2}
 })
}
// Teacher-only, explicit saves. Never copy a student's uploads into a shared gallery.
async function materialStore(owner,work,write=false){
 if(!window.indexedDB)throw Error('Браузер не разрешает локальное хранение.');
 const scope=hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('AXIOM materials/'+owner)));
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('axiom.desk.materials',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('pictures',{keyPath:'id'}).createIndex('scope','scope');
  req.onerror=()=>reject(Error('Не удалось открыть материалы в этом браузере.'));
  req.onsuccess=()=>{
   const db=req.result,tx=db.transaction('pictures',write?'readwrite':'readonly');
   const result=work(tx.objectStore('pictures'),scope);
   tx.oncomplete=()=>{db.close();resolve(result.result)};
   tx.onabort=()=>{db.close();reject(Error('Проверьте свободное место в браузере.'))}
  }
 })
}


async function openBoard(s,demo=false){
 const r=room={s,demo,active:true},teacher=!guest;
 let mode=teacher?'teacher':'view',rev=0,grid='grid',z=1,tx=0,ty=0,w=1,h=1,tool='pen',color=colors[0],width=3,focus,initial=true,busy=false,
 drag=null,sel=null,frame,seq=0,pinch=null,space=false,history=[],redo=[],pending=new Map(),items=new Map(),images=new Map(),pointers=new Map();
 let sheetId=s.id,saveId='pending:'+sheetId+':'+(teacher?'owner':'guest'),demoId='axiomBoardTest';
 const live=()=>room===r&&r.active;
 app.innerHTML='<div class="board"><header class="top">'+button('back',guest?'Закрыть':'‹ Назад','ghost')+'<div class="grow"><b id="topic">'+esc(s.title)+'</b><small id="state" role="status">Загрузка…</small></div><div class="row">'+(demo?'<span class="tag">На устройстве</span>':teacher?button('focus','Показать ученику','hideSm')+button('share','Подключить','primary'):button('hw','Задание'))+button('more','Меню')+'</div></header><div id="view" class="view" hidden>Только просмотр · Можно двигаться по доске</div><div id="tools" class="tools">'+Object.entries({pen:'Перо',shapes:'Фигуры',paste:'＋ Вставить',erase:'Ластик',select:'Выбор',pan:'Рука',text:'Текст',math:'√ Формулы',marker:'Маркер',image:'Фото',...(teacher?{shelfBtn:'★ Материалы'}:{})}).map(([id,t])=>button(id,icon(id)+t)).join('')+'</div><div class="palette" id="palette">'+button('undo','↶','ghost')+button('redo','↷','ghost')+'<div class="splitter"></div>'+colors.map((v,i)=>'<button aria-label="'+v+'" id="c'+i+'" class="swatch" style="background:'+v+'"></button>').join('')+'<input type="color" aria-label="Свой цвет" id="color"><select id="size" aria-label="Толщина">'+[1,2,3,5,8,12].map(i=>'<option>'+i+' px</option>').join('')+'</select><div class="splitter"></div><small id="guide" style="white-space:nowrap"></small></div><div class="canvas" id="canvasArea"><canvas id="cv"></canvas><div id="dropHint" hidden>Отпустите, чтобы добавить на доску</div><div role="status" id="loadingPhoto" hidden></div><div class="float">'+button('minus','−')+button('zoom','100%')+button('plus','＋')+button('fit','Вся доска')+'<select id="grid" aria-label="Фон"><option value="grid">Клетка</option><option value="dots">Точки</option><option value="white">Лист</option><option value="black">Тёмный</option></select></div><div id="selection" class="float right" hidden>'+button('fix','Закрепить')+button('crop','Обрезать')+(teacher?button('favorite','★ Сохранить'):'')+button('spot','Крупнее')+button('sm','−')+button('lg','＋')+button('dup','Копия')+button('del','Удалить','warn')+'</div></div></div><input hidden type="file" id="photo" multiple accept="image/*"><input hidden type="file" id="json" accept=".json">';
 const cv=$('cv'),c=cv.getContext('2d'),status=(str,warn=false)=>{if(live()){$('state').textContent=str;$('state').className=warn?'warn':''}};
 const entry=(id,v)=>({id,v}), editable=a=>a&&(teacher||(!a.teacher&&mode==='edit'));
 const objects=()=>[...items.values()].filter(a=>a.v).sort((a,b)=>a.pos-b.pos);
 function draw(){if(live()&&!frame)frame=requestAnimationFrame(()=>{frame=null;if(live())paint()})}
 function paint(){
  let dpr=cv.width/w||1;c.setTransform(dpr,0,0,dpr,0,0);c.fillStyle=grid==='black'?'#202c40':'#fff';c.fillRect(0,0,w,h);
  if(grid==='grid'||grid==='dots'){
   let step=28*z;while(step<12)step*=5;
   c.fillStyle=c.strokeStyle=grid==='grid'?'#e1e8f4':'#c3cfe0';c.lineWidth=.85;c.beginPath();
   for(let x=tx%step;x<w;x+=step){if(grid==='grid'){c.moveTo(x,0);c.lineTo(x,h)}else for(let y=ty%step;y<h;y+=step)c.fillRect(x,y,2,2)}
   if(grid==='grid')for(let y=ty%step;y<h;y+=step){c.moveTo(0,y);c.lineTo(w,y)}c.stroke()
  }
  c.translate(tx,ty);c.scale(z,z);
  for(let a of objects()){
   if(drag?.move===a.id)continue;let [l,t,r,b]=bounds(a.v);if(l*z+tx>w+50||t*z+ty>h+50||r*z+tx< -50||b*z+ty< -50)continue;
   render(c,a.v,images,draw)
  }
  if(drag?.o)render(c,drag.o,images,draw);
  let picked=items.get(sel);$('selection').hidden=!editable(picked)||!picked?.v;
  let image=picked?.v?.type==='image',locked=image&&picked.v.fixed;
  for(let id of ['fix','crop','favorite','spot'])if($(id))$(id).hidden=!image;
  if(image){$('fix').textContent=locked?'Открепить':'Закрепить';$('crop').disabled=!!locked}
  for(let id of ['sm','lg','del'])$(id).disabled=!!locked;
  if(picked?.v){let [l,t,r,b]=bounds(drag?.move?drag.o:picked.v);c.strokeStyle=locked?'#128260':'#3069ec';c.lineWidth=1.5/z;c.setLineDash([6/z,3/z]);c.strokeRect(l-6/z,t-6/z,r-l+12/z,b-t+12/z);c.setLineDash([])}
  $('zoom').textContent=Math.round(z*100)+'%';$('undo').disabled=!history.length;$('redo').disabled=!redo.length
 }
 const observer=new ResizeObserver(()=>{let d=Math.min(2,devicePixelRatio||1);w=cv.clientWidth;h=cv.clientHeight;cv.width=w*d;cv.height=h*d;draw()});observer.observe(cv);w=cv.clientWidth;h=cv.clientHeight;
 function fit(){
  w=cv.clientWidth;h=cv.clientHeight;
  let l=Infinity,t=l,r=-l,b=r;
  for(let a of objects()){let box=bounds(a.v);l=Math.min(l,box[0]);t=Math.min(t,box[1]);r=Math.max(r,box[2]);b=Math.max(b,box[3])}
  if(!isFinite(l)){z=1;tx=ty=0}else{z=clamp(Math.min((w-55)/(r-l||1),(h-110)/(b-t||1)),.01,2);tx=w/2-(l+r)*z/2;ty=(h-50)/2-(t+b)*z/2}draw()
 }
 function zoom(scale,x=w/2,y=h/2){let nz=clamp(scale,.01,8);tx=x-(x-tx)*nz/z;ty=y-(y-ty)*nz/z;z=nz;draw()}
 function pick(id){if(mode==='view')id='pan';tool=id;sel=null;
  for(let b of $('tools').children)b.classList.toggle('active',b.id===id||b.id==='shapes'&&Object.hasOwn(shapes,id));
  $('shapes').innerHTML=icon('shapes')+(shapes[id]?.[0]||'Фигуры');
  $('guide').textContent=shapes[id]?'Коснитесь доски или растяните фигуру':id==='select'?'Нажмите на объект и переместите его':'⌘V / Ctrl+V · Перетащите фото на доску';
  cv.style.cursor=id==='pan'?'grab':id==='select'?'default':'crosshair';draw()
 }
 function palette(v){color=v;$('color').value=v;colors.forEach((x,i)=>$('c'+i).classList.toggle('chosen',v===x))}
 palette(color);$('size').value='3 px';$('size').onchange=e=>width=parseInt(e.target.value);
 $('color').oninput=e=>palette(e.target.value);colors.forEach((v,i)=>on('c'+i,()=>palette(v)));
 $('grid').onchange=e=>{grid=e.target.value;if(grid==='black')palette('#ffffff');else if(color==='#ffffff')palette(colors[0]);draw()};
 on('minus',()=>zoom(z/1.25));on('plus',()=>zoom(z*1.25));on('zoom',()=>zoom(1));on('fit',fit);
 for(let id of ['pen','marker','select','erase','pan','text'])on(id,()=>pick(id));
 on('shapes',()=>{
  modal('Фигуры','<div class="shapes">'+Object.entries(shapes).map(([t,[label,path,hidden]])=>{
   const wide=t==='parallelogram'||t==='parallelepiped';
   return button('shape'+t,'<svg viewBox="-5 -5 110 110" '+(wide?'preserveAspectRatio="none" style="height:23px;margin-block:4.5px"':'')+' fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round"><path d="'+path+'"/>'+(hidden?'<path stroke-dasharray="10 8" d="'+hidden+'"/>':'')+'</svg>'+label)
  }).join('')+'</div><p>Выберите фигуру. Нажмите на доску или потяните от одного угла до другого.</p>');
  for(let t in shapes)on('shape'+t,()=>{dlg.close();pick(t)})
 });
 function state(a){return entry(a.id,items.get(a.id)?.v||null)}
 function persist(){
  try{if(demo)localStorage.setItem(demoId,JSON.stringify(objects()));else if(pending.size)sessionStorage.setItem(saveId,JSON.stringify([...pending.values()]));else sessionStorage.removeItem(saveId);return true}catch{return false}
 }
 function apply(changes,record=true){
  if(mode==='view'||initial)return;
  if(record){history.push({before:changes.map(state),after:changes});redo=[];if(history.length>80)history.shift()}
  for(let a of changes){
   let old=items.get(a.id);
   items.set(a.id,{...a,teacher:old?.teacher??teacher,pos:old?.pos??1e12+(++seq)});
   if(!demo)pending.set(a.id,a)
  }
  let saved=persist();status(demo?(saved?'Сохранено в браузере':'Нет места · экспортируйте доску'):'Сохраняю…',!saved);draw();if(!demo&&!flush){flush=setTimeout(()=>{flush=null;schedule(0)},90)}
 }
 function add(v){let id=crypto.randomUUID();apply([entry(id,v)]);return id}
 function undo(){let a=history.pop();if(a){apply(a.before,false);redo.push(a);sel=null}}
 function forward(){let a=redo.pop();if(a){apply(a.after,false);history.push(a)}}
 $('undo').title='Отменить';$('redo').title='Повторить';on('undo',undo);on('redo',forward);
 function transform(o,dx,dy,f=1){
  let [l,t]=bounds(o);let shift=p=>({x:l+(p.x-l)*f+dx,y:t+(p.y-t)*f+dy});
  return o.points?{...o,points:o.points.map(shift)}:{...o,...shift(o),w:o.w*f,h:o.h*f}
 }
 function modify(id){let a=items.get(sel);if(!editable(a)||!a.v)return;
  if(a.v.fixed&&id!=='dup')return;
  if(id==='dup')sel=add({...transform(a.v,24/z,24/z),fixed:false});else apply([entry(sel,id==='del'?null:transform(a.v,0,0,id==='lg'?1.2:1/1.2))])
 }
 for(let id of ['sm','lg','dup','del'])on(id,()=>modify(id));
 function hit(p){
  let all=objects().reverse(),pad=9/z;
  for(let a of all){if(!editable(a)||(tool==='erase'&&a.v?.fixed))continue;let o=a.v,[x,y,X,Y]=bounds(o),e=pad+o.width/2;
   if(p.x<x-e||p.x>X+e||p.y<y-e||p.y>Y+e)continue;
   if(o.points||['line','arrow'].includes(o.type)){
    let pts=o.points||[o,{x:o.x+o.w,y:o.y+o.h}];
    for(let i=0;i<pts.length;i++){let a=pts[i],b=pts[i+1]||a,dx=b.x-a.x,dy=b.y-a.y,f=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);if(Math.hypot(p.x-a.x-dx*f,p.y-a.y-dy*f)<e)return all.find(q=>q.v===o)}
   }else return a
  }
 }


 const world=p=>({x:(p.x-tx)/z,y:(p.y-ty)/z});
 const local=e=>{let b=cv.getBoundingClientRect();return {x:e.clientX-b.left,y:e.clientY-b.top}};
 const center=()=>world({x:w/2,y:(h-50)/2});
 const middle=()=>{let [a,b]=[...pointers.values()];return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)||1}};
 function insert(v){let p=center();pick('select');sel=add({...v,x:p.x-v.w/2,y:p.y-v.h/2});draw()}
 function writeText(p,t='text',prefill=''){
  modal(t==='text'?'Текст':t==='root'?'Корень':'Дробь',field('words',t==='fraction'?'Числитель':t==='root'?'Под корнем':'Текст или формула',prefill.slice(0,600),600,t==='text'?'area':'text')+(t==='fraction'?field('bottom','Знаменатель','',120):'')+'<div class="row">'+[...'²³√π±×÷≈≠≤≥∞∠°⊥∥αβγ'].map((a,i)=>button('sym'+i,a,'tiny')).join('')+'</div>',()=>{
   let text=required('words'),bottom=t==='fraction'?required('bottom'):'',lines=text.split('\n'),font=(19+width*2)/z;
   c.font=font+'px Arial';let v={type:t,text,bottom,color,width,w:Math.max(...[...lines,bottom].map(a=>c.measureText(a).width))+font,h:font*(t==='fraction'?2.6:1.28*lines.length)};
   dlg.close();if(p){add({...v,...p});pick('select')}else insert(v)
  },'Добавить');
  if(prefill.length>600)$('error').textContent='Вставлены первые 600 символов.';let target=$('words');target.focus();if($('bottom')){$('bottom').onfocus=()=>target=$('bottom');$('words').onfocus=()=>target=$('words')}
  ;[...'²³√π±×÷≈≠≤≥∞∠°⊥∥αβγ'].forEach((a,i)=>on('sym'+i,()=>{target.setRangeText(a,target.selectionStart,target.selectionEnd,'end');target.focus()}))
 }
 on('math',()=>{let f=['x','x²','sin x','1/x'];modal('Математика','<div class="row">'+button('frac','Дробь')+button('sqrt','√ Корень')+button('formula','Символы')+'</div><br><h3>График функции</h3><div class="row">'+f.map((a,i)=>button('graph'+i,'y = '+a)).join('')+'</div>');on('frac',()=>writeText(null,'fraction'));on('sqrt',()=>writeText(null,'root'));on('formula',()=>writeText());f.forEach((text,i)=>on('graph'+i,()=>{dlg.close();let width0=Math.min(w*.8,h,400)/z;insert({type:'graph',text,w:width0,h:width0*.75,color,width})}))});
 const canAdd=()=>live()&&!initial&&mode!=='view';
 const shortcut=/Mac|iPhone|iPad/.test(navigator.platform||'')?'⌘V':'Ctrl+V';
 const area=$('canvasArea'),hint=$('dropHint');
 const libraryOwner=demo?'sample':k;
 let receiving=false;
 function insertPhotos(list,point){
  if(!canAdd()||!list.length)return;
  const stack=gridPhotos(list,point||center(),w,h,z);
  if(point){
   let left=Math.min(...stack.map(v=>v.x)),right=Math.max(...stack.map(v=>v.x+v.w));
   let top=Math.min(...stack.map(v=>v.y)),bottom=Math.max(...stack.map(v=>v.y+v.h));
   let dx=Math.max(0,world({x:8,y:0}).x-left)+Math.min(0,world({x:w-8,y:0}).x-right);
   let dy=Math.max(0,world({x:0,y:8}).y-top)+Math.min(0,world({x:0,y:h-62}).y-bottom);
   for(let v of stack){v.x+=dx;v.y+=dy}
  }
  if(!point&&stack.length===1){
   // Offset repeated pastes so the previous sheet remains reachable.
   let l=stack[0];
   for(let i=0;i<5&&objects().some(a=>a.v.type==='image'&&Math.abs(l.x-a.v.x)*z<5&&Math.abs(l.y-a.v.y)*z<5);i++){l.x+=18/z;l.y+=18/z}
  }
  let changes=stack.map(a=>entry(crypto.randomUUID(),a));
  pick('select');apply(changes);sel=changes[0].id;draw()
 }
 function failMedia(msg){
  if(!live())return;
  if(dlg.open)$('error').textContent=msg;else toast(msg)
 }
 async function receive({files=[],text='',link=false},point){
  if(receiving){toast('Завершаю предыдущую вставку. Повторите через секунду.');return}
  if(!canAdd()||(dlg.open&&!$('insertPane')))return;
  if(!files.length){
   text=text.trim();
   if(link||/^https?:\/\//i.test(text))return failMedia('В буфере ссылка. Выберите «Скопировать изображение» или сделайте скриншот.');
   if(text&&!valid(text)&&!text.includes('&access=')){writeText(point,'text',text);return}
   return failMedia('Скопируйте изображение и нажмите '+shortcut)
  }
  if($('insertPane')&&dlg.open)dlg.close();
  receiving=true;let list=[],failure='';
  try{
   for(let file of files.slice(0,12)){
    if(!canAdd()||dlg.open)return;
    $('loadingPhoto').hidden=false;$('loadingPhoto').textContent='Готовлю изображения · '+(list.length+1)+' / '+Math.min(files.length,12);
    let im;
    try{im=await decodePhoto(file);list.push(compressPhoto(im))}
    catch(e){failure=e.message}finally{im?.close?.()}
   }
   if(!canAdd()||dlg.open)return;
   insertPhotos(list,point);
   if(!list.length)failMedia(failure||'Выберите изображение.');
   else if(list.length<files.length)toast('Добавлено '+list.length+' из '+files.length+'. До 12 изображений за раз, каждое до 20 МБ.');
   else toast(list.length>1?'Добавлено изображений · '+list.length:'Готово. Перетащите картинку или закрепите её.')
  }finally{receiving=false;if(live())$('loadingPhoto').hidden=true}
 }
 async function pasteButton(){
  try{
   if(!navigator.clipboard?.read)throw Error();
   const clips=await navigator.clipboard.read(),files=[];let text='';
   for(const a of clips.slice(0,12)){
    const type=a.types.find(imageType);
    if(type)files.push(await a.getType(type));
    else if(a.types.includes('text/plain'))text=await (await a.getType('text/plain')).text()
   }
   if(live()&&dlg.open&&$('insertPane'))await receive({files,text})
  }catch{failMedia('Нажмите '+shortcut+' на доске или выберите файл.')}
 }
 function mediaMenu(){
  modal('Вставить на доску','<section id="insertPane" class="stack"><div class="pasteTip"><kbd>'+shortcut+'</kbd><strong>Вставьте картинку или текст</strong><small>Можно перетащить до 12 изображений на доску. Чтобы взять фрагмент PDF на Mac, нажмите ⌃ ⇧ ⌘ 4 и выделите область.</small></div>'+button('buffer','Вставить из буфера','primary wide')+button('choose','Выбрать фотографии или файлы','wide')+(teacher?button('openShelf','★ Мои материалы','wide'):'')+'<small>PNG, JPEG, WebP и другие изображения, которые открывает браузер. До 20 МБ каждое.</small></section>');
  on('buffer',pasteButton);on('choose',()=>$('photo').click());on('openShelf',gallery)
 }
 on('paste',mediaMenu);on('image',()=>$('photo').click());
 $('photo').onchange=e=>{let files=Array.from(e.target.files);e.target.value='';if(files.length)receive({files}).catch(err)};
 document.onpaste=e=>{
  if(!canAdd()||(dlg.open&&!$('insertPane'))||!e.clipboardData||e.target?.isContentEditable||/^(TEXTAREA|INPUT)$/.test(e.target?.tagName)&&!['color','file'].includes(e.target.type))return;
  let pack=attachments(e.clipboardData);e.preventDefault();receive(pack).catch(err)
 };
 function dragOver(e){
  e.preventDefault();
  const ok=canAdd()&&!dlg.open&&area.contains(e.target);
  e.dataTransfer.dropEffect=ok?'copy':'none';hint.hidden=!ok
 }
 document.ondragover=dragOver;
 document.ondragleave=e=>{if(!e.relatedTarget||!area.contains(e.relatedTarget))hint.hidden=true};
 document.ondragend=()=>hint.hidden=true;
 document.ondrop=e=>{
  e.preventDefault();hint.hidden=true;
  if(!canAdd()||dlg.open||!area.contains(e.target))return;
  let a=local(e);
  receive(attachments(e.dataTransfer),world(a)).catch(err)
 };
 function currentImage(){let a=items.get(sel);return canAdd()&&editable(a)&&a.v?.type==='image'?a:null}
 on('fix',()=>{
  let a=currentImage();if(!a)return;
  apply([entry(a.id,{...a.v,fixed:!a.v.fixed})]);
  toast(a.v.fixed?'Картинку снова можно двигать':'Закреплено. Пишите поверх картинки, ластик её пропустит.')
 });
 on('spot',()=>{
  let a=currentImage();if(!a)return;let v=a.v;
  z=clamp(Math.min((w-30)/Math.abs(v.w),(h-130)/Math.abs(v.h)),.01,8);
  tx=w/2-(v.x+v.w/2)*z;ty=h/2-(v.y+v.h/2)*z;draw()
 });
 on('favorite',()=>{
  let a=currentImage();if(!a||!teacher)return;
  modal('В мои материалы',field('labelPhoto','Название задания','',80)+'<p class="hint">Эта картинка будет доступна на других ваших досках в этом браузере. Сохраняйте только учебные материалы без личных данных.</p>',async()=>{
   let name=required('labelPhoto'),v=a.v;
   await materialStore(libraryOwner,(store,scope)=>store.add({id:scope+':'+crypto.randomUUID(),scope,name,when:Date.now(),src:v.src,w:Math.abs(v.w),h:Math.abs(v.h)}),true);
   if(!live())return;dlg.close();toast('Сохранено в «Мои материалы»')
  },'Сохранить картинку')
 });
 async function gallery(){
  if(!teacher||!canAdd())return;
  let list=await materialStore(libraryOwner,(store,scope)=>store.index('scope').getAll(scope));
  if(!canAdd())return;
  list.sort((a,b)=>b.when-a.when);
  modal('Мои материалы','<p class="hint">Только в этом браузере'+(demo?' · пробная доска':' · этот кабинет')+'. Нажмите на картинку, чтобы добавить её на доску.</p><div id="shelf" class="stack"><input id="queryPhoto" placeholder="Поиск по названию" aria-label="Поиск материала"><div id="resultsPhoto"></div></div>');
  function refresh(){
   const out=$('resultsPhoto');out.replaceChildren();
   const query=$('queryPhoto').value.trim().toLowerCase();
   for(let a of list.filter(a=>a.name.toLowerCase().includes(query))){
    let card=document.createElement('div'),image=new Image(),use=document.createElement('button'),remove=document.createElement('button');
    image.loading='lazy';image.alt='';image.src=a.src;use.type=remove.type='button';
    use.append(image,document.createTextNode(a.name));use.onclick=()=>{dlg.close();insertPhotos([a])};
    remove.className='ghost tiny warn';remove.textContent='Убрать';remove.onclick=async()=>{
     if(!confirm('Убрать из материалов? На досках картинка останется.'))return;
     try{await materialStore(libraryOwner,(store,scope)=>{if(!a.id.startsWith(scope+':'))throw Error();return store.delete(a.id)},true);list=list.filter(b=>b!==a);if($('resultsPhoto')===out)refresh()}catch{failMedia('Не удалось убрать материал.')}
    };
    card.append(use,remove);out.append(card)
   }
   if(!out.children.length)out.textContent=list.length?'Ничего не найдено.':'Выберите картинку на доске и нажмите «★ Сохранить». Здесь появится ваша подборка.'
  }
  $('queryPhoto').oninput=refresh;refresh()
 }
 on('shelfBtn',gallery);
 on('crop',async()=>{
  let a=currentImage();if(!a||a.v.fixed)return;let v=a.v,im=new Image();im.src=v.src;await im.decode();
  if(!canAdd()||a!==currentImage())return;
  let rect=null,start=null;
  modal('Обрезать картинку','<p class="hint">Выделите прямоугольником нужную часть задачи. Выделение можно нарисовать заново.</p><div id="cropWrap"><canvas id="cut"></canvas></div>',()=>{
   if(!canAdd()||items.get(a.id)?.v!==v)throw Error('Картинка уже изменилась.');
   if(!rect||rect.w<3||rect.h<3)throw Error('Сначала выделите область.');
   let part=compressPhoto(im,rect.x,rect.y,rect.w,rect.h);
   apply([entry(a.id,{...v,src:part.src,x:v.x+rect.x/im.width*v.w,y:v.y+rect.y/im.height*v.h,w:v.w*rect.w/im.width,h:v.h*rect.h/im.height})]);dlg.close()
  },'Оставить выделенное');
  let cut=$('cut'),ctx=cut.getContext('2d');cut.width=im.width;cut.height=im.height;
  function pos(e){let b=cut.getBoundingClientRect();return {x:Math.round(clamp((e.clientX-b.left)/b.width,0,1)*im.width),y:Math.round(clamp((e.clientY-b.top)/b.height,0,1)*im.height)}}
  function preview(e){
   if(!start)return;let p=pos(e);
   rect={x:Math.min(p.x,start.x),y:Math.min(p.y,start.y),w:Math.abs(p.x-start.x),h:Math.abs(p.y-start.y)};
   let {x,y,w,h}=rect;
   ctx.clearRect(0,0,im.width,im.height);ctx.drawImage(im,0,0);ctx.fillStyle='#13243c99';ctx.fillRect(0,0,im.width,im.height);ctx.clearRect(x,y,w,h);
   if(w&&h)ctx.drawImage(im,x,y,w,h,x,y,w,h);ctx.strokeStyle='#ff4949';ctx.lineWidth=2*im.width/cut.clientWidth;ctx.strokeRect(x,y,w,h)
  }
  ctx.drawImage(im,0,0);
  cut.onpointerdown=e=>{cut.setPointerCapture(e.pointerId);start=pos(e);preview(e)};
  cut.onpointermove=preview;cut.onpointerup=e=>{preview(e);start=null};cut.onpointercancel=()=>start=null
 });
 function sizeShape(o,p){
  let dx=p.x-o.x,dy=p.y-o.y;
  const wide=o.type==='parallelogram'||o.type==='parallelepiped';
  if(Math.hypot(dx,dy)*z<6){
   dx=(wide?168:124)/z;dy=(wide?96:['rect','ellipse'].includes(o.type)?76:o.type==='hexagon'?107:124)/z
  }else if(wide){
   if(Math.abs(dx)*z<4)dx=Math.abs(dy)*1.75;
   else if(Math.abs(dy)*z<4)dy=Math.abs(dx)/1.75
  }
  if(o.type==='circle'||o.type==='square') {let size=Math.max(Math.abs(dx),Math.abs(dy));dx=size*(Math.sign(dx)||1);dy=size*(Math.sign(dy)||1)}
  if(o.type==='hexagon'){let size=Math.max(Math.abs(dx),Math.abs(dy)*2/Math.sqrt(3));dx=size*(Math.sign(dx)||1);dy=size*Math.sqrt(3)/2*(Math.sign(dy)||1)}
  if(!['line','arrow'].includes(o.type)){if(Math.abs(dx)*z<4)dx=Math.abs(dy);if(Math.abs(dy)*z<4)dy=Math.abs(dx)}
  o.w=dx;o.h=dy
 }
 cv.oncontextmenu=e=>e.preventDefault();
 cv.onpointerdown=e=>{
  if(initial)return;e.preventDefault();cv.setPointerCapture(e.pointerId);
  let a=local(e),p=world(a);pointers.set(e.pointerId,a);
  if(pointers.size>=2){drag=null;pinch=middle();draw();return}
  if(space||e.button!==0||tool==='pan'||mode==='view'){drag={pan:a,tx,ty};return}
  if(tool==='text'){writeText(p);return}
  if(tool==='erase'){let target=hit(p);if(target)apply([entry(target.id,null)]);drag={erase:true};return}
  if(tool==='select'){let target=hit(p);sel=target?.id;drag=target&&!target.v.fixed?{move:sel,start:p,o:target.v,orig:target.v}:{pan:a,tx,ty};draw();return}
  let o={type:tool,width:tool==='marker'?width+12:width,color,...p};
  if(['pen','marker'].includes(tool))o.points=[p];else sizeShape(o,p);
  drag={o,start:p};draw()
 };
 cv.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return;let a=local(e);pointers.set(e.pointerId,a);
  if(pinch&&pointers.size>=2){let m=middle();zoom(z*m.d/pinch.d,pinch.x,pinch.y);tx+=m.x-pinch.x;ty+=m.y-pinch.y;pinch=m;draw();return}
  if(!drag)return;let p=world(a),o=drag.o;
  if(drag.pan){tx=drag.tx+a.x-drag.pan.x;ty=drag.ty+a.y-drag.pan.y}
  else if(drag.erase){let target=hit(p);if(target)apply([entry(target.id,null)])}
  else if(drag.move)drag.o=transform(drag.orig,p.x-drag.start.x,p.y-drag.start.y);
  else if(o.points){let last=o.points.at(-1);if(Math.hypot(last.x-p.x,last.y-p.y)*z>1&&o.points.length<11000)o.points.push(p)}
  else sizeShape(o,p);draw()
 };
 cv.onpointerup=e=>{
  pointers.delete(e.pointerId);if(pointers.size<2)pinch=null;
  if(drag?.o){
   let {o,move}=drag;if(move){if(o!==drag.orig&&items.get(move)?.v===drag.orig)apply([entry(move,o)])}
   else{if(!o.points)sizeShape(o,world(local(e)));add(o)}
  }
  drag=null;draw()
 };
 cv.onpointercancel=e=>{pointers.delete(e.pointerId);drag=null;pinch=null;draw()};
 cv.onwheel=e=>{e.preventDefault();let p=local(e);zoom(z*Math.exp(-e.deltaY*.0015),p.x,p.y)};
 document.onkeydown=e=>{
  if(dlg.open||e.target.tagName==='INPUT'||e.target.tagName==='SELECT')return;
  if(e.code==='Space'){e.preventDefault();space=true}
  if(e.code==='Escape')pick('select');if(mode==='view')return;
  if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'){e.preventDefault();e.shiftKey?forward():undo()}
  if(e.key==='Delete'||e.key==='Backspace')modify('del')
 };
 document.onkeyup=e=>{if(e.code==='Space')space=false};
 function download(blob,name){let el=document.createElement('a');el.href=URL.createObjectURL(blob);el.download=name;el.click();setTimeout(()=>URL.revokeObjectURL(el.href),5000)}
 function exportFile(){download(new Blob([JSON.stringify({name:s.title,objects:objects().map(x=>x.v)})],{type:'application/json'}),'AXIOM-board.json')}
 $('json').onchange=async e=>{
  try{
   let f=e.target.files[0];if(!f||f.size>30000000)throw Error('Размер файла до 30 МБ');
   let json=JSON.parse(await f.text()),boards=json.boards||[json];if(!Array.isArray(boards)||!boards.every(b=>Array.isArray(b.objects)))throw Error('Нужен архив AXIOM');
   modal('Импорт доски','<p>Объекты будут добавлены на текущую доску.</p><div class="stack">'+boards.map((b,i)=>button('import'+i,esc(b.name||'Доска')+' · '+b.objects.length)).join('')+'</div>');
   boards.forEach((b,i)=>on('import'+i,()=>{
    if(!live()||mode==='view'||initial)return;
    let changes=b.objects.map(v=>clean({...v,type:v?.points&&v.type!=='marker'?'pen':v?.type,text:v?.top??v?.text})).filter(Boolean).map(v=>entry(crypto.randomUUID(),v));
    if(!changes.length)throw Error('Нет подходящих объектов.');
    if(changes.length>30000||changes.some(x=>JSON.stringify(x).length>700000))throw Error('Слишком крупный рисунок.');
    apply(changes);fit();dlg.close();toast('Добавлено '+changes.length+' из '+b.objects.length)
   }))
  }catch(ex){err(ex)}finally{e.target.value=''}
 };
 function homework(){modal('Домашнее задание','<p class="note">'+esc(s.homework||'Заданий пока нет.')+'</p>')}
 on('hw',homework);on('share',()=>sharing(s));
 async function showFocus(){let a=center();await call('focus',{board:sheetId,focus:{...a,z,id:crypto.randomUUID()}});toast('Ученик увидит эту область')}
 on('focus',showFocus);
 on('more',()=>{modal('Доска','<div class="stack" style="margin-top:16px">'+
  (mode!=='view'?button('pasteMenu','＋ Вставить картинку или текст'):'')+
  (teacher&&!demo?button('lesson','Тема и домашнее задание')+button('look','Показать мою область ученику'):'')+
  button('png','Скачать видимую часть PNG')+button('export','Сохранить всю доску JSON')+
  (teacher?button('import','Добавить рисунки из JSON')+button('clear','Очистить доску','warn'):'')+
  (document.fullscreenEnabled?button('full','Полный экран'):'')+'</div><br><small>Пробел и мышь перемещают доску. Два пальца меняют масштаб. Ctrl + Z отменяет действие.</small>');
  on('pasteMenu',mediaMenu);on('lesson',()=>editSheet(s));on('look',async()=>{await showFocus();dlg.close()});
  on('png',()=>{sel=null;paint();cv.toBlob(b=>download(b,'AXIOM.png'));dlg.close()});
  on('export',()=>{exportFile();dlg.close()});on('import',()=>$('json').click());on('full',async()=>{dlg.close();if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()});
  on('clear',()=>{if(confirm('Убрать все объекты с этой доски?')){apply(objects().map(a=>entry(a.id,null)));dlg.close()}})
 });
 let timeout,flush;
 function schedule(ms){if(!live()||demo)return;clearTimeout(timeout);timeout=setTimeout(sync,ms)}
 function close(){
  r.active=false;room=null;clearTimeout(timeout);clearTimeout(flush);observer.disconnect();document.ondragover=document.ondragleave=document.ondragend=document.ondrop=document.onkeydown=document.onkeyup=document.onpaste=null;window.onbeforeunload=null;if(dlg.open)dlg.close()
 }
 async function leave(){
  if(pending.size&&!confirm('Есть несохранённые изменения. Скачать копию и выйти?'))return;
  if(pending.size)exportFile();close();if(guest){sessionStorage.removeItem('p:'+invite);history.replaceState(null,'',url);app.innerHTML='<div class="wrap"><div class="panel stack">'+brand+'<h2>Вы вышли с доски</h2><p>Чтобы вернуться, откройте ссылку преподавателя.</p></div></div>'}else if(demo)start();else{renderHome(data);await home()}
 }
 on('back',leave);
 window.onbeforeunload=e=>{if(pending.size){e.preventDefault();e.returnValue=''}};
 function access(m){
  if(m==='view'&&dlg.open)dlg.close();mode=m;let view=m==='view';$('view').hidden=!view;$('tools').hidden=$('palette').hidden=view;if(view){drag=null;history=[];redo=[];pick('pan')}else pick('pen')
 }
 function merge(a){
  let prev=items.get(a.id);
  if(pending.has(a.id)){if(prev)prev.pos=a.pos;return}
  if(a.v===null){items.delete(a.id);return}
  let v=clean(a.v);if(v)items.set(a.id,{id:a.id,v,teacher:a.teacher,pos:a.pos})
 }
 async function sync(){
  if(!live()||busy)return;busy=true;let ms=1500;
  try{
   if(pending.size&&!initial&&mode!=='view'){
    let changes=[],size=0;
    for(let a of pending.values()){
     let n=new Blob([JSON.stringify(a)]).size;if(changes.length&&(changes.length>=90||size+n>720000))break;size+=n;changes.push(a)
    }
    await call('push',{board:sheetId,changes});if(!live())return;
    for(let a of changes)if(pending.get(a.id)===a)pending.delete(a.id);persist()
   }
   let res=await call('pull',{board:sheetId,after:rev});if(!live())return;
   if(mode!==res.mode||initial)access(res.mode);
   $('topic').textContent=s.title=res.title;s.homework=res.homework;
   res.changes.forEach(merge);rev=res.rev;
   if(initial&&rev===res.end){
    initial=false;$('more').disabled=false;
    try{let saved=JSON.parse(sessionStorage.getItem(saveId)||'[]');
     if(saved.length&&mode!=='view')apply(saved.filter(a=>teacher||!items.get(a.id)?.teacher),false)
    }catch{}
    if(objects().length)fit()
   }
   if(guest&&!initial&&res.focus?.id&&res.focus.id!==focus){
    let a=res.focus;focus=a.id;if([a.z,a.x,a.y].every(Number.isFinite)){z=clamp(a.z,.01,8);tx=w/2-a.x*z;ty=(h-50)/2-a.y*z}
   }
   status(initial?'Загрузка…':pending.size?(mode==='view'?'Правки не отправлены':'Сохраняю…'):teacher?'Сохранено':'На связи');
   if(res.changes.length||initial||guest)draw();ms=pending.size&&mode!=='view'||rev<res.end?30:document.hidden?10000:teacher&&s.access==='off'?5000:1450
  }catch(e){
   if(!live())return;
   if(e.code==='denied'){
    close();if(guest){sessionStorage.removeItem(saveId);sessionStorage.removeItem('p:'+invite);app.innerHTML='<div class="wrap"><div class="panel stack">'+brand+'<h2>Ссылка закрыта</h2><p>Попросите у преподавателя новую ссылку на доску.</p></div></div>'}
    else start(e.message);return
   }
   if(['readonly','protected'].includes(e.code)){pending.clear();persist();rev=0;items.clear();initial=true;toast(e.message);ms=100}
   else{status(e.code==='quota'?'Лимит · сохраните JSON':pending.size?'Не сохранено · повторяю':'Нет связи · повторяю',true);ms=5000;if(e.code)toast(e.message)}
  }finally{busy=false;schedule(ms)}
 }
 if(!demo){$('tools').hidden=$('palette').hidden=true;$('more').disabled=true}
 if(demo){initial=false;try{for(let a of JSON.parse(localStorage.getItem(demoId)||'[]'))merge(a)}catch{}status('Только в этом браузере');pick('pen');requestAnimationFrame(()=>{if(live())fit()})}
 else await sync()
}
async function boot(){
 if(guest){k=studentToken||sessionStorage.getItem('p:'+invite)||'';if(!valid(k)||!/^[a-f0-9-]{36}$/.test(invite)){start('Откройте полную ссылку от преподавателя.');return}await openBoard({id:invite,title:'Урок'});return}
 try{k=localStorage.getItem(keyName)||''}catch{}
 if(valid(k)){app.innerHTML='<div class="wrap">Открываем кабинет…</div>';try{await home();return}catch(e){start(e.message);return}}
 start()
}
boot().catch(e=>start(e.message));
window.addEventListener('hashchange',()=>location.reload());
