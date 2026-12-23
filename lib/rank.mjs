const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n);
export {money};
export const monthly=l=>l.rent+(l.maintenance??0);
export const upfront=l=>l.deposit==null||l.maintenance==null?null:monthly(l)+l.deposit;
export const defaults={budget:35000,city:'All cities',area:'',bhk:'Any',furnishing:'Any',amenities:[],work:'',maxCommute:45,weights:{price:35,commute:30,amenities:20,area:15}};
export const availableAmenities=['Lift','Security','Power backup','Parking','Gym','Pool'];
export function validateListing(x){
 if(!x||typeof x!=='object')throw Error('Listing must be an object');
 for(const k of ['title','city','area'])if(typeof x[k]!=='string'||!x[k].trim()||x[k].length>120)throw Error('Missing or invalid '+k);
 if(!Number.isInteger(x.rent)||x.rent<=0||x.rent>10000000)throw Error('Rent must be a positive whole number');
 for(const k of ['maintenance','deposit','sqft'])if(x[k]!=null&&(!Number.isInteger(x[k])||x[k]<0||x[k]>10000000))throw Error('Invalid '+k);
 if(!Number.isInteger(x.bhk)||x.bhk<1||x.bhk>12)throw Error('Invalid bedrooms');
 let url;try{url=new URL(x.source)}catch{throw Error('A source URL is required')}
 if(!['https:','http:'].includes(url.protocol)||url.username||url.password)throw Error('Use a public listing URL');
 return {id:String(x.id??crypto.randomUUID()).slice(0,100),title:x.title.trim(),city:x.city.trim(),area:x.area.trim(),bhk:x.bhk,rent:x.rent,maintenance:x.maintenance??null,deposit:x.deposit??null,sqft:x.sqft??null,furnishing:typeof x.furnishing==='string'?x.furnishing.slice(0,40):'Unknown',amenities:Array.isArray(x.amenities)?x.amenities.filter(a=>availableAmenities.includes(a)):[],source:url.toString(),date:typeof x.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)?x.date:null,notes:Array.isArray(x.notes)?x.notes.filter(n=>typeof n==='string').slice(0,6).map(n=>n.slice(0,300)):[]};
}
export function rank(list, p=defaults, commutes={}){
 const budget=Number(p.budget); if(!Number.isFinite(budget)||budget<=0)return [];
 return list.filter(l=>(p.city==='All cities'||p.city===l.city)&& (p.bhk==='Any'||Number(p.bhk)===l.bhk)&&(p.furnishing==='Any'||p.furnishing===l.furnishing)&& monthly(l)<=budget)
 .map(l=>{
  const commute=Number.isFinite(commutes[l.id])?commutes[l.id]:null;
  const factors=[
   ['Price',Math.max(0,100*(1-monthly(l)/budget)),p.weights.price],
   ['Commute',commute==null?null:Math.max(0,100*(1-commute/p.maxCommute)),p.weights.commute],
   ['Amenities',p.amenities.length?100*p.amenities.filter(a=>l.amenities.includes(a)).length/p.amenities.length:null,p.weights.amenities],
   ['Area',p.area.trim()?((l.area+' '+l.city).toLowerCase().includes(p.area.trim().toLowerCase())?100:0):null,p.weights.area]
  ];
  const used=factors.filter(([,v,w])=>v!==null&&w>0);
  const weight=used.reduce((s,[,,w])=>s+w,0);
  const score=weight?Math.round(used.reduce((s,[,v,w])=>s+v*w,0)/weight):null;
  const evidence=[{type:'pro',text:money(monthly(l))+' '+(l.maintenance==null?'minimum known cost':'known monthly cost')+' within budget.'}];
  if(l.amenities.length)evidence.push({type:'pro',text:l.amenities.join(', ')+' advertised.'});
  if(commute!=null)evidence.push({type:commute<=p.maxCommute?'pro':'con',text:'Estimated commute: '+Math.round(commute)+' minutes.'});
  else evidence.push({type:'flag',text:'Commute time not verified; excluded from score.'});
  if(l.maintenance==null)evidence.push({type:'flag',text:'Maintenance unknown; actual cost may exceed budget.'});
  if(l.deposit==null)evidence.push({type:'flag',text:'Deposit unknown; confirm move-in cost.'});
  else if(l.deposit>l.rent*2)evidence.push({type:'flag',text:'Deposit exceeds two months of base rent.'});
  if(p.amenities.length){let missing=p.amenities.filter(a=>!l.amenities.includes(a));if(missing.length)evidence.push({type:'con',text:'Not documented: '+missing.join(', ')+'.'});}
  for(const note of l.notes??[])evidence.push({type:'flag',text:note});
  if(!l.date)evidence.push({type:'flag',text:'Source date missing; independently verify listing.'});
  evidence.push({type:'flag',text:'Rental availability and owner identity are not independently verified.'});
  return {...l,score,factors,weight,commute,evidence:evidence.map((e,i)=>({...e,id:i}))};
 }).sort((a,b)=>(b.score??-1)-(a.score??-1)||monthly(a)-monthly(b)||a.id.localeCompare(b.id));
}
export function dedupe(items){const seen=new Set();return items.filter(x=>{let k=x.source.replace(/\/$/,'').split('?')[0];if(seen.has(k))return false;seen.add(k);return true;});}
export function shortlistCsv(list){
 const rows=list.map(l=>[l.title,l.city,l.area,l.rent,l.maintenance??'',l.deposit??'',monthly(l),l.score??'',l.source]);
 const q=v=>'"'+String(v).replace(/^[=+@\-\t\r]/,"'$&").replaceAll('"','""')+'"';
 return [['Listing','City','Area','Rent','Maintenance','Deposit','Known monthly cost','Score','Source'],...rows].map(r=>r.map(q).join(',')).join('\r\n');
}
