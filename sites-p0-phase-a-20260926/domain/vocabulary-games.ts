import layouts from '../content/vocabulary-game-layouts.json';
export type GameCard={id:string;term:string;meaningEn:string};
type CrossEntry={cardId:string;row:number;col:number;direction:string};
type SearchEntry={cardId:string;start:number;end:number};
type SprintEntry={label:string;cardIds:string[]};
type Layout={memory?:string[];sprint?:SprintEntry[];crossword?:{height:number;width:number;entries:CrossEntry[]};wordSearch?:{grid:string[];entries:SearchEntry[]}};
export type CrossWord={card:GameCard;cells:number[];direction:'across'|'down';number:number};
export type Crossword={height:number;width:number;words:CrossWord[]};
export type WordSearch={grid:string[];words:{card:GameCard;cells:number[]}[]};
export type SprintCategory={label:string;cards:GameCard[]};
export type VocabularyGameSet={memory?:GameCard[];crossword?:Crossword;wordSearch?:WordSearch;sprint?:SprintCategory[]};
const validCard=(c:GameCard)=>!!c.id&&!!c.term.trim()&&!!c.meaningEn.trim();
export const normalizeGameWord=(s:string)=>s.trim().replace(/ +/g,'').toUpperCase();
export const gameWordLengths=(s:string)=>s.trim().split(/ +/).map(p=>p.length).join(', ');
const gridWord=(c:GameCard)=>/^[A-Za-z]+(?: [A-Za-z]+)*$/.test(c.term)&&normalizeGameWord(c.term).length>=3&&normalizeGameWord(c.term).length<=12;
export function wordPath(size:number,start:number,end:number):number[]{
 if(!Number.isSafeInteger(size)||size<2||size>12||![start,end].every(n=>Number.isSafeInteger(n)&&n>=0&&n<size*size)||start===end)return [];
 const r=Math.floor(start/size),c=start%size,dr=Math.floor(end/size)-r,dc=end%size-c;
 if(dr&&dc&&Math.abs(dr)!==Math.abs(dc))return [];
 return Array.from({length:Math.max(Math.abs(dr),Math.abs(dc))+1},(_,i)=>(r+i*Math.sign(dr))*size+c+i*Math.sign(dc));
}
export function wordSearchCellAt(size:number,x:number,y:number,left:number,top:number,width:number,height:number):number|null{
 if(!Number.isSafeInteger(size)||size<2||size>12||![x,y,left,top,width,height].every(Number.isFinite)||width<=0||height<=0)return null;
 const dx=x-left,dy=y-top;
 if(dx<0||dy<0||dx>=width||dy>=height)return null;
 return Math.floor(dy/height*size)*size+Math.floor(dx/width*size);
}
export function resolveVocabularyGames(id:string,cards:readonly GameCard[],specs:Readonly<Record<string,Layout>>=layouts):VocabularyGameSet{
 const spec=Object.prototype.hasOwnProperty.call(specs,id)?specs[id]:undefined;if(!spec)return {};
 const map=new Map(cards.filter(validCard).map(c=>[c.id,c]));
 if(map.size!==cards.length)return {};
 const find=(ids:string[])=>{const found=ids.map(id=>map.get(id));return found.every((c):c is GameCard=>!!c)&&new Set(ids).size===ids.length?found:undefined};
 const games:VocabularyGameSet={};
 if(spec.memory){const found=find(spec.memory);
  if(found&&found.length>=4&&found.length<=6&&new Set(found.map(c=>c.term.toLowerCase())).size===found.length&&new Set(found.map(c=>c.meaningEn.toLowerCase())).size===found.length)games.memory=found;
 }
 if(spec.crossword){
  const {height,width,entries}=spec.crossword,found=find(entries.map(e=>e.cardId));
  if([height,width].every(n=>Number.isSafeInteger(n)&&n>=3&&n<=12)&&found&&found.length>=4&&found.length<=8&&found.every(gridWord)&&new Set(found.map(c=>normalizeGameWord(c.term))).size===found.length){
   const letters=new Map<number,{char:string;directions:Set<string>}>();
   const words:CrossWord[]=[];let valid=true;
   for(const [i,e] of entries.entries()){
    const card=found[i],direction=e.direction;
    if((direction!=='across'&&direction!=='down')||![e.row,e.col].every(Number.isSafeInteger)||e.row<0||e.col<0||
      e.row+(direction==='down'?normalizeGameWord(card.term).length-1:0)>=height||e.col+(direction==='across'?normalizeGameWord(card.term).length-1:0)>=width){valid=false;break}
    const cells=Array.from({length:normalizeGameWord(card.term).length},(_,j)=>(e.row+(direction==='down'?j:0))*width+e.col+(direction==='across'?j:0));
    for(const [j,cell] of cells.entries()){
     const char=normalizeGameWord(card.term)[j],old=letters.get(cell);
     if(old&&(old.char!==char||old.directions.has(direction))){valid=false;break}
     if(old)old.directions.add(direction);else letters.set(cell,{char,directions:new Set([direction])});
    }
    if(!valid)break;words.push({card,cells,direction,number:0});
   }
   const connected=new Set<number>([0]);for(let i=0;i<words.length;i++)for(const [j,w] of words.entries())if([...connected].some(k=>words[k].cells.some(c=>w.cells.includes(c))))connected.add(j);
   if(valid&&words.length===found.length&&connected.size===words.length){
    const starts=[...new Set(words.map(w=>w.cells[0]))].sort((a,b)=>a-b);
    for(const word of words)word.number=starts.indexOf(word.cells[0])+1;
    words.sort((a,b)=>a.number-b.number||a.direction.localeCompare(b.direction));games.crossword={height,width,words};
   }
  }
 }
 if(spec.wordSearch){
  const {grid,entries}=spec.wordSearch,size=grid.length,found=find(entries.map(e=>e.cardId));
  if(size>=6&&size<=10&&grid.every(row=>row.length===size&&/^[A-Z]+$/.test(row))&&found&&found.length>=4&&found.length<=10&&found.every(gridWord)&&new Set(found.map(c=>normalizeGameWord(c.term))).size===found.length){
   const words=entries.map((e,i)=>({card:found[i],cells:wordPath(size,e.start,e.end)}));
   const letters=grid.join('');
   const unique=(w:typeof words[number])=>{
    const target=normalizeGameWord(w.card.term);
    if(w.cells.map(n=>letters[n]).join('')!==target)return false;
    let count=0;
    for(let r=0;r<size;r++)for(let c=0;c<size;c++)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
     if(!dy&&!dx)continue;
     const endR=r+dy*(target.length-1),endC=c+dx*(target.length-1);
     if(endR<0||endR>=size||endC<0||endC>=size)continue;
     const path=wordPath(size,r*size+c,endR*size+endC);
     if(path.map(n=>letters[n]).join('')===target&&++count>1)return false;
    }
    return count===1;
   };
   if(words.every(unique))games.wordSearch={grid,words};
  }
 }
 if(spec.sprint&&Array.isArray(spec.sprint)&&spec.sprint.length>=2&&spec.sprint.length<=4&&spec.sprint.every(g=>g&&typeof g.label==='string'&&Array.isArray(g.cardIds)&&g.cardIds.every(id=>typeof id==='string'))){
  const labels=spec.sprint.map(g=>g.label.trim()),ids=spec.sprint.flatMap(g=>g.cardIds);
  if(labels.every(Boolean)&&new Set(labels.map(l=>l.toLowerCase())).size===labels.length&&ids.length>=6&&ids.length<=24&&new Set(ids).size===ids.length){
   const cats=spec.sprint.map(g=>({label:g.label,cards:find(g.cardIds)}));
   if(cats.every(g=>g.cards&&g.cards.length>=2))games.sprint=cats.map(g=>({label:g.label,cards:g.cards!}));
  }
 }
 return games;
}
