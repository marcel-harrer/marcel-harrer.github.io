# Nebel nach echter Tiefe ins Foto rechnen, zuschneiden, 256 Farben: python3 nebel.py PRAEFIX ZIEL [phasen]
import sys,os,numpy as np
from PIL import Image
pre,ziel=sys.argv[1:3]; phs=(sys.argv[3] if len(sys.argv)>3 else 'dusk,night,dawn,day').split(',')
FERN={'dusk':((104,66,106),(236,150,138)),'night':((24,36,78),(70,96,150)),'dawn':((126,106,152),(250,196,190)),'day':((116,164,168),(206,226,236))}
CROP={'quer':(80,125,1540,590),'hoch':(590,125,690,1015)}
d=np.asarray(Image.open('tiefe.png')).astype(float)/10+38; H,W=d.shape
st=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
B=(np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])+.5)/16; bay=np.tile(B,(H//4+1,W//4+1))[:H,:W]
rng=np.random.RandomState(4); gr=rng.rand(20,40); 
wolk=np.asarray(Image.fromarray((gr*255).astype('uint8')).resize((W,H),Image.BICUBIC)).astype(float)/255-.5
f=1-st(45.5,55.5,d+wolk*2.2)          # 0 klar … 1 nur Nebel
f=np.floor(f*22+bay*.9)/22; f=np.clip(f,0,1)
for n in phs:
    a=np.asarray(Image.open(f'{pre}_{n}.png').convert('RGB')).astype(float)
    if n=='night':
        r,g,b=a[...,0],a[...,1],a[...,2]; w=(np.clip((r-b)/40,0,1)*np.clip((a.max(2)-90)/60,0,1))[...,None]; hell=1-np.clip((a.max(2,keepdims=True)-185)/50,0,1)
        a=a*np.array([.82,.93,1.14])*(1-w)+(a+(a*np.array([.12,.08,-.02])+6)*hell)*w
        # Leuchtschrift, die nachts ueberstrahlt (BAKERY, STARLIGHT DRIVE-IN): weich mit dem Abendfoto mischen, damit sie lesbar bleibt
        from scipy import ndimage as nd
        s=np.zeros(d.shape); s[345:388,592:662]=1; s[418:478,450:526]=1; s=(nd.gaussian_filter(s,5)*.7)[...,None]
        a=a*(1-s)+np.asarray(Image.open(f'{pre}_dusk.png').convert('RGB')).astype(float)*np.array([.88,.9,1.0])*s
    m,h=map(np.array,FERN[n]); t=st(.35,1,f)[...,None]; ton=m*(1-t)+h*t; F=f[...,None]*.97
    a=a*(1-F)+ton*F
    deck=np.clip(np.floor((1-st(.55,.985,f))*12+bay*.9)/12,0,1)   # hinten in feinen Stufen durchsichtig: der Himmel scheint durch
    for k,(x,y,w,hh) in CROP.items():
        im=Image.fromarray(a[y:y+hh,x:x+w].clip(0,255).round().astype('uint8')).quantize(256,method=0,kmeans=3,dither=Image.Dither.NONE).convert('RGB')
        q=np.dstack([np.asarray(im),(deck[y:y+hh,x:x+w]*255).astype('uint8')]); q[q[...,3]==0]=0
        fn=f'{ziel}/{k}_{n}.webp'; Image.fromarray(q,'RGBA').save(fn,lossless=True,quality=100,method=6,exact=True); print(fn,os.path.getsize(fn),flush=True)
