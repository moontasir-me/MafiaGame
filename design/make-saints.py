"""Draws the three Saint portraits as SVG: python3 design/make-saints.py <out-dir>. Convert with sips + cwebp to www/assets/<world>/saint.webp."""
import sys,os
K='#1d1712'
def p(d,f='none',w=6,s=K,x=''): return f'<path d="{d}" fill="{f}" stroke="{s}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round" {x}/>'
def c(x,y,r,f,w=5): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{f}" stroke="{K}" stroke-width="{w}"/>'
def beads(pts,f,r=9): return ''.join(c(x,y,r,f,4) for x,y in pts)
def curve(a,b,d,n):
    out=[]
    for i in range(n):
        t=i/(n-1); out.append((round((1-t)**2*a[0]+2*t*(1-t)*b[0]+t*t*d[0]),round((1-t)**2*a[1]+2*t*(1-t)*b[1]+t*t*d[1])))
    return out
def face(skin,sh,brow,smile=True):
    s=p('M168 190 Q150 178 146 204 Q146 238 172 242 Z',skin)+p('M344 190 Q362 178 366 204 Q366 238 340 242 Z',skin)
    s+=p('M170 150 Q168 100 256 96 Q344 100 342 150 L342 226 Q336 300 256 318 Q176 300 170 226 Z',skin)
    s+=f'<path d="M339 150 L339 226 Q333 296 262 314 Q318 280 316 220 L318 140 Z" fill="{sh}"/>'
    s+=f'<ellipse cx="200" cy="236" rx="19" ry="12" fill="#e2603f" opacity=".32"/><ellipse cx="312" cy="236" rx="19" ry="12" fill="#e2603f" opacity=".32"/>'
    s+=p('M188 176 Q207 160 229 173','none',9,brow)+p('M283 173 Q305 160 324 176','none',9,brow)
    s+=p('M192 204 Q209 188 227 204 Q209 216 192 204Z','#fffaf0',5)+p('M285 204 Q303 188 320 204 Q303 216 285 204Z','#fffaf0',5)
    s+=f'<circle cx="211" cy="203" r="7.5" fill="{K}"/><circle cx="302" cy="203" r="7.5" fill="{K}"/><circle cx="213" cy="200" r="2.4" fill="#fff"/><circle cx="304" cy="200" r="2.4" fill="#fff"/>'
    s+=p('M196 221 Q209 227 222 221','none',3)+p('M290 221 Q303 227 316 221','none',3)+p('M214 142 Q256 132 298 142','none',3)+p('M224 156 Q256 149 288 156','none',3)
    s+=p('M250 186 Q246 222 236 238 Q240 252 256 250 Q272 252 275 239','none',5)
    return s
def beard(f,sh,l=400):
    s=p(f'M168 222 Q160 300 186 344 Q204 {l-6} 256 {l+18} Q308 {l-6} 326 344 Q352 300 344 222 Q332 262 300 262 Q276 252 256 262 Q236 252 212 262 Q180 262 168 222Z',f)
    s+=f'<path d="M340 240 Q346 300 322 342 Q306 {l-10} 262 {l+12} Q304 350 304 270 Q330 266 340 240Z" fill="{sh}"/>'
    for d in ('M200 290 Q204 330 224 366','M228 304 Q230 350 246 388','M284 304 Q284 350 268 388','M312 290 Q308 330 290 366'): s+=p(d,'none',3.5)
    s+=p('M232 280 Q256 298 280 280 Q256 290 232 280Z','#8c2f22',5)
    s+=p('M256 258 Q232 244 196 270 Q222 284 256 270 Q290 284 316 270 Q280 244 256 258Z',f,5)
    return s
def hand(x,y,skin,flip=1):
    return f'<g transform="translate({x} {y}) scale({flip} 1)">'+p('M-46 34 Q-50 -10 -18 -26 L34 -30 Q50 -28 47 -14 Q58 -8 52 6 Q58 16 47 24 Q46 38 30 40 L-8 48 Z',skin)+p('M47 -14 L8 -8 M52 6 L10 9 M47 24 L12 27','none',4)+'</g>'
def wrap(b,inner,edge):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><defs><radialGradient id="g" cx="50%" cy="42%" r="70%"><stop offset="0" stop-color="{inner}"/><stop offset="1" stop-color="{edge}"/></radialGradient></defs><rect width="512" height="512" fill="url(#g)"/>{b}</svg>'''
def halo(col): return f'<circle cx="256" cy="196" r="164" fill="{col}" opacity=".45"/>'
def sadhu():
    sk,sh='#c9803f','#a9632c'
    b=halo('#f6d98a')+p('M150 150 Q112 230 128 330 Q140 372 176 380 L336 380 Q372 372 384 330 Q400 230 362 150Z','#8d8a86')
    b+=''.join(p(d,'none',4) for d in('M140 220 Q130 290 150 346','M372 220 Q382 290 362 346'))
    b+=p('M40 520 Q52 396 150 352 L256 392 L362 352 Q460 396 472 520Z','#e08a2c')
    b+=p('M362 352 Q460 396 472 520 L300 520 Q392 440 362 352Z','#bd6a1c')+p('M150 352 Q150 440 262 520','none',5)+p('M96 400 Q92 460 104 516','none',4)
    b+=face(sk,sh,'#d9d4c8')+beard('#e9e4d8','#c7c0b2')
    b+=p('M160 158 Q148 78 204 56 Q222 18 268 24 Q306 26 312 58 Q366 80 352 158 Q256 116 160 158Z','#e9952f')
    b+=p('M352 158 Q366 80 312 58 Q334 100 318 140Z','#bd6a1c',5)+''.join(p(d,'none',5) for d in('M164 134 Q230 84 312 60','M160 156 Q250 92 346 112','M204 56 Q256 72 312 58'))
    b+=beads(curve((158,362),(256,560),(354,362),15),'#7a3a1d',10)
    b+=p('M424 60 L446 60 L436 520 L412 520Z','#8a5428')+p('M404 66 Q398 22 436 24 Q474 26 464 66 Q436 84 404 66Z','#c0392b')+hand(424,420,sk,-1)
    return wrap(b,'#f3e7bd','#1f8073')
def mama():
    sk,sh='#eeb183','#d6905f'
    b=p('M256 34 Q120 40 118 210 Q116 330 74 420 L438 420 Q396 330 394 210 Q392 40 256 34Z','#2b2730')
    b+=p('M40 520 Q56 410 170 366 L342 366 Q456 410 472 520Z','#37323f')+p('M342 366 Q456 410 472 520 L344 520 Q376 440 342 366Z','#241f2a')
    b+=p('M222 300 L222 372 Q256 402 290 372 L290 300Z',sh)+p('M196 358 L256 412 L222 440 L172 376Z','#fbf3e2')+p('M316 358 L256 412 L290 440 L340 376Z','#e6dac2')
    b+=face(sk,sh,'#6d6468')
    b+=p('M222 272 Q256 298 290 272 Q256 282 222 272Z','#b1402f',5)+p('M206 258 Q200 268 206 280 M306 258 Q312 268 306 280','none',3.5)
    b+=p('M158 206 Q142 92 256 78 Q370 92 354 206 Q344 146 256 122 Q168 146 158 206Z','#a39ca0')+p('M256 80 L256 122 M214 92 Q196 116 182 154 M298 92 Q316 116 330 154','none',4)
    b+=p('M256 34 Q120 40 118 210 Q118 300 92 372 Q150 340 156 220 Q146 96 256 82 Q366 96 356 220 Q362 340 420 372 Q394 300 394 210 Q392 40 256 34Z','#2b2730')
    import math
    lace=[(256+100*math.cos(math.radians(a)),196-114*math.sin(math.radians(a))) for a in range(0,181,15)]
    b+=''.join(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="8" fill="none" stroke="#8f8798" stroke-width="3.5"/>' for x,y in lace)
    b+=c(156,250,7,'#fbf3e2',4)+c(356,250,7,'#fbf3e2',4)
    b+=p('M190 420 L322 420 L322 520 L190 520Z','#8c2f2a')+p('M208 420 L208 520','none',5)+p('M266 438 L266 500 M246 458 L286 458','none',9,'#f0c04f')
    b+=hand(178,474,sk)+hand(338,474,sk,-1)+beads(curve((330,440),(420,500),(392,512),7),'#f0c04f',7)
    return wrap(b,'#4f9a92','#11605c')
def fakir():
    sk,sh='#b9713a','#985728'
    b=halo('#fff3c4')+p('M36 520 Q50 402 156 356 L256 396 L356 356 Q462 402 476 520Z','#f3ecdc')
    b+=p('M36 520 Q50 402 156 356 Q176 440 146 520Z','#2f8f6b')+p('M476 520 Q462 402 356 356 Q336 440 366 520Z','#227354')
    b+=''.join(p(d,'none',5,'#f0c04f') for d in('M140 372 Q158 440 128 516','M372 372 Q354 440 384 516'))
    b+=p('M164 176 Q150 210 162 252 L182 244 L178 160Z','#ece7dc')+p('M348 176 Q362 210 350 252 L330 244 L334 160Z','#ece7dc')
    b+=face(sk,sh,'#f4efe4')+beard('#f7f3ea','#d5cebf',384)
    b+=p('M164 148 Q160 52 256 48 Q352 52 348 148 Q256 112 164 148Z','#fffaf0')+p('M348 148 Q352 52 268 48 Q322 78 318 134Z','#ddd3bf',5)+p('M164 148 Q256 112 348 148 L346 124 Q256 88 166 124Z','#2f8f6b',5)
    b+=''.join(f'<circle cx="{x}" cy="{y}" r="5" fill="#f0c04f"/>' for x,y in((192,125),(224,116),(256,113),(288,116),(320,125)))
    b+=''.join(f'<circle cx="{x}" cy="204" r="31" fill="#fff" fill-opacity=".12" stroke="{K}" stroke-width="6"/>' for x in(209,303))+p('M240 204 Q256 194 272 204 M178 200 L160 194 M334 200 L352 194','none',6)
    b+=beads(curve((214,444),(140,560),(262,500),12),'#8c3b22',8)+hand(214,446,sk)
    b+=p('M318 404 L378 404 L370 500 L326 500Z','#fff8e6',6)+p('M322 428 L375 428 L369 495 L327 495Z','#c4682a',4)+hand(362,470,sk,-1)+p('M334 388 Q324 372 336 358 M358 388 Q348 372 360 358','none',5,'#fffaf0')
    return wrap(b,'#f4dd9a','#2b8c7d')
if __name__=='__main__':
    out=sys.argv[1]; os.makedirs(out,exist_ok=True)
    for n,f in(('bn',sadhu),('en',mama),('classic',fakir)): open(f'{out}/{n}.svg','w').write(f())
