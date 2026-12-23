// 動態強弱圖：167隻優先跟進股票，120個交易日逐日重算（公開版不含持倉數量／止蝕）
let DATA=null, day=119, axisX='rs1', axisY='meta', selected='PLTR', timer=null, query='';
const esc=v=>String(v??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=(n,d=2)=>n==null||!Number.isFinite(+n)?'—':Number(n).toFixed(d);
function decode(){const f=DATA.point_fields;for(const t in DATA.series){DATA.series[t]=DATA.series[t].map(a=>Object.fromEntries(f.map((k,i)=>[k,a[i]])))}}
async function load(){if(DATA)return DATA;DATA=await fetch('./dynamic-data.json').then(r=>r.json());decode();day=DATA.dates.length-1;if(!DATA.series[selected])selected=Object.keys(DATA.series)[0];return DATA}
export function dynamicPage(){return `<div class="notice">120個交易日動態強弱圖（2026-07-06 至 2026-12-22）· 167隻優先跟進股票 · RS為573隻內百分位 · M.E.T.A. x/8（TL未核實）· 公開版不含持倉數量及止蝕位 · 數據截至12-22收市，非即時報價。</div><div id="dynRoot"><div class="empty">載入動態數據…</div></div>`}
function pointAt(t,d){const pts=DATA.series[t];let best=null;for(const p of pts){if(p.d<=d)best=p;else break}return best&&best.d===d?best:null}
function scatter(){
  const W=900,H=460,L=55,R=20,T=18,B=45,rows=[];
  for(const t in DATA.series){const p=pointAt(t,day);if(!p)continue;const x=p[axisX];let y=axisY==='meta'?p.meta:p.meta-(pointAt(t,Math.max(0,day-20))?.meta??p.meta);if(x==null||y==null)continue;rows.push({t,p,x,y})}
  const yMin=axisY==='meta'?-0.4:-4,yMax=axisY==='meta'?8.4:4;
  const xx=v=>L+v/100*(W-L-R),yy=v=>T+(yMax-v)*(H-T-B)/(yMax-yMin);
  let s=`<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block" role="img">`;
  for(let v=0;v<=100;v+=25)s+=`<line x1="${xx(v)}" y1="${T}" x2="${xx(v)}" y2="${H-B}" stroke="#26364a"/><text x="${xx(v)}" y="${H-18}" fill="#9bacc0" text-anchor="middle" font-size="12">${v}</text>`;
  const yTicks=axisY==='meta'?[0,2,4,6,8]:[-4,-2,0,2,4];
  for(const v of yTicks)s+=`<line x1="${L}" y1="${yy(v)}" x2="${W-R}" y2="${yy(v)}" stroke="#26364a"/><text x="${L-8}" y="${yy(v)+4}" fill="#9bacc0" text-anchor="end" font-size="12">${v}</text>`;
  s+=`<line x1="${xx(50)}" y1="${T}" x2="${xx(50)}" y2="${H-B}" stroke="#e0b85c" stroke-dasharray="5 5"/>`;
  if(axisY==='meta')s+=`<line x1="${L}" y1="${yy(6)}" x2="${W-R}" y2="${yy(6)}" stroke="#52d5a3" stroke-dasharray="5 5"/><text x="${W-R}" y="${yy(6)-6}" fill="#52d5a3" text-anchor="end" font-size="12">入場級 ≥6/8</text>`;
  for(const r of rows){const col=r.p.stage==='Stage 2'?'#52d5a3':r.p.stage==='Stage 4'?'#f38b8b':r.p.stage==='Stage 3'?'#ed9972':'#e0b85c';const sel=r.t===selected;s+=`<circle data-dyn-stock="${r.t}" cx="${xx(r.x)}" cy="${yy(r.y)}" r="${sel?7:4}" fill="${col}" fill-opacity="${sel?1:.72}" stroke="${sel?'#fff':'none'}" style="cursor:pointer"><title>${r.t} ${DATA.dates[day]} RS ${fmt(r.x,0)} M.E.T.A. ${r.p.meta}/8 ${esc(r.p.stage)} ${esc(r.p.cls)}</title></circle>`;if(sel||r.p.meta>=7)s+=`<text x="${xx(r.x)+8}" y="${yy(r.y)+4}" fill="#e7f0f8" font-size="12" font-weight="${sel?800:500}">${r.t}</text>`}
  s+=`<text x="${W/2}" y="${H-2}" fill="#9bacc0" text-anchor="middle" font-size="12">${axisX==='rs1'?'RS1（1個月相對強度百分位）':'RS3（3個月相對強度百分位）'}</text></svg>`;
  return s;
}
function line(rows,series,min,max){
  const W=560,H=205,L=48,R=18,T=15,B=32,vals=rows.flatMap(r=>series.map(s=>r[s.key]).filter(v=>v!=null));
  if(!vals.length)return '<div class="empty">未有數據</div>';
  min=min??Math.min(...vals);max=max??Math.max(...vals);if(max===min){max+=1;min-=1}
  const xx=i=>L+i*(W-L-R)/Math.max(1,rows.length-1),yy=v=>T+(max-v)*(H-T-B)/(max-min);
  let s=`<svg class="chart" viewBox="0 0 ${W} ${H}">`;
  for(let i=0;i<=4;i++){const v=min+(max-min)*i/4;s+=`<line x1="${L}" y1="${yy(v)}" x2="${W-R}" y2="${yy(v)}" stroke="#304258"/><text x="${L-7}" y="${yy(v)+4}" fill="#9bacc0" text-anchor="end" font-size="11">${fmt(v,Math.abs(v)<10?1:0)}</text>`}
  rows.forEach((r,i)=>{if(i%20===0||i===rows.length-1)s+=`<text x="${xx(i)}" y="${H-8}" fill="#9bacc0" text-anchor="middle" font-size="11">${DATA.dates[r.d].slice(5)}</text>`});
  for(const ser of series){const pts=rows.map((r,i)=>r[ser.key]==null?null:`${xx(i)},${yy(r[ser.key])}`).filter(Boolean).join(' ');s+=`<polyline fill="none" stroke="${ser.color}" stroke-width="2.4" points="${pts}"/>`}
  s+='</svg><div class="legend">'+series.map(x=>`<span><i style="background:${x.color}"></i>${x.label}</span>`).join('')+'</div>';
  return s;
}
function detail(){
  const rows=(DATA.series[selected]||[]).filter(p=>p.d<=day),p=rows.at(-1);if(!p)return '';
  return `<div class="panel"><div class="split"><h2>${esc(selected)} 強弱變化</h2><span class="pill">${DATA.dates[day]} · ${esc(p.stage)} · ${esc(p.cls)} · M.E.T.A. ${p.meta}/8</span></div>
  <div class="kpi" style="margin:14px 0"><div class="card"><div class="label">收市</div><div class="big">$${fmt(p.c)}</div><div class="small">${p.chg>0?'+':''}${fmt(p.chg)}%</div></div><div class="card"><div class="label">Pivot距離</div><div class="big">${fmt(p.dist,1)}%</div><div class="small">pivot $${fmt(p.pivot)}</div></div><div class="card"><div class="label">RS1 / RS3</div><div class="big">${fmt(p.rs1,0)} / ${fmt(p.rs3,0)}</div><div class="small">量倍 ${fmt(p.vr)}x</div></div></div>
  <div class="section"><div class="panel"><h3>股價與平均線</h3>${line(rows,[{key:'c',label:'收市',color:'#52d5a3'},{key:'ma20',label:'20日線',color:'#71b8ff'},{key:'ma50',label:'50日線',color:'#f3c76b'},{key:'ma200',label:'200日線',color:'#f38b8b'}])}</div>
  <div class="panel"><h3>M.E.T.A. 與分項</h3>${line(rows,[{key:'meta',label:'總分 x/8',color:'#52d5a3'},{key:'T',label:'T',color:'#71b8ff'},{key:'H',label:'H',color:'#f3c76b'},{key:'MA',label:'MA',color:'#ed9972'},{key:'V',label:'V',color:'#c4a7f5'}],0,8)}</div></div>
  <div class="panel"><h3>相對強度 RS</h3>${line(rows,[{key:'rs1',label:'RS1',color:'#52d5a3'},{key:'rs3',label:'RS3',color:'#71b8ff'}],0,100)}</div></div>`;
}
function draw(){
  const root=document.querySelector('#dynRoot');if(!root||!DATA)return;
  const tickers=Object.keys(DATA.series).filter(t=>!query||t.includes(query)).sort();
  root.innerHTML=`<div class="toolbar"><button id="dynPlay" class="primary">${timer?'暫停':'播放'}</button><input id="dynDay" type="range" min="0" max="${DATA.dates.length-1}" value="${day}" style="flex:1;min-width:160px"><b>${DATA.dates[day]}</b>
  <select id="dynX"><option value="rs1" ${axisX==='rs1'?'selected':''}>RS1</option><option value="rs3" ${axisX==='rs3'?'selected':''}>RS3</option></select>
  <select id="dynY"><option value="meta" ${axisY==='meta'?'selected':''}>M.E.T.A. 分數</option><option value="chg" ${axisY==='chg'?'selected':''}>M.E.T.A. 20日變化</option></select>
  <input id="dynSearch" placeholder="搜尋代號" value="${esc(query)}" style="min-width:120px">
  <select id="dynTicker">${tickers.map(t=>`<option ${t===selected?'selected':''}>${t}</option>`).join('')}</select></div>
  <div class="panel"><h2>強弱輪動圖</h2><p class="small">右上＝相對強度高、M.E.T.A.高；顏色：Stage 2綠、Stage 1黃、Stage 3橙、Stage 4紅。撳圓點睇個股。</p>${scatter()}</div>
  <div style="height:16px"></div>${detail()}`;
  root.querySelector('#dynDay').oninput=e=>{day=+e.target.value;draw()};
  root.querySelector('#dynX').onchange=e=>{axisX=e.target.value;draw()};
  root.querySelector('#dynY').onchange=e=>{axisY=e.target.value;draw()};
  root.querySelector('#dynTicker').onchange=e=>{selected=e.target.value;draw()};
  root.querySelector('#dynSearch').oninput=e=>{query=e.target.value.toUpperCase();const pos=e.target.selectionStart;draw();const el=root.querySelector('#dynSearch');el.focus();el.setSelectionRange(pos,pos)};
  root.querySelector('#dynPlay').onclick=()=>{if(timer){clearInterval(timer);timer=null;draw();return}if(day>=DATA.dates.length-1)day=0;timer=setInterval(()=>{day++;if(day>=DATA.dates.length-1){day=DATA.dates.length-1;clearInterval(timer);timer=null}draw()},180);draw()};
  root.querySelectorAll('[data-dyn-stock]').forEach(el=>el.onclick=()=>{selected=el.dataset.dynStock;draw()});
}
export async function mountDynamic(){try{await load();draw()}catch(e){const r=document.querySelector('#dynRoot');if(r)r.innerHTML='<div class="empty">動態數據載入失敗：'+esc(e.message)+'</div>'}}
