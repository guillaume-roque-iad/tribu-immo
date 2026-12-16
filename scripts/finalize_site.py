"""Apply publishing safeguards after translations; no network or private meeting data."""
from pathlib import Path
import json, re, copy, hashlib, datetime
from urllib.parse import quote
from translation_terms import protect_translation
from lxml import html as H, etree as E
R=Path(__file__).resolve().parents[1]
LANGS=['fr','en','es','it','de','pt'];BASE='https://tribu-immo.com'
NOW=datetime.datetime.now(datetime.timezone.utc)
def save(p,d):p.write_text(H.tostring(d,encoding='unicode',doctype='<!DOCTYPE html>'))
def meta(d,key,value,attr='name'):
 es=d.xpath('//meta[@'+attr+'="'+key+'"]')
 e=es[0] if es else H.Element('meta',{attr:key});e.set('content',value)
 if not es:d.find('head').append(e)
def trans(k,l):
 if l=='fr':return k
 m=json.loads((R/f'i18n/{l}.json').read_text());m.update(json.loads((R/f'i18n/{l}-overrides.json').read_text()));return protect_translation(k,m.get(k,k))
def route(l,slug=''):return ('/' if l=='fr' else '/'+l+'/')+slug
# Translation review tracking is editorial; public indexing is managed by update-indexing.mjs.
metadata_overrides=json.loads((R/'i18n/title-overrides.json').read_text())
for l in LANGS:
 for p in (R if l=='fr' else R/l).glob('*.html'):
  d=H.fromstring(p.read_text());head=d.find('head')
  if head is None:continue
  if l!='fr':
   old=json.loads((R/f'i18n/{l}.json').read_text());new=json.loads((R/f'i18n/{l}-overrides.json').read_text())
   replacements={v:new[k] for k,v in old.items() if k in new and v!=new[k]}
   for e in d.iter():
    if not isinstance(e.tag,str):continue
    for field in ['text','tail']:
     t=getattr(e,field)
     if t and e.tag not in ('script','style') and t.strip() in replacements:setattr(e,field,t.replace(t.strip(),replacements[t.strip()]))
    for a in ('content','alt','title','placeholder','aria-label'):
     if e.get(a) in replacements:e.set(a,replacements[e.get(a)])
  for e in d.xpath('//*[@data-poa-start]'):
   if datetime.datetime.fromisoformat(e.get('data-poa-start'))<=NOW:e.getparent().remove(e)
  override=metadata_overrides.get(p.relative_to(R).as_posix(), {})
  if isinstance(override,str):override={'title':override}
  title=d.find('.//title')
  if title is not None and title.text:
   title.text=override.get('title',title.text)
   title.text=title.text.replace('\\','').replace('IAD的','iad |')
   if 'title' not in override and len(title.text)>65:
    title.text=re.sub(r'\s*[|—–]\s*(La )?Tribu Immo.*$','',title.text)
  if l=='es' and p.name=='article-idees-recues.html':
   heading=d.find('.//h1')
   if heading is not None and heading.text:
    heading.text=re.sub(r'^(?:Encargado de la vivienda|asesor iad):','Asesor iad:',heading.text,flags=re.I)
  if override.get('description'):meta(d,'description',override['description'])
  description=d.xpath('//meta[@name="description"]/@content')
  if not description or not description[0].strip():
   # A short page-specific description instead of an empty tag.
   first=d.xpath('//main//p[normalize-space(string())]')
   if p.name=='simulateur-outil.html':meta(d,'description','Simulateur de rémunération iad et dispositifs : outil de calcul indicatif de Tribu Immo.')
   elif first:meta(d,'description',re.sub(r'\s+',' ',first[0].text_content()).strip()[:250])
  if title is not None:
   meta(d,'og:title',title.text,'property')
   desc=d.xpath('//meta[@name="description"]/@content')
   if desc:meta(d,'og:description',desc[0],'property')
   for field, value in [('twitter:title', title.text), ('twitter:description', desc[0] if desc else None)]:
    if value:
     for node in d.xpath('//meta[@name=$field or @property=$field]',field=field):node.set('content',value)
   meta(d,'og:image',BASE+'/tribu-immo-logo.png','property')
   canonical=d.xpath('//link[@rel="canonical"]/@href')
   if canonical:meta(d,'og:url',canonical[0],'property')
  save(p,d)
# Use direct destination links for migrated local advice; keep professional navigation focused.
migrated=json.loads((R/'i18n/migrated-pages.json').read_text())
for l in LANGS:
 for p in (R if l=='fr' else R/l).glob('*.html'):
  d=H.fromstring(p.read_text())
  if d.find('head') is None:continue
  for a in d.xpath('//a[@href]'):
   href=a.get('href');key=href.removeprefix(BASE).split('#')[0].strip('/').removesuffix('.html')
   for code in LANGS[1:]:
    if key.startswith(code+'/'):key=key[len(code)+1:]
   if key in migrated:a.set('href',migrated[key])
  save(p,d)
# Dedicated presentation page, generated from the same verified agenda and translated form.
for l in LANGS:
 source=R/('index.html' if l=='fr' else l+'/index.html');d=H.fromstring(source.read_text())
 cards=d.xpath('//*[@data-poa-start]')
 for card in cards:
  if 'Google Meet' in card.text_content():
   card.set('data-poa-format','online')
   a=card.xpath('.//a')[0]
   a.set('href',route(l,'presentation-opportunites-affaires')+'?session='+card.get('data-poa-start')[:10]+'#inscription');a.attrib.pop('target',None);a.attrib.pop('rel',None);a.text=trans('Je m’inscris gratuitement ↗',l)
   a.set('data-evt','presentation-date')
 save(source,d)
 doc=copy.deepcopy(d);main=doc.find('body').find('main')
 section=copy.deepcopy(doc.xpath('//*[@id="poa"]')[0]);contact=copy.deepcopy(doc.xpath('//*[@id="rejoindre"]')[0])
 for c in list(main):main.remove(c)
 main.append(section);main.append(contact)
 heading=section.xpath('.//*[@id="poa-title"]')[0];heading.tag='h1'
 contact.set('id','inscription')
 intro=contact.xpath('.//*[contains(concat(" ",@class," ")," contact-layout ")]')[0][0]
 intro.clear();h=E.SubElement(intro,'h2');h.text=trans('Choisissez votre présentation',l)
 registration_desc='Choisissez votre date et complétez le formulaire. Votre inscription sera enregistrée, puis une invitation Google Agenda vous sera envoyée pour cette présentation.'
 p=E.SubElement(intro,'p');p.text=trans(registration_desc,l)
 form=contact.xpath('.//form')[0];form.set('data-presentation','true')
 form.set('onsubmit','return preparerInscriptionPresentation(event);')
 field=H.Element('div',{'class':'fg'});label=E.SubElement(field,'label',{'for':'presentation-session'});label.text=trans('Session souhaitée *',l)
 select=E.SubElement(field,'select',id='presentation-session',name='session',required='required');op=E.SubElement(select,'option',value='');op.text=trans('Choisissez votre présentation',l)
 graph=[]
 desc=trans(registration_desc,l)
 icsdir=R/'agenda'/l;icsdir.mkdir(parents=True,exist_ok=True)
 wanted_days={card.get('data-poa-start')[:10] for card in section.xpath('.//*[@data-poa-start]')}
 for old in icsdir.glob('*.ics'):
  if old.stem not in wanted_days:old.unlink()
 for card in section.xpath('.//*[@data-poa-start]'):
  start=card.get('data-poa-start');day=start[:10];online='Google Meet' in card.text_content()
  end=start.replace('18:30:00','19:15:00' if online else '19:30:00')
  title=card.xpath('.//span')[0].text_content();date=card.xpath('.//time')[0].text_content();time=card.xpath('.//strong')[0].text_content()
  op=E.SubElement(select,'option',value=day);op.text=f'{date} · {time} · {title}';op.set('data-label',op.text)
  a=card.xpath('.//a')[0];a.set('href','#inscription');a.set('data-session',day);a.set('data-evt','presentation-date');a.text=trans('Je m’inscris gratuitement ↗',l)
  def utc(t):return datetime.datetime.fromisoformat(t).astimezone(datetime.timezone.utc).strftime('%Y%m%dT%H%M%SZ')
  location=trans('En ligne sur Google Meet',l) if online else '2 Espace Soleil, 11100 Narbonne, France'
  # Saving a calendar reminder is not a confirmed registration; no access URL is embedded.
  desc=trans(registration_desc,l)
  def esc(t):return t.replace('\\','\\\\').replace(';','\\;').replace(',','\\,').replace('\n','\\n')
  lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Tribu Immo//Presentations//FR','BEGIN:VEVENT','UID:'+day+'@tribu-immo.com','DTSTAMP:20260914T000000Z','DTSTART:'+utc(start),'DTEND:'+utc(end),'SUMMARY:'+esc(title),'LOCATION:'+esc(location),'DESCRIPTION:'+esc(desc),'URL:'+BASE+route(l,'presentation-opportunites-affaires'),'END:VEVENT','END:VCALENDAR']
  (icsdir/(day+'.ics')).write_bytes(('\n'.join(lines)+'\n').encode())
  cal=E.SubElement(card,'a',href='/agenda/'+l+'/'+day+'.ics',download='',**{'class':'textlink'});cal.text=trans('Ajouter à mon agenda ↗',l)
  graph.append({'@type':'Event','@id':BASE+route(l,'presentation-opportunites-affaires')+'#'+day,'name':title,'description':desc,'startDate':start,'endDate':end,'eventStatus':'https://schema.org/EventScheduled','eventAttendanceMode':'https://schema.org/OnlineEventAttendanceMode' if online else 'https://schema.org/OfflineEventAttendanceMode','location':{'@type':'VirtualLocation','url':BASE+route(l,'presentation-opportunites-affaires')} if online else {'@type':'Place','name':'Espace Soleil, bâtiment C, 1er étage','address':{'@type':'PostalAddress','streetAddress':'2 Espace Soleil','postalCode':'11100','addressLocality':'Narbonne','addressCountry':'FR'}},'organizer':{'@type':'Person','name':'Guillaume Roque','url':BASE+'/guillaume-roque'},'isAccessibleForFree':True,'url':BASE+route(l,'presentation-opportunites-affaires')+'?session='+day})
 form.insert(0,field)
 if not graph:
  form.set('hidden','hidden')
  section.xpath('.//*[@id="poa-empty"]')[0].attrib.pop('hidden',None)
 button=form.xpath('.//button[@type="submit"]')[0];button.text=trans('Je m’inscris gratuitement ↗',l)
 consent=form.xpath('.//label[@for="f-consent"]')[0]
 consent.text=trans('J’accepte de recevoir l’invitation, la confirmation et les rappels de cette présentation, et d’être recontacté(e) par Guillaume Roque. *',l)
 mail_note=E.Element('p',{'class':'notice form-mail-note'})
 mail_note.text=trans('Inscription directe : vous recevrez une invitation Google Agenda, un email de confirmation et des rappels avant la présentation. Acceptez l’invitation pour l’ajouter à votre agenda.',l)
 button.addnext(mail_note)
 success=doc.xpath('//*[@id="fs"]/p')[0];success.text=desc
 for script in doc.xpath('//script[@type="application/ld+json"]'):script.getparent().remove(script)
 sc=E.SubElement(doc.find('head'),'script',type='application/ld+json');sc.text=json.dumps({'@context':'https://schema.org','@graph':graph},ensure_ascii=False)
 url=BASE+route(l,'presentation-opportunites-affaires')
 doc.find('.//title').text=trans('Présentation des opportunités d’affaires | Tribu Immo',l)
 meta(doc,'description',trans('Consultez les prochaines présentations du réseau iad avec Guillaume Roque, à Narbonne ou en visio, et demandez à participer gratuitement.',l))
 meta(doc,'og:title',doc.find('.//title').text,'property');meta(doc,'og:description',doc.xpath('//meta[@name="description"]/@content')[0],'property');meta(doc,'og:url',url,'property')
 # Indexing policy is applied after all generated pages are written.
 for e in doc.xpath('//link[@rel="canonical"]'):e.set('href',url)
 for e in doc.xpath('//link[@hreflang]'):e.set('href',BASE+route('fr' if e.get('hreflang')=='x-default' else e.get('hreflang'),'presentation-opportunites-affaires'))
 # Navigation keeps its lang label even when indexing removes hreflang.
 for e in doc.xpath('//nav[@class="language-bar"]//a'):e.set('href',route(e.get('lang') or e.get('hreflang'),'presentation-opportunites-affaires'))
 for e in doc.xpath('//header//a[starts-with(@href,"#")]'):e.set('href',route(l)+e.get('href'))
 noscript=E.SubElement(doc.find('body'),'noscript')
 np=E.SubElement(noscript,'p');np.text=trans(registration_desc,l)+' · JavaScript requis / required. '
 phone=E.SubElement(np,'a',href='tel:+33662108396');phone.text='06 62 10 83 96'
 sc=E.SubElement(doc.find('body'),'script',src='/presentations.js',defer='defer')
 save(R/((l+'/' if l!='fr' else '')+'presentation-opportunites-affaires.html'),doc)
# Apply the shared policy last, so finalization cannot re-enable translations.
import subprocess
subprocess.run(['node', str(R/'scripts/update-indexing.mjs')], check=True)
print('Finalized event pages, metadata, expiry filtering and sitemaps')
