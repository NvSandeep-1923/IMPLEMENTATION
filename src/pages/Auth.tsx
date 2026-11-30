import {useState,type FormEvent} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {Gauge,LockKeyhole,Mail,ArrowRight} from 'lucide-react';
import {supabase,isSupabaseConfigured} from '../lib/supabase';
export default function Auth({register=false}:{register?:boolean}){
 const [email,setEmail]=useState('');
 const [password,setPassword]=useState('');
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState('');
 const nav=useNavigate();
 async function submit(e:FormEvent){
  e.preventDefault();
  if(!supabase){setMessage('Authentication is not configured yet. Add the Supabase project URL and publishable key to the deployment environment.');return}
  setBusy(true);setMessage('');
  const result=register?await supabase.auth.signUp({email,password}):await supabase.auth.signInWithPassword({email,password});
  setBusy(false);
  if(result.error)setMessage(result.error.message);
  else if(register)setMessage('Your account was created. Check your email to verify it before signing in.');
  else nav('/dashboard');
 }
 return <div className="auth-page"><div className="auth-card"><Link to="/" className="brand auth-brand"><div className="brand-mark"><Gauge size={20}/></div><strong>traffic<span>connect</span></strong></Link><div className="eyebrow">YOUR CITY. YOUR JOURNEY.</div><h1>{register?'Create your account':'Welcome back.'}</h1><p>{register?'Join a smarter way to move through your city.':'Sign in to your personal mobility workspace.'}</p><form onSubmit={submit}><label>Email address</label><div className="auth-input"><Mail size={17}/><input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></div><label>Password</label><div className="auth-input"><LockKeyhole size={17}/><input type="password" autoComplete={register?'new-password':'current-password'} minLength={8} required value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters"/></div><button disabled={busy} className="button-primary auth-submit">{busy?'Please wait…':register?'Create account':'Sign in'} <ArrowRight size={16}/></button></form>{message&&<div className="auth-message" role="status">{message}</div>}<div className="auth-switch">{register?'Already have an account?':'New to TrafficConnect?'} <Link to={register?'/login':'/register'}>{register?'Sign in':'Create an account'}</Link></div><small className="auth-note">{isSupabaseConfigured?'Secure authentication powered by Supabase':'Preview mode · Supabase setup required'}</small></div></div>;
}
