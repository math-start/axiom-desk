const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const source=fs.readFileSync('desk.js','utf8')
const pause=()=>new Promise(r=>setImmediate(r))
function client(hash=''){
 let els={},form={},storage=new Map()
 class El{
  constructor(){this.value='';this.style={};this.children=[];this.classList={toggle(){}};this.clientWidth=860;this.clientHeight=640}
  set innerHTML(str){this.html=str;for(let m of str.matchAll(/ id="([^"]+)"/g)){els[m[1]]=new El()}}
  querySelector(){return form}close(){this.open=false}showModal(){this.open=true}getContext(){return {}}
  setPointerCapture(){} getBoundingClientRect(){return {left:0,top:0}}
 }
 for(let name of ['app','dialog','toast'])els[name]=new El()
 const store={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}
 let box={navigator:{platform:"MacIntel"},atob,window:{addEventListener(){}},location:{origin:'https://test',pathname:'/board.html',hash},document:{getElementById:id=>els[id]},localStorage:store,sessionStorage:store,crypto,URLSearchParams,TextEncoder,AbortController,Blob,fetch:async()=>({ok:true,json:async()=>({online:true})}),history:{replaceState(){}},setTimeout,clearTimeout,requestAnimationFrame:()=>1,ResizeObserver:class{observe(){}disconnect(){}},confirm:()=>true}
 vm.runInNewContext(source.replace('function draw(){if(live()', 'r.sync=sync;r.items=items;r.close=close;function draw(){if(live()').replace('boot().catch(e=>start(e.message));','window.boot=boot;window.room=()=>room;window.home=home;window.data=()=>data;'),box)
 return {box,els,form,win:box.window,click:async id=>{assert(els[id]?.onclick,'absent '+id);await els[id].onclick({})},submit:async()=>{await form.onsubmit({preventDefault(){}});assert(!els.error.textContent,els.error.textContent)}}
}
async function run(){
 const t=client(),{box,win,els}=t,doc=box.document
 const image={type:'image/png',size:500,name:'task.png'},src='data:image/png;base64,ZW1wdHk='
 box.createImageBitmap=async f=>({width:200,height:100,close(){}})
 doc.createElement=()=>({getContext:()=>({drawImage(){}}),toDataURL:()=>src})
 await win.boot();await t.click('demo')
 let room=win.room(),objects=()=>[...room.items.values()].filter(a=>a.v)
 let event={target:els.cv,clipboardData:{items:[{kind:'file',getAsFile:()=>image}]},preventDefault(){}}
 doc.onpaste(event);await pause()
 assert.equal(objects().length,1);assert.equal(objects()[0].v.src,src)
 await t.click('fix');assert.equal(objects()[0].v.fixed,true)
 await t.click('erase');els.cv.onpointerdown({preventDefault(){},button:0,clientX:430,clientY:295,pointerId:22})
 assert.equal(objects().length,1)
 els.cv.onpointerup({pointerId:22})
 els.canvasArea.contains=()=>true
 doc.ondrop({clientX:330,clientY:220,target:els.cv,dataTransfer:{files:[image,image]},preventDefault(){}})
 await pause();assert.equal(objects().length,3);assert.notEqual(objects()[1].v.x,objects()[2].v.x)
 await t.click('undo');assert.equal(objects().length,1);await t.click('redo');assert.equal(objects().length,3)
 doc.onpaste({...event,target:{tagName:'TEXTAREA'}});await pause();assert.equal(objects().length,3)
 doc.onpaste({...event,clipboardData:{files:[{type:'application/pdf'}]}});await pause();assert.equal(objects().length,3)
 doc.onpaste({...event,clipboardData:{getData:t=>t==='text/html'?'<img src="'+src+'">':''}});await pause();assert.equal(objects().length,4)
 let list=Array.from({length:15},()=>image)
 doc.onpaste({...event,clipboardData:{files:list}});await pause();assert.equal(objects().length,16)
 await t.click('back');assert.equal(doc.onpaste,null);assert.equal(doc.ondrop,null)
 await t.click('demo');assert.equal([...win.room().items.values()].filter(a=>a.v.fixed).length,1)
 win.room().close();console.log('PASS clipboard items, drop, grouping, pin, eraser, undo/redo, field guard, PDF guard, HTML, batch limit, cleanup and restore')
}
run().then(()=>process.exit(0)).catch(e=>{console.error(e);process.exit(1)})
