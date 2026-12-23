import {validateListing,dedupe} from './rank.mjs';

export const providerEndpoint='https://sy-mcp.squareyards.com/mcp/external';
export const providerEnabled=env=>env.SQUARE_YARDS_PUBLIC_DISPLAY_AUTHORIZED==='true';
const boundedString=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
export function searchInput(input){
 const location=boundedString(input?.location,120);
 const maxPrice=Number(input?.maxPrice);
 if(!location||location.length<2||!Number.isInteger(maxPrice)||maxPrice<1000||maxPrice>10000000)throw Error('Enter a city or neighborhood and a valid monthly budget.');
 const args={listingType:'Rent',propertyTypeName:'Apartment',location,maxPrice,page:1,size:20};
 const bhk=Number(input?.bhk);
 if(Number.isInteger(bhk)&&bhk>=1&&bhk<=4)args.bedrooms=bhk+' BHK';
 return args;
}
function sourceUrl(row){
 for(const candidate of [row.url,row.listingUrl,row.propertyUrl,row.sourceUrl,row.canonicalUrl]){
  if(typeof candidate!=='string')continue;
  try{const url=new URL(candidate);if(url.protocol==='https:'&&(url.hostname==='squareyards.com'||url.hostname.endsWith('.squareyards.com'))&&!url.username&&!url.password&&url.pathname!=='/')return url.toString()}catch{}
 }
 return null;
}
const whole=v=>typeof v==='number'&&Number.isInteger(v)&&v>=0?v:null;
const furnishing=v=>({furnished:'Fully furnished','fully furnished':'Fully furnished','semi-furnished':'Semi furnished','semi furnished':'Semi furnished',unfurnished:'Unfurnished'})[String(v??'').toLowerCase()]??'Unknown';
export function normalizeRows(result,{observedAt=new Date().toISOString().slice(0,10)}={}){
 if(result?.ok!==true||!Array.isArray(result.listings))throw Error('Property provider returned an unexpected response.');
 const valid=[];
 for(const row of result.listings.slice(0,50)){
  if(!row||row.priceOnRequest===true||row.dataQualityFlag||!row.id||typeof row.price!=='number'||row.price<=0)continue;
  const url=sourceUrl(row);if(!url)continue;
  const bhk=typeof row.bhk==='number'?row.bhk:Number(/^([1-9])\s*BHK$/i.exec(String(row.bhk??''))?.[1]);
  try{valid.push(validateListing({
   id:'squareyards:'+String(row.id),title:boundedString(row.title,120),city:boundedString(row.city,120),area:boundedString(row.locality,120),bhk,rent:row.price,maintenance:whole(row.maintenance),deposit:whole(row.deposit),sqft:whole(row.areaSqft),furnishing:furnishing(row.furnishing),amenities:Array.isArray(row.amenities)?row.amenities:[],source:url,date:observedAt,notes:['Square Yards search result; rent and availability must be confirmed on the original listing.']
  }))}catch{}
 }
 return dedupe(valid);
}
async function readRpc(response,id){
 if(!response.ok)throw Error('Provider transport unavailable');
 const mime=response.headers.get('content-type')||'';
 if(mime.includes('application/json')){
  const msg=await response.json();if(msg.id!==id||msg.error)throw Error('Provider RPC failed');return msg.result;
 }
 if(!mime.includes('text/event-stream')||!response.body)throw Error('Unsupported provider response');
 const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='';
 try{while(true){const {value,done}=await reader.read();buffer+=decoder.decode(value,{stream:!done});if(buffer.length>2_000_000)throw Error('Provider response too large');
  let boundary;while((boundary=buffer.search(/\r?\n\r?\n/))>=0){
   const event=buffer.slice(0,boundary);buffer=buffer.slice(boundary).replace(/^\r?\n\r?\n/,'');
   const text=event.split(/\r?\n/).filter(l=>l.startsWith('data:')).map(l=>l.slice(5).trim()).join('\n');if(!text)continue;
   const msg=JSON.parse(text);if(msg.id===id){if(msg.error)throw Error('Provider RPC failed');return msg.result}
  }
  if(done)throw Error('Provider stream ended before response');
 }}finally{await reader.cancel().catch(()=>{})}
}
export async function querySquareYards(args,{fetcher=fetch,signal=AbortSignal.timeout(18000)}={}){
 let session,version='2025-03-26';
 async function send(method,params,id){
  const headers={'Content-Type':'application/json',Accept:'application/json, text/event-stream'};
  if(session)headers['Mcp-Session-Id']=session;
  if(method!=='initialize')headers['MCP-Protocol-Version']=version;
  const res=await fetcher(providerEndpoint,{method:'POST',headers,body:JSON.stringify({jsonrpc:'2.0',...(id==null?{}:{id}),method,params}),signal});
  const sessionId=res.headers.get('mcp-session-id');if(sessionId)session=sessionId;
  if(id==null){if(!res.ok)throw Error('Provider initialization failed');await res.body?.cancel();return}
  return readRpc(res,id);
 }
 const init=await send('initialize',{protocolVersion:version,capabilities:{},clientInfo:{name:'MetroNest',version:'1.1.0'}},1);
 if(typeof init?.protocolVersion!=='string')throw Error('Provider protocol negotiation failed');version=init.protocolVersion;
 await send('notifications/initialized',{},null);
 try{
  const out=await send('tools/call',{name:'search_properties',arguments:args},2);
  if(out?.isError)throw Error('Provider search failed');
  let data=out?.structuredContent;
  if(!data){const value=out?.content?.find(c=>c.type==='text')?.text;if(!value)throw Error('Provider returned no structured listing data');data=JSON.parse(value)}
  if(data?.ok!==true&&data?.ambiguous)throw Error('Location is ambiguous; specify city and neighborhood.');
  return {listings:normalizeRows(data),total:Number.isInteger(data.total)?data.total:null};
 }finally{
  if(session){try{await fetcher(providerEndpoint,{method:'DELETE',headers:{'Mcp-Session-Id':session,'MCP-Protocol-Version':version},signal})}catch{}}
 }
}
