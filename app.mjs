import {engine} from './engine.mjs';
const $=id=>document.getElementById(id);
const KEY='manabitane.masume.settings.v1';
const FONT='"BIZ UDPGothic","BIZ UDゴシック","Hiragino Kaku Gothic ProN","Yu Gothic",Meiryo,sans-serif';
let state=engine.normalize(), blocked=false;
try{const raw=localStorage.getItem(KEY);if(raw!==null){try{state=engine.unpack(JSON.parse(raw));}catch{blocked=true;$('storage-status').textContent='保存データを読み込めませんでした。上書きせず初期値を表示しています。読み込み・初期化で再開できます。';}}else{$('storage-status').textContent='設定を変更すると自動保存します。';}}catch{$('storage-status').textContent='端末の保存機能を利用できません。設定を書き出して保管してください。';}
function save(){if(blocked)return;try{localStorage.setItem(KEY,JSON.stringify(engine.pack(state)));$('storage-status').textContent='この端末に設定を保存しました。';}catch{$('storage-status').textContent='設定を自動保存できません。書き出し機能をご利用ください。';}}
const modes=[['grid','⊞','漢字マス'],['ruled','≡','横罫ノート'],['genkou','▥','原稿用紙'],['graph','▦','方眼紙']];
const modeNames=Object.fromEntries(modes.map(m=>[m[0],m[2]]));
const el=(tag,props={},...children)=>{const e=document.createElement(tag);for(const [k,v] of Object.entries(props)){if(k==='class')e.className=v;else if(k==='text')e.textContent=v;else if(k==='checked')e.checked=v;else if(k==='value')e.value=v;else e.setAttribute(k,String(v));}for(const child of children)e.append(child);return e;};
function change(patch,rebuild=false){state=engine.normalize({...state,...patch});if(rebuild)mount();else render();save();}
function choose(key,title,values){
 const box=el('fieldset',{class:'field',id:'field-'+key},el('legend',{text:title}));const row=el('div',{class:'choice-row'});
 for(const [value,label] of values){const input=el('input',{type:'radio',name:key,value:String(value),checked:state[key]===value});input.addEventListener('change',()=>change({[key]:value},key==='mode'));row.append(el('label',{class:'choice'},input,el('span',{text:label})));}box.append(row);return box;
}
function number(key,title,min,max,step=1){
 const box=el('div',{class:'field',id:'field-'+key},el('label',{for:'num-'+key,text:title}));
 const range=el('input',{type:'range',min,max,step,value:state[key],'aria-label':title+'（スライダー）'});
 const input=el('input',{type:'number',id:'num-'+key,min,max,step,value:state[key]});
 const apply=v=>{change({[key]:v});range.value=state[key];input.value=state[key];};
 range.addEventListener('input',()=>apply(Number(range.value)));input.addEventListener('change',()=>apply(input.value===''?state[key]:Number(input.value)));
 box.append(el('div',{class:'num-row'},range,input));return box;
}
function toggle(key,title){const input=el('input',{type:'checkbox',checked:state[key]});input.addEventListener('change',()=>change({[key]:input.checked}));return el('div',{class:'field',id:'field-'+key},el('label',{class:'toggle'},input,document.createTextNode(title)));}
function color(key,title){const input=el('input',{type:'color',id:'color-'+key,value:state[key]});input.addEventListener('input',()=>change({[key]:input.value}));return el('div',{class:'field',id:'field-'+key},el('label',{for:'color-'+key,text:title}),input);}
function textInput(){const input=el('input',{type:'text',id:'title-input',value:state.title,maxlength:'120',placeholder:'例：漢字練習プリント'});input.addEventListener('input',()=>change({title:input.value}));return el('div',{class:'field'},el('label',{for:'title-input',text:'タイトル（空欄で非表示・60文字まで）'}),input);}
function mount(){
 $('modes').replaceChildren(...modes.map(([id,mark,label])=>{const b=el('button',{type:'button',class:'mode','aria-pressed':state.mode===id},el('span',{class:'mode-mark','aria-hidden':'true',text:mark}),el('span',{text:label}));b.addEventListener('click',()=>{change({mode:id},true);$('modes').children[modes.findIndex(m=>m[0]===id)].focus();});return b;}));
 $('presets').replaceChildren(...engine.presets.map(p=>{const b=el('button',{type:'button',class:'preset',text:p.name});b.append(el('small',{text:p.description}));b.addEventListener('click',()=>{change(p.settings,true);$('presets').children[engine.presets.findIndex(v=>v.id===p.id)].focus();});return b;}));
 $('common-settings').replaceChildren(choose('paper','用紙サイズ',[['A4','A4'],['A3','A3'],['B5','B5'],['B4','B4']]),choose('orientation','用紙の向き',[['portrait','たて'],['landscape','よこ']]),number('margin','用紙余白（mm）',5,30),textInput(),choose('nameField','名前欄',[['top','上'],['bottom','下'],['none','なし']]),toggle('dateField','日付欄を表示'),toggle('mono','白黒印刷用にする'));
 const content={
 grid:()=>[number('cols','横のマス数',4,20),number('rows','縦の行数',2,15),number('rowGap','行間（mm）',0,30),choose('square','マスの形',[[true,'正方形'],[false,'用紙いっぱい']]),toggle('leader','十字の補助線を表示'),choose('leaderStyle','補助線の種類',[['dot','点線'],['dash','破線'],['solid','実線']]),number('outerW','外枠の線幅（mm）',0.2,4,0.1),number('leaderW','補助線の線幅（mm）',0.1,2,0.1),color('gridColor','マス目の色')],
 ruled:()=>[number('lineH','行の高さ（mm）',5,20),toggle('marginLine','左の余白線を表示'),toggle('titleLine','最上部の線を太くする'),number('ruledW','罫線の太さ（mm）',0.2,3,0.1),color('ruledColor','罫線の色'),color('marginColor','余白線の色')],
 genkou:()=>[choose('genkouDir','書く向き',[['v','縦書き'],['h','横書き']]),choose('genkouCount','文字数',[[200,'200字'],[400,'400字']]),toggle('centerDot','各マスの中心点を表示'),toggle('pageNum','ページ番号を表示'),number('pageStart','最初のページ番号',1,999),color('genkouColor','原稿用紙の色')],
 graph:()=>[choose('graphStep','1マスの大きさ',[[5,'5mm'],[10,'10mm']]),toggle('graphBold','5マスごとに太い線'),color('graphColor','方眼の色')]
 };
 $('mode-settings').replaceChildren(...content[state.mode]());
 $('page-settings').replaceChildren(number('pages','出力枚数（1〜10枚）',1,10));
 render();
}
const NS='http://www.w3.org/2000/svg';
const svgEl=(name,attrs)=>{const e=document.createElementNS(NS,name);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));return e;};
const measure=document.createElement('canvas').getContext('2d');
const font=(label,size)=> (label.bold?'700 ':'400 ')+size+'px '+FONT;
function fitLabel(label){
 let size=label.size;measure.font=font(label,size*10);const width=measure.measureText(label.text).width/10;
 if(width>label.maxWidth-1)size*=Math.max(.1,(label.maxWidth-1)/width);
 measure.font=font(label,size*10);const actual=measure.measureText(label.text).width/10;
 return {size,w:Math.min(label.maxWidth,actual+0.8),h:size*1.6};
}
function makeSvg(layout){
 const svg=svgEl('svg',{viewBox:'0 0 '+layout.w+' '+layout.h,xmlns:NS,'aria-hidden':'true'});
 svg.append(svgEl('rect',{x:0,y:0,width:layout.w,height:layout.h,fill:'#ffffff'}));
 for(const q of layout.lines){const attrs={x1:q.x1,y1:q.y1,x2:q.x2,y2:q.y2,stroke:q.color,'stroke-width':q.width,'stroke-linecap':'round'};if(q.dash.length)attrs['stroke-dasharray']=q.dash.join(' ');svg.append(svgEl('line',attrs));}
 for(const d of layout.dots)svg.append(svgEl('circle',{cx:d.x,cy:d.y,r:d.r,fill:d.color}));
 for(const q of layout.labels){const {size}=fitLabel(q);const t=svgEl('text',{x:q.x,y:q.y,fill:q.color,'font-size':size,'font-weight':q.bold?700:400,'font-family':FONT,'dominant-baseline':'central','text-anchor':{left:'start',right:'end',center:'middle'}[q.align]});t.textContent=q.text;svg.append(t);}
 return svg;
}
function render(){
 const l=engine.layout(state),m=l.metrics;
 $('preview-paper').style.setProperty('--max-paper',(l.w>l.h?720:500)+'px');
 $('preview-paper').replaceChildren(makeSvg(l));
 const cells=m.cellW?(m.cols+'列 × '+m.rows+'行・'+m.cells+'マス・'+m.cellW.toFixed(1)+' × '+m.cellH.toFixed(1)+'mm'):(m.rows+'行・行高 '+m.cellH+'mm');
 $('sheet-summary').textContent=cells+(state.pages>1?'・全'+state.pages+'枚（1枚目）':'');
 $('sheet-size').textContent=state.paper+' '+(state.orientation==='portrait'?'たて':'よこ')+' / '+l.w+' × '+l.h+'mm';
 $('preview-paper').setAttribute('aria-label',modeNames[state.mode]+'、'+cells);
 $('warnings').hidden=!l.warnings.length;$('warnings').textContent=l.warnings.join(' ');
 for(const [id,disabled] of [['leaderStyle',!state.leader],['leaderW',!state.leader],['pageStart',!state.pageNum]]){const f=$('field-'+id);if(f)for(const input of f.querySelectorAll('input'))input.disabled=disabled;}
 for(const key of ['gridColor','ruledColor','marginColor','genkouColor','graphColor']){const input=$('color-'+key);if(input)input.disabled=state.mono;}
}
function labelImage(q){
 const {size,w,h}=fitLabel(q), scale=300/25.4, canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.ceil(w*scale));canvas.height=Math.max(1,Math.ceil(h*scale));
 const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle=q.color;ctx.font=font(q,size*scale);ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(q.text,canvas.width/2,canvas.height/2,Math.max(1,(w-.4)*scale));
 const data=canvas.toDataURL('image/jpeg',.98).split(',')[1];const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
 const x=q.align==='left'?q.x:q.align==='right'?q.x-w:q.x-w/2;
 return {bytes,pixelW:canvas.width,pixelH:canvas.height,x,y:q.y-h/2,w,h};
}
function downloadBlob(blob,filename){const url=URL.createObjectURL(blob),a=el('a',{href:url,download:filename});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
$('download').addEventListener('click',()=>{
 const button=$('download');button.disabled=true;
 try{const pages=Array.from({length:state.pages},(_,i)=>{const layout=engine.layout(state,i);return {layout,images:layout.labels.map(labelImage)};});
 const pdf=engine.buildPdf(pages);downloadBlob(new Blob([pdf],{type:'application/pdf'}),modeNames[state.mode]+'_'+state.paper+'_'+(state.orientation==='portrait'?'縦':'横')+'.pdf');$('export-status').textContent='PDFを生成しました。ブラウザーのダウンロードをご確認ください。';}
 catch(err){$('export-status').textContent='PDFの作成に失敗しました。印刷 / PDF保存をお試しください。';console.error(err);}finally{button.disabled=false;}
});
function preparePrint(){
 const first=engine.layout(state);$('print-page').textContent='@page { size: '+first.w+'mm '+first.h+'mm; margin: 0; }';
 $('print-root').replaceChildren(...Array.from({length:state.pages},(_,i)=>{const l=engine.layout(state,i);const page=el('div',{class:'print-sheet'});page.style.width=l.w+'mm';page.style.height=l.h+'mm';page.append(makeSvg(l));return page;}));
}
$('print').addEventListener('click',()=>{preparePrint();window.print();});
window.addEventListener('beforeprint',preparePrint);
window.addEventListener('afterprint',()=>$('print-root').replaceChildren());
$('export-settings').addEventListener('click',()=>downloadBlob(new Blob([JSON.stringify(engine.pack(state),null,2)],{type:'application/json'}),'masume-settings.json'));
$('import-settings').addEventListener('click',()=>$('settings-file').click());
$('settings-file').addEventListener('change',async()=>{
 const file=$('settings-file').files[0];if(!file)return;
 try{if(file.size>100000)throw Error('ファイルが大きすぎます。');const next=engine.unpack(JSON.parse(await file.text()));state=next;blocked=false;mount();save();$('storage-status').textContent='設定を読み込みました。 '+$('storage-status').textContent;}
 catch(err){$('storage-status').textContent='読み込めませんでした。現在の設定は保持されています。 '+err.message;}finally{$('settings-file').value='';}
});
$('reset').addEventListener('click',()=>{if(!window.confirm('現在の設定を初期設定に戻しますか？'))return;blocked=false;state=engine.normalize();mount();save();});
mount();
