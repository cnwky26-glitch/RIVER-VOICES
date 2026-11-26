import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUpRight, CaretDown, Headphones, List, Pause, Play, Plus, Waveform, X } from '@phosphor-icons/react';

const A = '/assets/';
import { places } from './content.js';
const facets = [
  { label: '人物', english: 'PEOPLE', title: '谁在讲述？', text: '王国良，山东省农业科学院休闲农业研究所研究员。在昌邑田间，讲述盐碱地苜蓿生产及养畜利用。', source: '纪录片文稿 · 昌邑篇，王国良采访同期' },
  { label: '地点', english: 'PLACES', title: '故事发生在哪里？', text: '资料在内部，官网更新后同步更新', source: '昌邑篇画册资料' },
  { label: '实践', english: 'PRACTICE', title: '他们做了什么？', text: '资料在内部，官网更新后同步更新', source: '昌邑篇画册资料' },
  { label: '议题', english: 'QUESTIONS', title: '变化，怎样被理解？', text: '资料在内部，官网更新后同步更新', source: '昌邑篇画册资料' },
];
const dimensions = [['人物', '让研究者与生产者的讲述相遇。'], ['地区', '把昌邑的故事，放回流域的语境。'], ['经验', '看见一项实践如何走进日常。'], ['问题', '从一个追问，找到下一段故事。'], ['证据', '每一次理解，都可以回到原始资料。']];
const beatNames = ['一条河，许多声音', '从土地走进故事', '每片土地的讲述者', '让声音彼此连接'];
const clamp = n => Math.max(0, Math.min(1, n));
const seg = (p, a, b) => clamp((p - a) / (b - a));

function useJourney(ref) {
  const [beat, setBeat] = useState(0);
  useEffect(() => {
    const el = ref.current;
    const media = matchMedia('(max-width: 820px), (prefers-reduced-motion: reduce)');
    const scenes = [...el.querySelectorAll('[data-beat]')];
    const details = el.querySelector('.hero-details');
    let frame, p = 0, px = 0, py = 0, sx = 0, sy = 0, lastBeat = -1, lastCompact;
    const pointer = e => { px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5; };
    const tick = () => {
      if (media.matches !== lastCompact) {
        lastCompact = media.matches;
        scenes.forEach(node => { node.inert = false; });
        details.inert = false;
        lastBeat = -1;
      }
      if (!media.matches) {
        const raw = clamp(-el.getBoundingClientRect().top / (el.offsetHeight - innerHeight));
        p += (raw - p) * .13; sx += (px - sx) * .055; sy += (py - sy) * .055;
        const hero = 1 - seg(p, .015, .12);
        const land = seg(p, .13, .23) * (1 - seg(p, .38, .45));
        const people = seg(p, .42, .5) * (1 - seg(p, .65, .72));
        const voice = seg(p, .72, .82);
        Object.entries({ '--progress': p, '--hero': hero, '--land': land, '--people': people, '--voice': voice, '--reality': seg(p, .28, .47), '--zoom': 1 + seg(p, .03, .38) * 1.4, '--mx': `${sx * 18}px`, '--my': `${sy * 10}px`, '--lift': `${seg(p, .03, .38) * 14}vh`, '--word-progress': seg(p, .44, .6) }).forEach(([k, v]) => el.style.setProperty(k, v));
        const current = p < .13 ? 0 : p < .42 ? 1 : p < .72 ? 2 : 3;
        if (current !== lastBeat) {
          lastBeat = current;
          setBeat(current);
          scenes.forEach((node, i) => { node.inert = i !== current; });
          details.inert = current !== 0;
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    window.addEventListener('pointermove', pointer, { passive: true });
    return () => { cancelAnimationFrame(frame); window.removeEventListener('pointermove', pointer); };
  }, [ref]);
  return beat;
}
function Tag({ children }) { return <span className="tag">{children}</span>; }

export function App({ onNavigate }) {
  const story = useRef(null), audio = useRef(null), dialog = useRef(null), lastFocus = useRef(null);
  const beat = useJourney(story);
  const [menu, setMenu] = useState(false), [sheet, setSheet] = useState(() => new URLSearchParams(location.search).has('about') ? { type: 'about' } : null), [facet, setFacet] = useState(null);
  const [dimension, setDimension] = useState(0), [playing, setPlaying] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (sheet) { dialog.current.showModal(); document.body.style.overflow = 'hidden'; }
    else { dialog.current.close(); document.body.style.overflow = ''; lastFocus.current?.focus({ preventScroll: true }); }
    return () => { document.body.style.overflow = ''; };
  }, [sheet]);
  function open(value) {
    if (value.type === 'participate') return onNavigate('/participate');
    if (value.type === 'archive' || value.type === 'explore') return onNavigate('/explore' + (value.type === 'explore' ? '#ask' : '#stories'));
    if (value.type === 'place') return onNavigate('/explore?region=' + value.place.id + '&story=' + value.place.id);
    lastFocus.current = document.activeElement; setSheet(value); setMenu(false);
  }
  function goTo(index) {
    setMenu(false);
    if (matchMedia('(max-width: 820px), (prefers-reduced-motion: reduce)').matches) document.querySelector(`[data-beat="${index}"]`).scrollIntoView({ behavior: 'smooth' });
    else window.scrollTo({ top: story.current.offsetTop + (story.current.offsetHeight - innerHeight) * [0, .28, .56, .88][index], behavior: 'smooth' });
  }
  async function toggleAudio() {
    setError('');
    if (playing) audio.current.pause();
    else { try { await audio.current.play(); } catch (e) { setError(`音频未能播放：${e.message}`); } }
  }
  function tilt(e) {
    if (e.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.transform = `perspective(1000px) rotateY(${((e.clientX - r.left) / r.width - .5) * 5}deg) rotateX(${((e.clientY - r.top) / r.height - .5) * -5}deg)`;
  }
  return <>
    <a className="skip-link" href="#continue">跳到故事入口</a>
    <header className="site-header">
      <a className="brand" href="#" aria-label="河声首页" onClick={e => { e.preventDefault(); goTo(0); }}><Waveform weight="bold" size={30}/><strong>河声</strong><span>RIVER<br/>VOICES</span></a>
      <nav aria-label="主要导航" className={menu ? 'main-nav open' : 'main-nav'}>
        <button onClick={() => goTo(1)}>故事 <CaretDown size={11}/></button><button onClick={() => onNavigate('/explore')}>探索 <CaretDown size={11}/></button><button onClick={() => open({ type: 'participate' })}>参与 <CaretDown size={11}/></button><button onClick={() => open({ type: 'about' })}>关于 <CaretDown size={11}/></button>
      </nav>
      <div className="header-right"><span className="header-note">FROM THE YELLOW RIVER</span><button className="header-join" onClick={() => open({ type: 'participate' })}>让故事继续 <ArrowUpRight size={19}/></button><button className="menu-button" aria-label={menu ? '关闭导航' : '打开导航'} aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X size={24}/> : <List size={24}/>}</button></div>
    </header>
    <main>
      <section className="scroll-story" ref={story} aria-label="河声五幕滚动故事"><div className="stage">
        <div className="sky-glow" aria-hidden="true"><img src={`${A}river-island.png`} alt=""/></div>
        <div className="reality" aria-hidden="true"><img src={`${A}landscape.jpg`} alt=""/></div>
        <div className="island-world" aria-hidden="true"><img src={`${A}river-island.png`} alt="" fetchPriority="high"/></div>
        <section className={`scene hero-scene ${beat === 0 ? 'current' : ''}`} data-beat="0" aria-label="一条河，许多声音"><div className="hero-copy"><Tag>RIVER VOICES / PUBLIC STORY NETWORK</Tag><h1><span>让真实的故事，</span><span>继续生长。</span></h1></div></section>
        <div className={`hero-details ${beat === 0 ? 'current' : ''}`}>
          <div className="hero-actions"><button className="primary-button" onClick={() => goTo(1)}>进入故事 <ArrowDown size={17}/></button><button className="text-button" onClick={() => open({ type: 'participate' })}>我也想参与 <ArrowUpRight size={17}/></button></div>
          <div className="island-caption"><span className="cross-label">一条河流，许多真实的声音。</span><span className="mono">LAND · PEOPLE · CONNECTIONS</span></div>
          <p className="hero-note">从黄河的田野出发，<br/>让分散的声音相遇，<br/>让真实的经验被听见。</p><button className="scroll-hint" onClick={() => goTo(1)}><ArrowDown size={22}/><span>向下滚动，走进故事 <small>SCROLL TO DISCOVER</small></span></button><span className="art-credit">悬浮景观 · AI 视觉隐喻</span>
        </div>
        <section className={`scene land-scene ${beat === 1 ? 'current' : ''}`} data-beat="1" aria-label="从土地走进故事">
          <div className="section-copy"><Tag>FOLLOW THE RIVER</Tag><h2>从一片土地，<br/>走进一个故事。</h2><p>沿着黄河，六个地方。<br/>点击一个地点，听见土地上的讲述。</p></div>
          <div className="place-markers">{places.map(p => <button key={p.id} className="place-marker" style={{ '--x': `${p.x}%`, '--y': `${p.y}%` }} onClick={() => open({ type: 'place', place: p })}><span className="marker-dot"><Plus size={13} weight="bold"/></span><span>{p.name}</span></button>)}</div><p className="scene-footnote">六地故事入口 · 示意位置，不代表地理坐标</p>
        </section>
        <section className={`scene people-scene ${beat === 2 ? 'current' : ''}`} data-beat="2" aria-label="每片土地的讲述者">
          <div className="section-copy"><Tag>BEHIND EVERY LANDSCAPE</Tag><h2 className="word-reveal">{'每一片土地，都有自己的讲述者。'.split('').map((c, i) => <span key={i} style={{ '--word': i }}>{c}</span>)}</h2><p>一个人的经历，一片田的变化。<br/>从人物、地点、实践和问题，读懂故事的来处。</p></div>
          <div className="facet-markers">{facets.map((f, i) => <button key={f.label} className={`facet-marker facet-${i} ${facet === i ? 'selected' : ''}`} aria-expanded={facet === i} onClick={() => setFacet(facet === i ? null : i)}><span className="marker-dot"><Plus size={15} weight="bold"/></span><span className="facet-label">{f.label}<small>{f.english}</small></span></button>)}</div>
          {facet !== null && <div className="facet-popover"><button className="icon-close" aria-label="关闭热点" onClick={() => setFacet(null)}><X size={19}/></button><span className="eyebrow">{facets[facet].english}</span><h3>{facets[facet].title}</h3><p>{facets[facet].text}</p><small>{facets[facet].source}</small><button className="source-link" onClick={() => open({ type: 'place', place: places[5] })}>查看相关故事 <ArrowUpRight size={16}/></button></div>}<p className="scene-footnote">山东昌邑 · 原纪录片画面 / 35:13</p>
        </section>
        <section className={`scene voice-scene ${beat === 3 ? 'current' : ''}`} data-beat="3" aria-label="让声音彼此连接">
          <div className="section-copy"><Tag>VOICES, CONNECTED</Tag><h2>让不同的声音，<br/>彼此连接。</h2><p>不止看见一个答案。<br/>也看见谁在讲述，依据从何而来。</p></div>
          <article className="interview-card"><div className="interview-meta"><Headphones size={19}/><span>来自田野的声音</span><span className="mono">CHANGYI</span></div><blockquote>“我们想通过昌邑这个点，形成一个典型的示范的亮点。”</blockquote><div className="person"><img src={`${A}wang-interview.jpg`} alt="王国良的纪录片采访画面"/><div><strong>王国良</strong><p>山东省农业科学院休闲农业研究所 · 研究员</p></div></div><button className="audio-button" onClick={toggleAudio}>{playing ? <Pause weight="fill" size={17}/> : <Play weight="fill" size={17}/>}<span>{playing ? '暂停原声' : '听一段原声'}</span><span className="audio-bars" aria-hidden="true"><Waveform size={90} weight="light"/></span><small>00:20</small></button><p className="quote-source">引语：纪录片文稿 · 昌邑篇，王国良采访同期（节选）<br/>音频：原片 32:30–32:50，介绍技术成效，与上方引语属不同片段。</p><button className="source-link" onClick={() => open({ type: 'place', place: places[5] })}>走进昌邑的完整资料 <ArrowUpRight size={16}/></button>{error && <p role="alert">{error}</p>}</article>
          <div className="connections"><span className="eyebrow">从这里，发现更多连接</span>{dimensions.map(([name, text], i) => <button className={dimension === i ? 'active' : ''} key={name} aria-expanded={dimension === i} onClick={() => setDimension(i)}><span className="connection-index">0{i + 1}</span><span>{name}<small>{dimension === i && text}</small></span><Plus size={16}/></button>)}</div><p className="scene-footnote">每一段声音，都保留它的来处。</p>
        </section>
        <div className="journey-status" aria-hidden="true"><span>0{beat + 1} / 04</span><span>{beatNames[beat]}</span><div className="progress-track"><i/></div></div>
      </div></section>
      <section className="continue-section" id="continue">
        <div className="continue-heading"><div><Tag>THE STORY CONTINUES</Tag><h2>一个故事的结束，<br/>是另一个故事的开始。</h2></div><p>从一段真实的经历出发，<br/>发现更远的连接。<br/>你也可以成为故事的一部分。</p></div>
        <div className="entry-cards">{[{ title: '探索故事', en: 'EXPLORE THE STORIES', text: '沿着黄河，发现真实土地上的真实经历。', image: 'lankao.jpg', click: () => open({ type: 'archive' }) }, { title: '连接声音', en: 'CONNECT THE VOICES', text: '让一个问题，带你走近不同人的经验。', image: 'field-walk.jpg', click: () => open({ type: 'explore' }) }, { title: '参与共创', en: 'BECOME PART OF IT', text: '留下一个追问，或分享你自己的故事。', image: 'field-interview.jpg', click: () => open({ type: 'participate' }) }].map(c => <button className="entry-card" key={c.title} onPointerMove={tilt} onPointerLeave={e => { e.currentTarget.style.transform = ''; }} onClick={c.click}><img src={A + c.image} alt="" loading="lazy"/><div className="entry-top"><span>{c.en}</span><span className="entry-arrow"><ArrowUpRight size={21}/></span></div><div className="entry-bottom"><h3>{c.title}</h3><p>{c.text}</p><span>走近一点 <ArrowUpRight size={16}/></span></div></button>)}</div>
        <div className="closing-line"><p>从黄河开始，<br/>让更多真实的声音被听见。</p><button className="primary-button" onClick={() => open({ type: 'participate' })}>留下你的声音 <ArrowUpRight size={18}/></button></div>
        <footer><a className="brand" href="#" onClick={e => { e.preventDefault(); goTo(0); }}><Waveform size={25} weight="bold"/><strong>河声</strong><span>RIVER VOICES</span></a><span>真实的故事，生长中的连接。</span><button onClick={() => open({ type: 'about' })}>关于河声与资料来源</button><span className="mono">© 2026 RIVER VOICES</span></footer>
      </section>
    </main>
    <audio ref={audio} src={`${A}wang-interview.m4a`} preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)}/>
    <dialog ref={dialog} className="story-dialog" onCancel={e => { e.preventDefault(); setSheet(null); }} onClick={e => { if (e.target === e.currentTarget) setSheet(null); }} aria-labelledby="dialog-title">
      <button className="dialog-close" aria-label="关闭窗口" onClick={() => setSheet(null)}><X size={25}/></button>
      {sheet?.type === 'about' && <div className="dialog-content"><Tag>ABOUT RIVER VOICES</Tag><h2 id="dialog-title">让真实的故事，继续生长。</h2><p>河声是一个正在构建的公共故事连接与参与平台。以黄河流域为起点，让人物、土地、实践与公众的追问相遇。</p><h3>每一个故事，都有来处。</h3><p>本轮首页使用《新时代草牧业高质量发展的“黄河大合唱”》纪录片的真实画面与采访文稿。画册资料与完整视频仅供内部使用，官网更新后同步更新。</p><p>首页浮岛为 AI 生成的视觉隐喻；进入田野后的照片为真实纪录片画面。地点标记是故事入口，不是地理定位。</p><h3>正在生长的连接</h3><p>现已接通黄河探索、采访原文检索和投稿保存。现已接入百炼的资料归纳、文字整理与语音转写。内容需人工核对，公开前再次确认；采访数据不作为平台成效展示。</p><p>查看昌邑篇资料（资料在内部，官网更新后同步更新）</p></div>}
    </dialog>
  </>;
}
