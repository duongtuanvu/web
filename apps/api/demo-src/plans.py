"""Original schematic drawings, not stand-ins for cadastral/technical plans."""
from pathlib import Path
from xml.sax.saxutils import escape
DEST=Path(__file__).resolve().parents[2]/'web/public/demo'
DEST.mkdir(parents=True,exist_ok=True)
NAV='#153c3b';WALL='#45635c'; FO='#ad8254';GREEN='#d0e0d2'
def rect(x,y,w,h,fill,stroke='none',sw=1,rx=0):
 return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>'
def line(x,y,xx,yy,color,sw=1,extra=''):
 return f'<line x1="{x}" y1="{y}" x2="{xx}" y2="{yy}" stroke="{color}" stroke-width="{sw}" {extra}/>'
def txt(x,y,s,size=19,color=NAV,anchor='start',weight=500):
 return f'<text x="{x}" y="{y}" font-family="Arial, sans-serif" font-weight="{weight}" font-size="{size}" text-anchor="{anchor}" fill="{color}">{escape(s)}</text>'
def tree(x,y,r=10):
 return f'<g opacity=".84"><circle cx="{x}" cy="{y}" r="{r}" fill="{GREEN}" stroke="#839b84"/><circle cx="{x-2}" cy="{y-2}" r="{r*.64}" fill="none" stroke="#a6bda5"/></g>'
def bed(x,y,w,h):
 return rect(x,y,w,h,'#f1e7d8','#ab997f',1,2)+rect(x+2,y+2,w-4,h*.3,'#fff8eb','#bdb3a0',1,2)
def draw(filename,title,markup,desc):
 head=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 600" role="img"><title>{escape(title)}</title><desc>{escape(desc)}</desc>'
 body=rect(0,0,960,600,'#f8f5ee')+txt(45,46,'LINHSUMI   /   ATLAS',15,FO,weight=700)+txt(45,86,title,30,weight=650)+line(45,105,915,105,'#c1c9b8')+markup+line(45,518,915,518,'#c1c9b8')+txt(45,553,'SƠ ĐỒ Ý TƯỞNG',16,FO,weight=700)+txt(45,579,'Minh họa bố trí · Không theo tỷ lệ · Không dùng làm hồ sơ kỹ thuật.',17)
 (DEST/filename).write_text(head+body+'</svg>')
for n in range(1,6):
 ax,ay,w,h=125,150,685,310;side=410;step=side/n
 m=rect(ax,ay,w,h,'#f6eedf',WALL,5)+rect(ax+3,ay+3,side-3,146,'#e4ecdf')+line(ax,ay+150,ax+side,ay+150,WALL,3)+line(ax+side,ay,ax+side,ay+h,WALL,3)
 for j in range(n):
  xx=ax+j*step
  if j:m+=line(xx,ay,xx,ay+150,WALL,3)
  m+=bed(xx+10,ay+8,min(step-21,87),70)+txt(xx+step/2,ay+110,f'PN {j+1}',17,anchor='middle')+line(xx+step/2-9,ay+150,xx+step/2+9,ay+150,'#f8f5ee',5)
  m+=line(xx+step*.25,ay,xx+step*.75,ay,'#84aead',5)
 m+=txt(ax+side/2,ay+245,'Phòng khách',24,anchor='middle')+rect(ax+20,ay+172,68,31,'#dfd1bc','#b59379',1,4)
 m+=line(ax+side,ay+185,ax+w,ay+185,WALL,3)+txt(ax+side+137,ay+96,'Bếp và bàn ăn',22,anchor='middle')+txt(ax+side+137,ay+251,'Khu phụ trợ',21,anchor='middle')+rect(ax+side+31,ay+15,160,25,'#e7d8bc','#b59e76')+line(ax+265,ay+h,ax+312,ay+h,'#f8f5ee',6)+txt(ax+286,ay+h+33,'Lối vào',15,FO,anchor='middle')
 draw(f'plan-{n}pn.svg',f'Phương án bố trí · {n} phòng ngủ',m,'Sơ đồ ý tưởng, không đại diện mặt bằng hiện trạng.')
m=rect(120,170,705,263,'#e8eddf',WALL,5)+rect(655,173,168,255,'#eee1c9',WALL,2)+txt(388,306,'Không gian chính',26,anchor='middle')+txt(738,309,'Phụ trợ',21,anchor='middle')+line(120,431,345,431,'#86aaa3',7)+line(407,431,480,431,'#f8f5ee',7)+txt(442,472,'Lối tiếp cận',18,FO,anchor='middle')
draw('plan-commercial.svg','Phương án bố trí · Mặt sàn mở',m,'Mô hình tham khảo mặt sàn không gian thương mại.')
m=rect(132,163,680,286,'#e4eada',WALL,4)+txt(475,300,'Khoảng đất minh họa',27,anchor='middle')+rect(72,465,816,26,'#d4cdbf')+txt(480,487,'Lối đi chung',16,anchor='middle')
for x in [174,216,255,301,632,679,738]:m+=tree(x,194,16)
draw('plan-site.svg','Sơ đồ khu đất',m,'Lô đất giả lập; không phải bản đồ địa chính.')
for n in range(1,7):
 m=rect(77,134,802,350,'#e7eddf','#b5c1ae',2)
 m+=rect(92,297,768,30,'#d4cbbb')+rect(456,139,27,337,'#d4cbbb')
 for j in range(4):
  x=115+(j%2)*398;y=154+(j//2)*186;bw=260+((n+j)%3)*25
  m+=rect(x,y,bw,92,'#cfc7b3','#66766a',2,3)+txt(x+bw/2,y+54,('Cụm nhà '+chr(65+j)) if j!=2 else 'Không gian chung',18,anchor='middle')
 for x in range(118,830,49):m+=tree(x,277,9)+tree(x,454,9)
 draw(f'site-plan-{n:02d}.svg',f'Sơ đồ tổng thể · phương án {n:02d}',m,'Sơ đồ phân khu dự án giả lập; không thể hiện cam kết xây dựng.')
(DEST/'floor-plan.svg').write_bytes((DEST/'plan-2pn.svg').read_bytes())
