/* The background light. Nothing is recorded: every frame is computed.
   A matrix of cells covers the screen. Light strikes cells at random and each struck cell
   fades slowly. Strikes are a little more likely on one row and one column, so a cross emerges.
   calm:true is the website mode, calm:false is the full "into the matrix" mode. */
function startLight(canvas,opt){
  const gl=canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power'});
  if(!gl)return null;
  const o=Object.assign({cross:.35,bright:.42,speed:1.4,calm:true,cx:.5,cy:.3,day:0},opt);
  const VS='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS=`precision highp float;
uniform vec2 res,grid,ctr;uniform float cell,bright,t;uniform sampler2D cells,haze;
uniform vec4 ray[4];uniform vec3 rayc[4];uniform vec4 beam[6];uniform float glow,day;
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
void main(){
  vec2 px=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);
  vec2 g=px/cell,id=floor(g),f=fract(g);
  vec3 e=texture2D(cells,(id+.5)/grid).rgb;e*=e*4.;
  vec2 o=.5+.4*(vec2(h(id),h(id+71.3))-.5);
  float d=length(f-o)*cell;
  float r=max(cell*.17,.75);
  float tw=.75+.25*sin(t*(1.+2.*h(id+9.))+40.*h(id+3.));
  vec3 c=e*tw*exp(-d*d/(r*r))*(1.1+.9*h(id+5.));
  vec3 v=texture2D(haze,g/grid).rgb;v*=v*2.;v=v*vec3(1.05,.9,1.25)*2.1;
  c+=v*(.93+.14*h(px+fract(t)*61.));
  for(int i=0;i<4;i++){
    if(ray[i].z<=0.)continue;
    vec2 a=ctr,b=ray[i].xy-a;float L=length(b);vec2 q=px-a;
    float s=dot(q,b)/(L*L);
    if(s<0.||s>1.03)continue;
    float w=ray[i].w*mix(9.,1.2,s);
    float k=abs(q.x*b.y-q.y*b.x)/L/w;
    c+=rayc[i]*ray[i].z*exp(-k*k)*smoothstep(0.,.35,s)*(1.-smoothstep(1.,1.03,s))*mix(.35,1.,s*s);
  }
  vec2 q=px-ctr;float R=length(q),M=length(res)*.5,rr=R/M,an=atan(q.y,q.x);
  for(int i=0;i<6;i++){
    if(beam[i].z<=0.)continue;
    float da=abs(mod(an-beam[i].x+3.14159,6.28318)-3.14159);
    float wd=beam[i].y*(1.+.5*rr);
    float front=beam[i].w,lead=1.-smoothstep(front-.28,front,rr),tail=smoothstep(front-1.25,front-.35,rr);
    float grain=.88+.24*h(id+17.);
    c+=mix(vec3(1.,.90,.74),vec3(.80,.72,1.),smoothstep(0.,.75,rr))*beam[i].z*exp(-da*da/(wd*wd))*lead*tail*exp(-rr*1.5)*smoothstep(.04,.34,rr)*grain;
  }
  c+=vec3(.86,.78,1.)*glow*(.22*exp(-rr*rr*1100.)+.07*exp(-rr*11.));
  // on paper the same light becomes ink: it takes away every colour but its own
  vec3 k=c*bright;float a=max(k.r,max(k.g,k.b));
  vec3 ink=vec3(.965,.957,.984)*mix(vec3(1.),pow(k/(a+1e-4),vec3(3.))*vec3(.9,.76,.82),(1.-exp(-a*1.15))*.85);
  vec2 u=(px-res*.5)/res;c*=1.-.55*dot(u,u)*2.;
  c=vec3(.024,.018,.040)+c*bright;
  c=1.-exp(-c*1.25);
  c=pow(c,vec3(.9));
  c=mix(c,ink,day);
  c+=(h(px+fract(t)*17.)-.5)/200.;
  gl_FragColor=vec4(c,1.);
}`;
  const sh=(k,s)=>{const x=gl.createShader(k);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x};
  let U={},tc,th;
  function setup(){
    const P=gl.createProgram();gl.attachShader(P,sh(gl.VERTEX_SHADER,VS));gl.attachShader(P,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(P);gl.useProgram(P);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.bindAttribLocation(P,0,'p');gl.vertexAttribPointer(gl.getAttribLocation(P,'p'),2,gl.FLOAT,false,0,0);
    U={};for(const n of ['res','grid','ctr','cell','bright','t','cells','haze','ray','rayc','beam','glow','day'])U[n]=gl.getUniformLocation(P,n);
    const tex=(u,f)=>{const x=gl.createTexture();gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,x);
      for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,f);
      for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);return x};
    tc=tex(0,gl.NEAREST);th=tex(1,gl.LINEAR);gl.uniform1i(U.cells,0);gl.uniform1i(U.haze,1);
  }
  let run=false,last=0,id=0,B=o.bright,S=o.speed,Q=o.cross,Y=o.day;
  setup();
  const R=Math.random,G=()=>Math.sqrt(-2*Math.log(1-R()))*Math.cos(6.2832*R());
  let W,H,dpr,cell,C,N,hc,hn,E,D,Z,V,B1,B2,streaks,patches,rays,time=0,clock=0,beams=[];
  function size(){
    const w=canvas.clientWidth||innerWidth,hh=canvas.clientHeight||innerHeight;
    dpr=Math.min(devicePixelRatio||1,2);
    cell=Math.max(3,Math.sqrt(w*hh/150000));
    W=w;H=hh;canvas.width=Math.round(w*dpr);canvas.height=Math.round(hh*dpr);
    C=Math.ceil(w/cell);N=Math.ceil(hh/cell);hc=Math.ceil(C/2);hn=Math.ceil(N/2);
    E=new Float32Array(C*N*3);D=new Uint8Array(C*N*3);
    Z=new Float32Array(hc*hn*3);V=new Float32Array(Z.length);B1=new Float32Array(Z.length);B2=new Uint8Array(Z.length);
    streaks=[];patches=[];rays=[];
    gl.viewport(0,0,canvas.width,canvas.height);
    for(let i=0;i<150;i++)step(.06);
  }
  // arms of the cross, in cells, from the crossing point
  const arm=()=>{return{x:o.cx*C|0,y:o.cy*N|0,up:o.cy*N*.86,down:(1-o.cy)*N*.88,side:Math.min(C*.42,N*.27)}};
  const violet=()=>{const k=R();return[.70+.22*k,.60+.22*k,1]};
  function spectral(h){ // thin-film colours: blue, cyan, white, gold, rose
    const c=x=>.5+.5*Math.cos(6.2832*(h+x));return[.35+.75*c(0),.35+.6*c(.33),.45+.75*c(.62)]}
  function hit(x,y,a,c,g=1){
    x|=0;y|=0;if(x<0||y<0||x>=C||y>=N)return;
    let i=(y*C+x)*3,j=((y>>1)*hc+(x>>1))*3;
    for(let k=0;k<3;k++){E[i+k]=Math.min(E[i+k]+a*c[k],4);Z[j+k]+=a*c[k]*.21*g}
  }
  function strike(cross){
    const A=arm(),vert=cross?R()<.5:R()<.5;let line,pos,len;
    if(cross){
      const off=R()<.6?0:G()*(R()<.75?1.6:5);
      if(vert){line=A.x+off;pos=A.y+(R()<.3?-R()*A.up:R()*A.down)}
      else{line=A.y+off;pos=A.x+(R()*2-1)*A.side}
      len=(vert?A.down:A.side)*(.15+.45*R());
    }else{
      line=(vert?A.x:A.y)+G()*(vert?C:N)*.27;pos=R()*(vert?N:C);len=(vert?N:C)*(.04+.14*R());
    }
    const dir=R()<.5?-1:1;
    streaks.push({vert,line,pos:pos-dir*len/2,dir,left:len,v:len/(.35+1.3*R()),a:cross?.5+.6*R():.22+.5*R()*R(),
      col:violet(),hue:R(),rainbow:R()<(cross?.16:.42),fill:cross?.55:.2+.4*R(),carry:0});
  }
  function patch(){
    // a ray leaves the crossing and strikes a small matrix of cells
    const A=arm(),th=R()*6.2832,r=Math.min(C,N)*(.22+.5*R());
    const x=A.x+Math.cos(th)*r*Math.min(1.5,Math.max(1,C/N)),y=A.y+Math.sin(th)*r,w=3+R()*13|0,h=2+R()*7|0;
    if(x<0||y<0||x>C||y>N)return;
    const P=matrix(x,y,!o.calm&&R()<.38?2+R()*3|0:1,!o.calm&&R()<.38?2+R()*2|0:1,R()*6.2832);if(o.calm){P.w=3+R()*4|0;P.h=2+R()*3|0;P.life=.35+.35*R();P.a=.6}patches.push(P);
    if(rays.length<(o.calm?2:4)&&R()<.6){const c=violet();rays.push({x:x*cell,y:y*cell,age:0,life:1.6+1.8*R(),a:.07+.12*R(),c})}
  }
  // a tiled matrix; each entry has a computed value, like a weight table
  function matrix(x,y,nx,ny,ph){const big=nx*ny>1;return{x,y,nx,ny,w:(big?4:5)+R()*(big?5:13)|0,h:(big?4:3)+R()*(big?4:9)|0,
    kind:R()*5|0,ph,fx:.4+R()*1.4,fy:.4+R()*1.4,a:1.15,age:0,life:.7+1.3*R(),hue:R(),carry:0}}
  function entry(p,i,j,bx,by){
    const d=Math.abs(i-j*p.w/p.h);
    switch(p.kind){
      case 0:return .5+.5*Math.sin(i*p.fx+p.ph+p.age*2)*Math.cos(j*p.fy-p.ph);      // smooth weights
      case 1:return Math.exp(-d*d*.5);                                              // near the diagonal
      case 2:return (i+j+bx+by)%2?1:.08;                                            // checkerboard
      case 3:return j<=(p.age*7+by)%p.h?1:.15;                                      // rows filling in
      default:return Math.abs(Math.sin(i*12.99+j*78.23+bx*37.7+by*11.1+p.ph)*43758.5)%1}} // random weights
  // the block at the crossing that a shaft comes out of: it lights with its shaft and goes out with it
  function source(){const p=matrix(0,0,1,1,R()*6.2832);p.w=p.h=5;return p}
  function emit(m,A){
    const p=m.m,env=Math.sin(Math.PI*Math.min(1,m.age/m.life))**.8,half=p.w>>1;p.age=m.age*.6;
    for(let j=0;j<p.h;j++)for(let i=0;i<p.w;i++){
      const x=A.x-half+i,y=A.y-half+j;if(x<0||y<0||x>=C||y>=N)continue;
      const v=entry(p,i,j,0,0)*env*(o.calm?.9:1.2),c=spectral(p.hue+v*.12),q=(y*C+x)*3;
      for(let k=0;k<3;k++)E[q+k]=Math.max(E[q+k],v*(.45*c[k]+.55*[.8,.7,1][k]))}
  }
  const pois=(rate,dt)=>{let n=rate*dt,k=n|0;return k+(R()<n-k?1:0)};
  function step(dt){
    time+=dt;clock+=dt/S;
    const breath=.76+.24*Math.sin(clock*.4),K=(run?Q:Q=o.cross)*breath;
    for(let n=pois(17*K,dt);n--;)strike(true);
    for(let n=pois(3.6,dt);n--;)strike(false);
    for(let n=pois(o.calm?.75:2.7,dt);n--;)patch();
    const A=arm();
    for(let n=pois(C*N/360,dt);n--;){const s=R()*R();hit(A.x+G()*C*.33,A.y+G()*N*.36,.15+.5*s,R()<.2?spectral(R()):violet())}
    streaks=streaks.filter(s=>{
      let d=Math.min(s.left,s.v*dt);s.left-=d;s.carry+=d;
      while(s.carry>=1){s.carry--;s.pos+=s.dir;
        if(R()<s.fill){const c=s.rainbow?spectral(s.hue+s.pos*.012):s.col,a=s.a*(.35+R()),l=s.line+(R()<.16?G()*1.5:0);
          s.vert?hit(l,s.pos,a,c):hit(s.pos,l,a,c)}}
      return s.left>0});
    patches=patches.filter(p=>{
      p.life-=dt;p.age+=dt;p.carry+=p.w*p.h*p.nx*p.ny*dt*1.3;
      while(p.carry>=1){p.carry--;
        const i=R()*p.w|0,j=R()*p.h|0,bx=R()*p.nx|0,by=R()*p.ny|0,v=entry(p,i,j,bx,by);
        if(v>.12)hit(p.x+1.5+(bx-p.nx/2)*(p.w+2)+i,p.y+1.5+(by-p.ny/2)*(p.h+2)+j,p.a*v*(.5+.8*R()),spectral(p.hue+v*.3+(bx+by)*.06),.6)}
      return p.life>0});
    rays=rays.filter(r=>(r.age+=dt)<r.life);
    // shafts leave the crossing one after another and thin out as they travel
    if(beams.length<(o.calm?1:2)&&pois(o.calm?.0735:.147,dt))
      beams.push({th:R()*6.2832,w:.035+.075*R(),turn:(R()-.5)*.16,a:.10+.11*R(),age:0,life:5+4*R(),m:source()});
    beams=beams.filter(m=>(m.age+=dt)<m.life);
    for(const m of beams)emit(m,A);
    const f=Math.exp(-dt/(o.calm?1.8:2.2)),z=Math.exp(-dt/2.9);
    for(let i=0;i<E.length;i++)E[i]*=f;
    for(let i=0;i<Z.length;i++)Z[i]*=z;
  }
  // spread light along a line in both directions; cost does not depend on the reach
  function spread(src,dst,n,m,sa,sb,q,gain){
    const g=(1-q)*gain;
    for(let b=0;b<m;b++)for(let k=0;k<3;k++){
      let s=0,i=b*sb+k;
      for(let a=0;a<n;a++,i+=sa){s=s*q+src[i];dst[i]+=s*g}
      s=0;i-=sa;
      for(let a=0;a<n;a++,i-=sa){dst[i]+=s*g;s=s*q+src[i]}
    }
  }
  function haze(){
    const X=3,Y=hc*3,L=Math.min(hn,hc*1.7),q=r=>Math.exp(-1/Math.max(1,r));
    const tone=C<N?.6:1; // narrow screens gather more haze
    V.fill(0);
    spread(Z,V,hn,hc,Y,X,q(L*.16),.55);           // columns
    spread(Z,V,hc,hn,X,Y,q(L*.16),.55);           // rows
    B1.fill(0);spread(V,B1,hc,hn,X,Y,q(L*.07),.5); // broad soft veil
    for(let i=0;i<V.length;i++){V[i]=V[i]*.36;}
    spread(B1,V,hn,hc,Y,X,q(L*.07),.62);
    for(let i=0;i<V.length;i++)B2[i]=Math.min(255,Math.sqrt(V[i]*.5*tone)*255);
  }
  function draw(){
    haze();
    for(let i=0;i<E.length;i++)D[i]=Math.min(255,Math.sqrt(E[i]*.25)*255);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
    gl.activeTexture(gl.TEXTURE0);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,C,N,0,gl.RGB,gl.UNSIGNED_BYTE,D);
    gl.activeTexture(gl.TEXTURE1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,hc,hn,0,gl.RGB,gl.UNSIGNED_BYTE,B2);
    gl.uniform2f(U.res,canvas.width,canvas.height);gl.uniform2f(U.grid,C,N);
    const A=arm();gl.uniform2f(U.ctr,(A.x+.5)*cell*dpr,(A.y+.5)*cell*dpr);
    gl.uniform1f(U.cell,cell*dpr);gl.uniform1f(U.bright,run?B:B=o.bright);gl.uniform1f(U.t,time%1000);gl.uniform1f(U.day,run?Y:Y=o.day);
    const a=new Float32Array(16),b=new Float32Array(12);
    rays.forEach((r,i)=>{const s=Math.sin(Math.PI*Math.pow(r.age/r.life,.5));a.set([r.x*dpr,r.y*dpr,r.a*s*s,dpr],i*4);b.set(r.c,i*3)});
    gl.uniform4fv(U.ray,a);gl.uniform3fv(U.rayc,b);
    const gb=new Float32Array(24);
    beams.forEach((m,i)=>{const k=m.age/m.life;gb.set([m.th+m.turn*k,m.w,m.a*Math.sin(Math.PI*Math.min(1,k))**.8,k*2.1],i*4)});
    gl.uniform4fv(U.beam,gb);gl.uniform1f(U.glow,.16+.05*Math.sin(clock*.9));
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  function loop(n){id=requestAnimationFrame(loop);const d=(n-last)/1000;if(d<.015)return;last=n;const g=1-Math.exp(-d*2.2);B+=(o.bright-B)*g;S+=(o.speed-S)*g;Q+=(o.cross-Q)*g;Y+=(o.day-Y)*Math.min(1,g*2.5);step(Math.min(d,.05)*S);draw()}
  let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(Math.abs(canvas.clientWidth-W)>1||Math.abs(canvas.clientHeight-H)>140){size();draw()}},150)});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(id)});
  canvas.addEventListener('webglcontextrestored',()=>{setup();gl.viewport(0,0,canvas.width,canvas.height);draw();if(run){last=performance.now();id=requestAnimationFrame(loop)}});
  size();draw();
  return{opt:o,draw,step,play(){if(!run){run=true;last=performance.now();id=requestAnimationFrame(loop)}},pause(){run=false;cancelAnimationFrame(id)},get running(){return run},
    mode(m){Object.assign(o,m);if(o.calm)patches=patches.filter(p=>p.nx*p.ny===1);if(!run)this.settle()},
    day(v){o.day=v?1:0;if(!run)draw()}, // 0 night, 1 paper
    settle(){for(let i=0;i<150;i++)step(.06);draw()}};
}
