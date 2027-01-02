import release from '../content/interactive-1.35.0.json';
import nextRelease from '../content/interactive-1.36.0.json';
import speProRelease from '../content/interactive-1.37.0.json';
import speProUxRelease from '../content/interactive-1.38.0.json';
import phase1Release from '../content/interactive-1.39.0.json';
import phase2Release from '../content/interactive-1.40.0.json';
import q5Release from '../content/interactive-1.40.1.json';
import batch01Release from '../content/interactive-1.41.0.json';
import stage3Release from '../content/interactive-1.42.0.json';
import authenticityRelease from '../content/interactive-1.42.1.json';
import grammarStage01 from '../content/interactive-1.43.0.json';
import grammarFinal from '../content/interactive-1.43.1.json';
import vocabularyFinal from '../content/interactive-1.43.2.json';
import authenticityR2 from '../content/interactive-1.43.3.json';
import contextDiversity from '../content/interactive-1.43.4.json';
import type {InteractivePilotBinding,InteractiveBindingInput} from './interactive-pilot-runtime';
import type {StoredAcademicPackage} from './storage-retention';

export const interactiveRelease=release as unknown as InteractivePilotBinding;
export const interactiveReleases:readonly InteractivePilotBinding[]=[interactiveRelease,nextRelease as unknown as InteractivePilotBinding,speProRelease as unknown as InteractivePilotBinding,speProUxRelease as unknown as InteractivePilotBinding,phase1Release as unknown as InteractivePilotBinding,phase2Release as unknown as InteractivePilotBinding,q5Release as unknown as InteractivePilotBinding,batch01Release as unknown as InteractivePilotBinding,stage3Release as unknown as InteractivePilotBinding,authenticityRelease as unknown as InteractivePilotBinding,grammarStage01 as unknown as InteractivePilotBinding,grammarFinal as unknown as InteractivePilotBinding,vocabularyFinal as unknown as InteractivePilotBinding,authenticityR2 as unknown as InteractivePilotBinding,contextDiversity as unknown as InteractivePilotBinding];
const identities=[
 {version:'1.35.0',packageHash:'67dc9b63743df71b8929e32f3a1ba30ec1274210734273522f692a64fb4d91d9',manifestHash:'10dd4dabb9f62c744b180db554be9750757fb26c964a67407672cb7528b71061'},
 {version:'1.36.0',packageHash:'ece36dafe20cbd5f3c3b43b9f7aca901df3d8a2534ad63cf7b5f62c5939f9d92',manifestHash:'a56c60af70578330096b726a6cf671c008822fe9d492fe79a2532746ced4f25f'},
 {version:'1.37.0',packageHash:'4d15c65a5cce1f11f9aafe810f9d140564809b53c0f8b0a343b3f566686d9d27',manifestHash:'3c8013acf127bf84e246587bcefbd7a3545f761e7769136f3d2dd15a94a68dd8'},
 {version:'1.38.0',packageHash:'a1b291ae3552bef3ac64857b8ca9d16e16401abfc5ab36140d7823f1fabbae93',manifestHash:'71228a7a092ad1d253585526332e0b106437365fb80629c43d88ed1cadd3839f'},
 {version:'1.39.0',packageHash:'39af4512b3e8892cf5392c108828a4cd456b8561a7147d0641593a31f72a8057',manifestHash:'91d688e9dc81d7c92e7a0a56a1189b758da990d9fe851dbf5af0bb23837a0cd7'},
 {version:'1.40.0',packageHash:'817cdfa0915c2fe609d20ec603ad4f7de38fef737f1ceed2a007b36abf4cd600',manifestHash:'57de5c871539b496778bf1ab3e3328bb2a45588779f9598f962d8fbbeb90d64a'},
 {version:'1.40.1',packageHash:'7322657e67bf55d19e0f8fa16c1bf33f54c499f0ccf4daa003d584f30a5b7013',manifestHash:'eb0814aa1140a176a824f04f8c9c35f49fe4c57a6bf82f7f637695c7df239c31'},
 {version:'1.41.0',packageHash:'98604e785fab60d72f8293ec0d4b1c13e3437efe0b3247f3330c2ac74617401c',manifestHash:'8c38f1ca49c072188f61769e100282f55bc3055293d333c7ed039cebfed4a2e9'},
 {version:'1.42.0',packageHash:'65a8b220d73366bb325ad6389c5558e9f7bcab7d2ad47705308e60f6b1bca541',manifestHash:'15206c67ee18fc7810ba978236b25b7814c151123004fd498a4f3d4f1461ed67'},
 {version:'1.42.1',packageHash:'07964c8198713624375ebfa1347bfa052d78bb9997176a780da761aec646b2a8',manifestHash:'38a316748efab687e45c194d1223b7e81f84fb69336cdb9c0f78eb1142699d51'},
 {version:'1.43.0',packageHash:'273a0ae27ca9fd803349689082cb5cc9bdf37ff3c7ef373ddae8d45bc41d86b8',manifestHash:'bfceb4572b95d96a0774c1314807fc21753f13f3e7ea3e7b1f12d2ce000f0c2d'},
 {version:'1.43.1',packageHash:'0117e01ce7bdbe6aabc61fdef2b9fa3b2fe0bdbdad4759d96ce4cf47ad16788c',manifestHash:'e7d0d379e5a41cad8b009a5a680032b9fbf9bd51c8a8acd4aba00a051fe2d7ae'},
 {version:'1.43.2',packageHash:'089f46cd76772fdae9699ff6175f297a4c7c625e4204f8b4bb5f65d985613f57',manifestHash:'f127b32a6f0978e7f718fd49799d02e71664cf47b2722cb111c12facf41b9de9'},
 {version:'1.43.3',packageHash:'673f09f507634d563c85be8f1f9c167622cb246a88f844afb0b1ace8b972b40f',manifestHash:'ea5a4e4187ca7286d7cd4e0f3ca4eaae8455b6dd9134ef52ac71591c03479214'},
 {version:'1.43.4',packageHash:'e587cb44834af724acaf15f951d280aedce167963662f24472e0458bfb2105ab',manifestHash:'404c2ff9c33ea900cf4f8823bb0a4604154ee59872e130e6d3faa03d72b94224'}
] as const;
type Digest=(value:unknown)=>Promise<string>;
export async function requireBinding(v:string,hash:string,input:InteractiveBindingInput|undefined,digest:Digest):Promise<InteractivePilotBinding|undefined>{
 const expected=identities.find(x=>v===x.version||hash===x.packageHash);
 if(!expected)return undefined;
 const candidates:readonly InteractivePilotBinding[]=input===undefined?[]:Array.isArray(input)?input:[input as InteractivePilotBinding];
 const b=candidates.find(x=>x.manifest.version===v);
 if(v!==expected.version||hash!==expected.packageHash||!b||b.packageDigest!==expected.packageHash||
    b.manifest.version!==v||b.manifestDigest!==expected.manifestHash||await digest(b.manifest)!==expected.manifestHash)
  throw Error('Interactive curriculum identity mismatch. Saved work was not changed.');
 return b;
}
export async function verifyInteractiveRecord(p:StoredAcademicPackage,digest:Digest){
 if(!identities.some(x=>p.version===x.version||p.source.schema_version===x.version||p.digest===x.packageHash))return;
 const b=await requireBinding(p.version,p.digest,interactiveReleases,digest);
 if(!b||p.id!==b.manifest.packageId||p.source.package_id!==p.id||p.source.schema_version!==p.version)
  throw Error('Invalid interactive curriculum identity.');
 if(!p.archive){
  if(await digest(p.source)!==b.packageDigest)throw Error('Interactive curriculum checksum mismatch.');
  return;
 }
 const seen=new Set<string>();
 for(const lesson of p.source.lessons){
  if(seen.has(lesson.id)||await digest(lesson)!==b.lessonDigests[lesson.id])throw Error('Invalid archived interactive lesson.');
  seen.add(lesson.id);
 }
}
