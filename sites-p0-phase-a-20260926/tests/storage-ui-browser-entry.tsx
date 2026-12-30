import React from 'react';
import {createRoot} from 'react-dom/client';
import {LocalBackupPanel} from '../app/local-backup-panel';
import {localAcademicRuntime} from '../infrastructure/browser/local-runtime';
import {BrowserLocalAcademicRepository} from '../infrastructure/storage/browser-local-repositories';
import {sourceDigest} from '../application/academic-service';
import {englishLosslessStore} from '../infrastructure/browser/lossless-browser-storage';
import {mapSeed,type Seed} from '../domain/academic';
import curriculum from '../content/curriculum-1.18.0-candidate.json';
import activeRelease from '../content/active-release.json';

const PREFIX='g-learning:english:v1';
const mode=new URL(location.href).searchParams.get('phase');
const report=(value:string,details:unknown)=>{
 document.getElementById('sle-test-result')!.textContent=value+' '+JSON.stringify(details);
 document.documentElement.setAttribute('data-sle-panel',value);
};
const assert=(value:unknown,message:string)=>{if(!value)throw new Error('UI ASSERT: '+message)};
const wait=async(fn:()=>boolean,message:string)=>{
 // A V2 recovery contains multiple versioned curriculum sources. Browser
 // crypto/subtle hashes those blobs asynchronously; do not exhaust virtual
 // timer polling before the file verification task has a chance to complete.
 for(let n=0;n<1600;n++){
  if(fn())return;
  await new Promise(resolve=>setTimeout(resolve,30));
 }
 throw Error('UI TIMEOUT: '+message+'; current status: '+(document.querySelector('[role="status"]')?.textContent??'<none>'));
};
const findButton=(caption:string)=>{
 return [...document.querySelectorAll('button')].find(b=>b.textContent?.includes(caption)) as HTMLButtonElement|undefined;
};
const action=async(caption:string)=>{
 const button=findButton(caption);
 assert(button&&!button.disabled,'Button missing or disabled: '+caption);
 button!.click();
};
const status=()=>document.querySelector('[role="status"]')?.textContent??'';
const upload=async(id:string,contents:string,filename:string)=>{
 const input=document.getElementById(id) as HTMLInputElement|null;
 assert(input&&!input.disabled,'File upload missing or disabled: '+id);
 const file=new File([contents],filename,{type:'application/json'});
 const transfer=new DataTransfer();
 transfer.items.add(file);
 input!.files=transfer.files;
 input!.dispatchEvent(new Event('change',{bubbles:true}));
};
const pkg=async(version:string)=>{
 const source={...(curriculum as Seed),schema_version:version};
 return {id:source.package_id,version,digest:await sourceDigest(source),
  source,bundle:mapSeed(source),at:Date.now()};
};
(async()=>{
 const key=PREFIX+':academic:packages';
 // Harness-only file transfer, never another copy in learner localStorage.
 let recoveryFile:string|null=null;
 const owner='local-family';
 const lessonId=(curriculum as Seed).lessons[0].id;
 let downloadBlob:Blob|null=null;
 const originalURL=URL.createObjectURL;
 const originalClick=HTMLAnchorElement.prototype.click;
 URL.createObjectURL=(blob:Blob|MediaSource)=>{downloadBlob=blob as Blob;return 'blob:mock-download'};
 HTMLAnchorElement.prototype.click=function(){};
 try{
  const repo=new BrowserLocalAcademicRepository(localStorage);
  if(mode==='single-version'&&sessionStorage.getItem('sle-qa-converted')==='yes'){
   const rows=await repo.attempts(owner),packages=await repo.packages();
   assert(packages.length===1&&packages[0].version===activeRelease.version,'Only current version after reload');
   assert(rows.length===1&&rows[0].id==='ui-current-draft-001','Current draft survives reload');
   const summary=JSON.parse(englishLosslessStore(localStorage).getItem(PREFIX+':owner:'+owner+':historical-results')??'[]');
   assert(summary.length===1&&summary[0].objectiveCorrect===1&&summary[0].objectiveTotal===1,'Old score separately summarized');
   assert(!localStorage.getItem(PREFIX+':recovery-pending-v2'),'No interrupted marker');
   report('PASS_SINGLE_VERSION_PANEL',{versions:1,currentDraft:true,oldSummary:true,actualReload:true});return;
  }
  if(mode==='backup'||mode==='single-version'){
   localStorage.clear(); // LOCALHOST ONLY + unique Chrome QA temporary profile
   await repo.addPackage(await pkg('1.18.0'));
   const attempt={id:'ui-backup-historical-001',rootId:'ui-backup-historical-001',
     packageId:(curriculum as Seed).package_id,version:'1.18.0',lessonId,
     status:'started' as const,answers:{},createdAt:Date.now(),evidence:[]};
   await repo.start(owner,attempt);
   if(mode==='single-version'){
    const saved={...attempt,status:'scored' as const,submittedAt:Date.now(),results:[{id:(curriculum as Seed).lessons[0].activities[0].id,correct:true,tags:[],explanation:'old feedback'}]};
    await repo.finish(owner,saved);
   }
   await localAcademicRuntime();
   if(mode==='single-version')await repo.start(owner,{...attempt,id:'ui-current-draft-001',rootId:'ui-current-draft-001',version:activeRelease.version,answers:{}});
   assert((await repo.packages()).some(p=>p.version===activeRelease.version),'Current bundled curriculum must fit this two-version fixture');
  }else if(mode==='recovery'){
   const response=await fetch('/__qa_backup',{cache:'no-store'});
   assert(response.ok,'Downloaded recovery file was not available after real Chrome restart');
   recoveryFile=await response.text();
   assert(recoveryFile,'Downloaded recovery file is empty');
   localStorage.clear(); // LOCALHOST ONLY + unique Chrome QA temporary profile
   await localAcademicRuntime();
   assert((await repo.packages()).some(p=>p.version===activeRelease.version),'Current bundled curriculum must fit this two-version fixture');

  }else if(mode==='no-savings'){
   localStorage.clear(); // LOCALHOST-only disposable profile
   // Bootstrap the actual current bundle; a legacy package would
   // correctly be eligible for cleanup and would not model the user screenshot.
   await localAcademicRuntime();
  }else throw Error('Unknown UI phase');
  const domRoot=createRoot(document.getElementById('app')!);
  domRoot.render(React.createElement(LocalBackupPanel));
  await wait(()=>!!findButton('Preview storage cleanup'),'panel mount');
  assert(!findButton('Export old reference JSON'),'Obsolete reference-only export must not appear in Parent View');
  assert(!!findButton('Choose recovery JSON file'),'Restore must have a visible file-picker button');
  assert(!!document.querySelector('.sle-storage-action-row'),'Actions must have adjacent descriptions');
  const resetButton=findButton('Xóa tiến độ SLE');
  assert(resetButton&&!resetButton.disabled,'Single bottom-row reset button must be visible and clickable');
  assert(resetButton?.closest('.sle-storage-action-row')!==null,'Reset button must match existing two-column action-row layout');
  assert(resetButton?.closest('.sle-storage-section')?.nextElementSibling?.classList.contains('sle-storage-footnote'),
   'Reset action must be the final button row immediately above the existing footnote');
  assert(document.getElementById('sle-v2-reset-verify-file')===null,
   'Reset safety controls should stay hidden before the bottom-row button is clicked');
  await action('Xóa tiến độ SLE');
  await wait(()=>document.getElementById('sle-clear-english-confirm')!==null,'reset controls opened on click');
  assert(findButton('Xác nhận xóa tiến độ English')?.disabled,
   'Reset confirmation must be disabled until backup is verified and XOA SLE typed');
  assert(!!document.getElementById('sle-v2-reset-verify-file'),'Opened reset must offer native Recovery V2 picker');
  if(mode==='backup'){
   await action('Preview storage cleanup');
   await wait(()=>!!document.querySelector('.sle-storage-preview'),'retention preview (not reset confirmation)');
   assert(findButton('Confirm compact storage')?.disabled,'Must not permit cleanup without verified saved backup');
   assert(findButton('2. Chọn đúng file vừa tải')?.disabled,'File verification must remain gated until download');
   assert(!!findButton('1. Tải file sao lưu đầy đủ'),'Step 1 must be adjacent to Preview');
   await action('Download complete recovery JSON');
   await wait(()=>status().includes('Complete V2 recovery JSON prepared'),'download action');
   assert(!findButton('2. Chọn đúng file vừa tải')?.disabled,'File picker should activate after backup download');
   const verifyPicker=document.getElementById('sle-v2-verify-file') as HTMLInputElement;
   let verifyClick=false;
   verifyPicker.addEventListener('click',()=>{verifyClick=true},{once:true});
   await action('2. Chọn đúng file vừa tải');
   assert(verifyClick,'Visible step-2 button must open its real file input');
   assert(downloadBlob,'Download actually generated browser Blob');
   const content=await downloadBlob!.text();
   const stored=await fetch('/__qa_backup',{method:'POST',body:content,headers:{'Content-Type':'application/json'}});
   assert(stored.status===204,'Harness must retain the exact downloaded file outside browser storage');
   const rawFile=JSON.parse(content);
   assert(rawFile.schemaVersion===2&&rawFile.entries.length>0,'complete V2 file format');
   await upload('sle-v2-verify-file',content,'test-downloaded-recovery-v2.json');
   await wait(()=>status().includes('Saved recovery file verified'),'file selection and verification');
   assert(!findButton('Confirm compact storage')?.disabled,'Verified complete recovery must unlock cleanup');
   assert(!!document.querySelector('.sle-storage-verified-file'),'Selected and verified filename must be visible');
   assert(findButton('Xác nhận xóa tiến độ English')?.disabled,'Reset must remain blocked until XOA SLE is typed');
   const before=englishLosslessStore(localStorage).getItem(key)!.length;
   window.confirm=()=>false;const beforeDecline=englishLosslessStore(localStorage).getItem(key);
   await action('Confirm compact storage');
   assert(englishLosslessStore(localStorage).getItem(key)===beforeDecline,'Declining retention preserves data');
   window.confirm=()=>true;await action('Confirm compact storage');
   await wait(()=>status().includes('Curriculum storage compacted safely'),'compact UI finished');
   const doc=JSON.parse(englishLosslessStore(localStorage).getItem(key)!);
   assert(doc.schema===3&&doc.records.length===2,'legacy archive plus current complete');
   assert(doc.records.filter((v:any)=>!v.archive).length===1&&doc.records.some((v:any)=>!v.archive&&v.version===activeRelease.version),'one current full source');
   assert((await repo.attempts(owner)).length===1,'learner attempt intact');
   report('PASS_BACKUP_PANEL',{before,after:englishLosslessStore(localStorage).getItem(key)!.length,
     attempts:1,savedFile:true,buttonGate:true});
  }else if(mode==='recovery'){
   const chooser=document.getElementById('sle-v2-recovery-file') as HTMLInputElement;
   let restoreClick=false;
   chooser.addEventListener('click',()=>{restoreClick=true},{once:true});
   await action('Choose recovery JSON file');
   assert(restoreClick,'Restore button must trigger its real native file input');
   const content=recoveryFile!;
   await upload('sle-v2-recovery-file',content,'test-downloaded-recovery-v2.json');
   await wait(()=>!!findButton('Confirm recovery into this empty profile'),'restore preview');
   assert(!findButton('Confirm recovery into this empty profile')?.disabled,'restore action available on empty learner profile');
   await action('Confirm recovery into this empty profile');
   await wait(()=>status().includes('Recovery verified:'),'restore UI finished');
   assert((await repo.attempts(owner)).length===1,'historical attempt restored through React UI');
   const lessons=await repo.packages();
   // Recovery faithfully restores the pre-compaction source file selected
   // by the parent. Older full packages may be compacted again only after
   // another explicit on-device verification, never during restore.
   assert(lessons.find(x=>x.version==='1.18.0')?.source.lessons.some(l=>l.id===lessonId),
    'version-pinned historical lesson restored from parent-selected backup');
   assert(localStorage.getItem(PREFIX+':recovery-pending-v2')===null,'no pending transaction marker');
   await upload('sle-v2-recovery-file',content,'test-downloaded-recovery-v2.json');
   await wait(()=>status().includes('already contains learner data'),'restore duplicate blocked');
   report('PASS_RESTORE_PANEL',{attempts:1,versions:lessons.length,duplicateBlocked:true,visibleFileButton:true});
  }else if(mode==='single-version'){
   await action('Chỉ giữ phiên bản hiện hành');
   await wait(()=>!!findButton('3. Xác nhận chỉ giữ bản hiện hành'),'single-version preview');
   assert(findButton('3. Xác nhận chỉ giữ bản hiện hành')?.disabled,'No conversion without verified backup');
   await action('1. Tải bản sao lưu');
   await wait(()=>status().includes('Complete V2 recovery JSON prepared'),'single-version backup');
   assert(downloadBlob,'Single-version backup downloaded');
   await upload('sle-v2-single-verify',await downloadBlob!.text(),'single-version-recovery.json');
   await wait(()=>status().includes('Saved recovery file verified'),'single-version backup verified');
   assert(!findButton('3. Xác nhận chỉ giữ bản hiện hành')?.disabled,'Conversion enabled only after verification');
   const before=englishLosslessStore(localStorage).getItem(key);
   window.confirm=()=>false;
   await action('3. Xác nhận chỉ giữ bản hiện hành');
   assert(englishLosslessStore(localStorage).getItem(key)===before,'Cancel must not alter data');
   window.confirm=()=>true;
   sessionStorage.setItem('sle-qa-converted','yes');
   await action('3. Xác nhận chỉ giữ bản hiện hành');
   // Component reloads the actual browser; the entrypoint verifies persisted
   // data and reports PASS only in the next document.
  }else if(mode==='no-savings'){
   const before=localStorage.getItem(key);
   await action('Preview storage cleanup');
   await wait(()=>!!document.querySelector('.sle-storage-no-savings'),'zero-savings summary');
   const message=document.querySelector('.sle-storage-no-savings')?.textContent??'';
   assert(message.includes('Không thể giảm thêm học liệu')&&/không có nghĩa/i.test(message),
     'Zero-savings preview must not imply available Safari quota');
   assert(!findButton('Confirm compact storage'),'No-op cleanup must not offer a confirm button');
   assert(!findButton('2. Chọn đúng file vừa tải'),'No-op cleanup must not demand a file picker');
   assert(localStorage.getItem(key)===before,'Preview-only must not change the saved curriculum');
   report('PASS_NO_SAVINGS_PANEL',{notePresent:true,cleanupBlocked:true,previewReadOnly:true,obsoleteExportHidden:true});
  }
 }finally{
  URL.createObjectURL=originalURL;
  HTMLAnchorElement.prototype.click=originalClick;
 }
})().catch(error=>report('FAIL',{error:String(error),stack:String((error as Error).stack).slice(0,1500)}));
