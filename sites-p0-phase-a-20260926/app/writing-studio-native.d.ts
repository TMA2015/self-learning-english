export type StudioEngine={setMode:(mode:'guided'|'map')=>void;setLanguage:()=>void;dispose:()=>void};
export function mountStudioEngine(host:HTMLElement,bridge:object,workspaceKey:string,mode:'guided'|'map'):StudioEngine;
