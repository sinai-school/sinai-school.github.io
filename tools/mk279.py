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
CSS = '''<style>
.dxw .ex7h{position:relative;width:100%;}
.dxw .ex7h .bx{position:absolute}
.dxw .ex7h .bx .in{position:absolute;inset:0;padding:7pt 22pt 6pt 14pt;display:flex;flex-direction:column;justify-content:center;gap:1pt}
.dxw .ex7h .bx .in .p{text-align:right;font-size:10.5pt;font-weight:700;line-height:1.3;white-space:nowrap;min-height:0}
.dxw .ex7h .bx .in .p.w{white-space:normal}
.dxw .ex7h .bx .p b{font-weight:700}
.dxw .ex7 td .p{min-height:0}
.dxw .ex7 tr.d td .p{text-align:center;font-size:10.5pt;line-height:1.1;font-weight:700}
.dxw .ex7 tr.d td.nm .p{text-align:right;font-size:11pt;padding-inline-start:2pt}
.dxw .ex7n .p{min-height:0}
</style>'''


def header_s():
    # العلمي: صندوق يمين، شريط العنوان بالوسط، صندوق يسار
    h = '<div class="ex7h" style="height:80pt">'
    # يمين
    h += '<div class="bx" style="right:0;top:2pt;width:284pt;height:62pt">' + scroll(284, 62) + '<div class="in">'
    h += '<div class="p" dir="rtl">المديرية العامة للتربية في محافظة بغداد: <span data-f="dir"></span></div>'
    h += '<div class="p" dir="rtl">اسم المدرسة: <span data-f="sch"></span></div>'
    h += '<div class="p" dir="rtl">رمز المدرسة: <span data-f="code"></span></div></div></div>'
    # يسار
    h += '<div class="bx" style="left:0;top:4pt;width:190pt;height:60pt">' + scroll(190, 60, True) + '<div class="in" style="padding:7pt 20pt 6pt 22pt;gap:3pt">'
    h += '<div class="p w" dir="rtl">موقع المدرسة : <span data-f="loc"></span></div>'
    h += '<div class="p" dir="rtl">موبايل مدير المدرسة : <span data-f="mob"></span></div></div></div>'
    # الوسط
    bw, bh, tl = 262, 26, 34
    W = bw + 2 * tl
    h += f'<div class="bx" style="left:{190 + (812 - 190 - 284 - W) / 2}pt;top:0;width:{W}pt;height:40pt">' + banner(bw, bh, tl)
    h += f'<div style="position:absolute;left:{tl}pt;width:{bw}pt;top:3pt;height:{bh}pt;display:flex;align-items:center;justify-content:center">'
    h += '<div class="p" dir="rtl" style="text-align:center;font-size:15pt;font-weight:700;white-space:nowrap">استمارة الفاحصين والمدققين للدراسة الإعدادية</div></div></div>'
    h += '<div class="bx" style="left:190pt;right:284pt;top:41pt;text-align:center"><div class="p" dir="rtl" style="text-align:center;font-size:12pt;font-weight:700">للعام الدراسي ٢٠٢٦‏/‏٢٠٢٧</div></div>'
    h += '<div class="bx" style="left:190pt;right:284pt;top:57pt;text-align:center"><div class="p" dir="rtl" style="text-align:center;font-size:17pt;font-weight:700">الفرع العلمي</div></div>'
    h += '</div>'
    return h


def table_s(rows=10):
    # عرض الأعمدة (بالنقطة) حسب الصورة — من اليمين
    cw = [146, 43, 58, 43, 43, 28, 28, 66, 50, 51, 58, 45, 50, 55, 50]
    k = 812 / sum(cw); cw = [round(x * k, 1) for x in cw]
    cg = '<colgroup>' + ''.join(f'<col style="width:{x}pt">' for x in cw) + '</colgroup>'
    r1 = ''.join([
        td(H('اسم المدرس الثلاثي', 13) + H('يسجل جميع مدرسي الصف', 11, False) + H('السادس والخامس', 11, False), B, rs=3),
        td(H('الجنس', 11), B, rs=3),
        td(H('الاختصاص', 11) + H('الدقيق', 11), B, rs=3),
        td(H('المواليد', 11), B, rs=3),
        td(V('عدد سنوات الخدمة يكتب العدد', 10), B, rs=3),
        td(H('نوع', 11) + H('التعيين', 11), B, rs=2, cs=2),
        td(H('عنوان', 11) + H('السكن', 11) + H('اسم المنطقة', 10.5, False) + H('أو الحي', 10.5, False), B, rs=3),
        td(V('المواد التي يدرسها في الصف الخامس', 10), B, rs=3),
        td(V('المواد التي يدرسها في الصف السادس', 10), B, rs=3),
        td(V('كم مرة شارك بفحص الإعدادي يكتب عدد المرات', 10), B, rs=3),
        td(H('توقيع', 11) + H('المدرس', 11), B, rs=3),
        td(H('رأي مدير', 10.5) + H('المدرسة', 10.5), B),
        td(H('رأي', 10) + H('الاختصاصي', 10) + H('التربوي', 10), B),
        td(f'<div class="vtu">{P("الملاحظات", "text-align:center;font-size:14pt;font-weight:700")}</div>', B, rs=3),
    ])
    r2 = td(H('هل يصلح', 10.5, False) + H('أن يكون', 10.5, False) + H('فاحصا', 10.5, False), B, rs=2) + td(H('هل يصلح', 10.5, False) + H('أن يكون', 10.5, False) + H('فاحصا', 10.5, False), B, rs=2)
    r3 = td(V('دائم', 12), B) + td(V('عقد', 12), B)
    t = f'<table class="t ex7" dir="rtl" style="border-collapse:collapse;table-layout:fixed;width:812pt;margin-inline:auto;border:1.4pt solid #000">{cg}'
    t += f'<tr class="th" style="height:36pt" data-h="36">{r1}</tr><tr class="th" style="height:16pt" data-h="16">{r2}</tr><tr class="th" style="height:56pt" data-h="56">{r3}</tr>'
    row = ''.join(td(P(''), B, cls='nm' if i == 0 else '') for i in range(15))
    t += ''.join(f'<tr class="d" style="height:25.5pt" data-h="25.5">{row}</tr>' for _ in range(rows))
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
    h = '<div class="ex7h" style="height:62pt">'
    h += '<div class="bx" style="right:0;top:0;width:290pt;height:58pt">' + scroll(290, 58) + '<div class="in" style="gap:9pt">'
    h += '<div class="p" dir="rtl">المديرية العامة للتربية في محافظة : <span data-f="dir"></span></div>'
    h += '<div class="p" dir="rtl" style="display:flex;justify-content:space-between"><span>اسم المدرسة : <span data-f="sch"></span></span><span style="padding-inline-start:8pt">رمز المدرسة: <span data-f="code"></span></span></div></div></div>'
    h += '<div class="bx" style="left:0;top:0;width:192pt;height:56pt">' + scroll(192, 56, True) + '<div class="in" style="padding:6pt 20pt 6pt 20pt;gap:2pt">'
    h += '<div class="p w" dir="rtl">موقع المدرسة : <span data-f="loc"></span></div>'
    h += '<div class="p" dir="rtl">موبايل مدير المدرسة : <span data-f="mob"></span></div></div></div>'
    h += '<div class="bx" style="left:196pt;right:294pt;top:6pt"><div class="p" dir="rtl" style="text-align:center;font-size:13.5pt;font-weight:700;white-space:nowrap">استمارة الفاحصين والمدققين للدراسة الإعدادية / الفرع الادبي</div></div>'
    h += '<div class="bx" style="left:196pt;right:294pt;top:32pt"><div class="p" dir="rtl" style="text-align:center;font-size:15pt;font-weight:700">للعام الدراسي ٢٠٢٦‏/‏٢٠٢٧</div></div>'
    h += '</div>'
    return h


BL = '#a9d6ef'   # أزرق رأس الجدول
YL = '#f3f5d8'   # أصفر خانات الأسماء


def table_a(rows=12):
    cw = [250, 93, 68, 67, 80, 70, 67, 70, 71, 69, 70, 87, 83, 88]
    k = 812 / sum(cw); cw = [round(x * k, 1) for x in cw]
    cg = '<colgroup>' + ''.join(f'<col style="width:{x}pt">' for x in cw) + '</colgroup>'
    b = B + f';background:{BL}'
    r1 = ''.join([
        td(H('اسم المدرس الثلاثي', 11.5, False), b, rs=3),
        td(H('الاختصاص', 11, False) + H('الدقيق', 11, False), b, rs=3),
        td(H('المواليد', 11, False), b, rs=3),
        td(V('عدد سنوات الخدمة يكتب العدد', 10), b, rs=3),
        td(H('عنوان', 10.5, False) + H('السكن', 10.5, False), b),
        td(V('المواد التي يدرسها في الخامس العلمي', 9.5), b, rs=3),
        td(V('المواد التي يدرسها في الخامس الأدبي', 9.5), b, rs=3),
        td(V('المواد التي يدرسها في السادس العلمي', 9.5), b, rs=3),
        td(V('المواد التي يدرسها في السادس الأدبي', 9.5), b, rs=3),
        td(V('كم مرة شارك بالفحص يكتب عدد المرات', 9.5), b, rs=3),
        td(H('هل', 10, False) + H('يرغب', 10, False) + H('بالفحص', 10, False) + H('والتدقيق', 10, False) + H('تكتب', 10, False) + H('كلمة نعم', 10, False) + H('او كلا', 10, False), b, rs=3),
        td(H('توقيع', 11, False) + H('المدرس', 11, False), b, rs=3),
        td(H('رأي مدير', 11, False) + H('المدرسة', 11, False), b, rs=2),
        td(H('ملاك دائم ام', 10.5, False) + H('عقد', 10.5, False), b, rs=3),
    ])
    r2 = td(H('اسم', 10.5, False) + H('المنطقة', 10.5, False) + H('أو الحي', 10.5, False), b, rs=2)
    r3 = td(H('هل يصلح', 10.5, False) + H('أن يكون', 10.5, False) + H('فاحصا', 10.5, False), b)
    t = f'<table class="t ex7" dir="rtl" style="border-collapse:collapse;table-layout:fixed;width:812pt;margin-inline:auto;border:1.2pt solid #000">{cg}'
    t += f'<tr class="th" style="height:28pt" data-h="28">{r1}</tr><tr class="th" style="height:20pt" data-h="20">{r2}</tr><tr class="th" style="height:46pt" data-h="46">{r3}</tr>'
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
    open('tpl/f_exs7.html', 'w', encoding='utf-8').write(S)
    open('tpl/f_exa7.html', 'w', encoding='utf-8').write(A)
    print('ok', len(S), len(A))
