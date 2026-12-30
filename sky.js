// 시간(낮, 노을, 밤)과 날씨(비, 눈, 벚꽃, 안개). 둘은 따로 고르고 함께 적용됩니다
import * as THREE from 'three';
import { air, clock, canvasTex } from './items.js';
export const TIMES = { day: '낮', dusk: '노을', night: '밤' }, WEATHERS = { rain: '비', snow: '눈', petal: '벚꽃', fog: '안개' };
export const okEnv = e => ({ t: Object.hasOwn(TIMES, e?.t) ? e.t : 'day', w: Object.hasOwn(WEATHERS, e?.w) ? e.w : '' });
const T = {
  day: { sky: ['#6db9f2', '#b5e2ff', '#fdf1dd'], room: ['#f6c3a6', '#efb194', '#dd937c'], fog: '#c9ecff', hemi: ['#ffffff', '#e3d2a4', 2.15], sun: ['#fff0d6', 2.3, 9, 20, 12], tint: [1, 1, 1], in: { hemi: ['#ffffff', '#e39a86', 1.95], sun: ['#fff0d6', 1.9], tint: [1, 1, 1], lamp: 0, pane: '#bfeaf2' }, cloud: '#ffffff', grass: 1 },
  dusk: { sky: ['#6a6bb5', '#f3967f', '#ffd79c'], room: ['#d98d7d', '#c4716c', '#8f5666'], fog: '#f4b795', hemi: ['#ffd3bd', '#b97f78', 1.55], sun: ['#ff9950', 2.7, -15, 9, 11], tint: [1, .87, .78], in: { hemi: ['#ffd8bf', '#c9806f', 1.55], sun: ['#ffab66', 1.9], tint: [1, .9, .82], lamp: 3, pane: '#ffb27a' }, cloud: '#ffc2a8', grass: .86 },
  night: { sky: ['#0e173f', '#26336e', '#525a9c'], room: ['#3a3a68', '#302f59', '#232345'], fog: '#2e3a70', hemi: ['#93a8ff', '#3d426f', 1.2], sun: ['#aebfff', .8, -8, 18, 9], tint: [.74, .76, .98], in: { hemi: ['#b9b6ee', '#6d5568', 1.0], sun: ['#aebfff', .45], tint: [.86, .78, .8], lamp: 13, pane: '#33427f' }, cloud: '#56619f', grass: .42 },
};
const mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
const raw = c => { const k = new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace); return [k.r, k.g, k.b]; };

export function makeSky(scene, hemi, sun, zones) {
  const out = new THREE.Group(), lin = f => new THREE.Color(f); scene.add(out);
  const fog = new THREE.Fog('#c9ecff', 34, 75), room = new THREE.PointLight('#ffc98a', 0, 0, 1.7), post = new THREE.PointLight('#ffd28a', 0, 9, 1.7); scene.add(room, post);
  // 별, 달, 지는 해
  const sp = [], rnd = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(9); for (let i = 0; i < 420; i++) { const a = rnd() * 6.283, y = .06 + rnd() * .9, r = Math.sqrt(1 - y * y); sp.push(Math.sin(a) * r * 95, y * 95, Math.cos(a) * r * 95); }
  const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { clk: clock, px: { value: 1 } }, vertexShader: 'uniform float clk,px;varying float a;void main(){float s=fract(position.x*7.13+position.z*3.7);a=.55+.45*sin(clk*(1.+s*2.)+s*40.);gl_PointSize=px*(1.6+s*2.6);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.97,.86,a*smoothstep(.5,.2,d));}' })); out.add(stars);
  const glowT = canvasTex('glow', 128, 128, c => { const q = c.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.25, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 128, 128); });
  const glow = (c, s, o = 1) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.scale.setScalar(s); return m; };
  const disc = (c, r, x, y, z) => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshBasicMaterial({ color: c, fog: false })); g.add(glow(c, r * 6, .55), m); g.position.set(x, y, z); g.lookAt(0, 0, 0); out.add(g); return g; };
  const moon = disc('#fff4cf', 3.4, -30, 38, -66), low = disc('#ffdf9a', 6, 34, 17, -74);
  // 밤에 켜지는 창문과 가로등
  const lit = new THREE.MeshBasicMaterial({ color: '#ffd98c' }), wins = new THREE.Group(); for (const x of [-2.6, 2.6]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 1.18), lit); m.position.set(x, 1.75, -4.655); const h = glow('#ffb65c', 3.4, .38); h.position.set(x, 1.75, -4.3); wins.add(m, h); } { const m = new THREE.Mesh(new THREE.CircleGeometry(.2, 24), lit); m.position.set(0, 1.8, -4.572); wins.add(m); } out.add(wins);
  const bulbs = Array.from({ length: 6 }, () => { const b = new THREE.Group(); b.add(glow('#ffdc8a', 2.1, .8), new THREE.Mesh(new THREE.SphereGeometry(.203, 20, 14), new THREE.MeshBasicMaterial({ color: '#fff0b8' }))); out.add(b); return b; });
  // 집 안에서 보이는 창밖 색
  const pane = new THREE.MeshBasicMaterial({ color: '#bfeaf2' }), W = zones.in.userData.walls; { const a = new THREE.Mesh(new THREE.PlaneGeometry(3.28, 1.72), pane); a.position.set(.7, 1.655, .044); W[1].add(a); const b = new THREE.Mesh(new THREE.CircleGeometry(.715, 40), pane); b.position.set(-1.4, 1.55, .0945); W[2].add(b); }
  // 눈 쌓인 땅
  const white = new THREE.Mesh(new THREE.CircleGeometry(60, 48), new THREE.MeshLambertMaterial({ color: '#f6f9ff', transparent: true, opacity: .97, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, alphaMap: canvasTex('snowy', 256, 256, c => { c.fillStyle = '#f0f0f0'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 260; i++) { const v = 205 + rnd() * 50 | 0; c.fillStyle = `rgba(${v},${v},${v},.5)`; for (const [ox, oy, x, y, r] of [[rnd() * 256, rnd() * 256, 0, 0, 5 + rnd() * 20]]) for (const a of [0, 256, -256]) for (const b of [0, 256, -256]) { c.beginPath(); c.ellipse(ox + a, oy + b, r, r * .7, 0, 0, 7); c.fill(); } } }, [22, 22]) })); white.rotation.x = -Math.PI / 2; white.position.y = .006; white.receiveShadow = true; out.add(white);
  // 떨어지는 것들: 보는 곳을 따라다니며 끝없이 이어집니다
  const at = { value: new THREE.Vector3() }, px = { value: 1 }, FALL = 'uniform vec3 at;uniform float clk;vec3 fall(vec3 s,float v,float sw,float dr){float k=.7+.6*fract(s.x*9.7+s.z*5.3);vec3 L=vec3(24.,9.,24.),p=s*L;p.y=mod(p.y-clk*v*k,L.y);p.x+=clk*dr+sin(clk*1.3*k+s.z*40.)*sw;p.z+=cos(clk*1.1*k+s.x*40.)*sw;p.xz=at.xz+mod(p.xz-at.xz,L.xz)-L.xz*.5;return p;}';
  const seeds = (n, two) => { const v = [], e = []; for (let i = 0; i < n; i++) { const q = [rnd(), rnd(), rnd()]; v.push(...q); e.push(0); if (two) { v.push(...q); e.push(1); } } return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3)).setAttribute('e', new THREE.Float32BufferAttribute(e, 1)); };
  const U = { at, clk: clock, px, tint: air.tint }, sh = (vertexShader, fragmentShader) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: FALL + vertexShader, fragmentShader });
  const flake = (n, v, sw, dr, size, frag) => new THREE.Points(seeds(n), sh(`uniform float px;varying float r,n;void main(){vec3 p=fall(position,${v},${sw},${dr});vec4 q=viewMatrix*vec4(p,1.);r=clk*(1.+position.x*2.)+position.z*40.;n=smoothstep(.8,2.,-q.z);gl_PointSize=px*${size}*(.6+position.y*.7)/max(.5,-q.z);gl_Position=projectionMatrix*q;}`, frag));
  const FX = {
    rain: new THREE.LineSegments(seeds(1100, true), sh('attribute float e;varying float a;void main(){vec3 p=fall(position,11.,0.,.6);p.y+=e*.42;p.x-=e*.025;vec4 q=viewMatrix*vec4(p,1.);a=(.3+.5*e)*smoothstep(.6,1.6,-q.z);gl_Position=projectionMatrix*q;}', 'uniform vec3 tint;varying float a;void main(){gl_FragColor=vec4(vec3(.86,.93,1.)*mix(vec3(1.),tint,.5),a);}')),
    snow: flake('1000', '.9', '.35', '.15', '.085', 'uniform vec3 tint;varying float r,n;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(mix(vec3(1.),tint,.35),n*smoothstep(.5,.28,d)*.95);}'),
    petal: flake('700', '.62', '.7', '.45', '.15', 'uniform vec3 tint;varying float r,n;void main(){vec2 p=gl_PointCoord-.5;float c=cos(r),s=sin(r);p=vec2(p.x*c+p.y*s,p.y*c-p.x*s);p.y/=.35+.65*abs(cos(r*.8));float w=.24*(1.-smoothstep(.1,.46,abs(p.x)))+.05;float d=abs(p.y)-w;if(d>0.||abs(p.x)>.44||(p.x>.3&&abs(p.y)<(p.x-.3)*.5))discard;gl_FragColor=vec4(mix(vec3(1.,.67,.77),vec3(1.,.9,.94),p.x+.5)*mix(vec3(1.),tint,.6),n);}'),
  };
  for (const m of Object.values(FX)) { m.frustumCulled = false; m.renderOrder = 6; out.add(m); }
  // 비가 바닥에 튀는 동그라미
  const rip = new THREE.InstancedMesh(new THREE.RingGeometry(.075, .09, 18).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: 'uniform vec3 at;uniform float clk;varying float a;void main(){vec3 s=instanceMatrix[3].xyz;float q=clk*1.4+s.y*9.,k=fract(q);vec2 j=fract(s.xz*7.31+floor(q)*.618);vec2 w=at.xz+(j-.5)*15.;a=(1.-k)*.5;vec3 p=position*(.3+k*1.3);gl_Position=projectionMatrix*viewMatrix*vec4(p.x+w.x,.075,p.z+w.y,1.);}', fragmentShader: 'varying float a;void main(){gl_FragColor=vec4(.95,.98,1.,a);}' }), 110); { const M = new THREE.Matrix4(); for (let i = 0; i < 110; i++) rip.setMatrixAt(i, M.setPosition(rnd(), rnd(), rnd())); } rip.frustumCulled = false; out.add(rip); FX.rain.userData.with = rip;

  let env = okEnv(), z = 'out';
  return {
    get env() { return env; },
    apply(e, zone, lamps = []) {
      env = okEnv(e); z = zone; const d = T[env.t], w = env.w, I = zone === 'in', q = I ? d.in : d;
      const gray = { day: '#a9bac7', dusk: '#b28f95', night: '#2a3358' }[env.t], mist = { day: '#e3ebee', dusk: '#e9c4b2', night: '#4a5480' }[env.t], g = { rain: .72, snow: .5, fog: .9, petal: 0 }[w] || 0, to = w === 'fog' ? mist : w === 'snow' ? mix(gray, '#ffffff', env.t === 'night' ? .1 : .45) : gray;
      let sky = I ? d.room : d.sky.map(c => mix(c, to, g)); if (!I && w === 'petal') sky = sky.map(c => mix(c, '#ffc9d8', .16)); const fc = mix(d.fog, to, w === 'fog' ? 1 : g);
      scene.background = canvasTex('bg' + (I ? 'in' + env.t : env.t + w), 4, 256, (c, W0, h) => { const l = c.createLinearGradient(0, 0, 0, h); l.addColorStop(0, sky[0]); l.addColorStop(.45, sky[1]); l.addColorStop(I ? 1 : .6, sky[2]); l.addColorStop(1, sky[2]); c.fillStyle = l; c.fillRect(0, 0, W0, h); });
      const range = w === 'fog' ? [3.5, 19] : w === 'rain' ? [16, 56] : w === 'snow' ? [14, 50] : [34, 75]; fog.color.set(fc); fog.near = range[0]; fog.far = range[1]; scene.fog = I ? null : fog;
      const ks = I ? (w === 'rain' || w === 'fog' ? .6 : 1) : { rain: .3, snow: .55, fog: .35 }[w] ?? 1, kh = I ? 1 : { rain: .86, snow: 1.02, fog: 1.02 }[w] ?? 1;
      hemi.color.set(q.hemi[0]); hemi.groundColor.set(q.hemi[1]); hemi.intensity = q.hemi[2] * kh; sun.color.set(q.sun[0]); sun.intensity = q.sun[1] * ks; if (I) sun.position.set(env.t === 'dusk' ? -4 : 3, 13, 1.2); else sun.position.set(...d.sun.slice(2));
      const kt = I ? 1 : { rain: .9, fog: .97 }[w] ?? 1; air.tint.value.set(...q.tint).multiplyScalar(kt); air.fogC.value.set(...raw(fc)); air.fogR.value.set(...(I ? [400, 500] : range));
      out.visible = !I; stars.visible = env.t === 'night' && !['rain', 'snow', 'fog'].includes(w); moon.visible = env.t === 'night' && w !== 'fog' && w !== 'rain'; low.visible = env.t === 'dusk' && w !== 'fog' && w !== 'rain' && w !== 'snow'; wins.visible = env.t !== 'day'; lit.color.set(env.t === 'night' ? '#ffd98c' : '#ffc27a'); white.visible = w === 'snow'; white.material.emissive.set({ day: '#30343c', dusk: '#4a3438', night: '#3c4a86' }[env.t]);
      for (const [k, m] of Object.entries(FX)) { m.visible = k === w; if (m.userData.with) m.userData.with.visible = k === w; }
      room.position.set(...(I ? [0, 2.3, 0] : [0, 2.3, -3.4])); room.intensity = I ? d.in.lamp : env.t === 'night' ? 7 : env.t === 'dusk' ? 2 : 0;
      const on = env.t === 'day' || I ? [] : lamps; bulbs.forEach((b, i) => { b.visible = !!on[i]; if (on[i]) b.position.set(on[i].x, 2.05, on[i].z); }); post.intensity = on[0] ? (env.t === 'night' ? 9 : 3) : 0; if (on[0]) post.position.set(on[0].x, 2.2, on[0].z);
      pane.color.set(w === 'rain' || w === 'fog' || w === 'snow' ? mix(d.in.pane, to, .55) : d.in.pane);
      const o = zones.out.userData; o.clouds.children[0].material.color.set(mix(d.cloud, to, g * .7)); o.clouds.visible = w !== 'fog'; if (w === 'snow') o.blades.color.setRGB(3.4, 1.75, 5.5).multiplyScalar(d.grass); else o.blades.color.setScalar(d.grass * (w === 'rain' ? .85 : 1)); document.body.dataset.time = env.t; o.calm = env.t === 'night' || w === 'rain' || w === 'snow'; const b = zones.in.userData.beam; b.visible = env.t !== 'night' && !['rain', 'fog', 'snow'].includes(w); b.material.color.set(env.t === 'dusk' ? '#ff9a5c' : '#ffffff');
    },
    tick(center, h) { at.value.copy(center); px.value = h; stars.material.uniforms.px.value = Math.max(1, h / 1000); },
  };
}
