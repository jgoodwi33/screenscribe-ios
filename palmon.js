/* Palmon/Apex capture parser. All values are OCR candidates, not game calculations. */
(function(root){
'use strict';
const labels=[
 ['equipmentPower',/^(?:palmon\s+)?equipment\s*(?:power)?$/i],
 ['palmitePower',/^palmite\s*(?:power)?$/i],
 ['desertTechPower',/^desert\s+tech(?:nology)?\s*(?:power)?$/i],
 ['squadPower',/^squad\s*(?:combat\s*)?power$/i],
 ['campPower',/^camp\s*(?:combat\s*)?power$/i],
 ['combatPower',/^(?:total\s+)?(?:combat\s+)?power$/i],
 ['attack',/^(?:total\s+|base\s+|palmon\s+|squad\s+)?(?:attack|atk)(?:\s*(?:bonus|boost|increase))?$/i],
 ['defense',/^(?:total\s+|base\s+|palmon\s+|squad\s+)?(?:defen[cs]e|def)(?:\s*(?:bonus|boost|increase))?$/i],
 ['hp',/^(?:total\s+|base\s+|palmon\s+|squad\s+)?(?:hp|health|hit points)(?:\s*(?:bonus|boost|increase))?$/i],
 ['damage',/^(?:total\s+)?(?:damage|damage dealt|damage reduction|damage bonus|skill damage|normal attack damage)$/i],
 ['healing',/^(?:total\s+)?(?:healing|healing done|healing bonus)$/i],
 ['speed',/^(?:attack\s+|movement\s+)?speed$/i],
 ['critical',/^(?:crit(?:ical)?(?:\s+(?:hit|rate|damage|chance))?)$/i],
 ['level',/^(?:palmon\s+|boss\s+|equipment\s+|palmite\s+)?(?:level|lv\.?|lvl\.?)$/i],
 ['quantity',/^(?:quantity|amount|owned|available|inventory)$/i],
 ['stars',/^stars?$/i],
 ['rank',/^rank$/i],
 ['score',/^(?:total\s+)?(?:score|points)$/i],
 ['shards',/^(?:palmite\s+)?shards?$/i]
];
const numberSource='[+−-]?(?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d+)?\\s*(?:%|[KMB](?![a-z]))?';
const valueRE=new RegExp('^('+numberSource+')$','i');
function numeric(str){const raw=String(str).trim();if(!valueRE.test(raw))return null;const compact=raw.replace(/[,\s]/g,'').replace('−','-');const suffix=compact.slice(-1).toUpperCase();const n=Number(compact.replace(/[%KMB]$/i,''));if(!Number.isFinite(n))return null;return {raw,value:n*({K:1e3,M:1e6,B:1e9}[suffix]||1),unit:suffix==='%'?'percent':/[KMB]/.test(suffix)?suffix:'number'};}
function typeOf(raw){const types=[];if(/apex showdown|battle report|qualifiers schedule|match found/i.test(raw))types.push('apex');if(/palmite|shard|conquest skill/i.test(raw))types.push('palmite');if(/equipment|enhance|reforge/i.test(raw))types.push('equipment');if(/desert tech/i.test(raw))types.push('desert-tech');if(/boss/i.test(raw))types.push('boss');if(/edit squads|squad lineup|deploy .*palmon/i.test(raw))types.push('squad');if(/palmon|attack|defense|\bHP\b/i.test(raw))types.push('stats');return types.length?types:['unclassified'];}
function cleanLabel(s){return s.replace(/[:：=|]+$/,'').trim();}
function parse(raw,confidence=0){const rows=String(raw).split(/\r?\n/).map((t,i)=>({t:t.trim(),line:i+1})).filter(x=>x.t);const metrics=[],unassigned=[],bonuses=[];const used=new Set();
for(let i=0;i<rows.length;i++){const {t,line}=rows[i];
const bonus=t.match(/(?:deploy\s+)?(electric|fire|earth|water)\s+palmon\s*[x×]?\s*(\d+)/i);if(bonus)bonuses.push({element:bonus[1].toLowerCase(),count:Number(bonus[2]),line,raw:t});
const m=t.match(new RegExp('^(.*?)\\s*[:：=|]?\\s+('+numberSource+')\\s*$','i'))||t.match(new RegExp('^(.*?)[:：=]\\s*('+numberSource+')\\s*$','i'));
let label=m?cleanLabel(m[1]):cleanLabel(t),v=m?numeric(m[2]):null;let found=labels.find(([,re])=>re.test(label));if(!found){const lv=t.match(/^(?:lv\.?|lvl\.?|level)\s*(\d+)$/i);if(lv){found=['level'];label='Level';v=numeric(lv[1]);}}
if(found&&!v&&i+1<rows.length){const n=numeric(rows[i+1].t);if(n){v=n;used.add(rows[i+1].line);}}
if(found&&v){metrics.push({field:found[0],label,...v,line,review:true,reason:'OCR candidate; verify against source frame'});used.add(line);}
}
for(const {t,line} of rows){if(!used.has(line)&&/\d/.test(t))unassigned.push({line,raw:t});}
return {screenTypes:typeOf(raw),metrics,elementCounts:bonuses,unassignedNumericLines:unassigned,ocrConfidence:Math.round(confidence),review:true};}
function summary(f){const lines=['Screen: '+f.screenTypes.join(', ')];if(f.context)lines.push('Capture label: '+f.context);if(f.metrics.length){lines.push('Detected values (verify):',...f.metrics.map(m=>'- '+m.label+': '+m.raw+' [line '+m.line+']'));}if(f.elementCounts.length)lines.push('Detected elemental counts: '+f.elementCounts.map(b=>b.element+' ×'+b.count).join(', '));return lines.join('\n');}

/* Compile one Palmon per recording; retain all original frames separately. */
const bonusLabels=['Palmon Bonus','Level Bonus','Star Level Bonus','Bloodmoon Surge Bonus','Trait Bonus','Position Bonus','Promising Bonus','Palmon Evolution Bonus','Universal Evolution Bonus','Mount Bonus','Achievement Bonus',"Explorer's Gear Bonus",'Palmon Equipment Bonus','Skin Bonus','Building Skin Bonus','Camp Skin Bonus','March Skin Bonus','Palmite Bonus','Camp Building Bonus','Totem Bonus','Camp Bonus','Tech Bonus','Other Bonus','Dream Isle Bonus','Non-deployed Palmon Bonus','VIP Bonus','Lifetime Privilege Bonus','Same-type Lineup Bonus','Avatar Frame Bonus'];
const topLabels=['Palmon Bonus','Palmon Evolution Bonus','Mount Bonus','Achievement Bonus',"Explorer's Gear Bonus",'Palmon Equipment Bonus','Skin Bonus','Palmite Bonus','Camp Building Bonus','Tech Bonus','Other Bonus'];
function rowsOf(raw){return String(raw||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);}
function readInt(s){
 s=String(s||'').trim().replace(/[ ]+/g,'').replace(/^[|:]+/,'').replace(/[QqOo°®)]+$/,'');
 // Expand-icon OCR may append a zero to a comma-delimited number.
 if(/^\d{1,3}(?:,\d{3})*,\d{3}0$/.test(s))s=s.slice(0,-1);
 if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(s))return null;
 const n=Number(s.replace(/,/g,''));return Number.isSafeInteger(n)?n:null;
}
function nearNumber(rows,i){for(let j=i+1;j<Math.min(i+4,rows.length);j++){const n=readInt(rows[j]);if(n!==null)return n;if(/[a-z]{3}/i.test(rows[j]))break;}return null;}
function header(raw){
 const rows=rowsOf(raw);let output=null;
 for(let i=0;i+4<rows.length;i++){
 if(!/^lvl$/i.test(rows[i])||!/^attack$/i.test(rows[i+1])||!/^defen[cs]e$/i.test(rows[i+2])||!/^hp$/i.test(rows[i+3]))continue;
 const line=rows.slice(i+4,i+7).join(' ').replace(/,\s+/g,',').replace(/\s+,/g,',').replace(/([/|\s])a(?=\d{2},\d{3},\d{3})/gi,(_,prefix)=>prefix+'4');
 const m=line.match(/^(\d{3})(?:[05%])?[\s/|)]+(\d{1,3}(?:,\d{3})+)[\s/|]+(\d{1,3}(?:,\d{3})+)[\s/|]+(\d{1,3}(?:,\d{3})+)/);
 if(m){output={level:Number(m[1]),attack:readInt(m[2]),defense:readInt(m[3]),hp:readInt(m[4])};for(const row of (/\bTotal\s+(?:Palmon|Ralmon|Palgen)\s+(?:Attack|Defen[cs]e|HP)\b/i.test(raw)?[]:rows.slice(Math.max(0,i-4),i).reverse())){const pm=row.match(/^[¥$]?\s*(\d{1,3}(?:,\d{3})+)$/);if(pm&&readInt(pm[1])>=1000000&&!Object.values(output).includes(readInt(pm[1]))){output.power=readInt(pm[1]);break;}}}
 }
 return output;
}
function breakdown(raw){
 const rows=rowsOf(raw);
 const i=rows.findIndex(x=>/\bTotal\s+(?:Palmon|Ralmon|Palgen)\s+(?:Attack|Defen[cs]e|HP)\b/i.test(x));
 if(i<0)return null;
 const m=rows[i].match(/\b(Attack|Defen[cs]e|HP)\b/i); const stat=m[1].toLowerCase().replace('defence','defense');
 let total=nearNumber(rows,i);const before=readInt(rows[i-1]);if((total===null||total<10000)&&before!==null&&before>=10000)total=before;
 const values=[];
 for(let j=i+1;j<rows.length;j++){
 if(/^lvl$/i.test(rows[j]))break;
 const label=bonusLabels.find(s=>s.toLowerCase()===cleanLabel(rows[j]).toLowerCase());
 if(!label)continue;
 const v=nearNumber(rows,j);if(v!==null)values.push({label,value:v});
 }
 return {stat,total,values};
}
function tally(map,k,v,time,confidence){if(v==null)return;const key=String(v);const field=map[k]||(map[k]={});const r=field[key]||(field[key]={value:v,count:0,first:time,last:time,confidence:0});r.count++;r.last=time;r.confidence=Math.max(r.confidence,confidence||0);}
function pick(map){const a=Object.values(map||{}).sort((a,b)=>b.count-a.count||b.confidence-a.confidence);if(!a.length)return null;return {...a[0],alternatives:a.slice(1).map(x=>({value:x.value,count:x.count}))};}
function skillText(raw){
 const rows=rowsOf(raw);const i=rows.findIndex(x=>/^(?:Deals\b|Allied\b|All allied\b|Gains\b|Thunder Devourer effect\b)/i.test(x));if(i<0)return null;
 const a=[];for(let j=i;j<Math.min(i+7,rows.length);j++){if(/Skill\s*(?:Ascension|maxed)|^Equipment$|^Skills$|^Attributes$/i.test(rows[j]))break;a.push(rows[j]);if(/[.!]$/.test(rows[j]))break;}
 return a.join(' ').replace(/\s+/g,' ');
}
function compile(records){
 const files=[];let file=null,group=null;
 for(const r of records){if(!file||file.file!==r.file){file={file:r.file,label:r.fields?.context||'',groups:[],skills:{},traits:{},unassigned:0};files.push(file);group=null;}
 const h=header(r.raw),b=breakdown(r.raw),skill=skillText(r.raw);
 if(skill)tally(file.skills,'text',skill,r.time,r.confidence);
 for(const row of rowsOf(r.raw)){const m=row.match(/^(?:S[sS]?\s+)?(Warlike|Vigorous|Blessed|Belligerent)$/i);if(m)tally(file.traits,m[1].toLowerCase(),m[1],r.time,r.confidence);}
 // Use full profile header for state transitions, not an individual noisy number.
 if(h){const key=[h.level,h.attack,h.defense,h.hp].join(':');
 if(!group||group.key!==key){group=file.groups.find(g=>g.key===key);if(!group){group={key,header:h,first:r.time,last:r.time,headerReads:0,fields:{},bonuses:{attack:{},defense:{},hp:{}}};file.groups.push(group);}}
 group.headerReads++;group.last=r.time;for(const [k,v] of Object.entries(h))tally(group.fields,k,v,r.time,r.confidence);}
 if(b){if(!group||b.total!==group.header[b.stat]){const matching=file.groups.filter(g=>g.header[b.stat]===b.total);if(matching.length===1)group=matching[0];else {file.unassigned++;continue;}}
 group.last=r.time;for(const v of b.values)tally(group.bonuses[b.stat],v.label,v.value,r.time,r.confidence);}
 }
 return files.map(f=>({file:f.file,label:f.label,unassignedBreakdowns:f.unassigned,traits:Object.keys(f.traits),skills:Object.values(f.skills.text||{}).sort((a,b)=>b.count-a.count),configurations:f.groups.map(g=>{const fields=Object.fromEntries(Object.entries(g.fields).map(([k,v])=>[k,pick(v)]));const breakdowns={};for(const stat of ['attack','defense','hp']){const values=Object.fromEntries(Object.entries(g.bonuses[stat]).map(([k,v])=>[k,pick(v)]));const missing=topLabels.filter(k=>!values[k]);const sum=topLabels.reduce((s,k)=>s+(values[k]?.value||0),0);const residual=g.header[stat]-sum;breakdowns[stat]={values,topLevelSum:sum,missingTopLevel:missing,residual,check:missing.length===0&&residual===0?'exact':missing.length&&residual===0?'missing categories sum to zero (not individually verified)':'review'};}return {first:g.first,last:g.last,headerReads:g.headerReads,fields,breakdowns};})}));
}
function compiledText(records){const out=['PALMON CAPTURE — OCR candidates; one Palmon per file. Raw frame export is retained.'];
for(const f of compile(records)){out.push('\n'+f.file+' | '+(f.label||'Unlabeled capture'));if(f.traits.length)out.push('Traits: '+f.traits.join(', '));for(const [i,g] of f.configurations.entries()){out.push('Configuration '+(i+1)+(g.headerReads===1?' [single profile read — verify]':'')+' ('+g.first.toFixed(1)+'–'+g.last.toFixed(1)+'s; '+g.headerReads+' profile reads; verify equipment/Palmite state)');out.push(Object.entries(g.fields).map(([k,v])=>k+'='+v.value.toLocaleString('en-US')).join(' | '));for(const [stat,b] of Object.entries(g.breakdowns)){if(!Object.keys(b.values).length)continue;out.push(stat.toUpperCase()+' breakdown: '+Object.entries(b.values).map(([k,v])=>k+'='+v.value.toLocaleString('en-US')+(v.alternatives.length?' [alternatives: '+v.alternatives.map(a=>a.value).join('/')+']':'')).join('; '));out.push('Check: '+b.check+'; difference '+b.residual.toLocaleString('en-US')+(b.missingTopLevel.length?'; missing '+b.missingTopLevel.join(', '):''));}}
 if(f.skills.length)out.push('Skill text candidates (similar OCR variants retained):',...f.skills.slice(0,30).map(s=>'- '+s.value+' ('+s.count+' reads)'));
 if(f.unassignedBreakdowns)out.push('Unassigned breakdown frames: '+f.unassignedBreakdowns+' (raw export for review).');
 if(!f.configurations.length)out.push('No full profile row recovered; original OCR follows:',...records.filter(r=>r.file===f.file).map(r=>'['+r.time.toFixed(1)+'s] '+r.text));}
return out.join('\n');}

const api={parse,numeric,summary,compile,compiledText,header,breakdown};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PalmonCapture=api;
})(typeof globalThis!=='undefined'?globalThis:this);