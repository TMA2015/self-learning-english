"""Run against tests/curriculum1-staged-player.cjs; ephemeral profile, loopback only."""
import os
import sys
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

url = sys.argv[1].rstrip('/')
assert urlsplit(url).hostname == '127.0.0.1' and urlsplit(url).scheme == 'http'
def launch_browser(pw):
    # Standard multiprocess Chromium on normal development/CI hosts.
    # Single-process mode is reserved for constrained local sandboxes.
    args = ['--autoplay-policy=no-user-gesture-required']
    if os.environ.get('SLE_QA_SINGLE_PROCESS') == '1':
        args += ['--no-sandbox', '--single-process', '--no-zygote']
    return pw.chromium.launch(executable_path=os.environ.get('CHROME_BIN') or None, args=args)

def run_held(pw):
    source = json.loads((Path(__file__).resolve().parents[1] / 'content/curriculum-working-1.0.json').read_text())['curriculum']
    held = [lesson for lesson in source['lessons'] if any(q['type'] != 'extended_response' and q['evidence_weight'] != 1 for q in lesson['activities'])]
    assert len(held) == 11 and sum(len(l['activities']) for l in held) == 66
    for lesson in held:
        lesson_id = lesson['id']
        # New isolated profile per lesson; never use or clear a real profile.
        browser = launch_browser(pw)
        try:
            page = browser.new_page()
            page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(url + '/') else r.abort())
            page.goto(url + '/?held=' + lesson_id)
            page.get_by_text('held QA fixture ' + lesson_id, exact=False).wait_for()
            page.get_by_role('button', name='Start practice', exact=True).click()
            expected = {}
            for index, q in enumerate(lesson['activities']):
                key = q['answer']['correct_option_id']
                # Include a real incorrect response in each lesson to test both evidence outcomes.
                choice = next(o['id'] for o in q['options'] if o['id'] != key) if index == 0 else key
                expected[q['id']] = (choice, choice == key)
                page.locator(f'input[type=radio][name="{q["id"]}"][value="{choice}"]').check()
            page.get_by_role('button', name='Save draft', exact=True).click()
            page.wait_for_function("async () => (await window.readSyntheticAttempts()).some(a => Object.keys(a.answers).length === 6)")
            def attempts():
                return page.evaluate("window.readSyntheticAttempts()")
            draft = attempts()[0]
            assert draft['version'] == '99.99.98' and draft['lessonId'] == lesson_id
            assert draft['status'] == 'started' and not draft['evidence'] and not draft.get('playbackCompleted')
            assert page.evaluate("id => window.probeHeldGuards(id)", draft['id']) == {'submit': True, 'transcript': True}
            page.get_by_role('button', name='Submit my work').click()
            page.get_by_text('Play the full audio for this attempt before submitting.', exact=False).first.wait_for()
            assert attempts()[0]['status'] == 'started' and not attempts()[0]['evidence']
            page.reload()
            page.get_by_role('button', name='Continue saved draft').click()
            assert page.locator('input[type=radio]:checked').count() == 6
            assert not page.get_by_role('button', name='Read transcript after submission').count()
            page.get_by_role('button', name='Play full audio').click()
            page.get_by_text('Audio completed and verified for this attempt.', exact=False).first.wait_for(timeout=300000)
            page.get_by_role('button', name='Submit my work').click()
            page.get_by_role('button', name='Read transcript after submission').click()
            saved = attempts()[0]
            assert saved['status'] == 'scored' and saved['playbackCompleted']
            assert saved['answers'] == {qid: pair[0] for qid, pair in expected.items()}
            assert {r['id']: r['correct'] for r in saved['results']} == {qid: pair[1] for qid, pair in expected.items()}
            assert {e['questionId'] for e in saved['evidence']} == set(expected)
            for e in saved['evidence']:
                assert e['score'] == int(expected[e['questionId']][1]) and e['max'] == 1
                assert e['raw']['contentVersion'] == '99.99.98' and e['raw']['playbackCompleted'] is True
            page.reload()
            page.get_by_role('button', name='View saved result').wait_for()
            assert attempts() == [saved]
            page.get_by_role('button', name='Retake lesson').click()
            page.wait_for_function("async () => (await window.readSyntheticAttempts()).length === 2")
            rows = attempts()
            retake = next(a for a in rows if a['id'] != saved['id'])
            assert next(a for a in rows if a['id'] == saved['id']) == saved
            assert retake['status'] == 'started' and not retake['answers'] and not retake['evidence'] and not retake.get('playbackCompleted')
            assert page.evaluate("id => window.probeHeldGuards(id)", retake['id']) == {'submit': True, 'transcript': True}
            print('PASS: ' + lesson_id + ' · 6 item results, real playback, evidence, reload, retake guard', flush=True)
        finally:
            browser.close()

def run_package(pw):
    browser=launch_browser(pw)
    try:
        page=browser.new_page()
        page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else r.abort())
        def lesson(lesson_id):
            page.goto(url+'/?package='+lesson_id)
            version=json.loads((Path(__file__).resolve().parents[1] / 'content/active-release.json').read_text())['version']
            page.get_by_text('Exact Curriculum 1.0 package '+version,exact=False).wait_for(timeout=120000)
            panel=page.locator('[data-curriculum1-knowledge="'+version+'"]')
            panel.wait_for(timeout=30000)
            return panel
        for lesson_id,transfer_id,sample in [
            ('SPE-A1-01','SPE-A1-01-transfer-origin',"I'm Robin. I'm from Australia. Where are you from?"),
            ('VOC-A1-02','VOC-A1-02-transfer-frequency','How often does Mina swim? She sometimes swims.'),
            ('GRA-A2-01','GRA-A2-01-transfer-tense','Sam usually practises piano. Sam is drawing. Sam knows the teacher.')
        ]:
            panel=lesson(lesson_id)
            transfer=panel.locator('[data-transfer-id="'+transfer_id+'"]')
            check=transfer.get_by_role('button',name='Compare with model')
            assert check.is_disabled()
            transfer.locator('textarea').fill(sample)
            check.click()
            transfer.get_by_text('Self-comparison · no automatic grading',exact=True).wait_for()
            assert page.evaluate('window.readSyntheticAttempts()')==[]
            print('PASS: '+lesson_id+' exact version-bound independent practice',flush=True)
        panel=lesson('GRA-A2-15')
        panel.get_by_text('Polite desire:',exact=False).first.wait_for()
        print('PASS: GRA-A2-15 exact version-bound teaching bridge',flush=True)
        panel=lesson('VOC-A1-03')
        route=panel.get_by_role('region',name='Optional listening route practice')
        route.get_by_label('Turn left',exact=True).check()
        route.get_by_label('Park',exact=True).check()
        check=route.get_by_role('button',name='Check your answers')
        assert check.is_disabled()
        route.get_by_role('button',name='Play full audio').click()
        route.get_by_text('Full audio played.',exact=True).wait_for(timeout=18000)
        check.click()
        route.get_by_text('Question 1: correct. Question 2: correct.',exact=True).wait_for()
        assert page.evaluate('window.readSyntheticAttempts()')==[]
        print('PASS: VOC-A1-03 exact version-bound map/audio/feedback; no saved score',flush=True)
    finally:
        browser.close()

def run_unit_transfer(pw):
    browser=launch_browser(pw)
    try:
        page=browser.new_page()
        page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else r.abort())
        for unit in ['B2-U04','C1-U03','C1-U10','C2-U03']:
            page.goto(url+'/?unit='+unit)
            page.get_by_text('Exact Unit transfer QA '+unit,exact=True).wait_for(timeout=120000)
            task=page.locator('[data-unit-transfer="'+unit+'-TRANSFER-01"]')
            task.wait_for()
            page.wait_for_function("() => document.querySelector('[data-unit-transfer] audio')?.readyState >= 1")
            media=task.locator('audio').evaluate("a => ({duration:a.duration,src:a.getAttribute('src')})")
            assert media['duration']>0 and media['src'].endswith(unit+'-TRANSFER-01-v1.mp3')
            assert task.get_by_role('button',name='Finish response').is_disabled()
            assert not task.get_by_text('Self-check · not assessed',exact=True).count()
            if unit=='C1-U10':
                assert task.get_by_text('35 group and 31 individual bookings',exact=False).count()==1
            print('PASS: '+unit+' mounted; actual audio metadata and pre-playback guard',flush=True)
        # One actual representative playback/revision path; do not repeat every recording.
        task=page.locator('[data-unit-transfer="C2-U03-TRANSFER-01"]')
        task.get_by_label('Your attributed notes').fill('Synthetic browser fixture only.')
        task.get_by_role('button',name='Play full audio').click()
        task.get_by_text('Full audio played.',exact=True).wait_for(timeout=180000)
        task.get_by_label('Your response',exact=True).fill('Synthetic response to verify interaction, not a model answer.')
        task.get_by_role('button',name='Finish response').click()
        task.get_by_text('Self-check · not assessed',exact=True).wait_for()
        task.get_by_role('button',name='Revise response').click()
        assert task.get_by_role('button',name='Finish response').is_disabled()
        task.get_by_role('button',name='Play full audio').click()
        task.get_by_text('Full audio played.',exact=True).wait_for(timeout=180000)
        task.get_by_label('Your response',exact=True).fill('Synthetic revised response.')
        task.get_by_role('button',name='Finish response').click()
        task.get_by_text('Responses in this session (2)',exact=True).wait_for()
        assert page.evaluate('window.readSyntheticAttempts()')==[]
        page.goto(url+'/?unit=C2-U10')
        status=page.get_by_role('region',name='Integrated transfer status')
        status.get_by_text('Open WRI-C2-05 below.',exact=False).wait_for()
        assert not page.locator('[data-unit-transfer]').count()
        assert page.get_by_text('LESSON 3 · WRI-C2-05',exact=True).count()==1
        print('PASS: representative C2-U03 playback/revision, zero learner evidence; C2-U10 shares WRI-C2-05',flush=True)
    finally:
        browser.close()

def run_c2_writing(pw):
    browser = launch_browser(pw)
    try:
        page = browser.new_page()
        page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(url + '/') else r.abort())
        page.goto(url+'/?writing-c2=1')
        release=json.loads((Path(__file__).resolve().parents[1] / 'content/active-release.json').read_text())
        page.get_by_text(f"C2 candidate {release['lessons']} lessons / {release['activities']} activities",exact=False).wait_for(timeout=120000)
        print('PASS: actual 244-lesson importer and five exact Writing source bindings; digest '+page.evaluate('window.c2CandidateDigest'),flush=True)
        assert 'The indexing report sounds like a completion milestone' not in page.locator('body').inner_text()
        page.get_by_role('button',name='Start practice',exact=True).click()
        page.wait_for_function("() => document.querySelector('audio')?.readyState >= 1")
        media=page.locator('audio').evaluate("a => ({duration:a.duration,src:a.getAttribute('src')})")
        assert abs(media['duration']-79.128)<0.25 and media['src'].endswith('C2-U10-TRANSFER-01-v1.mp3')
        def rows():
            return page.evaluate('window.readSyntheticAttempts()')
        for index,text in enumerate(['Synthetic V1 response and attributed notes.','Synthetic V2 revision and attributed notes.']):
            page.locator('fieldset:not([disabled]) textarea').fill(text)
            page.get_by_role('button',name='Save draft',exact=True).click()
            page.wait_for_function("(text) => window.readSyntheticAttempts().then(rows=>rows.some(a=>Object.values(a.answers).includes(text)))",arg=text)
            draft=next(a for a in rows() if a['status']=='started')
            assert not draft.get('playbackCompleted') and not draft['evidence']
            assert page.evaluate("id => window.probeC2Guards(id)",draft['id'])=={'submit':True,'transcript':True}
            page.get_by_role('button',name='Submit my work').click()
            page.get_by_text('Play the full audio for this attempt before submitting.',exact=False).first.wait_for()
            page.get_by_role('button',name='Play full audio').click()
            page.get_by_text('Audio completed and verified for this attempt.',exact=False).first.wait_for(timeout=180000)
            page.get_by_role('button',name='Submit my work').click()
            page.get_by_text('AI review is not available for this task at present.',exact=False).wait_for(timeout=30000)
            saved=next(a for a in rows() if a['id']==draft['id'])
            assert saved['status']=='pending_review' and saved['playbackCompleted'] and not saved['evidence']
            assert not saved.get('formativeReviews')
            assert 'The indexing report sounds like a completion milestone' not in page.locator('body').inner_text()
            assert not page.get_by_role('button',name='Read transcript after submission').count()
            print('PASS: actual interview V'+str(index+1)+' playback, immutable saved text, no automatic score',flush=True)
            if index==0:
                page.get_by_role('button',name='Start a revision').first.click()
        saved=rows()
        assert len(saved)==2 and saved[1]['parentId']==saved[0]['id']
        page.reload()
        page.get_by_role('button',name='View saved result').wait_for(timeout=30000)
        assert rows()==saved
        print('PASS: linked V1/V2 reload; provider deliberately unavailable; no learner evidence',flush=True)
    finally:
        browser.close()

def run_linked_writing(pw):
    browser=launch_browser(pw)
    try:
        page=browser.new_page()
        page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else r.abort())
        candidate=json.loads((Path(__file__).resolve().parents[1] / 'content/curriculum-1.34.0-candidate.json').read_text())
        def open_lesson(lesson_id):
            page.goto(url+'/?linked-writing='+lesson_id)
            page.get_by_text('Linked Writing QA '+lesson_id,exact=True).wait_for(timeout=120000)
        def rows():
            return page.evaluate('window.readSyntheticAttempts()')
        def start():
            page.get_by_role('button',name='Start practice',exact=True).click()
        def submit_writing(value,linked=None):
            page.locator('fieldset:not([disabled]) textarea').fill(value)
            if linked:
                page.get_by_label('Completed Listening attempt').select_option(linked)
            page.get_by_role('button',name='Submit my work').click()
            page.get_by_text('Your submitted writing is saved.',exact=False).wait_for(timeout=30000)
        def feedback():
            section=page.get_by_role('region',name='Curriculum Writing Review')
            section.locator('input[type=checkbox]').check()
            section.get_by_role('button',name='Get Curriculum feedback').click()
            section.get_by_text('Text score:',exact=False).wait_for(timeout=30000)
            return section
        open_lesson('LIS-A2-07')
        start()
        l=next(l for l in candidate['lessons'] if l['id']=='LIS-A2-07')
        for q in l['activities']:
            page.locator(f'input[type=radio][name="{q["id"]}"][value="{q["answer"]["correct_option_id"]}"]').check()
        page.get_by_role('button',name='Play full audio').click()
        page.get_by_text('Audio completed and verified for this attempt.',exact=False).first.wait_for(timeout=120000)
        page.get_by_role('button',name='Submit my work').click()
        page.get_by_role('button',name='Read transcript after submission').wait_for(timeout=30000)
        listening=next(a for a in rows() if a['lessonId']=='LIS-A2-07')
        assert listening['status']=='scored' and listening['playbackCompleted']
        open_lesson('WRI-A2-07')
        start()
        submit_writing('Synthetic response without linked evidence.')
        page.get_by_text('Review requires a completed Listening attempt',exact=False).wait_for(timeout=30000)
        assert page.evaluate('window.qaRequests.length')==0
        page.get_by_role('button',name='Start a revision').first.click()
        submit_writing('Synthetic recommendation with selected listening.',listening['id'])
        feedback()
        saved=next(a for a in rows() if a.get('linkedListeningAttemptId')==listening['id'])
        assert saved['status']=='pending_review' and not saved['evidence']
        assert page.evaluate('window.qaRequests.length')==1
        sent=page.evaluate('window.qaRequests[0]')
        assert l['audio_asset']['source_text'] in sent['sources']
        page.reload()
        page.get_by_role('button',name='View saved result').click()
        page.get_by_text('Text score: 60/100',exact=True).wait_for(timeout=30000)
        assert page.evaluate('window.qaRequests.length')==0
        before=rows()
        assert page.evaluate('window.qaRecovery()')==len(before)
        assert rows()==before
        print('PASS: actual Listening playback, Writing selection, saved feedback, reload, Recovery V2 roundtrip',flush=True)
        for lesson_id in ['WRI-C1-02','WRI-B2-09','WRI-C1-07']:
            open_lesson(lesson_id)
            start()
            lesson=next(l for l in candidate['lessons'] if l['id']==lesson_id)
            for q in lesson['activities']:
                if q['type']=='single_choice':
                    page.locator(f'input[type=radio][name="{q["id"]}"][value="{q["answer"]["correct_option_id"]}"]').check()
                elif q['type']=='short_answer':
                    page.locator(f'[data-question-id="{q["id"]}"] textarea').fill(q['answer']['accepted_answers'][0])
            submit_writing('Synthetic response. Revision note: I clarified the claim.')
            section=feedback()
            if lesson_id=='WRI-B2-09':
                section.get_by_text('Lesson draft:',exact=False).wait_for()
            if lesson_id=='WRI-C1-07':
                section.get_by_text('Revision pending',exact=False).wait_for()
                page.get_by_role('button',name='Start a revision').first.click()
                submit_writing('Synthetic revised response with before and after note.')
                section=feedback()
                section.get_by_role('region',name='Curriculum revision comparison').wait_for()
            print('PASS: '+lesson_id+' native revision mode',flush=True)
    finally:
        browser.close()

def run_curriculum_studio(pw):
    browser=launch_browser(pw)
    try:
        page=browser.new_page()
        page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else r.abort())
        candidate=json.loads((Path(__file__).resolve().parents[1] / 'content/curriculum-1.34.0-candidate.json').read_text())
        lesson=next(l for l in candidate['lessons'] if l['id']=='WRI-C1-02')
        q=lesson['activities'][0]
        page.goto(url+'/?linked-writing='+lesson['id'])
        page.get_by_text('Linked Writing QA '+lesson['id'],exact=True).wait_for(timeout=120000)
        page.get_by_role('button',name='Start practice',exact=True).click()
        def open_studio():
            page.get_by_role('button',name='Open Curriculum Writing Studio').click()
            frame=page.frame_locator('iframe[title="Curriculum Writing Studio"]')
            frame.locator('#activeTask').wait_for()
            assert frame.locator('#activeTask').inner_text()==q['prompt']
            assert not frame.locator('#setupCard').is_visible()
            assert not frame.locator('#open').is_visible()
            return frame
        frame=open_studio()
        frame.locator('#answer').fill('PRIVATE PLANNING NOTE')
        frame.locator('[data-tab="write"]').click()
        frame.locator('#draft').fill('Synthetic Curriculum Studio response.')
        page.get_by_role('button',name='Return to lesson draft').click()
        page.get_by_role('button',name='Save draft',exact=True).click()
        page.wait_for_function("(id)=>window.readSyntheticAttempts().then(rows=>rows.some(a=>a.studioPlans?.[id]&&a.answers[id]==='Synthetic Curriculum Studio response.'))",arg=q['id'])
        rows=page.evaluate('window.readSyntheticAttempts()')
        assert len(rows)==1
        plan=json.loads(rows[0]['studioPlans'][q['id']])
        assert plan['draft']=='' and not plan['versions'] and 'PRIVATE PLANNING NOTE' in json.dumps(plan)
        assert not page.evaluate("localStorage.getItem('g-learning:english:writing-studio:workspace:v1')")
        page.reload()
        page.get_by_role('button',name='Continue saved draft').click()
        frame=open_studio()
        frame.locator('[data-tab="plan"]').click()
        assert frame.locator('#answer').input_value()=='PRIVATE PLANNING NOTE'
        frame.locator('[data-tab="write"]').click()
        assert frame.locator('#draft').input_value()=='Synthetic Curriculum Studio response.'
        frame.locator('[data-tab="review"]').click()
        frame.locator('#submit').click()
        assert not page.locator('iframe[title="Curriculum Writing Studio"]').count()
        page.get_by_role('button',name='Submit my work').click()
        section=page.get_by_role('region',name='Curriculum Writing Review')
        section.locator('input[type=checkbox]').check()
        section.get_by_role('button',name='Get Curriculum feedback').click()
        section.get_by_text('Text score:',exact=False).wait_for(timeout=30000)
        sent=page.evaluate('window.qaRequests[0]')
        assert sent['draft']=='Synthetic Curriculum Studio response.' and 'PRIVATE PLANNING NOTE' not in json.dumps(sent)
        saved=page.evaluate('window.readSyntheticAttempts()')
        assert len(saved)==1 and saved[0]['status']=='pending_review' and len(saved[0]['formativeReviews'])==1
        assert page.evaluate('window.qaRecovery()')==1
        assert page.evaluate('window.readSyntheticAttempts()')==saved
        print('PASS: actual Curriculum Studio plan/draft, locked task, one saved attempt, reload, R1 review, no notes in payload, Recovery V2',flush=True)
        # Actual multi-task lesson: each Studio plan stays tied to its activity.
        lesson=next(l for l in candidate['lessons'] if l['id']=='WRI-A2-01')
        extended=[q for q in lesson['activities'] if q['type']=='extended_response']
        assert len(extended)==2
        page.goto(url+'/?linked-writing='+lesson['id'])
        page.get_by_text('Linked Writing QA '+lesson['id'],exact=True).wait_for(timeout=120000)
        page.get_by_role('button',name='Start practice',exact=True).click()
        for i,q2 in enumerate(extended):
            page.get_by_role('button',name='Open Curriculum Writing Studio').nth(i).click()
            frame=page.frame_locator('iframe[title="Curriculum Writing Studio"]')
            frame.locator('#activeTask').wait_for()
            assert frame.locator('#activeTask').inner_text()==q2['prompt']
            frame.locator('#answer').fill('PLAN '+str(i))
            frame.locator('[data-tab="write"]').click()
            frame.locator('#draft').fill('Synthetic response '+str(i))
            # Oversized text cannot silently leave the Studio through its review action.
            if i==0:
                frame.locator('#draft').fill('x'*12001)
                frame.locator('[data-tab="review"]').click()
                frame.locator('#submit').click()
                assert page.locator('iframe[title="Curriculum Writing Studio"]').count()==1
                page.get_by_text('Draft exceeds 12,000 characters',exact=False).wait_for()
                frame.locator('[data-tab="write"]').click()
                frame.locator('#draft').fill('Synthetic response '+str(i))
            page.get_by_role('button',name='Return to lesson draft').click()
        page.get_by_role('button',name='Save draft',exact=True).click()
        page.wait_for_function("ids=>window.readSyntheticAttempts().then(rows=>rows.some(a=>a.lessonId==='WRI-A2-01'&&ids.every(id=>a.studioPlans?.[id])))",arg=[q2['id'] for q2 in extended])
        multi=next(a for a in page.evaluate('window.readSyntheticAttempts()') if a['lessonId']=='WRI-A2-01')
        for i,q2 in enumerate(extended):
            assert multi['answers'][q2['id']]=='Synthetic response '+str(i)
            assert 'PLAN '+str(i) in multi['studioPlans'][q2['id']]
        page.reload()
        page.get_by_role('button',name='Continue saved draft').click()
        for i,q2 in enumerate(extended):
            page.get_by_role('button',name='Open Curriculum Writing Studio').nth(i).click()
            frame=page.frame_locator('iframe[title="Curriculum Writing Studio"]')
            frame.locator('[data-tab="plan"]').click()
            assert frame.locator('#answer').input_value()=='PLAN '+str(i)
            page.get_by_role('button',name='Return to lesson draft').click()
        print('PASS: actual multi-task plan isolation, oversize guard and draft reload',flush=True)
    finally:
        browser.close()

with sync_playwright() as pw:
    if '--curriculum-studio' in sys.argv[2:]:
        run_curriculum_studio(pw)
        sys.exit(0)
    if '--linked-writing' in sys.argv[2:]:
        run_linked_writing(pw)
        sys.exit(0)
    if '--writing-c2' in sys.argv[2:]:
        run_c2_writing(pw)
        sys.exit(0)
    if '--unit-transfer' in sys.argv[2:]:
        run_unit_transfer(pw)
        sys.exit(0)
    if '--package' in sys.argv[2:]:
        run_package(pw)
        sys.exit(0)
    if '--held' in sys.argv[2:]:
        run_held(pw)
        sys.exit(0)
    browser = launch_browser(pw)
    page = browser.new_page()
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(url + '/') else r.abort())
    page.goto(url)
    page.get_by_text('Full import blocked: 66 held items.', exact=False).wait_for()
    page.get_by_role('button', name='Start practice', exact=True).first.click()
    answers = page.locator('input[type=radio][value=A]')
    answers.first.wait_for()
    assert answers.count() == 8
    for answer in answers.all():
        answer.check()
    page.get_by_role('button', name='Save draft', exact=True).click()
    page.wait_for_function("async () => Object.keys((await window.readSyntheticAttempts())[0]?.answers ?? {}).length===8")
    page.reload()
    page.get_by_role('button', name='Continue saved draft').click()
    assert page.locator('input[type=radio]:checked').count() == 8
    assert not page.get_by_role('button', name='Read transcript after submission').count()
    page.get_by_role('button', name='Play full audio').click()
    page.get_by_text('Audio completed and verified for this attempt.', exact=False).first.wait_for(timeout=120000)
    page.get_by_role('button', name='Submit my work').click()
    page.get_by_role('button', name='Read transcript after submission').click()
    def attempts():
        return page.evaluate("window.readSyntheticAttempts()")
    saved = attempts()
    assert len(saved)==1 and saved[0]['playbackCompleted'] and saved[0]['status']=='scored'
    assert len(saved[0]['results'])==8 and all(r['correct'] for r in saved[0]['results'])
    page.reload()
    page.get_by_role('button', name='View saved result').click()
    assert attempts()==saved
    print('PASS: 8 answers restored; real playback; submitted 8/8; immutable scored result restored.', flush=True)
    page.goto(url+'/#route')
    page.reload()
    route=page.get_by_role('region',name='Optional listening route practice')
    route.get_by_label('Turn left',exact=True).check()
    route.get_by_label('Park',exact=True).check()
    check=route.get_by_role('button',name='Check your answers')
    assert check.is_disabled()
    route.get_by_role('button',name='Play full audio').click()
    route.get_by_text('Full audio played.',exact=True).wait_for(timeout=18000)
    check.click()
    route.get_by_text('Question 1: correct. Question 2: correct.',exact=True).wait_for()
    assert attempts()==saved
    print('PASS: optional route playback unlocks feedback and writes no attempt.', flush=True)
    browser.close()
