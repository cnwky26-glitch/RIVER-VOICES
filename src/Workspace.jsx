import { lazy, Suspense, useEffect, useState } from 'react';
import { App as Home } from './App.jsx';
import './product.css';
const Explore=lazy(()=>import('./Explore.jsx').then(module=>({default:module.Explore})));
const Participate=lazy(()=>import('./Participate.jsx').then(module=>({default:module.Participate})));

export function App() {
  const [route,setRoute]=useState(location.pathname+location.search+location.hash);
  useEffect(()=>{const pop=()=>setRoute(location.pathname+location.search+location.hash);addEventListener('popstate',pop);return()=>removeEventListener('popstate',pop);},[]);
  function navigate(url) { history.pushState(null,'',url);setRoute(url);window.scrollTo({top:0,behavior:'instant'}); }
  useEffect(()=>{document.body.dataset.route=route.split(/[?#]/)[0];document.title=route.startsWith('/explore')?'黄河探索 · 河声 River Voices':route.startsWith('/participate')?'公众参与 · 河声 River Voices':'河声 River Voices — 让真实的故事，继续生长';if(route.startsWith('/#'))requestAnimationFrame(()=>document.getElementById(route.slice(2))?.scrollIntoView({behavior:'smooth'}));},[route]);
  const page=route.startsWith('/explore')?<Explore navigate={navigate} route={route}/>:route.startsWith('/participate')?<Participate navigate={navigate} route={route}/>:<Home onNavigate={navigate}/>;
  return <Suspense fallback={<div className="page-loading">正在连接故事……</div>}>{page}</Suspense>;
}
