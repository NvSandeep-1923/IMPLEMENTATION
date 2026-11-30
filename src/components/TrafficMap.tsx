import {useEffect,useRef} from 'react';
import {TomTomConfig} from '@tomtom-org/maps-sdk/core';
import {TomTomMap,TrafficFlowModule,TrafficIncidentsModule} from '@tomtom-org/maps-sdk/map';
import 'maplibre-gl/dist/maplibre-gl.css';
import {MapPin,Maximize2,Minus,Plus,RadioTower} from 'lucide-react';
export default function TrafficMap({city='Chennai'}:{city?:string}){
 const ref=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const key=import.meta.env.VITE_TOMTOM_MAP_KEY as string|undefined;\n  const centers:Record<string,[number,number]>={Chennai:[80.25,13.05],Mumbai:[72.88,19.08],Delhi:[77.21,28.61],Bengaluru:[77.59,12.97],Hyderabad:[78.48,17.38],Kolkata:[88.36,22.57],Pune:[73.86,18.52]};\n  const center=centers[city]||centers.Chennai;
  if(!key||!ref.current)return;
  let map:TomTomMap|undefined;
  let cancelled=false;
  const setup=async()=>{
   try{
    TomTomConfig.instance.put({apiKey:key,language:'en-GB'});
    map=new TomTomMap({style:{type:'standard',id:'streetDark',include:['trafficFlow','trafficIncidents']},mapLibre:{container:ref.current!,center,zoom:11}});
    map.mapLibreMap.on('load',async()=>{
     if(cancelled||!map)return;
     try{await TrafficFlowModule.get(map);await TrafficIncidentsModule.get(map);}catch(error){console.error('TomTom traffic layers could not initialize',error);}
    });
   }catch(error){console.error('TomTom map could not initialize',error);}
  };
  void setup();
  return()=>{cancelled=true;map?.mapLibreMap.remove();};
 },[city]);
 const configured=Boolean(import.meta.env.VITE_TOMTOM_MAP_KEY);
 return <div className="map-shell"><div className="map-canvas" ref={ref}>{!configured&&<div className="map-demo"><div className="map-grid"/><svg viewBox="0 0 900 500" preserveAspectRatio="xMidYMid slice"><path d="M-40 370 C160 290 210 330 350 235 S610 160 940 55" className="road road-main"/><path d="M50 -30 C170 100 225 180 260 530" className="road road-main"/><path d="M-20 120 Q240 190 420 110 T920 250" className="road road-secondary"/><path d="M390 -20 Q350 130 510 230 T780 540" className="road road-secondary"/><path d="M-20 420 Q250 280 430 330 T930 420" className="traffic-line traffic-red"/><path d="M50 -30 C170 100 225 180 260 530" className="traffic-line traffic-amber"/><path d="M-20 120 Q240 190 420 110 T920 250" className="traffic-line traffic-green"/><path d="M-40 370 C160 290 210 330 350 235 S610 160 940 55" className="traffic-line traffic-red"/></svg><span className="map-label label-one">ANNA SALAI</span><span className="map-label label-two">TEYNAMPET</span><span className="map-label label-three">OMR</span><span className="map-label label-four">ADYAR</span><span className="map-pin pin-one"><MapPin size={16}/></span><span className="map-pin pin-two"><MapPin size={16}/></span><span className="map-pin pin-three"><MapPin size={16}/></span><div className="map-watermark"><RadioTower size={13}/> MAP PREVIEW · DEMO DATA</div></div>}</div><div className="map-toolbar"><button className="map-control" aria-label="Zoom in"><Plus size={16}/></button><button className="map-control" aria-label="Zoom out"><Minus size={16}/></button><button className="map-control" aria-label="Map controls"><Maximize2 size={15}/></button></div><div className="map-legend"><span><i className="legend-green"/> Smooth</span><span><i className="legend-amber"/> Slow</span><span><i className="legend-red"/> Congested</span></div><div className="map-status"><span className="pulse-dot"/>{configured?'TomTom map · provider key configured':'Preview map'} · '+city+' · IN</div></div>;
}