'use client';
import {useEffect,useMemo,useState} from 'react';
import {normalizeGameWord,resolveVocabularyGames,wordPath,type GameCard,type Crossword,type WordSearch} from '../domain/vocabulary-games';
const cardStyle={minHeight:76,width:'100%',whiteSpace:'normal',overflowWrap:'anywhere',fontSize:'inherit'} as const;
type Mode='memory'|'wordSearch'|'crossword';
type MemoryTile={id:string;card:GameCard;kind:'word'|'meaning'};
function shuffled(cards:GameCard[]):MemoryTile[]{
 const deck=cards.flatMap(card=>[{id:card.id+'-word',card,kind:'word' as const},{id:card.id+'-meaning',card,kind:'meaning' as const}]);
 for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
 return deck;
}
type MemoryRound={open:MemoryTile[];matched:string[];feedback:string};
const emptyRound=():MemoryRound=>({open:[],matched:[],feedback:''});
function pickMemoryTile(round:MemoryRound,tile:MemoryTile):MemoryRound{
 if(round.matched.includes(tile.card.id)||round.open.some(t=>t.id===tile.id)||round.open.length===2)return round;
 if(!round.open.length)return {...round,open:[tile],feedback:''};
 const first=round.open[0];
 if(first.card.id===tile.card.id&&first.kind!==tile.kind)return {matched:[...round.matched,tile.card.id],open:[],feedback:'Matched: '+tile.card.term+' — '+tile.card.meaningEn};
 return {...round,open:[first,tile],feedback:'Not a pair. Turning the cards back…'};
}
function Memory({cards}:{cards:GameCard[]}){
 const [deck,setDeck]=useState(()=>shuffled(cards)),[round,setRound]=useState(emptyRound);
 const {open,matched,feedback}=round;
 useEffect(()=>{
  if(open.length!==2)return;
  const timer=window.setTimeout(()=>setRound(current=>current.open===open?{...current,open:[],feedback:'Try another pair.'}:current),1600);
  return ()=>window.clearTimeout(timer);
 },[open]);
 function reset(){setDeck(shuffled(cards));setRound(emptyRound())}
 return <div aria-label="Memory game"><p>Tap two cards to match a word with its meaning. Wrong pairs turn back automatically.</p>
  <p role="status">{matched.length} / {cards.length} pairs matched. {matched.length===cards.length?'All pairs matched!':feedback}</p>
  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,112px),1fr))',gap:8}}>{deck.map((tile,i)=>{
   const done=matched.includes(tile.card.id),visible=done||open.some(t=>t.id===tile.id);
   return <button key={tile.id} type="button" className="secondary-button" aria-label={visible?tile.kind+': '+(tile.kind==='word'?tile.card.term:tile.card.meaningEn)+(done?' (matched)':''):tile.kind+' card '+(i+1)}
    disabled={done||visible||open.length===2} onClick={()=>setRound(current=>pickMemoryTile(current,tile))}
    style={{...cardStyle,background:done?'#e3f3e8':visible?'#eef5fb':'#f0f5fb',color:done?'#176837':visible?'#172c42':'#245b9b',borderColor:done?'#83bc98':visible?'#93b6d5':'#b4c9de',display:'grid',alignContent:'center',justifyItems:'center',gap:3}}>
    {visible?<><span>{tile.kind==='word'?tile.card.term:tile.card.meaningEn}</span>{done&&<span aria-hidden="true">✓</span>}</>:<><span aria-hidden="true" style={{fontSize:24,lineHeight:1}}>?</span><span style={{fontSize:12}}>{tile.kind==='word'?'Word':'Meaning'}</span></>}
   </button>
  })}</div>
  <div className="sle-ms-controls"><button type="button" onClick={reset}>New round</button></div>
 </div>;
}
function Search({puzzle}:{puzzle:WordSearch}){
 const size=puzzle.grid.length,[start,setStart]=useState<number|null>(null),[found,setFound]=useState<string[]>([]),[feedback,setFeedback]=useState('');
 const marked=new Set(puzzle.words.filter(w=>found.includes(w.card.id)).flatMap(w=>w.cells));
 function select(cell:number){
  if(start===null){setStart(cell);setFeedback('Select the last letter.');return}
  if(start===cell){setStart(null);setFeedback('');return}
  const path=wordPath(size,start,cell);
  const word=puzzle.words.find(w=>w.cells.length===path.length&&(w.cells.every((n,i)=>n===path[i])||w.cells.every((n,i)=>n===path[path.length-1-i])));
  if(word&&!found.includes(word.card.id)){setFound(f=>[...f,word.card.id]);setFeedback(word.card.term+' — '+word.card.meaningEn)}
  else setFeedback(word?'Already found.':'That is not one of the target words. Try again.');
  setStart(null);
 }
 return <div aria-label="Word search game"><p>Find the words horizontally, vertically or diagonally. Select the first and last letter in either direction.</p>
  <p role="status">{found.length} / {puzzle.words.length} found. {feedback}</p>
  <div style={{display:'grid',gridTemplateColumns:'repeat('+size+',minmax(0,1fr))',gap:2,maxWidth:380}}>{puzzle.grid.flatMap((row,r)=>[...row].map((letter,c)=>{
   const n=r*size+c,selected=start===n,done=marked.has(n);
   return <button type="button" key={n} aria-label={'Row '+(r+1)+', column '+(c+1)+': '+letter+(done?' (found)':'')} aria-pressed={selected} onClick={()=>select(n)}
    style={{minHeight:38,aspectRatio:'1',padding:0,font:'inherit',fontWeight:600,background:selected?'#b9d9f0':done?'#d9f1e0':'#fff',color:'#172c42',border:selected?'2px solid #125e99':'1px solid #9eb1c0',borderRadius:3}}>{letter}</button>
  }))}</div>
  <ul>{puzzle.words.map(w=><li key={w.card.id}>{found.includes(w.card.id)?'✓ ':''}<strong>{w.card.term}</strong>{found.includes(w.card.id)?' — '+w.card.meaningEn:''}</li>)}</ul>
  <div className="sle-ms-controls"><button type="button" onClick={()=>{setFound([]);setStart(null);setFeedback('')}}>Try again</button>{start!==null&&<button type="button" onClick={()=>{setStart(null);setFeedback('')}}>Clear selection</button>}</div>
 </div>;
}
function Cross({puzzle}:{puzzle:Crossword}){
 const [selected,setSelected]=useState(0),[answer,setAnswer]=useState(''),[solved,setSolved]=useState<string[]>([]),[revealed,setRevealed]=useState<string[]>([]),[feedback,setFeedback]=useState('');
 const word=puzzle.words[selected],filled=new Set([...solved,...revealed]),letters=new Map<number,string>(),cells=new Set(puzzle.words.flatMap(w=>w.cells)),numbers=new Map(puzzle.words.map(w=>[w.cells[0],w.number]));
 for(const w of puzzle.words)if(filled.has(w.card.id))w.cells.forEach((n,i)=>letters.set(n,normalizeGameWord(w.card.term)[i]));
 function choose(i:number){setSelected(i);setAnswer('');setFeedback('')}
 function submit(reveal=false){
  if(filled.has(word.card.id))return;
  if(!reveal&&normalizeGameWord(answer)!==normalizeGameWord(word.card.term)){setFeedback('Not the target word. Use the clue and crossing letters to try again.');return}
  if(reveal){setRevealed(v=>[...v,word.card.id]);setFeedback('Answer: '+word.card.term+' — '+word.card.meaningEn)}
  else{setSolved(v=>[...v,word.card.id]);setFeedback('Correct: '+word.card.term+' — '+word.card.meaningEn)}
  setAnswer('');
 }
 return <div aria-label="Crossword game"><p>Choose a clue and type the target word. Crossing letters appear as you complete the puzzle.</p>
  <p role="status">{filled.size} / {puzzle.words.length} filled{revealed.length?' ('+revealed.length+' revealed)':''}. {feedback}</p>
  <div aria-hidden="true" style={{display:'grid',gridTemplateColumns:'repeat('+puzzle.width+',minmax(0,1fr))',gap:1,maxWidth:puzzle.width*39}}>
   {Array.from({length:puzzle.height*puzzle.width},(_,n)=><div key={n} style={{position:'relative',aspectRatio:'1',display:'grid',placeItems:'center',background:cells.has(n)?word.cells.includes(n)?'#dcecf8':'#fff':'transparent',border:cells.has(n)?'1px solid #7d92a5':'1px solid transparent',color:'#172c42',fontWeight:600}}>
    {numbers.has(n)&&<small style={{position:'absolute',top:0,left:2,fontSize:9,lineHeight:1}}>{numbers.get(n)}</small>}{letters.get(n)||''}
   </div>)}
  </div>
  <div style={{display:'grid',gap:6,marginBlock:12}}>{puzzle.words.map((w,i)=><button type="button" className="secondary-button" key={w.card.id} aria-pressed={selected===i} onClick={()=>choose(i)} style={{textAlign:'left',whiteSpace:'normal',minHeight:44}}>{filled.has(w.card.id)?'✓ ':''}{w.number} {w.direction}: {w.card.meaningEn} ({w.card.term.length})</button>)}</div>
  <form onSubmit={e=>{e.preventDefault();submit()}}>
   <label className="field">{word.number} {word.direction}: {word.card.meaningEn}
    <span aria-label="Known letters" style={{letterSpacing:3,display:'block'}}>{word.cells.map(n=>letters.get(n)||'_').join(' ')}</span>
    <input autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={word.card.term.length+3} value={answer} onChange={e=>setAnswer(e.target.value)} disabled={filled.has(word.card.id)} placeholder="Type the word"/>
   </label>
   <div className="sle-ms-controls"><button type="submit" disabled={!answer.trim()||filled.has(word.card.id)}>Check word</button>
    <button type="button" disabled={filled.has(word.card.id)} onClick={()=>submit(true)}>Reveal word</button>
    <button type="button" onClick={()=>{setSolved([]);setRevealed([]);choose(0)}}>Try again</button></div>
  </form>
 </div>;
}
export function VocabularyGames({lessonId,cards}:{lessonId:string;cards:GameCard[]}){
 const games=useMemo(()=>resolveVocabularyGames(lessonId,cards),[lessonId,cards]),[mode,setMode]=useState<Mode|null>(null);
 const choices:readonly {id:Mode;label:string}[]=[{id:'memory',label:'Memory game'},{id:'wordSearch',label:'Word search'},{id:'crossword',label:'Crossword'}];
 if(!games.memory&&!games.wordSearch&&!games.crossword)return null;
 return <details className="sle-ms-panel" aria-label="Vocabulary games" onToggle={e=>{if(!e.currentTarget.open)setMode(null)}}><summary><strong>Word games (optional)</strong></summary><p>Practise the words and meanings from this lesson. No score or saved result.</p>
  <div className="sle-ms-controls">{choices.filter(c=>!!games[c.id]).map(c=><button type="button" key={c.id} aria-pressed={mode===c.id} onClick={()=>setMode(c.id)}>{c.label}</button>)}</div>
  {mode==='memory'&&games.memory&&<Memory cards={games.memory}/>}
  {mode==='wordSearch'&&games.wordSearch&&<Search puzzle={games.wordSearch}/>}
  {mode==='crossword'&&games.crossword&&<Cross puzzle={games.crossword}/>}
 </details>;
}
