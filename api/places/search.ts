import { adaptWebHandler } from "./_adapter";
async function handler(req:Request){
 const url=new URL(req.url);const query=(url.searchParams.get('q')||'').trim();
 if(query.length<2||query.length>120)return Response.json({error:'Search query must contain 2–120 characters'},{status:400});
 const key=process.env.TOMTOM_API_KEY;
 if(!key)return Response.json({live:false,mode:'demo',message:'Configure TOMTOM_API_KEY to enable live place search.',results:[]});
 const q=new URLSearchParams({key,countrySet:'IN',limit:'6',language:'en-GB',typeahead:'true'});
 const bias=url.searchParams.get('lat')&&url.searchParams.get('lon')?{lat:url.searchParams.get('lat')!,lon:url.searchParams.get('lon')!}:null;
 if(bias){q.set('lat',bias.lat);q.set('lon',bias.lon);q.set('radius','50000');}
 const response=await fetch('https://api.tomtom.com/search/2/search/'+encodeURIComponent(query)+'.json?'+q.toString());
 if(!response.ok)return Response.json({error:'Place search provider failed',providerStatus:response.status},{status:502});
 const data=await response.json();
 return Response.json({live:true,mode:'live',results:(data.results||[]).map((item:any)=>({id:item.id,label:item.poi?.name||item.address?.freeformAddress||query,address:item.address?.freeformAddress||'',position:{lat:item.position?.lat,lon:item.position?.lon},type:item.type}))},{headers:{'Cache-Control':'s-maxage=300, stale-while-revalidate=900'}});
}
export default adaptWebHandler(handler);
