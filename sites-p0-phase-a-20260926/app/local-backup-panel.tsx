"use client";
import {useRef,useState} from 'react';
import {browserLearningEnabled} from '../infrastructure/browser/client-services';
import {exportLocalRecoveryV2,verifyLocalRecoveryV2,previewLocalRecoveryV2,restoreLocalRecoveryV2,clearLocalEnglishProgress,previewEmptyFoundationDrafts,removeEmptyFoundationDrafts,previewSingleVersion,applySingleVersion,previewLocalRetentionV3,applyLocalRetentionV3} from '../infrastructure/browser/local-recovery';

type RetentionPreview=Awaited<ReturnType<typeof previewLocalRetentionV3>>;
type RecoveryPreview=Awaited<ReturnType<typeof previewLocalRecoveryV2>>;
type EmptyDraftPreview=Awaited<ReturnType<typeof previewEmptyFoundationDrafts>>;
function download(text:string,filename:string){
 const url=URL.createObjectURL(new Blob([text],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download=filename;
 document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),0);
}
export function LocalBackupPanel(){
 const [busy,setBusy]=useState(false);
 const [status,setStatus]=useState('');
 const [retention,setRetention]=useState<RetentionPreview|null>(null);
 const [single,setSingle]=useState<Awaited<ReturnType<typeof previewSingleVersion>>|null>(null);
 const singleVerify=useRef<HTMLInputElement>(null);
 const [emptyDrafts,setEmptyDrafts]=useState<EmptyDraftPreview|null>(null);
 const [retentionComplete,setRetentionComplete]=useState(false);
 const verifiedRetentionText=useRef('');
 const [recoveryText,setRecoveryText]=useState('');
 const [restorePreview,setRestorePreview]=useState<RecoveryPreview|null>(null);
 const [fullBackupExported,setFullBackupExported]=useState(false);
 const [backupExpected,setBackupExpected]=useState('');
 const [verifiedBackupName,setVerifiedBackupName]=useState('');
 const [selectedRestoreName,setSelectedRestoreName]=useState('');
 const [clearPhrase,setClearPhrase]=useState('');
 const [resetOpen,setResetOpen]=useState(false);
 const clearVerifyInput=useRef<HTMLInputElement>(null);
 const verifyInput=useRef<HTMLInputElement>(null);
 const emptyDraftVerifyInput=useRef<HTMLInputElement>(null);
 const restoreInput=useRef<HTMLInputElement>(null);
 const cleanupUseful=!!retention?.canApply;
 const notebookSummary=(n:{cards:number;notes:number}|null)=>n?' · Study Notebook: '+n.cards+' saved '+(n.cards===1?'reference':'references')+', '+n.notes+' '+(n.notes===1?'note':'notes'):' · No Study Notebook records in this file';
 if(!browserLearningEnabled())return null;
 async function run(action:()=>Promise<void>){
  setBusy(true);setStatus('');
  try{await action()}catch(e){setStatus(e instanceof Error?e.message:'Operation failed. Data was not intentionally cleared.')}
  finally{setBusy(false)}
 }
 async function exportComplete(){
  await run(async()=>{
   const file=await exportLocalRecoveryV2();
   download(file.text,file.filename);
   verifiedRetentionText.current='';
   setBackupExpected((JSON.parse(file.text) as {sha256:string}).sha256);
   setFullBackupExported(false);
   setVerifiedBackupName('');setClearPhrase('');
   setStatus('Complete V2 recovery JSON prepared ('+file.versions+' content versions, '+file.attempts+' attempts'+notebookSummary(file.notebook)+'). Verify the saved file below before cleanup. Nothing was uploaded.');
  });
 }
 async function verifyDownloaded(file:File|undefined){
  verifiedRetentionText.current='';setFullBackupExported(false);setVerifiedBackupName('');
  if(!file)return;
  await run(async()=>{
   const content=await file.text();
   const recovered=await verifyLocalRecoveryV2(content);
   if(!backupExpected||recovered.sha256!==backupExpected)
    throw Error('Selected file is not the current downloaded backup. Download a new V2 recovery JSON and verify again.');
   verifiedRetentionText.current=content;
   setFullBackupExported(true);setVerifiedBackupName(file.name);
   setStatus('Saved recovery file verified against the current export. The selected cleanup or reset can now be confirmed.');
  });
 }
 async function inspect(){
  await run(async()=>{
   setRetention(null);setSingle(null);setEmptyDrafts(null);setRetentionComplete(false);
   // Every preview is read-only, including when the bundled install has paused.
   verifiedRetentionText.current='';setBackupExpected('');setFullBackupExported(false);setVerifiedBackupName('');
   if(verifyInput.current)verifyInput.current.value='';
   const summary=await previewLocalRetentionV3();
   setRetention(summary);
   setStatus(summary.upgradeNeeded
    ?'Có bản chương trình mới. Xem trước kết hợp học liệu và Retention V3; chưa ghi dữ liệu.'
    :summary.canApply?'Storage analysis complete. The three safe cleanup steps are below. No data changed.'
    :'Storage analysis complete. No additional curriculum versions can be removed safely. This does NOT mean Safari has room for new work. No data changed.');
  });
 }
 function cancelRetention(){
  setRetention(null);verifiedRetentionText.current='';setFullBackupExported(false);setBackupExpected('');setVerifiedBackupName('');
  setStatus('Đã hủy. Không thay đổi dữ liệu trình duyệt.');
 }
 async function compact(){
  if(!retention||!fullBackupExported||!cleanupUseful||!verifiedRetentionText.current)return;
  if(!window.confirm('Xác nhận Retention V3 trên thiết bị này? Bản đầy đủ của chương trình sau cập nhật và nội dung lịch sử gắn với mọi bài làm, bản nháp sẽ được giữ; chỉ học liệu cũ chưa có bài làm không còn lưu cục bộ. Giữ file Recovery V2 đã xác minh và đóng các tab SLE khác.'))return;
  await run(async()=>{
   const result=await applyLocalRetentionV3(retention.token,verifiedRetentionText.current,true);
   setRetention(null);verifiedRetentionText.current='';setFullBackupExported(false);setBackupExpected('');setVerifiedBackupName('');
   setRetentionComplete(result.upgraded);
   setStatus('Curriculum storage compacted safely. Phiên bản '+result.version+'; '+result.protectedLessonCount+' bài học lịch sử được bảo toàn, '+result.attempts+' lượt làm và Study Notebook không thay đổi. '+(result.upgraded?'Bấm tải lại để mở chương trình mới. ':'')+'Giữ file Recovery V2 đã xác minh.');
  });
 }
 async function inspectSingle(){
  await run(async()=>{
   setSingle(null);setRetention(null);setEmptyDrafts(null);verifiedRetentionText.current='';setBackupExpected('');setFullBackupExported(false);setVerifiedBackupName('');
   const result=await previewSingleVersion();setSingle(result);
   setStatus(result.hasChanges?'Single-version preview complete. No data changed.':'This browser already has only the published current curriculum.');
  });
 }
 async function convertSingle(){
  if(!single?.hasChanges||!fullBackupExported||!backupExpected)return;
  if(!window.confirm('Chỉ giữ học liệu hiện tại trên trình duyệt này? Bản nháp, câu trả lời và chữa bài cũ sẽ không còn mở được. Kết quả tổng hợp được giữ riêng. Hãy giữ file Recovery V2 và đóng các tab SLE khác.'))return;
  await run(async()=>{
   const result=await applySingleVersion(single.token,backupExpected,true);
   setSingle(null);setFullBackupExported(false);setBackupExpected('');setVerifiedBackupName('');
   setStatus('Đã chuyển sang một phiên bản học liệu. Giữ bản Recovery V2. Đang tải lại...');
   if(result.removedVersions||result.drafts||result.submissions||single.hasChanges)window.location.reload();
  });
 }
 async function inspectEmptyDrafts(){
  await run(async()=>{
   verifiedRetentionText.current='';setBackupExpected('');setFullBackupExported(false);setVerifiedBackupName('');
   setSingle(null);setRetention(null);setEmptyDrafts(null);
   const result=await previewEmptyFoundationDrafts();
   setEmptyDrafts(result);
   setStatus(result.count?result.count+' empty lesson draft(s) found. No data changed.':'No safely removable empty lesson drafts. No data changed.');
  });
 }
 async function cleanEmptyDrafts(){
  if(!emptyDrafts?.count||!fullBackupExported||!backupExpected)return;
  if(!window.confirm('Remove only '+emptyDrafts.count+' confirmed empty drafts on this browser? Keep the verified Recovery V2 file.'))return;
  await run(async()=>{
   const result=await removeEmptyFoundationDrafts(emptyDrafts.token,backupExpected,true);
   setEmptyDrafts(null);setFullBackupExported(false);setBackupExpected('');setVerifiedBackupName('');
   setStatus('Removed '+result.removed+' empty lesson drafts. Saved answers, submissions, notes and history are unchanged. Reload to refresh Recent Work.');
   if(result.removed)window.location.reload();
  });
 }
 async function chooseRestore(file:File|undefined){
  setRestorePreview(null);setRecoveryText('');setSelectedRestoreName('');
  if(!file)return;
  await run(async()=>{
   const content=await file.text();
   const result=await previewLocalRecoveryV2(content);
   setRecoveryText(content);setRestorePreview(result);setSelectedRestoreName(file.name);
   setStatus(result.valid
    ?'Recovery file verified. This will restore '+result.attempts+' attempts into an otherwise empty learner profile. Review before confirming.'
    :result.errors.join(' '));
  });
 }
 async function restore(){
  if(!recoveryText||!restorePreview?.valid)return;
  await run(async()=>{
   const result=await restoreLocalRecoveryV2(recoveryText,restorePreview.token,true);
   setStatus('Recovery verified: '+result.attempts+' attempts'+notebookSummary(result.notebook)+'. Reload the page to see restored lessons.');
   setRestorePreview(null);setRecoveryText('');
  });
 }
 async function clearEnglishOnly(){
  if(!backupExpected||!fullBackupExported||clearPhrase!=='XOA SLE')return;
  await run(async()=>{
   const result=await clearLocalEnglishProgress(backupExpected,clearPhrase);
   setFullBackupExported(false);setBackupExpected('');setVerifiedBackupName('');setClearPhrase('');
   setStatus('Đã xóa '+result.deletedKeys+' khóa dữ liệu English trên trình duyệt này. Đang tải lại ứng dụng. Các website khác không bị xóa.');
   // Cached local repositories must be discarded; on reload the bundled
   // curriculum can bootstrap again into a fresh English learner profile.
   window.location.reload();
  });
 }
 return <section className="panel progress-bottom sle-storage-panel" aria-label="On-device storage and recovery">
  <span className="eyebrow">PARENT VIEW · ON-DEVICE STORAGE</span>
  <h2>Sao lưu, dọn dung lượng và khôi phục</h2>
  <p className="sle-storage-intro">Tiến độ được lưu riêng trong trình duyệt này, không tự đồng bộ giữa máy tính và iPad. Các chức năng dưới đây không gửi tệp lên máy chủ.</p>

  <div className="sle-storage-section" aria-label="Full progress backup">
   <div className="sle-storage-action-row">
    <button type="button" className="secondary-button" disabled={busy} onClick={()=>void exportComplete()}>Download complete recovery JSON</button>
    <p><strong>1. Sao lưu đầy đủ.</strong> Tải về tệp V2 chứa tiến độ, bài làm, điểm, bản nháp, Study Notebook (Saved, My Notes, lịch sử ôn thẻ) và nội dung bài học lịch sử để có thể khôi phục. Cất giữ tệp ở nơi an toàn; không cần làm lại mỗi khi website thêm bài.</p>
   </div>
  </div>

  <div className="sle-storage-section" aria-label="Storage cleanup">
   <div className="sle-storage-action-row">
    <button type="button" className="secondary-button" disabled={busy} onClick={()=>void inspect()}>Preview storage cleanup</button>
    <p><strong>Dọn dung lượng và cập nhật chương trình an toàn (Retention V3).</strong> Xem trước học liệu mới và nội dung lịch sử cần giữ. Không xóa bài làm, bản nháp, điểm hay ghi chú. Chỉ chuyển đổi sau khi xác minh bản sao lưu và xác nhận.</p>
   </div>

   {retentionComplete&&<button type="button" className="primary-button" disabled={busy} onClick={()=>window.location.reload()}>Tải lại chương trình đã cập nhật</button>}
   {retention&&<div className="foundation-storage-inspection sle-storage-preview" aria-label="Storage cleanup preview">
    <h3>Kết quả xem trước</h3>
    <p><strong>Curriculum hiện tại:</strong> {retention.currentVersion}. <strong>Phiên bản sau cập nhật:</strong> {retention.targetVersion}. {retention.attempts} lượt làm được giữ nguyên; {retention.protectedLessonCount} bài học lịch sử gắn với bài làm được bảo toàn.</p>
    <p>{retention.beforeVersions.length} phiên bản đang lưu → {retention.retainedVersions.length} phiên bản cần giữ. {retention.omittedHistoricalLessons} bản nội dung bài học cũ không có bài làm sẽ không còn lưu cục bộ; vẫn có trong file Recovery V2 gốc.</p>
    <p><strong>Tổng lưu trữ English ước tính sau mã hóa UTF-16:</strong> {Math.ceil(retention.beforeBytes/1024)} → {Math.ceil(retention.afterBytes/1024)} KiB (bao gồm phiên bản chương trình mới nếu có). Đây <strong>không phải dung lượng trống của Safari</strong>. Nếu thiết bị vẫn thiếu chỗ, hệ thống sẽ giữ dữ liệu cũ.</p>
    {retention.upgradeNeeded&&<p role="note">Thiết bị có thể chưa tiết kiệm được dung lượng khi chỉ dọn bản hiện tại. Bước này ghép bản chương trình mới với nội dung lịch sử cần giữ và ghi một lần sau xác nhận, không ghi tạm hai bản đầy đủ.</p>}
    {!cleanupUseful
     ?<p className="sle-storage-no-savings" role="note"><strong>Không thể giảm thêm học liệu theo cách này:</strong> Những phiên bản/bài học cũ vẫn cần để mở các bài đã làm. <strong>Không có nghĩa thiết bị còn đủ chỗ để lưu bài mới.</strong> Việc nén không mất dữ liệu sẽ được áp dụng khi hệ thống ghi/khôi phục nội dung; giữ bản sao lưu V2 bên ngoài Safari.</p>
     :<div className="sle-cleanup-steps" aria-label="Three safe cleanup steps">
       <h3>Thực hiện theo thứ tự 3 bước</h3>
       <div className="sle-cleanup-step">
        <button type="button" className="secondary-button" disabled={busy} onClick={()=>void exportComplete()}>1. Tải file sao lưu đầy đủ</button>
        <p>Download complete recovery JSON. Đây là bản sao lưu trước khi dọn; giữ tệp vừa tải trên thiết bị.</p>
       </div>
       <div className="sle-cleanup-step">
        <button type="button" className="secondary-button" disabled={busy||!backupExpected}
         onClick={()=>verifyInput.current?.click()}>2. Chọn đúng file vừa tải</button>
        <p>Chọn lại tệp JSON ở bước 1 để kiểm tra SHA-256 và dữ liệu lịch sử. <strong>Không tải lên máy chủ.</strong></p>
        <input ref={verifyInput} id="sle-v2-verify-file" className="sle-storage-hidden-file" tabIndex={-1} aria-label="Select the complete V2 recovery file just downloaded"
         type="file" accept=".json,application/json" disabled={busy||!backupExpected}
         onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';void verifyDownloaded(file)}}/>
        {verifiedBackupName&&<small className="sle-storage-verified-file" role="note">Đã xác minh: {verifiedBackupName}</small>}
       </div>
       <div className="sle-cleanup-step">
        <button type="button" className="secondary-button" disabled={busy||!fullBackupExported}
         onClick={()=>void compact()}>3. Confirm compact storage</button>
        <button type="button" className="text-button" disabled={busy} onClick={cancelRetention}>Hủy xem trước</button>
        <p>Chỉ có thể xác nhận sau khi bước 2 kiểm tra thành công. Giữ nguyên tất cả bài làm, điểm số và nội dung lịch sử cần thiết. Đóng các tab SLE khác trước khi xác nhận.</p>
       </div>
      </div>}
   </div>}
  </div>

  <div className="sle-storage-section" aria-label="Single-version curriculum conversion">
   <div className="sle-storage-action-row">
    <button type="button" className="secondary-button" disabled={busy} onClick={()=>void inspectSingle()}>Chỉ giữ phiên bản hiện hành</button>
    <p>Giữ nguyên bài làm hiện hành; chuyển kết quả cũ thành số liệu tổng hợp riêng. Bài làm chi tiết và học liệu cũ chỉ còn trong bản sao lưu.</p>
   </div>
   {single&&<div className="foundation-storage-inspection sle-storage-preview">
    <p><strong>Curriculum {single.activeVersion}</strong> · {single.oldVersions.length} phiên bản cũ sẽ bỏ.</p>
    <p>{single.retainedAttempts} lượt làm hiện hành giữ nguyên · {single.submissions} lượt nộp cũ tổng hợp · {single.drafts} bản nháp cũ bỏ.</p>
    <p>Dữ liệu JSON ước tính (chưa nén): {Math.ceil(single.estimatedBeforeBytes/1024)} → {Math.ceil(single.estimatedAfterBytes/1024)} KiB. Không phải dung lượng trống thực tế của Safari.</p>
    {single.hasChanges&&<>
     <p>Đóng các tab SLE khác. Tải bản Recovery V2, chọn lại đúng tệp vừa tải, sau đó xác nhận chuyển đổi trên thiết bị này.</p>
     <div className="learning-choices">
      <button type="button" className="secondary-button" disabled={busy} onClick={()=>void exportComplete()}>1. Tải bản sao lưu</button>
      <button type="button" className="secondary-button" disabled={busy||!backupExpected} onClick={()=>singleVerify.current?.click()}>2. Xác minh file</button>
      <button type="button" className="primary-button" disabled={busy||!fullBackupExported} onClick={()=>void convertSingle()}>3. Xác nhận chỉ giữ bản hiện hành</button>
     </div>
     <input ref={singleVerify} id="sle-v2-single-verify" className="sle-storage-hidden-file" tabIndex={-1} aria-label="Verify Recovery V2 before single-version conversion" type="file" accept=".json,application/json" disabled={busy||!backupExpected}
      onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';void verifyDownloaded(file)}}/>
     {verifiedBackupName&&<small role="note">Đã xác minh: {verifiedBackupName}</small>}
    </>}
   </div>}
  </div>

  <div className="sle-storage-section" aria-label="Empty lesson draft cleanup">
   <div className="sle-storage-action-row">
    <button type="button" className="secondary-button" disabled={busy} onClick={()=>void inspectEmptyDrafts()}>Preview empty lesson drafts</button>
    <p><strong>Dọn bản nháp bài học trống.</strong> Chỉ tìm bản nháp chưa có câu trả lời, ghi chú, bản ghi âm hoặc kết quả; cả bản ghi cũ chỉ nghe audio đều có thể đủ điều kiện. Không xóa bài đã làm, đã nộp hoặc có tham chiếu lịch sử.</p>
   </div>
   {emptyDrafts&&<div className="foundation-storage-inspection sle-storage-preview">
    <p role="note"><strong>{emptyDrafts.count} bản nháp trống có thể dọn.</strong> Chưa thay đổi dữ liệu.</p>
    {emptyDrafts.count>0&&<>
     <p>{emptyDrafts.rows.map(row=>row.lessonId+' · '+row.version).join('; ')}</p>
     <p>Đóng các tab SLE khác, tải Recovery V2 và chọn lại đúng file vừa tải trước khi xác nhận.</p>
     <div className="learning-choices">
      <button type="button" className="secondary-button" disabled={busy} onClick={()=>void exportComplete()}>Tải file sao lưu đầy đủ</button>
      <button type="button" className="secondary-button" disabled={busy||!backupExpected} onClick={()=>emptyDraftVerifyInput.current?.click()}>Xác minh file Recovery V2</button>
      <button type="button" className="secondary-button" disabled={busy||!fullBackupExported} onClick={()=>void cleanEmptyDrafts()}>Xóa {emptyDrafts.count} bản nháp trống</button>
     </div>
     <input ref={emptyDraftVerifyInput} className="sle-storage-hidden-file" tabIndex={-1} aria-label="Verify downloaded Recovery V2 before empty draft cleanup" type="file" accept=".json,application/json" disabled={busy||!backupExpected}
      onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';void verifyDownloaded(file)}}/>
     {verifiedBackupName&&<small role="note">Đã xác minh: {verifiedBackupName}</small>}
    </>}
   </div>}
  </div>

  <div className="sle-storage-section" aria-label="Restore into empty learner profile">
   <div className="sle-storage-action-row">
    <button type="button" className="secondary-button" disabled={busy}
     onClick={()=>restoreInput.current?.click()}>Choose recovery JSON file</button>
    <p><strong>3. Khôi phục dữ liệu (Restore).</strong> Chỉ dùng khi cần đưa bản sao lưu đầy đủ V2 vào <strong>hồ sơ học viên trống</strong>, ví dụ trên thiết bị mới. Không dùng Restore để cập nhật bài học; không được ghi đè bài làm hoặc Study Notebook đang có. Bản V2 cũ không chứa Notebook; có thể nhập file Export Notebook từ Study Notebook.</p>
   </div>
   <input ref={restoreInput} id="sle-v2-recovery-file" className="sle-storage-hidden-file" tabIndex={-1}
    aria-label="Choose a complete V2 recovery JSON for an empty learner profile"
    type="file" accept=".json,application/json" disabled={busy}
    onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';void chooseRestore(file)}}/>
   {selectedRestoreName&&<p className="sle-storage-filename">Tệp đã chọn: {selectedRestoreName}</p>}
   {restorePreview?.valid&&<div className="foundation-storage-inspection sle-restore-confirmation">
    <p>Đã kiểm tra bản sao lưu ngày {restorePreview.exportedAt}: {restorePreview.attempts} lượt làm bài, {restorePreview.versions} phiên bản học liệu{notebookSummary(restorePreview.notebook)}.</p>
    <button type="button" className="secondary-button" disabled={busy}
     onClick={()=>void restore()}>Confirm recovery into this empty profile</button>
   </div>}
  </div>

  <div className="sle-storage-section" aria-label="English-only progress reset">
   <div className="sle-storage-action-row">
    <button type="button" className="secondary-button" disabled={busy}
     aria-expanded={resetOpen} aria-controls="sle-reset-confirmation"
     onClick={()=>{setClearPhrase('');setResetOpen(open=>!open)}}>Xóa tiến độ SLE</button>
    <p><strong>4. Xóa riêng tiến độ Self-Learning English.</strong> Chỉ xóa bài làm, điểm, bản nháp và Study Notebook English trên trình duyệt này; không xóa dữ liệu Self-Learning Math, các website khác, lịch sử Safari hoặc file Recovery V2 đã lưu. Cần xác minh bản sao lưu trước khi xóa.</p>
   </div>
   {resetOpen&&<div id="sle-reset-confirmation" className="foundation-storage-inspection sle-restore-confirmation" aria-label="Confirm English-only progress reset">
    <p><strong>Xác nhận xóa tiến độ English trên thiết bị này.</strong> Trước tiên hãy nhấn nút <strong>Download complete recovery JSON</strong> ở bước 1, lưu tệp vào Files rồi chọn lại đúng tệp vừa tải. Đóng các tab SLE khác trước khi xóa.</p>
    <button type="button" className="secondary-button" disabled={busy||!backupExpected}
     onClick={()=>clearVerifyInput.current?.click()}>Xác minh file Recovery V2 đã tải</button>
    <input ref={clearVerifyInput} id="sle-v2-reset-verify-file" className="sle-storage-hidden-file" tabIndex={-1}
     aria-label="Select downloaded English Recovery V2 before clearing this device"
     type="file" accept=".json,application/json" disabled={busy||!backupExpected}
     onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';void verifyDownloaded(file)}}/>
    {fullBackupExported&&verifiedBackupName&&<small role="note">Đã xác minh: {verifiedBackupName}</small>}
    <p><label htmlFor="sle-clear-english-confirm">Nhập <strong>XOA SLE</strong> để xác nhận xóa:</label></p>
    <input id="sle-clear-english-confirm" type="text" autoComplete="off" spellCheck={false}
     value={clearPhrase} disabled={busy||!fullBackupExported}
     onChange={e=>setClearPhrase(e.currentTarget.value)} placeholder="XOA SLE"/>
    <button type="button" className="secondary-button" disabled={busy||!fullBackupExported||clearPhrase!=='XOA SLE'}
     onClick={()=>void clearEnglishOnly()}>Xác nhận xóa tiến độ English</button>
   </div>}
  </div>

  <p className="muted sle-storage-footnote">Các bài học mới được thêm tự động khi trình duyệt đủ chỗ. Sau khi bật Retention V3, các bản cập nhật tiếp theo áp dụng cùng cách giữ học liệu lịch sử gắn với bài làm; không tự xóa bài làm. Nếu chưa bật, trình duyệt chỉ cập nhật khi đủ chỗ. Nếu cập nhật bị chặn do thiếu dung lượng, tiến độ cũ phải được giữ nguyên; không xóa dữ liệu trang web để thử lại. Bản JSON tham chiếu cũ không khôi phục được nguồn bài lịch sử nên không còn là lựa chọn sao lưu chính.</p>
  {status&&<p role="status" aria-live="polite" className="sle-storage-status">{status}</p>}
 </section>;
}
