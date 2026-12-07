// Shared millimetre-based geometry and dependency-free PDF generation.
export const engine = (function createEngine(){
  const appId='masume', schemaVersion=1;
  const defaults=Object.freeze({mode:'grid',paper:'A4',orientation:'portrait',margin:14,title:'',nameField:'top',dateField:false,mono:false,cols:10,rows:7,rowGap:6,square:true,leader:true,leaderStyle:'dot',outerW:0.4,leaderW:0.2,gridColor:'#222222',lineH:8,marginLine:true,titleLine:true,ruledW:0.3,ruledColor:'#6699cc',marginColor:'#cc6666',genkouDir:'h',genkouCount:200,genkouColor:'#cc4444',centerDot:false,pageNum:false,pageStart:1,pages:1,graphStep:5,graphBold:true,graphColor:'#527b9d'});
  const num=(v,d,a,b,step=1)=>{if(typeof v!=='number'||!Number.isFinite(v))return d;return Math.max(a,Math.min(b,Math.round(v/step)*step));};
  const opt=(v,d,choices)=>choices.includes(v)?v:d;
  const bool=(v,d)=>typeof v==='boolean'?v:d;
  const color=(v,d)=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v.toLowerCase():d;
  function normalize(raw={}){
    const s={...defaults}, r=raw&&typeof raw==='object'?raw:{};
    for(const [k,values] of Object.entries({mode:['grid','ruled','genkou','graph'],paper:['A4','A3','B5','B4'],orientation:['portrait','landscape'],nameField:['none','top','bottom'],leaderStyle:['dot','dash','solid'],genkouDir:['h','v'],genkouCount:[200,400],graphStep:[5,10]}))s[k]=opt(r[k],s[k],values);
    for(const k of ['dateField','mono','square','leader','marginLine','titleLine','centerDot','pageNum','graphBold'])s[k]=bool(r[k],s[k]);
    for(const [k,[a,b,step]] of Object.entries({margin:[5,30,1],cols:[4,20,1],rows:[2,15,1],rowGap:[0,30,1],outerW:[0.2,4,0.1],leaderW:[0.1,2,0.1],lineH:[5,20,1],ruledW:[0.2,3,0.1],pageStart:[1,999,1],pages:[1,10,1]}))s[k]=Number(num(r[k],s[k],a,b,step).toFixed(2));
    for(const k of ['gridColor','ruledColor','marginColor','genkouColor','graphColor'])s[k]=color(r[k],s[k]);
    s.title=typeof r.title==='string'?Array.from(r.title.replace(/[\u0000-\u001f\u007f]/g,' ')).slice(0,60).join(''):s.title;
    return s;
  }
  const paperSizes={A4:[210,297],A3:[297,420],B5:[182,257],B4:[257,364]};
  const presets=[
    {id:'first',name:'大きな漢字マス',description:'5列 × 6行・十字線',settings:{mode:'grid',cols:5,rows:6,rowGap:5,square:true,leader:true,leaderStyle:'dot'}},
    {id:'kanji',name:'漢字練習',description:'8列 × 10行・十字線',settings:{mode:'grid',cols:8,rows:10,rowGap:3,square:true,leader:true,leaderStyle:'dot'}},
    {id:'classic',name:'10列 × 7行',description:'従来の初期配置・長方形',settings:{mode:'grid',cols:10,rows:7,rowGap:6,square:false,leader:true,leaderStyle:'dot'}},
    {id:'notebook',name:'横罫ノート',description:'8mm・左の余白線',settings:{mode:'ruled',lineH:8,marginLine:true}},
    {id:'essay',name:'作文200字',description:'縦書き・20字 × 10行',settings:{mode:'genkou',genkouDir:'v',genkouCount:200,orientation:'portrait'}},
    {id:'essay400',name:'作文400字',description:'縦書き・20字 × 20行',settings:{mode:'genkou',genkouDir:'v',genkouCount:400,orientation:'portrait'}},
    {id:'graph',name:'5mm方眼',description:'算数・グラフ・作図',settings:{mode:'graph',graphStep:5,graphBold:true}}
  ];
  function pack(raw){return {appId,schemaVersion,settings:normalize(raw)};}
  function unpack(value){if(!value||value.appId!==appId||value.schemaVersion!==schemaVersion||!value.settings||typeof value.settings!=='object'||Array.isArray(value.settings))throw new Error('このアプリの設定ファイルではないか、未対応の版です。');return normalize(value.settings);}
  function layout(raw,page=0){
    const s=normalize(raw), size=paperSizes[s.paper], [w,h]=s.orientation==='landscape'?[size[1],size[0]]:size;
    const lines=[], labels=[],dots=[], warnings=[];
    const ink=c=>s.mono?'#222222':c;
    const label=(text,x,y,size,maxWidth,align='left',bold=false)=>labels.push({text,x,y,size,maxWidth,align,bold,color:'#222222'});
    const line=(x1,y1,x2,y2,c,width,dash=[])=>lines.push({x1,y1,x2,y2,color:ink(c),width,dash});
    const box=(x,y,ww,hh,c,sw)=>{line(x,y,x+ww,y,c,sw);line(x+ww,y,x+ww,y+hh,c,sw);line(x+ww,y+hh,x,y+hh,c,sw);line(x,y+hh,x,y,c,sw);};
    const left=s.margin+2,right=w-s.margin-2,contentW=right-left;
    let top=s.margin+2,bottom=h-s.margin-2;
    if(s.title.trim()){label(s.title.trim(),left,top+3.5,5,contentW,'left',true);top+=8;}
    const info=[s.nameField!=='none'?'名前：＿＿＿＿＿＿＿＿':'',s.dateField?'日付：＿＿年＿＿月＿＿日':''].filter(Boolean).join('　');
    if(info&&s.nameField!=='bottom'){label(info,right,top+3,3.5,contentW,'right');top+=7;}
    if(s.pageNum&&s.mode==='genkou'){label(String(s.pageStart+page),w/2,bottom-2.5,3.2,20,'center');bottom-=6;}
    if(info&&s.nameField==='bottom'){label(info,left,bottom-3,3.5,contentW);bottom-=7;}
    const availH=bottom-top;
    let metrics={};
    if(s.mode==='grid'){
      const maxGap=Math.max(0,(availH-s.rows*3)/(s.rows-1));
      const gap=Math.min(s.rowGap,maxGap);
      if(gap<s.rowGap-0.001)warnings.push('行間を用紙に収まる範囲へ自動調整しました。');
      const cw=contentW/s.cols, ch=(availH-gap*(s.rows-1))/s.rows;
      const cellW=s.square?Math.min(cw,ch):cw, cellH=s.square?cellW:ch;
      const x=left+(contentW-cellW*s.cols)/2, y=top+(availH-(cellH*s.rows+gap*(s.rows-1)))/2;
      const outer=Math.min(s.outerW,Math.min(cellW,cellH)/5), lead=Math.min(s.leaderW,outer,Math.min(cellW,cellH)/8);
      if(outer<s.outerW||lead<s.leaderW&&s.leader)warnings.push('小さなマスに合わせ、線幅を自動調整しました。');
      const dash=s.leaderStyle==='dot'?[0.35,0.9]:s.leaderStyle==='dash'?[1.4,0.9]:[];
      for(let r=0;r<s.rows;r++){
        const yy=y+r*(cellH+gap);
        if(gap>0||r===0)line(x,yy,x+cellW*s.cols,yy,s.gridColor,outer);
        line(x,yy+cellH,x+cellW*s.cols,yy+cellH,s.gridColor,outer);
        for(let c=0;c<=s.cols;c++)line(x+c*cellW,yy,x+c*cellW,yy+cellH,s.gridColor,outer);
        if(s.leader)for(let c=0;c<s.cols;c++){const xx=x+c*cellW;line(xx,yy+cellH/2,xx+cellW,yy+cellH/2,s.gridColor,lead,dash);line(xx+cellW/2,yy,xx+cellW/2,yy+cellH,s.gridColor,lead,dash);}
      }
      metrics={cols:s.cols,rows:s.rows,cells:s.cols*s.rows,cellW,cellH,gap};
    }else if(s.mode==='ruled'){
      const count=Math.max(1,Math.floor(availH/s.lineH)), y=top+(availH-count*s.lineH)/2;
      for(let i=0;i<=count;i++)line(left,y+i*s.lineH,right,y+i*s.lineH,s.ruledColor,i===0&&s.titleLine?Math.min(3,s.ruledW*2):s.ruledW);
      if(s.marginLine)line(left+18,y,left+18,y+count*s.lineH,s.marginColor,s.ruledW);
      metrics={rows:count,cellH:s.lineH};
    }else if(s.mode==='genkou'){
      const vertical=s.genkouDir==='v', cols=vertical?s.genkouCount/20:20, rows=vertical?20:s.genkouCount/20, gap=1.5;
      const cell=Math.min((contentW-(vertical?(cols-1)*gap:0))/cols,(availH-(vertical?0:(rows-1)*gap))/rows);
      const ww=cols*cell+(vertical?(cols-1)*gap:0),hh=rows*cell+(vertical?0:(rows-1)*gap);
      const x=left+(contentW-ww)/2,y=top+(availH-hh)/2;
      for(let j=0;j<(vertical?cols:rows);j++){
        const xx=x+(vertical?j*(cell+gap):0), yy=y+(vertical?0:j*(cell+gap));
        box(xx,yy,vertical?cell:20*cell,vertical?20*cell:cell,s.genkouColor,0.45);
        for(let i=1;i<20;i++)vertical?line(xx,yy+i*cell,xx+cell,yy+i*cell,s.genkouColor,0.23):line(xx+i*cell,yy,xx+i*cell,yy+cell,s.genkouColor,0.23);
        if(s.centerDot)for(let i=0;i<20;i++)dots.push({x:xx+(vertical?0.5:i+0.5)*cell,y:yy+(vertical?i+0.5:0.5)*cell,r:0.22,color:ink(s.genkouColor)});
      }
      metrics={cols,rows,cells:cols*rows,cellW:cell,cellH:cell,gap};
    }else{
      const step=s.graphStep, cols=Math.floor(contentW/step),rows=Math.floor(availH/step);
      const x=left+(contentW-cols*step)/2,y=top+(availH-rows*step)/2;
      for(let c=0;c<=cols;c++)line(x+c*step,y,x+c*step,y+rows*step,s.graphColor,s.graphBold&&(c%5===0||c===cols)?0.38:0.16);
      for(let r=0;r<=rows;r++)line(x,y+r*step,x+cols*step,y+r*step,s.graphColor,s.graphBold&&(r%5===0||r===rows)?0.38:0.16);
      metrics={cols,rows,cells:cols*rows,cellW:step,cellH:step};
    }
    if(metrics.cellW&&metrics.cellW<5)warnings.push('マスが5mm未満です。必要に応じて用紙・マス数を変更してください。');
    return {w,h,lines,labels,dots,metrics,warnings};
  }
  // PDF 1.4, vector geometry and optional JPEG labels supplied by the browser.
  const ascii=s=>Uint8Array.from(s,c=>c.charCodeAt(0));
  const concat=parts=>{const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let pos=0;for(const p of parts){out.set(p,pos);pos+=p.length;}return out;};
  const f=v=>Number(v.toFixed(4)).toString(), pt=v=>f(v*72/25.4), rgb=c=>[1,3,5].map(i=>f(parseInt(c.slice(i,i+2),16)/255)).join(' ');
  function buildPdf(pages){
    if(!Array.isArray(pages)||!pages.length||pages.length>10)throw new Error('ページ数が範囲外です。');
    const objects=[null,null,null], pageIds=[];
    const add=x=>{objects.push(typeof x==='string'?ascii(x):x);return objects.length-1;};
    const stream=(dictionary,bytes)=>concat([ascii('<< '+dictionary+' /Length '+bytes.length+' >>\nstream\n'),bytes,ascii('\nendstream')]);
    for(const page of pages){
      const l=page.layout;let commands='1 J 1 j\n', xobjects=[];
      for(const q of l.lines){commands+=`${rgb(q.color)} RG ${pt(q.width)} w [${q.dash.map(pt).join(' ')}] 0 d ${pt(q.x1)} ${pt(l.h-q.y1)} m ${pt(q.x2)} ${pt(l.h-q.y2)} l S\n`;}
      for(const d of l.dots){const x=d.x,y=l.h-d.y,r=d.r,k=r*0.55228475;commands+=`${rgb(d.color)} rg ${pt(x+r)} ${pt(y)} m ${pt(x+r)} ${pt(y+k)} ${pt(x+k)} ${pt(y+r)} ${pt(x)} ${pt(y+r)} c ${pt(x-k)} ${pt(y+r)} ${pt(x-r)} ${pt(y+k)} ${pt(x-r)} ${pt(y)} c ${pt(x-r)} ${pt(y-k)} ${pt(x-k)} ${pt(y-r)} ${pt(x)} ${pt(y-r)} c ${pt(x+k)} ${pt(y-r)} ${pt(x+r)} ${pt(y-k)} ${pt(x+r)} ${pt(y)} c f\n`;}
      for(const [i,img] of (page.images||[]).entries()){
        const id=add(stream(`/Type /XObject /Subtype /Image /Width ${img.pixelW} /Height ${img.pixelH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`,img.bytes));
        const name='Im'+i;xobjects.push('/'+name+' '+id+' 0 R');
        commands+=`q ${pt(img.w)} 0 0 ${pt(img.h)} ${pt(img.x)} ${pt(l.h-img.y-img.h)} cm /${name} Do Q\n`;
      }
      const contentId=add(stream('',ascii(commands)));
      const pageId=add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pt(l.w)} ${pt(l.h)}] /Resources << /XObject << ${xobjects.join(' ')} >> >> /Contents ${contentId} 0 R >>`);
      pageIds.push(pageId);
    }
    objects[1]=ascii('<< /Type /Catalog /Pages 2 0 R >>');
    objects[2]=ascii(`<< /Type /Pages /Count ${pageIds.length} /Kids [${pageIds.map(i=>i+' 0 R').join(' ')}] >>`);
    const parts=[ascii('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n')], offsets=[0];let pos=parts[0].length;
    for(let i=1;i<objects.length;i++){offsets[i]=pos;const block=concat([ascii(`${i} 0 obj\n`),objects[i],ascii('\nendobj\n')]);parts.push(block);pos+=block.length;}
    parts.push(ascii(`xref\n0 ${objects.length}\n0000000000 65535 f \n${offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${pos}\n%%EOF\n`));
    return concat(parts);
  }
  return {appId,schemaVersion,defaults,presets,paperSizes,normalize,pack,unpack,layout,buildPdf};
})();
