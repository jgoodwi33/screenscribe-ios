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
const api={parse,numeric,summary};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PalmonCapture=api;
})(typeof globalThis!=='undefined'?globalThis:this);