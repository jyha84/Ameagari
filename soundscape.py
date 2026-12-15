"""Rebuild the two original stereo ambience tracks with NumPy, SciPy and ffmpeg."""
import numpy as np
from scipy.signal import butter,sosfilt
import subprocess

rng=np.random.default_rng(4820)
rate=32000
def init(seconds):
    global n,t,mix
    n=(seconds+2)*rate
    t=np.arange(n)/rate
    mix=np.zeros((n,2))

def noise(lo,hi,size):
    filt=butter(2,[lo,hi],fs=rate,btype='bandpass',output='sos')
    y=sosfilt(filt,rng.normal(size=size))
    return y/y.std()

def layer(lo,hi,gain,coherence=0.25,pan=0):
    common=noise(lo,hi,n)
    for i in [0,1]:
        local=noise(lo,hi,n)
        mix[:,i]+=gain*np.sqrt(1+(2*i-1)*pan)*(np.sqrt(coherence)*common+np.sqrt(1-coherence)*local)

def save(name,rms):
    # Equal-power splice. The last sample precedes the first sample in the original.
    k=2*rate
    theta=np.linspace(0,np.pi/2,k)[:,None]
    mix[:k]=mix[:k]*np.sin(theta)+mix[-k:]*np.cos(theta)
    y=mix[:-k]
    y*=rms/np.sqrt(np.mean(y*y))
    print(name,np.max(np.abs(y)))
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(rate),'-ac','2',
        '-i','pipe:0','-codec:a','libmp3lame','-b:a','112k','assets/'+name+'.mp3'],
        input=y.astype('<f4').tobytes(),check=True)

init(29)
breeze=1+.13*np.sin(t*.86)+.09*np.sin(t*2.31+.5)+.14*np.sin(t*.37)
layer(340,1160,.32*breeze)
layer(1300,5100,.24*breeze**.55)
layer(3200,10500,.115*breeze,.09)
# Many small impacts on leaves, ceramic tile and awnings. Random little clusters.
for count,low,high,volume,duration in [(5800,1600,7400,.43,.006),(900,670,3350,.95,.011),(160,420,1650,1.85,.019)]:
    for j in range(count):
        f=rng.uniform(low,high)
        dur=duration*rng.uniform(.45,1.5)
        u=np.arange(int(rate*dur*6))/rate
        a=rng.integers(0,n-len(u))
        hit=noise(.68*f,1.4*f,len(u))*.68+np.sin(2*np.pi*(f*u+f*3*u*u))*.57
        hit*=(1-np.exp(-3000*u))*np.exp(-u/dur)*volume*rng.uniform(.12,1)**2*breeze[a]
        angle=rng.uniform(.08,1.48)
        mix[a:a+len(u)]+=hit[:,None]*[np.cos(angle),np.sin(angle)]
save('rain',.060)

init(43)
# Low city rumble, a soft distant fan and air moving through the trees.
layer(55,195,.57+.07*np.sin(t*.41),.86)
layer(140,420,.37+.075*np.sin(t*.67),.50)
layer(440,1150,.13+.04*np.sin(t*1.4),.13)
layer(91,97,.065,.74,-.36)
layer(176,183,.037,.38,-.4)
for moment,direction,v in [(8,1,.93),(27,-1,.72),(37,1,.39)]:
    distance=(t-moment)*.69
    fade=v/(1+distance**2)
    pan=direction*.72*np.tanh(distance)
    layer(88,370,fade*.56,.69,pan)
    layer(400,1710,fade*.45,.43,pan)
    layer(1450,4030,fade*.18,.32,pan)
    hz=rng.uniform(103,138)*(1-direction*pan*.094)
    ph=np.cumsum(hz)*2*np.pi/rate
    mix[:]+=(.095*fade*(np.sin(ph)+.35*np.sin(2*ph)))[:,None]
save('lane',.049)
