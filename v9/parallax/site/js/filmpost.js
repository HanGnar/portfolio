import*as THREE from"three";const VS="varying vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }";const LUTS=`
uniform sampler2D tInv, tFwd;
float inv1(float v){ return texture2D(tInv, vec2(clamp(v, 0., 1.) * (1023. / 1024.) + .5 / 1024., .5)).r; }
float fwd1(float y){ float L = clamp((log2(max(y, 1e-10)) + 12.47393) / 16.500759, 0., 1.); return texture2D(tFwd, vec2(L * (1023. / 1024.) + .5 / 1024., .5)).r; }
vec3 inv3(vec3 c){ return vec3(inv1(c.r), inv1(c.g), inv1(c.b)); }
vec3 fwd3(vec3 y){ return vec3(fwd1(y.r), fwd1(y.g), fwd1(y.b)); }`;const PRE=`
uniform sampler2D tColor, tDepth; uniform vec2 fTexel; uniform float near, far, focus, cocK, maxCoc; varying vec2 vUv;
float lin(float d){ return near * far / (far - d * (far - near)); }
void main(){
  vec3 c = texture2D(tColor, vUv).rgb; vec2 o = fTexel * .5;   
  float d = min(min(texture2D(tDepth, vUv - o).r, texture2D(tDepth, vUv + vec2(o.x, -o.y)).r), min(texture2D(tDepth, vUv + vec2(-o.x, o.y)).r, texture2D(tDepth, vUv + o).r));
  float z = lin(d);   
  gl_FragColor = vec4(c, clamp(cocK * (z - focus) / z, -maxCoc, maxCoc));   
}`;const DOF=`
uniform sampler2D tIn; uniform vec2 texel; uniform float maxCoc; varying vec2 vUv;
const int N = 40;
void main(){
  vec4 c0 = texture2D(tIn, vUv); float cc = abs(c0.a);
  vec4 acc = vec4(c0.rgb, 1.); float nw = 0., nr = 0.;
  for (int i = 0; i < N; i++) {
    float fi = float(i) + .5, r = sqrt(fi / float(N)) * maxCoc, a = fi * 2.39996323;
    vec4 s = texture2D(tIn, vUv + vec2(cos(a), sin(a)) * r * texel);
    float sc = abs(s.a), cr = s.a < c0.a ? sc : min(sc, cc * 2. + 1.);   
    float w = smoothstep(r - 1., r + .5, cr);
    acc += vec4(s.rgb, 1.) * w;
    float nf = step(.8, -s.a) * step(s.a, c0.a - .5) * w; nw += nf; nr = max(nr, nf * sc);   
  }
  float within = max(1., float(N) * min(1., nr * nr / (maxCoc * maxCoc)));   
  
  gl_FragColor = vec4(acc.rgb / acc.a, clamp(2. * nw / within, 0., 1.) * smoothstep(.8, 2.4, nr));
}`;const TENT=`
uniform sampler2D tIn, tCoc; uniform vec2 texel; varying vec2 vUv;
void main(){   
  float c = texture2D(tCoc, vUv).a; vec4 acc = vec4(0.); float ws = 0.;
  for (int k = 0; k < 9; k++) {
    vec2 o = vec2(float(k - k / 3 * 3) - 1., float(k / 3) - 1.); float bw = (2. - abs(o.x)) * (2. - abs(o.y));
    float cn = texture2D(tCoc, vUv + o * texel).a, w = bw * (cn < c - .5 ? smoothstep(.5, 1.5, abs(cn)) : 1.);   
    acc += texture2D(tIn, vUv + o * texel) * w; ws += w;
  }
  gl_FragColor = acc / ws;
}`;const DOWN=`${LUTS}
uniform sampler2D tIn; uniform vec2 texel; uniform float th, knee, pre, E; varying vec2 vUv;
vec3 cut(vec3 c){ if (pre < .5) return c; c = inv3(c) / E;   
  float b = max(c.r, max(c.g, c.b)), s = clamp(b - th + knee, 0., 2. * knee); s = s * s / (4. * knee + 1e-4); return c * max(s, b - th) / max(b, 1e-4); }
void main(){
  vec3 c = cut(texture2D(tIn, vUv).rgb) * 4.;
  c += cut(texture2D(tIn, vUv + vec2(-1., -1.) * texel).rgb) + cut(texture2D(tIn, vUv + vec2(1., -1.) * texel).rgb)
     + cut(texture2D(tIn, vUv + vec2(-1., 1.) * texel).rgb) + cut(texture2D(tIn, vUv + vec2(1., 1.) * texel).rgb);
  gl_FragColor = vec4(c / 8., 1.);
}`;const UP=`
uniform sampler2D tIn, tAdd; uniform vec2 texel; varying vec2 vUv;
void main(){
  vec3 c = (texture2D(tIn, vUv + vec2(-1., 0.) * texel).rgb + texture2D(tIn, vUv + vec2(1., 0.) * texel).rgb
          + texture2D(tIn, vUv + vec2(0., -1.) * texel).rgb + texture2D(tIn, vUv + vec2(0., 1.) * texel).rgb) * 2.
          + texture2D(tIn, vUv + vec2(-1., -1.) * texel).rgb + texture2D(tIn, vUv + vec2(1., -1.) * texel).rgb
          + texture2D(tIn, vUv + vec2(-1., 1.) * texel).rgb + texture2D(tIn, vUv + vec2(1., 1.) * texel).rgb;
  gl_FragColor = vec4(c / 12. + texture2D(tAdd, vUv).rgb, 1.);
}`;const FIN=`
#include <common>
#include <dithering_pars_fragment>
${LUTS}
uniform sampler2D tSharp, tBlur, tCoc, tBloom, tDepth; uniform vec2 fTexel, hs; uniform float near, far, focus, cocK, maxCoc, bloomK, vig, aspect, E; varying vec2 vUv;
float coc(vec2 uv){ float d = texture2D(tDepth, uv).r, z = near * far / (far - d * (far - near)); return cocK * (z - focus) / z; }
void main(){
  
  float c0 = coc(vUv), m = abs(c0);
  if (c0 > 0.) for (int k = 0; k < 4; k++) { vec2 o = k == 0 ? vec2(fTexel.x, 0.) : k == 1 ? vec2(-fTexel.x, 0.) : k == 2 ? vec2(0., fTexel.y) : vec2(0., -fTexel.y); float cn = coc(vUv + o); if (cn < c0) m = min(m, abs(cn)); }
  
  vec2 q = vUv * hs - .5, i0 = floor(q), f = q - i0; vec4 b = vec4(0.); float ws = 0., cl = clamp(c0, -maxCoc, maxCoc);   
  for (int k = 0; k < 4; k++) {
    vec2 o = vec2(float(k - k / 2 * 2), float(k / 2)), uv = (i0 + o + .5) / hs;
    float w = (o.x > .5 ? f.x : 1. - f.x) * (o.y > .5 ? f.y : 1. - f.y) * (1e-4 + exp(-2. * abs(texture2D(tCoc, uv).a - cl)));
    b += texture2D(tBlur, uv) * w; ws += w;
  }
  b /= ws;
  float t = max(smoothstep(.8, 2.4, m), b.a);   
  vec3 c = mix(texture2D(tSharp, vUv).rgb, b.rgb, t);
  
  vec2 d = vUv - .5; float r = length(d * vec2(aspect, 1.)) / length(vec2(aspect, 1.) * .5);
  vec3 y0 = inv3(c), y1 = (y0 + E * bloomK * texture2D(tBloom, vUv).rgb) * (1. - vig * smoothstep(.35, 1.05, r));
  c += fwd3(y1) - fwd3(y0);
  gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
  #include <dithering_fragment>
}`;function agxCurve(y){const L=Math.min(1,Math.max(0,(Math.log2(Math.max(y,1e-10))+12.47393)/16.500759)),x2=L*L,x4=x2*x2;const c=15.5*x4*x2-40.14*x4*L+31.96*x4-6.868*x2*L+.4298*x2+.1191*L-.00232;const lin=Math.min(1,Math.pow(Math.max(0,c),2.2));return lin<=.0031308?12.92*lin:1.055*Math.pow(lin,1/2.4)-.055}function lut(f,n=1024){const data=new Uint16Array(n);for(let i=0;i<n;i++)data[i]=THREE.DataUtils.toHalfFloat(f(i/(n-1)));const t=new THREE.DataTexture(data,n,1,THREE.RedFormat,THREE.HalfFloatType);t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;return t}const invLUT=()=>lut(d=>{if(d<=0)return 0;let lo=-14,hi=4.03;for(let k=0;k<40;k++){const m=(lo+hi)/2;if(agxCurve(2**m)<d)lo=m;else hi=m}return 2**((lo+hi)/2)});const fwdLUT=()=>lut(L=>agxCurve(2**(L*16.500759-12.47393)));export function makePost(renderer){const HF={type:THREE.HalfFloatType,depthBuffer:false};const rtS=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,samples:4});rtS.isXRRenderTarget=true;rtS.texture.colorSpace=THREE.SRGBColorSpace;rtS.depthTexture=new THREE.DepthTexture(1,1,THREE.FloatType);const rtP=new THREE.WebGLRenderTarget(1,1,HF),rtD=new THREE.WebGLRenderTarget(1,1,HF),rtT=new THREE.WebGLRenderTarget(1,1,HF);const down=[0,1,2,3].map(()=>new THREE.WebGLRenderTarget(1,1,HF)),up=[0,1,2].map(()=>new THREE.WebGLRenderTarget(1,1,HF));const all=[rtS,rtP,rtD,rtT,...down,...up],luts={tInv:{value:invLUT()},tFwd:{value:fwdLUT()}},E={value:1.5};const geo=new THREE.BufferGeometry;geo.setAttribute("position",new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));const mk=(fs,u,extra={})=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:fs,uniforms:u,depthTest:false,depthWrite:false,toneMapped:false,...extra});const fTexel=new THREE.Vector2(1,1),lens={near:{value:.05},far:{value:400},focus:{value:20},cocK:{value:0},maxCoc:{value:10}};const mPre=mk(PRE,{tColor:{value:rtS.texture},tDepth:{value:rtS.depthTexture},fTexel:{value:fTexel},...lens});const mDof=mk(DOF,{tIn:{value:rtP.texture},texel:{value:new THREE.Vector2},maxCoc:lens.maxCoc});const mTent=mk(TENT,{tIn:{value:rtD.texture},tCoc:{value:rtP.texture},texel:{value:new THREE.Vector2}});const mDown=mk(DOWN,{tIn:{value:null},texel:{value:new THREE.Vector2},th:{value:3},knee:{value:1},pre:{value:0},E,...luts});const mUp=mk(UP,{tIn:{value:null},tAdd:{value:null},texel:{value:new THREE.Vector2}});const mFin=mk(FIN,{tSharp:{value:rtS.texture},tBlur:{value:rtT.texture},tCoc:{value:rtP.texture},tBloom:{value:up[0].texture},tDepth:{value:rtS.depthTexture},fTexel:{value:fTexel},hs:{value:new THREE.Vector2(1,1)},...lens,bloomK:{value:.05},vig:{value:.2},aspect:{value:1},E,...luts},{dithering:true});const quad=new THREE.Mesh(geo,mPre);quad.frustumCulled=false;const qs=new THREE.Scene;qs.add(quad);const qc=new THREE.Camera;const pass=(m,rt)=>{quad.material=m;renderer.setRenderTarget(rt);renderer.render(qs,qc)};let W=1,H=1;return{setSize(w,h){W=Math.max(1,Math.round(w));H=Math.max(1,Math.round(h));rtS.setSize(W,H);const hw=Math.max(1,W>>1),hh=Math.max(1,H>>1);rtP.setSize(hw,hh);rtD.setSize(hw,hh);rtT.setSize(hw,hh);down.forEach((rt,i)=>rt.setSize(Math.max(1,hw>>i+1),Math.max(1,hh>>i+1)));up.forEach((rt,i)=>rt.setSize(Math.max(1,hw>>i+1),Math.max(1,hh>>i+1)));mFin.uniforms.aspect.value=W/H;fTexel.set(1/W,1/H);mFin.uniforms.hs.value.set(hw,hh)},render(scene,cam,o){const fx=o.fx??1;renderer.setRenderTarget(rtS);renderer.render(scene,cam);const f=o.mm/10,A=f/o.N,maxC=.007*W/2*fx;lens.near.value=cam.near;lens.far.value=cam.far;lens.focus.value=o.focus;lens.cocK.value=A*f/Math.max(.3,o.focus-f)/3.6*W/2*fx;lens.maxCoc.value=Math.max(.01,maxC);pass(mPre,rtP);mDof.uniforms.texel.value.set(1/rtP.width,1/rtP.height);pass(mDof,rtD);mTent.uniforms.texel.value.set(1/rtD.width,1/rtD.height);pass(mTent,rtT);E.value=renderer.toneMappingExposure;let src=rtT;down.forEach((rt,i)=>{mDown.uniforms.tIn.value=src.texture;mDown.uniforms.texel.value.set(1/src.width,1/src.height);mDown.uniforms.pre.value=i?0:1;pass(mDown,rt);src=rt});for(let i=up.length-1;i>=0;i--){mUp.uniforms.tIn.value=src.texture;mUp.uniforms.tAdd.value=down[i].texture;mUp.uniforms.texel.value.set(1/src.width,1/src.height);pass(mUp,up[i]);src=up[i]}mFin.uniforms.bloomK.value=.05*fx;mFin.uniforms.vig.value=.2*fx;pass(mFin,null)},async compile(){if(!renderer.compileAsync)return;const scn=ms=>{const s=new THREE.Scene;ms.forEach(m=>{const q=new THREE.Mesh(geo,m);q.frustumCulled=false;s.add(q)});return s};const prev=renderer.getRenderTarget();renderer.setRenderTarget(rtP);const a=renderer.compileAsync(scn([mPre,mDof,mTent,mDown,mUp]),qc);renderer.setRenderTarget(null);const b=renderer.compileAsync(scn([mFin]),qc);renderer.setRenderTarget(prev);await Promise.all([a,b]).catch(()=>{})},dispose(){all.forEach(rt=>rt.dispose());[mPre,mDof,mTent,mDown,mUp,mFin].forEach(m=>m.dispose());Object.values(luts).forEach(u=>u.value.dispose());geo.dispose()}}}
