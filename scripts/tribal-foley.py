"""Build the original Kingdom Lanka creature and siege foley bank (NumPy/SciPy).
Run from the repository root. All sources are synthesized here, with no downloads.
"""
from pathlib import Path
import json
import numpy as np
from scipy import signal
from scipy.io import wavfile

rate = 32000
rng = np.random.default_rng(35177)
out = Path('public/audio')
out.mkdir(exist_ok=True)
bank = []
index = {}
pi = np.pi

def start(length):
    global t, mix
    t = np.arange(round(length*rate))/rate
    mix = np.zeros_like(t)

def filtered(x, lo, hi):
    return signal.sosfilt(signal.butter(2,[lo,hi],btype='bandpass',fs=rate,output='sos'),x)

def noise(lo,hi):
    x = filtered(rng.normal(size=t.size),lo,hi)
    return x / (np.std(x)*3)

def env(at, rise, fall):
    d = np.maximum(t-at,0)
    return (1-np.exp(-d/rise))*np.exp(-d/fall)

def osc(freq):
    return np.sin(2*pi*np.cumsum(np.broadcast_to(freq,t.shape))/rate)

def air(at,lo,hi,amp,fall,rise=.004):
    mix[:] += noise(lo,hi)*env(at,rise,fall)*amp

def ring(at,hz,amp,fall,drop=0,rise=.001):
    f=hz+drop*np.exp(-np.maximum(t-at,0)/.034)
    mix[:] += osc(f)*amp*env(at,rise,fall)

def crack(at,hz,amp,decay=.04):
    air(at,260,5100,amp,decay*.45,.0005)
    for ratio,w in [(1,.66),(1.54,.32),(2.47,.22),(4.32,.14)]:
        ring(at,hz*ratio,amp*w,decay/ratio,12)

def grit(at,n,spread,level):
    for _ in range(n):
        delay=at+rng.random()*spread
        air(delay,rng.uniform(750,2900),rng.uniform(3600,9500),rng.uniform(.2,1)*level,rng.uniform(.004,.021),.0008)

def vocal(at,hz,formants,amp,duration,rasp):
    # Irregular glottal pulses, subharmonics and breath through resonant cavities.
    u=np.clip((t-at)/duration,0,1)
    f=hz*(.88+.36*np.sin(pi*u*1.34)+.033*np.sin(2*pi*t*11)+noise(8,69)*.14)
    phase=np.cumsum(f)/rate
    source=signal.sawtooth(phase*2*pi,.055)+.48*np.sin(phase*pi)+noise(80,3200)*rasp
    source*=1+rasp*.36*np.sin(phase*pi*.54)+.18*np.sin(2*pi*t*31)
    y=0
    for i,freq in enumerate(formants):
        a=filtered(source,freq*.82,freq*1.18)
        y=y+a/(np.std(a)*(1+i*.58))
    mix[:] += y*.24*amp*np.sin(u*pi)**.7

def finish(key,level,room=.1):
    x=filtered(mix,38,13600)
    for ms,w in [(39,.52),(62,.37),(93,.29),(138,.23),(203,.16)]:
        n=ms*rate//1000
        x[n:]+=room*w*x[:-n]
    x*=np.clip((len(t)/rate-t)/.066,0,1)
    x=np.tanh(x*level/max(.0001,np.sqrt(np.mean(x*x))))
    x*=min(1,.89/np.max(np.abs(x)))
    index[key]=[sum(map(len,bank)),len(x)]
    bank.append(x)
    bank.append(np.zeros(rate//25))

# Veil panther. Padded double contacts, snarling lunge and three swept claws.
start(.36)
for at,a in [(0,.88),(.073,.59)]:
    ring(at,94,a*.48,.044,127)
    air(at,122,650,a,.052)
    grit(at,8,.062,a*.19)
finish('veilPanther.move',.108)
start(.99)
vocal(0,72,[168,483,965,1830],1,.63,1.45)
air(.038,330,1350,1,.32,.06)
crack(.24,118,.82,.08)
air(.238,76,310,.9,.15)
finish('veilPanther.attack',.16,.26)
start(.82)
for j in range(3):
    at=.043*j
    u=np.clip((t-at)/.27,0,1)
    mix+=np.sin(pi*u)**1.7*(noise(1800,8700)*.54+osc(2430-2050*u+80*j)*.09)
    ring(at+.155,1074+302*j,.083,.19)
air(.09,180,530,1,.146)
finish('veilPanther.magic',.102,.34)

# Sun engine. Bronze bearings and wagon clatter, followed by a resonating lens.
start(.56)
for at in [0,.107,.259]:
    crack(at,150,.68,.079)
    ring(at,986,.135,.098)
    ring(at+.012,1584,.07,.064)
air(0,67,248,1,.235)
finish('sunEngine.move',.095)
start(.84)
for i in range(7):
    crack(.014*i,394+i*27,.28,.023)
crack(.136,135,1,.13)
ring(.14,84,.71,.18,170)
air(.14,171,2200,1.45,.2)
finish('sunEngine.attack',.141,.31)
start(1.53)
for f in [146.83,219.9,294.3,587,886]:
    ring(0,f,.3,.37,180,.053)
u=np.clip(t/.49,0,1)
mix+=osc(170+940*u*u)*.24*np.sin(u*pi)
air(.038,970,6280,1.45,.29,.13)
air(.17,69,465,1.91,.27)
for f in [1174,1762,2355]:
    ring(.245,f,.14,.37)
finish('sunEngine.magic',.124,.52)

# River cobra. Rippling scale friction, forceful hiss and wet venom.
start(.59)
air(0,1440,6300,.83,.19,.053)
air(.145,400,1850,.68,.15,.034)
mix*=.83+.17*np.sin(t*2*pi*(36-16*t))
grit(.032,21,.267,.085)
finish('riverCobra.move',.064)
start(.88)
air(0,4320,9560,.96,.161,.038)
air(.103,2030,5570,1.6,.224,.037)
air(.141,530,2610,1.1,.14)
crack(.15,416,.49,.028)
finish('riverCobra.attack',.092,.23)
start(1.09)
air(0,350,1660,.8,.33)
for i in range(19):
    at=rng.uniform(.018,.55)
    ring(at,rng.uniform(536,1355),rng.uniform(.06,.21),.019,-380)
air(.355,84,980,1.12,.145)
grit(.369,23,.246,.318)
ring(.383,121,.36,.106,185)
finish('riverCobra.magic',.117,.24)

# Moon stag. Split hooves, a short bugle, antler clash and suspended chimes.
start(.32)
for at,hz in [(0,365),(.027,480)]:
    crack(at,hz,.66,.038)
air(0,114,380,.88,.08)
grit(.027,7,.057,.14)
finish('moonStag.move',.114)
start(.89)
vocal(0,181,[355,810,1320,2075],.58,.37,.5)
for i in range(3):
    crack(.205+.038*i,462+132*i,.7,.073)
air(.21,126,870,.87,.089)
finish('moonStag.attack',.122,.26)
start(1.73)
for i,hz in enumerate([587.33,880,1174.66,1318.51,1760]):
    at=[0,.084,.146,.307,.395][i]
    for ratio,w in [(1,.26),(1.004,.1),(2.72,.06),(4.01,.025)]:
        ring(at,hz*ratio,w,.41/ratio,0,.008)
air(.015,2900,9300,.52,.46,.16)
finish('moonStag.magic',.095,.65)

# Mountain ox. Heavy cloven impacts, breath and bellow, cracking stone.
start(.48)
ring(0,70,.7,.081,96)
air(0,54,258,1.3,.103)
crack(.013,171,.64,.049)
crack(.049,209,.48,.036)
grit(.041,9,.094,.17)
finish('mountainOx.move',.116)
start(1.05)
vocal(0,53,[123,267,583,1110],1,.79,.61)
air(.015,246,880,.84,.21,.031)
ring(.246,62,.61,.095,114)
crack(.245,122,.91,.112)
finish('mountainOx.attack',.16,.32)
start(1.27)
air(0,38,156,1.8,.31)
ring(.012,55,.51,.25,89)
for i in range(16):
    at=rng.uniform(0,.61)
    crack(at,rng.uniform(106,488),.53*(1-at),.063)
    grit(at,3,.064,.13)
finish('mountainOx.magic',.15,.43)

# Tide ballista. Flexing timber and coir tension, release, flight and splash.
start(.53)
air(0,99,345,.9,.218)
for i in range(11):
    crack(.012*i+i*i*.00076,240+17*i,.21,.041)
crack(.244,138,.57,.059)
grit(.084,9,.194,.126)
finish('tideBallista.move',.092)
start(1.34)
crack(0,215,.48,.059)
for i in range(5):
    crack(.127+i*.009,175+i*42,.81,.052)
for f,w in [(104,.51),(207,.34),(318,.19),(530,.11)]:
    ring(.14,f,w,.156,f*.67)
air(.145,700,3900,1,.13)
for i in range(6):
    crack(.436+i*.105,343,.193,.034)
finish('tideBallista.attack',.116,.26)
start(1.34)
u=np.clip(t/.484,0,1)
mix+=np.sin(pi*u)*(osc(1200-835*u+33*np.sin(48*t))*.174+noise(631,3102)*.67)
ring(.469,94,.57,.157,121)
crack(.468,219,.74,.081)
air(.478,630,6100,1.51,.2,.028)
grit(.51,28,.298,.247)
finish('tideBallista.magic',.127,.41)

# Infantry and cavalry. The march follows tribal kit; contact follows the
# equipped weapon, including for troops outside each tribe's signature class.
for tribe,pitch,mass in [('yakka',138,.82),('raksha',261,1),('naga',218,.79),
                         ('deva',336,.52),('giants',83,1.45),('humans',187,.91)]:
    start(.42)
    ring(.006,98/mass,.53,.056*mass,87)
    air(0,70,501,.94,.067*mass)
    grit(.008,10,.073,.19)
    if tribe=='yakka':
        air(.04,470,2080,.47,.081)
        crack(.037,193,.31,.044)
    elif tribe=='raksha':
        for j in range(3):
            ring(.032*j,1270+j*294,.148,.092)
            crack(.033*j,602,.33,.023)
    elif tribe=='naga':
        for j in range(6):
            ring(.022*j,1631+352*j,.071,.045)
        air(.016,1964,7210,.43,.099)
    elif tribe=='deva':
        grit(.02,17,.149,.18)
        air(.02,894,5801,.7,.085)
    elif tribe=='giants':
        crack(.031,pitch,1,.127)
        air(.057,51,162,1.4,.111)
    else:
        crack(.026,pitch,.6,.061)
        crack(.067,399,.295,.028)
    finish(tribe+'.move',.072*mass**.4)

for mount in ['horse','elephant']:
    start(.51)
    for delay,f in ([(0,214),(.086,327)] if mount=='horse' else [(0,82),(.048,102)]):
        ring(delay,f*.52,.56,.074,62)
        crack(delay,f,.75,.062)
        air(delay,56,690,1,.089)
    grit(.04,10,.116,.16)
    finish(mount+'.move',.106)
for name,hz in [('spear',277),('sword',658),('pike',185),('maul',89),('hook',306),('lance',235),('tusk',74)]:
    start(.94)
    # Air rush, then wood, metal or stone contact at 150 ms.
    air(0,235,2054,1.32,.071,.045)
    air(.066,925,4150,.83,.071,.052)
    crack(.15,hz,1.04,.098)
    ring(.15,94,.55,.076,143)
    if name=='sword':
        for f in [748,1357,2457,4116]:
            ring(.15,f,.182,.152)
        air(.158,2317,9450,1,.103)
    elif name in ['maul','tusk']:
        air(.144,48,320,1.39,.206)
        for i in range(8):
            crack(.17+i*.022,rng.uniform(118,360),.34,.06)
        if name=='tusk':
            vocal(.029,182,[270,705,1380],.45,.6,.48)
    else:
        crack(.193,hz*1.7,.59,.04)
        ring(.152,hz*4.24,.19,.117)
        if name=='hook':
            crack(.031,131,.71,.052)
            ring(.204,1675,.19,.17)
        if name=='pike':
            air(.018,281,1192,.82,.12)
            ring(.158,716,.19,.136)
        if name=='lance':
            grit(.165,13,.142,.28)
    finish(name+'.attack',.145,.31)
for name in ['bow','crossbow']:
    start(.96)
    if name=='crossbow':
        crack(.089,293,.75,.047)
    air(.001,560,2600,.31,.08)
    crack(.15,392,.76,.034)
    for f in [132,268,524,914]:
        ring(.151,f,.27,.079,f*.77)
    air(.152,1732,8530,.65,.12)
    ring(.157,1382,.083,.103,-524)
    crack(.501,171,.82,.067)
    air(.507,86,813,.83,.074)
    finish(name+'.attack',.112,.24)

# The six gift voices. Hollow breath, forge flame, running water,
# star bells, a stone fracture, and a coastal conch.
start(1.18)
air(0,136,1022,.91,.25,.069)
for f in [115,172,231,463]:
    ring(0,f,.21,.299,92,.052)
air(.14,1910,4700,.51,.18,.082)
finish('yakka.magic',.096,.6)
start(1.09)
air(.018,102,692,1.44,.24,.043)
air(.037,813,6440,.93,.17,.067)
grit(.065,23,.362,.36)
for f in [503,1004,1537]:
    ring(.031,f,.111,.21)
finish('raksha.magic',.109,.36)
start(1.19)
air(0,463,3580,.83,.28,.104)
for i in range(25):
    ring(rng.uniform(0,.61),rng.uniform(597,1933),.13,.046,-329)
ring(.06,294,.155,.32,31,.08)
finish('naga.magic',.081,.49)
start(1.21)
for j,f in enumerate([988,1479,2217,2959]):
    ring(.047*j,f,.13,.27,0,.007)
    ring(.047*j,f*1.006,.084,.19,0,.009)
air(0,2613,9752,.49,.192,.031)
finish('deva.magic',.071,.58)
start(1.36)
air(0,41,180,1.42,.33)
ring(0,61,.46,.27,77)
for i in range(11):
    crack(.023*i,rng.uniform(81,237),.55,.107)
    grit(.024*i,6,.16,.14)
finish('giants.magic',.134,.47)
start(1.44)
for n,amp in enumerate([.36,.19,.109,.064,.028],1):
    mix+=amp*osc(n*(218+6*np.sin(t*17)-51*np.exp(-t/.066)))*env(0,.112,.31)
air(.013,316,1967,.44,.28,.062)
air(.18,1378,6331,.41,.38,.103)
finish('humans.magic',.096,.51)

# Worksite impacts begin at contact. Each cue decays before the next stroke.
start(.79)
crack(.002,158,1.28,.093)
crack(.034,382,.58,.052)
ring(.008,113,.37,.096,96)
grit(.018,16,.248,.32)
air(.067,1370,6620,.27,.19)
finish('chop.work',.125,.33)
start(.99)
crack(.002,341,.89,.068)
for f,a in [(1630,.21),(2296,.164),(3723,.09),(681,.17)]:
    ring(.004,f,a,.144)
for i in range(6):
    crack(.072+i*.039,rng.uniform(405,983),.23,.034)
grit(.037,13,.23,.22)
finish('mine.work',.106,.27)
start(.9)
air(0,465,2910,1.3,.074)
crack(.012,137,.7,.046)
ring(.008,87,.51,.103,141)
air(.026,186,635,.76,.11)
grit(.025,17,.18,.14)
finish('hunt.work',.106,.23)
start(.87)
air(0,120,489,1,.098)
air(.024,830,4130,.69,.254,.071)
grit(.014,36,.324,.21)
crack(.011,247,.35,.043)
finish('farm.work',.082,.12)
start(.63)
crack(.002,206,1.2,.094)
ring(.002,124,.38,.081,48)
ring(.007,428,.24,.083)
crack(.078,329,.32,.04)
air(.018,81,720,.33,.14)
finish('build.work',.123,.35)
start(.52)
crack(.002,467,.89,.051)
for f in [864,1946,3105]:
    ring(.003,f,.156,.063)
crack(.083,533,.46,.033)
ring(.083,1472,.083,.067)
finish('repair.work',.09,.25)
start(.76)
air(0,1420,5961,.38,.093)
air(.065,437,2981,.52,.175,.067)
grit(.017,15,.229,.17)
finish('pick.work',.058,.13)

wavfile.write(out/'tribal.wav',rate,(np.concatenate(bank)*32767).astype(np.int16))
Path('src/tribal-clips.ts').write_text('// Generated by scripts/tribal-foley.py. Start frame and duration in samples.\n'
    +f'export const rate={rate};\nexport const clips='+json.dumps(index,indent=1)+' as const;\n')
