import release from '../content/interactive-1.35.0.json';
import type {InteractivePilotBinding} from './interactive-pilot-runtime';
import type {StoredAcademicPackage} from './storage-retention';

export const interactiveRelease=release as unknown as InteractivePilotBinding;
const version='1.35.0';
const packageHash='67dc9b63743df71b8929e32f3a1ba30ec1274210734273522f692a64fb4d91d9';
const manifestHash='10dd4dabb9f62c744b180db554be9750757fb26c964a67407672cb7528b71061';
type Digest=(value:unknown)=>Promise<string>;
export async function requireBinding(v:string,hash:string,b:InteractivePilotBinding|undefined,digest:Digest){
 if(v!==version&&hash!==packageHash)return;
 if(v!==version||hash!==packageHash||!b||b.packageDigest!==packageHash||
    b.manifest.version!==version||b.manifestDigest!==manifestHash||await digest(b.manifest)!==manifestHash)
  throw Error('Interactive curriculum identity mismatch. Saved work was not changed.');
}
export async function verifyInteractiveRecord(p:StoredAcademicPackage,digest:Digest){
 if(p.version!==version&&p.source.schema_version!==version&&p.digest!==packageHash)return;
 await requireBinding(p.version,p.digest,interactiveRelease,digest);
 if(p.version!==version||p.id!==interactiveRelease.manifest.packageId||p.source.package_id!==p.id||p.source.schema_version!==version)
  throw Error('Invalid interactive curriculum identity.');
 if(!p.archive){
  if(await digest(p.source)!==packageHash)throw Error('Interactive curriculum checksum mismatch.');
  return;
 }
 const seen=new Set<string>();
 for(const lesson of p.source.lessons){
  if(seen.has(lesson.id)||await digest(lesson)!==interactiveRelease.lessonDigests[lesson.id])throw Error('Invalid archived interactive lesson.');
  seen.add(lesson.id);
 }
}
