'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

const root=path.join(__dirname,'..');
const out=path.join(root,'dist','client');
assert(fs.existsSync(out),'Firebase static build must emit dist/client');

for(const relative of [
  'index.html',
  'favicon.svg',
  'branding/english-app-icon.svg',
  'branding/g-learning-mark.svg',
  'foundation-audio/LIS-A1-01-v1.mp3',
  'foundation-audio/LIS-A1-02-v1.mp3',
  'foundation-audio/LIS-B1-03-v1.mp3',
  'foundation-audio/LIS-A2-01-v2.mp3',
  'foundation-audio/LIS-A2-02-v1.mp3',
  'foundation-audio/LIS-B1-01-v2.mp3',
  'foundation-audio/LIS-B1-02-v1.mp3',
  'foundation-audio/LIS-A1-01-v2.mp3',
  'foundation-audio/LIS-A2-02-v2.mp3',
  'foundation-audio/LIS-B1-02-v2.mp3',
  'foundation-audio/LIS-A2-03-v1.mp3',
  'foundation-audio/LIS-B1-04-v1.mp3',
  'pronunciation-audio/PRO-A2-01-v1.mp3',
  'pronunciation-audio/PRO-A2-02-v1.mp3',
  'pronunciation-audio/PRO-A2-03-v1.mp3',
  'pronunciation-audio/PRO-B1-01-v1.mp3',
  'pronunciation-audio/PRO-B1-02-v1.mp3',
]){
  assert(fs.existsSync(path.join(out,relative)),relative+' missing from Firebase Hosting build');
}

for(const [name,manifest] of Object.entries({listening:require('../content/foundation-audio.json'),pronunciation:require('../content/pronunciation-audio.json')})){
 for(const m of Object.values(manifest)){const relative=m.url.replace(/^\//,'');assert(fs.readFileSync(path.join(out,relative)).equals(fs.readFileSync(path.join(root,'public',relative))),name+' built asset must be byte-identical');}
}
const crypto=require('node:crypto');
const phase1Media=require('../content/spe-pro-phase1-media.json');
if(['1.39.0','1.40.0','1.40.1','1.41.0','1.42.0','1.42.1','1.43.0','1.43.1','1.43.2','1.43.3','1.43.4'].includes(require('../content/active-release.json').version)){
 const relative=phase1Media.url.replace(/^\//,'');
 const bytes=fs.readFileSync(path.join(out,relative));
 assert(bytes.equals(fs.readFileSync(path.join(root,'public',relative))),'Phase1 built MP3 exact bytes');
 assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),phase1Media.sha256,'Phase1 built audio hash');
}
const diagnosticManifest=require('../content/diagnostic-audio-manifest.json');
assert.equal(Object.keys(diagnosticManifest).length,15,'Diagnostic must have 15 MP3 mappings');
for(const [taskId,m] of Object.entries(diagnosticManifest)){
 const relative=m.url.replace(/^\//,'');
 const sourceFile=path.join(root,'public',relative),builtFile=path.join(out,relative);
 assert(fs.existsSync(sourceFile)&&fs.existsSync(builtFile),taskId+': diagnostic MP3 missing from build');
 const bytes=fs.readFileSync(builtFile);
 assert(bytes.equals(fs.readFileSync(sourceFile)),taskId+': diagnostic MP3 changed during build');
 assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),m.sha256,taskId+': diagnostic audio SHA-256 mismatch');
}
// Check the actual current release; protected historical bytes are checked by
// current-curriculum-integrity and the upgrade gates, not by forcing new
// reviewed lesson objects or rubric additions to equal old releases.
const {manifest:release,source:active}=require('../scripts/active-release.cjs').verifyActiveRelease();
assert.equal(active.schema_version,release.version);
assert.equal(active.lessons.length,release.lessons);
assert.equal(active.lessons.flatMap(l=>l.activities).length,release.activities);
const rights=require('../content/audio-rights-register.json');
for(const entry of rights.entries){
 assert(entry.asset_path.startsWith('public/'),'Invalid audio path');
 const relative=entry.asset_path.slice('public/'.length);
 const bytes=fs.readFileSync(path.join(out,relative));
 assert(bytes.equals(fs.readFileSync(path.join(root,entry.asset_path))),relative+' built bytes differ from source');
 assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),entry.sha256,relative+' built audio differs from rights SHA');
}
const runtimeSource=fs.readFileSync(path.join(root,'infrastructure','browser','local-runtime.ts'),'utf8');
assert(runtimeSource.includes("import activeCurriculum from '../../content/active-curriculum.json'"),
  'Static browser runtime must bundle the reviewed active curriculum');
const raw=fs.readFileSync(path.join(root,'content/curriculum-1.15.0-candidate.json'));const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;const sha=v=>crypto.createHash('sha256').update(v).digest('hex');assert.equal(sha(raw),'981a7273a9158c9e53a0e3336de1a88892024f617330d797d534f9e293dc4426');assert.equal(sha(JSON.stringify(canonical(JSON.parse(raw)))),'66663bb61cf60b266d25e8abd890e81ad27398d3ebee9b7cd5cd211de878b1e8');
const html=fs.readFileSync(path.join(out,'index.html'),'utf8');
assert(!html.includes('/self-learning-english/self-learning-english/'),'Firebase build must not duplicate a GitHub Pages base path');

const routePage=fs.readFileSync(path.join(root,'app','page.tsx'),'utf8');
const sourcePage=fs.readFileSync(path.join(root,'app','home-client.tsx'),'utf8');
assert(routePage.includes('export const dynamic = "force-static"'),'root learning route must remain explicitly static');
assert(!sourcePage.includes('fetch("/api/evaluate"'),'browser Writing flow must not call /api/evaluate directly');
assert(!sourcePage.includes('"/api/practice"'),'browser Writing flow must not call /api/practice directly');
assert(sourcePage.includes('evaluateWritingProcess('));
assert(sourcePage.includes('saveGardenRelevantIdea('));

const client=fs.readFileSync(path.join(root,'infrastructure','browser','client-services.ts'),'utf8');
assert(client.includes("if(!browserLearningEnabled())return jsonFetch('/api/evaluate'"),'Sites Writing API fallback must remain');
assert(client.includes("if(!browserLearningEnabled())return jsonFetch('/api/practice'"),'Sites mini-practice API fallback must remain');
assert(client.includes('publicPath(view.audio.url)'),'Listening audio must pass through the static public-path helper');

assert(client.includes('publicPath(view.pronunciationAudio.url)'),'Pronunciation audio must use publicPath');
const firebaseConfig=fs.readFileSync(path.join(root,'firebase.json'),'utf8');
const firebase=JSON.parse(firebaseConfig);
assert.equal(firebase.hosting?.target,'english');
assert.equal(firebase.hosting?.public,'dist/client');

function walk(dir){
  return fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{
    const full=path.join(dir,entry.name);
    return entry.isDirectory()?walk(full):[full];
  });
}
const textAssets=walk(out).filter(file=>/\.(?:html|js|css|json|txt|xml|svg)$/i.test(file));
// Check the emitted artifact, not just its source import. The active
// runtime package digest and all active lesson/activity IDs must be emitted.
const builtJS=walk(out).filter(file=>/\.js$/i.test(file));
assert(builtJS.length>0,'No static JavaScript emitted by Firebase build');
const js=builtJS.map(file=>fs.readFileSync(file,'utf8')).join('\n');
assert(js.includes(release.canonicalSha256),'Built JS missing active package identity');
for(const l of active.lessons){
 assert(js.includes(l.id),l.id+' missing from built JS');
 for(const q of l.activities)assert(js.includes(q.id),q.id+' missing from built JS');
}
const allowedPublicFirebaseWebApiKeys=new Set([
  'AIzaSyAnCa-t04dmwFHLARYN77o866tomq4RUBg',
]);
for(const file of textAssets){
  const text=fs.readFileSync(file,'utf8');
  for(const key of text.match(/AIza[0-9A-Za-z_-]{20,}/g)??[]){
    assert(allowedPublicFirebaseWebApiKeys.has(key),'Unexpected Google API key-shaped value found in '+file);
  }
  assert(!/(?:^|[^A-Za-z0-9])sk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{20,}/.test(text),'OpenAI API key-shaped secret found in '+file);
  assert(!/-----BEGIN (?:RSA |EC )?PRIVATE KEY-----|\"type\"\s*:\s*\"service_account\"/.test(text),'Service-account/private-key material found in '+file);
  assert(!/GEMINI_API_KEY\s*[=:]/.test(text),'Direct Gemini API key configuration found in '+file);
  assert(!/generativelanguage\.googleapis\.com/.test(text),'Browser must not call Gemini Developer API directly: '+file);
}

console.log(JSON.stringify({
  result:'PASS',
  output:'dist/client',
  hosting:'g-learning-english',
  curriculum:active.schema_version,
  staticAudioFiles:rights.entries.length,
  criticalBrowserWritingServerFree:true,
  secretShapeScan:true,
  publicFirebaseWebApiKeyAllowlisted:true,
  directGeminiApiKey:false,
}));
