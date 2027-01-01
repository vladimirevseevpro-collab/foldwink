import fs from "fs";
// Compliant origami simulation (bars and hinges), after Ghassaei, Demaine & Gershenfeld 2018.
export function load(file,tol=3){
  const s=fs.readFileSync(file,"utf8");const segs=[];
  const at=(t,k)=>{const m=new RegExp(`(?:^|\\s)${k}="([^"]*)"`).exec(t);return m?m[1]:null};
  const kind={"#000000":"B","#0000FF":"V","#FF0000":"M","#FFFF00":"F","#00FF00":"C"};
  const ang=t=>(at(t,"opacity")??at(t,"stroke-opacity")??1)*Math.PI;
  for(const m of s.matchAll(/<line[^>]*>/g)){const t=m[0];segs.push({a:[+at(t,"x1"),+at(t,"y1")],b:[+at(t,"x2"),+at(t,"y2")],k:kind[at(t,"stroke").toUpperCase()],w:ang(t)})}
  for(const m of s.matchAll(/<rect[^>]*>/g)){const t=m[0],x=+at(t,"x"),y=+at(t,"y"),w=+at(t,"width"),h=+at(t,"height");const c=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];c.forEach((p,i)=>segs.push({a:p,b:c[(i+1)%4],k:"B",w:0}))}
  for(const m of s.matchAll(/<poly(?:line|gon)[^>]*>/g)){const t=m[0];const n=at(t,"points").trim().split(/[\s,]+/).map(Number);const c=[];for(let i=0;i<n.length;i+=2)c.push([n[i],n[i+1]]);if(t.startsWith("<polygon"))c.push(c[0]);for(let i=0;i+1<c.length;i++)segs.push({a:c[i],b:c[i+1],k:kind[(at(t,"stroke")||"#000000").toUpperCase()],w:ang(t)})}
  const V=[];const vid=p=>{let i=V.findIndex(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<tol);if(i<0){i=V.length;V.push(p)}return i};
  segs.forEach(q=>{vid(q.a);vid(q.b)});
  for(let i=0;i<segs.length;i++)for(let j=0;j<i;j++){const{a,b}=segs[i],{a:c,b:d}=segs[j];const D=(b[0]-a[0])*(d[1]-c[1])-(b[1]-a[1])*(d[0]-c[0]);if(Math.abs(D)<1e-6)continue;const t=((c[0]-a[0])*(d[1]-c[1])-(c[1]-a[1])*(d[0]-c[0]))/D,u=((c[0]-a[0])*(b[1]-a[1])-(c[1]-a[1])*(b[0]-a[0]))/D;if(t>-1e-3&&t<1.001&&u>-1e-3&&u<1.001)vid([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])])}
  const E=new Map();const key=(a,b)=>a<b?a+"_"+b:b+"_"+a;
  for(const q of segs){const A=q.a,B=q.b,L=Math.hypot(B[0]-A[0],B[1]-A[1]);if(L<tol)continue;const on=[];V.forEach((p,i)=>{const t=((p[0]-A[0])*(B[0]-A[0])+(p[1]-A[1])*(B[1]-A[1]))/L/L,d=Math.hypot(A[0]+t*(B[0]-A[0])-p[0],A[1]+t*(B[1]-A[1])-p[1]);if(d<tol&&t>-.01&&t<1.01)on.push([t,i])});on.sort((x,y)=>x[0]-y[0]);for(let i=0;i+1<on.length;i++){const a=on[i][1],b=on[i+1][1];if(a!=b&&!(E.has(key(a,b))&&q.k!="B"))E.set(key(a,b),{a,b,k:q.k,w:q.w})}}
  // faces by walking half-edges
  const nb=V.map(()=>[]);for(const e of E.values()){nb[e.a].push(e.b);nb[e.b].push(e.a)}
  nb.forEach((l,i)=>l.sort((p,q)=>Math.atan2(V[p][1]-V[i][1],V[p][0]-V[i][0])-Math.atan2(V[q][1]-V[i][1],V[q][0]-V[i][0])));
  const seen=new Set(),F=[];
  for(let i=0;i<V.length;i++)for(const j of nb[i]){if(seen.has(i+">"+j))continue;const f=[];let a=i,b=j;while(!seen.has(a+">"+b)){seen.add(a+">"+b);f.push(a);const l=nb[b];const n=l[(l.indexOf(a)-1+l.length)%l.length];a=b;b=n}
    let ar=0;f.forEach((p,k)=>{const q=f[(k+1)%f.length];ar+=V[p][0]*V[q][1]-V[q][0]*V[p][1]});if(ar>1)F.push(f)}
  const T=[];const area=(a,b,c)=>(V[b][0]-V[a][0])*(V[c][1]-V[a][1])-(V[b][1]-V[a][1])*(V[c][0]-V[a][0]);
  F.forEach((f)=>{const p=[...f];while(p.length>3){let best=-1,bl=1e18;for(let i=0;i<p.length;i++){const a=p[(i-1+p.length)%p.length],b=p[i],c=p[(i+1)%p.length];if(area(a,b,c)<1e-3)continue;if(p.some(q=>q!=a&&q!=b&&q!=c&&area(a,b,q)>=0&&area(b,c,q)>=0&&area(c,a,q)>=0))continue;const L=Math.hypot(V[a][0]-V[c][0],V[a][1]-V[c][1]);if(L<bl){bl=L;best=i}}if(best<0){p.length=0;break}const a=p[(best-1+p.length)%p.length],b=p[best],c=p[(best+1)%p.length];T.push([a,b,c]);if(!E.has(key(a,c)))E.set(key(a,c),{a,b:c,k:"F",w:0});p.splice(best,1)}if(p.length==3&&area(...p)>1e-3)T.push(p)});
  const xs=V.map(p=>p[0]),ys=V.map(p=>p[1]),x0=Math.min(...xs),y0=Math.min(...ys),S=Math.max(...xs)-x0;
  const uv=V.map(p=>[(p[0]-x0)/S,(p[1]-y0)/S]);
  return{uv,tri:T,edges:[...E.values()],faces:F.length};
}
export function sim(P,opt={}){
  const n=P.uv.length,X=new Float64Array(n*3),Vv=new Float64Array(n*3),Fo=new Float64Array(n*3);
  P.uv.forEach((p,i)=>{X[i*3]=(p[0]-.5)*2;X[i*3+1]=0;X[i*3+2]=(p[1]-.5)*2});
  const {EA=20,kc=.7,kp=.7,kf=.2,zeta=.45}=opt;
  const d=(a,b)=>Math.hypot(X[a*3]-X[b*3],X[a*3+1]-X[b*3+1],X[a*3+2]-X[b*3+2]);
  const bars=P.edges.map(e=>({a:e.a,b:e.b,l:d(e.a,e.b)}));bars.forEach(b=>{b.k=EA/b.l;b.c=2*zeta*Math.sqrt(b.k)});
  const cre=[];for(const e of P.edges){const o=P.tri.map((t,i)=>[t,i]).filter(([t])=>t.includes(e.a)&&t.includes(e.b));if(o.length!=2||e.k=="B")continue;
    // orient so that (3->4) runs along triangle 1
    let t1=o[0][0],t2=o[1][0];let i=t1.indexOf(e.a);let a=e.a,b=e.b;if(t1[(i+1)%3]!=b){[a,b]=[b,a]}
    const p1=t1.find(v=>v!=a&&v!=b),p2=t2.find(v=>v!=a&&v!=b);const L=d(a,b);
    cre.push({a,b,p1,p2,k:(e.k=="F"?kp:kc)*L,w:e.k=="M"?-e.w:e.k=="V"?e.w:0,th:0,kind:e.k,e})}
  const ang=(a,b,c)=>{const u=[0,1,2].map(k=>X[a*3+k]-X[b*3+k]),v=[0,1,2].map(k=>X[c*3+k]-X[b*3+k]);return Math.acos(Math.max(-1,Math.min(1,(u[0]*v[0]+u[1]*v[1]+u[2]*v[2])/Math.hypot(...u)/Math.hypot(...v))))};
  const tris=P.tri.map(t=>({t,a:[ang(t[2],t[0],t[1]),ang(t[0],t[1],t[2]),ang(t[1],t[2],t[0])]}));
  let w=0;for(const b of bars)w=Math.max(w,Math.sqrt(b.k));const dt=(1/(2*Math.PI*w))*.9;
  
  const cr=(ax,ay,az,bx,by,bz)=>[ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx];
  const nrm=(a,b,c)=>{const n=cr(X[b*3]-X[a*3],X[b*3+1]-X[a*3+1],X[b*3+2]-X[a*3+2],X[c*3]-X[a*3],X[c*3+1]-X[a*3+1],X[c*3+2]-X[a*3+2]);const l=Math.hypot(...n)||1e-9;return[n[0]/l,n[1]/l,n[2]/l]};
  const add=(i,v,s)=>{Fo[i*3]+=v[0]*s;Fo[i*3+1]+=v[1]*s;Fo[i*3+2]+=v[2]*s};
  function step(target){
    Fo.fill(0);
    for(const b of bars){const i=b.a*3,j=b.b*3;let dx=X[j]-X[i],dy=X[j+1]-X[i+1],dz=X[j+2]-X[i+2];const l=Math.hypot(dx,dy,dz)||1e-9;const f=b.k*(l-b.l)/l;
      const c=b.c;const fx=f*dx+c*(Vv[j]-Vv[i]),fy=f*dy+c*(Vv[j+1]-Vv[i+1]),fz=f*dz+c*(Vv[j+2]-Vv[i+2]);Fo[i]+=fx;Fo[i+1]+=fy;Fo[i+2]+=fz;Fo[j]-=fx;Fo[j+1]-=fy;Fo[j+2]-=fz}
    for(const q of cre){const n1=nrm(q.a,q.b,q.p1),n2=nrm(q.b,q.a,q.p2);const A=q.a*3,B=q.b*3;let ex=X[B]-X[A],ey=X[B+1]-X[A+1],ez=X[B+2]-X[A+2];const L=Math.hypot(ex,ey,ez)||1e-9;ex/=L;ey/=L;ez/=L;
      const c=cr(...n1,...n2);let th=Math.atan2(c[0]*ex+c[1]*ey+c[2]*ez,n1[0]*n2[0]+n1[1]*n2[1]+n1[2]*n2[2]);let df=th-q.th;while(df>Math.PI)df-=2*Math.PI;while(df<-Math.PI)df+=2*Math.PI;q.th+=df;
      const pr=p=>{const v=[X[p*3]-X[A],X[p*3+1]-X[A+1],X[p*3+2]-X[A+2]];const s=v[0]*ex+v[1]*ey+v[2]*ez;return[s/L,Math.sqrt(Math.max(1e-10,v[0]**2+v[1]**2+v[2]**2-s*s))]};
      const[s1,h1]=pr(q.p1),[s2,h2]=pr(q.p2);if(h1<1e-3||h2<1e-3)continue;
      const T=q.k*(target(q)-q.th);
      // dtheta/dp1 = -n1/h1 for this orientation (theta>0 when faces rise towards +normal)
      const g1=-T/h1*q.sg,g2=-T/h2*q.sg;add(q.p1,n1,g1);add(q.p2,n2,g2);add(q.a,n1,-g1*(1-s1));add(q.b,n1,-g1*s1);add(q.a,n2,-g2*(1-s2));add(q.b,n2,-g2*s2)}
    for(const {t,a} of tris){const n=nrm(...t);for(let i=0;i<3;i++){const p=t[(i+2)%3],q=t[i],r=t[(i+1)%3];const cur=ang(p,q,r);const D=kf*(a[i]-cur);const v1=[0,1,2].map(k=>X[p*3+k]-X[q*3+k]),v2=[0,1,2].map(k=>X[r*3+k]-X[q*3+k]);const l1=v1[0]**2+v1[1]**2+v1[2]**2,l2=v2[0]**2+v2[1]**2+v2[2]**2;if(l1<1e-9||l2<1e-9)continue;const c1=cr(...n,...v1).map(x=>x/l1),c2=cr(...n,...v2).map(x=>x/l2);
        // angle p-q-r grows when p moves along +(n x v1) and r along -(n x v2)
        add(p,c1,D);add(q,c1,-D);add(r,c2,-D);add(q,c2,D)}}
    let e=0;for(let i=0;i<n*3;i++){Vv[i]+=Fo[i]*dt;Vv[i]*=opt.drag??.9995;X[i]+=Vv[i]*dt;e+=Vv[i]**2}return e}
  cre.forEach(q=>q.sg=1);
  // find the sign of dtheta/dp1 numerically once
  return{X,Vv,cre,bars,step,dt,run(target,steps){let e;for(let i=0;i<steps;i++)e=step(target);return e},strain(){let m=0,s=0;for(const b of bars){const q=Math.abs(d(b.a,b.b)/b.l-1);m=Math.max(m,q);s+=q}return[m,s/bars.length]}};
}
