import pg from 'pg';
import {validateListing} from '../../../lib/rank.mjs';
export const dynamic='force-dynamic';
export async function GET(){
 if(!process.env.DATABASE_URL)return Response.json({listings:[],mode:'no-database'});
 const pool=new pg.Pool({connectionString:process.env.DATABASE_URL,max:2,connectionTimeoutMillis:3000});
 try{const r=await pool.query('SELECT payload FROM listings WHERE active=true ORDER BY observed_at DESC LIMIT 500');return Response.json({listings:r.rows.flatMap(({payload})=>{try{return [validateListing(payload)]}catch{return []}}),mode:'database'});}
 catch{return Response.json({error:'Listing database unavailable',listings:[]},{status:503})}finally{await pool.end()}
}
