import sys,numpy as np
from PIL import Image,ImageFilter
pre=sys.argv[1]; S=int(sys.argv[2]) if len(sys.argv)>2 else 1; XO=int(sys.argv[3]) if len(sys.argv)>3 else 0; aus=sys.argv[4] if len(sys.argv)>4 else 'tiefe.png'; K=(42,44,46,47,48,49,50,51,52,53,54,56,58,60,63)
L=lambda n:np.asarray(Image.open(f'{pre}_{n}.png').convert('RGB')).astype(int)
v=L('t0'); H,W=v.shape[:2]; g=64.5-(515-(np.arange(H)/S)[:,None]*np.ones((1,W)))/16
gl=[]
for k in K:
    m=(np.abs(L(f't{k}')-v).max(2)<28); m=np.asarray(Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.MedianFilter(7 if S==1 else 11)))>127; gl.append(m)
gl=np.array(gl); d=np.full((H,W),41.0); alle=gl.all(0); on=np.ones((H,W),bool)
for i,k in enumerate(K): on&=gl[i]; d[on]=k
d=np.where(alle,np.maximum(g,0),np.maximum(d,g)); st=np.abs(L('t-1')-v).max(2)>20; st[:, :(1040+XO)*S]=0; st[:,(1240+XO)*S:]=0; st[:270*S]=0; st[420*S:]=0; st=np.asarray(Image.fromarray((st*255).astype('uint8')).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5)))>127; d[st]=57; d=np.clip(d,38,60)
from scipy import ndimage as nd
out=np.full_like(d,38.)                               # je Stufe: kleine Loecher zu, kleine Inseln weg, Scharten an den Kanten schliessen
for k in np.arange(38.5,60.1,.5):
    m=d>=k; q=nd.binary_closing(np.pad(m,12,mode='edge'),nd.generate_binary_structure(2,1),iterations=5*S)[12:-12,12:-12]; m|=q
    o=nd.binary_opening(np.pad(m,12,mode='edge'),np.ones((3,3)),iterations=3*S)[12:-12,12:-12]; r=m&~o; l,n=nd.label(r); z=np.bincount(l.ravel()); by=nd.center_of_mass(r,l,range(1,n+1)) if n else []   # duenne Zacken weg, aber Baumspitzen (oben, darunter Baum) lassen
    for i,(yy,xx) in enumerate(by,1):
        yy,xx=int(yy),int(xx); u=o[min(H-1,yy+4*S),xx]
        if not u: r[l==i]=False
    m=o|r
    for wert,gr in ((False,420*S*S),(True,160*S*S)):
        l,n=nd.label(m==wert); z=np.bincount(l.ravel()); kl=z<gr; kl[0]=False; m[kl[l]]=not wert
    out[m]=k
gg=np.clip(g,38,60); boden=nd.binary_opening(alle,np.ones((3,3)),iterations=2*S)&(out<=gg+.75); d=np.where(boden,gg,np.maximum(out,gg-.3)); d[st]=57
Image.fromarray(((d-38)*10).astype('uint8')).save(aus); print(d[::100,::200])
