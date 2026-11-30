import { adaptWebHandler } from "./_adapter";
import {createClient} from '@supabase/supabase-js';
const bounds:Record<string,string>={Chennai:'80.15,12.80,80.35,13.20',Mumbai:'72.75,18.85,72.98,19.30',Delhi:'76.80,28.40,77.40,28.90',Bengaluru:'77.45,12.80,77.75,13.15',Hyderabad:'78.30,17.25,78.65,17.55',Kolkata:'88.25,22.45,88.50,22.70',Pune:'73.75,18.40,73.98,18.65'};
type Message={role:'user'|'assistant';content:string};
async function handler(req:Request){
 if(req.method!=='POST')return Response.json({error:'Method not allowed'},{status:405});
 const token=(req.headers.get('authorization')||'').replace(/^Bearer\s+/i,'');if(!token)return Response.json({error:'Authentication required'},{status:401});
 const supabaseUrl=process.env.SUPABASE_URL||process.env.VITE_SUPABASE_URL,anon=process.env.SUPABASE_ANON_KEY||process.env.VITE_SUPABASE_ANON_KEY;
 if(!supabaseUrl||!anon)return Response.json({error:'Supabase authentication is not configured'},{status:503});
 const auth=createClient(supabaseUrl,anon,{auth:{persistSession:false,autoRefreshToken:false}});const {data,error}=await auth.auth.getUser(token);if(error||!data.user)return Response.json({error:'Invalid or expired session'},{status:401});
 const providerKey=process.env.AI_PROVIDER_API_KEY,base=(process.env.AI_PROVIDER_BASE_URL||'').replace(/\/+$/,''),model=process.env.AI_MODEL;
 if(!providerKey||!base||!model)return Response.json({error:'Configure AI_PROVIDER_API_KEY, AI_PROVIDER_BASE_URL and AI_MODEL in Vercel to enable the AI assistant.'},{status:503});
 let body:any;try{body=await req.json()}catch{return Response.json({error:'Invalid JSON body'},{status:400})}
 const city=typeof body.city==='string'&&bounds[body.city]?body.city:'Chennai';
 const messages:Message[]=Array.isArray(body.messages)?body.messages.filter((m:any)=>m&&['user','assistant'].includes(m.role)&&typeof m.content==='string'&&m.content.length<=2000).slice(-8):[];
 if(!messages.length||messages[messages.length-1].role!=='user')return Response.json({error:'A user message is required'},{status:400});
 let trafficContext='Live TomTom traffic data is not available for this request.';
 const tomtom=process.env.TOMTOM_API_KEY;
 if(tomtom){try{const q=new URLSearchParams({key:tomtom,bbox:bounds[city],language:'en-GB',timeValidityFilter:'present',fields:'{incidents{properties{iconCategory,magnitudeOfDelay,events,from,to,delay,roadNumbers}}}'});const r=await fetch('https://api.tomtom.com/traffic/services/5/incidentDetails?'+q.toString());if(r.ok){const result=await r.json();const rows=(result.incidents||[]).slice(0,35).map((x:any)=>({category:x.properties?.iconCategory,from:x.properties?.from,to:x.properties?.to,delaySeconds:x.properties?.delay,roads:x.properties?.roadNumbers,description:x.properties?.events?.[0]?.description}));trafficContext=JSON.stringify({source:'TomTom live traffic incidents',city,observedAt:new Date().toISOString(),incidentCount:rows.length,incidents:rows});}}catch{/* Traffic context remains explicitly unavailable. */}}
 const system='You are TrafficConnect Mobility Assistant for citizens in Indian metropolitan cities. Help with route planning, congestion interpretation, road-safety-aware travel choices and using TrafficConnect. The only live traffic context you may rely on is the JSON appended below. Never invent incidents, road closures, current travel times, provider availability or forecasts. If the context is unavailable or lacks a requested road, state that clearly and suggest checking the live map. Do not claim to control traffic signals or dispatch emergency services. For emergencies, tell the user to contact local emergency services. Distinguish measured provider facts from general suggestions. Give concise actionable answers. Selected city: '+city+'. Traffic context: '+trafficContext;
 const endpoint=base.endsWith('/chat/completions')?base:base+'/chat/completions';
 const response=await fetch(endpoint,{method:'POST',headers:{Authorization:'Bearer '+providerKey,'Content-Type':'application/json'},body:JSON.stringify({model,messages:[{role:'system',content:system},...messages],temperature:0.2,max_tokens:650})});
 if(!response.ok)return Response.json({error:'AI provider request failed',providerStatus:response.status},{status:502});
 const result=await response.json();const answer=result.choices?.[0]?.message?.content;
 if(typeof answer!=='string'||!answer.trim())return Response.json({error:'AI provider returned no answer'},{status:502});
 return Response.json({answer,city,trafficContextAvailable:trafficContext.includes('TomTom live traffic incidents'),model});
}

export default adaptWebHandler(handler);
