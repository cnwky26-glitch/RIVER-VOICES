import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, ArrowRight, Check, Compass, Headphones, ListBullets, MagnifyingGlass, MapTrifold, SlidersHorizontal, X } from '@phosphor-icons/react';
import { places, interviews, themes, featuredFor } from './content.js';
import { Person, SiteHeader, StoryDialog } from './ProductUI.jsx';
import { RiverMap } from './RiverMap.jsx';
import { searchInterviews } from './services.js';

export function Explore({navigate,route}) {
  const params=new URL(route,'http://localhost').searchParams;
  const [selected,setSelected]=useState(params.get('region')||'dengkou');
  const [query,setQuery]=useState(''),[group,setGroup]=useState('地区'),[filter,setFilter]=useState('');
  const [view,setView]=useState('map'),[story,setStory]=useState(null);
  const [ask,setAsk]=useState(params.get('q')||''),[answers,setAnswers]=useState([]),[loading,setLoading]=useState(false),[error,setError]=useState('');
  useEffect(()=>{
    const url=new URL(route,'http://localhost');
    if(url.searchParams.has('region'))setSelected(url.searchParams.get('region'));
    if(url.searchParams.has('story'))setStory(places.find(p=>p.id===url.searchParams.get('story'))||null);
    if(url.hash)requestAnimationFrame(()=>document.getElementById(url.hash.slice(1))?.scrollIntoView({behavior:'smooth'}));
  },[route]);
  const filtered=useMemo(()=>places.filter(p=>{
    const search=[p.name,p.title,p.text,...p.themes,...p.transcript.map(t=>`${t.person} ${t.text}`)].join(' ').toLowerCase();
    return (!query.trim()||search.includes(query.trim().toLowerCase()))&&(!filter||(group==='地区'?p.id===filter:group==='人物'?p.transcript.some(t=>t.person===filter):p.themes.includes(filter)));
  }),[query,group,filter]);
  const current=filtered.find(p=>p.id===selected)||filtered[0];
  const recordFor=p=>group==='人物'&&filter?p.transcript.find(t=>t.person===filter):p.transcript.find(t=>query.trim()&&`${t.person} ${t.text}`.includes(query.trim()))||featuredFor(p);
  const options=group==='地区'?places.map(p=>[p.id,p.name]):(group==='人物'?[...new Set(interviews.map(t=>t.person))]:themes).map(x=>[x,x]);
  const contribute=p=>navigate(`/participate?region=${p.id}&story=${p.id}`);
  async function search(question) {
    if(!question.trim())return;
    setLoading(true);setError('');
    try{const result=await searchInterviews(question, '', true);setAnswers(old=>[...old,{question,...result}]);}
    catch(e){setError(e.message);}
    finally{setLoading(false);}
  }
  return <div className="explore-page">
    <SiteHeader navigate={navigate} active="explore"/>
    <main>
      <section className="explore-dashboard">
        <img className="explore-backdrop" src="/assets/river-panorama.png" alt="磴口篇纪录片中的黄河与河套平原"/>
        <div className="explore-intro"><span className="explore-kicker"><Compass size={16}/> EXPLORE THE RIVER</span><h1>沿着黄河，发现<br/>真实发生的故事。</h1><p><span>从一个地方、一位讲述者，</span><span>或一个你关心的问题开始。</span></p>
          <label className="explore-search"><MagnifyingGlass size={23}/><input aria-label="搜索人物、地点或议题" value={query} onChange={e=>setQuery(e.target.value)} placeholder="搜索人物、地点，或者你关心的问题……"/>{query&&<button onClick={()=>setQuery('')} aria-label="清空搜索"><X size={18}/></button>}<span>{filtered.length} 个地区</span></label>
        </div>
        <section className="glass-card map-card" aria-label="故事地图">
          <div className="card-heading"><span><MapTrifold size={17}/> 黄河故事地图</span><div className="segmented small"><button aria-pressed={view==='map'} onClick={()=>setView('map')}><MapTrifold size={14}/>地图</button><button aria-pressed={view==='list'} onClick={()=>setView('list')}><ListBullets size={14}/>列表</button></div></div>
          {view==='map'?<RiverMap places={filtered} selected={current?.id} onSelect={p=>setSelected(p.id)}/>:<div className="region-list">{filtered.map(p=><button className={p.id===current?.id?'selected':''} key={p.id} onClick={()=>setSelected(p.id)}><span>{p.name}<small>{p.topic}</small></span>{p.id===current?.id?<Check size={19}/>:<ArrowRight size={18}/>}</button>)}{!filtered.length&&<p>暂时没有匹配的地区，请调整搜索条件。</p>}</div>}
          <div className="map-caption"><span>地区参考中心 · 非精确采访点</span><span>黄河干流 / 地区故事</span></div>
        </section>
        <aside className="glass-card context-card" aria-label="当前故事信息">
          {current?<><div className="card-heading"><span>地区档案</span><span className="mono">{current.id.toUpperCase()}</span></div><img className="context-cover" src={`/assets/${current.image}`} alt={`${current.name}纪录片实景`}/><div className="context-content"><span className="region-chip">{current.name}</span><h2>{current.title}</h2><p className="context-summary">{current.text}</p><div className="theme-tags">{current.themes.map(t=><button key={t} onClick={()=>{setGroup('议题');setFilter(t);}}>{t}</button>)}</div><Person record={recordFor(current)}/><blockquote>“{recordFor(current).text.slice(0,75)}{recordFor(current).text.length>75?'…':''}”</blockquote><span className="mini-source">真实文稿节选 · 查看故事可读完整原文</span><button className="primary-button" onClick={()=>setStory({...current,record:recordFor(current)})}>走进这个故事 <ArrowUpRight size={17}/></button></div></>:<div className="empty-state"><MagnifyingGlass size={30}/><h2>还没有找到这段声音。</h2><p>试试地区名称、讲述者姓名，或“盐碱地”“种养循环”。</p><button className="source-link" onClick={()=>{setQuery('');setFilter('');}}>清空筛选</button></div>}
        </aside>
        <span className="explore-photo-credit">实景来源：磴口篇 · 原片 25:07</span>
      </section>

      <section className="story-library" id="stories">
        <div className="section-title-row"><div><span className="eyebrow">MANY WAYS IN</span><h2>换一种方式，走近故事。</h2></div><div className="segmented" aria-label="探索方式">{['地区','人物','议题'].map(g=><button key={g} aria-pressed={group===g} onClick={()=>{setGroup(g);setFilter('');}}>{g==='地区'?<MapTrifold size={17}/>:g==='人物'?<Headphones size={17}/>:<SlidersHorizontal size={17}/>}按{g}</button>)}</div></div>
        <div className="filter-options"><button className={!filter?'active':''} onClick={()=>setFilter('')}>全部</button>{options.map(([id,label])=><button className={filter===id?'active':''} key={id} onClick={()=>{setFilter(id);setSelected(places.find(p=>group==='地区'?p.id===id:group==='人物'?p.transcript.some(t=>t.person===id):p.themes.includes(id)).id);}}>{label}</button>)}</div>
        {filter&&<p className="filter-description">正在查看：{options.find(x=>x[0]===filter)?.[1]} <button onClick={()=>setFilter('')}>移除筛选 <X size={13}/></button></p>}
        <div className="library-grid">{filtered.map(p=><button className="library-story" key={p.id} onClick={()=>setStory({...p,record:recordFor(p)})}><img src={`/assets/${p.image}`} alt={`${p.name}纪录片实景`}/><div><span className="eyebrow">{p.name}</span><h3>{p.title}</h3><p>{recordFor(p).person} · 真实采访</p><blockquote>“{recordFor(p).text.slice(0,65)}{recordFor(p).text.length>65?'…':''}”</blockquote><span className="library-enter">阅读故事 <ArrowUpRight size={17}/></span></div></button>)}</div>
        {!filtered.length&&<div className="empty-state"><p>现有采访中没有匹配项。可以换个关键词，或留下你想知道的问题。</p><button className="primary-button" onClick={()=>navigate('/participate?type=question')}>提出一个问题</button></div>}
      </section>

      <section className="ask-section" id="ask"><div className="ask-intro"><span className="eyebrow">LET THE SOURCES SPEAK</span><h2>关于黄河，<br/>你想知道什么？</h2><p>向真实采访提问，<br/>让每一次发现都有来处。</p><span className="service-label">基于采访原文 · 百炼辅助归纳</span></div><div className="ask-panel"><form onSubmit={e=>{e.preventDefault();search(ask);}}><label htmlFor="story-question">从一个你关心的问题开始</label><div className="question-input"><input id="story-question" value={ask} maxLength={500} onChange={e=>setAsk(e.target.value)} placeholder="输入一个问题，寻找真实采访中的答案……" required/><button type="submit" disabled={loading} aria-label="检索原始采访">{loading?'检索中':<ArrowRight size={23}/>}</button></div></form><div className="suggested-questions">{['盐碱地上怎样种草？','饲草怎样影响养羊？','种养循环如何回到田间？'].map(q=><button key={q} disabled={loading} onClick={()=>{setAsk(q);search(q);}}>{q}</button>)}</div>{error&&<p className="form-error" role="alert">{error}</p>}{answers.map((a,i)=><article className="search-answer" key={i}><h3>{a.question}</h3>
{a.generated_answer && (
  <div className="generated-answer">
    <strong>AI辅助归纳</strong>
    <p>{a.generated_answer}</p>
    <small>请结合下方采访原文核对，AI内容可能有误。</small>
  </div>
)}<p className="result-count">{a.results.length?`找到 ${a.results.length} 段匹配原文。以下是讲述者的原始表达。`:'现有采访中没有找到匹配原文。可以换个关键词，或把问题留给项目团队。'}</p>{a.results.map(r=>{const p=places.find(p=>p.id===r.location_id);return <div className="evidence-result" key={r.id}><div><strong>{r.person}</strong><span>{p.name}</span></div><blockquote>{r.text}</blockquote><small>{r.source_reference} · 第{r.source_lines[0]}–{r.source_lines[1]}行 · 无准确时间戳</small><button onClick={()=>setStory({...p,record:r})}>查看故事与资料 <ArrowUpRight size={16}/></button></div>;})}{!a.results.length&&<button className="source-link" onClick={()=>navigate(`/participate?type=question&q=${encodeURIComponent(a.question)}`)}>留下这个问题 <ArrowUpRight size={16}/></button>}</article>)}</div></section>
      <footer className="product-footer"><a href="/" onClick={e=>{e.preventDefault();navigate('/');}}>河声 RIVER VOICES</a><span>地图：<a href="https://datav.aliyun.com/portal/school/atlas/area_selector" target="_blank" rel="noreferrer">DataV.GeoAtlas</a> · <a href="https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-rivers-lake-centerlines/" target="_blank" rel="noreferrer">Natural Earth</a></span><button onClick={()=>navigate('/participate')}>带着你的故事，加入我们 <ArrowUpRight size={16}/></button></footer>
    </main>
    {story&&<StoryDialog story={story} onClose={()=>setStory(null)} onContribute={contribute} onStory={setStory}/>}
  </div>;
}
