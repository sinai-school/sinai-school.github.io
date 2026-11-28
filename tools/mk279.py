"""v279: يبني قالبي «استمارة الفاحصين والمدققين للدراسة الإعدادية» 2026-2027 (العلمي tpl/f_exs7.html والأدبي tpl/f_exa7.html)
طبق الأصل من صور الورقتين الرسميتين (أعمدة وترتيب ونصوص وألوان). شغّله: python3 tools/mk279.py"""
Z = '​'
SC = '#444'  # لون خطوط الأشرطة (اللفائف)


def scroll(w, h, flip=False):
    """إطار لفيفة: جسم + لفّة عمودية على جانب + لفّة صغيرة بالزاوية المقابلة."""
    s = f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}pt" height="{h}pt" viewBox="0 0 {w} {h}" style="position:absolute;inset:0;overflow:visible">'
    g = f'<g fill="#fff" stroke="{SC}" stroke-width=".9"' + (f' transform="translate({w} 0) scale(-1 1)"' if flip else '') + '>'
    # الجسم
    g += f'<path d="M14 5 H{w-6} V{h-8} H14 Z"/>'
    # الحافة السفلية المزدوجة (سماكة الورقة)
    g += f'<path d="M14 {h-8} V{h-4} H{w-10} V{h-8}" fill="none"/>'
    # اللفّة العمودية يمين الجسم
    g += f'<path d="M{w-6} 5 Q{w-1} 5 {w-1} 10 V{h-8} Q{w-1} {h-3} {w-6} {h-3} Q{w-11} {h-3} {w-11} {h-8}" />'
    g += f'<circle cx="{w-6}" cy="8" r="3.2"/><circle cx="{w-6}" cy="8" r="1.2"/>'
    # اللفّة الصغيرة يسار الأسفل والأعلى
    g += f'<path d="M14 5 Q8 5 8 10 V{h-7} Q8 {h-2} 13 {h-2}" fill="none"/>'
    g += f'<circle cx="13" cy="{h-6}" r="3"/><circle cx="13" cy="{h-6}" r="1.1"/>'
    g += f'<circle cx="11" cy="7" r="2.6"/>'
    g += '</g></svg>'
    return s + g


def banner(w, h, tail):
    """شريط العنوان (العلمي): مستطيل بلفّتين صغيرتين + ذيلان مثلّثان على الجانبين."""
    W = w + 2 * tail
    s = f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}pt" height="{h+14}pt" viewBox="0 0 {W} {h+14}" style="position:absolute;left:0;top:0;overflow:visible">'
    g = f'<g fill="#fff" stroke="{SC}" stroke-width=".9">'
    y0, y1 = 12, h + 10
    # الذيل الأيسر
    g += f'<path d="M{tail+6} {y0} L2 {y0} L{tail*0.42} {(y0+y1)/2} L2 {y1} L{tail+6} {y1} Z"/>'
    g += f'<path d="M14 {y0+4} L{tail*0.42+5} {(y0+y1)/2} L14 {y1-4}" fill="none"/>'
    # الذيل الأيمن
    g += f'<path d="M{W-tail-6} {y0} L{W-2} {y0} L{W-tail*0.42} {(y0+y1)/2} L{W-2} {y1} L{W-tail-6} {y1} Z"/>'
    g += f'<path d="M{W-14} {y0+4} L{W-tail*0.42-5} {(y0+y1)/2} L{W-14} {y1-4}" fill="none"/>'
    # الجسم
    g += f'<path d="M{tail} 3 H{W-tail} V{h+3} H{tail} Z"/>'
    g += f'<path d="M{tail+3} 6 H{W-tail-3} V{h} H{tail+3} Z" fill="none"/>'
    g += f'<circle cx="{tail}" cy="3" r="2.6"/><circle cx="{W-tail}" cy="3" r="2.6"/>'
    g += f'<circle cx="{tail}" cy="{h+3}" r="2.2"/><circle cx="{W-tail}" cy="{h+3}" r="2.2"/>'
    g += '</g></svg>'
    return s + g


def P(txt, st='', cls=''):
    return f'<div class="p{(" "+cls) if cls else ""}" dir="rtl"{(" style=\"%s\"" % st) if st else ""}><span>{txt or Z}</span></div>'


def td(inner, st='', rs=1, cs=1, cls=''):
    a = (f' rowspan="{rs}"' if rs > 1 else '') + (f' colspan="{cs}"' if cs > 1 else '')
    return f'<td{a}{(" class=\"%s\"" % cls) if cls else ""} style="{st}">{inner}</td>'


def V(txt, fs):  # نص عمودي (يُقرأ من الأسفل للأعلى)
    return f'<div class="vtu">{P(txt, f"text-align:center;font-size:{fs}pt;line-height:1.15")}</div>'


def H(txt, fs, b=True):
    return P(txt, f'text-align:center;font-size:{fs}pt;line-height:1.15;' + ('font-weight:700' if b else ''))


def page(body, m='14,12,8,12,0,0'):
    return f'<section class="dxs" data-w="841.9" data-h="595.3" data-m="{m}" data-pb="" dir="rtl"><div class="dxb">{body}</div></section>'


B = 'border:.9pt solid #000;vertical-align:middle;padding:1pt 2pt'
BH = 'border:.9pt solid #000;vertical-align:middle;padding:0'
CSS = """<style>
.dxw .ex7h{display:flex;align-items:flex-start;justify-content:space-between;width:812pt;margin-inline:auto}
.dxw .ex7h .bx{position:relative;flex:0 0 auto}
.dxw .ex7h .in{position:absolute;inset:0;padding:7pt 22pt 6pt 14pt;display:flex;flex-direction:column;justify-content:center;gap:2pt;overflow:hidden}
.dxw .ex7h .in .p{text-align:right;font-size:10.5pt;font-weight:700;line-height:1.3;white-space:nowrap;min-height:0}
.dxw .ex7h .in .p.w{white-space:normal}
.dxw .ex7h .md{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;padding:0 4pt}
.dxw .ex7h .ln7{width:100%;display:flex;align-items:center;justify-content:center;overflow:hidden}
.dxw .ex7h .ln7 .p{text-align:center;font-weight:700;white-space:nowrap;min-height:0;line-height:1.2}
.dxw .ex7 td .p{min-height:0}
.dxw .ex7 .c7{display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;width:100%;padding:1pt 1.5pt}
.dxw .ex7 .c7 .p{white-space:normal;line-height:1.15}
.dxw .ex7 .c7 .vtu{height:100%;max-height:none;margin:0 auto}
.dxw .ex7 tr.d td .p{text-align:center;font-size:10.5pt;line-height:1.1;font-weight:700}
.dxw .ex7 tr.d td.nm .p{text-align:right;font-size:11pt;padding-inline-start:2pt}
.dxw .ex7n .p{min-height:0}
</style>"""


def C(inner, h):
    """محتوى خانة رأس الجدول بارتفاع محدد (حتى يلتف النص ويصغر داخلها — data-fit)."""
    return f'<div class="c7" data-fit="1" style="height:{h}pt">{inner}</div>'


def box(w, h, flip, inner, pad=None, gap=None, mt=0):
    st = (f'padding:{pad};' if pad else '') + (f'gap:{gap};' if gap else '')
    return (f'<div class="bx" style="width:{w}pt;height:{h}pt;margin-top:{mt}pt">' + scroll(w, h, flip)
            + f'<div class="in" data-fit="1"{(" style=\"%s\"" % st) if st else ""}>{inner}</div></div>')


def line(txt, fs, h, mt=0):
    return f'<div class="ln7" data-fit="1" style="height:{h}pt;margin-top:{mt}pt"><div class="p" dir="rtl" style="font-size:{fs}pt"><span>{txt}</span></div></div>'


def header_s():
    RW, LW = 268, 188
    MW = 812 - RW - LW            # عرض الوسط
    h = '<div class="ex7h" style="height:84pt">'
    h += box(RW, 62, False,
             '<div class="p" dir="rtl">المديرية العامة للتربية في محافظة بغداد: <span data-f="dir"></span></div>'
             '<div class="p" dir="rtl">اسم المدرسة: <span data-f="sch"></span></div>'
             '<div class="p" dir="rtl">رمز المدرسة: <span data-f="code"></span></div>', mt=2)
    # الوسط: شريط العنوان ثم العام ثم الفرع
    tl = 28; bw = MW - 2 * tl - 10; bh = 27
    h += '<div class="md">'
    h += f'<div style="position:relative;width:{bw + 2 * tl}pt;height:{bh + 13}pt">' + banner(bw, bh, tl)
    h += f'<div class="ln7" data-fit="1" style="position:absolute;left:{tl + 5}pt;width:{bw - 10}pt;top:4pt;height:{bh - 2}pt"><div class="p" dir="rtl" style="font-size:15pt"><span>استمارة الفاحصين والمدققين للدراسة الإعدادية</span></div></div></div>'
    h += line('للعام الدراسي ٢٠٢٦‏/‏٢٠٢٧', 12, 17)
    h += line('الفرع العلمي', 17, 26)
    h += '</div>'
    h += box(LW, 60, True,
             '<div class="p w" dir="rtl">موقع المدرسة : <span data-f="loc"></span></div>'
             '<div class="p" dir="rtl">موبايل مدير المدرسة : <span data-f="mob"></span></div>', pad='7pt 20pt 6pt 22pt', gap='3pt', mt=4)
    h += '</div>'
    return h


def table_s(rows=10):
    # عرض الأعمدة (بالنقطة) حسب الصورة — من اليمين
    cw = [146, 43, 58, 43, 43, 28, 28, 66, 50, 51, 58, 45, 50, 55, 50]
    k = 812 / sum(cw); cw = [round(x * k, 1) for x in cw]
    cg = '<colgroup>' + ''.join(f'<col style="width:{x}pt">' for x in cw) + '</colgroup>'
    R = [38, 18, 58]; T = sum(R); r12 = R[0] + R[1]
    r1 = ''.join([
        td(C(H('اسم المدرس الثلاثي', 13) + H('يسجل جميع مدرسي الصف', 11, False) + H('السادس والخامس', 11, False), T), BH, rs=3),
        td(C(H('الجنس', 11), T), BH, rs=3),
        td(C(H('الاختصاص', 11) + H('الدقيق', 11), T), BH, rs=3),
        td(C(H('المواليد', 11), T), BH, rs=3),
        td(C(V('عدد سنوات الخدمة يكتب العدد', 10), T), BH, rs=3),
        td(C(H('نوع', 11) + H('التعيين', 11), r12), BH, rs=2, cs=2),
        td(C(H('عنوان', 11) + H('السكن', 11) + H('اسم المنطقة', 10.5, False) + H('أو الحي', 10.5, False), T), BH, rs=3),
        td(C(V('المواد التي يدرسها في الصف الخامس', 10), T), BH, rs=3),
        td(C(V('المواد التي يدرسها في الصف السادس', 10), T), BH, rs=3),
        td(C(V('كم مرة شارك بفحص الإعدادي يكتب عدد المرات', 10), T), BH, rs=3),
        td(C(H('توقيع', 11) + H('المدرس', 11), T), BH, rs=3),
        td(C(H('رأي مدير', 10.5) + H('المدرسة', 10.5), R[0]), BH),
        td(C(H('رأي', 10) + H('الاختصاصي', 10) + H('التربوي', 10), R[0]), BH),
        td(C(f'<div class="vtu">{P("الملاحظات", "text-align:center;font-size:14pt;font-weight:700")}</div>', T), BH, rs=3),
    ])
    q = H('هل يصلح', 10.5, False) + H('أن يكون', 10.5, False) + H('فاحصا', 10.5, False)
    r2 = td(C(q, R[1] + R[2]), BH, rs=2) + td(C(q, R[1] + R[2]), BH, rs=2)
    r3 = td(C(V('دائم', 12), R[2]), BH) + td(C(V('عقد', 12), R[2]), BH)
    t = f'<table class="t ex7" dir="rtl" style="border-collapse:collapse;table-layout:fixed;width:812pt;margin-inline:auto;border:1.4pt solid #000">{cg}'
    t += ''.join(f'<tr class="th" style="height:{h}pt" data-h="{h}">{r}</tr>' for h, r in zip(R, (r1, r2, r3)))
    row = ''.join(td(P(''), B, cls='nm' if i == 0 else '') for i in range(15))
    t += ''.join(f'<tr class="d" style="height:25pt" data-h="25">{row}</tr>' for _ in range(rows))
    return t + '</table>'


def notes_s():
    st = 'font-size:11pt;font-weight:700;line-height:1.5;text-align:justify;text-align-last:right'
    n = '<div class="ex7n" style="border:1.6pt solid #000;margin:5pt 2pt 0;padding:3pt 6pt">'
    n += (f'<div class="p" dir="rtl" style="{st}"><span style="font-size:15pt">١ - </span><span style="font-size:13pt;text-decoration:underline">ملاحظات مهمة جدا</span>'
          '<span>  ١- تهمل الاستمارة التي لم توقع من الاختصاصي الإداري أو المتابع .  ٢- يرفق مع الاستمارة آخر جدول لتوزيع الحصص (لكل الكادر التدريسي) موقع من الاختصاصي الإداري أو المتابع  ٣ - لا يجوز تسجيل الفاحص في اكثر من استمارة خاصة بالفرعين العلمي والادبي فيما يخص المواد الدراسية(التربية الاسلامية واللغة العربية واللغة الإنكليزية) بل يسجل اسمه في فرع واحد فقط وحسب رغبته   ٤- ملئ كافة المعلومات في أعلى الصفحة     ٥- يحال إلى التحقيق كل من يزود مركز الفحص بمعلومات خاطئة أو غير دقيقة   ٦- تعاد الاستمارة في موعد أقصاه ٢٧‏/‏١٢‏/‏٢٠٢٦ * </span>'
          '<span style="font-size:11.5pt">٧ - ابلاغ مركز الفحص عن أي تغيير يحدث في الملاك ولغاية ١‏/‏٤‏/‏٢٠٢٧ .</span></div>')
    n += '</div>'
    # التواقيع
    s = '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin:4pt 4pt 0;font-weight:700">'
    s += '<div class="p" dir="rtl" style="font-size:11.5pt;font-weight:700;white-space:nowrap">اسم وتوقيع الاختصاصي الإداري أو المتابع</div>'
    s += '<div style="text-align:center"><div class="p" dir="rtl" style="text-align:center;font-size:11.5pt;font-weight:700;white-space:nowrap">(( يتحمل مدير المدرسة والاختصاصي الإداري أو المتابع صحة ودقة المعلومات ))</div>'
    s += '<div class="p" dir="rtl" style="text-align:center;font-size:11pt;font-weight:700;white-space:nowrap">تاريخ ملئ الاستمارة <span data-f="date">    /    / ٢٠</span></div></div>'
    s += '<div class="p" dir="rtl" style="font-size:11.5pt;font-weight:700;white-space:nowrap">اسم وتوقيع مدير المدرسة والختم</div></div>'
    return n + s


def header_a():
    RW, LW = 276, 188
    h = '<div class="ex7h" style="height:64pt">'
    h += box(RW, 58, False,
             '<div class="p" dir="rtl">المديرية العامة للتربية في محافظة : <span data-f="dir"></span></div>'
             '<div class="p" dir="rtl" style="display:flex;justify-content:space-between"><span>اسم المدرسة : <span data-f="sch"></span></span><span style="padding-inline-start:8pt">رمز المدرسة: <span data-f="code"></span></span></div>', gap='9pt')
    h += '<div class="md">'
    h += line('استمارة الفاحصين والمدققين للدراسة الإعدادية / الفرع الادبي', 13.5, 24, mt=4)
    h += line('للعام الدراسي ٢٠٢٦‏/‏٢٠٢٧', 15, 26, mt=2)
    h += '</div>'
    h += box(LW, 56, True,
             '<div class="p w" dir="rtl">موقع المدرسة : <span data-f="loc"></span></div>'
             '<div class="p" dir="rtl">موبايل مدير المدرسة : <span data-f="mob"></span></div>', pad='6pt 20pt 6pt 20pt', gap='2pt')
    h += '</div>'
    return h


BL = '#a9d6ef'   # أزرق رأس الجدول
YL = '#f3f5d8'   # أصفر خانات الأسماء


def table_a(rows=12):
    cw = [250, 93, 68, 67, 80, 70, 67, 70, 71, 69, 70, 87, 83, 88]
    k = 812 / sum(cw); cw = [round(x * k, 1) for x in cw]
    cg = '<colgroup>' + ''.join(f'<col style="width:{x}pt">' for x in cw) + '</colgroup>'
    b = BH + f';background:{BL}'
    R = [30, 20, 48]; T = sum(R)
    r1 = ''.join([
        td(C(H('اسم المدرس الثلاثي', 11.5, False), T), b, rs=3),
        td(C(H('الاختصاص', 11, False) + H('الدقيق', 11, False), T), b, rs=3),
        td(C(H('المواليد', 11, False), T), b, rs=3),
        td(C(V('عدد سنوات الخدمة يكتب العدد', 10), T), b, rs=3),
        td(C(H('عنوان', 10.5, False) + H('السكن', 10.5, False), R[0]), b),
        td(C(V('المواد التي يدرسها في الخامس العلمي', 9.5), T), b, rs=3),
        td(C(V('المواد التي يدرسها في الخامس الأدبي', 9.5), T), b, rs=3),
        td(C(V('المواد التي يدرسها في السادس العلمي', 9.5), T), b, rs=3),
        td(C(V('المواد التي يدرسها في السادس الأدبي', 9.5), T), b, rs=3),
        td(C(V('كم مرة شارك بالفحص يكتب عدد المرات', 9.5), T), b, rs=3),
        td(C(H('هل', 10, False) + H('يرغب', 10, False) + H('بالفحص', 10, False) + H('والتدقيق', 10, False) + H('تكتب', 10, False) + H('كلمة نعم', 10, False) + H('او كلا', 10, False), T), b, rs=3),
        td(C(H('توقيع', 11, False) + H('المدرس', 11, False), T), b, rs=3),
        td(C(H('رأي مدير', 11, False) + H('المدرسة', 11, False), R[0] + R[1]), b, rs=2),
        td(C(H('ملاك دائم ام', 10.5, False) + H('عقد', 10.5, False), T), b, rs=3),
    ])
    r2 = td(C(H('اسم', 10.5, False) + H('المنطقة', 10.5, False) + H('أو الحي', 10.5, False), R[1] + R[2]), b, rs=2)
    r3 = td(C(H('هل يصلح', 10.5, False) + H('أن يكون', 10.5, False) + H('فاحصا', 10.5, False), R[2]), b)
    t = f'<table class="t ex7" dir="rtl" style="border-collapse:collapse;table-layout:fixed;width:812pt;margin-inline:auto;border:1.2pt solid #000">{cg}'
    t += ''.join(f'<tr class="th" style="height:{h}pt" data-h="{h}">{r}</tr>' for h, r in zip(R, (r1, r2, r3)))
    row = ''.join(td(P(''), B + (f';background:{YL}' if i == 0 else ''), cls='nm' if i == 0 else '') for i in range(14))
    t += ''.join(f'<tr class="d" style="height:25pt" data-h="25">{row}</tr>' for _ in range(rows))
    return t + '</table>'


def foot_a():
    RD = '#c2185b'
    s = '<div style="margin:12pt 2pt 0;display:flex;justify-content:space-between;align-items:baseline">'
    s += f'<div class="p" dir="rtl" style="font-size:11pt;font-weight:700;white-space:nowrap">اسم وتوقيع المشرف الصديق الناقد <span>((</span> <span style="color:{RD}">يتحمل مدير المدرسة والمشرف الصديق الناقد صحة ودقة المعلومات</span> <span>))</span></div>'
    s += '<div class="p" dir="rtl" style="font-size:11pt;font-weight:700;white-space:nowrap;padding-inline-end:70pt">اسم وتوقيع مدير المدرسة والختم</div></div>'
    L = [(RD, 'يتم ادراج جميع مدرسي مرحلتي الخامس والسادس'),
         ('#000', 'يتم تسليم الاستمارة وجدول الحصص من قبل إدارة المدرسة الى المديرية العامة للتربية المعنية.'),
         (RD, 'يتحمل مدير المدرسة المسؤولية كاملة في حالة عدم ادراج اي مدرس مسجل ضمن جدول الحصص للخامس والسادس الاعدادي.'),
         ('#000', 'ابلاغ مركز الفحص عن اي تغيير يحدث في الملاك ولغاية ١‏/‏٤‏/‏٢٠٢٧ مرفقا بجدول توزيع الحصص الجديد.')]
    s += '<div style="margin:8pt 26pt 0 0">'
    for c, x in L:
        s += f'<div class="p" dir="rtl" style="font-size:10.5pt;font-weight:700;line-height:1.45;color:{c}"><span style="color:#777;font-size:9pt">●</span><span>   {x}</span></div>'
    s += '</div>'
    return s


if __name__ == '__main__':
    S = CSS + page(header_s() + table_s() + notes_s()) + '<script type="application/json" class="dximg">{}</script>'
    A = CSS + page(header_a() + table_a() + foot_a(), m='16,12,8,12,0,0') + '<script type="application/json" class="dximg">{}</script>'
    open('tpl/f_exs7g.html', 'w', encoding='utf-8').write(S)
    open('tpl/f_exa7g.html', 'w', encoding='utf-8').write(A)
    print('ok', len(S), len(A))
