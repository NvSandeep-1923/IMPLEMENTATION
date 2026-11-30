import { adaptWebHandler } from "./_adapter";
import {createClient} from '@supabase/supabase-js';
const corridors:Record<string,{name:string;point:[number,number]}[]>={
 Chennai:[{name:'Anna Salai',point:[13.043,80.252]},{name:'Old Mahabalipuram Road',point:[12.964,80.245]},{name:'Kathipara Junction',point:[13.011,80.201]},{name:'GST Road',point:[12.98,80.164]}],
 Mumbai:[{name:'Western Express Highway',point:[19.12,72.84]},{name:'Eastern Express Highway',point:[19.08,72.88]},{name:'Bandra Kurla Complex',point:[19.06,72.86]},{name:'SCLR',point:[19.07,72.88]}],
 Delhi:[{name:'Ring Road',point:[28.59,77.22]},{name:'NH 48',point:[28.55,77.09]},{name:'Outer Ring Road',point:[28.58,77.15]},{name:'Connaught Place',point:[28.63,77.22]}],
 Bengaluru:[{name:'Outer Ring Road',point:[12.93,77.69]},{name:'Marathahalli',point:[12.95,77.70]},{name:'Hosur Road',point:[12.91,77.60]},{name:'M G Road',point:[12.97,77.60]}],
 Hyderabad:[{name:'Outer Ring Road',point:[17.42,78.55]},{name:'HITEC City',point:[17.44,78.38]},{name:'Jubilee Hills',point:[17.43,78.41]},{name:'Necklace Road',point:[17.42,78.47]}],
 Kolkata:[{name:'EM Bypass',point:[22.53,88.40]},{name:'Park Street',point:[22.55,88.35]},{name:'VIP Road',point:[22.61,88.42]},{name:'Howrah Bridge',point:[22.59,88.35]}],
 Pune:[{name:'Mumbai–Pune Highway',point:[18.57,73.79]},{name:'F C Road',point:[18.52,73.84]},{name:'Nagar Road',point:[18.57,73.91]},{name:'Baner Road',point:[18.56,73.78]}]
};
async function handler(req:Request){
 if(req.method!=='POST')return Response.json({error:'Method not allowed'},{status:405});
 const token=(req.headers.get('authorization')||'').replace(/^Bearer\s+/i,'');if(!token)return Response.json({error:'Authentication required'},{status:401});
 const url=process.env.SUPABASE_URL||process.env.VITE_SUPABASE_URL,anon=process.env.SUPABASE_ANON_KEY||process.env.VITE_SUPABASE_ANON_KEY,service=process.env.SUPABASE_SERVICE_ROLE_KEY,key=process.env.TOMTOM_API_KEY;
 if(!url||!anon||!service)return Response.json({error:'Supabase server credentials are not configured'},{status:503});if(!key)return Response.json({error:'TomTom server key is not configured'},{status:503});
 const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});const {data:authData,error:authError}=await auth.auth.getUser(token);if(authError||!authData.user)return Response.json({error:'Invalid or expired session'},{status:401});
 const city=new URL(req.url).searchParams.get('city')||'Chennai',points=corridors[city];if(!points)return Response.json({error:'Unsupported city'},{status:400});
 const results=await Promise.all(points.map(async c=>{const q=new URLSearchParams({key,point:c.point[0]+','+c.point[1],unit:'KMPH'});const r=await fetch('https://api.tomtom.com/traffic/services/4/flowSegmentData/absolute/10/json?'+q.toString());if(!r.ok)return null;const payload=await r.json();const d=payload.flowSegmentData;if(!d)return null;const ratio=d.freeFlowSpeed>0?Math.max(0,Math.min(100,Math.round(d.currentSpeed/d.freeFlowSpeed*100))):0;return {city,corridor_name:c.name,flow_index:ratio,average_speed_kmh:Number(d.currentSpeed)||null,congestion_level:ratio>=75?'smooth':ratio>=40?'moderate':'heavy',provider:'tomtom-flow'};}));
 const rows=results.filter(Boolean);if(!rows.length)return Response.json({error:'No traffic flow segments were returned for this city. Check the TomTom key and API permissions.'},{status:502});
 const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});const {data,error}=await admin.from('city_traffic_snapshots').insert(rows).select('id');if(error)return Response.json({error:'Unable to save corridor snapshots',details:error.message},{status:502});
 return Response.json({ok:true,city,created:data?.length||rows.length,observed_at:new Date().toISOString()});
}

export default adaptWebHandler(handler);
