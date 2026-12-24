const TAU = Math.PI * 2;
const sat = t => Math.max(0, Math.min(1, t));
const ease = t => 1 - (1 - sat(t)) ** 3;
const fade = (t, start, end) => sat((end - t) / (end - start));
const white = 0xf8ffff, ice = 0xabffff, aqua = 0x29faff, blue = 0x1aaeff;
const lemon = 0xfff7a8, gold = 0xffbd3f, rose = 0xff4a32;
const tide = [0x092575, 0x0860e5, 0x00dbff, ice, white];
const sky = [0x222078, 0x294ce9, 0x39baff, 0xacf7ff, white];
const jade = [0x00517e, 0x007abb, 0x00f4de, 0xb5ffed, white];
const sun = [0x892f13, 0xff7419, gold, lemon, 0xfffff4];
const claw = [0x53091e, 0xb50e2a, 0xff3042, 0xff9165, 0xfff1c3];
const violet = [0x301d86,0x7524de,0xeb6cff,0xffbbf6,white];
const solid = [944, 448, 944, 448], glow = [653, 388, 893, 628];
const edge = [769, 388, 771, 628], brush = [10, 653, 1014, 755], filaments = [10, 771, 1014, 871];
const seal = [4, 4, 636, 636], dial = [645, 5, 1019, 379];
const cloud = [5, 885, 335, 1018], rim = [345, 885, 675, 1018];
const winds = {z1:.18, z2:.16, z3:.20, z4:.28, heavy:.44, plunge:.63, riposte:.44, dash:.19, rise:.22, air:.14, air2:.14, air3:.2, bloom:.384, solstice:.25, starfall:.9, ultimate:.90};
const strokes = {z1:.265, z2:.245, z3:.31, z4:.38, heavy:.29, plunge:.58, riposte:.47, dash:.33, rise:.44, air:.38, air2:.31, air3:.36, bloom:.86, solstice:.32, starfall:.53, ultimate:.72};

function makeAtlas(B, scene) {
  const tex = new B.DynamicTexture('Etched steel', 1024, scene, true, B.Texture.TRILINEAR_SAMPLINGMODE);
  tex.hasAlpha = true;
  tex.anisotropicFilteringLevel = 4;
  const g = tex.getContext();
  g.fillStyle = g.strokeStyle = '#fff';
  g.fillRect(910,415,68,68);
  const haze = g.createRadialGradient(773,508,0,773,508,120);
  for (const [at, a] of [[0,1],[.12,.88],[.34,.44],[.56,.16],[.8,.036],[1,0]])
    haze.addColorStop(at,`rgba(255,255,255,${a})`);
  g.save();
  g.fillStyle = haze;
  g.fillRect(653,388,240,240);
  g.restore();
  function shape(p, width = 0) {
    g.beginPath();
    for (let i=0; i<p.length; i+=2) g.lineTo(p[i],p[i+1]);
    if (width) { g.lineWidth=width; g.stroke(); }
    else { g.closePath(); g.fill(); }
  }
  function arc(radius, width, start=0, end=TAU) {
    g.beginPath();
    g.arc(0,0,radius,start,end);
    g.lineWidth = width;
    g.stroke();
  }
  g.save();
  g.translate(320,320);
  arc(277,2);
  arc(235,4);
  arc(223,1.7);
  for (let k=0; k<8; k++) {
    arc(287,5,.10,.67);
    arc(298,2,.23,.56);
    arc(266,2,.17,.61);
    shape([0,-312,12,-282,0,-215,-12,-282,0,-312],3);
    shape([0,-295,6,-278,0,-248,-6,-278]);
    shape([-14,-276,-36,-253,-74,-248,-51,-254,-15,-290,-14,-276]);
    shape([14,-276,36,-253,74,-248,51,-254,15,-290,14,-276]);
    shape([0,-206,94,-94,206,0],2.7);
    shape([0,-189,11,-160,0,-169,-11,-160]);
    g.rotate(Math.PI/8);
    shape([-31,-243,-15,-263,-3,-244,7,-263,19,-252,28,-262],4);
    shape([0,-210,5,-190,0,-174,-5,-190]);
    arc(215,4,-.14,.14);
    g.rotate(Math.PI/8);
  }
  g.restore();
  g.save();
  g.translate(832,192);
  arc(138,3);
  arc(87,2);
  for(let k=0;k<12;k++) {
    arc(169,4,.04,.47);
    shape([0,-178,10,-150,0,-114,-10,-150,0,-178],2.5);
    shape([0,-171,4,-152,0,-134,-4,-152]);
    if(k%2===0) shape([0,-108,20,-64,0,-28,-20,-64,0,-108],3);
    g.rotate(Math.PI/12);
    shape([-6,-145,0,-158,6,-145]);
    shape([0,-125,0,-100],3);
    g.rotate(Math.PI/12);
  }
  g.restore();

  g.save();
  g.translate(10,653);
  shape([0,0,1004,0,1004,62,761,75,867,81,647,88,379,56,562,99,235,72,260,85,0,56]);
  shape([30,82,267,98,503,97,215,88]);
  shape([574,91,708,98,985,70,767,88]);
  g.globalCompositeOperation='destination-out';
  shape([0,15,378,43,92,33,321,68,0,46]);
  shape([115,77,437,61,302,53,676,51,482,66]);
  shape([277,9,913,24,719,28]);
  shape([639,97,994,37,899,66]);
  shape([1004,15,524,43,974,34,767,51,1004,52]);
  g.restore();
  g.save();
  g.translate(10,771);
  shape([0,0,1004,0,1004,15,581,8,760,17,283,21,309,15,0,25]);
  shape([73,33,222,19,570,27,962,23,881,34,624,33,759,38,333,35]);
  shape([0,44,300,35,130,44,630,46,128,53]);
  shape([0,61,700,47,925,39,595,58]);
  shape([262,63,597,61,855,53,1004,63,564,67]);
  shape([61,76,254,64,660,75,336,73]);
  shape([694,71,968,66,801,75]);
  shape([337,77,541,77,796,91,558,84]);
  shape([0,79,232,76,601,100,292,84]);
  shape([743,95,874,83,1004,84]);
  g.restore();

  for(let i=0;i<2;i++) {
    g.save();
    g.translate(5+i*340,885);
    g.beginPath();
    g.moveTo(5,124);
    g.lineTo(113,94);
    g.quadraticCurveTo(127,77,157,83);
    g.quadraticCurveTo(168,49,212,56);
    g.lineTo(199,49);
    g.quadraticCurveTo(216,39,244,48);
    g.bezierCurveTo(249,12,299,9,309,46);
    g.lineTo(311,36);
    g.quadraticCurveTo(333,57,312,76);
    g.quadraticCurveTo(320,86,305,98);
    if(!i) {
      g.quadraticCurveTo(289,105,266,101);
      g.quadraticCurveTo(248,119,220,112);
      g.lineTo(102,124);
    } else {
      g.lineTo(309,76);
      g.quadraticCurveTo(297,42,261,51);
      g.lineTo(274,57);
      g.quadraticCurveTo(245,55,226,78);
      g.quadraticCurveTo(191,71,169,90);
      g.lineTo(148,92);
    }
    g.closePath();
    g.fill();
    g.restore();
  }
  tex.update(false);
  return tex;
}

function makeBatch(B, scene, atlas, additive) {
  const size = additive ? 3072 : 8192;
  const mesh = new B.Mesh(additive ? 'Arc radiance' : 'Arc strokes',scene);
  const m = new B.StandardMaterial(mesh.name,scene);
  m.disableLighting = true;
  m.emissiveColor = B.Color3.White();
  m.diffuseTexture = atlas;
  m.useAlphaFromDiffuseTexture = true;
  m.transparencyMode = B.Material.MATERIAL_ALPHABLEND;
  m.alphaMode = additive ? B.Engine.ALPHA_ADD : B.Engine.ALPHA_COMBINE;
  m.backFaceCulling = false;
  m.disableDepthWrite = true;
  mesh.material = m;
  mesh.isPickable = false;
  mesh.applyFog = false;
  mesh.alwaysSelectAsActiveMesh = true;
  mesh.hasVertexAlpha = true;
  mesh.alphaIndex = additive ? 52 : 51;
  const data = new Float32Array(size*36);
  const buffer = new B.Buffer(scene.getEngine(),data,true,9);
  mesh.setVerticesBuffer(buffer.createVertexBuffer(B.VertexBuffer.PositionKind,0,3));
  mesh.setVerticesBuffer(buffer.createVertexBuffer(B.VertexBuffer.ColorKind,3,4));
  mesh.setVerticesBuffer(buffer.createVertexBuffer(B.VertexBuffer.UVKind,7,2));
  const idx = new Uint16Array(size*6);
  for(let i=0,j=0;i<idx.length;i+=6,j+=4){
    idx[i]=j; idx[i+1]=j+1; idx[i+2]=idx[i+3]=j+2; idx[i+4]=j+3; idx[i+5]=j;
  }
  mesh.setIndices(idx);
  mesh.subMeshes[0].setBoundingInfo(mesh.getBoundingInfo());
  mesh.isVisible = false;
  return {
    data, head:0,
    flush() {
      mesh.isVisible = this.head > 0;
      mesh.subMeshes[0].indexCount = this.head / 6;
      if(this.head) buffer.updateDirectly(data,0,this.head/9);
      this.head = 0;
    }
  };
}

export function createEffects(B, scene, lane, islands) {
  const atlas = makeAtlas(B,scene);
  const ink = makeBatch(B,scene,atlas,false), light = makeBatch(B,scene,atlas,true);
  const effects = [];
  let ox=0,oy=0,dir=1,seed=0,id=0;
  function rand() {
    seed = (Math.imul(1664525,seed)+1013904223) >>> 0;
    return seed / 4294967296;
  }
  function vertex(a,i,x,y,z,r,g,b,alpha,u,v) {
    a[i]=ox+dir*x; a[i+1]=oy+y; a[i+2]=z+(lane?lane(a[i]):0);
    a[i+3]=r; a[i+4]=g; a[i+5]=b; a[i+6]=alpha;
    a[i+7]=u/1024; a[i+8]=v/1024;
  }
  function quad(batch,c,a,ax,ay,az,bx,by,bz,cx,cy,cz,dx,dy,dz,uv=solid,t0=0,t1=1) {
    const data=batch.data,i=batch.head;
    if(i===data.length || a<.004) return;
    const r=(c>>16)/255,g=((c>>8)&255)/255,b=(c&255)/255;
    const u=uv[0],du=uv[2]-u,l=u+du*t0,h=u+du*t1;
    vertex(data,i,ax,ay,az,r,g,b,a,l,uv[1]);
    vertex(data,i+9,bx,by,bz,r,g,b,a,h,uv[1]);
    vertex(data,i+18,cx,cy,cz,r,g,b,a,h,uv[3]);
    vertex(data,i+27,dx,dy,dz,r,g,b,a,l,uv[3]);
    batch.head=i+36;
  }
  function haze(x,y,z,w,h,c,a) {
    quad(light,c,a,x-w,y+h,z,x+w,y+h,z,x+w,y-h,z,x-w,y-h,z,glow);
  }
  function ray(x,y,z,dx,dy,w,c,a,layer=ink) {
    const n=w/(Math.hypot(dx,dy)||1),px=dy*n,py=-dx*n;
    const u=x+dx*.24,v=y+dy*.24;
    quad(layer,c,a,x,y,z,u+px,v+py,z,x+dx,y+dy,z,u-px,v-py,z);
  }
  function star(x,y,z,r,angle,c,a) {
    const dx=Math.cos(angle)*r,dy=Math.sin(angle)*r;
    haze(x,y,z,r,r,c,a*.38);
    quad(light,c,a,x-dx,y-dy,z,x-dy*.024,y+dx*.024,z,x+dx,y+dy,z,x+dy*.024,y-dx*.024,z);
    quad(light,c,a,x-dy*.68,y+dx*.68,z,x+dx*.015,y+dy*.015,z,x+dy*.68,y-dx*.68,z,x-dx*.015,y-dy*.015,z);
    quad(ink,white,a,x+dx*.42,y+dy*.42,z,x-dy*.077,y+dx*.077,z,x-dx*.42,y-dy*.42,z,x+dy*.077,y-dx*.077,z);
    quad(ink,white,a,x-dy*.39,y+dx*.39,z,x-dx*.087,y-dy*.087,z,x+dy*.39,y-dx*.39,z,x+dx*.087,y+dy*.087,z);
  }
  function disc(x,y,z,r,angle,c,a,region,layer=light) {
    const u=r*Math.cos(angle),v=r*Math.sin(angle);
    quad(layer,c,a,x-u+v,y,z-v-u,x+u+v,y,z+v-u,x+u-v,y,z+v+u,x-u-v,y,z-v+u,region);
  }
  function ring(x,y,z,r,w,c,a,phase=0,span=1,depth=1,layer=light) {
    const n=Math.ceil(60*span);
    let ax,bx,az,bz;
    for(let i=0;i<=n;i++){
      const t=i/n,f=phase+TAU*span*t,dx=Math.cos(f),dz=depth*Math.sin(f);
      const rw=span===1 ? w : w*4*t*(1-t);
      const cx=x+dx*r,cz=z+dz*r, ex=cx-dx*rw,ez=cz-dz*rw;
      if(i) quad(layer,c,a,ax,y,az,cx,y,cz,ex,y,ez,bx,y,bz);
      ax=cx;az=cz;bx=ex;bz=ez;
    }
  }

  function bezier(p,t) {
    const k=1-t,a=k*k*k,b=3*k*k*t,c=3*k*t*t,d=t*t*t;
    return [p[0]*a+p[3]*b+p[6]*c+p[9]*d,p[1]*a+p[4]*b+p[7]*c+p[10]*d,p[2]*a+p[5]*b+p[8]*c+p[11]*d];
  }
  function blade(path,w,colors,a,tail=0,head=1,trim=0,lean=0) {
    if(a<.01 || head<=tail) return;
    const detail=sat((Math.abs(w)-.15)*10),n=typeof path==='function'?48:detail?42:28;
    const pts=[];
    for(let i=0;i<=n;i++) {
      const t=tail+(head-tail)*i/n;
      pts.push(typeof path==='function'?path(t):bezier(path,t));
    }
    for(let i=0;i<=n;i++) {
      const f=i/n,p=pts[Math.max(0,i-1)],q=pts[Math.min(n,i+1)];
      const dx=q[0]-p[0],dy=q[1]-p[1]-.12*(q[2]-p[2]);
      const s=w*Math.pow(4*f*(1-f),.84)*(1+lean*(f-.5))/(Math.hypot(dx,dy)||1);
      pts[i].push(dy*s,-dx*s);
    }
    function band(upper,lower,color,strength,map=solid,lo=0,hi=1,batch=ink,drift=0) {
      const start=Math.round(n*lo),end=Math.round(n*hi);
      let ax,ay,az,bx,by;
      for(let i=start;i<=end;i++) {
        const p=pts[i],f=(i-start)/(end-start);
        const edge=upper+(f-.5)*drift;
        const z=p[2],x=p[0]+edge*p[3],y=p[1]+edge*p[4];
        const k=(lo||hi<1)?4*f*(1-f):1;
        const u=x+(lower-upper)*p[3]*k,v=y+(lower-upper)*p[4]*k;
        if(i>start) quad(batch,color,a*strength,ax,ay,az,x,y,z,u,v,z,bx,by,az,map,(i-start-1)/(end-start),f);
        ax=x;ay=y;az=z;bx=u;by=v;
      }
    }
    band(1.28,-1.13,colors[2],.34,edge,0,1,light);
    band(.3,-1.02,colors[0],.67,brush);
    band(.26,-.84,colors[1],.91,brush);
    band(.23,-.61,colors[2],.94,brush);
    band(-.06,-1.28,colors[2],.74,filaments,.04,.92,ink,-.18);
    band(.23,-.069,colors[3],.95);
    band(.22,.076,colors[4],1);
    band(.41,.36,trim||colors[2],.97,solid,.11,.94,ink,-.18);
    band(-.51,-.58,colors[3],.89,solid,.45,.97,ink,.79);
    band(-.81,-.88,trim||colors[2],.93,solid,.02,.58,ink,.44);
    if(trim) band(.56,.52,lemon,.95,solid,.39,.93,ink,-.44);
    if(detail) {
      band(-.33,-.46,colors[3],.82*detail,solid,.21,.5,ink,.41);
      band(-.89,-.95,colors[2],.84*detail,solid,.32,.67,ink,-.6);
      band(.38,.345,colors[3],.99*detail,solid,.07,.46,ink,.39);
      function nib(from,to,offset,offsetEnd,width,c) {
        const p=pts[Math.round(n*from)],q=pts[Math.round(n*to)];
        const x=p[0]+offset*p[3],y=p[1]+offset*p[4];
        ray(x,y,p[2],q[0]+offsetEnd*q[3]-x,q[1]+offsetEnd*q[4]-y,Math.abs(w)*width,c,a*detail);
      }
      nib(.18,.37,-1.06,-1.32,.022,colors[2]);
      nib(.24,.15,-.77,-1.99,.055,colors[2]);
      nib(.38,.27,-.33,-1.21,.039,colors[3]);
      nib(.56,.47,-.51,-1.31,.093,colors[2]);
      nib(.59,.54,-.56,-1.26,.033,colors[3]);
      nib(.64,.72,.58,.71,.034,trim||colors[2]);
      nib(.73,.58,-.31,-1.29,.046,colors[3]);
      nib(.83,.7,-.41,-1.53,.074,colors[2]);
      nib(.85,.95,-1.2,-1.33,.027,colors[3]);
    }
  }
  function cut(path,w,palette,progress,trim=0,lean=0,reach=.81) {
    const u=sat(progress);
    blade(path,w*(1-.72*u*u),palette,fade(u,.24,.95),.84*u*u,reach+(1-reach)*ease(u*3.8),trim,lean);
  }

  function shards(x,y,z,time,count,direction,cone,speed,color,accent,life=.36,gravity=7) {
    for(let i=0;i<count;i++) {
      const angle=direction+cone*(rand()-.5),u=time/(life*(.54+.52*rand()));
      const v=(.32+.9*rand())*speed,w=(.009+.026*rand())*(1-u);
      const tone=i%3 ? color : accent,drag=1.28-.56*u;
      const len=(.012+.043*rand())*v*(1-u),depth=z+(.5-rand())*time*2;
      if(u>=1 || u<0) continue;
      const dx=Math.cos(angle),dy=Math.sin(angle);
      const r=(.09+v*time*drag),px=x+dx*r,py=y+dy*r-gravity*time*time;
      const a=fade(u,.55,1);
      ray(px,py,depth,dx*len,dy*len-gravity*time*.037,w,tone,a);
      if(i%3===0) {
        ray(px,py,depth,dx*len*.82,dy*len*.82-gravity*time*.036,w*.4,white,a,light);
        haze(px,py,depth,.14,.14,tone,.32*a);
      }
    }
  }
  function impact(skill,time) {
    const red=skill==='beast',big=skill==='ultimate';
    const s=big?1.31:red?.73:lane&&skill==='riposte'?.83:['z4','heavy','air','plunge'].includes(skill)?1.13:.93;
    const color=red?rose:gold,accent=red?0xffac73:aqua;
    const angle=skill==='z2'||red?-.77:skill==='rise'?1.2:skill==='dash'?.07:skill==='z4'? -1.37:.54;
    const t=time/(big?.173:.153),z=.63;
    const a=fade(t,.18,1);
    for(let i=0;i<(big?15:11);i++) {
      const f=angle+i*2.4+rand()*.25,dx=Math.cos(f),dy=Math.sin(f);
      const dist=s*(.26+rand()*.72)*(i===0?1.34:1),sw=s*(.035+.059*rand());
      const length=dist*(.72+.48*ease(t*2.6))*(1-t*t);
      const r=s*(.015+.81*t*t);
      if(t>=1) continue;
      const x=r*dx,y=r*dy;
      const c=i%2===0 ? color : accent;
      ray(x,y,z,dx*length*1.1,dy*length*1.1,sw*(1-t)*1.33,red?0x96091d:0x1c244d,a*.8);
      ray(x,y,z,dx*length,dy*length,sw*(1-t),c,a);
      ray(x,y,z,dx*length*.74,dy*length*.74,sw*(1-t)*.57,lemon,a,light);
    }
    star(0,0,z+.025,s*.96,angle,red?rose:lemon,a);
    haze(0,0,z,s*.58,s*.49,color,fade(t,.06,.81));
    shards(0,0,z,time,big?38:19,0,TAU,6*s,color,accent,big?.49:.36,4);
    shards(0,0,z,time,big?21:9,angle,.92,9*s,lemon,color,.23,3);
  }
  function billow(x,y,z,side,u,size) {
    const a=fade(u,.26,1);
    if(u<0||u>=1)return;
    const w=side*size*(.89+.65*u),h=size*(.2+.42*ease(u*1.3));
    const lx=x+side*.47*size*ease(u),rx=lx+w;
    const low=y+.13*size*u;
    quad(ink,0x97866a,.69*a,lx,low+h,z,rx,low+h,z,rx,low,z,lx,low,z,cloud);
    quad(ink,0xf4e2b8,.82*a,lx,low+h,z,rx,low+h,z,rx,low,z,lx,low,z,rim);
  }
  function ground(x,y,time,size,side=0,hot=false) {
    const u=time/.46,v=time/.34;
    if(u<0 || u>=1) return;
    const c=hot?aqua:0xf2edd6;
    const a=fade(v,.16,.93);
    ring(x,y+.035,.03,(.25+1.22*ease(v))*size,.14*(1-v),c,a*.78,.15,.47,.68);
    ring(x,y+.035,.03,(.24+1.18*ease(v))*size,.11*(1-v),c,a*.58,3.59,.35,.68);
    for(let d=-1;d<=1;d+=2) {
      if(side && side!==d) continue;
      for(let i=0;i<3;i++) {
        billow(x+d*i*.15*size,y,.28-.28*i,d,(u-i*.065)*(1+i*.18),size*(.82-.12*i));
      }
      shards(x,y+.06,.24,time,hot?10:5,d===1?.61:Math.PI-.61,1.12,5*size,c,0xc6a56f,.33,10);
      for(let i=0;i<4;i++) {
        const len=size*(.43+rand()*.89),dy=.06+rand()*.43;
        ray(x+d*len*ease(v)*.58,y+.049,.35,d*len,dy*(1-v),(.013+.026*rand())*(1-v),hot&&i%2?ice:c,.74*a);
      }
      for(let i=0;i<(hot?9:4);i++) {
        const dx=d*size*(.36+rand()*1.05),dy=size*(.16+rand()*.36);
        const px=x+dx*ease(u),py=y+.048+dy*4*u*(1-u);
        const z=.25+rand()*.33,w=size*(.01+rand()*.021)*(1-u);
        const f=i*2.6+u*7,s=Math.sin(f)*w,k=Math.cos(f)*w;
        const a=fade(u,.35,.91);
        quad(ink,0x675744,a,px-s,py+k,z,px+k,py+s,z,px+s,py-k,z,px-k*1.6,py-s*1.6,z);
        ray(px-k*1.6,py-s*1.6,z,k*1.6-s,s*1.6+k,w*.56,0xf9d79a,a);
      }
    }
  }
  function step(skill,t,force) {
    if(skill==='walk'||skill==='run'){
      const run=skill==='run',u=t/.38,a=fade(u,.12,1);
      if(u>=1)return;
      billow(.02,.01,-.08,-1,u,run?.32:.16);
      for(let i=0;i<(run?5:2);i++){
        const x=-(.08+rand()*(run?.87:.37))*ease(u),y=.035+(.05+rand()*.19)*Math.sin(u*Math.PI);
        const z=rand()*.48-.22,w=.014+rand()*.021;
        const dx=w*Math.cos(7*u+i),dy=w*Math.sin(7*u+i);
        quad(ink,i%2?0xffc4d4:0xffedc1,.88*a,x-dx,y-dy,z,x-dy*.44,y+dx*.56,z,x+dx,y+dy,z,x+dy*.5,y-dx*.54,z);
      }
      return;
    }
    if(skill==='slam'){
      ground(0,0,t,1.54,0,true);
      shards(0,.05,.34,t,23,1.6,2.7,6.73,gold,ice,.45,11);
      return;
    }
    const dash=skill==='dash'||skill==='dodge',jump=skill==='jump';
    const size=lane&&skill==='land'&&force ? .24+.65*force : .92;
    if(lane&&force&&(jump||dash)){
      const u=t/.42,v=ease(u),a=fade(u,.14,.99);
      ring(0,.03,0,.43+v*.46,.067,ice,a,u,.84,.67);
      disc(0,.04,0,.46+v*.39,-u,aqua,.83*a,dial);
      shards(0,0,.17,t,12,-1.57,2.56,3.67,ice,gold,.42,1.7);
    }else ground(0,0,t,dash?.87:jump?.67:size,dash?-1:0);
    if(dash) {
      const u=t/.27,a=fade(u,.14,1);
      const dodge=skill==='dodge';
      if(dodge) {
        const x=-.45-ease(u)*.54;
        ring(x,.19+.38*ease(u),.14,.51+.44*u,.046,ice,a*.83,u*2,.62,.6);
        ring(x,.25+.38*ease(u),.14,.44+.38*u,.022,aqua,a,u*2-.14,.43,.6);
      }
      for(let i=0;i<(dodge?7:12);i++) {
        const y=.07+rand()*1.5,l=.37+rand()*1.28;
        const x=-.09-.8*u+.49*rand();
        ray(x,y,-.1+rand()*.52,-l,-.11*l,rand()*.021+.004,i%3?ice:aqua,a*(i%2?.49:.92),light);
      }
    } else if(jump) {
      const u=t/.24;
      for(let d=-1;d<=1;d+=2) {
        ray(d*(.18+.17*u),.04+u*.24,-.13,-d*.23,.73,.025,aqua,fade(u,.06,1),light);
      }
    }
  }
  function ascend(x,y,time,span,height,count,color,accent,strength) {
    for(let i=0;i<count;i++) {
      const r=span*(rand()-.5),f=(time*(.94+rand()*.6)+rand())%1;
      const h=height*(.38+.62*rand()),z=rand()*1.5-.88;
      const size=.008+.025*rand(),width=.48+rand()*.42;
      const c=i%2?color:accent,a=Math.sin(Math.PI*f)*strength;
      const px=x+r*(1-f*.32),py=y+f*h;
      ray(px,py,z,-r*.041,size*4.5,size,c,a);
      if(i%4===0) {
        haze(px,py,z,.19,.23,c,a*.48);
        ray(px,py,z,r*.064,-width,.006,c,a*.68,light);
      }
    }
  }
  function invocation(t) {
    const u=t/.9,a=fade(t,.87,1.05)*ease(u*5),pulse=.92+Math.sin(t*18)*.08;
    const r=(1.89*ease(u*4.4)+.34*u)*(1+.21*ease((t-.9)*6));
    if(lane){
      const size=(1.27+.38*u)*ease(u*3.7),y=1.67;
      for(let i=0;i<64;i++){
        const f=i*TAU/64+t*.68,g=f+TAU/64;
        const x1=Math.cos(f)*size,y1=y+Math.sin(f)*size,x2=Math.cos(g)*size,y2=y+Math.sin(g)*size;
        quad(ink,0x0a1745,a*.82,0,y,-1.32,x1,y1,-1.32,x2,y2,-1.32,0,y,-1.32);
        quad(light,lemon,a,x1,y1,-1.29,x2,y2,-1.29,x2*1.047,y+(y2-y)*1.047,-1.29,x1*1.047,y+(y1-y)*1.047,-1.29);
        const rad=.04+.34*rand()**3;
        ray(x1,y1,-1.3,x1*rad,(y1-y)*rad,.038*size,gold,a);
        if(i%8===0)star(x1,y1,-1.18,.62,f,gold,a);
      }
      haze(0,y,-1.34,size*2.2,size*2.2,gold,a);
    }
    disc(0,.026,0,r,-u*.87,aqua,a*.95,seal,ink);
    disc(0,.032,0,r,-u*.87,ice,a*.7,seal);
    disc(0,.037,0,r*.7,u*1.85,gold,a,dial,ink);
    disc(0,.041,0,r*.7,u*1.85,lemon,a*.8,dial);
    disc(0,.044,0,r*1.14,0,aqua,.38*a,glow);
    ring(0,.046,0,r*1.04,.032,ice,a*.69,-u*4,.44);
    ring(0,.046,0,r*1.04,.032,ice,a*.69,Math.PI-u*4,.44);
    haze(0,.79,-.47,1.48,2.55,aqua,a*.44);
    haze(0,.25,.48,1.15,.6,gold,a*.49);
    for(let i=0;i<12;i++) {
      const angle=i*TAU/12+t*1.14,dx=Math.cos(angle),dz=Math.sin(angle);
      const size=(1.3+.55*Math.sin(t*17+i*.38))*pulse*(i%2?.47:1);
      const x=dx*r*.58,z=dz*r*.58;
      ray(x,.024,z,-x*.23,size,.035,i%3?aqua:gold,a*.88,light);
      ray(x,.024,z,-x*.16,size*.87,.14,i%3?blue:gold,a*.29,light);
      haze(x,size*.25,z,.28,size,ice,.13*a);
    }
    if(u<1) {
      ascend(0,.04,t,3.95,3.14,33,lemon,aqua,a);
      for(let i=0;i<8;i++) {
        const f=i*TAU/8+.77*t;
        const dist=(1.86+.34*(i%2))*(1-ease((u-.48)*1.95));
        const x=.26+Math.cos(f)*dist,y=1.13+Math.sin(f)*dist*.64;
        const dx=.26-x,dy=1.13-y;
        ray(x,y,-.18,dx*.41,dy*.41,.013,i%2?lemon:ice,a*.83,light);
      }
      star(.34,1.17,.44,.34+u*u*.85,.41+u*.43,lemon,ease(u*2));
    }
  }
  function wind(skill,t) {
    if(skill==='ultimate') return invocation(t);
    if(skill==='riposte'){
      const u=sat(t/.44),a=ease(u*4),r=.46+1.08*(1-u);
      ring(0,.05,0,r,.082,gold,.86*a,u*3.8,.72,.7);
      ring(0,.06,0,r+.11,.035,ice,.92*a,Math.PI+u*3.8,.68,.7);
      for(let i=0;i<8;i++){
        const k=i*Math.PI/4-u*2.5,x=Math.cos(k)*r,y=Math.sin(k)*r;
        ray(x,.99+y,-.21,-x*.35,-y*.35,.033,i%2?lemon:aqua,a);
      }
      star(.25,1.14,.51,.36+u*.57,u*1.4,lemon,a);
      return;
    }
    if(skill==='plunge'){
      const u=sat(t/.18);
      for(let i=0;i<11;i++){
        const x=rand()*1.48-.63,y=.33+(rand()+t*5)%1;
        ray(x,y,-.15,x*.32,.4+rand()*1.5,.018+rand()*.018,i%2?ice:aqua,u*.84,light);
      }
      haze(.25,.64,.23,.51,1.16,blue,u*.62);
      return;
    }
    if(skill==='bloom'){
      const u=t/.384,r=ease(u*2.87)*1.76;
      disc(0,.04,0,r,u*1.3,0x2041b8,.88,seal,ink);
      disc(0,.046,0,r,u*1.3,aqua,.97,seal);
      ring(0,.06,0,r*(1.3-.39*u),.062,ice,1);
      ascend(0,.05,t,2.55,u*1.8,22,aqua,ice,1);
      return;
    }
    if(skill==='starfall'){
      const u=t/.9,a=fade(u,.78,1)*ease(u*5);
      const r=1.56*ease(u*4);
      disc(0,.028,0,r,-t*2.4,0x621aa3,a,seal,ink);
      disc(0,.033,0,r,t*1.6,0xff9dea,a,dial);
      for(let i=0;i<3;i++){
        const age=t-i/6;
        const x=(i-1)*.76,py=3.64+Math.cos(i*2.4)*.39;
        if(age<0||age>.55)continue;
        const s=r*.42*ease(age*8),angle=t*2.2+i;
        const dx=s*Math.cos(angle),dy=s*Math.sin(angle);
        const q=(b,c,k)=>quad(b,c,k,x-dx-dy,py+dx-dy,-.79,x+dx-dy,py+dx+dy,-.79,
          x+dx+dy,py-dx+dy,-.79,x-dx+dy,py-dx-dy,-.79,dial);
        q(ink,0x7526b2,a);q(light,0xffbafa,a);
        star(x,py,-.68,s*.72,angle,violet[2],a);
        const f=ease((age-.367)/.18);
        if(f>0){
          const h=py-(py-.21)*f;
          ray(x,h,.22,.63,py-h+1.64,.18,violet[0],1);
          ray(x,h,.24,.63,py-h+1.64,.142,violet[2],1);
          ray(x,h,.28,.62,py-h+1.64,.061,white,1);
          haze(x,h,.31,.6,1.25,violet[2],.9);
        }
      }
      return;
    }
    const u=t/winds[skill],large=skill==='heavy'||skill==='z4',rise=skill==='rise';
    const x=skill==='dash'?-.28:rise?.49:.36,y=rise?.34:skill==='z4'?1.83:1.13;
    const a=ease(u*2),r=large?1.26:rise?1.04:.7;
    const c=skill==='z4'||skill==='heavy'?gold:aqua;
    haze(x,y,.27,r*.46,r*.49,c,.29*a);
    star(x,y,.35,r*(.19+.32*u),.82+.53*u,c,a*(large?1:.74));
    for(let i=0;i<(large?14:6);i++) {
      const f=i*2.4,d=r*(.25+.85*rand())*(1-u*.9);
      const dx=Math.cos(f)*d,dy=Math.sin(f)*d;
      ray(x+dx,y+dy,.19,-dx*.47,-dy*.47,.01+rand()*.014,i%2?ice:c,a*.89,light);
    }
    if(large||rise) {
      ring(0,.025,0,r*(1.24-u*.76),.083,c,a*.8,t*10,.42,.8);
      ring(0,.025,0,r*(1.24-u*.76),.056,ice,a*.78,t*10+3.14,.41,.8);
      ascend(0,0,t,r*1.7,r*1.78,13,ice,c,a);
    }
    if(skill==='heavy') {
      for(let i=0;i<2;i++) {
        const phase=u*4+i*Math.PI;
        blade(f=>{
          const p=phase+f*2.4,d=(1.44-f*.58)*(1-u*.53);
          return [x+Math.cos(p)*d,y+.75*Math.sin(p)*d,.35*Math.sin(p)];
        },.09,tide,a*.8);
      }
    }
    if(skill==='dash') {
      for(let i=0;i<8;i++) ray(.23-rand()*.44,rand()*1.67,-.15,-rand()*1.73,.07,.013,ice,a*.83,light);
    }
  }
  function streaks(x,y,t,count,radius,angle,width,color) {
    const dx=Math.cos(angle),dy=Math.sin(angle);
    for(let i=0;i<count;i++) {
      const offset=(rand()-.5)*width,along=(rand()-.5+1.3*t)*radius;
      const len=(.12+.8*rand())*radius*(1-t);
      ray(x+dx*along-dy*offset,y+dy*along+dx*offset,(rand()-.38)*.84,-dx*len,-dy*len,
        .004+.014*rand(),i%3?color:white,fade(t,.12,.94)*(.49+.48*rand()),light);
    }
  }
  function projectile(t) {
    const x=1.1+11*t,y=.92,a=fade(t,.60,.72),p=Math.sin(t*46);
    const w=.45+.034*p;
    blade([x-.97,y-.88,-.18,x+.16,y-.79,.38,x+.39,y+.54,.31,x-.71,y+1.51,-.21],w,jade,a,0,1,gold);
    blade([x-1.28,y+1.1,-.24,x-.65,y+.39,.18,x-.12,y+.075,.45,x+.45,y-.36,.16],-.17,sky,.93*a);
    haze(x,y,.18,.86,1.68,aqua,a*.48);
    star(x,y,.42,.39+p*.05,-.58,lemon,a);
    disc(x-.29,.042,0,.85,0,aqua,a*.5,glow);
    for(let i=0;i<17;i++) {
      const f=(t*3.85+rand())%1,offset=rand()*2-1;
      const z=rand()*.58;
      const px=x-offset*offset*.51-f*1.5,py=y+.15+offset*(.98-f*.21);
      const l=(.27+rand()*1.26)*(1-f);
      ray(px,py,z,-l,.13*offset*l,.008+.019*rand(),i%4?aqua:lemon,a*(1-f),light);
    }
    for(let i=0;i<4;i++) {
      const f=(t*7+i*.25)%1;
      ray(x-f*1.75-.55,.06+.18*f,.34,-.15-f*.55,.19*f,.025,lemon,(1-f)*a);
    }
  }
  function cleave(t) {
    const u=t/.36,r=ease(t/.32),spray=seed;
    const skyPath=[-2.05,-.1,.12,1.44,.09,.72,3.16,1.15,.4,4.06,4.67,-.2];
    ground(1.64,.01,t,1.74,0,true);
    ring(1.58,.068,0,.26+4.78*r,.14*(1-r)+.05,lemon,fade(t,.04,.37),-.19,.44,.58);
    ring(1.58,.074,0,.39+4.28*r,.075,aqua,fade(t,.09,.39),3.2,.42,.64);
    if(u<1) {
      const a=fade(u,.21,1);
      const h=1.02,slope=.136;
      const line=(x,k=0)=>h+slope*(x-1.71)+k;
      cut(skyPath,.64,tide,t/.41,gold,.68);
      blade([-6,line(-6),.43,-1.1,line(-1.1,.14),.53,3,line(3,-.16),.52,7.6,line(7.6,.27),.21],
        -.42*(1-u*.68),tide,a,0,1,gold);
      blade([-5.7,line(-5.7,-.4),.13,-.54,line(-.54,-.14),.21,3.7,line(3.7,.13),.56,6.9,line(6.9,.62),.31],
        .164*(1-u*.62),sun,a*.92);
      streaks(1.74,1,u,26,6.9,slope,1.29,ice);
      ray(-6,line(-6),.66,13,13*slope,.041*(1-u),white,a,light);
      haze(1.73,1,.48,5.4,.28,ice,a*.46);
      star(1.72,1.01,.71,1.87,.88,lemon,a);
      star(1.72,1.01,.73,1.13,-.55,aqua,a*.72);
      for(let i=0;i<19;i++) {
        const angle=i*2.4,dx=Math.cos(angle),dy=Math.sin(angle);
        const len=(.46+rand()*1.83)*(1-u*.64),dist=.29+r*1.44;
        const x=1.71+dx*dist,y=1.02+dy*dist;
        ray(x,y,.56,dx*len,dy*len,.055*(1-u),i%3?ice:lemon,a);
      }
    }
    const v=sat((t-.052)/.46);
    if(v>0&&v<1) {
      const alpha=fade(v,.26,1)*ease(v*5);
      const k=ease(v*1.4);
      blade([-1.74,.61,.09,1.5,.08-.44*k,.38,3.5+k,.72,.18,3.6+1.82*k,4.3,-.24],.16*(1-v*.7),sun,alpha,.49*v,1);
      blade([.34,-.1,.12,1.56,.46,.34,1.7-k*.24,2.14,.24,.45-1.41*k,4.15,-.14],-.12*(1-v*.5),jade,alpha*.8,.34*v,1);
    }
    seed=spray;
    shards(1.72,1,.42,t,23,Math.PI*.47,1.32,10.1,lemon,aqua,.59,9);
    shards(1.72,.18,.46,t,31,Math.PI*.55,2.97,11.9,aqua,gold,.64,12);
    shards(1.72,1,.54,t,23,0,TAU,13.2,lemon,ice,.37,5);
  }
  function frost(t) {
    const k=ease(t/.15),a=fade(t,.39,.82);
    disc(0,.041,0,1.76+.28*k,t*2,0x29348c,a,seal,ink);
    disc(0,.045,0,1.76+.28*k,t*2,ice,a,seal);
    ring(0,.05,0,.4+k*1.82,.19*(1-k),white,a);
    for(let i=0;i<13;i++){
      const f=i*2.4,inner=i<5;
      const u=ease((t-i*.004)/.162)*a;
      const base=(inner?.21:.51),x=base*Math.cos(f),z=base*Math.sin(f)-.12;
      const h=(inner?1.73+rand()*1.18:1.06+rand()*.86)*u,d=(inner?.63:1.19)*u;
      const tx=x+Math.cos(f)*d,tz=z+Math.sin(f)*d*.64;
      const w=(inner?.32:.23)*u;
      for(let j=0;j<5;j++){
        const p=j*TAU/5,q=p+TAU/5;
        const cx=x+(tx-x)*.46,cz=z+(tz-z)*.46;
        const x1=cx+w*Math.cos(p),z1=cz+w*Math.sin(p),x2=cx+w*Math.cos(q),z2=cz+w*Math.sin(q);
        const shade=[0x52def9,0xedffff,0x7fbaff,0x3061cc,0x426fe4][j];
        quad(ink,sky[j%3],.83*a,x,.06,z,x1,h*.49,z1,x2,h*.49,z2,x,.06,z);
        quad(ink,shade,.86*a,x1,h*.49,z1,tx,h,tz,tx,h,tz,x2,h*.49,z2);
        if(j===1)quad(light,white,a,x1,h*.49,z1,tx,h,tz,tx,h,tz,x1+.039,h*.49,z1);
      }
      if(i%3===0)star(tx,h,tz,.45,t*2+i,ice,a);
    }
    haze(0,.38,.38,2.42,1.82,ice,.58*a);
    shards(0,.08,.65,t,47,1.57,2.68,9.6,aqua,white,.7,9);
    ground(0,0,t,1.42,0,true);
  }
  function whirl(t,index) {
    const u=t/.32,alpha=fade(u,.47,1);
    const r=2.24+.34*index+.51*ease(u);
    const h=.6+index*.37;
    for(let i=0;i<2;i++){
      const path=f=>{
        const angle=f*4.38+u*3.83+i*Math.PI+index*.79;
        return [Math.cos(angle)*r,h+.35*Math.cos(angle-index*1.81)+.38*(1-f),Math.sin(angle)*r*.53];
      };
      blade(path,(i===0?.46:.25)*(1-.42*u),sun,alpha,.21*u,.92,lemon,.3);
      const p=path(.92);
      star(...p,.67,u*4,gold,alpha);
    }
    ring(0,.06,0,r*.81,.07,gold,alpha);
    shards(0,.79,.26,t,17,0,TAU,10.1,gold,lemon,.34,6);
    haze(0,.78,.18,r*1.22,.79,0xff7922,alpha*.43);
  }
  function meteor(t,index) {
    const u=t/.53,k=ease(u*2),a=fade(u,.28,1);
    const x=(index-1)*.76;
    const c=violet[2];
    cut([x-1.66,.05,.31,x+.04,.03,.34,x+.18,.43,.46,x+.65,5.19,-.16],-.38,violet,u,ice);
    ray(x,.08,.38,.72,5.3,.18,c,a);
    ray(x,.08,.39,.72,5.3,.077,white,a);
    star(x,.38,.61,1.59,.76+t*2,violet[3],a);
    haze(x,1.21,.55,.91,2.27,c,a);
    ring(x,.03,.05,1.73*k,.16*(1-k)+.029,violet[3],a);
    shards(x,.12,.43,t,27,1.57,2.91,7.23,c,ice,.46,9);
    ground(x,0,t,.86);
  }
  function fire(t) {
    const a=fade(t,.19,.46),h=2.43*ease(t*11)*a;
    for(let i=0;i<9;i++){
      const x=(i-4)*.17,k=h*rand()*(1.29-Math.abs(x)*.41);
      ray(x,.08,.36,-x*.67,k,.18,0xff3526,a);
      ray(x,.08,.38,-x*.67,k*.79,.094,gold,a);
    }
    ring(0,.04,0,.92,.12,gold,a);
    haze(0,.38,.41,1.54,h,0xff702b,a);
    shards(0,.12,.31,t,17,1.57,1.22,6.1,gold,rose,.46);
    ground(0,0,t,.84);
  }
  function sword(skill,t,index,airborne) {
    const u=t/strokes[skill],r=ease(u);
    switch(skill) {
      case 'plunge':
        cut([-.38,3.44,.14,1.44,2.44,.53,1.39,.57,.64,.42,.04,.53],-.46,tide,t/.31,ice,.36);
        ground(0,0,t,1.27,0,true);
        ring(0,.058,0,.45+r*2.31,.18*(1-u),ice,fade(u,.21,.97),0,1,.66);
        for(const side of [-1,1]){
          const dx=side*(1.65+1.35*r);
          cut([0,.04,.23,dx*.58,.17,.38,dx*.91,.14,.39,dx,1.04+r,.18],side*.26,jade,u,lemon);
          shards(dx*.55,.11,.33,t,17,side>0?1.12:2.02,1.29,5.72,aqua,lemon,.59,9);
        }
        star(.21,.27,.62,1.37,.08,ice,fade(u,.08,.53));
        break;
      case 'riposte':
        cut([-1.73,.16,.01,.63,.11,.75,2.24,1.21,.66,3.1,2.54,.09],.32,jade,u,white);
        cut([-.85,2.72,.21,1.14,2.16,.68,1.84,.63,.59,3.13,.19,.33],-.3,sun,t/.35,ice);
        streaks(.59,1.11,u,17,3.86,.24,.93,lemon);
        star(1.55,1.13,.71,1.34,.46,lemon,fade(u,.09,.49));
        shards(1.63,1.09,.66,t,24,.22,2.47,7.73,gold,aqua,.46,5);
        break;
      case 'bloom':frost(t);break;
      case 'solstice':whirl(t,index);break;
      case 'starfall':meteor(t,index);break;
      case 'air2':
        cut([-.73,.21,.39,1.32,-.11,.74,2.97,1.58,.46,1.39,3.16,.14],.389,jade,u,gold);
        shards(1.64,1,.39,t,13,1.54,2,6.3,ice,aqua,.36);
        break;
      case 'air3':
        cut([-.83,2.26,.12,1.42,3,.52,2.81,1.52,.59,1.63,-oy+.1,.28],-.5,tide,u,gold);
        streaks(1.68,1.22,u,13,1.92,-1.42,1.47,lemon);
        break;
      case 'z1':
        cut([-.46,.08,.39,.95,.06,.75,2.13,1.04,.62,2.48+r*.17,2.59,.03],.37,tide,u,0,.54);
        shards(1.4,.61,.36,t,10,.97,1.34,5.7,ice,aqua,.27,4);
        break;
      case 'z2':
        cut([-.48,2.29,.1,.97,2.34,.51,1.96,1.16,.65,2.54+r*.14,.051,.44],-.35,sky,u,0,.68);
        shards(1.58,1.35,.46,t,10,-.64,1.25,5.7,ice,blue,.25,4);
        break;
      case 'z3':
        cut(f=>{
          const p=(f-.73)*3.93+r*.26;
          return [2.47*Math.cos(p),1.24+.31*Math.sin(p)+.04*Math.cos(p),-1.09*Math.sin(p)];
        },.28,jade,u,0,-.12);
        streaks(.72,.93,u,10,2.33,.063,.42,aqua);
        break;
      case 'z4':
        cut([-.66,2.23,-.24,1.46,3.52,.29,2.84,1.71,.52,1.72+r*.13,.02,.4],-.53,tide,t/.34,gold,.53,.975);
        streaks(1.83,1.22,u,11,1.44,-1.33,1.02,lemon);
        ground(1.78,0,t,1.23,0,true);
        star(1.8,.14,.49,.76,.13,lemon,fade(u,.06,.46));
        break;
      case 'heavy':
        cut([-.55,.32,.33,1.47,-.21,.82,2.31,1.35,.32,1.97,2.6,-.25],.35,sky,u,gold);
        projectile(t);
        break;
      case 'dash':
        cut([-3.74,.27,.48,-1.41,.54,.63,1.05,.51,.45,3.24,1.49,-.18],.31,jade,u,lemon,-.3);
        cut([-3.29,1.23,-.24,-1.38,1.04,.13,1.02,.94,.41,3.33,.85,.14],-.105,tide,u);
        streaks(.53,.94,u,25,4.43,.095,1.61,ice);
        star(1.73,.96,.53,.89,.32,ice,fade(u,.12,.63));
        if(!airborne)ground(-.42,0,t,1,-1,true);
        break;
      case 'rise':
        cut([-.17,.04,.26,1.82,.08,.76,2.59,1.67,.54,1.21,3.87,-.24],.45,jade,t/.34,lemon,.34);
        cut(f=>{
          const p=6.03*f+r*.71;
          return [1.22+Math.cos(p)*.92,.18+f*3.33,-.73*Math.sin(p)];
        },-.136,tide,u);
        streaks(1.48,1.45,u,16,2.43,1.44,1.52,ice);
        shards(1.41,.12,.39,t,17,1.56,.8,10.2,aqua,lemon,.4,5);
        ground(1.19,0,t,.86,0,true);
        break;
      case 'air': {
        if(lane){
          cut([-.45,2.31,.22,1.71,2.7,.52,2.57,.92,.64,1.73,-.36,.38],-.39,sky,u,ice,.5);
          shards(1.6,.81,.43,t,12,-1.13,1.19,5.17,blue,lemon,.32);
          break;
        }
        const floor=-oy;
        cut([-.13,3.88,.1,1.12,2.85,.54,1.46,1.71,.64,1.41,floor+.04,.37],-.43,sky,t/.3,ice,.68,.99);
        streaks(1.34,1.71,u,22,2.63,-1.33,1.21,ice);
        ground(1.41,floor,t,1.46,0,true);
        for(let d=-1;d<=1;d+=2) {
          const l=d*(.66+1.27*ease(u*1.29));
          blade([1.41,floor+.11,.49,1.41+.26*l,floor+.02,.39,1.41+.8*l,floor+.18,.41,1.41+l,floor+.5+.46*r,.14],
            d*.14,jade,fade(u,.16,.86),.79*u*u,1);
        }
        star(1.41,floor+.21,.41,.97,.1,lemon,fade(u,.13,.52));
        break;
      }
      case 'ultimate':cleave(t);break;
    }
  }
  function beast(t,heavy) {
    if(heavy) {
      const u=t/.28;
      cut([.26,1.99,.42,1.5,1.9,.93,2.89,.21,.78,3.84,.08,.21],-.23,claw,u,gold);
      ground(2.6,0,t,1.1,1);
    }
    for(let i=0;i<3;i++) {
      const u=(t-i*.009)/.235;
      if(u<0) continue;
      const k=.27*i;
      cut([.16+k,1.66+i*.2,-.06,.9+k,1.63+i*.15,.3,1.64+k,.84+i*.09,.62,1.55+k,.13+i*.14,.41],
        -.169,claw,u,0,-.35);
    }
    shards(1.4,1.02,.39,t,8,-.83,.98,5.78,rose,0xff9866,.28,4);
  }

  function shadows(body,model,hero,crossing=false) {
    const floor=body.floor??0,height=body.y-floor;
    if(floor<0||height<-.01)return;
    const power=1/(1+height*.78);
    ox=body.x;oy=.025+floor;dir=1;
    const off=lane?lane(ox):0;
    function shade(x,z,rx,rz,strength) {
      quad(ink,0x061731,strength,x-rx,0,z-rz,x+rx,0,z-rz,x+rx,0,z+rz,x-rx,0,z+rz,glow);
    }
    const scale=(hero?1:model.asset==='beast'?1.77:1.41)*(1+height*.16);
    shade(.14,model.root.position.z-off-.08,1.52*scale,.79*scale,.58*power);
    shade(0,model.root.position.z-off+.03,1.02*scale,.5*scale,.64*power);
    if(lane&&hero&&!crossing&&height>.12){
      const a=sat((height-.12)*1.7);
      ring(0,.012,0,.46,.051,aqua,a*.86,body.phase*2,.75);
      ring(0,.014,0,.38,.025,ice,a*.71,-body.phase*2,.61);
    }
    if(lane&&!body.dead){
      const z=model.root.position.z-off;
      for(let i=1;i<=3;i++){
        const k=(i+height)*.23;
        shade(.81*k,z-.63*k,(1.08-.11*i)*scale,.46*scale,.32*power);
      }
    }
    if(height>.38||body.dead)return;
    for(const name of model.feet){
      const p=model.socket(name);
      if(p)shade(p.x-ox+body.face*.06,p.z-off,hero?.38:.52,hero?.24:.39,.88*sat(1.38-(p.y-floor)*3.2));
    }
  }
  function warning(foe) {
    if(foe.attack<=.5)return;
    ox=foe.style==='pounce'||foe.style==='rush'?foe.target:foe.x;oy=.038;dir=foe.face;
    const end=foe.reach,u=sat(foe.phase/foe.windup),s=.46+u*.38;
    const c=foe.heavy?0xff3926:0xff752d;
    quad(ink,0x950e28,(lane?.51:.32)+u*.3,0,0,-s,end,0,-s,end,0,s,0,0,s);
    quad(light,c,.4,0,0,-s,end*u,0,-s,end*u,0,s,0,0,s);
    for(const k of [-1,1]){
      const z=k*s;
      quad(light,c,.97,0,0,z,end,0,z,end,0,z-.064*k,0,0,z-.064*k);
      for(let j=0;j<4;j++) {
        const x=((u+j*.25)%1)*end;
        quad(light,0xffb34b,.86,x,0,z*.57,x+.26,0,0,x+.38,0,0,x+.12,0,z*.57);
      }
    }
    quad(light,lemon,.94,end-.04,0,-s,end,0,-s,end,0,s,end-.04,0,s);
    ring(.46,.02,.03,.35+.93*(1-u),.048,c,.87);
  }

  function guide(x,time,landing) {
    dir=1;
    if(landing){
      ox=landing.x;oy=landing.y+.054;
      const a=sat(landing.time*7),r=.48+.13*sat(landing.time);
      ring(0,0,0,r+.035,.138,0x092e56,a*.9,0,1,1,ink);
      ring(0,.006,0,r,.069,aqua,a);
      for(let i=0;i<3;i++)ring(0,.01,0,r+.14,.062,lemon,a,time*3+i*TAU/3,.2);
      star(0,.09,.02,.32,time,ice,a);
    }
    for(let i=1;i<islands.length;i++){
      const from=islands[i-1],to=islands[i];
      const strength=sat((x-from.right+6)/3)*sat((to.left+.72-x)*1.47);
      if(!strength)continue;
      ox=from.right-.59;oy=from.top+.041;
      for(let j=0;j<3;j++){
        const dx=.22*j-.25,a=strength*(.75+.24*Math.sin(time*5-j));
        for(const s of [-1,1]){
          const z=s*.36;
          quad(ink,0x183b66,a,dx-.149,0,z,dx-.01,0,z,dx+.24,0,0,dx+.08,0,0);
          quad(light,ice,a,dx-.089,.005,z,dx-.028,.005,z,dx+.19,.005,0,dx+.12,.005,0);
        }
      }
      for(let j=0;j<7;j++){
        const u=(time*.77+j/7)%1,h=Math.sin(u*Math.PI);
        const dx=(to.left-ox+.73)*u,dy=(to.top-oy)*u+1.48*h;
        star(dx,dy,-.29,.074+.04*h,time+j,aqua,.69*h*strength);
      }
      if(landing)continue;
      ox=to.left+.73;oy=to.top+.041;
      ring(0,0,0,.54,.047,ice,strength,time*1.8,.82);
      disc(0,0,0,.76,0,aqua,.58*strength,glow);
    }
  }

  function emit(event,skill,x,y,direction,amount=0,airborne=false) {
    let lifetime;
    switch(event) {
      case 'wind': lifetime=skill==='ultimate'?1.05:winds[skill];break;
      case 'slash': lifetime=skill==='heavy'?.72:strokes[skill];break;
      case 'step': lifetime=.46;break;
      case 'evade': if(lane)lifetime=.46;break;
      case 'rage': lifetime=1.32;break;
      case 'hit': lifetime=skill==='ultimate'?.51:.38;break;
      case 'attack': if(skill==='beast')lifetime=.29;break;
      case 'mark':lifetime=amount;break;
      case 'flare':lifetime=.46;break;
      case 'death':lifetime=1.62;break;
    }
    if(lifetime) effects.push({event,skill,x,y,direction,amount,airborne,lifetime,time:0,seed:Math.imul(++id,2654435761)});
  }
  function update(dt,duel,hero,beastModel) {
    const crossing=islands&&duel.room===1;
    if(crossing)guide(duel.hero.x,duel.clock,duel.landingPoint);
    shadows(duel.hero,hero,true,crossing);
    if(beastModel){
      shadows(duel.enemy,beastModel,false);
      warning(duel.enemy);
    }
    let count=0;
    for(const fx of effects) {
      if(fx.event==='wind'&&duel.hero.action?.id!==fx.skill)continue;
      if(fx.event==='mark'&&(duel.over||duel.enemy.dead))continue;
      const t=fx.time;
      fx.time+=dt;
      if(t>=fx.lifetime) continue;
      effects[count++]=fx;
      ox=fx.x;oy=fx.y;dir=fx.direction;seed=fx.seed;
      switch(fx.event) {
        case 'wind':
          if(fx.skill==='plunge'||fx.skill==='riposte'){
            if(duel.hero.action.index)break;
            ox=duel.hero.x;oy=duel.hero.y;
          }
          wind(fx.skill,t);
          break;
        case 'slash': sword(fx.skill,t,fx.amount,fx.airborne); break;
        case 'step': step(fx.skill,t,fx.amount); break;
        case 'evade':{
          const u=t/fx.lifetime,r=ease(u),a=fade(u,.08,.94);
          ring(0,.16+r*.37,0,.55+1.07*r,.087,ice,a,t*6,.85,.64);
          ring(0,.38+r*.56,0,.39+.86*r,.038,lemon,a,3+t*5,.87,.68);
          shards(.02,1,.27,t,16,1.57,TAU,4.95,ice,lemon,.45,1.7);
          star(.36,1.21,.62,.9+r*.47,r*.69,ice,fade(u,.06,.65));
          break;
        }
        case 'hit': impact(fx.skill,t); break;
        case 'attack':
          if(duel.enemy.style==='rush'){
            cut([-2.72,.64,.29,.83,.21,.88,2.68,.5,.77,3.21,1.45,.22],.26,claw,t/.29,gold);
            streaks(.42,.78,t/.29,19,3.15,.08,1.1,gold);
            ground(1.26,0,t,.93);
          }else beast(t,duel.enemy.heavy);
          break;
        case 'rage':{
          const a=fade(t,.41,1.31);
          ox=duel.enemy.x;oy=0;
          ring(0,.056,0,1.09+ease(t*2)*1.37,.11,rose,a);
          disc(0,.047,0,2.02,t,gold,a*.77,dial,ink);
          ascend(0,.17,t,4,3.17,31,gold,rose,a);
          shards(0,1.23,.32,t,31,1.57,TAU,6.81,rose,lemon,.81,4);
          break;
        }
        case 'mark':
          if(lane)ring(0,.026,0,1.01,.21,0x7b0929,.96,0,1,1,ink);
          ring(0,.032,0,.96,.074,rose,1);
          disc(0,.038,0,.94,t*2,0xc70929,.88,dial,ink);
          disc(0,.04,0,.94*t/fx.lifetime,t*2,gold,.72,dial);
          if(lane) {
            const u=t/fx.lifetime,soon=sat(1-(fx.lifetime-t)/.48);
            ring(0,.05,0,.96*u,.073,lemon,.84);
            ring(0,.053,0,.94,.107,lemon,soon);
            const y=.6-.32*soon;
            for(const side of [-1,1]){
              ray(0,y,.72,side*.19,.23,.079,0x780728,1);
              ray(0,y+.01,.73,side*.18,.21,.045,soon>.5?lemon:0xff7944,1);
            }
            haze(0,.23,.71,.74,.53,rose,.65*soon);
            ascend(0,.05,t,1.48,.16+u*u*1.28,12,gold,rose,.94);
          }
          break;
        case 'flare':fire(t);break;
        case 'death':
          if(t>.54){
            const f=fade(t,1.1,1.61);
            ascend(0,.04,t,3.2,2.84,48,lemon,aqua,f);
            haze(0,.63,.3,2.12,1.11,ice,.52*f*ease((t-.54)*1.9));
          }
          break;
      }
    }
    effects.length=count;
    ink.flush();
    light.flush();
  }
  return {emit,update,clear(){effects.length=0;if(lane)id=0;}};
}
