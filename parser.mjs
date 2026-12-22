const num=s=>s==null?null:Number(s.replaceAll(',',''));
const find=(s,r)=>s.match(r)?.[1]??null;
export function parseReport(raw,filename=''){
 const s=raw.replace(/\u00a0/g,' ').replace(/\r/g,'').replace(/\s*\n\s*/g,'\n');
 const f=s.replace(/\s+/g,' ');
 const dt=filename.match(/(20\d\d-\d\d-\d\d)/)?.[1]||f.match(/(20\d\d)年(\d{1,2})月(\d{1,2})日/)?.slice(1).map((x,i)=>i?x.padStart(2,'0'):x).join('-');
 if(!dt)throw Error('找不到報告日期');
 const head=f.slice(0,7500), market={score:num(find(head,/大市\s*(\d+(?:\.\d+)?)\s*\/10/))??num(find(head,/大市強弱\s*(\d+(?:\.\d+)?)\s*\/10/)),mm5:num(find(head,/5日(?:比率)?\s*(\d+\.\d+)/)),mm10:num(find(head,/10日比率(?:升至|升穿1去到|回落至|為)?[：: ]*(\d+\.\d+)/)),t2108:num(find(head,/T2108代理\s*(\d+)%/)),vix:num(find(head,/VIX\s*(\d+\.\d+)/)),formed:null,broken:null};
 const mm=[...head.matchAll(/10日比率(?:升至|升穿1去到|回落至|為)?[：: ]*(\d+\.\d+)/g)].map(m=>Number(m[1])).filter(n=>n<8);if(mm.length)market.mm10=mm[0];
 const cover=head.match(/573隻(?:入面|中)?\s*已突破\s*(\d+)隻[、，, ]+已形成\s*(\d+)隻/);
 const count=f.match(/573分類(?:數量)?[^：:]{0,65}[：:]\s*已突破\s*(\d+)[、，, ]+已形成\s*(\d+)/);
 if(cover||count){market.broken=+((cover||count)[1]);market.formed=+((cover||count)[2]);}
 const stages=f.match(/167隻[^。]{0,80}?[：:]\s*Stage\s*1\s*(\d+)[^。]{0,60}?Stage\s*2\s*(\d+)[^。]{0,60}?Stage\s*3\s*(\d+)[^。]{0,60}?Stage\s*4\s*(\d+)/);
 if(stages)market.stages=stages.slice(1).map(Number);
 const records={};const matches=[...s.matchAll(/(?:^|\n)\s*#[ \t]*\d(?:[ \t]*\d)*[ \t]+([A-Z0-9][A-Z0-9.\-]*)\s+([^\n]*)/g)];
 for(let i=0;i<matches.length;i++){
  const m=matches[i],ticker=m[1],title=m[2],body=s.slice(m.index+m[0].length,matches[i+1]?.index??s.length).slice(0,2400).replace(/\s+/g,' ');
  const cls=find(title,/(已形成|已突破|接近形成|形成中|失效[／/]轉弱)/);
  const sc=title.match(/(\d)\s*\/\s*(1\s*0|8)/);
  const p=body.match(/收市\s*(?:HK)?\$\s*([\d,.]+).*?Stage\s*([1-4])/);
  const pv=body.match(/pivot\s*(?:HK)?\$\s*([\d,.]+).*?(?:成交量|量)\s*([\d.]+)\s*倍/);
  if(!cls||!p||!pv||!sc)continue;
  const invalid=find(body,/失效位\s*(?:HK)?\$\s*([\d,.]+)/)??find(body,/失效\s*（[^）]+）\s*\$\s*([\d,.]+)/);
  const legacy=body.match(/支持\s+Pivot\/阻力\s+失效（[^）]+）\s*\$([\d,.]+)\s*\$([\d,.]+)\s*\$([\d,.]+)/);
  const currentDate=find(body,/收市\s*\$[\d,.]+\s*（[^）]*?(20\d\d-\d\d-\d\d)/);
  const group=title+' '+body.slice(0,250);
  const rec={ticker,currency:ticker==='941'?'HKD':'USD',cls:cls.replace('/','／'),score:+sc[1],denom:+sc[2].replace(/\s/g,''),close:num(p[1]),stage:+p[2],pivot:num(pv[1]),volume:num(pv[2]),invalid:num(invalid??legacy?.[3]),tt:body.includes('TT未通過')?false:body.includes('TT通過')?true:null,priority:/167優先|167清單|167隻|我方167/.test(group),candidate:/9隻候選|我方9隻/.test(group),stale:!!(currentDate&&currentDate!==dt)||/已退市|數據缺口|陳舊數據/.test(title),dataDate:currentDate??dt};
  if(!records[ticker]||rec.priority||rec.candidate)records[ticker]=rec;
 }
 const list=Object.values(records);if(list.length<5)throw Error('未能辨識股票明細；請使用相同格式的文字型 VCP PDF');
 return {date:dt,file:filename,market,stocks:list};
}
