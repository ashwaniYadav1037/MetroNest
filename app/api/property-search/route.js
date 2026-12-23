import {providerEnabled,querySquareYards,searchInput} from '../../../lib/square-yards.mjs';
import {permitted} from '../../../lib/rate-limit.mjs';
export const dynamic='force-dynamic';
export async function GET(){
 return Response.json({enabled:providerEnabled(process.env),provider:'Square Yards'});
}
export async function POST(req){
 if(!providerEnabled(process.env))return Response.json({error:'Provider public-display permission is not configured. Add a source-linked listing manually.'},{status:503});
 if(!permitted(req,'property-search',4))return Response.json({error:'Too many searches. Retry in a minute.'},{status:429});
 let args;
 try{args=searchInput(await req.json())}catch(e){return Response.json({error:e.message},{status:400})}
 try{
  const result=await querySquareYards(args);
  return Response.json({...result,provider:'Square Yards',observedAt:new Date().toISOString(),notice:'Only source-linked results with valid rental prices are shown. Confirm availability and price directly.'},{headers:{'Cache-Control':'no-store'}});
 }catch{return Response.json({error:'Property source unavailable or returned invalid data. No listings have been fabricated.'},{status:502})}
}
