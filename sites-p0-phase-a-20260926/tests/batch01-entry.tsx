import React from 'react';
import {createRoot} from 'react-dom/client';
import {FoundationDemo} from '../app/foundation';
import '../app/globals.css';
import '../app/foundation-practice-compact.css';
function Fixture(){
 const [id,setId]=React.useState<string|undefined>(location.hash.slice(1));
 return <FoundationDemo skill="listening" requestedLessonId={id} onRequestedLessonHandled={()=>setId(undefined)}/>;
}
createRoot(document.getElementById('app')!).render(<Fixture/>);
