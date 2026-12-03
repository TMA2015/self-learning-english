'use strict';
// Local manual calibration using existing installed dependencies. No workflow, deploy or live data.
// Run from application directory: node tests/writing-formative-live-calibration.cjs
const path=require('node:path'),fs=require('node:fs'),os=require('node:os'),http=require('node:http');
const root=path.resolve(__dirname,'..');
(async()=>{
 const {build}=await import('vite');
 const out=fs.mkdtempSync(path.join(os.tmpdir(),'sle-writing-calibration-'));
 try{
  // Respect existing explicitly configured local debug mode; never read or print a token.
  const define={'process.env.NODE_ENV':JSON.stringify('production')};
  for(const key of ['NEXT_PUBLIC_FIREBASE_API_KEY','NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN','NEXT_PUBLIC_FIREBASE_PROJECT_ID','NEXT_PUBLIC_FIREBASE_APP_ID','NEXT_PUBLIC_FIREBASE_APP_CHECK_SITE_KEY','NEXT_PUBLIC_GEMINI_MODEL','NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG'])define['process.env.'+key]=JSON.stringify(process.env[key]||'');
  await build({root,configFile:false,logLevel:'error',define,build:{outDir:out,emptyOutDir:true,target:'es2022',minify:false,lib:{entry:path.join(root,'tests/writing-formative-live-calibration-entry.mjs'),formats:['iife'],name:'SleSyntheticCalibration',fileName:()=> 'bundle.js'}}});
  const bundle=fs.readFileSync(path.join(out,'bundle.js'));
  const server=http.createServer((req,res)=>{
   res.setHeader('Cache-Control','no-store');
   if(req.url==='/bundle.js'){res.setHeader('Content-Type','text/javascript');res.end(bundle);return}
   if(req.url!=='/'){res.writeHead(404);res.end();return}
   res.setHeader('Content-Type','text/html;charset=utf-8');
   res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>SLE local synthetic calibration</title><style>body{font:16px system-ui;max-width:960px;margin:2rem auto;padding:1rem}button,select{margin:0.5rem;padding:0.5rem;max-width:100%}pre{white-space:pre-wrap;overflow-wrap:anywhere}</style><h1>Writing — local synthetic calibration</h1><div id="app"></div><script src="/bundle.js"></script>');
  });
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
  console.log('Local-only synthetic calibration: http://127.0.0.1:'+server.address().port+'/');
  console.log('Open in a separate browser profile. No requests until explicitly confirmed and clicked. Existing App Check remains enforced. Ctrl+C to stop.');
  const stop=()=>server.close(()=>{fs.rmSync(out,{recursive:true,force:true});process.exit(0)});
  process.once('SIGINT',stop);process.once('SIGTERM',stop);
 }catch(e){fs.rmSync(out,{recursive:true,force:true});throw e}
})().catch(()=>{console.error('Local calibration could not build/start. Check frozen dependencies and candidate checkout.');process.exitCode=1});
