"""Run against npm run preview (production) with optional CHROMIUM_PATH and YTSEO_URL."""
from playwright.sync_api import sync_playwright, expect
import os
from pathlib import Path

with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--no-zygote','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader'])
 context=browser.new_context(viewport={'width':1440,'height':960},accept_downloads=True)
 page=context.new_page()
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('dialog',lambda d:d.accept())
 url=os.environ.get('YTSEO_URL','http://127.0.0.1:5173/ytSEO/')
 page.goto(url,wait_until='networkidle')
 def nav(name):
  page.locator('aside').get_by_role('button',name=name,exact=True).click()
  page.get_by_role('heading',name=name,exact=True,level=1).wait_for()
 def field(label,tag='input'):
  return page.locator('label.field').filter(has=page.get_by_text(label,exact=True)).locator(tag)
 labels=page.locator('aside nav button').all_inner_texts()
 assert len(labels)==12 and len(set(labels))==12,labels
 nav('Content studio')
 field('Video topic / actual scene','textarea').fill('Unsaved topic')
 page.get_by_role('button',name='Hooks, scripts & replies').click()
 field('Topic, scene or comment','textarea').fill('Gaming highlight')
 page.get_by_role('button',name='Use offline template').click()
 expect(page.get_by_role('heading',name='Local template output')).to_be_visible()
 page.get_by_role('button',name='Titles & metadata').click()
 expect(field('Video topic / actual scene','textarea')).to_have_value('Unsaved topic')
 nav('Content calendar')
 page.locator('.calendar-day').first.click()
 expect(page.locator('.calendar-day.chosen')).to_have_count(1)
 field('Video title or idea').fill('Test calendar plan')
 page.get_by_role('button',name='Add to calendar').click()
 with page.expect_download() as dl:page.get_by_role('button',name='Export calendar').click()
 assert dl.value.suggested_filename.endswith('.ics')
 nav('Thumbnail editor')
 page.get_by_label('Overlay text').fill('TEST THUMBNAIL')
 page.get_by_role('button',name='Save comparison A').click()
 expect(page.locator('.thumbnail-compare img')).to_be_visible()
 with page.expect_download() as dl:page.get_by_role('button',name='Export JPEG').click()
 assert dl.value.suggested_filename.endswith('.jpg')
 nav('Content studio')
 field('Video topic / actual scene','textarea').fill('GTA 6 funny gameplay')
 page.get_by_role('button',name='Use offline templates').click()
 page.get_by_role('button',name='Save to drafts').click()
 nav('SEO checker')
 expect(page.get_by_role('button',name='Open in SEO checker')).to_be_visible()
 page.get_by_role('button',name='Open in SEO checker').click()
 assert field('Title').input_value()
 nav('Settings')
 with page.expect_download() as dl:page.get_by_role('button',name='Export backup JSON').click()
 assert dl.value.suggested_filename=='ytseo-backup.json'
 nav('Video editor')
 expect(page.get_by_role('heading',name='Connect Google')).to_be_visible()
 # Fake all Google requests and OAuth before enabling writes. No real account or mutation.
 channel='UCabcdefghijklmnopqrstuv'
 video={'id':'abcdefghijk','etag':'etag1','snippet':{'title':'Mock original','description':'Original description','channelId':channel,'channelTitle':'Mock channel','publishedAt':'2026-01-01','categoryId':'20','tags':['one']},'status':{'privacyStatus':'private','license':'youtube','embeddable':True,'publicStatsViewable':True,'selfDeclaredMadeForKids':False}}
 requests=[]
 def route(r):
  u=r.request.url;method=r.request.method
  if '/channels?' in u:r.fulfill(json={'items':[{'id':channel,'snippet':{'title':'Mock channel','description':''},'contentDetails':{'relatedPlaylists':{'uploads':'UUtest'}}}]})
  elif '/playlistItems?' in u:r.fulfill(json={'items':[{'contentDetails':{'videoId':video['id']}}]})
  elif '/videos?' in u and method=='PUT':
   requests.append(r.request.post_data_json)
   video['snippet'].update(r.request.post_data_json.get('snippet',{}));r.fulfill(json=video)
  elif '/videos?' in u:r.fulfill(json={'items':[video]})
  else:r.fulfill(json={'items':[]})
 page.route('https://www.googleapis.com/**',route)
 page.route('https://youtubeanalytics.googleapis.com/**',route)
 page.add_init_script("""window.google={accounts:{oauth2:{initTokenClient:c=>({requestAccessToken:()=>c.callback({access_token:'fake-write-token',expires_in:3600,scope:'https://www.googleapis.com/auth/youtube.force-ssl'})}),revoke:()=>{}}}};""")
 page.evaluate("""sessionStorage.setItem('ytseo:session',JSON.stringify({token:'fake-read-token',expiresAt:Date.now()+3600000,profile:{name:'Mock'}}));localStorage.setItem('ytseo:client',JSON.stringify('fake-client'))""")
 page.reload(wait_until='networkidle');nav('Video editor')
 expect(page.get_by_role('button',name='Load videos')).to_be_enabled()
 page.get_by_role('button',name='Load videos').click()
 page.get_by_role('button',name='Mock original',exact=False).click()
 expect(page.get_by_role('button',name='Save changes to YouTube')).to_be_disabled()
 page.get_by_role('button',name='Enable write access').click()
 expect(page.get_by_role('button',name='Save changes to YouTube')).to_be_enabled()
 for gone in ['Upload privately','Create playlist','Confirm schedule','Set thumbnail']:assert page.get_by_role('button',name=gone).count()==0,gone
 field('Title').fill('Mock changed title')
 page.get_by_role('button',name='Save changes to YouTube').click()
 expect(page.get_by_text('YouTube confirmed success.',exact=False)).to_be_visible()
 assert requests[-1]['snippet']['title']=='Mock changed title'
 page.get_by_role('button',name='Disable write access').click()
 expect(page.get_by_role('button',name='Save changes to YouTube')).to_be_disabled()
 # Static PWA shell: enable offline and reload. No API caching.
 page.evaluate("navigator.serviceWorker.ready")
 page.wait_for_function("navigator.serviceWorker.controller !== null")
 context.set_offline(True)
 page.reload(wait_until='networkidle')
 expect(page.get_by_role('heading',name='Creator overview')).to_be_visible()
 nav('Content calendar')
 expect(page.get_by_text('Test calendar plan',exact=True).first).to_be_visible()
 assert not errors, errors
 print('PASS: V3 creative lab, calendar export, thumbnail compare/JPEG, draft library, backup, read-only/write permission gating, mocked metadata update, offline PWA')
 browser.close()
