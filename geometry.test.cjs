const fs=require('node:fs'),assert=require('node:assert/strict')
let js=fs.readFileSync('desk.js','utf8')
const shapesSrc=js.slice(js.indexOf('const shapes='),js.indexOf('const icons='))
const sizing=js.slice(js.indexOf('function sizeShape('),js.indexOf('cv.oncontextmenu'))
const test=Function('assert',shapesSrc+'\nconst z=1;'+sizing+'\n'+`
class DOMMatrix{constructor(matrix){this.matrix=matrix}}
class Path2D{constructor(path){this.path=path} addPath(path,matrix){this.path=path.path;this.matrix=matrix.matrix}}
for(const type of Object.keys(shapes)){
 for(let [x,y] of [[20,12],[220,130],[-30,-20],[0,80],[80,0]]){
 let o={type,x:20,y:12,width:3,color:'#112233'};sizeShape(o,{x,y})
 let v=clean(JSON.parse(JSON.stringify(o)));assert.equal(v.type,type)
 let path,dash;const layers=[];let g={save(){},restore(){},setLineDash(d){dash=d},stroke(p){path??=p;layers.push({p,dash})},beginPath(){},moveTo(){},lineTo(){}};
 render(g,v)
 if(!['line','arrow'].includes(type)){assert.notEqual(v.w,0);assert.notEqual(v.h,0);assert.equal(path.path,shapes[type][1]);assert.equal(path.matrix[0],v.w/100)}
 if(type==='parallelepiped'){
  assert.equal(layers.length,2);assert.equal(layers[0].dash,undefined)
  assert.equal(layers[1].p.path,shapes[type][2]);assert(layers[1].dash.every(n=>n>0))
  assert.deepEqual(layers[0].p.matrix,layers[1].p.matrix)
 }
 if(x===20&&['parallelepiped','parallelogram'].includes(type))assert(v.w>v.h)
 if(['triangle','hexagon','pentagon','octagon','right','parallelogram'].includes(type)){
  if(type==='parallelogram'){
   const [a,b,c,d,e,f,g,h]=path.path.match(/[0-9]+/g).map(Number);
   assert.equal(a+e,c+g);assert.equal(b+f,d+h);assert.notEqual(a,g)
  }
  assert(!/[ACQS]/.test(path.path))
  let coords=path.path.replace(/[MLZ]/g,' ').replace(/H(\\d+)/g,' $1 _ ').replace(/V(\\d+)/g,' _ $1 ').trim().split(/\\s+/)
  assert.equal(coords.length/2,({triangle:3,right:3,parallelogram:4,hexagon:6,pentagon:5,octagon:8})[type])
 }
 }
}
console.log('PASS',Object.keys(shapes).length,'shapes x 5 gestures')
`)
test(assert)
