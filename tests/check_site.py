from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit
import zipfile
ROOT=Path(__file__).resolve().parents[1]
class Page(HTMLParser):
 def __init__(self):super().__init__();self.ids=[];self.refs=[];self.forms=[];self.disabled=False
 def handle_starttag(self,tag,attrs):
  attrs=dict(attrs)
  if 'id' in attrs:self.ids.append(attrs['id'])
  for a in ('src','href'):
   if a in attrs:self.refs.append(attrs[a])
  if tag=='button' and 'disabled' in attrs and 'href' not in attrs:self.disabled=True
  if tag=='label':self.forms.append(attrs.get('for'))
for filename in ('index.html','de.html'):
 p=Page();p.feed((ROOT/filename).read_text())
 assert len(p.ids)==len(set(p.ids))
 for ref in p.refs:
  u=urlsplit(ref)
  if u.scheme or u.netloc:continue
  if u.path:assert (ROOT/u.path).is_file(),ref
  else:assert u.fragment in p.ids,ref
 assert set(p.forms)<=set(p.ids)
 assert not p.disabled and 'https://ashna-2021.github.io/RV32-CAN-SoC/' in p.refs
 assert not set(['achievements','lab','documentation']).intersection(p.ids)
 print(filename, 'internal links, assets, unique IDs, labels and active RV32 demo: PASS')
assert (ROOT/'assets/Ashna_George_CV.pdf').read_bytes().startswith(b'%PDF')
