from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--no-zygote','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader'])
 page=browser.new_page(viewport={'width':1440,'height':960},accept_downloads=True)
 errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(os.environ.get('YTSEO_URL','http://127.0.0.1:5173/ytSEO/'),wait_until='networkidle',timeout=30000)
 page.get_by_role('heading',name='Creator overview').wait_for()
 def nav(name):
  page.locator('aside').get_by_role('button',name=name,exact=True).click()
  page.get_by_role('heading',name=name,exact=True,level=1).wait_for()
 nav('Monetization')
 page.get_by_label('Subscribers',exact=True).fill('1000')
 page.get_by_label('Valid public watch hours (12 months)',exact=True).fill('4000')
 assert page.get_by_text('Numerical targets met',exact=True).count()==1
 nav('Content calendar')
 page.get_by_label('Video title or idea').fill('Test gaming video')
 page.get_by_role('button',name='Add to calendar').click()
 page.get_by_role('cell',name='Test gaming video',exact=True).wait_for()
 page.get_by_role('button',name='Edit',exact=True).click()
 page.get_by_label('Video title or idea').fill('Updated gaming video')
 page.get_by_role('button',name='Save changes').click()
 page.get_by_role('cell',name='Updated gaming video',exact=True).wait_for()
 page.get_by_label('Audience date').fill('2026-12-01');page.get_by_label('Audience time').fill('18:00')
 page.get_by_text('Wednesday, 2 December 2026 at 04:30',exact=False).wait_for()
 nav('Thumbnail editor');page.get_by_label('Overlay text').fill('GAMING');page.get_by_label('Aspect ratio').select_option('9:16')
 assert page.locator('canvas').get_attribute('height')=='1280'
 with page.expect_download() as download: page.get_by_role('button',name='Export PNG').click()
 assert download.value.suggested_filename=='ytseo-thumbnail.png'
 nav('Content studio');page.get_by_label('Video topic / actual scene').fill('GTA 6 PHYSICS BE LIKE... 😂🚗 | Flying Car Moment #shorts #gta6 #gta6gameplay');page.get_by_label('Focus keyword (optional)').fill('GTA 6 PHYSICS BE LIKE');page.get_by_role('button',name='Use offline templates').click();page.get_by_role('heading',name='Local template output').wait_for()
 page.get_by_label('Choose a title').select_option('1')
 chosen=page.get_by_label('Title',exact=True).input_value()
 description=page.locator('label.field').filter(has=page.get_by_text('Description',exact=True)).locator('textarea').input_value()
 tags=page.locator('label.field').filter(has=page.get_by_text('Tags (comma-separated)',exact=True)).locator('textarea').input_value()
 hashtags=page.locator('label.field').filter(has=page.get_by_text('Hashtags',exact=True)).locator('textarea').input_value()
 assert '#' not in chosen and 'Flying Car Moment' in chosen
 assert description.count('GTA 6 PHYSICS BE LIKE')==1 and '#' not in description
 assert hashtags.split().count('#shorts')==1
 page.get_by_role('button',name='Send to SEO checker').click()
 page.get_by_role('heading',name='SEO checker',level=1).wait_for()
 assert page.locator('label.field').filter(has=page.get_by_text('Title',exact=True)).locator('input').input_value()==chosen
 assert page.locator('label.field').filter(has=page.get_by_text('Description',exact=True)).locator('textarea').input_value()==description
 assert page.locator('label.field').filter(has=page.get_by_text('Tags (comma separated)',exact=True)).locator('textarea').input_value()==tags
 assert page.locator('label.field').filter(has=page.get_by_text('Hashtags (space separated)',exact=True)).locator('textarea').input_value()==hashtags
 assert tags and hashtags
 nav('Keyword explorer');page.get_by_label('Keyword',exact=True).fill('GTA gaming');page.get_by_role('button',name='Search',exact=True).click();page.get_by_role('button',name='Save current keyword').click()
 nav('Settings');page.get_by_text('Search calls',exact=True).wait_for()
 nav('My channel');page.get_by_role('heading',name='Connect your YouTube channel').wait_for()
 # Mock authorized session and API response, never an actual Google account.
 page.evaluate("sessionStorage.setItem('ytseo:session',JSON.stringify({token:'mock-token',expiresAt:Date.now()+3600000,profile:{name:'Mock account'}}));localStorage.setItem('ytseo:apikey',JSON.stringify('mock-key'))")
 subscribers=['285']
 def route(req):
  url=req.request.url
  if '/v2/reports?' in url:
   req.fulfill(json={'columnHeaders':[{'name':'views'},{'name':'subscribersGained'}],'rows':[[123,5]]})
  elif '/youtube/v3/channels?' in url:
   req.fulfill(json={'items':[{'id':'UCabcdefghijklmnopqrstuv','snippet':{'title':'Mock channel','description':''},'statistics':{'subscriberCount':subscribers[0]}}]})
  else: req.fulfill(json={'items':[]})
 page.route('https://youtubeanalytics.googleapis.com/**',route)
 page.route('https://www.googleapis.com/**',route)
 page.reload(wait_until='networkidle');nav('Monetization')
 from playwright.sync_api import expect
 expect(page.get_by_label('Subscribers',exact=True)).to_have_value('285')
 page.get_by_text('285 / 1,000',exact=True).wait_for()
 page.get_by_text('285 / 500',exact=True).wait_for()
 subscribers[0]='301'
 page.get_by_role('button',name='Refresh API subscriber count').click()
 expect(page.get_by_label('Subscribers',exact=True)).to_have_value('301')
 page.get_by_text('301 / 1,000',exact=True).wait_for()
 page.get_by_text('301 / 500',exact=True).wait_for()
 page.get_by_label('Subscriber count source').select_option('manual')
 expect(page.get_by_label('Subscribers',exact=True)).to_have_value('1000')
 nav('My channel');page.get_by_role('heading',name='Mock channel').wait_for()
 page.get_by_role('button',name='Load report').click();page.get_by_text('123',exact=True).first.wait_for()
 nav('Competitors');page.get_by_label('Competitor channel').fill('@mock');page.get_by_role('button',name='Analyze channel').click();page.get_by_role('button',name='Save to watchlist').click()
 expect(page.get_by_role('button',name='Saved',exact=True)).to_be_disabled();page.get_by_label('Private research note').fill('Watch their Shorts')
 page.reload(wait_until='networkidle');nav('Competitors');expect(page.get_by_label('Private research note')).to_have_value('Watch their Shorts')
 page.get_by_role('button',name='Refresh',exact=True).click();page.get_by_role('heading',name='Mock channel').wait_for()
 nav('Content calendar');page.get_by_role('cell',name='Updated gaming video',exact=True).wait_for()
 page.get_by_role('button',name='Delete',exact=True).click()
 assert page.get_by_text('Updated gaming video',exact=True).count()==0
 # Mobile navigation
 page.set_viewport_size({'width':390,'height':844});page.get_by_role('button',name='Open menu').click();nav('Thumbnail editor');assert page.locator('canvas').is_visible()
 assert not errors, errors
 print('PASS: browser smoke test — monetization, calendar CRUD, timezone, thumbnail PNG, offline AI fallback, keywords, quota, mocked analytics and competitor watchlist, mobile nav')
 browser.close()
