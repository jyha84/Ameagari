"""Synthesize the seamless texture set used by the alley. Python 3, numpy, scipy, Pillow.
All height calculations use texel units. Positive image y points downwards;
the stored normal map is +Y up, for the default Three.js TextureLoader."""
from pathlib import Path
from math import cos,sin
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter as blur, map_coordinates
out=Path(__file__).parent/'assets'
out.mkdir(exist_ok=True)

def init(size,seed):
    global N,X,Y,rng
    N=size
    rng=np.random.default_rng(seed)
    Y,X=np.indices((N,N),dtype=np.float32)

def smooth(a):
    a=a.clip(0.,1.)
    return a*a*(3.-2.*a)

def noise(dx=1,dy=None):
    """Tileable, zero-mean unit variance interpolated value fields."""
    dy=dy or dx
    h,w=max(2,round(N/dy)),max(2,round(N/dx))
    a=rng.standard_normal((h,w),dtype=np.float32)
    p=np.arange(N,dtype=np.float32)
    if h!=N:
        v=p*(h/N);j=v.astype(np.int32);wgt=smooth(v%1)[:,None]
        a=(1-wgt)*a[j]+wgt*a[(j+1)%h]
    if w!=N:
        v=p*(w/N);j=v.astype(np.int32);wgt=smooth(v%1)
        a=(1-wgt)*a[:,j]+wgt*a[:,(j+1)%w]
    return (a-a.mean())/max(a.std(),1e-5)

def fractal(sizes):
    return sum(noise(d)*a for d,a in sizes)

def cracks(count,width,span):
    """Build a network of fractures on the torus, with damaged edges."""
    im=Image.new('L',(N,N))
    dr=ImageDraw.Draw(im)
    u=rng.uniform
    def split(x,y,theta,length,thick,depth):
        n=max(round(length/17),2)
        last=theta
        for i in range(n):
            last+=u(-.45,.45)+(theta-last)*.3
            x1=x+cos(last)*length/n
            y1=y+sin(last)*length/n
            a,b=x,y
            for j in range(1,9):
                p=x+(x1-x)*j/8+u(-1.8,1.8)
                q=y+(y1-y)*j/8+u(-1.8,1.8)
                stroke=thick*min(1,2.5-2.45*i/n)*u(.55,1.3)
                ink=min(255,round(235*stroke))
                for ox in (-N,0,N):
                    for oy in (-N,0,N):
                        if -10<a+ox<N+10 and -10<b+oy<N+10:
                            dr.line((a+ox,b+oy,p+ox,q+oy),ink,max(1,round(stroke)))
                a,b=p,q
            if depth and u()<.075:
                split(x,y,last+rng.choice([-1,1])*u(.66,1.45),length*u(.08,.42),thick*.53,depth-1)
            x,y=x1,y1
    for _ in range(count):
        x,y,theta,length,thick=u(0,N),u(0,N),u(0,6.28),span*u(.3,1.2),width*u(.45,1.13)
        split(x,y,theta,length,thick,2)
        split(x,y,theta+3.18,length*.46,thick,2)
    b=np.asarray(im,np.float32)/255.
    return blur(b,.55,mode='wrap'),blur(b,2.4,mode='wrap')

def save(name,rgb,h,r,quality=(81,76,59)):
    du=.5*(np.roll(h,1,axis=1)-np.roll(h,-1,axis=1))
    dv=.5*(np.roll(h,-1,axis=0)-np.roll(h,1,axis=0))
    z=1/np.sqrt(1+du*du+dv*dv)
    n=np.stack((du*z,dv*z,z),axis=2)*127.5+127.5
    for suffix,a,q in zip(['','_n','_r'],[np.stack(rgb,axis=2),n,255*r],quality):
        a=np.rint(a.clip(0,255)).astype('uint8')
        path=out/(name+suffix+'.jpg')
        Image.fromarray(a).save(path,quality=q,subsampling=0 if suffix=='_n' else 2,optimize=True)
        print(path.name,path.stat().st_size//1024,'KiB',a.mean(axis=(0,1)),flush=True)

def asphalt():
    init(2048,313)
    aggregate=fractal([(1,.33),(2,.65),(3.4,.38),(5,.20)])
    islands=smooth(aggregate*1.65+.43)
    mineral=fractal([(5,.65),(2,.3)])
    dust=noise()
    wear=fractal([(350,.68),(125,.36),(58,.27),(22,.18),(8,.12),(3,.1)])
    exposed=smooth(1.2*wear-.42)
    grit=smooth((mineral+aggregate-.95)*1.5)
    f,e=cracks(9,3.2,810)
    stone=islands*(.72+.21*mineral)
    loose=noise(4)*e
    pits=smooth((-aggregate-1.05)*1.1)
    h=.39*islands+.15*aggregate+.044*dust-.44*pits-.82*f-.49*e+.2*loose+.34*noise(19)+noise(114)*.75
    m=70+35*stone+13*dust+14*grit+6*aggregate-8*pits+9*wear+9*exposed-39*f-22*e+16*loose
    ch=5*mineral+noise(23)*1.5
    r=.74-.11*exposed+.037*dust-.065*stone+.13*pits+.12*f+.047*noise(58)+.036*noise(15)
    save('asphalt',(m+ch+1,m,m-.85*ch),h,r,(81,78,55))

def weather():
    # Vertical grime in different lengths; a few dark runnels and a broader veil.
    a=noise(3,80)*.49+noise(10,125)*.63+noise(36,197)*.55
    runoff=smooth((a-.89)*.75)
    mold=fractal([(173,.71),(85,.52),(39,.4),(18,.32),(8,.25),(4,.24),(2,.2),(1,.21)])
    return runoff,mold

def stucco():
    init(1024,146)
    runoff,mold=weather()
    chips=smooth((mold-1.81)*2.9)
    grain=noise()
    bumps=noise(2)+.58*grain
    f,e=cracks(3,1,380)
    h=.10*bumps+.04*grain-.52*chips+.13*noise(9)-.23*f
    m=212+grain*6+bumps*4-runoff*25-6*mold-chips*30-47*f-17*e
    save('stucco',(m+4,m,m-7-4*mold),h,.84+.032*bumps-.07*chips+.04*runoff)

def concrete():
    init(1024,148)
    runoff,mold=weather()
    grain=noise()
    sand=noise(2)*.68+grain*.64
    pock=smooth((-noise(2)-1.72)*2)
    moss=smooth(2*(mold+.33*runoff+.12*sand-1.37))
    salt=smooth(2*(-mold+.21*grain-1.8))
    f,e=cracks(5,1.6,350)
    h=.12*grain+.10*sand+.16*noise(8)+.22*noise(33)-.63*pock-.45*f-.30*e+moss*(.36+.18*sand)
    m=172+9*sand+6*grain-pock*31-21*runoff-9*mold+23*salt-56*f-32*e
    save('concrete',(m-59*moss,m-44*moss,m-8-67*moss),h,.8+.07*sand+.07*moss+.03*mold)

def wood():
    init(1024,463)
    runoff,mold=weather()
    joint=noise(1,35)*.27+noise(4,182)*.65
    u=X+joint
    plank=np.floor(u/64).astype(np.int32)%16
    offset=rng.uniform(-22,23,16).astype(np.float32)[plank]
    distance=32-np.abs((u%64)-32)
    groove=np.exp(-.8*distance)
    # Deflect wood fibres around annual rings and knots.
    warp=noise(10,118)*1.65+noise(38,241)*3.1+noise(6,46)*.57
    knots=np.zeros_like(X)
    for i in range(26):
        dx=(X-rng.uniform(0,1024)+512)%1024-512
        dy=(Y-rng.uniform(0,1024)+512)%1024-512
        d=np.sqrt(dx*dx+.45*dy*dy)/rng.uniform(3.5,9)
        warp-=.8*dx*np.exp(-.15*d*d)
        knots+=np.exp(-d*d*1.2)+.18*np.sin(d*11)*np.exp(-.28*d*d)
    fibres=map_coordinates(noise(2,122)+.38*noise(1,35)+.36*noise(6,211),[Y,X+warp],order=1,mode='grid-wrap')
    peel=smooth((fibres+.65*noise(2,67)-1.9)*1.6)
    d=noise()
    h=.18*fibres+.058*d-.61*peel-1.6*groove+.025*offset-.23*knots
    m=132+offset+6*d+12*fibres-56*peel-101*groove-12*runoff-6*mold-103*knots
    grey=smooth(noise(8,171)*.32+.2+.2*mold)
    save('wood',(m+35-16*grey,m,m-32+20*grey),h,.77+.07*grey-.036*fibres+.12*groove+.041*mold)

def tile():
    init(1024,81)
    runoff,mold=weather()
    d=noise()
    flecks=smooth((mold+.52*d-2.3)*2)
    h=.04*d+.035*noise(3)+.14*noise(14)+.61*noise(52)+.21*flecks
    m=110+6*d+5*mold+32*flecks-8*runoff
    save('tile',(m-5,m,m+6-12*flecks),h,.625+.026*d+.057*mold+.12*flecks)

if __name__=='__main__':
    import sys
    for fn in (asphalt,stucco,concrete,wood,tile):
        if len(sys.argv)==1 or fn.__name__ in sys.argv[1:]:fn()
