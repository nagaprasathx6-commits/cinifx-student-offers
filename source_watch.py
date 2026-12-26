"""Daily public-source availability and changes. No paid service or scraping bypass.
Curated facts in offers.js are never overwritten automatically: changes require evidence review.
No AI key or paid service is used; source changes are flagged for review.
"""
import datetime as dt
import hashlib
import html
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import time
import os
from urllib.parse import urlparse
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.robotparser import RobotFileParser
from urllib.error import HTTPError, URLError

ROOT=Path(__file__).resolve().parent
STATE=ROOT/'source-status.json'
AGENT='CINIFXStudentOffersMonitor/1.0'
TOPIC=re.compile(r'\b(student|education|school|college|university|scholarship|enrolment|enrollment|academic|discount|offer|deadline|certificate|free)\b',re.I)
VALUE=re.compile(r'\b(offer|free|discount|expire|expires|enrol|enroll|price|deadline|eligib|renew|certificate|enrollment|scholarship)\w*\b|₹|\$|\b20[2-9]\d\b',re.I)
MAX_BYTES=3_000_000
MAX_CHECK=50
INITIAL_REVIEW="2026-12-24"
class Text(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True);self.skip=0;self.parts=[];self.buf=[]
    def handle_starttag(self,tag,attrs):
        if tag in {'script','style','noscript','svg','template','header','footer','nav'}: self.skip+=1
        elif not self.skip and tag in {'p','li','h1','h2','h3','h4','div','section','tr','br','article'}: self.flush()
    def handle_endtag(self,tag):
        if tag in {'script','style','noscript','svg','template','header','footer','nav'} and self.skip: self.skip-=1
        elif not self.skip and tag in {'p','li','h1','h2','h3','h4','div','section','tr','article'}: self.flush()
    def handle_data(self,data):
        if not self.skip:self.buf.append(data)
    def flush(self):
        s=re.sub(r'\s+',' ',' '.join(self.buf)).strip();self.buf=[]
        if s:self.parts.append(s)
class Redirects(HTTPRedirectHandler):
    def __init__(self,allowed):super().__init__();self.allowed=allowed
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        u=urlparse(newurl)
        if u.scheme!='https' or u.hostname not in self.allowed:raise URLError('redirect outside listed official hosts')
        return super().redirect_request(req,fp,code,msg,headers,newurl)
def now(): return dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat()
def norm(s):return re.sub(r'\s+',' ',s).strip()
def safe_url(url):
    p=urlparse(url)
    return p.scheme=='https' and p.hostname and p.username is None and p.password is None and p.port is None
def read_offers():
    raw=(ROOT/'offers.js').read_text(encoding='utf-8')
    if not raw.startswith('const OFFERS = '):raise ValueError('Unexpected offers.js format')
    offers=json.loads(raw[len('const OFFERS = '):].strip().rstrip(';'))
    assert len({o['id'] for o in offers})==len(offers)
    assert all(safe_url(o['source']) and safe_url(o['url']) for o in offers)
    return offers
def digest(s):return hashlib.sha256(s.encode()).hexdigest()
def extract(body):
    t=Text();t.feed(body);t.flush()
    lines=[x for x in t.parts if 8<=len(x)<=700 and TOPIC.search(x) and VALUE.search(x)]
    # Reduce transient boilerplate by canonicalizing duplicates and sorting relevant blocks.
    return list(dict.fromkeys(lines))[:55]
def robots_ok(url,opener,cache):
    u=urlparse(url);origin=f'{u.scheme}://{u.netloc}'
    if origin not in cache:
        rp=RobotFileParser();rp.set_url(origin+'/robots.txt')
        try:
            with opener.open(Request(rp.url,headers={'User-Agent':AGENT}),timeout=10) as r:
                rp.parse(r.read(250000).decode('utf-8','replace').splitlines())
        except HTTPError as e:
            if e.code in (404,410):rp.allow_all=True
            else:rp.disallow_all=True
        except Exception:rp.disallow_all=True
        cache[origin]=rp
    return cache[origin].can_fetch(AGENT,url)
def inspect(url,ids,old,opener,robots):
    entry={'url':url,'offer_ids':ids,'status':'unavailable','checked_at':now(),'last_success':old.get('last_success'),'digest':old.get('digest'),'changed_at':old.get('changed_at'),'line_hashes':old.get('line_hashes',[])}
    try:
        if not robots_ok(url,opener,robots):
            entry['status']='not checked — robots or access restriction';return entry,[]
        with opener.open(Request(url,headers={'User-Agent':AGENT,'Accept':'text/html,application/xhtml+xml,text/plain'}),timeout=15) as r:
            if 'html' not in r.headers.get('Content-Type','') and 'text/plain' not in r.headers.get('Content-Type',''):
                entry['status']='not checked — unsupported document';return entry,[]
            body=r.read(MAX_BYTES+1)
            if len(body)>MAX_BYTES:entry['status']='not checked — page too large';return entry,[]
            body=body.decode(r.headers.get_content_charset() or 'utf-8','replace')
        lines=extract(body)
        if not lines:entry['status']='not checked — no usable offer text';return entry,[]
        current=digest('\n'.join(sorted(lines)))
        entry['digest']=current;entry['line_hashes']=[digest(line) for line in lines];entry['last_success']=now()
        entry['status']='checked'
        if old.get('digest') and old['digest']!=current:
            entry['changed_at']=now();entry['status']='source text changed — verify eligibility'
            entry['changed_since_previous']=True
        else: entry['changed_since_previous']=False
        return entry,lines
    except HTTPError as e:entry['status']=f'unavailable — HTTP {e.code}'
    except Exception:entry['status']='unavailable — network or access restriction'
    return entry,[]
def explicit_deadline(url, ids, lines):
    # Only the exact, established Google One terms source has a known stable wording.
    if 1 not in ids or urlparse(url).hostname != 'one.google.com' or urlparse(url).path != '/offer/studentoffer8':
        return None
    matches=[]
    for line in lines:
        m=re.search(r'Offer expires and must be redeemed by ([0-9]{1,2} [A-Za-z]+ 20[2-9][0-9])',line,re.I)
        if m:
            try:matches.append(dt.datetime.strptime(m.group(1),'%d %B %Y').date().isoformat())
            except ValueError:pass
    return matches[0] if len(set(matches))==1 else None

def source_hints(changed, previous):
    """Publish at most one short exact factual excerpt per changed official page."""
    hints=[]
    for item,lines in changed[:8]:
        older=set(previous.get(item['url'],{}).get('line_hashes',[]))
        # Changes are candidate signals, never a new guaranteed offer.
        fresh=[line for line in lines if digest(line) not in older]
        fresh.sort(key=lambda x: (not bool(re.search(r'₹|\$|\b20[2-9]\d\b|expire|deadline|discount',x,re.I)),len(x)))
        if not fresh:continue
        words=fresh[0].split()[:18]
        evidence=' '.join(words)
        if evidence:
            hints.append({'url':item['url'],'evidence':evidence,'label':'Official source excerpt — review before claiming'})
    return hints
def needs_review(item, offers):
    # A stable digest on a subsequent day does not mean changed terms were
    # editorially reviewed. Conservative date granularity: review must be
    # on a calendar day after the latest observed change.
    changed=item.get('changed_at')
    if not changed:return False
    date=changed[:10]
    return any((o.get('verified') or INITIAL_REVIEW)<=date for o in offers if o['id'] in item['offer_ids'])
def run():
    offers=read_offers()
    try: previous=json.loads(STATE.read_text())
    except (OSError,ValueError):previous={}
    old={x['url']:x for x in previous.get('sources',[]) if isinstance(x,dict) and 'url' in x}
    groups={}
    for o in offers:groups.setdefault(o['source'],[]).append(o['id'])
    allowed={urlparse(u).hostname for u in groups}|{urlparse(o['url']).hostname for o in offers}
    opener=build_opener(Redirects(allowed));robots={};records=[];changed=[]
    for url,ids in list(groups.items())[:MAX_CHECK]:
        item,lines=inspect(url,ids,old.get(url,{}),opener,robots);records.append(item)
        if item.get('changed_since_previous'):changed.append((item,lines))
        if item['status']=='checked' and needs_review(item,offers):
            item['status']='source text changed — editorial review pending'
        date=explicit_deadline(url,ids,lines)
        if date:item['explicit_deadline']={'offer_id':1,'date':date,'label':'Redemption deadline from published terms; check account eligibility'}
        time.sleep(.3)
    ai_status="No AI API or billing required";hints=source_hints(changed,old)
    report={'schema':1,'checked_at':now(),'method':'Daily automated public source check; not confirmation of enrolment or checkout availability','ai_status':ai_status,'checked':sum(bool(x.get('last_success')) and (x['status']=='checked' or x['status'].startswith('source text changed')) for x in records),'changed':len(changed),'pending_review':sum(needs_review(x,offers) for x in records),'total':len(groups),'sources':records,'hints':hints}
    temporary=STATE.with_suffix('.json.tmp')
    temporary.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    os.replace(temporary,STATE)
    print(f"Public source scan: {report['checked']}/{report['total']} usable; {report['changed']} changed. {ai_status}")
if __name__=='__main__':run()
