"""Covers for কাটাকুটি and এইট বল পুল: the site's own village and mama artwork with hand-drawn props.
Run from the repo root on macOS: python3 design/make-covers.py  (needs dwebp and cwebp)."""
import base64, math, os, subprocess, tempfile
TMP = tempfile.mkdtemp()
def png(src):
    out = os.path.join(TMP, os.path.basename(src) + '.png'); subprocess.run(['dwebp', '-quiet', src, '-o', out], check=True)
    return 'data:image/png;base64,' + base64.b64encode(open(out, 'rb').read()).decode()
VILLAGE, MAMA = png('www/assets/tong/village-day.webp'), png('www/assets/tong/mama-poses.webp')
INK = '#1d140f'
def scene(props, pose, x, y, size):
    # One of the three poses sits in a 512-wide column of the 1536 x 1024 sheet; keep it above the table line.
    s = size / 512
    return f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1200" height="800" viewBox="0 0 1200 800">
<defs><clipPath id="m"><rect x="{x}" y="0" width="{size}" height="{y + 575 * s:.0f}"/></clipPath><linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9793f"/><stop offset="1" stop-color="#8a4f26"/></linearGradient></defs>
<image xlink:href="{VILLAGE}" x="-150" y="-140" width="1500" height="1000" preserveAspectRatio="xMidYMid slice"/>
<g clip-path="url(#m)"><image xlink:href="{MAMA}" x="{x - pose * size}" y="{y}" width="{1536 * s}" height="{1024 * s}"/></g>{props}</svg>'''
def tea(x, y, s=1): return f'<g transform="translate({x} {y}) scale({s})" stroke="{INK}" stroke-width="6" stroke-linejoin="round"><ellipse cx="0" cy="92" rx="66" ry="17" fill="#fff6e3"/><path d="M-37 0h74l-9 88h-56Z" fill="#fff" fill-opacity=".5"/><path d="M-34 22h68l-7 64h-54Z" fill="#cf8239"/><ellipse cx="0" cy="22" rx="33" ry="8" fill="#eeb878"/><path d="M-22 34l5 42" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".6"/></g>'
TABLE = f'<path d="M-20 500H1220V820H-20Z" fill="url(#wood)" stroke="{INK}" stroke-width="9"/><path d="M0 560C300 548 800 574 1200 556M0 640C400 655 700 630 1200 648M0 730C300 718 900 742 1200 726" stroke="#6f3d1b" stroke-width="5" fill="none" opacity=".55"/>'

def book():
    # Page as a perspective quadrilateral; P maps page units (0..1) onto it.
    a, b, c, d = (400, 420), (985, 420), (1080, 765), (300, 765)
    def P(u, v):
        v2 = v ** 1.12; l = (a[0] + (d[0] - a[0]) * v2, a[1] + (d[1] - a[1]) * v2); r = (b[0] + (c[0] - b[0]) * v2, b[1] + (c[1] - b[1]) * v2)
        return f'{l[0] + (r[0] - l[0]) * u:.1f} {l[1] + (r[1] - l[1]) * u:.1f}'
    line = lambda pts, col, w: f'<path d="M{" L".join(P(*p) for p in pts)}" fill="none" stroke="{col}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
    out = f'<path d="M388 432 L998 432 L1100 786 L280 786Z" fill="#2f6f8f" stroke="{INK}" stroke-width="9" stroke-linejoin="round"/><path d="M{P(0,0)} L{P(1,0)} L{P(1,1)} L{P(0,1)}Z" fill="#fffdf3" stroke="{INK}" stroke-width="7" stroke-linejoin="round"/>'
    out += ''.join(line([(0.01, i / 12), (.99, i / 12)], '#b8d2ea', 3) for i in range(1, 12)) + line([(.1, .01), (.1, .99)], '#e58a86', 4)
    X0, X1, Y0, Y1 = .2, .92, .07, .93; gx = lambda i: X0 + (X1 - X0) * i / 3; gy = lambda i: Y0 + (Y1 - Y0) * i / 3
    for i in (1, 2): out += line([(gx(i), Y0), (gx(i) + .004, .5), (gx(i), Y1)], INK, 9) + line([(X0, gy(i)), (.55, gy(i) + .006), (X1, gy(i))], INK, 9)
    def cross(c, r, col='#2456b8', o=1):
        u, v, du, dv = gx(c + .5), gy(r + .5), .072, .085; return f'<g opacity="{o}">' + line([(u - du, v - dv), (u + du, v + dv)], col, 21) + line([(u + du, v - dv), (u - du, v + dv)], col, 21) + '</g>'
    def ring(c, r):
        u, v = gx(c + .5), gy(r + .5); return line([(u + .076 * math.cos(t / 20 * 6.5), v + .095 * math.sin(t / 20 * 6.5)) for t in range(21)], '#cf3a35', 21)
    out += cross(0, 0, o=.28) + cross(1, 1) + cross(2, 0) + cross(0, 2) + ring(1, 0) + ring(2, 1) + ring(2, 2)
    out += f'<g transform="translate(700 640) rotate(-38)" stroke="{INK}" stroke-width="7" stroke-linejoin="round"><path d="M-128 0l42-15v30Z" fill="#f4d9b0"/><path d="M-86-16H150v32H-86Z" fill="#2f9c79"/><path d="M150-16h40q14 16 0 32h-40Z" fill="#e7b23c"/><path d="M-60-5H140" stroke="#8fd9bd" stroke-width="5"/></g>'
    return out

def pool():
    out = f'<path d="M150 455H1050L1240 830H-40Z" fill="#7a4521" stroke="{INK}" stroke-width="10" stroke-linejoin="round"/><path d="M196 484H1004L1152 830H48Z" fill="#1f8465" stroke="{INK}" stroke-width="7"/><path d="M216 498H984L1100 775H100Z" fill="#2a9873" opacity=".65"/>'
    for x, y, r in ((200, 486, 25), (600, 476, 22), (1000, 486, 25)): out += f'<ellipse cx="{x}" cy="{y}" rx="{r*1.35}" ry="{r*.62}" fill="#0d0a09" stroke="{INK}" stroke-width="6"/>'
    def ball(x, y, r, col, num=None, stripe=False):
        i = f'b{x}{y}'; face = f'<circle cx="{x}" cy="{y}" r="{r}" fill="{"#fffdf4" if stripe or num is None else col}"/>'
        if stripe: face += f'<clipPath id="{i}"><circle cx="{x}" cy="{y}" r="{r}"/></clipPath><rect x="{x-r}" y="{y-r*.56}" width="{2*r}" height="{r*1.12}" fill="{col}" clip-path="url(#{i})"/>'
        if num: face += f'<circle cx="{x}" cy="{y}" r="{r*.47}" fill="#fffdf4"/><text x="{x}" y="{y+r*.24}" font-family="Arial" font-weight="700" font-size="{r*.66}" text-anchor="middle" fill="{INK}">{num}</text>'
        return f'<ellipse cx="{x+r*.2}" cy="{y+r*.86}" rx="{r*1.05}" ry="{r*.36}" fill="#0b3d2e" opacity=".55"/>{face}<path d="M{x-r*.62} {y-r*.32}a{r*.72} {r*.72} 0 0 1 {r*.5} {-r*.42}" stroke="#fff" stroke-width="{r*.16}" stroke-linecap="round" fill="none"/><circle cx="{x}" cy="{y}" r="{r}" fill="none" stroke="{INK}" stroke-width="6"/>'
    for b in ((420, 535, 31, '#f2b91d', 1), (820, 530, 31, '#2456b8', 10, True), (300, 600, 37, '#d5352c', 3), (930, 605, 37, '#ee7b22', 13, True), (560, 590, 36, '#1c8a55', 14, True), (770, 660, 45, '#1b1b1d', 8), (1010, 715, 48, '#6b3fa0', 4), (440, 690, 49, '#fff')): out += ball(*b)
    return out + f'<g transform="translate(378 722) rotate(152)" stroke="{INK}" stroke-width="7" stroke-linejoin="round"><path d="M0-8h14v16H0Z" fill="#6fb7d6"/><path d="M14-8h26v18H14Z" fill="#fff5df"/><path d="M40-9L330-15v32L40 10Z" fill="#e0ad62"/><path d="M330-15L560-20v44L330 17Z" fill="#5a2f14"/></g>'

for game, art in {'katakuti': scene(TABLE + book() + tea(170, 610, 1.15), 0, 385, -205, 620), 'pool': scene(pool(), 2, 400, -175, 560)}.items():
    svg, big = os.path.join(TMP, game + '.svg'), os.path.join(TMP, game + '.big.png'); open(svg, 'w').write(art)
    subprocess.run(['sips', '-s', 'format', 'png', svg, '--out', big], check=True, stdout=subprocess.DEVNULL)
    for name, w, h, q in (('cover-art', 1200, 800, 84), ('cover-tile', 600, 400, 82)): subprocess.run(['cwebp', '-quiet', '-q', str(q), '-resize', str(w), str(h), big, '-o', f'www/assets/{game}/{name}.webp'], check=True)
    print(game, big)
