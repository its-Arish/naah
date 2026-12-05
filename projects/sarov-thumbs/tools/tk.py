from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
import math, random
F='/home/claude/naah/assets/fonts/Outfit-Bold.ttf'
def base(path, z, cx, cy, W=1920, H=1080, dark_left=0.44, bright=0.85):
    im=Image.open(path).convert('RGB'); w,h=im.size
    cw,ch=w/z,h/z; box=(int(cx-cw/2),int(cy-ch/2),int(cx+cw/2),int(cy+ch/2))
    im=im.crop(box).resize((W,H),Image.LANCZOS)
    im=ImageEnhance.Contrast(im).enhance(1.15); im=ImageEnhance.Color(im).enhance(1.2); im=ImageEnhance.Brightness(im).enhance(bright)
    if dark_left:
        ov=Image.new('L',(W,H),0); ImageDraw.Draw(ov).rectangle([0,0,int(W*dark_left),H],fill=175)
        im=Image.composite(Image.new('RGB',(W,H),(8,10,14)),im,ov.filter(ImageFilter.GaussianBlur(90)))
    return im.convert('RGBA'), (lambda x,y: ((x-box[0])*z,(y-box[1])*z))
def blast(im, tx, ty, seed=4, k=1.0):
    random.seed(seed)
    W,H=im.size; glow=Image.new('RGBA',(W,H),(0,0,0,0)); g=ImageDraw.Draw(glow)
    for r,a in ((300,60),(210,95),(130,140),(70,190)): r*=k; g.ellipse([tx-r,ty-r,tx+r,ty+r],fill=(255,140,30,a))
    im=Image.alpha_composite(im,glow.filter(ImageFilter.GaussianBlur(34)))
    sm=Image.new('RGBA',(W,H),(0,0,0,0)); s=ImageDraw.Draw(sm)
    for i in range(7):
        r=(46+i*15)*k; x=tx+(30+i*18)*k; y=ty-(70+i*44)*k
        s.ellipse([x-r,y-r*0.8,x+r,y+r*0.8],fill=(95,88,82,170-i*16))
    im=Image.alpha_composite(im,sm.filter(ImageFilter.GaussianBlur(5)))
    dr=ImageDraw.Draw(im); pts=[]
    for i in range(22):
        a=i/22*2*math.pi; rr=((100 if i%2==0 else 46)+random.randint(-8,8))*k; pts.append((tx+rr*math.cos(a),ty+rr*math.sin(a)))
    dr.polygon(pts,fill=(255,196,40),outline=(40,20,10)); dr.polygon([(tx+(p[0]-tx)*0.55,ty+(p[1]-ty)*0.55) for p in pts],fill=(255,245,190))
    return im
def circle(dr, tx, ty, rx=290, ry=225, col=(214,40,30)):
    for k,wid in ((0,14),(1,7)):
        c=[(tx+(rx+12*math.sin(a*3+k))*math.cos(a), ty+(ry+10*math.sin(a*2+k))*math.sin(a)) for a in [i/90*2*math.pi*1.06 for i in range(96)]]
        dr.line(c,fill=col,width=wid,joint='curve')
def big(dr,t,x,y,sz,fill,anchor='la'):
    f=ImageFont.truetype(F,sz); dr.text((x+8,y+10),t,font=f,fill=(0,0,0),anchor=anchor); dr.text((x,y),t,font=f,fill=fill,stroke_width=int(sz*0.07),stroke_fill=(14,10,8),anchor=anchor)
def tag(dr,x,y,t1,t2,col=(190,30,24)):
    f1=ImageFont.truetype(F,64); f2=ImageFont.truetype(F,44)
    w=max(dr.textlength(t1,font=f1)+90,dr.textlength(t2,font=f2))+60
    dr.rounded_rectangle([x,y,x+w,y+150],radius=18,fill=(246,241,228),outline=(30,20,14),width=5)
    dr.rectangle([x+5,y+84,x+w-5,y+145],fill=col)
    dr.ellipse([x+30,y+18,x+80,y+68],fill=(214,40,30),outline=(30,20,14),width=4)
    dr.text((x+98,y+6),t1,font=f1,fill=(30,20,14)); dr.text((x+(w-dr.textlength(t2,font=f2))/2,y+88),t2,font=f2,fill=(255,255,255))
    return w
