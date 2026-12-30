# Ladenbilder ohne Schriftzug, Knoepfe und Randabdunklung aus dem Foto in doppelter Feinheit
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
B='/home/claude/werk/bilder/'; a=np.asarray(Image.open(B+'st_dusk.png').convert('RGB')).astype(np.float32); d=np.asarray(Image.open('tiefeS.png')).astype(np.float32)/10+38; H,W=d.shape
st=lambda p,q,v:(lambda t:t*t*(3-2*t))(np.clip((v-p)/(q-p),0,1)); hx=lambda s:np.array([int(s[i:i+2],16) for i in (1,3,5)],np.float32)
M=(np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])+.5)/16
def bay(h,w): return np.tile(np.kron(M,np.ones((2,2))),(h//8+1,w//8+1))[:h,:w]   # Raster in Fotopunkten (2 px)
gr=np.random.RandomState(4).rand(20,40); wolk=np.asarray(Image.fromarray((gr*255).astype('uint8')).resize((W,H),Image.BICUBIC)).astype(np.float32)/255-.5; b=bay(H,W)
f=np.clip(np.floor((1-st(45.5,55.5,d+wolk*2.2))*22+b*.9)/22,0,1); m,h=np.array([104,66,106]),np.array([236,150,138]); t=st(.35,1,f)[...,None]; F=f[...,None]*.97
a=a*(1-F)+(m*(1-t)+h*t)*F; deck=np.clip(np.floor((1-st(.55,.985,f))*12+b*.9)/12,0,1)[...,None]
def bild(x,y,w,hh,hz,sx,rad,name):   # x,y in px des grossen Fotos (y darf negativ sein), hz = Zeile des Horizonts im Bild
    S=[hx(c) for c in ('#241d4a','#4a2f6b','#8c3f72','#d45d66','#f5975a')]+[h.astype(np.float32)]*2; q=bay(hh,w); Y=np.arange(hh)[:,None]//2*2; X=np.arange(w)[None]//2*2; n=len(S)-1
    v=np.clip(np.clip(Y/hz,0,1)**.9*n*4+.4*np.sin(X/300+1.3),0,n*4); k=np.floor(v); v=np.clip(k+((v-k)>q),0,n*4)/4; i=np.minimum(v.astype(int),n-1); fr=(v-i)[...,None]; T=np.array(S); him=T[i]*(1-fr)+T[i+1]*fr
    e=np.clip(1-np.hypot((X-sx)*.72,Y-(hz-60))/rad,0,1)**1.5*9; e=(np.floor(e+q*.9)/9*.72)[...,None]; him=him*(1-e)+(hx('#ffd890')*.7+hx('#fff2b8')*.3)*e
    r=np.random.RandomState(7)
    for _ in range(int(w*hz/26000)):
        px,py=r.randint(0,w//2)*2,int((r.rand()**1.6)*hz*.55)//2*2; him[py:py+2,px:px+2]=him[py:py+2,px:px+2]*.45+np.array([255,240,235])*.55
    y0=max(0,-y); Q=a[y+y0:y+hh,x:x+w]; D=deck[y+y0:y+hh,x:x+w]; him[y0:]=him[y0:]*(1-D)+Q*D
    Image.fromarray(him.clip(0,255).round().astype('uint8')).save(B+name,optimize=True); print(name,him.shape)
bild(0,-280,3840,2160,780,760,1050,'steam_breit.png')
bild(1490,-120,1200,1800,620,330,620,'steam_hoch.png')
