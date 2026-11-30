import {useEffect,useState,type ReactNode} from 'react';
import {Navigate,Route,Routes,useLocation} from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import Dashboard from './pages/Dashboard';
import RoutesPage from './pages/Routes';
import Traffic from './pages/Traffic';
import Tracking from './pages/Tracking';
import Alerts from './pages/Alerts';
import History from './pages/History';
import SettingsPage from './pages/Settings';
import CityInsights from './pages/CityInsights';
import Assistant from './pages/Assistant';
import Placeholder from './pages/Placeholder';
import Auth from './pages/Auth';
import Landing from './pages/Landing';
import {supabase} from './lib/supabase';

function Protected({children}:{children:ReactNode}){
 const [status,setStatus]=useState<'loading'|'authenticated'|'signed-out'|'preview'>(supabase?'loading':'preview');
 useEffect(()=>{
  if(!supabase){setStatus('preview');return}
  let active=true;
  supabase.auth.getSession().then(({data})=>{if(active)setStatus(data.session?'authenticated':'signed-out')});
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>setStatus(session?'authenticated':'signed-out'));
  return()=>{active=false;subscription.unsubscribe()};
 },[]);
 if(status==='loading')return <div className="loading-screen">Opening your mobility workspace…</div>;
 if(status==='signed-out')return <Navigate to="/login" replace/>;
 return children;
}
function Workspace(){
 const [menu,setMenu]=useState(false);
 const [dark,setDark]=useState(true);
 useEffect(()=>{document.documentElement.dataset.theme=dark?'dark':'light'},[dark]);
 return <div className="app-shell"><Sidebar open={menu} onClose={()=>setMenu(false)}/><main className="main-area"><Topbar onMenu={()=>setMenu(true)} dark={dark} onTheme={()=>setDark(v=>!v)}/><div className="page-content"><Routes><Route path="/dashboard" element={<Dashboard/>}/><Route path="/routes" element={<RoutesPage/>}/><Route path="/traffic" element={<Traffic/>}/><Route path="/tracking" element={<Tracking/>}/><Route path="/alerts" element={<Alerts/>}/><Route path="/history" element={<History/>}/><Route path="/settings" element={<SettingsPage/>}/><Route path="/city-insights" element={<CityInsights/>}/><Route path="/assistant" element={<Assistant/>}/><Route path="*" element={<Placeholder/>}/></Routes></div><footer className="app-footer"><span>© 2026 TrafficConnect</span><span>{supabase?'Secure citizen workspace':'Preview mode · sample data'}</span></footer></main></div>;
}
export default function App(){
 const location=useLocation();
 if(location.pathname==='/login'||location.pathname==='/register')return <Auth register={location.pathname==='/register'}/>;
 if(location.pathname==='/')return <Landing/>;
 return <Protected><Workspace/></Protected>;
}
