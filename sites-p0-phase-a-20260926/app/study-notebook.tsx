'use client';
import {useEffect,useMemo,useState} from 'react';
import {REFERENCE_ENTRIES,ReferenceAnswer,referenceKindLabel} from './reference-library';
import {
 type StudyNotebookData,type StudyNote,type ReviewChoice,
 upsertStudyNote,deleteStudyNote,markReview,removeReviewCard,quickReviewCandidates,reviewPriority,QUICK_REVIEW_LIMIT
} from '../domain/study-notebook';
import {
 loadStudyNotebook,persistStudyNotebook,exportStudyNotebookJSON,previewStudyNotebookImport,importStudyNotebookJSON
} from '../infrastructure/browser/study-notebook-storage';

const approvedIds=new Set(REFERENCE_ENTRIES.map(e=>e.id));
const referenceById=new Map(REFERENCE_ENTRIES.map(e=>[e.id,e]));
const friendly=(err:unknown)=>err instanceof Error?err.message:'Study Notebook action failed; no changes saved.';
const now=()=>new Date().toISOString();
type Section='saved'|'cards'|'notes';
type QuickRound={ids:string[];done:number;again:number};

export function StudyNotebook({onOpenReference,showVi=false}:{onOpenReference?:(search:string)=>void;showVi?:boolean}){
 const [data,setData]=useState<StudyNotebookData|null>(null);
 const [error,setError]=useState('');
 const [message,setMessage]=useState('');
 const [section,setSection]=useState<Section>('saved');
 const [selectedId,setSelectedId]=useState('');
 const [kind,setKind]=useState('all');
 const [showBack,setShowBack]=useState(false);
 const [round,setRound]=useState<QuickRound|null>(null);
 const [savedQuery,setSavedQuery]=useState('');
 const [reviewClock,setReviewClock]=useState(()=>Date.now());
 const [noteText,setNoteText]=useState('');
 const [noteLink,setNoteLink]=useState('');
 const [editingId,setEditingId]=useState<string|null>(null);
 const [exportError,setExportError]=useState('');
 const [pendingImport,setPendingImport]=useState<{text:string;current:string;addedCards:number;addedNotes:number}|null>(null);
 useEffect(()=>{
  try{setData(loadStudyNotebook(window.localStorage));setError('')}
  catch(err){setData(null);setError(friendly(err))}
  const refreshClock=()=>setReviewClock(Date.now());
  window.addEventListener('focus',refreshClock);
  const timer=window.setInterval(refreshClock,60000);
  return()=>{window.removeEventListener('focus',refreshClock);window.clearInterval(timer)};
 },[]);
 const cards=data?.cards??[];
 const filtered=cards.filter(c=>kind==='all'||referenceById.get(c.referenceId)?.kind===kind);
 const kinds=[...new Set(cards.map(c=>referenceById.get(c.referenceId)?.kind).filter(x=>x!==undefined))];
 const at=Math.max(reviewClock,Date.now());
 const candidates=quickReviewCandidates(cards,approvedIds,at);
 const savedFiltered=filtered.filter(c=>{
  const q=savedQuery.trim().toLocaleLowerCase('en');
  const ref=referenceById.get(c.referenceId);
  return !q||[ref?.term,ref?.meaning,ref?.vi,c.referenceId].some(x=>x?.toLocaleLowerCase('en').includes(q));
 });
 const currentCard=round?cards.find(c=>c.referenceId===round.ids[round.done]):filtered.find(c=>c.referenceId===selectedId)??filtered[0];
 const currentRef=currentCard?referenceById.get(currentCard.referenceId):undefined;
 const index=filtered.findIndex(c=>c.referenceId===currentCard?.referenceId);
 const changeCard=(id:string,focus=false)=>{setSelectedId(id);setShowBack(false);if(focus)requestAnimationFrame(()=>document.getElementById('notebook-card-heading')?.focus())};
 const changeSection=(next:Section)=>{setSection(next);setShowBack(false);setRound(null)};
 const startRound=()=>{
  const ids=quickReviewCandidates(cards,approvedIds,Date.now()).slice(0,QUICK_REVIEW_LIMIT).map(c=>c.referenceId);
  if(!ids.length)return;
  setRound({ids,done:0,again:0});setSection('cards');setShowBack(false);setMessage('');setError('');
  requestAnimationFrame(()=>document.getElementById('notebook-card-heading')?.focus());
 };
 const filterControl=<label>Reference type<select aria-label="Reference type" value={kind} onChange={e=>{setKind(e.target.value);setSelectedId('');setShowBack(false)}}><option value="all">All types</option>{kinds.map(k=><option key={k} value={k}>{referenceKindLabel(k)}</option>)}</select></label>;
 const notes=data?.notes??[];
 const counts=useMemo(()=>({reviewed:cards.filter(x=>x.reviews>0).length,again:cards.filter(x=>x.lastChoice==='again').length}),[cards]);
 const apply=(change:(current:StudyNotebookData)=>StudyNotebookData,done:string)=>{
  if(!data){setError('Study Notebook has not been loaded; no changes saved.');return false}
  try{
   const old=loadStudyNotebook(window.localStorage);
   if(old.revision!==data.revision)throw Error('Study Notebook changed in another tab. Reload before editing.');
   const next=change(old);
   if(next===old){setMessage('Nothing to change.');setError('');return true}
   const saved=persistStudyNotebook(window.localStorage,next);
   setData(saved);setMessage(done);setError('');return true;
  }catch(err){setError(friendly(err));setMessage('');return false}
 };
 const review=(choice:ReviewChoice)=>{
  if(!currentCard||!currentRef||!showBack)return;
  const i=filtered.findIndex(c=>c.referenceId===currentCard.referenceId);
  if(apply(d=>markReview(d,currentCard.referenceId,choice,now()),
     choice==='again'?'Marked Again — review record saved locally.':'Marked Practised — this is not a test score.')){
   setShowBack(false);
   if(round){setRound({...round,done:round.done+1,again:round.again+(choice==='again'?1:0)});requestAnimationFrame(()=>document.getElementById(round.done+1===round.ids.length?'notebook-round-end':'notebook-card-heading')?.focus());}
   else if(filtered.length>1)setSelectedId(filtered[(i+1)%filtered.length].referenceId);
  }
 };
 const edit=(item:StudyNote)=>{
  setEditingId(item.id);setNoteText(item.text);setNoteLink(item.referenceId??'');setSection('notes');setError('');
 };
 const clearEdit=()=>{setEditingId(null);setNoteText('');setNoteLink('')};
 const saveNote=()=>{
  const id=editingId??crypto.randomUUID();
  if(apply(d=>upsertStudyNote(d,{id,text:noteText,referenceId:noteLink||null},now(),approvedIds),
    editingId?'Note changes saved on this browser.':'Note saved on this browser.'))clearEdit();
 };
 const exportData=()=>{
  setExportError('');
  try{
   const content=exportStudyNotebookJSON(window.localStorage);
   const file=new Blob([content],{type:'application/json'});
   const object=URL.createObjectURL(file);
   const link=document.createElement('a');
   link.href=object;link.download='g-learning-english-study-notebook-v1.json';
   document.body.appendChild(link);link.click();link.remove();URL.revokeObjectURL(object);
   setMessage('Study Notebook backup downloaded. Keep the file safe.');
  }catch(err){setExportError(friendly(err))}
 };
 async function chooseImport(file:File|undefined){
  setPendingImport(null);setExportError('');setMessage('');
  if(!file)return;
  try{
   if(file.size>1_000_000)throw Error('Study Notebook file exceeds the supported limit.');
   const text=await file.text(),plan=previewStudyNotebookImport(window.localStorage,text);
   setPendingImport({text,current:plan.current,addedCards:plan.addedCards,addedNotes:plan.addedNotes});
  }catch(err){setExportError(friendly(err))}
 }
 function confirmImport(){
  if(!pendingImport)return;
  try{
   const saved=importStudyNotebookJSON(window.localStorage,pendingImport.text,pendingImport.current,true);
   setData(saved);setSelectedId('');setShowBack(false);setRound(null);setPendingImport(null);setError('');setExportError('');
   setMessage('Study Notebook import verified. Existing saved references and notes were preserved.');
  }catch(err){setPendingImport(null);setExportError(friendly(err))}
 }
 return <div className="study-notebook" aria-label="Study Notebook">
  <div className="eyebrow">YOUR LEARNING TOOLS</div>
  <div className="page-heading"><div><h1>Study Notebook</h1>
   <p>Save reviewed references, write your own notes, and practise recall with unscored flashcards.</p>
  </div></div>
  {!round&&<section className="panel notebook-quick-review" aria-label="Quick review">
   <div><h2>Quick review</h2><p>{data?candidates.length+' ready to review':'Review unavailable until your notebook loads'}{data&&cards.length>candidates.length?' · '+(cards.length-candidates.length)+' other saved':''}</p>
   <small>Again first, then older and new cards. Practised cards return after 3 days. No score.</small></div>
   <button type="button" className="primary-button" disabled={!data||!candidates.length} onClick={startRound}>Start quick review{candidates.length?' · '+Math.min(candidates.length,QUICK_REVIEW_LIMIT)+' cards':''}</button>
  </section>}
  {error&&<p className="notice" role="alert">{error}</p>}
  {message&&<p role="status" className="study-notebook-saved">{message}</p>}
  <div className="notebook-tabs" role="tablist" aria-label="Study Notebook sections">
   {(['saved','cards','notes'] as const).map((tab,i)=><button key={tab} type="button" role="tab" id={'notebook-tab-'+tab} aria-controls={'notebook-panel-'+tab} aria-selected={section===tab} tabIndex={section===tab?0:-1} onClick={()=>changeSection(tab)} onKeyDown={e=>{const tabs=['saved','cards','notes'] as const;const next=e.key==='Home'?0:e.key==='End'?2:e.key==='ArrowRight'?(i+1)%3:e.key==='ArrowLeft'?(i+2)%3:-1;if(next>=0){e.preventDefault();changeSection(tabs[next]);document.getElementById('notebook-tab-'+tabs[next])?.focus()}}}>{tab==='saved'?'Saved ('+cards.length+')':tab==='cards'?'Flashcards ('+cards.length+')':'My Notes ('+notes.length+')'}</button>)}
  </div>
  {(['saved','cards','notes'] as const).filter(tab=>tab!==section).map(tab=><div key={tab} hidden role="tabpanel" id={'notebook-panel-'+tab} aria-labelledby={'notebook-tab-'+tab}/>)}
  {section==='saved'&&<section className="panel" role="tabpanel" id="notebook-panel-saved" aria-labelledby="notebook-tab-saved"><h2>Saved references</h2>{filterControl}<label>Find saved references<input type="search" aria-label="Find saved references" value={savedQuery} onChange={e=>setSavedQuery(e.target.value)} placeholder="Search your saved words or phrases"/></label><p>{savedFiltered.length} of {cards.length} saved</p><div className="ref2-results">{savedFiltered.map(c=><article key={c.referenceId} className="entry-group"><span><strong>{referenceById.get(c.referenceId)?.term??c.referenceId}</strong><small>{!referenceById.has(c.referenceId)?'Unavailable':reviewPriority(c,at)==='again'?'Review again':reviewPriority(c,at)==='new'?'New':reviewPriority(c,at)==='due'?'Ready to review':'Practised recently'}</small></span><div className="study-notebook-actions">{referenceById.has(c.referenceId)&&onOpenReference&&<button className="secondary-button" onClick={()=>onOpenReference(c.referenceId)}>View</button>}<button className="secondary-button" onClick={()=>{changeCard(c.referenceId);changeSection('cards')}}>Review</button><button className="secondary-button" onClick={()=>{if(apply(d=>removeReviewCard(d,c.referenceId),'Flashcard removed; linked notes retained.'))setShowBack(false)}}>Remove</button></div></article>)}</div>{!savedFiltered.length&&<p>No saved references in this group.</p>}</section>}
  {section==='cards'&&<section className="panel" role="tabpanel" id="notebook-panel-cards" aria-labelledby="notebook-tab-cards" aria-label="Unscored flashcard review">
   <h2>{round?'Quick review':'Review saved references'}</h2>
   <p className="muted">{cards.length} saved · {counts.reviewed} reviewed at least once · {counts.again} most recently marked Again.
    These are personal review markers, not assessed proficiency.</p>
   {!cards.length&&<p>There are no flashcards yet. Open <strong>Reference Library</strong> and choose “Save to review” on a reference.</p>}
   {!round&&filterControl}
   {round&&<div className="notebook-progress"><progress aria-label="Quick review progress" value={round.done} max={round.ids.length}/><span>{round.done} / {round.ids.length} reviewed</span></div>}
   {round&&round.done===round.ids.length&&<div className="notebook-round-complete"><h3 id="notebook-round-end" tabIndex={-1}>Review complete</h3><p>{round.done} cards reviewed · {round.again} to revisit · {round.done-round.again} practised.</p><p>{candidates.length?'Stop here or start another short round.':'No cards are currently due. You can practise any saved card if you wish.'}</p><div className="study-notebook-actions">{candidates.length>0&&<button type="button" onClick={startRound}>Start another round</button>}<button className="secondary-button" type="button" onClick={()=>changeSection('cards')}>Back to all flashcards</button></div></div>}
   {round&&round.done<round.ids.length&&<button className="secondary-button" type="button" onClick={()=>changeSection('cards')}>End round</button>}
   {!round&&filtered.length>0&&<>
    <label>Choose a saved reference
     <select aria-label="Choose flashcard" value={currentCard?.referenceId??''}
      onChange={e=>{setSelectedId(e.target.value);setShowBack(false)}}>
      {filtered.map(c=><option key={c.referenceId} value={c.referenceId}>
       {referenceById.get(c.referenceId)?.term??c.referenceId}</option>)}
     </select>
    </label>
    <div className="notebook-progress"><progress aria-label="Flashcard position" value={index+1} max={filtered.length}/><span>{index+1} / {filtered.length}</span></div>
    <div className="study-notebook-actions"><button className="secondary-button" disabled={index<=0} onClick={()=>changeCard(filtered[index-1].referenceId,true)}>Previous</button><button className="secondary-button" disabled={index>=filtered.length-1} onClick={()=>changeCard(filtered[index+1].referenceId,true)}>Next</button></div>
   </>}
   {currentCard&&<div className="study-flashcard" aria-label="Selected flashcard">
     <span className="eyebrow">{currentRef?.kind.replaceAll('_',' ')??'Previously saved reference'}</span>
     <h3 id="notebook-card-heading" tabIndex={-1}>{currentRef?.term??currentCard.referenceId}</h3>
     {!currentRef?<p>This reference is unavailable in this library version.</p>:!showBack?<><p className="muted">Recall the meaning or rule and think of an example before revealing.</p><button type="button" onClick={()=>setShowBack(true)}>Reveal explanation</button></>:
      <div className="study-flashcard-back">
       <ReferenceAnswer entry={currentRef} showVi={showVi}/>
       <div className="study-notebook-actions">
        <button type="button" onClick={()=>review('again')}>Again</button>
        <button type="button" onClick={()=>review('practised')}>Practised</button>
       </div>
      </div>}
     {!round&&<div className="study-notebook-actions">
      {currentRef&&onOpenReference&&<button type="button" className="secondary-button"
       onClick={()=>onOpenReference(currentRef.id)}>View in Reference Library</button>}
      <button type="button" className="secondary-button"
       onClick={()=>{setNoteLink(currentRef?.id??'');setEditingId(null);setNoteText('');setSection('notes')}}>Write a note</button>
      <button type="button" className="secondary-button" onClick={()=>{
       if(window.confirm('Remove this flashcard? Linked notes will be kept.')){
        if(apply(d=>removeReviewCard(d,currentCard.referenceId),'Flashcard removed; linked notes retained.'))setShowBack(false);
       }
      }}>Remove from review</button>
     </div>}
     <small>Reviewed here: {currentCard.reviews} time(s). This counter is not a lesson score.</small>
    </div>}
  </section>}
  {section==='notes'&&<section className="panel" role="tabpanel" id="notebook-panel-notes" aria-labelledby="notebook-tab-notes" aria-label="Learner-created study notes">
   <h2>{editingId?'Edit your note':'Write your own note'}</h2>
   <p className="muted">Write what you understood, an original example, or a question to revisit. Your text is not automatically graded or sent to AI.</p>
   <label>Link to a reference (optional)
    <select aria-label="Note linked reference" value={noteLink} onChange={e=>setNoteLink(e.target.value)}>
     <option value="">General note (not linked)</option>
     {noteLink&&!cards.some(c=>c.referenceId===noteLink)&&<option value={noteLink}>
      {referenceById.get(noteLink)?.term??noteLink} · preserved linked note (flashcard removed)
     </option>}
     {cards.map(c=><option key={c.referenceId} value={c.referenceId}>
      {referenceById.get(c.referenceId)?.term??c.referenceId}</option>)}
    </select>
   </label>
   <label>Your note ({noteText.length}/1500 characters)
    <textarea aria-label="Your study note" rows={4} maxLength={1500}
     value={noteText} onChange={e=>setNoteText(e.target.value)}
     placeholder="Explain the idea in your own words…"/>
   </label>
   <div className="study-notebook-actions">
    <button type="button" disabled={!data||!noteText.trim()} onClick={saveNote}>
     {editingId?'Save changes':'Save note'}
    </button>
    <button type="button" className="secondary-button" onClick={clearEdit}>Clear editor</button>
   </div>
   <h3>My saved notes ({notes.length})</h3>
   {!notes.length&&<p>No notes saved yet.</p>}
   <div className="study-notebook-note-list">
    {notes.map(n=><article key={n.id} className="study-note">
     <strong>{n.referenceId?referenceById.get(n.referenceId)?.term??n.referenceId:'General note'}</strong>
     <p className="study-note-body">{n.text}</p>
     <small>Saved {n.updatedAt.slice(0,10)} · Device-local</small>
     <div className="study-notebook-actions">
      <button type="button" className="secondary-button" onClick={()=>edit(n)}>Edit</button>
      <button type="button" className="secondary-button" onClick={()=>{
       if(window.confirm('Permanently delete this note from this browser?')){
        if(apply(d=>deleteStudyNote(d,n.id),'Note deleted locally.'))if(editingId===n.id)clearEdit();
       }
      }}>Delete</button>
     </div>
    </article>)}
   </div>
  </section>}
  <section className="panel study-notebook-info">
   <strong>Stored only on this browser</strong>
   <p>Notes and review choices are not synced between your iPad and desktop and are not proficiency scores. Complete Recovery V2 in Parent Center now includes Study Notebook. You can also export or import a compatible Notebook JSON file. Do not clear browser data without a verified backup.</p>
  </section>
  <div className="study-notebook-actions">
   <button className="secondary-button" type="button" onClick={exportData} disabled={!data}>Export my Study Notebook</button>
   <label className="field">Import Study Notebook JSON<input type="file" aria-label="Import Study Notebook JSON" accept=".json,application/json" disabled={!data} onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';void chooseImport(file)}}/></label>
  </div>
  {pendingImport&&<section className="panel" aria-label="Study Notebook import preview"><p>Add {pendingImport.addedCards} saved {pendingImport.addedCards===1?'reference':'references'} and {pendingImport.addedNotes} {pendingImport.addedNotes===1?'note':'notes'}. Identical records are kept once; conflicting records are not overwritten.</p><div className="study-notebook-actions"><button type="button" onClick={confirmImport}>Confirm import</button><button className="secondary-button" type="button" onClick={()=>setPendingImport(null)}>Cancel import</button></div></section>}
  {exportError&&<p className="notice" role="alert">{exportError}</p>}
 </div>;
}
