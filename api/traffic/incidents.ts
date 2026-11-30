import { adaptWebHandler } from "./_adapter";
async function handler(req:Request){
 const key=process.env.TOMTOM_API_KEY;
 const url=new URL(req.url);
 const bbox=url.searchParams.get('bbox')||'80.15,12.80,80.35,13.20';
 if(!/^-?\d+(\.\d+)?,-?\d+(\.\d+)?,-?\d+(\.\d+)?,-?\d+(\.\d+)?$/.test(bbox))return Response.json({error:'Invalid bounding box'},{status:400});
 if(!key)return Response.json({mode:'demo',live:false,message:'TomTom API key is not configured.',incidents:[]});
 const fields='{incidents{type,geometry,properties{iconCategory,magnitudeOfDelay,events,from,to,delay,roadNumbers,timeValidity}}}';
 const q=new URLSearchParams({key,bbox,language:'en-GB',timeValidityFilter:'present',fields});
 const response=await fetch('https://api.tomtom.com/traffic/services/5/incidentDetails?'+q.toString());
 if(!response.ok)return Response.json({error:'Traffic provider request failed',providerStatus:response.status},{status:502});
 const data=await response.json();
 const incidents=(data.incidents||[]).map((item:any,index:number)=>({id:String(item.id||index),type:item.properties?.iconCategory,kind:item.properties?.iconCategory,delay:item.properties?.delay??0,from:item.properties?.from??'',to:item.properties?.to??'',roadNumbers:item.properties?.roadNumbers??[],severity:item.properties?.magnitudeOfDelay??0,point:item.geometry?.coordinates?.[0]??null,events:item.properties?.events??[]}));
 return Response.json({mode:'live',live:true,incidents,data},{headers:{'Cache-Control':'s-maxage=30, stale-while-revalidate=60'}});
}
export default adaptWebHandler(handler);
