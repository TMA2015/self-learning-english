import layouts from '../content/vocabulary-game-layouts.json';
export type GameCard={id:string;term:string;meaningEn:string};
type CrossEntry={cardId:string;row:number;col:number;direction:string};
type SearchEntry={cardId:string;start:number;end:number};
type Layout={memory?:string[];crossword?:{height:number;width:number;entries:CrossEntry[]};wordSearch?:{grid:string[];entries:SearchEntry[]}};
export type CrossWord={card:GameCard;cells:number[];direction:'across'|'down';number:number};
export type Crossword={height:number;width:number;words:CrossWord[]};
export type WordSearch={grid:string[];words:{card:GameCard;cells:number[]}[]};
export type VocabularyGameSet={memory?:GameCard[];crossword?:Crossword;wordSearch?:WordSearch};
const validCard=(c:GameCard)=>!!c.id&&!!c.term.trim()&&!!c.meaningEn.trim();
const single=(c:GameCard)=>/^[A-Za-z]{3,12}$/.test(c.term);
export const normalizeGameWord=(s:string)=>s.trim().toUpperCase();
export function wordPath(size:number,start:number,end:number):number[]{
 if(!Number.isSafeInteger(size)||size<2||size>12||![start,end].every(n=>Number.isSafeInteger(n)&&n>=0&&n<size*size)||start===end)return [];
 const r=Math.floor(start/size),c=start%size,dr=Math.floor(end/size)-r,dc=end%size-c;
 if(dr&&dc&&Math.abs(dr)!==Math.abs(dc))return [];
 return Array.from({length:Math.max(Math.abs(dr),Math.abs(dc))+1},(_,i)=>(r+i*Math.sign(dr))*size+c+i*Math.sign(dc));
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
  if([height,width].every(n=>Number.isSafeInteger(n)&&n>=3&&n<=12)&&found&&found.length>=4&&found.length<=8&&found.every(single)){
   const letters=new Map<number,{char:string;directions:Set<string>}>();
   const words:CrossWord[]=[];let valid=true;
   for(const [i,e] of entries.entries()){
    const card=found[i],direction=e.direction;
    if((direction!=='across'&&direction!=='down')||![e.row,e.col].every(Number.isSafeInteger)||e.row<0||e.col<0||
      e.row+(direction==='down'?card.term.length-1:0)>=height||e.col+(direction==='across'?card.term.length-1:0)>=width){valid=false;break}
    const cells=Array.from({length:card.term.length},(_,j)=>(e.row+(direction==='down'?j:0))*width+e.col+(direction==='across'?j:0));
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
  if(size>=6&&size<=10&&grid.every(row=>row.length===size&&/^[A-Z]+$/.test(row))&&found&&found.length>=4&&found.every(single)){
   const words=entries.map((e,i)=>({card:found[i],cells:wordPath(size,e.start,e.end)}));
   if(words.every(w=>w.cells.map(n=>grid[Math.floor(n/size)][n%size]).join('')===normalizeGameWord(w.card.term)))games.wordSearch={grid,words};
  }
 }
 return games;
}
