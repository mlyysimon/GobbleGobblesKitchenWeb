"""
statediagram.py: a tiny UML state-diagram renderer for the Gobble Gobbles' Kitchen report.

Each diagram is described in diagrams.py as plain Python data (states, regions, transitions with
hand-placed routes and labels). This module turns that description into a standalone SVG.
Hand placement keeps labels clear of lines and boxes; check() reports any overlaps it finds.

Text is measured with Liberation Sans (metric-compatible with Arial) so boxes fit the rendered text.
"""
from PIL import ImageFont
import html, math, os

FONT_DIR = '/usr/share/fonts/truetype/liberation/'
_FONTS = {}

def font(size, bold=False, italic=False):
    key = (size, bold, italic)
    if key not in _FONTS:
        name = 'LiberationSans-' + ('BoldItalic' if bold and italic else 'Bold' if bold else 'Italic' if italic else 'Regular') + '.ttf'
        _FONTS[key] = ImageFont.truetype(os.path.join(FONT_DIR, name), size)
    return _FONTS[key]

def tw(text, size, bold=False, italic=False):
    return font(size, bold, italic).getlength(text)

# ---------------------------------------------------------------- palette
BG = '#FFFCF6'; INK = '#3F271C'; LINE = '#603D2C'; ACT = '#9A5228'; NOTE = '#87644F'
FILL = {'state': '#EEF3E8', 'idle': '#F4E9DA', 'reset': '#FCE3D6', 'yellow': '#FBE9C2', 'green': '#DCEBCF', 'red': '#F6D2C4'}
FONT_FAMILY = "Arial, 'Liberation Sans', Helvetica, sans-serif"

TITLE = 15; BODY = 12.5; LBL = 13; LBL_ACT = 12.5; LINE_H = 16.5


class Diagram:
    def __init__(self, width, height, title):
        self.W, self.H, self.title = width, height, title
        self.states, self.regions, self.edges, self.labels, self.extras = {}, {}, [], [], []
        self.boxes = []  # (kind, id, x0, y0, x1, y1) for overlap checks

    # -------------------------------------------------------- states
    def state(self, sid, cx, cy, kind='state', items=(), w=None, entry=None):
        """items: list of (trigger, action) internal transitions shown under a divider."""
        rows = []
        if entry:
            rows.append(('entry', entry))
        rows += list(items)
        lines = _expand(rows)
        tw_title = tw(sid, TITLE, bold=True)
        widths = [tw_title] + [_linew(t, a) for t, a in lines]
        width = w or max(widths) + 36
        height = 40 + (len(lines) * LINE_H + 12 if lines else 0)
        s = dict(id=sid, cx=cx, cy=cy, w=width, h=height, kind=kind, lines=lines)
        s['x0'], s['y0'], s['x1'], s['y1'] = cx - width / 2, cy - height / 2, cx + width / 2, cy + height / 2
        self.states[sid] = s
        self.boxes.append(('state', sid, s['x0'], s['y0'], s['x1'], s['y1']))
        return s

    # -------------------------------------------------------- composite regions
    def region(self, rid, members, title, items=(), pad=22, pad_top=None, style='outer', extra=(0, 0, 0, 0), text_dx=0):
        """Draw a dashed composite region around member states/regions. extra = (left, top, right, bottom) growth."""
        objs = [self.states.get(m) or self.regions.get(m) for m in members]
        x0 = min(o['x0'] for o in objs) - pad - extra[0]
        x1 = max(o['x1'] for o in objs) + pad + extra[2]
        lines = _expand(items)
        top = pad_top if pad_top is not None else 34 + len(lines) * LINE_H + (8 if lines else 0)
        y0 = min(o['y0'] for o in objs) - top - extra[1]
        y1 = max(o['y1'] for o in objs) + pad + extra[3]
        r = dict(id=rid, x0=x0, y0=y0, x1=x1, y1=y1, title=title, lines=lines, style=style, text_dx=text_dx)
        r['cx'], r['cy'] = (x0 + x1) / 2, (y0 + y1) / 2
        self.regions[rid] = r
        return r

    # -------------------------------------------------------- anchors
    def anchor(self, ref, side, offset=0):
        o = self.states.get(ref) or self.regions.get(ref)
        if side == 'n': return (o['cx'] + offset, o['y0'])
        if side == 's': return (o['cx'] + offset, o['y1'])
        if side == 'e': return (o['x1'], o['cy'] + offset)
        if side == 'w': return (o['x0'], o['cy'] + offset)
        raise ValueError(side)

    # -------------------------------------------------------- transitions
    def edge(self, src, ssd, dst, dsd, via=(), soff=0, doff=0, dashed=False, label=None):
        """src/dst: state or region id, or an (x, y) point. via: list of waypoints; use ('x', v) / ('y', v)
        shorthands to make an orthogonal turn using the previous point's other coordinate."""
        p0 = src if isinstance(src, tuple) else self.anchor(src, ssd, soff)
        p1 = dst if isinstance(dst, tuple) else self.anchor(dst, dsd, doff)
        pts = [p0]
        for v in via:
            if v[0] == 'x': pts.append((v[1], pts[-1][1]))
            elif v[0] == 'y': pts.append((pts[-1][0], v[1]))
            else: pts.append(v)
        # final orthogonal alignment toward the destination side
        last = pts[-1]
        if len(pts) > 1 or True:
            if dsd in ('n', 's') and last[0] != p1[0] and len(pts) > 1:
                pts.append((p1[0], last[1]))
            elif dsd in ('e', 'w') and last[1] != p1[1] and len(pts) > 1:
                pts.append((last[0], p1[1]))
        pts.append(p1)
        e = dict(pts=pts, dashed=dashed)
        self.edges.append(e)
        if label:
            self.label(*label)
        return e

    def label(self, x, y, trigger, actions=(), note=None, anchor='start'):
        """Transition label. trigger: 'EVENT [guard]'. actions: lines; first gets '/ '."""
        lines = []
        if trigger:
            lines.append(('trig', trigger))
        if note:
            lines.append(('note', note))
        for i, a in enumerate(actions):
            lines.append(('act', ('/ ' if i == 0 else '   ') + a))
        widths = [tw(t, LBL if k == 'trig' else LBL_ACT, bold=(k == 'trig'), italic=(k == 'note')) for k, t in lines]
        w = max(widths) if widths else 0
        h = len(lines) * LINE_H
        x0 = x if anchor == 'start' else x - w / 2 if anchor == 'middle' else x - w
        self.labels.append(dict(x0=x0, y0=y, w=w, h=h, lines=lines))
        self.boxes.append(('label', trigger, x0 - 6, y - 3, x0 + w + 6, y + h + 3))

    # -------------------------------------------------------- extras
    def initial(self, x, y, dst, side='n', doff=0, via=()):
        self.extras.append(('dot', x, y))
        self.edge((x, y + (7 if side == 'n' else 0)) if side == 'n' else (x + 7, y), None, dst, side, via=via, doff=doff)

    def note(self, x, y, lines, w=None, title=None):
        rows = ([('b', title)] if title else []) + [('t', l) for l in lines]
        width = w or max(tw(t, BODY, bold=(k == 'b')) for k, t in rows) + 26
        h = len(rows) * LINE_H + 16
        self.extras.append(('note', x, y, width, h, rows))
        self.boxes.append(('note', title or lines[0], x, y, x + width, y + h))

    def table(self, x, y, title, rows, w=None):
        width = w or max([tw(title, BODY, bold=True)] + [tw(a, BODY) + tw(b, BODY, bold=True) + 30 for a, b in rows]) + 24
        h = (len(rows) + 1) * (LINE_H + 4) + 12
        self.extras.append(('table', x, y, width, h, title, rows))
        self.boxes.append(('table', title, x, y, x + width, y + h))

    # -------------------------------------------------------- checks
    def check(self):
        """Report label/box overlaps and edges that cross labels or states they don't touch."""
        problems = []
        B = self.boxes
        for i in range(len(B)):
            for j in range(i + 1, len(B)):
                a, b = B[i], B[j]
                if a[2] < b[4] and b[2] < a[4] and a[3] < b[5] and b[3] < a[5]:
                    problems.append(f'overlap: {a[0]} "{a[1]}" x {b[0]} "{b[1]}"')
        for e in self.edges:
            for k in range(len(e['pts']) - 1):
                (x1, y1), (x2, y2) = e['pts'][k], e['pts'][k + 1]
                for kind, name, bx0, by0, bx1, by1 in B:
                    if kind == 'state':
                        # ignore the states the edge starts or ends on
                        if any(abs(px - bx0) < 1 or abs(px - bx1) < 1 or abs(py - by0) < 1 or abs(py - by1) < 1
                               for px, py in (e['pts'][0], e['pts'][-1]) if bx0 - 1 <= px <= bx1 + 1 and by0 - 1 <= py <= by1 + 1):
                            continue
                    if _seg_rect(x1, y1, x2, y2, bx0, by0, bx1, by1):
                        problems.append(f'edge crosses {kind} "{name}" at segment {e["pts"][k]}->{e["pts"][k+1]}')
        for r in self.regions.values():
            for kind, name, x0, y0, x1, y1 in B:
                if kind == 'state':
                    continue
                inside_x = x0 < r['x1'] and x1 > r['x0']; inside_y = y0 < r['y1'] and y1 > r['y0']
                straddle = (inside_y and (x0 < r['x0'] < x1 or x0 < r['x1'] < x1)) or (inside_x and (y0 < r['y0'] < y1 or y0 < r['y1'] < y1))
                if straddle:
                    problems.append(f'{kind} "{name}" crosses region border "{r["title"]}"')
        for r in self.regions.values():
            if r['lines']:
                tx0 = r['x0'] + 14 + r['text_dx']; tx1 = tx0 + max(_linew(t, a) for t, a in r['lines'])
                ty0 = r['y0'] + 22 + 4; ty1 = ty0 + LINE_H * len(r['lines'])
                for e in self.edges:
                    for k in range(len(e['pts']) - 1):
                        (x1, y1), (x2, y2) = e['pts'][k], e['pts'][k + 1]
                        if _seg_rect(x1, y1, x2, y2, tx0, ty0, tx1, ty1):
                            problems.append(f'edge crosses region text of "{r["title"]}"')
            need = max([tw(r['title'], 13.5, bold=True)] + [_linew(t, a) + r['text_dx'] for t, a in r['lines']]) + 28
            if need > r['x1'] - r['x0']:
                problems.append(f'region "{r["title"]}" text wider than region ({need:.0f} > {r["x1"]-r["x0"]:.0f})')
            # region text block must not run into member states
            ytext = r['y0'] + 22 + LINE_H * len(r['lines']) + 4
            for kind, name, x0, y0, x1, y1 in B:
                if kind == 'state' and x0 < r['x1'] and x1 > r['x0'] and y0 < ytext and y1 > r['y0']:
                    problems.append(f'region "{r["title"]}" text touches state "{name}"')
        for kind, name, x0, y0, x1, y1 in B:
            if x0 < 0 or y0 < 0 or x1 > self.W or y1 > self.H:
                problems.append(f'out of canvas: {kind} "{name}" ({x0:.0f},{y0:.0f},{x1:.0f},{y1:.0f})')
        return problems

    # -------------------------------------------------------- SVG output
    def svg(self):
        o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {self.W} {self.H}" width="{self.W}" height="{self.H}" role="img" aria-label="{html.escape(self.title)}" font-family="{FONT_FAMILY}">',
             f'<title>{html.escape(self.title)}</title>',
             '<defs><marker id="arr" viewBox="0 0 10 10" refX="9.5" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse" markerUnits="userSpaceOnUse">'
             f'<path d="M0,0.8 L10,5 L0,9.2 Z" fill="{LINE}"/></marker></defs>',
             f'<rect width="{self.W}" height="{self.H}" fill="{BG}"/>']
        # regions (outer first)
        for r in sorted(self.regions.values(), key=lambda r: -(r['x1'] - r['x0']) * (r['y1'] - r['y0'])):
            outer = r['style'] == 'outer'
            o.append(f'<rect x="{r["x0"]:.1f}" y="{r["y0"]:.1f}" width="{r["x1"]-r["x0"]:.1f}" height="{r["y1"]-r["y0"]:.1f}" rx="16" '
                     f'fill="{"#FFF7E9" if outer else "#FBF0E0"}" stroke="{"#BD6D3E" if outer else "#C9A88A"}" stroke-width="1.5" {"stroke-dasharray=\"7 5\"" if outer else ""}/>')
            o.append(f'<text x="{r["x0"]+14:.1f}" y="{r["y0"]+22:.1f}" font-size="13.5" font-weight="700" fill="{INK}">{html.escape(r["title"])}</text>')
            y = r['y0'] + 22 + LINE_H + 2
            for trig, act in r['lines']:
                o.append(self._tl(r['x0'] + 14 + r['text_dx'], y, trig, act, BODY))
                y += LINE_H
        # edges
        for e in self.edges:
            o.append(f'<path d="{_rounded(e["pts"])}" fill="none" stroke="{LINE}" stroke-width="1.6" '
                     f'{"stroke-dasharray=\"6 4\"" if e["dashed"] else ""} marker-end="url(#arr)"/>')
        # states
        for s in self.states.values():
            o.append(f'<rect x="{s["x0"]:.1f}" y="{s["y0"]:.1f}" width="{s["w"]:.1f}" height="{s["h"]:.1f}" rx="13" fill="{FILL[s["kind"]]}" stroke="{LINE}" stroke-width="2"/>')
            o.append(f'<text x="{s["cx"]:.1f}" y="{s["y0"]+25:.1f}" text-anchor="middle" font-size="{TITLE}" font-weight="700" fill="{INK}">{html.escape(s["id"])}</text>')
            if s['lines']:
                yl = s['y0'] + 38
                o.append(f'<line x1="{s["x0"]:.1f}" y1="{yl:.1f}" x2="{s["x1"]:.1f}" y2="{yl:.1f}" stroke="{LINE}" stroke-width="1"/>')
                y = yl + 16
                for trig, act in s['lines']:
                    o.append(self._tl(s['x0'] + 14, y, trig, act, BODY))
                    y += LINE_H
        # extras
        for x in self.extras:
            if x[0] == 'dot':
                o.append(f'<circle cx="{x[1]}" cy="{x[2]}" r="8" fill="{INK}"/>')
            elif x[0] == 'note':
                _, nx, ny, w, h, rows = x
                o.append(f'<path d="M{nx},{ny} h{w-14} l14,14 v{h-14} h{-w} Z" fill="#FFFFFF" stroke="#C9A88A" stroke-width="1.3"/>'
                         f'<path d="M{nx+w-14},{ny} v14 h14" fill="none" stroke="#C9A88A" stroke-width="1.3"/>')
                y = ny + 21
                for k, t in rows:
                    o.append(f'<text x="{nx+13}" y="{y}" font-size="{BODY}" {"font-weight=\"700\"" if k=="b" else ""} fill="{INK}">{html.escape(t)}</text>')
                    y += LINE_H
            elif x[0] == 'table':
                _, tx, ty, w, h, title, rows = x
                o.append(f'<rect x="{tx}" y="{ty}" width="{w:.1f}" height="{h:.1f}" rx="8" fill="#FFFFFF" stroke="#C9A88A" stroke-width="1.3"/>')
                o.append(f'<text x="{tx+12}" y="{ty+22}" font-size="{BODY}" font-weight="700" fill="{INK}">{html.escape(title)}</text>')
                y = ty + 22
                for a, b in rows:
                    y += LINE_H + 4
                    o.append(f'<line x1="{tx+10}" y1="{y-14}" x2="{tx+w-10:.1f}" y2="{y-14}" stroke="#EADBC8"/>')
                    o.append(f'<text x="{tx+12}" y="{y}" font-size="{BODY}" fill="{INK}">{html.escape(a)}</text>')
                    o.append(f'<text x="{tx+w-12:.1f}" y="{y}" text-anchor="end" font-size="{BODY}" font-weight="700" fill="{ACT}">{html.escape(b)}</text>')
        # labels (on top, with a soft halo so they stay readable)
        for l in self.labels:
            cx, cy = l['x0'] + l['w'] / 2, l['y0'] + l['h'] / 2
            inside = [r for r in self.regions.values() if r['x0'] < cx < r['x1'] and r['y0'] < cy < r['y1']]
            halo = BG
            if inside:
                r = min(inside, key=lambda r: (r['x1'] - r['x0']) * (r['y1'] - r['y0']))
                halo = '#FFF7E9' if r['style'] == 'outer' else '#FBF0E0'
            o.append(f'<rect x="{l["x0"]-4:.1f}" y="{l["y0"]-2:.1f}" width="{l["w"]+8:.1f}" height="{l["h"]+4:.1f}" rx="4" fill="{halo}" fill-opacity="0.94"/>')
            y = l['y0'] + 12.5
            for k, t in l['lines']:
                if k == 'trig':
                    o.append(f'<text x="{l["x0"]:.1f}" y="{y:.1f}" font-size="{LBL}" font-weight="700" fill="{INK}">{html.escape(t)}</text>')
                elif k == 'note':
                    o.append(f'<text x="{l["x0"]:.1f}" y="{y:.1f}" font-size="{LBL_ACT}" font-style="italic" fill="{NOTE}">{html.escape(t)}</text>')
                else:
                    o.append(f'<text x="{l["x0"]:.1f}" y="{y:.1f}" font-size="{LBL_ACT}" fill="{ACT}" xml:space="preserve">{html.escape(t)}</text>')
                y += LINE_H
        o.append('</svg>')
        return '\n'.join(o)

    def _tl(self, x, y, trig, act, size):
        if act is None:
            return f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" font-weight="700" fill="{INK}">{html.escape(trig)}</text>'
        if trig is None:
            return f'<text x="{x+22:.1f}" y="{y:.1f}" font-size="{size}" fill="{ACT}">{html.escape(act)}</text>'
        tx = tw(trig + ' ', size, bold=True)
        return (f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}"><tspan fill="{INK}" font-weight="700">{html.escape(trig)}</tspan>'
                f'<tspan fill="{ACT}" x="{x + tx:.1f}">/ {html.escape(act)}</tspan></text>')


def _expand(rows):
    """(trigger, action) rows -> render lines. action may be a list; a list starting with '' puts the
    trigger on its own line and every action on following, indented lines."""
    lines = []
    for trig, act in rows:
        acts = list(act) if isinstance(act, (list, tuple)) else [act]
        if acts and acts[0] == '':
            lines.append((trig, None))
            lines.append((None, '/ ' + acts[1]))
            for a in acts[2:]:
                lines.append((None, '  ' + a))
        else:
            lines.append((trig, acts[0]))
            for a in acts[1:]:
                lines.append((None, a))
    return lines


def _linew(trig, act):
    if act is None:
        return tw(trig, BODY, bold=True)
    if trig is None:
        return 22 + tw(act, BODY)
    return tw(trig + ' / ', BODY, bold=True) + tw(act, BODY)


def _rounded(pts, r=12):
    if len(pts) < 3:
        return 'M' + ' L'.join(f'{x:.1f},{y:.1f}' for x, y in pts)
    d = [f'M{pts[0][0]:.1f},{pts[0][1]:.1f}']
    for i in range(1, len(pts) - 1):
        (x0, y0), (x1, y1), (x2, y2) = pts[i - 1], pts[i], pts[i + 1]
        l1 = math.hypot(x1 - x0, y1 - y0); l2 = math.hypot(x2 - x1, y2 - y1)
        rr = min(r, l1 / 2, l2 / 2)
        ax, ay = x1 - (x1 - x0) / l1 * rr, y1 - (y1 - y0) / l1 * rr
        bx, by = x1 + (x2 - x1) / l2 * rr, y1 + (y2 - y1) / l2 * rr
        d.append(f'L{ax:.1f},{ay:.1f} Q{x1:.1f},{y1:.1f} {bx:.1f},{by:.1f}')
    d.append(f'L{pts[-1][0]:.1f},{pts[-1][1]:.1f}')
    return ' '.join(d)


def _seg_rect(x1, y1, x2, y2, rx0, ry0, rx1, ry1):
    # axis-aligned segments only (our routes are orthogonal); shrink rect 1px to allow touching
    rx0 += 1; ry0 += 1; rx1 -= 1; ry1 -= 1
    if x1 == x2:
        return rx0 < x1 < rx1 and min(y1, y2) < ry1 and max(y1, y2) > ry0
    if y1 == y2:
        return ry0 < y1 < ry1 and min(x1, x2) < rx1 and max(x1, x2) > rx0
    # diagonal: sample
    for t in [i / 40 for i in range(41)]:
        x, y = x1 + (x2 - x1) * t, y1 + (y2 - y1) * t
        if rx0 < x < rx1 and ry0 < y < ry1:
            return True
    return False
