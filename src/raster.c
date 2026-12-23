typedef unsigned int U;
typedef unsigned char Byte;
typedef struct { float x,y,z,u,v,mat,r,g,b,h; } Vertex;
typedef struct { float x,y,z,u,v; } Point;
typedef struct { float r,g,b; } Color;
typedef struct { U *data; int w,h; } Texture;

#define API __attribute__((visibility("default")))
#define MAX_PIXELS 3500000
#define GRID 640
#define LIMIT 40960
static U texels[22000000], pixels[MAX_PIXELS], frame[MAX_PIXELS], rear[360*90];
static float depths[MAX_PIXELS];
static Vertex verts[4][LIMIT];
static Byte shadow[GRID*GRID], soft[GRID*GRID];
static Texture textures[14][8];
static int offset, counts[4], W,H,high,shadowPass;
static float dx,dz,eye[3],focal,plane,pitch,roll,farClip;
static float sunX,sunY,skyX,sea,city,dusk,rain,night,lamps,wetness,lightning,head,time,inside,fogScale;
static Color fog,tint;

static inline float sat(float a){return __builtin_fminf(1.f,__builtin_fmaxf(0.f,a));}
static inline float fract(float a){return a-__builtin_floorf(a);}
static inline float sq(float a){return a*a;}
static inline float absf(float a){return __builtin_fabsf(a);}
static inline int limit(int a,int b){return a<0?0:a>b?b:a;}
static inline float linear(float a,float b,float t){return a+(b-a)*t;}
static inline float smooth(float a){a=sat(a);return a*a*(3.f-2.f*a);}
static inline Color scale(Color a,float f){return (Color){a.r*f,a.g*f,a.b*f};}
static inline Color mul(Color a,Color b){return (Color){a.r*b.r,a.g*b.g,a.b*b.b};}
static inline Color mix(Color a,Color b,float f){return (Color){linear(a.r,b.r,f),linear(a.g,b.g,f),linear(a.b,b.b,f)};}
static inline Color add(Color a,Color b){return (Color){a.r+b.r,a.g+b.g,a.b+b.b};}
static inline Color rgb(U a){return (Color){a&255,(a>>8)&255,(a>>16)&255};}
static inline U pack(Color a, U alpha){return (U)limit((int)a.r,255)|((U)limit((int)a.g,255)<<8)|((U)limit((int)a.b,255)<<16)|(alpha<<24);}
static inline U sample(Texture t, float u,float v) {
  return t.data[limit((int)(v*t.h),t.h-1)*t.w + limit((int)(u*t.w),t.w-1)];
}
static inline U repeat(Texture t,float u,float v) {
  return t.data[((int)(v*t.h)&(t.h-1))*t.w + ((int)(u*t.w)&(t.w-1))];
}
static inline U blend(U a,U b,U t) {
  U r=(((a&0xff00ff)*(256-t)+(b&0xff00ff)*t)>>8)&0xff00ff;
  U g=((((a>>8)&0xff00ff)*(256-t)+((b>>8)&0xff00ff)*t)&0xff00ff00);
  return r|g;
}
static inline U bilinear(Texture t, float u,float v) {
  float x=u*t.w-.5f,y=v*t.h-.5f;
  int i=limit((int)x,t.w-2), j=limit((int)y,t.h-2);
  U a=(U)(sat(x-i)*256),b=(U)(sat(y-j)*256);
  U* p=t.data+i+j*t.w;
  return blend(blend(p[0],p[1],a),blend(p[t.w],p[t.w+1],a),b);
}
API int allocImage(int index,int w,int h) {
  Texture *t=textures[index];
  for(int i=0;i<8;i++) {
    t[i]=(Texture){texels+offset,w,h};
    offset+=w*h;
    if(offset>22000000) return 0;
    if(index>=8 && index!=8 && index!=11 && index!=12) break;
    w>>=1;h>>=1;
  }
  return (int)t[0].data;
}
API void downsample(int index) {
  Texture *t=textures[index];
  for(int i=1;i<8&&t[i].data;i++) {
    int row=t[i-1].w;
    for(int y=0;y<t[i].h;y++)for(int x=0;x<t[i].w;x++) {
      U* p=t[i-1].data+(y*row+x)*2;
      t[i].data[y*t[i].w+x]=blend(blend(p[0],p[1],128),blend(p[row],p[row+1],128),128);
    }
  }
}
API int vertices(int group,int count) {
  counts[group]=limit(count,LIMIT);
  return (int)verts[group];
}
API int output(void){return (int)frame;}

static void sky(void) {
  const Texture h=textures[9][0];
  float sunshine=(1.f-rain)*(1.f-night);
  for(int y=0;y<H;y++) {
    for(int x=0;x<W;x++) {
      const int i=y*W+x;
      depths[i]=0.f;
      float fx=(x-W*.5f)/focal;
      float fy=(y-plane-roll*(x-W*.5f))/focal-pitch;
      const float u=1.f-absf(fract((skyX+fx*.246f)*.5f)*2-1),v=sat(.865f+fy)*.3333f;
      Color c=rgb(sample(h,u,v));
      if(sea>0)c=mix(c,rgb(sample(h,u,v+.33333f)),sea);
      if(city>0)c=mix(c,rgb(sample(h,u,v+.66666f)),city);
      float lum=c.r*.26f+c.g*.65f+c.b*.09f;
      float d=sq((x-sunX*W)/H)+sq((y-sunY*H)/H);
      if(dusk>0) {
        float t=lum/255.f;
        Color sunset=mix((Color){20,24,72},(Color){254,106,48},t);
        sunset=mix(sunset,(Color){255,206,148},smooth((t-.65f)*3.75f));
        c=mix(c,mix(sunset,c,.18f),dusk);
      }
      if(rain>0)c=mix(c,scale((Color){.74f,.86f,.95f},lum*.81f+20),rain);
      if(night>0)c=mix(c,add((Color){5,9,21},scale((Color){34,54,90},sq(lum/255))),night);
      float g=(75/(1+115*d)+37/(1+9*d))*sunshine;
      c=add(c,scale((Color){1,.66f,.31f},g));
      if(d<.00032f)c=add(c,scale((Color){255,224,173},1-rain));
      pixels[i]=pack(c,0);
    }
  }
}
static inline float contact(float x, float z) {
  float u=GRID*.5f+x*(GRID/150.f),v=GRID*.5f+z*(GRID/150.f);
  int i=(int)u,j=(int)v;
  if((U)i>=GRID-1 || (U)j>=GRID-1)return 1.f;
  Byte *p=soft+j*GRID+i;
  float l=linear(linear(p[0],p[1],u-i),linear(p[GRID],p[GRID+1],u-i),v-j);
  return 1.f-l*(.00189f-rain*.00135f-night*.00142f);
}
static inline float glare(float x,float depth) {
  return (1.f-smooth((absf(x)-.13f)*1.85f))*(1.f-smooth((depth-13.f)/61.f))*head;
}
static inline float fogAt(float dist) {
  float v=dist*fogScale;
  return linear(v/(1+v*.67f),1,smooth((dist/farClip-.63f)*2.7f));
}
static inline int level(float v) {
  if(v<1.85f)return 0;
  union {float f; U n;} k={v};
  return limit((int)(k.n>>23)-127,7);
}
static void span(int y,int start,int end,Point a,Point step,int material,Color color,int mip) {
  int pos=y*W+start;
  if(shadowPass) {
    for(int x=start;x<end;x++,a.u+=step.u,a.v+=step.v) {
      if(material==13||material==16) {
        U t=sample(textures[8][2],a.u,a.v);
        if(t>>24<100)continue;
      }
      shadow[y*GRID+x]=255;
    }
    return;
  }
  int asphalt=(material==8||(material>=18&&material<=20)||material==27);
  int sprite=material==13||material==14||material==16;
  int tex=sprite?(material==14?12:8):(material<8?material:0);
  Texture src=textures[tex][mip];
  float aFog=fogAt(1.f/a.z);
  for(int x=start;x<end;x++,pos++,a.u+=step.u,a.v+=step.v,a.z+=step.z) {
    if(depths[pos]>=a.z || a.z<=0.f)continue;
    const float dep=1.f/a.z;
    if(dep>farClip)continue;
    const float u=a.u*dep, v=a.v*dep;
    if(material==15) {
      const float dx2=absf(u-.5f)*2,dy2=absf(v-.5f)*2;
      float d=dx2*dx2+dy2*dy2;
      float e=.35f/sq(1+5*d)+.82f/sq(1+37*d)+.35f/(1+52*dy2+2*dx2);
      U t=pixels[pos];
      pixels[pos]=pack(add(rgb(t),scale(color,e*245)),t>>24);
      continue;
    }
    const float fx=(x-W*.5f)/focal;
    Color c=color,light={0,0,0};
    float intensity=1;
    U reflect=255;
    if(sprite) {
      const U t=high&&mip==0?bilinear(src,u,v):sample(src,u,v);
      if((t>>24)<98)continue;
      c=mul(c,rgb(t));
      if(material==14)light=scale(c,lamps*.55f);
    } else if(asphalt) {
      int m=level(126.f*dep*dep/focal);
      U t=repeat(textures[11][m],u*.125f,v*.125f);
      U noise=repeat(textures[11][0],u*.23f,v*.029f);
      float offset=material==27?0:absf(u);
      float track=1-smooth((absf(absf(offset-2.06f)-.82f)-.06f)*2.22f);
      float k=((t&255)*.69f+((noise>>8)&255)*.076f+3.f)*(1-track*.155f);
      c=mul(color,(Color){k,k*.963f,k*.956f});
      float wide=dep/focal;
      if(material!=20 && material!=27) {
        float border=sat(.5f+(.076f-absf(offset-4.14f))/wide);
        float line=0;
        Color paint={244,236,220};
        if(material==18||material==19) {
          line=sat(.5f+(.054f-absf(offset-.112f))/wide);
          paint=(Color){255,192,55};
          float bloom=1.f/(1+sq((fract(v/32.f+.5f)-.5f)*8.f));
          light=scale((Color){40,35,27},lamps*bloom);
          if(material==18 && fract(v/240.f)<.015f && fract(offset*1.13f)>.49f && offset<3.86f)line=1;
        } else if(fract(v*.1f)>.45f)line=sat(.5f+(.076f-offset)/wide);
        c=mix(c,paint,line*.94f);
        c=mix(c,(Color){245,242,221},border*.94f);
      }
      float wet=wetness*(.16f+.81f*smooth((((noise>>8)&255)+((t>>16)&255)*.18f-94)*.0123f));
      reflect=50+(U)(124*wet);
      c=scale(c,1-.3f*wetness);
      c=add(c,scale((Color){255,205,136},(.04f+dusk*.185f)*(1-rain)*(1-night)/(1.f+absf(fx+.27f)*7)));
      if(inside>.1f)light=add(light,scale((Color){35,34,31},1-smooth(absf(fract(v/12)-.5f)*2)));
    } else if(material<8) {
      int pick=material==2?level(48.f*dep/focal):material<=3?level(78.f*dep*dep/focal):mip;
      c=mul(c,rgb(repeat(textures[material][pick],u,v)));
      if(material>=4 && lamps>.01f) {
        float a=u*(material==4?8:4), b=v*(material<=5?5:3);
        U r=((U)(int)__builtin_floorf(a)*17+(U)(int)__builtin_floorf(b)*91)*14123093;
        if((r&1023)>456 && fract(a)>.05f && fract(a)<.94f && fract(b)>.24f && fract(b)<.91f)light=scale(r&64?(Color){235,169,74}:(Color){91,152,201},lamps*sat(c.g*.006f));
        if(material==7)light=add(light,scale(c,lamps*.39f));
      }
    } else if(material==9) {
      c=scale(c,180+((repeat(textures[11][1],u*.16f+time*.012f,v*.75f)>>8)&255)*.32f);
      reflect=119;
    } else if(material==10)c=scale(c,fract(u)>.5f?238:31);
    else if(material==12){light=scale(c,214); c=scale(c,28);}
    else if(material>=21) {
      float face=__builtin_sqrtf(sat(1-u*u-v*v));
      float up=2*face*v;
      float diffuse=sat(-.64f*u+.733f*v+.23f*face);
      float rim=(1-face)*sq(1-face);
      float highlight=sat(-.35f*u+.404f*v+.845f*face);
      for(int i=0;i<6;i++)highlight*=highlight;
      highlight*=__builtin_sqrtf(highlight);
      c=scale(c,255*(.51f+.29f*v+.49f*diffuse+.19f*face));
      if(material==23)c=add(c,scale((Color){16,16,16},rim+1.44f*highlight));
      else if(material!=25) {
        float hx=1-absf(fract((skyX+.84f*face*u)*.5f)*2-1),hy=(sat(.911f-up*.827f)+2*city+sea)/3;
        Color env=mix((Color){27,27,30},rgb(sample(textures[9][0],hx,hy)),smooth((up+.051f)*4.739f));
        float fresnel=material==21?.145f+rim*.46f:material==22?.435f+rim*.46f:.82f;
        if(material==24)c=scale(c,.36f);
        c=add(c,add(scale(env,fresnel),scale((Color){349,322,262},highlight*(1-rain))));
        light=scale(mul(env,(Color){.09f,.149f,.22f}),lamps*fresnel);
      }
    }
    else c=scale(c,255);
    if((asphalt||material<=3)&&dep<104.f) {
      intensity=contact((dx+dz*fx)*dep,(dz-dx*fx)*dep);
    }
    Color lit=scale(mul(tint,c),intensity);
    if(head>.01f && dep<74) {
      float strength=glare(fx,dep)*(1-smooth(((plane-y)*dep/focal-1.65f)/2.35f));
      lit=add(lit,scale(c,strength*.94f));
    }
    lit=add(lit,light);
    float f=sprite?aFog:fogAt(dep);
    pixels[pos]=pack(mix(lit,fog,sat(f)),reflect);
    depths[pos]=a.z;
  }
}

static inline Point diff(Point a,Point b,float f){
  return (Point){(b.x-a.x)*f,(b.y-a.y)*f,(b.z-a.z)*f,(b.u-a.u)*f,(b.v-a.v)*f};
}
static inline Point shift(Point a,Point d,float f){
  return (Point){a.x+d.x*f,a.y+d.y*f,a.z+d.z*f,a.u+d.u*f,a.v+d.v*f};
}
static void triangle(Point a, Point b, Point c,int mat,Color tint,int mip) {
  Point t;
  if(a.y>b.y){t=a;a=b;b=t;}
  if(a.y>c.y){t=a;a=c;c=t;}
  if(b.y>c.y){t=b;b=c;c=t;}
  if(c.y-a.y<.001f)return;
  int first = limit((int)__builtin_ceilf(a.y-.5f),H);
  int middle = limit((int)__builtin_ceilf(b.y-.5f),H);
  int last = limit((int)__builtin_ceilf(c.y-.5f),H);
  if(first>=last)return;
  Point side=diff(a,c,1/(c.y-a.y));
  for(int i=0;i<2;i++) {
    int from=i?middle:first,to=i?last:middle;
    if (to<=from)continue;
    Point base=i?b:a, end=i?c:b;
    Point slope=diff(base,end,1/(end.y-base.y));
    for(int y=from;y<to;y++) {
      Point left=shift(a,side,y+.5f-a.y),right=shift(base,slope,y+.5f-base.y);
      if(left.x>right.x){t=left;left=right;right=t;}
      int x1=limit((int)__builtin_ceilf(left.x-.5f),W);
      int x2=limit((int)__builtin_ceilf(right.x-.5f),W);
      if(x1>=x2)continue;
      Point dx=diff(left,right,1.f/(right.x-left.x));
      span(y,x1,x2,shift(left,dx,x1+.5f-left.x),dx,mat,tint,mip);
    }
  }
}
static void group(int which) {
  for(int i=0;i<counts[which];i+=4) {
    Vertex *v=verts[which]+i;
    Point a[6],pts[6];
    int mat=(int)v->mat;
    if((shadowPass&&mat==25)||(!shadowPass&&mat==26))continue;
    Color tint={v->r,v->g,v->b};
    int n=0;
    if(shadowPass) {
      for(int k=0;k<4;k++) {
        const float x=v[k].x-eye[0],z=v[k].z-eye[2],h=v[k].h;
        pts[k]=(Point){GRID*.5f+(x+h*(dz*1.42f+dx*.55f))*(GRID/150.f),GRID*.5f+(z+h*(-dx*1.42f+dz*.55f))*(GRID/150.f),1,v[k].u,v[k].v};
      }
      n=4;
    } else {
      int visible=0;
      for(int k=0;k<4;k++) {
        const float x=v[k].x-eye[0], y=v[k].y-eye[1], z=v[k].z-eye[2];
        const float right=x*dz-z*dx, depth=x*dx+z*dz, up=y-pitch*depth;
        a[k]=(Point){right+roll*up,up-roll*right,depth+pitch*y,v[k].u,v[k].v};
        if(a[k].z>.27f)visible++;
      }
      if(!visible)continue;
      for(int k=0;k<4;k++) {
        Point u=a[k],next=a[(k+1)&3];
        if(u.z>.27f)pts[n++]=u;
        if((u.z>.27f)!=(next.z>.27f))pts[n++]=shift(u,diff(u,next,1),(.27f-u.z)/(next.z-u.z));
      }
      int sides=15;
      for(int k=0;k<n;k++) {
        float inv=1.f/pts[k].z;
        pts[k].x=W*.5f+pts[k].x*focal*inv;
        pts[k].y=plane-pts[k].y*focal*inv;
        pts[k].z=inv;
        pts[k].u*=inv;
        pts[k].v*=inv;
        sides &= (pts[k].x<0) | ((pts[k].x>W)<<1) | ((pts[k].y<0)<<2) | ((pts[k].y>H)<<3);
      }
      if(sides)continue;
    }
    int mip=0;
    if(!shadowPass && (mat==13 || mat==16 || mat==14 || (mat>=4 && mat<=7))) {
      float size=(mat==14?1024:mat<=7?512:2048)*absf(v[0].v-v[2].v);
      mip=level(size/(1.f+absf(pts[0].y-pts[n-1].y)));
    }
    for(int k=1;k<n-1;k++)triangle(pts[0],pts[k],pts[k+1],mat,tint,mip);
  }
}
API void lighting(float x,float y,float z,float rx,float rz,float sunset,float water,float dark,
                  float lamp,float sun,float ocean,float capital,float clock,float flash,float tunnel,float far,float detail) {
  eye[0]=x;eye[1]=y;eye[2]=z;dx=rx;dz=rz;
  dusk=sunset;rain=water;night=dark;
  lamps=sat(.47f*dusk+.3f*rain+night);
  wetness=sat(.12f*dusk+rain+.37f*night);
  inside=tunnel;
  head=lamp;
  skyX=sun;sea=ocean;city=capital;time=clock;lightning=flash;
  fog=mix((Color){212,217,214},(Color){255,168,110},dusk);
  fog=mix(fog,(Color){140,166,181},rain);
  fog=scale(mix(fog,(Color){14,22,41},night),1-.79f*tunnel);
  tint=mix((Color){1.08f,1.04f,.99f},(Color){1.17f,.76f,.55f},dusk);
  tint=mix(tint,(Color){.67f,.76f,.83f},rain);
  tint=mix(tint,(Color){.166f,.225f,.367f},night);
  fogScale=.00215f+rain*.004f+night*.0014f;
  farClip=far;
  high=detail>0;
}
API void shadowMap(int arena) {
  float axisX=dx,axisZ=dz;
  if(arena){dx=0;dz=1;}
  W=H=GRID;
  for(int i=0;i<GRID*GRID;i++)shadow[i]=0;
  shadowPass=1;
  group(1);group(2);
  dx=axisX;dz=axisZ;
  shadowPass=0;
  for(int i=GRID+1;i<GRID*(GRID-1)-1;i++) {
    soft[i]=(shadow[i]*4+shadow[i-1]+shadow[i+1]+shadow[i-GRID]+shadow[i+GRID])>>3;
  }
}
static void view(int w,int h,float f,float angle,float tilt,float center,float sx,float sy) {
  W=w;H=h;focal=f*w;plane=center*h;pitch=angle;roll=tilt;sunX=sx;sunY=sy;
  sky();
  for(int i=0;i<4;i++)group(i);
}
API void rearView(float angle) {
  dx=-dx;dz=-dz;
  view(360,90,.57f,-angle,0,.44f,.9f,.1f);
  for(int i=0;i<360*90;i++)rear[i]=pixels[i];
  dx=-dx;dz=-dz;
}
API void render(int w,int h,float f,float angle,float tilt,float center,float sx,float sy) {
  if(w*h<=MAX_PIXELS)view(w,h,f,angle,tilt,center,sx,sy);
}
API void finish(float mirrorX,float mirrorY,float mw,float mh,float boost,float hit,float speed,float sweepX,float sweepY) {
  float invW=1.f/W,invH=1.f/H;
  const float wet=rain*(1-inside);
  const int mx=(int)(mirrorX*W), my=(int)(mirrorY*H);
  for(int y=0;y<H;y++) {
    float dy=(y-plane-focal*pitch)*invH;
    for(int x=0;x<W;x++) {
      int idx=y*W+x;
      float round=1.f-sat((float)(y-my)/(mh*H)*1.44f);
      if(x>=mx+mw*W*.096f*round*round&&x<mx+mw*W&&y>=my&&y<my+mh*H) {
        int u=limit((int)(359-(x-mx)*360.f/(mw*W)),359);
        int v=limit((int)((y-my)*90.f/(mh*H)),89);
        frame[idx]=pack(add(scale(rgb(rear[v*360+u]),.806f),(Color){11,11,11}),255);
        continue;
      }
      float dx=x*invW-.5f;
      float fall=dx*dx+dy*dy;
      int i=idx;
      float glisten=0.f;
      if(wet>.02f) {
        U drop=repeat(textures[10][0],x*invH*.72f+time*.0006f,y*invH*.72f-time*.016f);
        if(((drop>>16)&255)>40) {
          float px=x*invH,py=.78f-y*invH;
          float ax=px-.445f*W*invH,bx=px-.76f*W*invH;
          float da=absf(sweepY*ax+sweepX*py), db=absf(sweepY*bx+sweepX*py);
          float fade=1.f;
          if(ax*ax+py*py<.47f)fade=sat(.08f+da*1.8f);
          if(bx*bx+py*py<.47f)fade=__builtin_fminf(fade,sat(.08f+db*1.8f));
          int ix=(int)(drop&255)-127,iy=(int)((drop>>8)&255)-127;
          i=limit(y-(int)(iy*.00013f*H*fade),H-1)*W+limit(x+(int)(ix*.000056f*W*fade),W-1);
          glisten=(iy*.57f+absf(ix)*.18f)*fade*wet;
        }
        unsigned noise=((unsigned)x*3253+((unsigned)y/28u+(unsigned)(time*24))*1927)*8349271u;
        if ((noise>>24)>252)glisten+=wet*34;
      }
      U a=pixels[i];
      Color col=rgb(a);
      U alpha=a>>24;
      if(alpha>52 && alpha<200) {
        float jitter=rain*(float)((int)((i*7717u)&15)-7);
        int row=limit((int)((plane+pitch*focal+roll*(x-W*.5f))*1.79f-y*.79f+jitter),H-1);
        Color reflection=rgb(pixels[row*W+x]);
        col=mix(col,scale(reflection,.91f),(alpha-50)*.0052f);
      }
      if(speed>.28f&&fall>.028f) {
        int u=limit(x-(int)(dx*W*fall*speed*.057f),W-1);
        int v=limit(y-(int)(dy*H*fall*speed*.057f),H-1);
        col=mix(col,rgb(pixels[v*W+u]),sat(fall*speed*1.7f)*.65f);
      }
      const float k=(col.r*.27f+col.g*.64f+col.b*.09f)*.096f;
      float fade=1.03f-.28f*fall;
      float l=glisten+lightning*55-k-5.f;
      col=add(scale(col,1.116f*fade),(Color){l+fall*hit*163,l+fall*boost*60,l+fall*boost*81});
      frame[idx]=pack(col,255);
    }
  }
}
