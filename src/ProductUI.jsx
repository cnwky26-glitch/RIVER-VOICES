import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ArrowLeft, Headphones, List, Waveform, X } from '@phosphor-icons/react';
import { places, featuredFor, portraits, roles } from './content.js';

export function SiteHeader({navigate,active}) {
  const [open,setOpen]=useState(false);
  const go=url=>{setOpen(false);navigate(url);};
  return <header className={`site-header product-header ${active==='participate'?'dark':''}`}>
    <a className="brand" href="/" onClick={e=>{e.preventDefault();go('/');}} aria-label="河声首页"><Waveform weight="bold" size={30}/><strong>河声</strong><span>RIVER<br/>VOICES</span></a>
    <nav className={`main-nav ${open?'open':''}`} aria-label="主要导航"><button onClick={()=>go('/explore#stories')}>故事</button><button className={active==='explore'?'active':''} onClick={()=>go('/explore')}>探索</button><button className={active==='participate'?'active':''} onClick={()=>go('/participate')}>参与</button><button onClick={()=>go('/?about=1')}>关于</button></nav>
    <div className="header-right"><span className="header-note">FROM THE YELLOW RIVER</span><button className="header-join" onClick={()=>go(active==='participate'?'/explore':'/participate')}>{active==='participate'?'沿河探索':'留下你的声音'}<ArrowUpRight size={19}/></button><button className="menu-button" aria-label={open?'关闭导航':'打开导航'} aria-expanded={open} onClick={()=>setOpen(!open)}>{open?<X size={24}/>:<List size={24}/>}</button></div>
  </header>;
}
export function Person({record}) {
  return <div className="story-person">{portraits[record.person]?<img src={`/assets/${portraits[record.person]}`} alt={`${record.person}的纪录片采访画面`}/>:<Headphones size={28} weight="light"/>}<div><strong>{record.person}</strong><small>{roles[record.person]||'纪录片文稿中的讲述者'}</small></div></div>;
}
export function StoryDialog({story,onClose,onContribute,onStory}) {
  const dialog=useRef(null);
  useEffect(()=>{const focused=document.activeElement;dialog.current.showModal();const prior=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{document.body.style.overflow=prior;focused?.focus({preventScroll:true});};},[]);
  useEffect(()=>{dialog.current.scrollTop=0;},[story.id]);
  const record=story.record||featuredFor(story);
  const related=places.filter(p=>p.id!==story.id&&p.themes.some(t=>story.themes.includes(t))).slice(0,2);
  return <dialog ref={dialog} className="story-dialog product-story" aria-labelledby="story-detail-title" onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.currentTarget===e.target)onClose();}}>
    <button className="dialog-close" onClick={onClose} aria-label="关闭故事"><X size={24}/></button>
    <img className="dialog-cover" src={`/assets/${story.image}`} alt={`${story.name}纪录片实景`}/>
    <div className="dialog-content"><span className="tag">{story.name}</span><h2 id="story-detail-title">{story.title}</h2><p>{story.text}</p><Person record={record}/><blockquote className="detail-quote">{record.text}</blockquote><p className="source-note">{record.source_reference} · {record.person} · 文稿第{record.source_lines[0]}–{record.source_lines[1]}行。以上为原始文稿，未生成采访观点。</p>
      {story.album&&<p className="source-note">查看{story.album}资料（资料在内部，官网更新后同步更新）</p>}
      <div className="documentary"><p>视频在内部，官网更新后同步更新</p></div>
      <details className="full-transcript"><summary>阅读本地区的采访原文</summary>{story.transcript.map(t=><article key={t.id}><h3>{t.person}</h3><p className="speaker-reference">{t.speaker_reference}</p><p>{t.text}</p><small>{t.source_reference} · 第{t.source_lines[0]}–{t.source_lines[1]}行</small></article>)}</details>
      <a className="source-link" href={`/data/transcripts/${story.id}.txt`} target="_blank" rel="noreferrer">查看本地区文稿出处 <ArrowUpRight size={16}/></a>
      <div className="story-contribute"><h3>你也经历过类似的事情吗？</h3><p>把这段故事与你的经历、问题或线索连接起来。</p><button className="primary-button" onClick={()=>onContribute(story)}>分享我的经历 <ArrowUpRight size={17}/></button></div>
      {related.length>0&&<div className="related-stories"><h3>沿着共同的议题，继续走。</h3>{related.map(p=><button key={p.id} onClick={()=>onStory(p)}><img src={`/assets/${p.image}`} alt=""/><span><small>{p.name} · {p.themes.filter(t=>story.themes.includes(t)).join(' / ')}</small>{p.title}</span><ArrowUpRight size={17}/></button>)}</div>}
      <button className="source-link" onClick={onClose}><ArrowLeft size={16}/>返回探索</button>
    </div>
  </dialog>;
}
