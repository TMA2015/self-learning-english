"""Run against tests/curriculum1-staged-player.cjs; ephemeral profile, loopback only."""
import os
import sys
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

url = sys.argv[1].rstrip('/')
assert urlsplit(url).hostname == '127.0.0.1' and urlsplit(url).scheme == 'http'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROME_BIN') or None,
        args=['--no-sandbox', '--single-process', '--no-zygote', '--autoplay-policy=no-user-gesture-required'])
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
