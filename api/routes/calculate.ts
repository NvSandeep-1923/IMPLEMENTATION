import { adaptWebHandler } from "./_adapter";
async function handler(req:Request){
 if(req.method!=='POST')return Response.json({error:'Method not allowed'},{status:405});
 let body:any;try{body=await req.json()}catch{return Response.json({error:'Invalid JSON'},{status:400})}
 const valid=(p:any)=>Array.isArray(p)&&p.length===2&&p.every((n:any)=>typeof n==='number'&&Number.isFinite(n));
 if(!valid(body.origin)||!valid(body.destination))return Response.json({error:'origin and destination must be [longitude, latitude] numeric pairs'},{status:400});
 const modes=['car','truck','taxi','bus','van','motorcycle','bicycle','pedestrian'];
 const mode=modes.includes(body.travelMode)?body.travelMode:'car';
 const avoid=Array.isArray(body.avoid)?body.avoid.filter((x:string)=>['tollRoads','motorways','ferries','unpavedRoads'].includes(x)):undefined;
 const key=process.env.TOMTOM_API_KEY;
 if(!key)return Response.json({live:false,mode:'demo',message:'Configure TOMTOM_API_KEY to enable live routes.'});
 const [originLon,originLat]=body.origin,[destinationLon,destinationLat]=body.destination;
 const q=new URLSearchParams({key,traffic:'true',travelMode:mode,routeType:'fast',maxAlternatives:'2',computeTravelTimeFor:'all',instructionsType:'text',language:'en-GB'});
 if(avoid?.length)q.set('avoid',avoid.join(','));
 const path=originLat+','+originLon+':'+destinationLat+','+destinationLon;
 const response=await fetch('https://api.tomtom.com/routing/1/calculateRoute/'+path+'/json?'+q.toString());
 if(!response.ok)return Response.json({error:'Routing provider request failed',providerStatus:response.status},{status:502});
 return Response.json({live:true,mode:'live',data:await response.json()},{headers:{'Cache-Control':'no-store'}});
}
export default adaptWebHandler(handler);
