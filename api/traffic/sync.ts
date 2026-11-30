import { adaptWebHandler } from "./_adapter";
import {createClient} from '@supabase/supabase-js';
const bounds:Record<string,string>={Chennai:'80.15,12.80,80.35,13.20',Mumbai:'72.75,18.85,72.98,19.30',Delhi:'76.80,28.40,77.40,28.90',Bengaluru:'77.45,12.80,77.75,13.15',Hyderabad:'78.30,17.25,78.65,17.55',Kolkata:'88.25,22.45,88.50,22.70',Pune:'73.75,18.40,73.98,18.65'};
function category(code:number){return ({1:'accident',2:'fog',3:'danger',4:'rain',5:'frost',6:'jam',7:'lane-closed',8:'road-closed',9:'roadworks',10:'wind',11:'flooding',14:'broken-down-vehicle'} as Record<number,string>)[code]||'other';}
async function handler(req:Request){
 if(req.method!=='POST')return Response.json({error:'Method not allowed'},{status:405});
 const token=(req.headers.get('authorization')||'').replace(/^Bearer\s+/i,'');
 if(!token)return Response.json({error:'Authentication required'},{status:401});
 const url=process.env.SUPABASE_URL||process.env.VITE_SUPABASE_URL;
 const anon=process.env.SUPABASE_ANON_KEY||process.env.VITE_SUPABASE_ANON_KEY;
 const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
 const tomtom=process.env.TOMTOM_API_KEY;
 if(!url||!anon||!service)return Response.json({error:'Supabase server credentials are not configured'},{status:503});
 if(!tomtom)return Response.json({error:'TomTom server key is not configured'},{status:503});
 const authClient=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:authData,error:authError}=await authClient.auth.getUser(token);
 if(authError||!authData.user)return Response.json({error:'Invalid or expired session'},{status:401});
 const requestUrl=new URL(req.url);const city=requestUrl.searchParams.get('city')||'Chennai';const bbox=bounds[city];
 if(!bbox)return Response.json({error:'Unsupported city'},{status:400});
 const fields='{incidents{type,geometry,properties{iconCategory,magnitudeOfDelay,events,from,to,delay,roadNumbers,timeValidity}}}';
 const query=new URLSearchParams({key:tomtom,bbox,language:'en-GB',timeValidityFilter:'present',fields});
 const provider=await fetch('https://api.tomtom.com/traffic/services/5/incidentDetails?'+query.toString());
 if(!provider.ok)return Response.json({error:'TomTom traffic request failed',providerStatus:provider.status},{status:502});
 const payload=await provider.json();const observedAt=new Date().toISOString();
 const rows=(payload.incidents||[]).map((incident:any)=>{
  const p=incident.properties||{};const events=p.events||[];const event=events[0]||{};
  const coordinates=incident.geometry?.type==='Point'?incident.geometry.coordinates:incident.geometry?.coordinates?.[0];
  const longitude=Array.isArray(coordinates)?Number(coordinates[0]):null;
  const latitude=Array.isArray(coordinates)?Number(coordinates[1]):null;
  const magnitude=Number(p.magnitudeOfDelay||0);
  const severity=magnitude>=4?'critical':magnitude>=3?'high':magnitude>=2?'medium':'low';
  const road=[p.from,p.to].filter(Boolean).join(' to ')||(p.roadNumbers||[]).join(', ');
  return {provider_id:'tomtom:'+String(incident.id),city,category:category(Number(p.iconCategory||0)),severity,title:event.description||'Traffic incident',description:event.description||null,road_name:road||null,latitude:Number.isFinite(latitude)?latitude:null,longitude:Number.isFinite(longitude)?longitude:null,delay_seconds:Number(p.delay||0)||null,source:'tomtom',observed_at:observedAt};
 });
 if(rows.length===0)return Response.json({ok:true,city,upserted:0,message:'No current incidents were returned for this area.',observed_at:observedAt});
 const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data,error}=await admin.from('traffic_alerts').upsert(rows,{onConflict:'provider_id'}).select('id');
 if(error)return Response.json({error:'Unable to save traffic incidents',details:error.message},{status:502});
 return Response.json({ok:true,city,upserted:data?.length||rows.length,observed_at:observedAt});
}

export default adaptWebHandler(handler);
