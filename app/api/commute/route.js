import {permitted} from '../../../lib/rate-limit.mjs';
export async function POST(req){
 if(!permitted(req,'commute',4))return Response.json({error:'Too many requests. Retry in a minute.'},{status:429});
 if(!process.env.GOOGLE_MAPS_API_KEY)return Response.json({error:'Google Routes key is not configured.'},{status:503});
 try{const body=await req.json();const {destination,listings}=body;if(typeof destination!=='string'||!destination.trim()||destination.length>200||!Array.isArray(listings)||listings.length>15||!listings.length||listings.some(x=>typeof x.address!=='string'||x.address.length>300||typeof x.id!=='string'))return Response.json({error:'Invalid route request'},{status:400});
 const r=await fetch('https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix',{method:'POST',headers:{'Content-Type':'application/json','X-Goog-Api-Key':process.env.GOOGLE_MAPS_API_KEY,'X-Goog-FieldMask':'originIndex,destinationIndex,duration,condition,status'},body:JSON.stringify({origins:listings.map(x=>({waypoint:{address:x.address}})),destinations:[{waypoint:{address:destination}}],travelMode:'DRIVE',routingPreference:'TRAFFIC_AWARE'}),signal:AbortSignal.timeout(12000)});
 if(!r.ok)return Response.json({error:'Google Routes request failed; verify key, billing and addresses.'},{status:502});const data=await r.json();const commutes={};for(const x of data){if(x.condition==='ROUTE_EXISTS'&&typeof x.duration==='string'&&/^\d+(\.\d+)?s$/.test(x.duration)&&listings[x.originIndex??0])commutes[listings[x.originIndex??0].id]=Math.round(Number(x.duration.slice(0,-1))/60);}return Response.json({commutes});
 }catch{return Response.json({error:'Route lookup failed; no estimated data substituted.'},{status:502})}
}
