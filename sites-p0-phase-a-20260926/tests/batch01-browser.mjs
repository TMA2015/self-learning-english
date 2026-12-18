import {build} from 'vite';
import {resolve} from 'node:path';
// Substitute the candidate only in this isolated browser test, never the active files.
await build({configFile:false,publicDir:false,resolve:{alias:[{find:/^.*\/content\/active-curriculum\.json$/,replacement:resolve('content/curriculum-1.41.0-candidate.json')}]},define:{'process.env':JSON.stringify({NODE_ENV:'production',NEXT_PUBLIC_LEARNING_RUNTIME:'browser'}),'process.env.NODE_ENV':'"production"'},build:{outDir:'.sites-runtime/batch01',minify:false,lib:{entry:resolve('tests/batch01-entry.tsx'),formats:['iife'],name:'Batch01',fileName:()=> 'app.js',cssFileName:'app'}}});
