#!/usr/bin/env python3
"""从学校的 Surat kebenaran ibu bapa (borang.docx) 做出系统用的模板：加 <<占位>>，改小学用词。
用法：python3 buat_templat.py borang.docx izin.docx"""
import sys, copy
import docx
from docx.oxml.ns import qn

src, out = sys.argv[1], sys.argv[2]
d = docx.Document(src)
P = d.paragraphs


def teks(p, t):
    """整段换成 t（保留第一个 run 的格式）。"""
    rs = p.runs
    if not rs:
        p.add_run(t)
        return
    rs[0].text = t
    for r in rs[1:]:
        r._r.getparent().remove(r._r)


def sel(c, t):
    """表格格子：第一段换成 t。"""
    p = c.paragraphs[0]
    if p.runs:
        teks(p, t)
    else:
        r = p.add_run(t)
        # 跟着格子里第一段的字体大小
        r.font.size = None


def tanda(c, kunci):
    sel(c, '<<' + kunci + '>>')


# ---------------- LAMPIRAN 1 ----------------
teks(P[8], 'Saya \t\t\t: <<P_NAMA>>')
teks(P[9], 'No. Kad Pengenalan \t: <<P_IC>>')
teks(P[10], 'Beralamat \t\t: <<ALAMAT1>>')
teks(P[11], '\t\t\t  <<ALAMAT2>>')
teks(P[12], 'No. Telefon\t\t: <<TEL>>')
teks(P[14], 'Nama Pelajar\t\t: <<M_NAMA>>')
teks(P[15], '\tTahun / Kelas\t\t: <<KELAS>>')
teks(P[16], '\tNo. KP /Surat Lahir \t: <<M_IC>>')
teks(P[17], '\tSekolah\t\t: <<SEKOLAH>>')

t0 = d.tables[0]
for i, k in enumerate(['PROGRAM', 'TARIKH', 'TEMPAT', 'ANJURAN', 'KELOLAAN']):
    sel(t0.rows[i].cells[2], '<<' + k + '>>')

# 3. ADA/TIDAK ADA* → 家长选的那一个
r23 = P[23].runs
r23[1].text = '<<ADA>>'
r23[2].text = ' mengidap penyakit kronik/berjangkit. \tNyatakan (Jika ada)  : <<PENYAKIT>>'
for r in r23[3:]:
    r._r.getparent().remove(r._r)
teks(P[24], '')

teks(P[26], 'Tandatangan Ibu bapa/Penjaga : <<TT>>')
teks(P[27], 'Nama\t\t\t: <<P_NAMA>>')
teks(P[28], 'Tarikh\t\t\t: <<T_HANTAR>>')
teks(P[30], 'DISAHKAN OLEH GURU BESAR')

# ---------------- LAMPIRAN 2 ----------------
t1 = d.tables[1]
sel(t1.rows[0].cells[1], '<<PROGRAM>>')
sel(t1.rows[1].cells[1], '<<TEMPAT>>')
sel(t1.rows[2].cells[1], '<<PERINGKAT>>')
sel(t1.rows[3].cells[1], '<<MULA>>')
sel(t1.rows[3].cells[4], '<<AKHIR>>')
sel(t1.rows[4].cells[1], '<<M_NAMA>>')
sel(t1.rows[5].cells[1], '<<M_IC>>')
sel(t1.rows[6].cells[1], '<<JANTINA>>')
sel(t1.rows[6].cells[4], '<<INSURANS>>')
sel(t1.rows[7].cells[1], '<<TEL_RUMAH>>')
sel(t1.rows[7].cells[4], '<<TEL>>')

t2 = d.tables[2]
sel(t2.rows[0].cells[1], 'Ya <<TY>>')
sel(t2.rows[0].cells[2], 'Tidak <<TN>>')
sel(t2.rows[1].cells[1], '<<TET_TARIKH>>')

t3 = d.tables[3]
n = 1
for i in range(5):
    tanda(t3.rows[i].cells[1], 'K%d' % n); n += 1
    tanda(t3.rows[i].cells[4], 'K%d' % n); n += 1
tanda(t3.rows[5].cells[4], 'K11')

# 血型（行 6 里面的小表格）
dalam = t3.rows[6]._tr.findall('.//' + qn('w:tbl'))
darah = docx.table.Table(dalam[0], t3)
for col, k in [(2, 'DA'), (5, 'DB'), (8, 'DAB'), (11, 'DO')]:
    tanda(darah.rows[0].cells[col], k)
rh = docx.table.Table(dalam[1], t3)
tanda(rh.rows[0].cells[2], 'RHP')
tanda(rh.rows[0].cells[5], 'RHN')

sel(d.tables[4].rows[0].cells[0], '<<TERPERINCI>>')

teks(P[59], 'Tanda Tangan Peserta  & Nama:\t\t     Disahkan oleh Guru Besar :\t\t     Tarikh :')
teks(P[62], '( <<M_NAMA>> )\t\t(\t\t\t\t)')

# Lampiran 2「SEKIRANYA…」前面两行空行留一行
for i in (55, 56):
    if not P[i].text.strip() and not P[i]._p.findall('.//' + qn('w:drawing')) and P[57].text.startswith('SEKIRANYA'):
        P[i]._p.getparent().remove(P[i]._p); break

# 校徽：原本是浮动文字框里的图片，Google 文档转换时会消失 → 改成置中的普通图片
import os
from docx.shared import Cm
from docx.enum.text import WD_ALIGN_PARAGRAPH
LOGO = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'logo-kpm.jpeg')
for p in d.paragraphs:
    anc = p._p.findall('.//' + qn('wp:anchor'))
    if not anc:
        continue
    for a in anc:
        r = a
        while r is not None and r.tag != qn('w:r'):
            r = r.getparent()
        if r is not None and r.getparent() is not None:
            r.getparent().remove(r)
    # 在「LAMPIRAN」下面另开一段放校徽；原本给浮动校徽留的空行删掉一行（保持两页）
    from docx.oxml import OxmlElement
    from docx.text.paragraph import Paragraph
    np_ = OxmlElement('w:p'); p._p.addnext(np_)
    q = Paragraph(np_, p._parent); q.alignment = WD_ALIGN_PARAGRAPH.CENTER
    q.add_run().add_picture(LOGO, width=Cm(1.8))
    kosong = []
    nxt = np_.getnext()
    while nxt is not None and nxt.tag == qn('w:p') and not ''.join(nxt.itertext()).strip() and not nxt.findall('.//' + qn('w:drawing')):
        kosong.append(nxt); nxt = nxt.getnext()
    for e in kosong:   # 空行全删（Google 文档行距较大，要保持两页）
        e.getparent().remove(e)

d.save(out)
print('ok', out)
