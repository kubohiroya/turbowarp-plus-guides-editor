# SPDX-License-Identifier: MPL-2.0
"""Trace Pura and Moko from the PNG expressions as plain SVG paths.

pip install vtracer numpy scipy pillow
python scripts/trace-cast.py story/assets story/assets pura-idle moko-idle ...

The other courses use copies of the SVG files made here.
"""
import os
import re
import sys

import numpy as np
import vtracer
from PIL import Image
from scipy.ndimage import label,uniform_filter,gaussian_filter,maximum_filter
from scipy.cluster.vq import kmeans2
def load(p,k):
    a=np.array(Image.open(p).convert('RGBA')); l,_=label(a[...,3]>100); z=np.bincount(l.ravel())
    a[(l>0)&(z[l]<60)]=0; f=a.astype(float); f[...,:3]*=f[...,3:]/255
    ch=[np.array(Image.fromarray(f[...,i].astype('float32')).resize((a.shape[1]*k,a.shape[0]*k),Image.BICUBIC)) for i in range(4)]
    al=np.clip(ch[3],0,255); rgb=np.stack([np.clip(c*255/np.maximum(al,1),0,255) for c in ch[:3]],-1)
    return rgb,al>=118,a.shape
def go(src,out,k=4,n=26,thr=8,R=7,win=5,speckle=8,cfg={},sharp=1.2,sig=5):
    rgb,m,(h,w,_)=load(src,k)
    g=np.sqrt(sum(np.gradient(gaussian_filter(rgb[...,c],1))[a]**2 for c in range(3) for a in(0,1)))
    core=m&(g<thr)
    plain=rgb
    # Restore the contrast that thin ink lines lost to antialiasing.
    mf=gaussian_filter(m.astype(float),sig); soft=np.stack([gaussian_filter(rgb[...,c]*m,sig)/np.maximum(mf,1e-3) for c in range(3)],-1)
    rgb=np.clip(np.minimum(rgb,rgb+sharp*(rgb-soft)),0,255)
    rs=np.random.RandomState(1); px=plain[core]; px=px[rs.choice(len(px),min(60000,len(px)),False)]
    # Even out large plain areas so that small features (blush, highlights) get a colour too.
    _,ix,ct=np.unique((px//12).astype(int)@np.array([1,100,10000]),return_inverse=True,return_counts=True)
    w8=ct[ix]**-.6; px=px[rs.choice(len(px),40000,True,w8/w8.sum())]
    cen=min((kmeans2(px,n,minit='++',seed=s,iter=30) for s in range(3)),key=lambda r:((px-r[0][r[1]])**2).sum())[0]
    cen=np.unique(cen.round(),axis=0)
    d=np.stack([((rgb-c)**2).sum(-1) for c in cen]); near=np.stack([((plain-c)**2).sum(-1) for c in cen]).argmin(0)
    # Blurred edges choose between the plain colours beside them instead of becoming a colour of their own.
    for i in range(len(cen)):
        if cen[i].mean()>62: d[i]+=np.where(maximum_filter(core&(near==i),2*R+1),0,1e6)
    lab=d.argmin(0); dark=[i for i in range(len(cen)) if cen[i].mean()<=62]
    # Sharpening decides where ink is; the original decides which ink colour and which plain colour it is.
    e=np.stack([((plain-c)**2).sum(-1) for c in cen]); ink=np.isin(lab,dark); e[d>=1e6]+=1e6
    ed=e.copy(); ed[[i for i in range(len(cen)) if i not in dark]]=1e9; ep=e.copy(); ep[dark]=1e9
    lab=np.where(m,np.where(ink,ed.argmin(0),ep.argmin(0)),-1)
    score=np.stack([gaussian_filter((lab==i).astype('float32'),win/3) for i in range(len(cen))]); lab=np.where(m,score.argmax(0),-1)
    o=np.zeros((*m.shape,4),'uint8'); o[m,:3]=cen[lab[m]]; o[m,3]=255
    t=out+'.png'; Image.fromarray(o).save(t)
    vtracer.convert_file(t,out,config=vtracer.Config(**{**dict(filter_speckle=speckle,color_precision=8,layer_difference=0,path_precision=0),**cfg})); os.remove(t)
    s=open(out).read(); body=re.search(r'<svg[^>]*>(.*)</svg>',s,re.S)[1].strip().replace('\n','')
    # Builders find the centre from either the size or the viewBox, so both must agree.
    s=f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><g transform="scale({1/k:g})">'.replace('(0.','(.')+body+'</g></svg>\n'
    assert not re.search(r'<image|href|style=|<!',s); open(out,'w').write(s); return len(s),s.count('<path')
if __name__=='__main__':
    for x in sys.argv[3:]: print(x,go(f'{sys.argv[1]}/{x}.png',f'{sys.argv[2]}/{x}.svg'))
