"""Prepare original image sheets supplied as positional --inputs. Run without arguments for help.
Pillow is optional, only needed to regenerate assets; never required by the website.
Usage: python3 media.py --hero X.png --apt X.png --villa X.png --work X.png --project X.png --agent X.png
The video uses the shipped WebPs: python3 media.py --film (Pillow + ffmpeg).
"""
import argparse,os,math,subprocess
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter,ImageFont
D=Path(__file__).resolve().parents[2]/'web/public/demo'
ap=argparse.ArgumentParser(description=__doc__); D.mkdir(parents=True,exist_ok=True)
for k in ('hero','apt','villa','work','project','agent'):ap.add_argument('--'+k,type=Path)
ap.add_argument('--film',action='store_true');args=ap.parse_args()
if args.hero:
 im=Image.open(args.hero).convert('RGB');im.save(D/'hero.webp',quality=86,method=6)
for k,cols,rows,first,pre,count in [('apt',2,2,1,'property',4),('villa',2,2,5,'property',4),('work',2,2,9,'property',4),('project',2,3,1,'project',6),('agent',3,2,1,'agent',5)]:
 source=getattr(args,k)
 if not source:continue
 im=Image.open(source).convert('RGB');w,h=im.size
 for j in range(count):
  c,r=j%cols,j//cols;gap=3
  p=im.crop((round(w*c/cols)+gap,round(h*r/rows)+gap,round(w*(c+1)/cols)-gap,round(h*(r+1)/rows)-gap))
  if k=='agent':p.thumbnail((440,550))
  p.save(D/f'{pre}-{j+first:02d}.webp',quality=85,method=6)
if args.film:
 W,H=960,540; N=96; trans=14; fps=24
 files=['property-05.webp','property-06.webp','hero.webp']
 imgs=[Image.open(D/f).convert('RGB') for f in files]
 ff=subprocess.Popen(['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(fps),'-i','-','-an','-vcodec','libx264','-threads','2','-pix_fmt','yuv420p','-crf','23','-preset','fast','-movflags','+faststart',str(D/'vuon-bac-tour.mp4')],stdin=subprocess.PIPE)
 def frame(i,t):
  src=imgs[i];w,h=src.size;zoom=1.00+.09*t
  ww=min(w,h*W/H)/zoom;hh=ww*H/W
  px=[.32,.62,.45][i]+.1*t;py=.41+.07*t
  left=(w-ww)*px;top=(h-hh)*py
  return src.resize((W,H),Image.Resampling.BICUBIC,box=(left,top,left+ww,top+hh))
 ttf='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';f=ImageFont.truetype(ttf,18)
 for i in range(3):
  for j in range(N):
   im=frame(i,j/(N-1))
   if i and j<trans:
    b=frame(i-1,1); t=j/(trans-1); im=Image.blend(b,im,t*t*(3-2*t))
   draw=ImageDraw.Draw(im,'RGBA'); draw.rounded_rectangle((20,H-54,325,H-16),10,fill=(11,38,39,200));draw.text((36,H-48),'Phim ý tưởng · Phối cảnh minh họa',font=f,fill='white')
   ff.stdin.write(im.tobytes())
 ff.stdin.close()
 if ff.wait():raise SystemExit('ffmpeg failed')
