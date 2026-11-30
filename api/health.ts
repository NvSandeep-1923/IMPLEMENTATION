import { adaptWebHandler } from "./_adapter";
function handler(_req:Request){return Response.json({ok:true,service:'trafficconnect-api',timestamp:new Date().toISOString(),providers:{tomtom:Boolean(process.env.TOMTOM_API_KEY)}});}
export default adaptWebHandler(handler);
