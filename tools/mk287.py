"""v287: يبني قالب «استمارة المعلومات الخاصة بتنظيم المراكز الامتحانية» 2026-2027 (tpl/f_mrk9.html)
طبق الأصل من ملف المستخدم (Word، ٤ صفحات بالعرض): معلومات المدرسة، ملاك المدرسة داخل قوة العمل، خارج قوة العمل،
المنسبون من مدارسكم إلى مدارس أخرى. القياسات من صور الصفحات (١٣٢٠ بكسل = ٨٤٢ نقطة) وعرض أعمدة الصفحة الأولى من الملف نفسه.
كل صفحة section.dxs بـ data-kind (i | in | out | mv) — التعبئة (src/v287-mrk.js) تنسخ الصفحة حسب العدد. شغّله: python3 tools/mk287.py"""
Z = '​'
K = 842 / 1320  # نقطة لكل بكسل بالصور
G1 = '#D6E3BC'  # أخضر رأس الجدول
G2 = '#EAF1DD'  # أخضر خانات «ت» و«خاص باللجنة الفرعية»
RED, BLU, GRN, ORG, BL2 = '#FF0000', '#1F497D', '#00B050', '#E36C0A', '#0070C0'


def P(txt, st='', cls=''):
    return f'<div class="p{(" " + cls) if cls else ""}" dir="rtl"{(" style=\"%s\"" % st) if st else ""}><span>{txt or Z}</span></div>'


def td(inner, st='', rs=1, cs=1, cls=''):
    a = (f' rowspan="{rs}"' if rs > 1 else '') + (f' colspan="{cs}"' if cs > 1 else '')
    return f'<td{a}{(" class=\"%s\"" % cls) if cls else ""} style="{st}">{inner}</td>'


def page(body, kind, m='0,27,0,19,0,0'):
    return f'<section class="dxs" data-kind="{kind}" data-w="841.9" data-h="595.3" data-m="{m}" data-pb="" dir="rtl"><div class="dxb">{body}</div></section>'


CSS = """<style>
.dxw .mk9{width:796pt;margin-inline:auto;position:relative}
.dxw .mk9 .p{min-height:0}
.dxw .mk9 .ab{position:absolute;white-space:nowrap}
.dxw .mk9 .ab .p{font-weight:700;line-height:1.15}
.dxw .mk9 .ln2>.p{flex:0 0 auto;white-space:nowrap}
.dxw .mk9 .v9{font-weight:700}
.dxw .m9t td{border:.75pt solid #000;vertical-align:middle;padding:0 1pt;overflow:hidden}
.dxw .m9t td .p{text-align:center;font-weight:700;line-height:1.12}
.dxw .m9t .c9{display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;width:100%}
.dxw .m9t .c9 .vtd{height:100%;max-height:none;margin:0 auto}
.dxw .m9t tr.d td .p{font-size:10pt;line-height:1.05;white-space:nowrap}
.dxw .m9t tr.d td.nm .p{text-align:right;padding-inline-start:2pt}
.dxw .m9t tr.d td.w .p{white-space:normal;line-height:1}
.dxw .m9t tr.d td.one .p{font-size:13pt}
.dxw .m9n{border:1pt solid #000;border-top:0;padding:2pt 6pt 0}
.dxw .m9n .p{font-size:13pt;font-weight:700;line-height:1.38;text-align:right}
.dxw .mk9i .ln .p{font-size:17pt;font-weight:700;line-height:1.2;text-align:right}
.dxw .m9i td{border:1pt solid #000;vertical-align:middle;padding:0 3pt}
.dxw .m9i td .p{font-weight:700;line-height:1.15;text-align:right}
.dxw .m9i td.c .p{text-align:center}
</style>"""


def ab(txt, right, top, fs=14, color='#000', extra=''):
    """نص بمكان ثابت: right = المسافة من حافة الجدول اليمنى (نقطة)."""
    return f'<div class="ab" style="right:{right:.1f}pt;top:{top:.1f}pt"><div class="p" dir="rtl" style="font-size:{fs}pt;color:{color}{extra}"><span>{txt}</span></div></div>'


def C(inner, h):
    return f'<div class="c9" data-fit="1" style="height:{h:.1f}pt">{inner}</div>'


def H(txt, fs, color='#000'):
    return P(txt, f'font-size:{fs}pt;color:{color}')


def VD(txt, fs):  # نص عمودي يُقرأ من الأعلى للأسفل
    return f'<div class="vtd">{P(txt, f"font-size:{fs}pt;line-height:1.1")}</div>'


# ---------------- الصفحة الأولى ----------------
def page_info():
    b = '<div class="mk9 mk9i" style="height:560pt">'
    b += f'<div class="ab" style="left:0;right:0;top:22pt;text-align:center"><div class="p" dir="rtl" style="text-align:center;font-size:18pt;font-weight:700;color:{RED}"><span>استمارة المعلومات الخاصة بتنظيم المراكز الامتحانية  للعام الدراسي ٢٠٢٦‏/‏٢٠٢٧</span></div></div>'
    L = [
        ('<span style="font-size:16.5pt">١-اسم المدرسة : </span><span class="v9" data-f="sch"></span>'),
        ('٢-عنوان المدرسة :   الحي/ <span class="v9" data-f="hay"></span>   / المحلة  <span class="v9" data-f="mah"></span>  /  الزقاق  <span class="v9" data-f="zq"></span>  /  رقم المبنى / <span class="v9" data-f="bld"></span>'),
        ('٣-اقرب نقطة دالة <span class="v9" data-f="near"></span>'),
        ('٤-عدد القاعات الدراسية  ( الصفوف )  /  <span class="v9" data-f="cls" style="display:inline-block;min-width:150pt"></span>  عدد القاعات الكبيرة / <span class="v9" data-f="big"></span>'),
        ('٥-عدد الرحلات الصالحة للاستعمال /  الفردية : ( <span class="v9" data-f="d1" style="display:inline-block;min-width:30pt;text-align:center"></span> / <span class="v9" data-f="d2" style="display:inline-block;min-width:30pt;text-align:center"></span> )  / المزدوجة :  ( <span class="v9" data-f="d3" style="display:inline-block;min-width:44pt;text-align:center"></span> )'),
        ('٦-المدارس المزدوجة معكم <span class="v9" data-f="dbl"></span>'),
    ]
    for i, x in enumerate(L):
        b += f'<div class="ab l9" data-fit="1" style="right:12pt;left:0;top:{64 + i * 21.2:.1f}pt;height:21pt;overflow:hidden"><div class="p" dir="rtl" style="font-size:15pt;font-weight:700;line-height:1.3;white-space:nowrap"><span>{x}</span></div></div>'
    b += f'<div class="ab l9" data-fit="1" style="right:4pt;left:0;top:199pt"><div class="p" dir="rtl" style="font-size:13.5pt;color:{ORG};white-space:nowrap"><span>ترشيح معاون يصلح مدير مركز امتحاني   ومدرس يصلح معاون مدير مركز امتحاني من ذوي الخبرة والنزاهة ويتحمل مدير المدرسة المسؤولية عن ذلك</span></div></div>'
    # الجدول (عرض الأعمدة من الملف: twips ÷ ٢٠)
    tw = [4253, 2309, 1440, 1170, 1260, 990, 1710, 1170, 1095]
    cw = [x / 20 for x in tw]
    W = sum(cw)
    cg = '<colgroup>' + ''.join(f'<col style="width:{x:.2f}pt">' for x in cw) + '</colgroup>'
    t = f'<table class="t m9i" dir="rtl" style="position:absolute;top:224pt;right:{(796 - W) / 2 + 3:.1f}pt;border-collapse:collapse;table-layout:fixed;width:{W:.2f}pt;border:1.2pt solid #000">{cg}'
    r1 = td(P('اسم المعاون / <span class="v9" data-f="asn"></span>', 'font-size:13pt'), '') + td(P('مدة الخدمة كمعاون / <span class="v9" data-f="asy"></span>', 'font-size:12pt'), '') + td(P('هل سبق تكليفه كمدير او معاون مركز امتحاني / <span class="v9" data-f="asq"></span>', 'font-size:12pt'), '', cs=7)
    r2 = td(P('اسم المدرس / <span class="v9" data-f="tcn"></span>', 'font-size:13pt'), '') + td(P('مدة الخدمة الوظيفية / <span class="v9" data-f="tcy"></span>', 'font-size:12pt'), '') + td(P('هل كلف ضمن اللجنة الامتحانية او التدقيقية في المدرسة / <span class="v9" data-f="tcq"></span>', 'font-size:12pt'), '', cs=7)
    t += f'<tr style="height:27pt">{r1}</tr><tr style="height:27pt">{r2}</tr>'
    rows = [('عدد طلاب الصف الثالث المتوسط', 14, RED, 'g3'), ('عدد طلاب السادس العلمي', 13, BLU, 'sci'), ('عدد طلاب الصف السادس الادبي', 13, GRN, 'lit')]
    for lab, fs, col, k in rows:
        c = ''
        c += td(f'<div class="p" dir="rtl" style="font-size:{fs}pt;color:{col};display:flex;justify-content:space-between;text-align:right;white-space:nowrap"><span>{lab}</span><span style="font-size:13pt;padding-inline-end:4pt">الذكور</span></div>', '')
        c += td(P('', 'font-size:13pt'), '', cls=f'c v-{k}-m')
        c += td(P('الاناث', f'font-size:12pt;color:{col}'), '', cls='c')
        c += td(P('', 'font-size:13pt'), '', cls=f'c v-{k}-f')
        c += td(P('المجموع', 'font-size:13pt'), '', cls='c')
        c += td(P('', 'font-size:13pt'), '', cls=f'c v-{k}-t')
        c += td(P('عدد الطلاب الذين يدرسون اللغات', 'font-size:12pt;text-align:center'), '', cls='c')
        c += td(P('الذكور', f'font-size:13pt;color:{col}') + P('الاناث', f'font-size:13pt;color:{col}'), '', cls='c')
        c += td(P('', 'font-size:13pt'), '', cls=f'c v-{k}-l')
        t += f'<tr style="height:52pt">{c}</tr>'
    t += '</table>'
    b += t
    b += ab('اسم وتوقيع المشرف الاداري', 20, 472, 14)
    b += ab('اسم وتوقيع مدير المدرسة وختم المدرسة:', 452, 472, 14)
    b += ab('رقم موبايل مدير المدرسة <span class="v9" data-f="mob"></span>', 456, 498, 16)
    b += '</div>'
    return page(b, 'i')


# ---------------- صفحات الملاك ----------------
def page_staff(kind):
    """kind: in (داخل قوة العمل، ١٤ سطراً)، out (خارج قوة العمل، ١٣)، mv (المنسبون، ١٣)."""
    if kind == 'in':
        T0, title, nrows = 38, '<span>استمارة  ملاك المدرسة   (( </span><span style="color:%s">  داخــل قــــوة العمـــل  </span><span> )</span>' % RED, 14
        L2 = [('اسم المدرسة : - <span class="v9" data-f="sch"></span>', 8), ('نوع دوامها : <span class="v9" data-f="shift"></span>', 279), ('جنسها / <span class="v9" data-f="gen"></span>', 445), ('عنوان المدرسة بغداد/ <span class="v9" data-f="addr"></span>', 540)]
        L3 = [('المدرسة المزدوجة معها  :  <span class="v9" data-f="dbl"></span>', 8), ('اقرب نقطة دالة (( <span class="v9" data-f="near"></span>', 276)]
        close3 = 665
        y2, y3, ytab = 50, 84, 103
    else:
        T0 = 52
        if kind == 'out':
            title = '<span>استمارة  ملاك المدرسة   ((  </span><span style="color:%s">خارج قــــوة العمـــل</span><span>  ))</span>' % RED
        else:
            title = '<span>استمارة  ملاك المدرسة   (  </span><span style="color:%s;font-size:16pt">المنسبون من مدارسكم الى مدارس اخرى</span><span>  )</span>' % RED
        nrows = 13
        L2 = [('اسم المدرسة : - <span class="v9" data-f="sch"></span>', 8), ('نوع دوامها : <span class="v9" data-f="shift"></span>', 222 if kind == 'out' else 200), ('جنسها / <span class="v9" data-f="gen"></span>', 336), ('عنوان المدرسة بغداد/ <span class="v9" data-f="addr"></span>', 433), ('عائديه البناية حكومية', 678)]
        L3 = [('المدرسة المزدوجة معها  :  <span class="v9" data-f="dbl"></span>', 8), ('اقرب نقطة دالة (( <span class="v9" data-f="near"></span>', 238)]
        close3 = 631
        y2, y3, ytab = 67, 99, 124
    b = f'<div class="mk9" style="height:{ytab + 115 + nrows * 19.1 + 100:.0f}pt">'
    b += f'<div class="ab" style="left:0;right:0;top:{T0 - 14}pt"><div class="p" dir="rtl" style="text-align:center;font-size:18pt;font-weight:700;padding-inline-start:110pt"><span>{title}</span></div></div>'
    # سطرا معلومات المدرسة: صف مرن بعرض الجدول (المسافات تتوزع حسب طول القيم — ما يتداخل نص بنص)
    fl = 'display:flex;justify-content:space-between;align-items:baseline;white-space:nowrap;gap:12pt'
    b += f'<div class="ab ln2" data-fit="1" style="right:8pt;left:{"60" if kind == "in" else "10"}pt;top:{y2}pt;{fl}">' + ''.join(f'<div class="p" dir="rtl" style="font-size:14pt;font-weight:700"><span>{x}</span></div>' for x, r in L2) + '</div>'
    b += f'<div class="ab ln2" data-fit="1" style="right:8pt;left:{140 if kind == "in" else 165}pt;top:{y3}pt;{fl}">' + ''.join(f'<div class="p" dir="rtl" style="font-size:14pt;font-weight:700"><span>{x}</span></div>' for x, r in L3) + '<div class="p" dir="rtl" style="font-size:14pt;font-weight:700"><span>))</span></div></div>'
    # الأعمدة من اليمين (بكسل الصور ← نقطة)
    last = ('المدرسة المنسب اليها', 'v') if kind == 'mv' else ('الملاحظات', 'h')
    px = [45, 231, 42, 42, 42, 33, 36, 42, 78, 96, 69, 69, 48, 57, 78, 129 if kind == 'mv' else 153, 111 if kind == 'mv' else 87]
    cw = [x * 796 / sum(px) for x in px]
    cg = '<colgroup>' + ''.join(f'<col style="width:{x:.2f}pt">' for x in cw) + '</colgroup>'
    R = [40, 75]; Tt = sum(R)
    hb = f'background:{G1}'
    r1 = ''.join([
        td(C(H('ت', 14), Tt), hb, rs=2),
        td(C(H('الاسم الرباعي', 14), Tt), hb, rs=2),
        td(C(H('خاص باللجنة الفرعية', 13), R[0]), hb, cs=6),
        td(C(H('التولد', 13), Tt), hb, rs=2),
        td(C(VD('الإختصاص الدقيق', 12), Tt), hb, rs=2),
        td(C(VD('هل يدرس صف منتهي', 12), Tt), hb, rs=2),
        td(C(VD('عدد سنوات الخدمة', 12), Tt), hb, rs=2),
        td(C(H('عنوان', 13) + H('السكن', 13), R[0]), hb, cs=2),
        td(C(VD('العقوبات ان وجدت', 13), Tt), hb, rs=2),
        td(C(H('رقم الموبايل', 13), Tt), hb, rs=2),
        td(C(VD(last[0], 13) if last[1] == 'v' else H(last[0], 12), Tt), hb, rs=2),
    ])
    r2 = ''.join(td(C('', R[1]), f'background:{G1 if i < 6 else G1}') for i in range(6)) + td(C(H('حي', 13), R[1]), hb) + td(C(H('محلة', 13), R[1]), hb)
    t = f'<table class="t m9t" dir="rtl" style="position:absolute;top:{ytab}pt;right:0;border-collapse:collapse;table-layout:fixed;width:796pt;border:1pt solid #000">{cg}'
    t += f'<tr class="th" style="height:{R[0]}pt">{r1}</tr><tr class="th" style="height:{R[1]}pt">{r2}</tr>'
    row = ''.join(td(P(''), (f'background:{G2}' if i in (0, 2, 3, 4, 5, 6, 7) else ''), cls='nm' if i == 1 else ('w' if i == 16 else '')) for i in range(17))
    t += ''.join(f'<tr class="d" style="height:19.1pt">{row}</tr>' for _ in range(nrows))
    t += '</table>'
    b += t
    # الملاحظات والتواقيع (إطار تحت الجدول)
    ny = ytab + Tt + nrows * 19.1
    n4 = (f'<span style="color:{BL2}">4- يكتب في حقل المدرسة المنسب اليها ( اسم المتوسطة او الثانوية او الاعدادية المنسب لها التدريسي ).</span>' if kind == 'mv'
          else '<span>4- يكتب في حقل الملاحظات من لديهم حالات مرضية وترفق التقارير الطبية .</span>')
    n = f'<div class="m9n" style="position:absolute;top:{ny:.1f}pt;right:0;width:796pt;height:{98 if kind == "in" else 97}pt;box-sizing:border-box">'
    n += (f'<div class="p" dir="rtl"><span style="color:{RED};text-decoration:underline">ملاحظة</span><span> : -  1- يكون كتابة الجرد طباعة على نفس الاستمارة حصرا وتسلم الى اللجنة الفرعية للامتحانات </span>'
          f'<span style="color:{RED};text-decoration:underline">ملاحظة</span><span>  ( </span><span style="color:{RED}">تملئ استمارة منفردة للمدرسين الذكور واخرى للإناث</span><span> )</span></div>')
    n += (f'<div class="p" dir="rtl" style="padding-inline-start:62pt"><span>2 - يكتب فى حقل العنوان الوظيفى ( مدير / معاون /  مدرس / محاضر ) ولا يدرج اسم ( </span>'
          f'<span style="color:{GRN}">المرشد/ موظف الخدمة / الحرفي / الكاتب / الحارس الليلي</span><span style="color:{BLU}"> )</span></div>')
    n += f'<div class="p" dir="rtl" style="padding-inline-start:62pt"><span>3 - تترك الحقول الخاصة باللجنة الفرعية فارغة .  </span>{n4}</div>'
    n += '<div class="p" dir="rtl" style="text-align:center"><span>5- يتحمل مدير المدرسة صحة المعلومات الواردة في الاستمارة.</span></div>'
    n += ('<div class="p" dir="rtl" style="display:flex;justify-content:space-between;padding:0 100pt 0 120pt"><span>اسم وتوقيع المشرف الاداري</span><span>اسم وتوقيع مدير المدرسة</span></div>')
    n += '</div>'
    b += n + '</div>'
    return page(b, kind)


if __name__ == '__main__':
    S = CSS + page_info() + page_staff('in') + page_staff('out') + page_staff('mv') + '<script type="application/json" class="dximg">{}</script>'
    open('tpl/f_mrk9.html', 'w', encoding='utf-8').write(S)
    print('ok', len(S))
