import { useEffect, useRef, useState } from 'react';
import { ArrowUp, ArrowUpRight, Check, CheckCircle, FileAudio, Image, Microphone, Paperclip, ShieldCheck, StopCircle, X } from '@phosphor-icons/react';
import { places, themes } from './content.js';
import { SiteHeader, StoryDialog } from './ProductUI.jsx';
import {
  capabilities, getContribution, searchInterviews,
  submitContribution, withdrawContribution,
  rewriteText, transcribeAudio,
} from './services.js';
const modes={experience:{label:'分享经历',title:'分享一段你的经历',prompt:'你与黄河流域有什么联系？这里有什么值得被记录的事情？',placeholder:'我生活的地方，发生过这样一件事……'},question:{label:'提出问题',title:'提出一个你关心的问题',prompt:'关于黄河、这里的人和正在发生的变化，你有什么想知道的？',placeholder:'我想知道……'},clue:{label:'补充线索',title:'让一个故事更加完整',prompt:'一张照片、一份资料，或一条值得进一步核实的线索。',placeholder:'这份资料来自……我想为这个故事补充……'}};
const privacy={team:'仅项目团队可见',anonymous:'匿名公开（核对后）',public:'允许公开展示（再次确认后）'};

export function Participate({navigate,route}) {
  const params=new URL(route,'http://localhost').searchParams;
  const [type,setType]=useState(modes[params.get('type')]?params.get('type'):'experience');
  const [content,setContent]=useState(()=>params.get('q')||JSON.parse(localStorage.getItem('river-voices-restart-draft')||'null')?.text||'');
  const [locationId,setLocationId]=useState(params.get('region')||''),[storyId,setStoryId]=useState(params.get('story')||'');
  const [theme,setTheme]=useState(''),[sourceNote,setSourceNote]=useState(''),[person,setPerson]=useState('');
  const [visibility,setVisibility]=useState('team'),[name,setName]=useState(''),[contact,setContact]=useState(''),[assisted,setAssisted]=useState(false);
  const [files,setFiles]=useState([]),[previews,setPreviews]=useState([]),[fileMenu,setFileMenu]=useState(false),[recording,setRecording]=useState(false);
  const [cap,setCap]=useState(null),[error,setError]=useState(''),[review,setReview]=useState(false),[receipt,setReceipt]=useState(null),[saving,setSaving]=useState(false);
  const [edited,setEdited]=useState(''),[useEdited,setUseEdited]=useState(false),[consent,setConsent]=useState(false),[speakerConfirmed,setSpeakerConfirmed]=useState(false);
  const [suggestions,setSuggestions]=useState(null),[searching,setSearching]=useState(false),[story,setStory]=useState(null);
  const [aiBusy, setAiBusy] = useState('');
  const audioFile = files.find(file => file.type.startsWith('audio/'));
  const aiText = useEdited ? edited : content;
  const photoInput=useRef(null),audioInput=useRef(null),extra=useRef(null),reviewDialog=useRef(null),recorder=useRef(null),stream=useRef(null);
  const mode=modes[type],linkedStory=places.find(p=>p.id===storyId);
  useEffect(()=>{capabilities().then(setCap).catch(e=>setError(e.message));const previous=localStorage.getItem('river-last-receipt');if(previous)getContribution(previous).then(setReceipt).catch(e=>setError(e.message));return()=>{if(recorder.current?.state==='recording')recorder.current.stop();stream.current?.getTracks().forEach(t=>t.stop());};},[]);
  useEffect(()=>{if(content)localStorage.setItem('river-voices-restart-draft',JSON.stringify({text:content}));else localStorage.removeItem('river-voices-restart-draft');},[content]);
  useEffect(()=>{const next=files.map(file=>({file,url:URL.createObjectURL(file)}));setPreviews(next);return()=>next.forEach(x=>URL.revokeObjectURL(x.url));},[files]);
  useEffect(()=>{if(review){reviewDialog.current.showModal();document.body.style.overflow='hidden';}else{reviewDialog.current.close();document.body.style.overflow='';}return()=>{document.body.style.overflow='';};},[review]);
  function addFiles(incoming) {
    setFileMenu(false);setError('');
    const next=[...files,...incoming];
    if(next.length>3){setError('最多添加3个文件，请先移除不需要的附件。');return;}
    if(next.some(f=>f.size>8*1024*1024)){setError('每个附件需在8MB以内。');return;}
    if(next.some(f=>!/^image\/(jpeg|png|webp)$|^audio\/(mpeg|mp3|mp4|x-m4a|wav|x-wav|ogg|webm)(;.*)?$/.test(f.type))){setError('请选择JPG、PNG、WebP照片，或MP3、M4A、WAV、OGG、WebM音频。');return;}
    setFiles(next);
  }
  async function record() {
    setFileMenu(false);setError('');
    if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){setError('此浏览器不支持录音，可以选择已有音频文件。');return;}
    if(files.length>=3){setError('最多添加3个文件，请先移除一个附件。');return;}
    try{
      const mic=await navigator.mediaDevices.getUserMedia({audio:true});stream.current=mic;
      const mime=MediaRecorder.isTypeSupported('audio/webm')?'audio/webm':'audio/mp4';
      const r=new MediaRecorder(mic,{mimeType:mime}),chunks=[];recorder.current=r;
      r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      r.onstop=()=>{mic.getTracks().forEach(t=>t.stop());setRecording(false);const file=new File([new Blob(chunks,{type:mime})],`我的录音.${mime==='audio/webm'?'webm':'m4a'}`,{type:mime});addFiles([file]);};
      r.start();setRecording(true);
    }catch(e){setError(`录音未开始：${e.message}`);}
  }
  function preview() {setError('');setEdited(content);setUseEdited(false);setConsent(false);setSpeakerConfirmed(false);setReview(true);setFileMenu(false);}
  async function submit(e) {
    e.preventDefault();setSaving(true);setError('');
    try{
      const attachments=await Promise.all(files.map(file=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve({name:file.name,type:file.type.split(';')[0].replace('audio/mp3','audio/mpeg'),data:reader.result.split(',')[1]});reader.onerror=()=>reject(new Error(`无法读取文件：${file.name}`));reader.readAsDataURL(file);} )));
      const result=await submitContribution({type,original_content:content,content:useEdited?edited:content,location_id:locationId,story_id:storyId,theme,source_note:sourceNote,related_person:person,visibility,display_name:name,contact,assisted,speaker_confirmed:speakerConfirmed,consent,attachments});
      setReceipt(result);localStorage.setItem('river-last-receipt',result.id);setReview(false);setFiles([]);setContent('');
    }catch(e){setError(e.message);}
    finally{setSaving(false);}
  }
  async function findRelated() {
    setError('');setSearching(true);
    try{const result=await searchInterviews(content.slice(0,500));setSuggestions(result.results.slice(0,3));}
    catch(e){setError(e.message);}
    finally{setSearching(false);}
  }
    async function assist(action) {
    setError('');
    setAiBusy(action);
    setConsent(false);
    setSpeakerConfirmed(false);

    try {
      const result = action === 'transcribe'
        ? await transcribeAudio(audioFile)
        : await rewriteText(aiText);

      setEdited(result.text);
      setUseEdited(true);
    } catch (error) {
      setError(error.message);
    } finally {
      setAiBusy('');
    }
  }
  async function withdraw() {
    setSaving(true);setError('');
    try{setReceipt(await withdrawContribution(receipt.id));}
    catch(e){setError(e.message);}
    finally{setSaving(false);}
  }
  function newStory(){setReceipt(null);localStorage.removeItem('river-last-receipt');setSuggestions(null);setError('');}
  return <div className="participate-page"><img className="participate-backdrop" src="/assets/river-sunset.png" alt="兰考篇纪录片中的黄河落日"/><SiteHeader navigate={navigate} active="participate"/>
    <main className="participate-main"><div className="participate-title"><span className="eyebrow">A RIVER OF STORIES. YOURS, TOO.</span><h1><span>你的故事，</span><span>也值得被听见。</span></h1><p>每个人都可以成为这条河流故事的讲述者。</p></div>
      {receipt?<section className="contribution-receipt"><CheckCircle size={33} weight="light"/><span className="eyebrow">YOUR VOICE, KEPT</span><h2>{receipt.status==='withdrawn'?'这条记录已撤回。':'你的声音，已经被认真保存。'}</h2><p>记录保存在网站服务中，{receipt.status==='withdrawn'?'已停止待核对流程。':'等待人工核对。'}<br/>内容尚未公开，没有承诺回复时间。</p><div className="receipt-status"><span><Check size={14}/>已保存</span><span>{receipt.status==='withdrawn'?'已撤回':'待人工核对'}</span><span>未公开</span></div><div className="receipt-details"><span>记录编号 <strong>RV-{receipt.id.slice(0,8).toUpperCase()}</strong></span><span>使用范围 <strong>{privacy[receipt.visibility]}</strong></span><span>保存时间 <strong>{new Date(receipt.created_at).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'})}</strong></span></div><blockquote>{receipt.content||'本条记录以照片或原始音频保存。'}</blockquote>{receipt.attachments.map(a=><div className="saved-attachment" key={a.url}>{a.type.startsWith('image/')?<img src={a.url} alt={a.name}/>:<audio controls src={a.url}/>}<span>{a.name}</span></div>)}<div className="receipt-actions"><button className="primary-button" onClick={()=>navigate('/explore')}>继续沿河探索 <ArrowUpRight size={17}/></button><button onClick={newStory}>再留下一段声音</button>{receipt.status!=='withdrawn'&&<button disabled={saving} onClick={withdraw}>撤回这条记录</button>}</div></section>:<>
      <section className="contribution-composer" aria-label="公众参与输入卡片"><div className="composer-intro"><span>{mode.title}</span><small>原文由你确认</small></div><p className="composer-prompt">{mode.prompt}</p>{linkedStory&&<div className="linked-story">关联故事：{linkedStory.name} · {linkedStory.title}<button aria-label="移除关联故事" onClick={()=>setStoryId('')}><X size={14}/></button></div>}
        <textarea aria-label={mode.title} value={content} maxLength={10000} onChange={e=>setContent(e.target.value)} placeholder={mode.placeholder}/>
        {previews.length>0&&<div className="attachment-previews">{previews.map((p,i)=><div className="attachment-preview" key={p.url}>{p.file.type.startsWith('image/')?<img src={p.url} alt={`待提交照片：${p.file.name}`}/>:<FileAudio size={24}/>}<span>{p.file.name}<small>{(p.file.size/1024/1024).toFixed(2)} MB</small></span><button disabled={recording} aria-label={`移除文件 ${p.file.name}`} onClick={()=>setFiles(files.filter((_,j)=>j!==i))}><X size={16}/></button></div>)}</div>}
        {recording&&<button className="recording-banner" onClick={()=>recorder.current.stop()}><StopCircle weight="fill" size={22}/>正在录音 · 点击结束</button>}
        <div className="composer-tools"><div className="participation-tabs" aria-label="参与方式">{Object.entries(modes).map(([id,m])=><button aria-pressed={type===id} key={id} onClick={()=>{setType(id);setSuggestions(null);}}>{m.label}</button>)}</div><div className="composer-right"><span className="original-mode">保留原文</span><button className="attach-control" disabled={recording} onClick={()=>setFileMenu(!fileMenu)} aria-label="添加照片或语音" aria-expanded={fileMenu}><Paperclip size={23}/></button><button className="send-control" aria-label="预览并确认" disabled={recording||(!content.trim()&&!files.length)} onClick={preview}><ArrowUp weight="bold" size={20}/></button></div></div>
        {fileMenu&&<div className="attachment-menu"><button onClick={()=>photoInput.current.click()}><Image size={19}/>选择照片</button><button onClick={()=>audioInput.current.click()}><FileAudio size={19}/>选择音频</button><button onClick={record}><Microphone size={19}/>录一段语音</button><small>最多3个附件，每个8MB以内</small></div>}
        <input hidden ref={photoInput} type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={e=>{addFiles([...e.target.files]);e.target.value='';}}/><input hidden ref={audioInput} type="file" multiple accept="audio/*" onChange={e=>{addFiles([...e.target.files]);e.target.value='';}}/>
      </section>
      <details className="participation-extra" ref={extra}><summary>补充地区与线索 <span>选填</span></summary><div className="extra-grid"><label>相关地区<select value={locationId} onChange={e=>setLocationId(e.target.value)}><option value="">暂不选择</option>{places.map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select></label><label>相关议题<select value={theme} onChange={e=>setTheme(e.target.value)}><option value="">暂不选择</option>{themes.map(t=><option key={t}>{t}</option>)}</select></label>{type==='clue'&&<><label className="wide">资料来源<input value={sourceNote} maxLength={1000} onChange={e=>setSourceNote(e.target.value)} placeholder="例如：本人拍摄、家中保存的资料、知情人提供……"/></label><label className="wide">相关人物或地点<input value={person} maxLength={100} onChange={e=>setPerson(e.target.value)} placeholder="还可以补充与线索相关的人或地点"/></label></>}<label className="assisted-label wide"><input type="checkbox" checked={assisted} onChange={e=>setAssisted(e.target.checked)}/>由工作人员协助代录，稍后由讲述者确认</label></div></details>
      <div className="participation-notes"><span><ShieldCheck size={16}/>无需注册 · 可匿名 · 默认仅团队可见</span><button disabled={!content.trim()||searching} onClick={findRelated}>{searching?'正在查找原文':'找找已有的声音'} <ArrowUpRight size={15}/></button></div>
      {suggestions!==null&&<section className="related-hints"><h2>这些原始采访，或许与你的表达有关。</h2><p>根据当前文字前500字匹配，未生成或改写采访内容。</p>{suggestions.length?suggestions.map(r=>{const p=places.find(x=>x.id===r.location_id);return <button key={r.id} onClick={()=>setStory({...p,record:r})}><span>{r.person} · {p.name}</span><p>{r.text.slice(0,100)}{r.text.length>100?'…':''}</p><ArrowUpRight size={18}/></button>}):<p>暂未找到匹配的采访。你的问题或经历仍然可以被记录。</p>}</section>}
      </>}
      {error&&<p className="form-error participation-error" role="alert">{error}</p>}<div className="participation-service"><span>{cap?(cap.submissions?'网站服务已连接 · 内容不会自动公开':'可浏览与提问 · 正式投稿服务待配置'):'正在连接网站服务'}</span><small>实景：兰考篇 · 原片 03:28</small></div>
    </main>
    <dialog ref={reviewDialog} className="review-dialog" aria-labelledby="review-title" onCancel={e=>{e.preventDefault();if(!saving && !aiBusy)setReview(false);}}><button className="dialog-close" aria-label="返回编辑" disabled={saving || Boolean(aiBusy)} onClick={()=>setReview(false)}><X size={24}/></button><form onSubmit={submit}><span className="tag">BEFORE YOUR VOICE TRAVELS</span><h2 id="review-title">先核对，再让故事出发。</h2><p>原始表达会完整保留。你决定它以怎样的方式被使用。</p><label className="review-label">你的原文</label><blockquote className="original-expression">{content||'本次以照片或原始音频表达。'}</blockquote><div className="review-media">{previews.map(p=><div key={p.url}>{p.file.type.startsWith('image/')?<img src={p.url} alt={p.file.name}/>:<audio controls src={p.url}/>}<span>{p.file.name}</span></div>)}</div><div className="assist-options">
  <div>
    <button
      type="button"
      disabled={
        saving || Boolean(aiBusy) ||
        !cap?.transcription || !audioFile
      }
      onClick={() => assist('transcribe')}
    >
      {aiBusy === 'transcribe'
        ? '正在转写……'
        : '转写第一段音频'}
    </button>
    <small>
      将所选音频发送至阿里云百炼。原音频保留。
    </small>
  </div>

  <div>
    <button
      type="button"
      disabled={
        saving || Boolean(aiBusy) ||
        !cap?.generation || !aiText.trim()
      }
      onClick={() => assist('rewrite')}
    >
      {aiBusy === 'rewrite'
        ? '正在整理……'
        : 'AI辅助整理'}
    </button>
    <small>
      将当前文字稿发送至百炼，生成可编辑的整理稿。
    </small>
  </div>
</div>

<p className="source-note" role="status" aria-live="polite">
  {aiBusy
    ? '处理中，请稍候。'
    : '转写与整理仅作草稿，提交前请对照原文或原音频核对。'}
</p>

<label className="manual-edit">
  <input
    type="checkbox"
    checked={useEdited}
    disabled={saving || Boolean(aiBusy)}
    onChange={e => setUseEdited(e.target.checked)}
  />
  使用以下稿件提交，原始表达一并保留
</label>

{useEdited && (
  <textarea
    aria-label="整理稿"
    value={edited}
    disabled={saving || Boolean(aiBusy)}
    onChange={e => setEdited(e.target.value)}
    maxLength={10000}
  />
)}
      <fieldset className="privacy-choices"><legend>这段声音，你希望被谁听见？</legend>{Object.entries(privacy).map(([value,label])=><label key={value}><input type="radio" name="visibility" value={value} checked={visibility===value} onChange={()=>setVisibility(value)}/><span>{label}</span></label>)}</fieldset><div className="review-contact">{visibility==='public'&&<label>希望显示的名字（选填）<input value={name} maxLength={100} onChange={e=>setName(e.target.value)} placeholder="不填写也可以"/></label>}<label>后续联系方式（选填，仅团队可见）<input value={contact} maxLength={200} onChange={e=>setContact(e.target.value)} placeholder="不影响提交，无需填写也可参与"/></label></div>{assisted&&<label className="confirm-label"><input type="checkbox" required disabled={saving || Boolean(aiBusy)} checked={speakerConfirmed} onChange={e=>setSpeakerConfirmed(e.target.checked)}/>讲述者已听取或阅读代录内容，并确认原意。</label>}<label className="confirm-label"><input type="checkbox" required disabled={saving || Boolean(aiBusy)} checked={consent} onChange={e=>setConsent(e.target.checked)}/>我已核对文字和附件，同意按所选范围保存；公开前需再次确认。</label><p className="source-note">内容将保存到网站的项目服务，状态为待人工核对。选择公开也不会立即公开。</p>{error&&<p className="form-error" role="alert">{error}</p>}<button className="primary-button" type="submit" disabled={saving||!cap?.submissions||Boolean(aiBusy)}>{saving?'正在保存':cap?.submissions?'确认并保存到网站服务':'投稿服务尚未配置长期存储'}<Check size={18}/></button></form></dialog>
    {story&&<StoryDialog story={story} onClose={()=>setStory(null)} onStory={setStory} onContribute={p=>{setStoryId(p.id);setLocationId(p.id);setStory(null);}}/>}
  </div>;
}
