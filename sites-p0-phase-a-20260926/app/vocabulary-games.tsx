'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {normalizeGameWord,gameWordLengths,resolveVocabularyGames,wordPath,wordSearchCellAt,type GameCard,type Crossword,type WordSearch,type SprintCategory} from '../domain/vocabulary-games';
const cardStyle={minHeight:76,width:'100%',whiteSpace:'normal',overflowWrap:'anywhere',fontSize:'inherit'} as const;
type Mode='memory'|'wordSearch'|'crossword'|'sprint';
type MemoryTile={id:string;card:GameCard;kind:'word'|'meaning'};
function shuffled(cards:GameCard[]):MemoryTile[]{
 const deck=cards.flatMap(card=>[{id:card.id+'-word',card,kind:'word' as const},{id:card.id+'-meaning',card,kind:'meaning' as const}]);
 for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
 return deck;
}
type MemoryRound={open:MemoryTile[];matched:string[];feedback:string;moves:number};
const emptyRound=():MemoryRound=>({open:[],matched:[],feedback:'',moves:0});
function pickMemoryTile(round:MemoryRound,tile:MemoryTile):MemoryRound{
 if(round.matched.includes(tile.card.id)||round.open.some(t=>t.id===tile.id)||round.open.length===2)return round;
 if(!round.open.length)return {...round,open:[tile],feedback:''};
 const first=round.open[0];
 if(first.card.id===tile.card.id&&first.kind!==tile.kind)return {moves:round.moves+1,matched:[...round.matched,tile.card.id],open:[],feedback:'Matched: '+tile.card.term+' — '+tile.card.meaningEn};
 return {...round,moves:round.moves+1,open:[first,tile],feedback:'Not a pair. Turning the cards back…'};
}
function Memory({cards}:{cards:GameCard[]}){
 const [deck,setDeck]=useState(()=>shuffled(cards)),[round,setRound]=useState(emptyRound);
 const {open,matched,feedback,moves}=round;
 useEffect(()=>{
  if(open.length!==2)return;
  const timer=window.setTimeout(()=>setRound(current=>current.open===open?{...current,open:[],feedback:'Try another pair.'}:current),1600);
  return ()=>window.clearTimeout(timer);
 },[open]);
 function reset(){setDeck(shuffled(cards));setRound(emptyRound())}
 return <div aria-label="Memory game"><p>Tap two cards to match a word with its meaning. Wrong pairs turn back automatically.</p>
  <p role="status">{matched.length} / {cards.length} pairs matched. Moves: {moves}. {matched.length===cards.length?'All pairs matched!':feedback}</p>
  <progress aria-label="Memory pairs found" max={cards.length} value={matched.length} style={{width:'100%',marginBottom:8}}/>
  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,112px),1fr))',gap:8}}>{deck.map((tile,i)=>{
   const done=matched.includes(tile.card.id),visible=done||open.some(t=>t.id===tile.id);
   return <button key={tile.id} type="button" className="secondary-button" aria-label={visible?tile.kind+': '+(tile.kind==='word'?tile.card.term:tile.card.meaningEn)+(done?' (matched)':''):'Card '+(i+1)+', face down'} data-kind={tile.kind}
    disabled={done||visible||open.length===2} onClick={()=>setRound(current=>pickMemoryTile(current,tile))}
    style={{...cardStyle,background:done?'#e3f3e8':visible?'#eef5fb':'#2867AD',color:done?'#176837':visible?'#172c42':'#fff',borderColor:done?'#83bc98':visible?'#93b6d5':'#b4c9de',display:'grid',alignContent:'center',justifyItems:'center',gap:3}}>
    {visible?<><span>{tile.kind==='word'?tile.card.term:tile.card.meaningEn}</span>{done&&<span aria-hidden="true">✓</span>}</>:<span aria-hidden="true" style={{fontSize:24,lineHeight:1}}>?</span>}
   </button>
  })}</div>
  <div className="sle-ms-controls"><button type="button" onClick={reset}>New round</button></div>
 </div>;
}
const searchColors=['#62BA91','#69A9E7','#E8AE49','#B095DA','#E38FA1','#69C4CE','#ABA85B','#E2A078','#86A1DD','#9BB77A'];
function Search({puzzle}:{puzzle:WordSearch}){
 const size=puzzle.grid.length,[start,setStart]=useState<number|null>(null),[found,setFound]=useState<string[]>([]),[hints,setHints]=useState<string[]>([]),[feedback,setFeedback]=useState(''),[preview,setPreview]=useState<number[]>([]);
 const drag=useRef<{id:number;start:number;end:number|null;moved:boolean}|null>(null);
 const marked=new Set(puzzle.words.filter(w=>found.includes(w.card.id)).flatMap(w=>w.cells));
 function commit(a:number,b:number){
  const path=wordPath(size,a,b);
  const word=puzzle.words.find(w=>w.cells.length===path.length&&(w.cells.every((n,i)=>n===path[i])||w.cells.every((n,i)=>n===path[path.length-1-i])));
  if(word&&!found.includes(word.card.id)){setFound(f=>[...f,word.card.id]);setFeedback(word.card.term+' — '+word.card.meaningEn)}
  else setFeedback(word?'Already found.':'Not a target word. Try again.');
  setStart(null);setPreview([]);
 }
 function tap(cell:number){
  if(start===null){setStart(cell);setFeedback('Select the last letter, or drag across the word.');return}
  if(start===cell){setStart(null);setFeedback('');return}
  commit(start,cell);
 }
 function cellAt(target:EventTarget|null,board:HTMLElement){
  const node=target instanceof Element?target.closest<HTMLElement>('[data-word-cell]'):null;
  return node&&board.contains(node)?Number(node.dataset.wordCell):null;
 }
 function pointCell(board:HTMLElement,x:number,y:number){
  const rect=board.getBoundingClientRect();
  return wordSearchCellAt(size,x,y,rect.left+board.clientLeft,rect.top+board.clientTop,board.clientWidth,board.clientHeight);
 }
 function reset(){drag.current=null;setPreview([]);setFound([]);setHints([]);setStart(null);setFeedback('')}
 function line(cells:readonly number[],color:string,key:string,opacity:number){
  if(cells.length<2)return null;
  const a=cells[0],b=cells[cells.length-1];
  return <line key={key} x1={a%size+.5} y1={Math.floor(a/size)+.5} x2={b%size+.5} y2={Math.floor(b/size)+.5} stroke={color} strokeWidth=".69" strokeLinecap="round" opacity={opacity}/>;
 }
 return <div aria-label="Word search game">
  <p>Read the clues and find the words. Drag across letters or select the first and last letter. Spaces are omitted in the grid.</p>
  <p role="status">{found.length} / {puzzle.words.length} found. {found.length===puzzle.words.length?'All words found!':feedback}</p>
  <div style={{position:'relative',width:'100%',maxWidth:400,aspectRatio:'1',touchAction:'none',userSelect:'none',display:'grid',gridTemplateColumns:'repeat('+size+',minmax(0,1fr))',gridTemplateRows:'repeat('+size+',minmax(0,1fr))',background:'#fff',border:'1px solid #9eb1c0',borderRadius:5,overflow:'hidden'}}
   onPointerDown={e=>{if(!e.isPrimary||e.button!==0)return;const n=cellAt(e.target,e.currentTarget);if(n===null)return;drag.current={id:e.pointerId,start:n,end:n,moved:false};try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}}}
   onPointerMove={e=>{const d=drag.current;if(!d||d.id!==e.pointerId)return;const n=pointCell(e.currentTarget,e.clientX,e.clientY);d.end=n;if(n!==null&&n!==d.start)d.moved=true;if(d.moved)setPreview(n===null?[]:wordPath(size,d.start,n))}}
   onPointerUp={e=>{const d=drag.current;if(!d||d.id!==e.pointerId)return;drag.current=null;try{e.currentTarget.releasePointerCapture(e.pointerId)}catch{};const n=pointCell(e.currentTarget,e.clientX,e.clientY);if(d.moved||n!==d.start){if(n!==null&&n!==d.start)commit(d.start,n);else{setPreview([]);setStart(null)}}else{setPreview([]);tap(d.start)}}}
   onPointerCancel={()=>{drag.current=null;setPreview([]);setStart(null)}} onLostPointerCapture={()=>{if(drag.current){drag.current=null;setPreview([])}}}>
   <svg aria-hidden="true" viewBox={'0 0 '+size+' '+size} preserveAspectRatio="none" style={{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none'}}>
    {puzzle.words.map((w,i)=>found.includes(w.card.id)?line(w.cells,searchColors[i%searchColors.length],w.card.id,.54):null)}
    {line(preview,'#2875bd','preview',.40)}
   </svg>
   {puzzle.grid.flatMap((row,r)=>[...row].map((letter,c)=>{
    const n=r*size+c,selected=start===n,done=marked.has(n);
    return <button type="button" key={n} data-word-cell={n} aria-label={'Row '+(r+1)+', column '+(c+1)+': '+letter+(done?' (found)':'')} aria-pressed={selected} onClick={e=>{if(e.detail===0)tap(n)}}
     style={{position:'relative',zIndex:1,boxSizing:'border-box',minHeight:0,minWidth:0,width:'100%',height:'100%',padding:0,font:'inherit',fontSize:'clamp(12px, 3.5vw, 16px)',fontWeight:650,background:selected?'#cfe4f7':'transparent',color:'#172c42',border:selected?'2px solid #125e99':'1px solid #c9d4de',borderRadius:0}}>{letter}</button>
   }))}
  </div>
  <ul style={{paddingLeft:0,listStyle:'none',display:'grid',gap:8}}>
   {puzzle.words.map((w,i)=>{const done=found.includes(w.card.id),hint=hints.includes(w.card.id);return <li key={w.card.id} style={{display:'flex',gap:8,alignItems:'baseline',flexWrap:'wrap'}}>
    {done&&<span aria-hidden="true" style={{background:searchColors[i%searchColors.length],borderRadius:5,width:12,height:12,flex:'0 0 12px'}}/>}
    <span style={{flex:'1 1 140px'}}>{done?<><strong>✓ {w.card.term}</strong> — {w.card.meaningEn}</>:<>{w.card.meaningEn} ({gameWordLengths(w.card.term)}){hint&&<strong> — {w.card.term}</strong>}</>}</span>
    {!done&&!hint&&<button type="button" className="secondary-button" style={{minHeight:32,padding:'4px 8px'}} onClick={()=>setHints(h=>[...h,w.card.id])} aria-label={'Show word for clue '+(i+1)}>Show word</button>}
   </li>})}
  </ul>
  <div className="sle-ms-controls"><button type="button" onClick={reset}>Try again</button>{start!==null&&<button type="button" onClick={()=>{setStart(null);setPreview([]);setFeedback('')}}>Clear selection</button>}</div>
 </div>;
}
type CheckMark='correct'|'wrong';
function Cross({puzzle}:{puzzle:Crossword}){
 const [selected,setSelected]=useState(0),[active,setActive]=useState(puzzle.words[0].cells[0]),[values,setValues]=useState<Record<number,string>>({}),[checked,setChecked]=useState<Record<number,CheckMark>>({}),[reveals,setReveals]=useState<string[]>([]),[feedback,setFeedback]=useState('');
 const selectedRef=useRef(0),refs=useRef<Record<number,HTMLInputElement|null>>({});
 const cells=new Set(puzzle.words.flatMap(w=>w.cells)),numbers=new Map(puzzle.words.map(w=>[w.cells[0],w.number]));
 const expected=new Map<number,string>();for(const w of puzzle.words)w.cells.forEach((n,i)=>expected.set(n,normalizeGameWord(w.card.term)[i]));
 const word=puzzle.words[selected],filled=[...cells].filter(n=>!!values[n]).length;
 function chooseWord(i:number){selectedRef.current=i;setSelected(i)}
 function entries(n:number){return puzzle.words.map((w,i)=>w.cells.includes(n)?i:-1).filter(i=>i>=0)}
 function selectCell(n:number,preferred?:number){
  const options=entries(n);if(!options.length)return;
  chooseWord(preferred!==undefined&&options.includes(preferred)?preferred:options.includes(selectedRef.current)?selectedRef.current:options[0]);setActive(n);
 }
 function focusCell(n:number,preferred?:number){selectCell(n,preferred);refs.current[n]?.focus();refs.current[n]?.select()}
 function chooseClue(i:number){chooseWord(i);const w=puzzle.words[i];focusCell(w.cells.find(n=>!values[n])??w.cells[0],i)}
 function toggleDirection(n:number){const options=entries(n);if(options.length>1)chooseWord(options[(options.indexOf(selectedRef.current)+1)%options.length])}
 function change(changes:Record<number,string>){
  setValues(v=>({...v,...changes}));setChecked(v=>{const next={...v};for(const key of Object.keys(changes))delete next[Number(key)];return next});setFeedback('');
 }
 function write(n:number,raw:string){
  const letters=raw.toUpperCase().replace(/[^A-Z]/g,'');if(!letters)return;
  const w=puzzle.words[selectedRef.current],offset=w.cells.indexOf(n);if(offset<0)return;
  const changes:Record<number,string>={};[...letters.slice(0,w.cells.length-offset)].forEach((ch,i)=>{changes[w.cells[offset+i]]=ch});change(changes);
  const next=Math.min(w.cells.length-1,offset+letters.length);focusCell(w.cells[next],selectedRef.current);
 }
 function erase(n:number,back:boolean){
  const w=puzzle.words[selectedRef.current],at=w.cells.indexOf(n),target=back&&!values[n]&&at>0?w.cells[at-1]:n;
  change({[target]:''});focusCell(target,selectedRef.current);
 }
 function arrow(n:number,key:string){
  const dr=key==='ArrowDown'?1:key==='ArrowUp'?-1:0,dc=key==='ArrowRight'?1:key==='ArrowLeft'?-1:0;
  const direction=dr?'down':'across',options=entries(n),same=options.find(i=>puzzle.words[i].direction===direction);
  if(same!==undefined)chooseWord(same);
  let r=Math.floor(n/puzzle.width)+dr,c=n%puzzle.width+dc;
  while(r>=0&&r<puzzle.height&&c>=0&&c<puzzle.width){
   const next=r*puzzle.width+c;if(cells.has(next)){focusCell(next,entries(next).find(i=>puzzle.words[i].direction===direction));return}r+=dr;c+=dc;
  }
 }
 function checkPuzzle(){
  const next:Record<number,CheckMark>={};for(const n of cells)if(values[n])next[n]=values[n]===expected.get(n)?'correct':'wrong';
  setChecked(next);const wrong=Object.values(next).filter(c=>c==='wrong').length,empty=cells.size-filled;
  setFeedback(!wrong&&!empty?'Puzzle complete! All letters correct.':wrong+' incorrect '+(wrong===1?'letter':'letters')+'. '+empty+' empty '+(empty===1?'cell':'cells')+'. Correct the marked letters and check again.');
 }
 function reveal(){
  const changes:Record<number,string>={};word.cells.forEach(n=>changes[n]=expected.get(n)!);change(changes);setReveals(r=>r.includes(word.card.id)?r:[...r,word.card.id]);setFeedback('Answer: '+word.card.term+' — '+word.card.meaningEn);
 }
 function reset(){setValues({});setChecked({});setReveals([]);setFeedback('');focusCell(puzzle.words[0].cells[0],0)}
 return <div aria-label="Crossword game">
  <p>Choose a clue or a square. Type directly into the grid, then check the whole puzzle.</p>
  <p role="status">{filled} / {cells.size} letters filled{reveals.length?' ('+reveals.length+(reveals.length===1?' word revealed)':' words revealed)'):''}. {feedback}</p>
  <div style={{marginBottom:8,padding:'7px 9px',borderRadius:6,background:'#eaf2fb',color:'#183d63'}}><strong>{word.number} {word.direction}:</strong> {word.card.meaningEn} ({gameWordLengths(word.card.term)})</div>
  <div style={{display:'grid',gridTemplateColumns:'repeat('+puzzle.width+',minmax(0,1fr))',gap:1,width:'100%',maxWidth:puzzle.width*38}} aria-label="Crossword grid">
   {Array.from({length:puzzle.height*puzzle.width},(_,n)=>{
    if(!cells.has(n))return <div key={n} style={{aspectRatio:'1'}}/>;
    const mark=checked[n],chosen=word.cells.includes(n),focused=n===active;
    return <div key={n} style={{position:'relative',aspectRatio:'1',minWidth:0}}>
     {numbers.has(n)&&<small aria-hidden="true" style={{position:'absolute',zIndex:1,top:1,left:2,fontSize:8,lineHeight:1,pointerEvents:'none',color:'#38516d'}}>{numbers.get(n)}</small>}
     <input ref={el=>{refs.current[n]=el}} type="text" inputMode="text" autoComplete="off" autoCapitalize="characters" spellCheck={false} value={values[n]||''} tabIndex={focused?0:-1}
      aria-label={'Row '+(Math.floor(n/puzzle.width)+1)+', column '+(n%puzzle.width+1)+(mark?' ('+mark+')':'')} aria-invalid={mark==='wrong'||undefined}
      onFocus={e=>{selectCell(n);e.currentTarget.select()}} onPointerDown={()=>{if(document.activeElement===refs.current[n])toggleDirection(n)}}
      onChange={e=>{const val=e.currentTarget.value;if(!val){change({[n]:''});return}const native=e.nativeEvent as InputEvent;write(n,native.inputType==='insertText'&&native.data?native.data:val)}}
      onPaste={e=>{e.preventDefault();write(n,e.clipboardData.getData('text'))}}
      onKeyDown={e=>{if(e.key==='Backspace'||e.key==='Delete'){e.preventDefault();erase(n,e.key==='Backspace')}else if(e.key.startsWith('Arrow')){e.preventDefault();arrow(n,e.key)}else if(e.key===' '){e.preventDefault();toggleDirection(n)}else if(e.key==='Enter'){e.preventDefault();chooseClue((selectedRef.current+1)%puzzle.words.length)}}}
      style={{boxSizing:'border-box',width:'100%',height:'100%',minHeight:0,minWidth:0,padding:'6px 0 0',borderRadius:2,textAlign:'center',fontSize:16,fontWeight:650,color:mark==='wrong'?'#a82e2e':'#18324b',border:focused?'2px solid #246aaa':mark==='wrong'?'1.5px solid #be3434':'1px solid #91a3b2',background:mark==='wrong'?'#ffdfdf':mark==='correct'?'#e0f3e6':focused?'#bddaf0':chosen?'#e1eef9':'#fff'}}/>
    </div>
   })}
  </div>
  <div className="sle-ms-controls"><button type="button" onClick={checkPuzzle} disabled={!filled}>Check puzzle</button><button type="button" className="secondary-button" onClick={reset}>Try again</button></div>
  <div style={{display:'grid',gap:6,marginBlock:12}}>{puzzle.words.map((w,i)=><button type="button" key={w.card.id} className="secondary-button" aria-pressed={selected===i} onClick={()=>chooseClue(i)} style={{textAlign:'left',whiteSpace:'normal',minHeight:44}}>{w.cells.every(n=>!!values[n]&&checked[n]==='correct')?'✓ ':''}{w.number} {w.direction}: {w.card.meaningEn} ({gameWordLengths(w.card.term)})</button>)}</div>
  <div className="sle-ms-controls"><button type="button" className="secondary-button" onClick={()=>toggleDirection(active)} disabled={entries(active).length<2}>Change direction</button><button type="button" className="secondary-button" onClick={reveal}>Reveal word</button></div>
 </div>;
}
type SprintItem={card:GameCard;category:string};
type SprintResult={item:SprintItem;choice:string;correct:boolean};
type SprintRound={phase:'idle'|'active'|'feedback'|'finished';deck:SprintItem[];results:SprintResult[];deadline:number|null;streak:number};
const blankSprint=():SprintRound=>({phase:'idle',deck:[],results:[],deadline:null,streak:0});
function Sprint({categories}:{categories:SprintCategory[]}){
 const [round,setRound]=useState(blankSprint),[timeLeft,setTimeLeft]=useState(30);
 const {phase,deck,results,deadline,streak}=round,item=deck[results.length],last=results[results.length-1],correct=results.filter(r=>r.correct).length;
 function start(timed:boolean){
  const items=categories.flatMap(g=>g.cards.map(card=>({card,category:g.label})));
  for(let i=items.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[items[i],items[j]]=[items[j],items[i]]}
  setRound({phase:'active',deck:items,results:[],deadline:timed?Date.now()+30000:null,streak:0});setTimeLeft(30)
 }
 useEffect(()=>{
  if(deadline===null||phase==='idle'||phase==='finished')return;
  const tick=()=>{const remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));setTimeLeft(remaining);if(remaining===0)setRound(r=>r.deadline===deadline&&r.phase!=='finished'?{...r,phase:'finished'}:r)};
  tick();const timer=window.setInterval(tick,150);return()=>window.clearInterval(timer);
 },[deadline,phase]);
 useEffect(()=>{
  if(phase!=='feedback')return;
  const timer=window.setTimeout(()=>setRound(r=>r===round?{...r,phase:r.results.length===r.deck.length||r.deadline!==null&&Date.now()>=r.deadline?'finished':'active'}:r),500);
  return()=>window.clearTimeout(timer);
 },[round,phase]);
 function answer(choice:string,expected:string){
  setRound(r=>{if(r.phase!=='active'||r.deck[r.results.length]?.card.id!==expected)return r;if(r.deadline!==null&&Date.now()>=r.deadline)return {...r,phase:'finished'};const item=r.deck[r.results.length],ok=choice===item.category;
   return {...r,phase:'feedback',results:[...r.results,{item,choice,correct:ok}],streak:ok?r.streak+1:0}});
 }
 return <div aria-label="Category sprint game">
  <p>Choose the group that best fits each word or phrase.</p>
  <div className="sle-ms-controls"><button type="button" onClick={()=>start(false)}>{phase==='idle'?'Practice (no timer)':'Restart practice'}</button><button type="button" onClick={()=>start(true)}>{phase==='idle'?'Start 30s sprint':'Restart 30s sprint'}</button></div>
  {phase!=='idle'&&<><div style={{display:'flex',gap:12,flexWrap:'wrap',padding:'8px 0'}}><strong>{deadline===null?'Untimed':timeLeft+'s left'}</strong><span>Score: {correct*10}</span><span>Streak: {streak}</span><span>{results.length} / {deck.length} answered</span></div>
   {phase==='active'&&item&&<div style={{textAlign:'center',padding:'12px 8px'}}><strong style={{display:'block',fontSize:'1.2rem',marginBottom:12}}>{item.card.term}</strong><div style={{display:'flex',justifyContent:'center',gap:8,flexWrap:'wrap'}}>{categories.map(g=><button type="button" key={g.label} onClick={()=>answer(g.label,item.card.id)}>{g.label}</button>)}</div></div>}
   {phase==='feedback'&&last&&<p role="status" style={{padding:12,background:last.correct?'#e0f3e6':'#ffe6e6',color:last.correct?'#176837':'#97362d',borderRadius:8}}>{last.correct?'Correct!':'Not quite.'} {last.item.card.term} — {last.item.category}. {last.item.card.meaningEn}</p>}
   {phase==='finished'&&<div role="status"><p><strong>Round finished: {correct} / {results.length} correct.</strong> {deck.length-results.length} unanswered.</p>
    {results.some(r=>!r.correct)&&<ul>{results.filter(r=>!r.correct).map(r=><li key={r.item.card.id}><strong>{r.item.card.term}</strong> — {r.item.category}. {r.item.card.meaningEn}</li>)}</ul>}
   </div>}</>}
 </div>;
}
export function VocabularyGames({lessonId,cards}:{lessonId:string;cards:GameCard[]}){
 const games=useMemo(()=>resolveVocabularyGames(lessonId,cards),[lessonId,cards]),[mode,setMode]=useState<Mode|null>(null);
 const choices:readonly {id:Mode;label:string}[]=[{id:'memory',label:'Memory game'},{id:'wordSearch',label:'Word search'},{id:'crossword',label:'Crossword'},{id:'sprint',label:'Category sprint'}];
 if(!choices.some(c=>!!games[c.id]))return null;
 return <details className="sle-ms-panel" aria-label="Vocabulary games" onToggle={e=>{if(!e.currentTarget.open)setMode(null)}}><summary><strong>Word games (optional)</strong></summary><p>Practise the words and meanings from this lesson. Game scores are not saved or counted towards lesson results.</p>
  <div className="sle-ms-controls">{choices.filter(c=>!!games[c.id]).map(c=><button type="button" key={c.id} aria-pressed={mode===c.id} onClick={()=>setMode(c.id)}>{c.label}</button>)}</div>
  {mode==='memory'&&games.memory&&<Memory key={lessonId} cards={games.memory}/>}
  {mode==='wordSearch'&&games.wordSearch&&<Search key={lessonId} puzzle={games.wordSearch}/>}
  {mode==='crossword'&&games.crossword&&<Cross key={lessonId} puzzle={games.crossword}/>}
  {mode==='sprint'&&games.sprint&&<Sprint key={lessonId} categories={games.sprint}/>}
 </details>;
}
