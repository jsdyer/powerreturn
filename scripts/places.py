"""Optional manual update. GeoNames CC BY 4.0, Canadian populated places in Quebec."""
from source import *
import io,zipfile
if __name__=='__main__':
 body=Path(os.environ['GEONAMES']).read_bytes() if 'GEONAMES' in os.environ else get('https://download.geonames.org/export/dump/CA.zip')
 rows=[]
 with zipfile.ZipFile(io.BytesIO(body)) as z:
  for line in z.open('CA.txt'):
   a=line.decode().split('\t')
   if a[10]=='10' and a[7] in ('PPL','PPLA','PPLA2','PPLC','PPLX') and int(a[14])>=100:rows.append([a[1],float(a[4]),float(a[5]),a[0]])
 if len(rows)<100:raise ValueError('Incomplete gazetteer')
 write(OUT/'places.json',rows)
