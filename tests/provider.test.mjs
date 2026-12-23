import {test} from 'node:test';
import assert from 'node:assert/strict';
import {searchInput,normalizeRows,providerEnabled,querySquareYards} from '../lib/square-yards.mjs';
const sample={id:'42',title:'Synthetic unit for testing only',city:'Noida',locality:'Test neighborhood',bhk:2,price:18000,areaSqft:800,listingUrl:'https://www.squareyards.com/test-only-42'};
test('public integration disabled by default',()=>{assert.equal(providerEnabled({}),false);assert.equal(providerEnabled({SQUARE_YARDS_PUBLIC_DISPLAY_AUTHORIZED:'true'}),true)});
test('valid search uses rental query parameters',()=>assert.deepEqual(searchInput({location:'Noida',maxPrice:20000,bhk:'2'}),{listingType:'Rent',propertyTypeName:'Apartment',location:'Noida',maxPrice:20000,page:1,size:20,bedrooms:'2 BHK'}));
test('invalid search rejected',()=>assert.throws(()=>searchInput({location:'',maxPrice:1})));
test('mapping preserves unknown charges and source',()=>{let [r]=normalizeRows({ok:true,listings:[sample]});assert.equal(r.rent,18000);assert.equal(r.maintenance,null);assert.equal(r.deposit,null);assert.equal(r.source,sample.listingUrl)});
test('invalid prices, links, and flagged data omitted',()=>assert.deepEqual(normalizeRows({ok:true,listings:[{...sample,price:null},{...sample,listingUrl:'javascript:alert(1)'},{...sample,listingUrl:'https://example.com/list'},{...sample,dataQualityFlag:'invalid'},{...sample,listingUrl:undefined}]}),[]));
test('duplicate provider listings collapse',()=>assert.equal(normalizeRows({ok:true,listings:[sample,sample]}).length,1));
test('unexpected payload fails closed',()=>assert.throws(()=>normalizeRows({ok:false,listings:[]})));
test('MCP streamable HTTP handshake, search, session cleanup',async()=>{
 const calls=[];const fetcher=async(url,opt)=>{
  calls.push(opt);
  if(opt.method==='DELETE')return new Response(null,{status:204});
  const body=JSON.parse(opt.body);
  if(body.method==='initialize')return Response.json({jsonrpc:'2.0',id:1,result:{protocolVersion:'2025-03-26'}},{headers:{'Mcp-Session-Id':'test-session'}});
  if(body.method==='notifications/initialized')return new Response(null,{status:202});
  assert.equal(opt.headers['Mcp-Session-Id'],'test-session');assert.equal(body.params.name,'search_properties');
  return new Response('event: message\ndata: '+JSON.stringify({jsonrpc:'2.0',id:2,result:{structuredContent:{ok:true,total:1,listings:[sample]}}})+'\n\n',{headers:{'Content-Type':'text/event-stream'}});
 };
 const out=await querySquareYards(searchInput({location:'Noida',maxPrice:20000}),{fetcher});
 assert.equal(out.listings.length,1);assert.equal(calls.length,4);
});
