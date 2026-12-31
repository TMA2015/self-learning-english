import {Fragment,type ReactNode} from 'react';
// Deliberately small, text-only Markdown subset. No HTML, links or executable content.
export function Inline({text,preserveLiteral=false}:{text:string;preserveLiteral?:boolean}){
 // In generic notes do not consume adjacent/unmatched asterisks: some
 // grammar examples use a literal * to mark an unacceptable form.
 const parts=text.split(preserveLiteral?/(?<!\*)(\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|\*[^*]+\*)(?!\*)/g:/(\*\*[^*]+\*\*|\*(?:\*\*[^*]+\*\*|[^*])+\*)/g);
 return <>{parts.map((part,i)=>preserveLiteral&&i%2===0?part:preserveLiteral&&part.startsWith('***')?<strong key={i}><em>{part.slice(3,-3)}</em></strong>:part.startsWith('**')?<strong key={i}>{part.slice(2,-2)}</strong>:part.startsWith('*')?<em key={i}><Inline text={part.slice(1,-1)} preserveLiteral={preserveLiteral}/></em>:part)}</>;
}
// Only the generic lesson-note path uses this presentation normalization.
// A CORE marker is an authoring label, not a learner-facing heading. Keep the
// actual heading/body verbatim and leave markers inside ordinary text alone.
const overviewCorePrefix=/^(\s*(?:#{1,6}\s+)?(?:\*\*)?)CORE[- ]+[1-4]\s*[:—–-]\s*/i;
const overviewHeading=/^#{1,6}\s+(\S.*)$/;
export function TeachingBlocks({text,overview=false}:{text:string;overview?:boolean}){
 const lines=text.replace(/\r\n?/g,'\n').split('\n').map(line=>overview?line.replace(overviewCorePrefix,'$1'):line);const blocks:ReactNode[]=[];
 const heading=(line:string)=>overview?overviewHeading.exec(line):null;
 for(let i=0;i<lines.length;){
  if(!lines[i].trim()){i++;continue}
  const subheading=heading(lines[i]);
  if(subheading){blocks.push(<h4 className="sle-overview-subheading" key={'heading-'+i++}><Inline text={subheading[1]} preserveLiteral/></h4>);continue;}
  if(lines[i].startsWith('|')){
   const rows:string[][]=[];while(i<lines.length&&lines[i].startsWith('|')){const row=lines[i++].split('|').slice(1,-1).map(s=>s.trim());if(!row.every(c=>/^:?-+:?$/.test(c)))rows.push(row)}
   blocks.push(<div className="gdp-table-scroll" tabIndex={0} role="region" aria-label="Lesson comparison table" key={i}><table><thead><tr>{rows[0]?.map((c,k)=><th scope="col" key={k}><Inline text={c} preserveLiteral={overview}/></th>)}</tr></thead><tbody>{rows.slice(1).map((row,j)=><tr key={j}>{row.map((c,k)=><td key={k}><Inline text={c} preserveLiteral={overview}/></td>)}</tr>)}</tbody></table></div>);continue;
  }
  if(/^[-*] /.test(lines[i])){
   const items:string[]=[];while(i<lines.length&&/^[-*] /.test(lines[i]))items.push(lines[i++].slice(2));
   blocks.push(<ul className="gdp-items" key={i}>{items.map((item,j)=><li key={j}><Inline text={item} preserveLiteral={overview}/></li>)}</ul>);continue;
  }
  if(/^\d{1,2}[.)] /.test(lines[i])){
   const items:string[]=[];while(i<lines.length&&/^\d{1,2}[.)] /.test(lines[i]))items.push(lines[i++].replace(/^\d{1,2}[.)] /,''));
   blocks.push(<ol className="gdp-items" key={i}>{items.map((item,j)=><li key={j}><Inline text={item} preserveLiteral={overview}/></li>)}</ol>);continue;
  }
  const paragraph:string[]=[];while(i<lines.length&&lines[i].trim()&&!lines[i].startsWith('|')&&!/^[-*] |^\d{1,2}[.)] /.test(lines[i])&&!heading(lines[i]))paragraph.push(lines[i++]);
  blocks.push(<p key={i}>{paragraph.map((line,j)=><Fragment key={j}>{j>0&&<br/>}<Inline text={line} preserveLiteral={overview}/></Fragment>)}</p>);
 }
 return <>{blocks}</>;
}
