import {engine} from '../engine.mjs';
function runTests(engine){
  let count=0; const check=(x,msg)=>{count++;if(!x)throw Error(msg);};
  const near=(a,b)=>Math.abs(a-b)<1e-7;
  for(const paper of Object.keys(engine.paperSizes))for(const orientation of ['portrait','landscape'])for(const mode of ['grid','ruled','genkou','graph'])for(const margin of [5,14,30])for(const pageNum of [false,true]){
    const s={...engine.defaults,paper,orientation,mode,margin,cols:20,rows:15,rowGap:30,outerW:4,leaderW:2,title:'長いタイトル',nameField:'bottom',dateField:true,pageNum};
    const l=engine.layout(s);
    check(l.lines.length>0,'empty');
    check(l.lines.every(q=>[q.x1,q.y1,q.x2,q.y2,q.width].every(Number.isFinite)&&q.width>0&&Math.min(q.x1,q.x2)-q.width/2>=margin-1e-6&&Math.max(q.x1,q.x2)+q.width/2<=l.w-margin+1e-6&&Math.min(q.y1,q.y2)-q.width/2>=margin-1e-6&&Math.max(q.y1,q.y2)+q.width/2<=l.h-margin+1e-6),'outside margin '+JSON.stringify(s));
    if(mode==='grid'||mode==='genkou')check(near(l.metrics.cellW,l.metrics.cellH)&&l.metrics.cellW>0,'not square');
    if(mode==='graph')check(l.metrics.cellW===5&&l.metrics.cellH===5,'bad graph pitch');
  }
  for(const genkouDir of ['v','h'])for(const genkouCount of [200,400]){
    const l=engine.layout({mode:'genkou',genkouDir,genkouCount});
    check(l.metrics.cells===genkouCount,'wrong count');check((genkouDir==='v'?l.metrics.rows:l.metrics.cols)===20,'wrong direction');
  }
  check(engine.layout({nameField:'none',dateField:true}).labels.some(x=>x.text.includes('日付')),'date only');
  check(engine.layout({mode:'genkou',pageNum:true,pageStart:9},2).labels.some(x=>x.text==='11'),'number');
  check(engine.layout({mode:'grid',mono:true}).lines.every(x=>x.color==='#222222'),'mono');
  check(engine.normalize({cols:0,rows:999,rowGap:NaN,mode:'bad'}).cols===4,'normalize');
  check(engine.normalize({cols:'9'}).cols===10,'invalid type');
  check(engine.unpack(engine.pack({cols:8})).cols===8,'backup round trip');
  let rejected=false;try{engine.unpack({appId:'other',schemaVersion:1,settings:{}});}catch{rejected=true;}check(rejected,'reject foreign backup');
  const l=engine.layout({mode:'graph',paper:'A3',orientation:'landscape'}),pdf=engine.buildPdf([{layout:l},{layout:l}]);
  const str=Array.from(pdf,x=>String.fromCharCode(x)).join('');
  check(str.startsWith('%PDF-1.4'),'pdf header');check(str.includes('/Count 2'),'pdf page count');check(str.includes('/MediaBox [0 0 1190.5512 841.8898]'),'PDF size');
  const offset=Number(str.match(/startxref\n(\d+)/)[1]);check(str.slice(offset,offset+4)==='xref','xref offset');
  const rows=str.slice(offset).split('\n');for(let i=1;i<Number(rows[1].split(' ')[1]);i++){const at=Number(rows[2+i].slice(0,10));check(str.slice(at).startsWith(i+' 0 obj'),'object offset');}
  return count;
}
console.log(`${runTests(engine)} assertions passed`);
