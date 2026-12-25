import{G as Q,V as K,E as le,Q as Yt,P as we,S as Se,O as he,M as N,C as ce,a as V,b as E,D as ue,A as Bt,c as ht,d as Mt,B as mt,F as Y,e as $,T as Kt,f as It,g as yt,h as Zt,i as Me,W as ft,L as X,H as gt,j as de,k as bt,l as G,m as be,n as ke,o as Ce,p as me,q as it,r as at,I as st,s as xe,t as pe,u as ct,v as Te,w as Qt,x as Ae,y as Vt,z as Pe,N as Fe}from"./three-CjoI4iKQ.js";(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const i of document.querySelectorAll('link[rel="modulepreload"]'))e(i);new MutationObserver(i=>{for(const o of i)if(o.type==="childList")for(const a of o.addedNodes)a.tagName==="LINK"&&a.rel==="modulepreload"&&e(a)}).observe(document,{childList:!0,subtree:!0});function s(i){const o={};return i.integrity&&(o.integrity=i.integrity),i.referrerPolicy&&(o.referrerPolicy=i.referrerPolicy),i.crossOrigin==="use-credentials"?o.credentials="include":i.crossOrigin==="anonymous"?o.credentials="omit":o.credentials="same-origin",o}function e(i){if(i.ep)return;i.ep=!0;const o=s(i);fetch(i.href,o)}})();class Et{state;constructor(t){this.state=t>>>0}reseed(t){this.state=t>>>0}next(){let t=this.state+=1831565813;return t=Math.imul(t^t>>>15,t|1),t^=t+Math.imul(t^t>>>7,t|61),((t^t>>>14)>>>0)/4294967296}range(t,s){return t+this.next()*(s-t)}int(t,s){return Math.floor(this.range(t,s+1))}}function Nt(u,t,s){let e=Math.imul(u,374761393)+Math.imul(t,668265263)+Math.imul(s,1442695041);return e=(e^e>>>13)>>>0,e=Math.imul(e,1274126177)>>>0,((e^e>>>16)>>>0)/4294967296}function St(u,t,s){const e=Math.floor(u),i=Math.floor(t),o=u-e,a=t-i,r=o*o*(3-2*o),n=a*a*(3-2*a),h=Nt(e,i,s),l=Nt(e+1,i,s),d=Nt(e,i+1,s),g=Nt(e+1,i+1,s);return h+(l-h)*r+(d-h)*n+(h-l-d+g)*r*n}function k(u,t,s){return u<t?t:u>s?s:u}function ot(u,t,s){const e=k((s-u)/(t-u),0,1);return e*e*(3-2*e)}function P(u,t,s){return u+(t-u)*s}class De{ctx=null;masterGain=null;noiseBuffer=null;pinkBuffer=null;windFilter=null;windGain=null;whistleFilter=null;whistleGain=null;carveFilter=null;carveGain=null;powderFilter=null;powderGain=null;volume=.7;muted=!1;initialized=!1;unlock(){this.initialized||this.initGraph(),this.ctx&&this.ctx.state==="suspended"&&this.ctx.resume()}setVolume(t){this.volume=k(t,0,1),this.masterGain&&this.ctx&&this.masterGain.gain.setTargetAtTime(this.muted?0:this.volume,this.ctx.currentTime,.03)}setMuted(t){this.muted=t,this.masterGain&&this.ctx&&this.masterGain.gain.setTargetAtTime(this.muted?0:this.volume,this.ctx.currentTime,.04)}initGraph(){const t=window.AudioContext||window.webkitAudioContext;if(!t)return;this.ctx=new t,this.initialized=!0,this.masterGain=this.ctx.createGain(),this.masterGain.gain.value=this.muted?0:this.volume,this.masterGain.connect(this.ctx.destination);const s=this.ctx.sampleRate,e=s*3;this.noiseBuffer=this.ctx.createBuffer(1,e,s),this.pinkBuffer=this.ctx.createBuffer(1,e,s);const i=this.noiseBuffer.getChannelData(0),o=this.pinkBuffer.getChannelData(0);let a=0,r=0,n=0,h=0,l=0,d=0,g=0;for(let v=0;v<e;v++){const w=Math.random()*2-1;i[v]=w,a=.99886*a+w*.0555179,r=.99332*r+w*.0750759,n=.969*n+w*.153852,h=.8665*h+w*.3104856,l=.55*l+w*.5329522,d=-.7616*d-w*.016898,o[v]=(a+r+n+h+l+d+g+w*.5362)*.11,g=w*.115926}const c=this.ctx.createBufferSource();c.buffer=this.pinkBuffer,c.loop=!0,this.windFilter=this.ctx.createBiquadFilter(),this.windFilter.type="bandpass",this.windFilter.frequency.value=260,this.windFilter.Q.value=1.15,this.windGain=this.ctx.createGain(),this.windGain.gain.value=0,c.connect(this.windFilter),this.windFilter.connect(this.windGain),this.windGain.connect(this.masterGain),c.start();const m=this.ctx.createBufferSource();m.buffer=this.noiseBuffer,m.loop=!0,this.whistleFilter=this.ctx.createBiquadFilter(),this.whistleFilter.type="bandpass",this.whistleFilter.frequency.value=1600,this.whistleFilter.Q.value=3.2,this.whistleGain=this.ctx.createGain(),this.whistleGain.gain.value=0,m.connect(this.whistleFilter),this.whistleFilter.connect(this.whistleGain),this.whistleGain.connect(this.masterGain),m.start();const f=this.ctx.createBufferSource();f.buffer=this.noiseBuffer,f.loop=!0;const p=this.ctx.createBiquadFilter();p.type="highpass",p.frequency.value=950,this.carveFilter=this.ctx.createBiquadFilter(),this.carveFilter.type="bandpass",this.carveFilter.frequency.value=2600,this.carveFilter.Q.value=1.9,this.carveGain=this.ctx.createGain(),this.carveGain.gain.value=0,f.connect(p),p.connect(this.carveFilter),this.carveFilter.connect(this.carveGain),this.carveGain.connect(this.masterGain),f.start();const b=this.ctx.createBufferSource();b.buffer=this.pinkBuffer,b.loop=!0,this.powderFilter=this.ctx.createBiquadFilter(),this.powderFilter.type="lowpass",this.powderFilter.frequency.value=620,this.powderGain=this.ctx.createGain(),this.powderGain.gain.value=0,b.connect(this.powderFilter),this.powderFilter.connect(this.powderGain),this.powderGain.connect(this.masterGain),b.start()}updateContinuous(t,s){if(!this.ctx||!this.windGain||!this.windFilter||!this.whistleGain||!this.whistleFilter)return;const e=this.ctx.currentTime;if(!s){this.windGain.gain.setTargetAtTime(.02,e,.15),this.whistleGain.gain.setTargetAtTime(0,e,.12),this.carveGain?.gain.setTargetAtTime(0,e,.08),this.powderGain?.gain.setTargetAtTime(0,e,.08);return}const i=k(t.speedKmh/125,0,1.2),o=t.isAirborne?1.25:1;this.windFilter.frequency.setTargetAtTime(210+i*680,e,.05),this.windGain.gain.setTargetAtTime(k(.04+i*i*.42*o,0,.65),e,.06);const a=k((t.speedKmh-55)/75,0,1);if(this.whistleFilter.frequency.setTargetAtTime(1350+a*1300,e,.06),this.whistleGain.gain.setTargetAtTime(a*a*.12*o,e,.06),t.isAirborne||t.speed<2.5)this.carveGain?.gain.setTargetAtTime(0,e,.04),this.powderGain?.gain.setTargetAtTime(0,e,.04);else{const r=t.groomFactor,n=1-r,h=t.iceFactor,l=k(.16+t.carveIntensity*.72+t.brake*1.15,0,1.65);this.carveFilter?.frequency.setTargetAtTime(1850+t.carveIntensity*1850+t.brake*1050+h*980,e,.04),this.carveFilter&&this.carveFilter.Q.setTargetAtTime(1.85+h*1.65,e,.06),this.carveGain?.gain.setTargetAtTime(k((r+h*.55)*l*i*.26,0,.42),e,.04),this.powderFilter?.frequency.setTargetAtTime(390+t.sprayIntensity*520+t.hockeyStopWall*380,e,.05),this.powderGain?.gain.setTargetAtTime(k((n*.85+t.brake*.92+t.hockeyStopWall*.45)*(.28+l*.72)*i*.48,0,.66),e,.05)}}playNearMiss(t,s){if(!this.ctx||!this.masterGain||!this.noiseBuffer)return;const e=this.ctx.currentTime,i=this.ctx.createBufferSource();i.buffer=this.noiseBuffer;const o=this.ctx.createBiquadFilter();o.type="bandpass",o.Q.value=3.6,o.frequency.setValueAtTime(2100+s*700,e),o.frequency.exponentialRampToValueAtTime(240,e+.23);const a=this.ctx.createGain();a.gain.setValueAtTime(.001,e),a.gain.linearRampToValueAtTime(.45+s*.28,e+.035),a.gain.exponentialRampToValueAtTime(.001,e+.25);const r=this.ctx.createStereoPanner?this.ctx.createStereoPanner():null;r?(r.pan.setValueAtTime(k(t*.75,-1,1),e),i.connect(o),o.connect(a),a.connect(r),r.connect(this.masterGain)):(i.connect(o),o.connect(a),a.connect(this.masterGain)),i.start(e,Math.random()*1.5,.27)}playLanding(t){if(!this.ctx||!this.masterGain||!this.pinkBuffer)return;const s=this.ctx.currentTime,e=k(t,.22,1),i=this.ctx.createOscillator();i.type="triangle",i.frequency.setValueAtTime(104+e*28,s),i.frequency.exponentialRampToValueAtTime(32,s+.19);const o=this.ctx.createGain();o.gain.setValueAtTime(.5*e,s),o.gain.exponentialRampToValueAtTime(.001,s+.21),i.connect(o),o.connect(this.masterGain),i.start(s),i.stop(s+.22);const a=this.ctx.createBufferSource();a.buffer=this.pinkBuffer;const r=this.ctx.createBiquadFilter();r.type="lowpass",r.frequency.setValueAtTime(480+e*520,s),r.frequency.exponentialRampToValueAtTime(210,s+.22);const n=this.ctx.createGain();n.gain.setValueAtTime(.46*e,s),n.gain.exponentialRampToValueAtTime(.001,s+.23),a.connect(r),r.connect(n),n.connect(this.masterGain),a.start(s,Math.random(),.24)}playJump(){if(!this.ctx||!this.masterGain||!this.pinkBuffer)return;const t=this.ctx.currentTime,s=this.ctx.createBufferSource();s.buffer=this.pinkBuffer;const e=this.ctx.createBiquadFilter();e.type="bandpass",e.Q.value=1.8,e.frequency.setValueAtTime(380,t),e.frequency.exponentialRampToValueAtTime(1250,t+.11);const i=this.ctx.createGain();i.gain.setValueAtTime(.18,t),i.gain.exponentialRampToValueAtTime(.001,t+.13),s.connect(e),e.connect(i),i.connect(this.masterGain),s.start(t,Math.random(),.14)}playCrash(){if(!this.ctx||!this.masterGain||!this.pinkBuffer)return;const t=this.ctx.currentTime,s=this.ctx.createOscillator();s.type="sawtooth",s.frequency.setValueAtTime(92,t),s.frequency.exponentialRampToValueAtTime(24,t+.32);const e=this.ctx.createGain();e.gain.setValueAtTime(.45,t),e.gain.exponentialRampToValueAtTime(.001,t+.35),s.connect(e),e.connect(this.masterGain),s.start(t),s.stop(t+.36);const i=this.ctx.createBufferSource();i.buffer=this.pinkBuffer;const o=this.ctx.createBiquadFilter();o.type="lowpass",o.frequency.setValueAtTime(780,t),o.frequency.exponentialRampToValueAtTime(140,t+.4);const a=this.ctx.createGain();a.gain.setValueAtTime(.55,t),a.gain.exponentialRampToValueAtTime(.001,t+.42),i.connect(o),o.connect(a),a.connect(this.masterGain),i.start(t,Math.random(),.45)}playFinishChime(){if(!this.ctx||!this.masterGain)return;const t=this.ctx.currentTime;[880,1318.5].forEach((e,i)=>{if(!this.ctx||!this.masterGain)return;const o=this.ctx.createOscillator();o.type="sine",o.frequency.setValueAtTime(e,t+i*.11);const a=this.ctx.createGain();a.gain.setValueAtTime(.001,t+i*.11),a.gain.linearRampToValueAtTime(.22,t+i*.11+.015),a.gain.exponentialRampToValueAtTime(.001,t+i*.11+.45),o.connect(a),a.connect(this.masterGain),o.start(t+i*.11),o.stop(t+i*.11+.48)})}}class Ee{camera;headlamp;headlampTarget;lightConeGroup=new Q;headlampPos=new K;headlampDir=new K(0,-.2,-1);headlampIntensity=0;currentRoll=0;currentPitch=-.22;currentYaw=0;currentEyeHeight=1.62;currentFov=68;springOffset=0;springVel=0;nearMissImpulseRoll=0;nearMissImpulseYaw=0;crashShake=0;chatterPhase=0;lampYaw=0;lampPitch=-.22;tmpEuler=new le(0,0,0,"YXZ");tmpQuat=new Yt;coneUniforms;constructor(t){this.camera=new we(68,t,.08,1900),this.headlamp=new Se(14216959,0,55,Math.PI/4.2,.72,1.25),this.headlampTarget=new he,this.headlamp.target=this.headlampTarget,this.coneUniforms={uIntensity:{value:0},uTime:{value:0}};const s=(o,a,r,n)=>{const h=new ce(a,o,24,1,!0);h.translate(0,-o*.5,0),h.rotateX(Math.PI*.5);const l=new V({transparent:!0,depthWrite:!1,blending:Bt,side:ue,uniforms:{uIntensity:this.coneUniforms.uIntensity,uTime:this.coneUniforms.uTime,uColor:{value:new E(n)},uLength:{value:o},uOpacity:{value:r}},vertexShader:`
          varying vec3 vLocalPos;
          varying vec3 vNormalView;
          varying vec3 vViewPos;
          void main() {
            vLocalPos = position;
            vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mvPos.xyz;
            vNormalView = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * mvPos;
          }
        `,fragmentShader:`
          uniform float uIntensity;
          uniform float uTime;
          uniform vec3 uColor;
          uniform float uLength;
          uniform float uOpacity;

          varying vec3 vLocalPos;
          varying vec3 vNormalView;
          varying vec3 vViewPos;

          void main() {
            if (uIntensity <= 0.002) discard;

            float zDist = -vLocalPos.z;
            float distNorm = clamp(zDist / uLength, 0.0, 1.0);

            // Fade smoothly right in front of goggles (0.5m -> 3.5m) and taper softly down the slope
            float nearFade = smoothstep(0.03, 0.16, distNorm);
            float farFade = pow(1.0 - distNorm, 1.95);

            // Soft grazing-edge feathering that stays luminous even when viewed near the cone apex
            vec3 V = normalize(vViewPos);
            float viewEdge = abs(dot(normalize(vNormalView), V));
            float softWall = smoothstep(0.0, 0.42, viewEdge + 0.18);

            // Swirling freezing air-mist turbulence streaming through the headlamp beam
            float mist1 = sin(vLocalPos.z * 0.38 - uTime * 6.5 + vLocalPos.x * 0.85) * 0.5 + 0.5;
            float mist2 = cos(vLocalPos.z * 0.72 - uTime * 10.2 - vLocalPos.y * 1.1) * 0.5 + 0.5;
            float mist = 0.72 + 0.28 * (mist1 * 0.6 + mist2 * 0.4);

            float alpha = nearFade * farFade * softWall * uIntensity * uOpacity * mist;
            gl_FragColor = vec4(uColor * alpha * 1.35, alpha);
          }
        `}),d=new N(h,l);return d.frustumCulled=!1,d.renderOrder=8,d},e=s(38,3.8,.24,14479615),i=s(46,9.2,.13,9224952);this.lightConeGroup.add(e,i),this.lightConeGroup.visible=!1}addToScene(t){t.add(this.headlamp),t.add(this.headlampTarget),t.add(this.lightConeGroup)}resize(t){this.camera.aspect=t,this.camera.updateProjectionMatrix()}reset(t){this.currentRoll=0,this.currentPitch=-.22,this.currentYaw=t.yaw,this.currentEyeHeight=1.62,this.springOffset=0,this.springVel=0,this.nearMissImpulseRoll=0,this.nearMissImpulseYaw=0,this.crashShake=0,this.lampYaw=t.yaw,this.lampPitch=-.2}applyNearMiss(t,s){this.nearMissImpulseRoll=-t*(.095+s*.085),this.nearMissImpulseYaw=t*(.042+s*.036)}applyCrash(){this.crashShake=1,this.springVel=-4.2}update(t,s,e,i,o){e.events.landedImpact>0&&(this.springVel-=1.8+e.events.landedImpact*4);const r=-58*this.springOffset-12*this.springVel;this.springVel+=r*t,this.springOffset=k(this.springOffset+this.springVel*t,-.58,.26);const n=Math.exp(-8.5*t);this.nearMissImpulseRoll*=n,this.nearMissImpulseYaw*=n,this.crashShake=Math.max(0,this.crashShake-t*2.2);const h=k((e.speedKmh-25)/105,0,1),l=k(i.focalMm-h*2.25-e.tuck*1.45-e.nearMissBoost*1.1,11.5,24),d=k(2*Math.atan(24/(2*l))*(180/Math.PI),52,104);this.currentFov=P(this.currentFov,d,k(t*6.5,0,1)),Math.abs(this.camera.fov-this.currentFov)>.02&&(this.camera.fov=this.currentFov,this.camera.updateProjectionMatrix());const g=P(1.62,1.12,e.tuck)-e.brake*.14;this.currentEyeHeight=P(this.currentEyeHeight,g,k(t*8.2,0,1));const c=28+e.speed*1.95+e.iceFactor*16;this.chatterPhase+=t*c;const m=e.isAirborne?0:(e.groomFactor+e.iceFactor*.65)*k(e.speedKmh/95,0,1)*(.003+e.carveIntensity*.004+e.tuck*.002),f=e.isAirborne?0:e.hockeyStopWall*.009,p=Math.sin(this.chatterPhase)*m+Math.sin(s*44)*f,b=Math.cos(s*39)*f*.85,v=Math.cos(this.chatterPhase*1.37)*m*.45+Math.sin(s*34)*f*1.25,w=this.crashShake*this.crashShake*.24,S=Math.sin(s*53)*w,M=Math.cos(s*61)*w,y=e.yaw-e.edgeAngle*.085+this.nearMissImpulseYaw;this.currentYaw=P(this.currentYaw,y,k(t*11,0,1));const C=e.isAirborne?k(e.vy*.018,-.1,.14):0,F=e.brake*.075*k(e.speedKmh/45,0,1),T=-.25-e.tuck*.055+F+C+this.springOffset*.24;this.currentPitch=P(this.currentPitch,T,k(t*7.8,0,1));const z=-e.edgeAngle*(.2+h*.12)-e.skidAngle*.08+this.nearMissImpulseRoll+v;this.currentRoll=P(this.currentRoll,z,k(t*7.8,0,1));const B=Math.cos(this.currentYaw),U=-Math.sin(this.currentYaw),I=e.edgeAngle*.36;this.camera.position.set(e.x+B*I+b+S,e.y+this.currentEyeHeight+this.springOffset+p+M,e.z+U*I),this.tmpEuler.set(this.currentPitch,this.currentYaw,this.currentRoll,"YXZ"),this.camera.quaternion.setFromEuler(this.tmpEuler),this.lampYaw=P(this.lampYaw,this.currentYaw,k(t*5,0,1)),this.lampPitch=P(this.lampPitch,this.currentPitch+.015,k(t*5,0,1)),this.headlampIntensity=o,this.headlamp.intensity=o*3.2,this.headlampPos.set(this.camera.position.x,this.camera.position.y+.26,this.camera.position.z),this.headlamp.position.copy(this.headlampPos);const x=Math.cos(this.lampPitch);this.headlampDir.set(-Math.sin(this.lampYaw)*x,Math.sin(this.lampPitch),-Math.cos(this.lampYaw)*x).normalize(),this.headlampTarget.position.copy(this.headlampPos).addScaledVector(this.headlampDir,28),this.headlampTarget.updateMatrixWorld(),this.lightConeGroup.visible=o>.01,this.lightConeGroup.visible&&(this.lightConeGroup.position.copy(this.headlampPos).addScaledVector(this.headlampDir,.35),this.tmpEuler.set(this.lampPitch,this.lampYaw,0,"YXZ"),this.tmpQuat.setFromEuler(this.tmpEuler),this.lightConeGroup.quaternion.copy(this.tmpQuat),this.coneUniforms.uIntensity.value=o,this.coneUniforms.uTime.value=s)}dispose(){this.lightConeGroup.traverse(t=>{t instanceof N&&(t.geometry.dispose(),Array.isArray(t.material)?t.material.forEach(s=>s.dispose()):t.material.dispose())})}}class Le{group=new Q;leftSkiPivot=new Q;rightSkiPivot=new Q;leftPolePivot=new Q;rightPolePivot=new Q;topsheetMat;edgeMat;snowDustMat;animRoll=0;animSkid=0;animSink=0;animAirPitch=0;animTuck=0;animBrake=0;landingSlap=0;landingVibration=0;snowCling=.08;chatterPhase=0;constructor(t){this.topsheetMat=new ht({map:t?.skiColorMap??null,roughnessMap:t?.skiRoughnessMap??null,normalMap:t?.skiNormalMap??null,normalScale:new Mt(.55,.55),roughness:.92,metalness:.28,envMapIntensity:1.25}),this.edgeMat=new ht({color:15660799,roughness:.11,metalness:.96,envMapIntensity:1.8,emissive:1187115,emissiveIntensity:.25}),this.snowDustMat=new ht({color:15791871,map:t?.skiSnowDustMap??null,alphaMap:t?.skiSnowDustMap??null,transparent:!0,opacity:.08,roughness:.88,metalness:.02,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-1});const s=new ht({color:1448998,roughness:.26,metalness:.78,envMapIntensity:1.35}),e=new ht({color:856344,roughness:.86,metalness:.05}),i=new ht({color:14238488,roughness:.36,metalness:.18,envMapIntensity:1.1}),o=new ht({map:t?.gloveColorMap??null,normalMap:t?.gloveNormalMap??null,normalScale:new Mt(.65,.65),roughnessMap:t?.gloveRoughnessMap??null,roughness:.88,metalness:.06,envMapIntensity:.85}),a=new ht({color:1844789,map:t?.gloveColorMap??null,normalMap:t?.gloveNormalMap??null,roughness:.78,metalness:.08}),r=this.createSkiGeometry(0),n=this.createSkiGeometry(.0022),h=this.createSkiEdgesGeometry(),l=()=>{const g=new Q,c=new N(r,this.topsheetMat),m=new N(h,this.edgeMat),f=new N(n,this.snowDustMat);return f.renderOrder=3,g.add(c,m,f),g};this.leftSkiPivot.add(l()),this.rightSkiPivot.add(l()),this.leftSkiPivot.position.set(-.23,-1.12,-.24),this.rightSkiPivot.position.set(.23,-1.12,-.24),this.group.add(this.leftSkiPivot,this.rightSkiPivot);const d=g=>{const c=new Q,m=new N(new $(.0078,.0052,1.28,10),s);m.position.set(0,-.56,0),c.add(m);const f=new N(new $(.0135,.0115,.02,12),this.edgeMat);f.position.set(0,-.005,0),c.add(f);const p=new N(new $(.0155,.0135,.16,12),e);p.position.set(0,.075,0),c.add(p);const b=new N(new $(.0175,.016,.022,12),e);b.position.set(0,.152,0),c.add(b);const v=new N(new $(.0178,.0178,.007,12),i);v.position.set(0,.142,0),c.add(v);const w=new N(new Kt(.032,.004,6,14,Math.PI*1.25),e);w.position.set(g*.016,.095,.022),w.rotation.set(.25,g*.55,g*.18),c.add(w);const S=new N(new Kt(.046,.006,6,16),e);S.rotation.x=Math.PI*.5,S.position.set(0,-1.06,0),c.add(S);const M=new N(new $(.015,.011,.014,10),i);M.position.set(0,-1.06,0),c.add(M);const y=new N(new It(.033,.04,6,12),o);y.scale.set(.92,1,1.12),y.position.set(g*.01,.068,.014),y.rotation.set(.12,0,-g*.08),c.add(y);const C=new N(new It(.013,.022,5,8),o);C.position.set(-g*.017,.092,-.005),C.rotation.set(-.22,0,g*.55),c.add(C);const F=new N(new It(.036,.13,6,12),a);F.position.set(g*.036,-.042,-.032),F.rotation.set(.42,0,g*.28),c.add(F);const T=new N(new $(.036,.038,.016,12),e);return T.position.set(g*.02,.018,-.01),T.rotation.set(.42,0,g*.28),c.add(T),c};this.leftPolePivot.add(d(-1)),this.rightPolePivot.add(d(1)),this.leftPolePivot.position.set(-.46,-.54,-.64),this.rightPolePivot.position.set(.46,-.54,-.64),this.group.add(this.leftPolePivot,this.rightPolePivot),this.group.traverse(g=>{g.frustumCulled=!1})}createSkiGeometry(t){const i=[],o=[],a=[];for(let n=0;n<=32;n++){const h=n/32,l=-h*1.7;let d=.05+Math.pow(h,1.55)*.025;if(h>.8){const b=(h-.8)/.2;d*=Math.sqrt(Math.max(.015,1-b*b))}const g=h>.67?Math.pow((h-.67)/.33,2.25)*.152:0,c=Math.sin(h*Math.PI)*.0085,m=g+c+t,f=P(.019,.0065,h),p=f*.24*(1-h*.55);i.push(-d,m,l,-d*.8,m+f,l,0,m+f+p,l,d*.8,m+f,l,d,m,l),o.push(0,h,.14,h,.5,h,.86,h,1,h)}for(let n=0;n<32;n++){const h=n*5,l=(n+1)*5;a.push(h+0,h+1,l+1,h+0,l+1,l+0),a.push(h+1,h+2,l+2,h+1,l+2,l+1),a.push(h+2,h+3,l+3,h+2,l+3,l+2),a.push(h+3,h+4,l+4,h+3,l+4,l+3)}const r=new mt;return r.setAttribute("position",new Y(i,3)),r.setAttribute("uv",new Y(o,2)),r.setIndex(a),r.computeVertexNormals(),r}createSkiEdgesGeometry(){const e=[],i=[],o=r=>{const n=e.length/3;for(let h=0;h<=32;h++){const l=h/32,d=-l*1.7;let g=.05+Math.pow(l,1.55)*.025;if(l>.8){const v=(l-.8)/.2;g*=Math.sqrt(Math.max(.015,1-v*v))}const c=l>.67?Math.pow((l-.67)/.33,2.25)*.152:0,m=Math.sin(l*Math.PI)*.0085,f=c+m,p=r*(g+.0044),b=r*(g-.0055);e.push(p,f-.002,d,p,f+.0072,d,b,f+.0088,d)}for(let h=0;h<32;h++){const l=n+h*3,d=n+(h+1)*3;r>0?(i.push(l,d,d+1,l,d+1,l+1),i.push(l+1,d+1,d+2,l+1,d+2,l+2)):(i.push(l,d+1,d,l,l+1,d+1),i.push(l+1,d+2,d+1,l+1,l+2,d+2))}};o(-1),o(1);const a=new mt;return a.setAttribute("position",new Y(e,3)),a.setIndex(i),a.computeVertexNormals(),a}attachToCamera(t){t.add(this.group)}reset(){this.animRoll=this.animSkid=this.animSink=this.animAirPitch=0,this.animTuck=this.animBrake=this.landingSlap=this.landingVibration=0,this.snowCling=.08,this.chatterPhase=0}triggerLanding(t){this.landingSlap=.16+t*.46,this.landingVibration=t,this.snowCling=k(this.snowCling+.28+t*.32,0,.95)}update(t,s){const e=k(t*12.5,0,1);this.animRoll=P(this.animRoll,s.edgeAngle,e),this.animSkid=P(this.animSkid,s.skidAngle,k(t*13.5,0,1)),this.animTuck=P(this.animTuck,s.tuck,k(t*9,0,1)),this.animBrake=P(this.animBrake,s.brake,k(t*11.5,0,1)),this.landingSlap*=Math.exp(-8.5*t),this.landingVibration*=Math.exp(-11*t);const i=1-s.groomFactor,o=s.isAirborne?0:(i*(.32+s.carveIntensity*.55)+this.animBrake*.75)*t*.72,a=k((s.speedKmh-50)/85,0,1)*t*.34+t*.04;this.snowCling=k(this.snowCling+o-a,.04,.92),this.snowDustMat.opacity=this.snowCling*.85;const r=s.isAirborne?-.15:i*.145;this.animSink=P(this.animSink,r,k(t*8,0,1));const n=s.isAirborne?k(.26+s.vy*.028,.08,.46):0;this.animAirPitch=P(this.animAirPitch,n,k(t*7.5,0,1)),this.chatterPhase+=t*(20+s.speed*.92+this.animBrake*8);const h=k(s.groomFactor+s.iceFactor*.5,0,1.3),l=s.isAirborne?0:h*k(s.speedKmh/95,.1,1.1)*(.0025+s.carveIntensity*.004+this.animBrake*.006)+this.landingVibration*.008,d=Math.sin(this.chatterPhase)*l,g=Math.sin(this.chatterPhase+.55)*l,c=-.96-this.animSink+this.animTuck*.19-this.landingSlap*.09,m=-.22+this.animTuck*.08-this.animBrake*.12,f=P(.23,.175,this.animTuck)+this.animBrake*.04,p=1-this.animTuck*.55,b=this.animSkid/1.24,v=-this.animRoll*.16*p-this.animSkid*.96,w=-this.animRoll*.56*p-b*.42,S=.24+this.animAirPitch-this.landingSlap*.16+this.animBrake*.08,M=this.animRoll*.068+b*.09;this.leftSkiPivot.position.set(-f,c+d,m-M),this.leftSkiPivot.rotation.set(S+d*1.6,v,w,"YXZ"),this.rightSkiPivot.position.set(f,c+g,m+M),this.rightSkiPivot.rotation.set(S+g*1.6,v,w,"YXZ");const y=P(.47,.3,this.animTuck)+this.animBrake*.05+this.landingSlap*.05,C=P(-.56,-.37,this.animTuck)+this.animBrake*.13+this.landingSlap*.13+Math.sin(this.chatterPhase*.35)*.004,F=P(-.66,-.53,this.animTuck)-this.animBrake*.05-this.landingSlap*.09,T=P(-.88,-1.52,this.animTuck)+this.animAirPitch*.38-this.animBrake*.24-this.landingSlap*.28,z=-this.animRoll*.15;this.leftPolePivot.position.set(-y,C,F),this.leftPolePivot.rotation.set(T,.2-this.animTuck*.26+this.animBrake*.14,.26+z+this.animTuck*.16),this.rightPolePivot.position.set(y,C,F),this.rightPolePivot.rotation.set(T,-.2+this.animTuck*.26-this.animBrake*.14,-.26+z-this.animTuck*.16)}dispose(){this.group.traverse(t=>{t instanceof N&&(t.geometry.dispose(),Array.isArray(t.material)?t.material.forEach(s=>s.dispose()):t.material.dispose())})}}const ut=2500,Ne=55,jt=1.6,Ht=12,Ft=32;class ze{x=0;y=0;z=0;vx=0;vy=0;vz=-12;yaw=0;edgeAngle=0;tuck=0;brake=0;skidAngle=0;speed=12;speedKmh=43.2;maxSpeedKmh=43.2;groomFactor=1;iceFactor=0;carveIntensity=0;sprayIntensity=0;hockeyStopWall=0;landingBurst=0;goggleSplashRate=0;isAirborne=!1;airtime=0;totalAirtime=0;crashed=!1;nearMissBoost=0;trailA=[];trailB=[];trailBounds=new yt(1e6,-1e6,1e6,-1e6);trailHead=0;events={landedImpact:0,jumped:!1,crashed:!1,nearMiss:null};nearMissEventObj={side:1,closeness:0,speedKmh:0};tmpNormal=new K;coyoteTimer=0;lastTrailX=0;lastTrailZ=0;lastGroundHeight=0;prevSlopePitch=0;skidDir=1;constructor(){for(let t=0;t<Ft;t++)this.trailA.push(new yt(0,99999,0,99999)),this.trailB.push(new yt(0,.2,0,0))}reset(t){this.z=0,this.x=t.getCenterX(0),this.y=t.getHeight(this.x,this.z),this.lastGroundHeight=this.y,this.vx=0,this.vy=0,this.vz=-14.5,this.yaw=0,this.edgeAngle=0,this.tuck=0,this.brake=0,this.skidAngle=0,this.speed=14.5,this.speedKmh=this.speed*3.6,this.maxSpeedKmh=this.speedKmh,this.groomFactor=1,this.iceFactor=0,this.carveIntensity=0,this.sprayIntensity=0,this.hockeyStopWall=0,this.landingBurst=0,this.goggleSplashRate=0,this.isAirborne=!1,this.airtime=0,this.totalAirtime=0,this.crashed=!1,this.nearMissBoost=0,this.coyoteTimer=0,this.prevSlopePitch=0,this.skidDir=1,this.lastTrailX=this.x,this.lastTrailZ=this.z,this.trailHead=0,this.trailBounds.set(1e6,-1e6,1e6,-1e6);for(let s=0;s<Ft;s++)this.trailA[s].set(0,99999,0,99999),this.trailB[s].set(0,.2,0,0);this.clearEvents()}clearEvents(){this.events.landedImpact=0,this.events.jumped=!1,this.events.crashed=!1,this.events.nearMiss=null}triggerNearMissBoost(){this.nearMissBoost=Math.min(1,this.nearMissBoost+.65);const t=-Math.sin(this.yaw),s=-Math.cos(this.yaw);this.vx+=t*3.2,this.vz+=s*3.2}step(t,s,e,i){if(this.crashed){this.vx*=Math.exp(-5*t),this.vz*=Math.exp(-5*t),this.speed=Math.hypot(this.vx,this.vz),this.speedKmh=this.speed*3.6,this.sprayIntensity=0,this.hockeyStopWall=0,this.landingBurst=Math.max(0,this.landingBurst-t*2.5),this.goggleSplashRate=0;return}e.getNormal(this.x,this.z,this.tmpNormal),this.groomFactor=e.getGroomFactor(this.x,this.z),this.iceFactor=e.getIceFactor(this.x,this.z);const o=1-this.groomFactor,a=this.isAirborne?0:s.brakeAmount,r=a<.15?s.tuckAmount:0;this.tuck=P(this.tuck,r,k(t*8.5,0,1)),this.brake=P(this.brake,a,k(t*11.5,0,1)),this.nearMissBoost=Math.max(0,this.nearMissBoost-t*.55),this.landingBurst=Math.max(0,this.landingBurst-t*2.6);const n=s.steer;Math.abs(n)>.08&&(this.skidDir=n>0?1:-1);const h=this.isAirborne?9:P(6.8,11.8,this.groomFactor)*P(1,.85,this.iceFactor);this.edgeAngle=P(this.edgeAngle,n,k(t*h,0,1));const l=this.brake*this.skidDir*1.24;this.skidAngle=P(this.skidAngle,l,k(t*11.5,0,1));const d=k(this.speed/18,.35,1.4),g=this.isAirborne?1.05:P(1.32,1.9,this.groomFactor)*P(1,.86,this.iceFactor)*(1-this.tuck*.22);this.yaw-=this.edgeAngle*g*d*t;const c=e.getCenterSlope(this.z),m=Math.atan2(-c,1),f=k(this.yaw-m,-1.08,1.08);this.yaw=m+f;const p=-Math.sin(this.yaw),b=-Math.cos(this.yaw),v=Math.cos(this.yaw),w=-Math.sin(this.yaw);if(this.isAirborne?this.coyoteTimer=Math.max(0,this.coyoteTimer-t):this.coyoteTimer=.13,s.consumeJump()&&this.coyoteTimer>0){const I=e.getKickerElevation(this.x,this.z)>.25?2.8:0;this.vy=Math.max(this.vy,0)+6.2+I,this.isAirborne=!0,this.coyoteTimer=0,this.events.jumped=!0}const S=25.5;if(this.isAirborne){const I=Math.exp(-.08*t),x=this.vx*v+this.vz*w,A=k(x*4.5,-16,16)*Math.abs(n)*t/Math.max(this.speed,1),H=Math.cos(A)*I,D=Math.sin(A)*I,L=this.vx;this.vx=L*H+this.vz*D,this.vz=this.vz*H-L*D,this.carveIntensity=P(this.carveIntensity,0,k(t*8,0,1)),this.sprayIntensity=P(this.sprayIntensity,0,k(t*12,0,1)),this.hockeyStopWall=P(this.hockeyStopWall,0,k(t*14,0,1)),this.goggleSplashRate=0}else{const I=S*this.tmpNormal.y*this.tmpNormal.x,x=S*this.tmpNormal.y*this.tmpNormal.z,A=this.tuck*10.2+this.nearMissBoost*9,H=P(3.4,5.2,this.groomFactor)+this.iceFactor*1.15;this.vx+=(I+p*(H+A))*t,this.vz+=(x+b*(H+A))*t;let D=this.vx*p+this.vz*b,L=this.vx*v+this.vz*w;const O=P(1,.56,this.iceFactor),R=P(3.6,10.8,this.groomFactor)*O*(1-this.brake*.58),W=Math.exp(-R*t),_=L;L*=W;const q=Math.abs(this.edgeAngle)*P(.24,.085,this.groomFactor),j=P(.0056,.0034,this.tuck),J=P(.26,.035,this.groomFactor)*P(1,.55,this.iceFactor),pt=this.brake*P(2.8,4.6,this.groomFactor)*P(1,.72,this.iceFactor),lt=J+q+pt+j*Math.max(0,D);D=Math.max(4.5,D*Math.exp(-lt*t)),this.vx=p*D+v*L,this.vz=b*D+w*L;const Ot=Math.abs(_)/Math.max(8,D),Lt=k(D/20,.15,1.15);this.carveIntensity=k(Math.abs(this.edgeAngle)*k(D/22,.2,1)+Ot*.85,0,1),this.hockeyStopWall=k(this.brake*Lt*(.95+o*.55)*(1-this.iceFactor*.35),0,1.5),this.sprayIntensity=k(this.carveIntensity*(.35+o*.98)+this.hockeyStopWall*1.15,0,1.65),this.goggleSplashRate=k(this.hockeyStopWall*(.65+o*.75)+o*this.carveIntensity*.62,0,1.5)}const M=this.x,y=this.z;this.x+=this.vx*t,this.z+=this.vz*t;const C=e.getCenterX(this.z),F=e.getGroomHalfWidth(this.z)+34,T=this.x-C;if(Math.abs(T)>F){const I=T>0?1:-1;this.x=C+I*F,this.vx*I>0&&(this.vx*=-.35)}const z=e.getHeight(this.x,this.z),B=Math.hypot(this.x-M,this.z-y),U=(z-this.lastGroundHeight)/Math.max(t,.001);if(this.isAirborne){if(this.vy-=S*t,this.y+=this.vy*t,this.airtime+=t,this.totalAirtime+=t,this.y<=z){const I=Math.max(0,U-this.vy);if(this.y=z,this.vy=U,this.isAirborne=!1,this.airtime>.14){const x=k(I/13.5,.22,1);this.events.landedImpact=x,this.landingBurst=Math.max(this.landingBurst,x),this.sprayIntensity=Math.min(1.65,this.sprayIntensity+x*1.25),this.goggleSplashRate=Math.min(1.5,this.goggleSplashRate+x*(.45+o*.85))}this.airtime=0}}else{const I=e.getKickerElevation(this.x,this.z),x=e.getKickerElevation(M,y);x>.7&&I<x-.15||this.prevSlopePitch>1.8&&U<this.prevSlopePitch-5.5?(this.vy=Math.max(this.prevSlopePitch*.92,5.2),this.isAirborne=!0,this.y+=this.vy*t,this.events.jumped=!0):(this.y=z,this.vy=U),this.prevSlopePitch=U}this.lastGroundHeight=z,this.speed=Math.hypot(this.vx,this.vz),this.speedKmh=this.speed*3.6,this.speedKmh>this.maxSpeedKmh&&(this.maxSpeedKmh=this.speedKmh),!this.isAirborne&&B>.01&&Math.hypot(this.x-this.lastTrailX,this.z-this.lastTrailZ)>=.72&&(this.pushTrailSample(v,w,o),this.lastTrailX=this.x,this.lastTrailZ=this.z),this.checkObstacles(i,v,w)}pushTrailSample(t,s,e){const o=this.x-t*.24,a=this.z-s*.24,r=this.x+t*.24,n=this.z+s*.24,h=k((.32+this.carveIntensity*.48+this.brake*.62+e*.36)*P(1,.45,this.iceFactor),.2,1),l=.16+this.brake*.34+e*.12;this.trailA[this.trailHead].set(o,a,r,n),this.trailB[this.trailHead].set(h,l,1,0),this.trailHead=(this.trailHead+1)%Ft;let d=1e6,g=-1e6,c=1e6,m=-1e6;for(let f=0;f<Ft;f++){if(this.trailB[f].z<.5)continue;const p=this.trailA[f],b=this.trailB[f].y*1.4,v=Math.min(p.x,p.z)-b,w=Math.max(p.x,p.z)+b,S=Math.min(p.y,p.w)-b,M=Math.max(p.y,p.w)+b;v<d&&(d=v),w>g&&(g=w),S<c&&(c=S),M>m&&(m=M)}this.trailBounds.set(d,g,c,m)}checkObstacles(t,s,e){for(let o=0;o<t.length;o++){const a=t[o],r=a.z-this.z;if(r>5||r<-5)continue;const n=a.x-this.x,h=n*n+r*r,l=a.radius+.36,d=a.radius+jt;if(h>d*d||this.y>a.y+a.height-.15)continue;const g=Math.sqrt(h);if(g<l){this.crashed=!0,this.events.crashed=!0,this.vx*=.15,this.vz*=.15;return}const c=a.kind==="tree"||a.kind==="rock"||a.kind==="lamp"||a.kind==="cannon";if(!a.nearMissed&&c&&this.speedKmh>=Ne&&r>-.6){a.nearMissed=!0;const m=n*s+r*e,f=Math.max(0,g-a.radius);this.nearMissEventObj.side=m>=0?1:-1,this.nearMissEventObj.closeness=k(1-f/jt,.15,1),this.nearMissEventObj.speedKmh=this.speedKmh,this.events.nearMiss=this.nearMissEventObj,this.triggerNearMissBoost()}}}}const Z=10;class Ie{renderer;quadScene=new Zt;quadCamera=new Me(-1,1,1,-1,0,1);quadMesh;sceneTarget;brightTarget;blurQ1;blurQ2;blurE1;blurE2;brightMat;blurMat;compositeMat;texelSizeBright=new Mt(1/640,1/360);texelSizeQ=new Mt(1/320,1/180);texelSizeE=new Mt(1/160,1/90);quality="high";isSoftwareGpu;constructor(t,s,e){this.renderer=t;const i=t.getContext(),o=i.getExtension("WEBGL_debug_renderer_info"),a=o?String(i.getParameter(o.UNMASKED_RENDERER_WEBGL)||""):"";this.isSoftwareGpu=/swiftshader|llvmpipe|software/i.test(a);const r=t.capabilities.isWebGL2&&!this.isSoftwareGpu?Math.min(2,t.capabilities.maxSamples||0):0;this.sceneTarget=new ft(s,e,{type:gt,minFilter:X,magFilter:X,depthBuffer:!0,samples:r});const n=Math.max(2,Math.floor(s*.5)),h=Math.max(2,Math.floor(e*.5));this.brightTarget=new ft(n,h,{type:gt,minFilter:X,magFilter:X,depthBuffer:!1});const l=Math.max(2,Math.floor(s*.25)),d=Math.max(2,Math.floor(e*.25));this.blurQ1=new ft(l,d,{type:gt,minFilter:X,magFilter:X,depthBuffer:!1}),this.blurQ2=new ft(l,d,{type:gt,minFilter:X,magFilter:X,depthBuffer:!1});const g=Math.max(2,Math.floor(s*.125)),c=Math.max(2,Math.floor(e*.125));this.blurE1=new ft(g,c,{type:gt,minFilter:X,magFilter:X,depthBuffer:!1}),this.blurE2=new ft(g,c,{type:gt,minFilter:X,magFilter:X,depthBuffer:!1}),this.texelSizeBright.set(1/Math.max(1,s),1/Math.max(1,e)),this.texelSizeQ.set(1/l,1/d),this.texelSizeE.set(1/g,1/c);const m=`
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `;this.brightMat=new V({depthTest:!1,depthWrite:!1,uniforms:{tInput:{value:this.sceneTarget.texture},uTexelSize:{value:this.texelSizeBright},uThreshold:{value:1.15}},vertexShader:m,fragmentShader:`
        uniform sampler2D tInput;
        uniform vec2 uTexelSize;
        uniform float uThreshold;
        varying vec2 vUv;

        vec3 extractBright(vec3 c) {
          float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
          float knee = uThreshold * 0.32;
          float soft = clamp(luma - uThreshold + knee, 0.0, 2.0 * knee);
          soft = (soft * soft) / max(4.0 * knee, 0.0001);
          float contrib = max(soft, luma - uThreshold) / max(luma, 0.0001);
          return min(c * contrib, vec3(6.5));
        }

        float karisW(vec3 c) {
          float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
          return 1.0 / (1.0 + l * 0.45);
        }

        void main() {
          vec2 d = uTexelSize * 0.75;
          vec3 c0 = extractBright(texture2D(tInput, vUv).rgb);
          vec3 c1 = extractBright(texture2D(tInput, vUv + vec2(-d.x, -d.y)).rgb);
          vec3 c2 = extractBright(texture2D(tInput, vUv + vec2( d.x, -d.y)).rgb);
          vec3 c3 = extractBright(texture2D(tInput, vUv + vec2(-d.x,  d.y)).rgb);
          vec3 c4 = extractBright(texture2D(tInput, vUv + vec2( d.x,  d.y)).rgb);

          float w0 = karisW(c0) * 1.4;
          float w1 = karisW(c1);
          float w2 = karisW(c2);
          float w3 = karisW(c3);
          float w4 = karisW(c4);

          vec3 avg = (c0 * w0 + c1 * w1 + c2 * w2 + c3 * w3 + c4 * w4) / max(w0 + w1 + w2 + w3 + w4, 0.0001);
          gl_FragColor = vec4(avg, 1.0);
        }
      `}),this.blurMat=new V({depthTest:!1,depthWrite:!1,uniforms:{tInput:{value:null},uDirection:{value:new Mt(1,0)}},vertexShader:m,fragmentShader:`
        uniform sampler2D tInput;
        uniform vec2 uDirection;
        varying vec2 vUv;

        void main() {
          vec3 sum = texture2D(tInput, vUv).rgb * 0.28;
          sum += texture2D(tInput, vUv + uDirection * 1.18).rgb * 0.25;
          sum += texture2D(tInput, vUv - uDirection * 1.18).rgb * 0.25;
          sum += texture2D(tInput, vUv + uDirection * 2.55).rgb * 0.11;
          sum += texture2D(tInput, vUv - uDirection * 2.55).rgb * 0.11;
          gl_FragColor = vec4(sum, 1.0);
        }
      `});const f=[];for(let p=0;p<Z;p++)f.push(new yt(0,0,.01,0));this.compositeMat=new V({depthTest:!1,depthWrite:!1,uniforms:{tScene:{value:this.sceneTarget.texture},tBloomTight:{value:this.blurQ2.texture},tBloomWide:{value:this.blurE2.texture},uHasWideBloom:{value:1},uBlurTier:{value:1},uAspect:{value:s/Math.max(1,e)},uTime:{value:0},uDistortion:{value:.55},uMotionBlur:{value:0},uChromatic:{value:.001},uBloomStrength:{value:.48},uFilmGrain:{value:.32},uExposure:{value:1.02},uGradeTint:{value:new E(1,1,1)},uGogglesEnabled:{value:1},uGoggleFrost:{value:0},uVisorSnow:{value:1},uVisorFlakes:{value:f},uNearMissFlash:{value:0}},vertexShader:m,fragmentShader:`
        #define FLAKE_COUNT ${Z}

        uniform sampler2D tScene;
        uniform sampler2D tBloomTight;
        uniform sampler2D tBloomWide;
        uniform float uHasWideBloom;
        uniform float uBlurTier;
        uniform float uAspect;
        uniform float uTime;
        uniform float uDistortion;
        uniform float uMotionBlur;
        uniform float uChromatic;
        uniform float uBloomStrength;
        uniform float uFilmGrain;
        uniform float uExposure;
        uniform vec3 uGradeTint;
        uniform float uGogglesEnabled;
        uniform float uGoggleFrost;
        uniform float uVisorSnow;
        uniform vec4 uVisorFlakes[FLAKE_COUNT]; // (uvX, uvY, radius, alpha)
        uniform float uNearMissFlash;

        varying vec2 vUv;

        float hash12(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }

        float frostNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
            mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        vec3 acesFilmic(vec3 x) {
          const float a = 2.51;
          const float b = 0.03;
          const float c = 2.43;
          const float d = 0.59;
          const float e = 0.14;
          return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
        }

        vec3 linearToSrgb(vec3 c) {
          vec3 lo = c * 12.92;
          vec3 hi = 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;
          return mix(lo, hi, step(vec3(0.0031308), c));
        }

        vec2 distortUv(vec2 uv, float k) {
          vec2 p = uv * 2.0 - 1.0;
          float scaleX = min(uAspect, 1.85) / 1.35;
          vec2 aspectP = vec2(p.x * scaleX, p.y);
          float r2 = dot(aspectP, aspectP);
          float k1 = k * 0.14;
          float k2 = k * 0.032;
          float maxR2 = scaleX * scaleX + 1.0;
          float zoom = 1.0 / (1.0 + k1 * maxR2 + k2 * maxR2 * maxR2);
          vec2 distorted = p * zoom * (1.0 + k1 * r2 + k2 * r2 * r2);
          return distorted * 0.5 + 0.5;
        }

        void main() {
          vec2 centered = vUv * 2.0 - 1.0;
          vec2 aspectCentered = vec2(centered.x * min(uAspect, 1.8) * 0.58, centered.y);
          float r = length(aspectCentered);
          float r2 = r * r;

          // 1. GoPro Wide-Angle Barrel Distortion
          vec2 baseUv = distortUv(vUv, uDistortion);

          // 2. Delicate Realistic Snow & Corner Frost on Goggle Visor (never obstructs center view!)
          float cornerFrost = 0.0;
          float flakeFrost = 0.0;
          float flakeSpec = 0.0;

          if (uGogglesEnabled > 0.5) {
            vec2 fUv = vUv * vec2(uAspect, 1.0);

            // Barely-perceptible ice frost tucked strictly into outer bezel corners
            if (uGoggleFrost > 0.015) {
              float n1 = frostNoise(fUv * 18.0);
              float n2 = frostNoise(fUv * 48.0 + vec2(3.7, 8.1));
              float crystal = n1 * 0.55 + n2 * 0.45;
              float cornerStart = 0.90 - uGoggleFrost * 0.22;
              float rimEdge = smoothstep(cornerStart, 1.24, r + (crystal - 0.5) * 0.24);
              cornerFrost = clamp(rimEdge * uGoggleFrost * 0.72 * uVisorSnow, 0.0, 0.52);
              baseUv += (vec2(n1, n2) - 0.5) * (cornerFrost * 0.0085);
            }

            // 6 discrete tiny translucent refracting wet snowflakes / droplets on the visor!
            vec2 aspectVec = vec2(uAspect, 1.0);
            for (int i = 0; i < FLAKE_COUNT; i++) {
              vec4 fl = uVisorFlakes[i];
              if (fl.w <= 0.01) continue;
              vec2 delta = (vUv - fl.xy) * aspectVec;
              float d = length(delta);
              float rad = fl.z;
              if (d < rad * 1.45) {
                // Organic slightly irregular wet snowflake/droplet rim
                float ang = atan(delta.y, delta.x);
                float wobble = 0.88 + 0.14 * sin(ang * 3.0 + float(i) * 2.1) + 0.08 * cos(ang * 5.0 - float(i));
                float effR = rad * wobble;
                float mask = smoothstep(effR, effR * 0.35, d) * fl.w;
                if (mask > 0.005) {
                  // Spherical convex optical refraction bending the world subtly through the wet drop
                  vec2 dropN = delta / max(effR, 0.0001);
                  baseUv -= dropN * (mask * 0.011 * (0.75 + uVisorSnow * 0.25));
                  // Translucent icy crystal interior (delicate, lets background shine through!)
                  flakeFrost = max(flakeFrost, mask * (0.20 + uVisorSnow * 0.08));
                  // Crisp tiny specular highlight on upper rim of melting snow droplet
                  float rimGlint = pow(clamp(dot(normalize(vec3(dropN, 0.65)), normalize(vec3(-0.35, 0.65, 0.7))), 0.0, 1.0), 18.0);
                  flakeSpec += rimGlint * mask * 0.55;
                }
              }
            }
            baseUv = clamp(baseUv, vec2(0.001), vec2(0.999));
          }

          // 3. Peripheral Radial Motion Blur (center 36% crystal sharp; outer edges stream > 65 km/h)
          float edgeMask = smoothstep(0.36, 1.15, r);
          float blurAmt = uMotionBlur * edgeMask * 0.074;

          // 4. Subtle Photorealistic Radial Chromatic Aberration (+ adrenaline flash on Near-Miss)
          vec2 radialDir = centered / max(length(centered), 0.0001);
          float caShift = smoothstep(0.18, 1.25, r2) * (uChromatic + uNearMissFlash * 0.0095);

          vec3 sceneColor;
          if (blurAmt > 0.0008) {
            vec3 acc = vec3(0.0);
            float wSum = 0.0;
            if (uBlurTier > 1.5) {
              const int TAPS_U = 8;
              for (int i = 0; i < TAPS_U; i++) {
                float fi = float(i) / float(TAPS_U - 1);
                float w = 1.0 - fi * 0.45;
                vec2 tapUv = baseUv - centered * (fi * blurAmt);
                acc.r += texture2D(tScene, clamp(tapUv + radialDir * caShift, vec2(0.001), vec2(0.999))).r * w;
                acc.g += texture2D(tScene, clamp(tapUv, vec2(0.001), vec2(0.999))).g * w;
                acc.b += texture2D(tScene, clamp(tapUv - radialDir * caShift, vec2(0.001), vec2(0.999))).b * w;
                wSum += w;
              }
            } else if (uBlurTier > 0.5) {
              const int TAPS_H = 6;
              for (int i = 0; i < TAPS_H; i++) {
                float fi = float(i) / float(TAPS_H - 1);
                float w = 1.0 - fi * 0.42;
                vec2 tapUv = baseUv - centered * (fi * blurAmt);
                acc.r += texture2D(tScene, clamp(tapUv + radialDir * caShift, vec2(0.001), vec2(0.999))).r * w;
                acc.g += texture2D(tScene, clamp(tapUv, vec2(0.001), vec2(0.999))).g * w;
                acc.b += texture2D(tScene, clamp(tapUv - radialDir * caShift, vec2(0.001), vec2(0.999))).b * w;
                wSum += w;
              }
            } else {
              const int TAPS_P = 4;
              for (int i = 0; i < TAPS_P; i++) {
                float fi = float(i) / float(TAPS_P - 1);
                float w = 1.0 - fi * 0.38;
                vec2 tapUv = baseUv - centered * (fi * blurAmt);
                acc.r += texture2D(tScene, clamp(tapUv + radialDir * caShift, vec2(0.001), vec2(0.999))).r * w;
                acc.g += texture2D(tScene, clamp(tapUv, vec2(0.001), vec2(0.999))).g * w;
                acc.b += texture2D(tScene, clamp(tapUv - radialDir * caShift, vec2(0.001), vec2(0.999))).b * w;
                wSum += w;
              }
            }
            sceneColor = acc / wSum;
          } else {
            sceneColor = vec3(
              texture2D(tScene, clamp(baseUv + radialDir * caShift, vec2(0.001), vec2(0.999))).r,
              texture2D(tScene, clamp(baseUv, vec2(0.001), vec2(0.999))).g,
              texture2D(tScene, clamp(baseUv - radialDir * caShift, vec2(0.001), vec2(0.999))).b
            );
          }

          // 5. Two-Level Circular Selective HDR Bloom Composite
          vec2 bloomUv = clamp(baseUv, vec2(0.001), vec2(0.999));
          vec3 bloomTight = texture2D(tBloomTight, bloomUv).rgb;
          vec3 bloom = bloomTight;
          if (uHasWideBloom > 0.5) {
            vec3 bloomWide = texture2D(tBloomWide, bloomUv).rgb;
            bloom = bloomTight * 0.56 + bloomWide * 0.44;
          }
          vec3 hdr = sceneColor + bloom * uBloomStrength;

          hdr *= uExposure * (1.0 + uNearMissFlash * 0.14);
          hdr *= uGradeTint;

          // 6. Delicate Visor Anti-Reflective Sheen, Translucent Snow Specks & Corner Frost
          if (uGogglesEnabled > 0.5) {
            float sheenArc = exp(-pow(length(centered - vec2(0.66, 0.78)) * 2.4, 2.0));
            hdr += vec3(0.055, 0.085, 0.13) * sheenArc * 0.20;

            float totalFrost = clamp(cornerFrost * 0.48 + flakeFrost, 0.0, 0.54);
            if (totalFrost > 0.001 || flakeSpec > 0.001) {
              vec3 frostTint = vec3(0.78, 0.88, 0.99) * (0.62 + dot(bloom, vec3(0.33)) * 0.55);
              hdr = mix(hdr, frostTint, totalFrost);
              hdr += vec3(0.95, 1.0, 1.12) * flakeSpec;
            }
          }

          // 7. ACES Filmic Tone Mapping
          vec3 color = acesFilmic(hdr);

          // 8. Soft Optical Vignette + Razor-Thin Sleek Ski-Goggles Frame
          float lensVig = 1.0 - smoothstep(0.68, 1.52, r) * 0.25;
          color *= lensVig;

          if (uGogglesEnabled > 0.5) {
            vec2 gPos = abs(centered);
            float noseBridge = exp(-pow(centered.x * 5.8, 2.0)) * smoothstep(-0.84, -1.03, centered.y) * 0.14;
            float superE = pow(pow(gPos.x * 0.995, 5.2) + pow(gPos.y * 1.015, 5.2), 1.0 / 5.2) + noseBridge;
            float frameEdge = smoothstep(0.974, 1.028, superE);
            float microBevel = smoothstep(0.964, 0.975, superE) * (1.0 - frameEdge);
            color += vec3(0.005, 0.007, 0.011) * microBevel;
            color = mix(color, vec3(0.008, 0.011, 0.016), frameEdge * 0.94);
          }

          // 9. Luminance-Weighted Dynamic Cinema Film Grain
          if (uFilmGrain > 0.001) {
            float gNoise = hash12(gl_FragCoord.xy + fract(uTime * 19.7) * 310.0) - 0.5;
            float luma = dot(color, vec3(0.299, 0.587, 0.114));
            float grainWeight = mix(0.65, 1.0, 1.0 - luma * 0.45);
            color += gNoise * (uFilmGrain * 0.036) * grainWeight;
          }

          // 10. Linear to sRGB Display Encoding
          color = linearToSrgb(clamp(color, 0.0, 1.0));
          gl_FragColor = vec4(color, 1.0);
        }
      `}),this.quadMesh=new N(new de(2,2),this.compositeMat),this.quadMesh.frustumCulled=!1,this.quadScene.add(this.quadMesh)}setQuality(t){if(this.quality=t,this.compositeMat.uniforms.uHasWideBloom.value=t==="performance"?0:1,this.compositeMat.uniforms.uBlurTier.value=t==="ultra"?2:t==="high"?1:0,this.renderer.capabilities.isWebGL2&&!this.isSoftwareGpu){const s=t==="performance"?0:Math.min(2,this.renderer.capabilities.maxSamples||0);if(this.sceneTarget.samples!==s){const e=this.sceneTarget.width,i=this.sceneTarget.height;this.sceneTarget.dispose(),this.sceneTarget=new ft(e,i,{type:gt,minFilter:X,magFilter:X,depthBuffer:!0,samples:s})}}}resize(t,s){const e=Math.max(2,Math.floor(t)),i=Math.max(2,Math.floor(s)),o=Math.max(2,Math.floor(e*.5)),a=Math.max(2,Math.floor(i*.5)),r=Math.max(2,Math.floor(e*.25)),n=Math.max(2,Math.floor(i*.25)),h=Math.max(2,Math.floor(e*.125)),l=Math.max(2,Math.floor(i*.125));this.sceneTarget.setSize(e,i),this.brightTarget.setSize(o,a),this.blurQ1.setSize(r,n),this.blurQ2.setSize(r,n),this.blurE1.setSize(h,l),this.blurE2.setSize(h,l),this.texelSizeBright.set(1/e,1/i),this.texelSizeQ.set(1/r,1/n),this.texelSizeE.set(1/h,1/l),this.compositeMat.uniforms.uAspect.value=e/i}lastDrawCalls=0;lastSceneDrawCalls=0;render(t,s,e){let i=0;this.renderer.setRenderTarget(this.sceneTarget),this.renderer.render(t,s),this.lastSceneDrawCalls=this.renderer.info.render.calls,i+=this.lastSceneDrawCalls;const o=e.bloomStrength*e.bloomScale;o>.004&&(this.brightMat.uniforms.tInput.value=this.sceneTarget.texture,this.brightMat.uniforms.uThreshold.value=e.bloomThreshold,this.quadMesh.material=this.brightMat,this.renderer.setRenderTarget(this.brightTarget),this.renderer.render(this.quadScene,this.quadCamera),i+=this.renderer.info.render.calls,this.quadMesh.material=this.blurMat,this.blurMat.uniforms.tInput.value=this.brightTarget.texture,this.blurMat.uniforms.uDirection.value.set(this.texelSizeQ.x,0),this.renderer.setRenderTarget(this.blurQ1),this.renderer.render(this.quadScene,this.quadCamera),i+=this.renderer.info.render.calls,this.blurMat.uniforms.tInput.value=this.blurQ1.texture,this.blurMat.uniforms.uDirection.value.set(0,this.texelSizeQ.y),this.renderer.setRenderTarget(this.blurQ2),this.renderer.render(this.quadScene,this.quadCamera),i+=this.renderer.info.render.calls,this.quality!=="performance"&&(this.blurMat.uniforms.tInput.value=this.blurQ2.texture,this.blurMat.uniforms.uDirection.value.set(this.texelSizeE.x,0),this.renderer.setRenderTarget(this.blurE1),this.renderer.render(this.quadScene,this.quadCamera),i+=this.renderer.info.render.calls,this.blurMat.uniforms.tInput.value=this.blurE1.texture,this.blurMat.uniforms.uDirection.value.set(0,this.texelSizeE.y),this.renderer.setRenderTarget(this.blurE2),this.renderer.render(this.quadScene,this.quadCamera),i+=this.renderer.info.render.calls));const a=Math.max(0,Math.min(1,(e.speedKmh-50)/76)),r=Math.max(0,Math.min(1,e.speedKmh/130)),n=this.compositeMat.uniforms;n.tScene.value=this.sceneTarget.texture,n.tBloomTight.value=this.blurQ2.texture,n.tBloomWide.value=this.blurE2.texture,n.uTime.value=e.time,n.uDistortion.value=e.distortion,n.uMotionBlur.value=a,n.uChromatic.value=45e-5+r*.00155,n.uBloomStrength.value=o,n.uFilmGrain.value=e.filmGrain,n.uExposure.value=e.exposure,n.uGradeTint.value.copy(e.gradeTint),n.uGogglesEnabled.value=e.gogglesEnabled?1:0,n.uVisorSnow.value=e.visorSnow,n.uGoggleFrost.value=e.goggleFrost,n.uVisorFlakes.value=e.visorFlakes,n.uNearMissFlash.value=e.nearMissFlash,this.quadMesh.material=this.compositeMat,this.renderer.setRenderTarget(null),this.renderer.render(this.quadScene,this.quadCamera),i+=this.renderer.info.render.calls,this.lastDrawCalls=i}dispose(){this.sceneTarget.dispose(),this.brightTarget.dispose(),this.blurQ1.dispose(),this.blurQ2.dispose(),this.blurE1.dispose(),this.blurE2.dispose(),this.brightMat.dispose(),this.blurMat.dispose(),this.compositeMat.dispose(),this.quadMesh.geometry.dispose()}}const dt=`
#ifndef MAX_LAMPS
#define MAX_LAMPS ${Ht}
#endif

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec3 hash32(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yxz + 33.33);
  return fract((p3.xxy + p3.yzz) * p3.zyx);
}

float valueNoise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash12(i);
  float b = hash12(i + vec2(1.0, 0.0));
  float c = hash12(i + vec2(0.0, 1.0));
  float d = hash12(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

vec3 noise2Grad(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  vec2 du = 6.0 * f * (1.0 - f);
  float a = hash12(i);
  float b = hash12(i + vec2(1.0, 0.0));
  float c = hash12(i + vec2(0.0, 1.0));
  float d = hash12(i + vec2(1.0, 1.0));
  float k0 = a;
  float k1 = b - a;
  float k2 = c - a;
  float k3 = a - b - c + d;
  return vec3(
    k0 + k1 * u.x + k2 * u.y + k3 * u.x * u.y,
    du.x * (k1 + k3 * u.y),
    du.y * (k2 + k3 * u.x)
  );
}

vec3 fbm2Grad3(vec2 p) {
  vec3 n1 = noise2Grad(p);
  mat2 r = mat2(0.8, 0.6, -0.6, 0.8);
  mat2 rt = mat2(0.8, -0.6, 0.6, 0.8);
  vec2 p2 = r * p * 2.04 + vec2(13.7, 29.1);
  vec3 n2 = noise2Grad(p2);
  vec2 g2 = rt * n2.yz * 2.04;

  vec2 p3 = r * p2 * 2.06 + vec2(31.3, 17.9);
  vec3 n3 = noise2Grad(p3);
  vec2 g3 = rt * (rt * n3.yz) * (2.04 * 2.06);

  return vec3(
    n1.x * 0.56 + n2.x * 0.29 + n3.x * 0.15,
    n1.yz * 0.56 + g2 * 0.29 + g3 * 0.15
  );
}

float fbm2(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 3; i++) {
    v += amp * valueNoise2(p);
    p = rot * p * 2.03 + vec2(17.1, 31.7);
    amp *= 0.5;
  }
  return v;
}

float miePhase(float cosTheta, float g) {
  float g2 = g * g;
  float denom = max(1.0 + g2 - 2.0 * g * cosTheta, 0.05);
  return (1.0 - g2) / (4.0 * 3.14159265 * pow(denom, 1.5));
}

/**
 * Shared height + distance atmospheric fog with Henyey-Greenstein Mie in-scattering.
 */
vec3 applyAlpineFog(
  vec3 color,
  vec3 worldPos,
  vec3 camPos,
  vec3 sunDir,
  vec3 fogColor,
  vec3 sunMieColor,
  float fogDensity,
  float heightFalloff,
  float mieStrength
) {
  vec3 rel = worldPos - camPos;
  float dist = length(rel);
  vec3 viewDir = rel / max(dist, 0.0001);

  float relHeight = worldPos.y - (camPos.y - 4.0);
  float heightMod = exp(-clamp(relHeight, -28.0, 140.0) * heightFalloff);
  float nearClear = smoothstep(4.0, 26.0, dist);
  float opticalDepth = dist * fogDensity * mix(0.55, 1.0, nearClear) * clamp(heightMod, 0.28, 1.65);

  float fogAmount = 1.0 - exp(-opticalDepth * 0.82 - opticalDepth * opticalDepth * 0.28);
  fogAmount = clamp(fogAmount, 0.0, 0.992);

  float sunCos = dot(viewDir, sunDir);
  float mieBroad = clamp(miePhase(sunCos, 0.58) * 1.35, 0.0, 1.0);
  float mieCore = clamp(miePhase(sunCos, 0.84) * 0.32, 0.0, 1.2);
  float mieMix = clamp((mieBroad * 0.65 + mieCore * 0.85) * mieStrength, 0.0, 1.0);
  vec3 scatterColor = mix(fogColor, sunMieColor, mieMix);

  return mix(color, scatterColor, fogAmount);
}

/**
 * Evaluates dual-zone helmet-mounted LED SpotLight illumination.
 */
vec3 evalHeadlamp(
  vec3 worldPos,
  vec3 N,
  vec3 lampPos,
  vec3 lampDir,
  float lampIntensity,
  out float beamMask,
  out vec3 toLampDir
) {
  beamMask = 0.0;
  toLampDir = vec3(0.0, 1.0, 0.0);
  if (lampIntensity <= 0.001) return vec3(0.0);

  vec3 toFrag = worldPos - lampPos;
  float dist = length(toFrag);
  if (dist > 155.0) return vec3(0.0);

  vec3 fragDir = toFrag / max(dist, 0.001);
  toLampDir = -fragDir;

  float cosAngle = dot(fragDir, lampDir);
  float spill = smoothstep(0.82, 0.94, cosAngle);
  float hotspot = smoothstep(0.945, 0.992, cosAngle);
  float cone = spill * 0.42 + hotspot * 1.15;
  if (cone <= 0.001) return vec3(0.0);

  float atten = 1.0 / (1.0 + 0.018 * dist + 0.00048 * dist * dist);
  float rangeFade = 1.0 - smoothstep(100.0, 155.0, dist);
  float mask = cone * atten * rangeFade * lampIntensity;
  beamMask = mask;

  float diff = clamp((dot(N, toLampDir) + 0.16) / 1.16, 0.0, 1.0);
  vec3 lampColor = vec3(0.84, 0.94, 1.14) * 2.55;
  return lampColor * diff * mask;
}

/**
 * Evaluates analytical warm floodlight pools from up to 12 nearby Night Piste streetlamp masts
 * at virtually zero GPU cost (replaces 50+ expensive real SpotLights for locked 60 FPS!).
 * Outputs strongest lamp direction + mask so snow ice-crystals sparkle under every floodlight!
 */
vec3 evalStreetLamps(
  vec3 worldPos,
  vec3 N,
  vec4 lamps[MAX_LAMPS],
  float lampCount,
  out float bestMask,
  out vec3 bestToLamp
) {
  bestMask = 0.0;
  bestToLamp = vec3(0.0, 1.0, 0.0);
  if (lampCount < 0.5) return vec3(0.0);

  vec3 accum = vec3(0.0);
  vec3 warmFlood = vec3(1.42, 1.02, 0.58) * 2.55;

  for (int i = 0; i < MAX_LAMPS; i++) {
    vec4 lp = lamps[i];
    if (lp.w <= 0.01) continue;

    vec3 diff = worldPos - lp.xyz;
    float d2 = dot(diff, diff);
    // Fast radial reject (~30m light reach per floodlight mast)
    if (d2 > 900.0) continue;

    float invD = inversesqrt(max(d2, 0.25));
    vec3 fragDir = diff * invD;
    vec3 toBulb = -fragDir;

    // Downward stadium-floodlight cone aimed gently toward the slope
    float downCos = -fragDir.y;
    float cone = smoothstep(0.12, 0.62, downCos);
    if (cone <= 0.002) continue;

    // Smooth inverse-square pool with soft outer edge cutoff
    float atten = 1.0 / (1.0 + 0.0065 * d2);
    float edgeFade = 1.0 - smoothstep(460.0, 900.0, d2);
    float m = cone * atten * edgeFade * lp.w;

    float ndl = clamp((dot(N, toBulb) + 0.24) / 1.24, 0.0, 1.0);
    accum += warmFlood * ndl * m;

    if (m > bestMask) {
      bestMask = m;
      bestToLamp = toBulb;
    }
  }

  return accum;
}
`;function Re(u,t,s,e){return new V({uniforms:{uTime:u.uTime,uSunDir:u.uSunDir,uSunColor:u.uSunColor,uSkyShadowColor:u.uSkyShadowColor,uSssColor:u.uSssColor,uFogColor:u.uFogColor,uSunMieColor:u.uSunMieColor,uFogDensity:u.uFogDensity,uHeightFalloff:u.uHeightFalloff,uMieStrength:u.uMieStrength,uHeadlampPos:u.uHeadlampPos,uHeadlampDir:u.uHeadlampDir,uHeadlampIntensity:u.uHeadlampIntensity,uDiamondDust:u.uDiamondDust,uLampPos:u.uLampPos,uLampCount:u.uLampCount,uTrailA:{value:t},uTrailB:{value:s},uTrailBounds:{value:e}},vertexShader:`
      attribute float aGroom;
      attribute float aIce;
      attribute vec2 aTrackTangent;

      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying float vGroom;
      varying float vIce;
      varying vec2 vTrackTangent;

      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vGroom = aGroom;
        vIce = aIce;
        vTrackTangent = normalize(aTrackTangent);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,fragmentShader:`
      #define TRAIL_COUNT ${Ft}
      ${dt}

      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyShadowColor;
      uniform vec3 uSssColor;
      uniform vec3 uFogColor;
      uniform vec3 uSunMieColor;
      uniform float uFogDensity;
      uniform float uHeightFalloff;
      uniform float uMieStrength;
      uniform vec3 uHeadlampPos;
      uniform vec3 uHeadlampDir;
      uniform float uHeadlampIntensity;
      uniform float uDiamondDust;
      uniform vec4 uLampPos[MAX_LAMPS];
      uniform float uLampCount;

      uniform vec4 uTrailA[TRAIL_COUNT];
      uniform vec4 uTrailB[TRAIL_COUNT];
      uniform vec4 uTrailBounds;
      uniform bool uTreeShadows;
      uniform sampler2D uTreeShadowMap;
      uniform vec4 uTreeShadowBounds;

      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying float vGroom;
      varying float vIce;
      varying vec2 vTrackTangent;

      float evalCrystalSparkle(vec2 xz, vec3 baseN, vec3 H, vec3 V, float freq, float pinRadius) {
        vec2 uv = xz * freq;
        vec2 cell = floor(uv);
        vec2 f = fract(uv);

        vec3 rnd = hash32(cell + vec2(freq * 4.13, freq * 2.37));
        vec2 crystalPos = 0.2 + rnd.xy * 0.6;
        float distInCell = length(f - crystalPos);
        float pinMask = 1.0 - smoothstep(pinRadius * 0.18, pinRadius, distInCell);
        if (pinMask <= 0.001) return 0.0;

        vec3 rnd2 = hash32(cell * 1.37 + vec2(19.4, 7.2) + floor(V.xz * 2.5) * 0.01);
        vec3 microOffset = (rnd2 - 0.5) * vec3(1.15, 0.35, 1.15);
        vec3 microN = normalize(baseN + microOffset);

        float ndh = max(dot(microN, H), 0.0);
        float glint = pow(ndh, 240.0);
        float densityGate = smoothstep(0.42, 0.92, rnd.z);
        return glint * pinMask * densityGate;
      }

      void main() {
        vec3 relCam = cameraPosition - vWorldPos;
        float camDist = length(relCam);
        vec3 V = relCam / max(camDist, 0.0001);
        vec3 N = normalize(vWorldNormal);

        vec2 tanXZ = normalize(vTrackTangent);
        vec2 rightXZ = vec2(-tanXZ.y, tanXZ.x);
        float acrossCoord = dot(vWorldPos.xz, rightXZ);
        float alongCoord = dot(vWorldPos.xz, tanXZ);

        // 1. 3-SURFACE MICRO-RELIEF NORMALS: Corduroy vs Glazed Ice Sheets vs 3-Octave FBM Deep Powder
        float groom = clamp(vGroom, 0.0, 1.0);
        float ice = clamp(vIce, 0.0, 1.0);
        float cordFade = 1.0 - smoothstep(12.0, 54.0, camDist);

        // Fine, slightly wandering grooming ribs avoid a hard moire band in the head-mounted view.
        float cordPhase = acrossCoord * 11.5 + sin(alongCoord * 0.10) * 0.32;
        float cordWave = sin(cordPhase);
        float cordDeriv = (cos(cordPhase) * 0.13 + cos(cordPhase * 2.0 + 0.5) * 0.035) * cordFade * (1.0 - ice * 0.85);
        float passSeam = cos(acrossCoord * 1.52 + sin(alongCoord * 0.045) * 0.7) * 0.022 * cordFade;
        float wornTrack = sin(acrossCoord * 2.2 + sin(alongCoord * 0.14) * 1.8) * 0.018 * cordFade;

        // Multi-layered 3-octave FBM deep powder pillows
        vec3 powFbm = fbm2Grad3(vWorldPos.xz * 0.28);
        vec2 powderGrad = powFbm.yz * 0.42;

        // Fine granular snow crystal bump (suppressed on glassy ice sheets)
        float fineFade = (1.0 - smoothstep(8.0, 38.0, camDist)) * (1.0 - ice * 0.78);
        vec2 fineGrad = vec2(0.0);
        if (fineFade > 0.01) {
          fineGrad = noise2Grad(vWorldPos.xz * 4.8).yz * 0.26 * fineFade;
        }

        // Subtle wind-scoured ice ripples on glazed patches
        vec2 iceGrad = vec2(0.0);
        if (ice > 0.05 && camDist < 65.0) {
          iceGrad = noise2Grad(vWorldPos.xz * 1.65).yz * 0.065 * ice;
        }

        vec3 cordPerturb = vec3(rightXZ.x, 0.0, rightXZ.y) * (cordDeriv + passSeam + wornTrack);
        vec3 powderPerturb = vec3(powderGrad.x, 0.0, powderGrad.y) * (1.0 - groom * 0.86);
        vec3 finePerturb = vec3(fineGrad.x + iceGrad.x, 0.0, fineGrad.y + iceGrad.y);

        N = normalize(N + cordPerturb * groom + powderPerturb + finePerturb);

        // 2. LIVE SKI-EDGE CARVING TRAIL RING BUFFER
        float trailDepression = 0.0;
        vec2 trailLipGrad = vec2(0.0);
        vec2 p = vWorldPos.xz;
        if (
          camDist < 48.0 &&
          p.x >= uTrailBounds.x && p.x <= uTrailBounds.y &&
          p.y >= uTrailBounds.z && p.y <= uTrailBounds.w
        ) {
          for (int i = 0; i < TRAIL_COUNT; i++) {
            vec4 b = uTrailB[i];
            if (b.z < 0.5) continue;
            vec4 a = uTrailA[i];
            vec2 mid = 0.5 * (a.xy + a.zw);
            vec2 dMid = p - mid;
            if (dot(dMid, dMid) > 2.4) continue;

            float w = b.y;
            vec2 dL = p - a.xy;
            vec2 dR = p - a.zw;
            float distL = length(dL);
            float distR = length(dR);

            float gL = 1.0 - smoothstep(w * 0.28, w * 1.12, distL);
            float gR = 1.0 - smoothstep(w * 0.28, w * 1.12, distR);
            float hit = max(gL, gR) * b.x * (1.0 - ice * 0.55);

            if (hit > trailDepression) {
              trailDepression = hit;
              vec2 gradDir = distL < distR ? dL / max(distL, 0.01) : dR / max(distR, 0.01);
              float minD = min(distL, distR);
              float edgeBand = smoothstep(w * 0.22, w * 0.72, minD) *
                               (1.0 - smoothstep(w * 0.72, w * 1.42, minD));
              trailLipGrad = gradDir * edgeBand * b.x * 1.15;
            }
          }
        }
        N = normalize(N + vec3(trailLipGrad.x, 0.0, trailLipGrad.y));

        // 3. CALIBRATED WRAP LIGHTING + TWO-TONE SUBSURFACE SCATTERING
        vec3 L = normalize(uSunDir);
        float rawNdotL = dot(N, L);
        float wrapDiff = clamp((rawNdotL + 0.20) / 1.20, 0.0, 1.0);
        float directSun = smoothstep(-0.04, 0.65, rawNdotL);

        float macroDrift = 0.91 + 0.14 * powFbm.x;
        vec3 snowAlbedo = mix(vec3(0.92, 0.95, 1.0), vec3(0.84, 0.89, 0.96), groom * 0.65);
        // Glazed alpine ice shifts slightly toward cool translucent glacial blue-cyan!
        snowAlbedo = mix(snowAlbedo, vec3(0.72, 0.84, 0.98), ice * 0.72);

        float cordTrough = 0.5 - 0.5 * cordWave;
        float cordAO = 1.0 - groom * cordTrough * 0.22 * cordFade * (1.0 - ice * 0.8);
        float trackAO = 1.0 - trailDepression * 0.60;
        float surfaceAO = cordAO * mix(macroDrift, 1.0, groom * 0.55) * trackAO;

        float skyUp = clamp(N.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 ambientSky = uSkyShadowColor * (0.68 + 0.42 * skyUp) * surfaceAO;
        vec3 sunBounce = uSunColor * wrapDiff * surfaceAO * 0.46;

        float sssBack = pow(clamp(dot(V, -L + N * 0.42), 0.0, 1.0), 3.0);
        float terminatorDistance = (rawNdotL - 0.06) * 3.4;
        float sssTerminator = exp(-terminatorDistance * terminatorDistance);
        vec3 sssContrib = uSssColor * (sssBack * 0.34 + sssTerminator * 0.24) * (0.35 + 0.65 * directSun) * (1.0 - ice * 0.5);

        // Specular sheen + sharp glossy glare on wind-scoured ice sheets!
        vec3 H = normalize(L + V);
        float ndh = max(dot(N, H), 0.0);
        float broadSpec = pow(ndh, mix(28.0, 56.0, groom)) * mix(0.14, 0.26, groom);
        float iceGlare = pow(ndh, 150.0) * ice * 1.45;
        float fresnel = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 4.2);

        // 4. PINPOINT STOCHASTIC SPARKLE BRDF (Sun + Night Streetlamps + Headlamp)
        float nearMask = 1.0 - smoothstep(10.0, 34.0, camDist);
        float midMask = smoothstep(6.0, 16.0, camDist) * (1.0 - smoothstep(26.0, 68.0, camDist));
        float farMask = smoothstep(20.0, 40.0, camDist) * (1.0 - smoothstep(60.0, 125.0, camDist));

        float sparkleSun =
          evalCrystalSparkle(vWorldPos.xz, N, H, V, 44.0, 0.26) * nearMask +
          evalCrystalSparkle(vWorldPos.xz + vec2(3.7, -5.9), N, H, V, 20.0, 0.28) * midMask * 0.95 +
          evalCrystalSparkle(vWorldPos.xz + vec2(-9.1, 4.3), N, H, V, 9.5, 0.30) * farMask * 0.72;

        float sparkleEnergy = (0.32 + 0.68 * directSun) * (1.0 + uDiamondDust * 0.85) * (1.0 - ice * 0.45);
        vec3 sparkleColor = (uSunColor * 1.8 + vec3(1.1, 1.2, 1.4)) * sparkleSun * 9.5 * sparkleEnergy;

        // 5. ANALYTICAL NIGHT PISTE FLOODLIGHT POOLS (12 nearest streetlamp masts!)
        float streetMask = 0.0;
        vec3 toStreetLamp = vec3(0.0, 1.0, 0.0);
        vec3 streetDiffuse = evalStreetLamps(
          vWorldPos, N, uLampPos, uLampCount, streetMask, toStreetLamp
        );
        vec3 streetSpec = vec3(0.0);
        if (streetMask > 0.005) {
          vec3 Hstreet = normalize(toStreetLamp + V);
          float sNdh = max(dot(N, Hstreet), 0.0);
          float streetSheen = pow(sNdh, mix(36.0, 130.0, ice)) * mix(0.28, 1.35, ice);
          float streetSparkle =
            evalCrystalSparkle(vWorldPos.xz, N, Hstreet, V, 40.0, 0.26) * nearMask +
            evalCrystalSparkle(vWorldPos.xz + vec2(-4.2, 3.8), N, Hstreet, V, 19.0, 0.28) * midMask;
          streetSpec = vec3(1.35, 1.04, 0.66) * (streetSheen + streetSparkle * 10.5) * streetMask * 1.65;
        }

        // 6. HELMET HEADLAMP SPOTLIGHT & SPARKLES
        float lampMask = 0.0;
        vec3 toLamp = vec3(0.0, 1.0, 0.0);
        vec3 lampDiffuse = evalHeadlamp(
          vWorldPos, N, uHeadlampPos, uHeadlampDir, uHeadlampIntensity, lampMask, toLamp
        );
        vec3 lampSpec = vec3(0.0);
        if (lampMask > 0.002) {
          vec3 Hlamp = normalize(toLamp + V);
          float lNdh = max(dot(N, Hlamp), 0.0);
          float lampSheen = pow(lNdh, mix(42.0, 135.0, ice)) * mix(0.24, 1.15, ice);
          float lampSparkle =
            evalCrystalSparkle(vWorldPos.xz, N, Hlamp, V, 40.0, 0.25) * nearMask +
            evalCrystalSparkle(vWorldPos.xz + vec2(2.1, 6.4), N, Hlamp, V, 18.0, 0.28) * midMask;
          lampSpec = vec3(0.95, 1.08, 1.32) * (lampSheen + lampSparkle * 11.5) * lampMask * 1.9;
        }

        // Combine linear HDR snow radiance
        vec3 color = snowAlbedo * (ambientSky + sunBounce + (streetDiffuse + lampDiffuse) * surfaceAO)
          + sssContrib
          + uSunColor * (broadSpec * 0.35 + iceGlare * 0.55)
          + mix(uSkyShadowColor, vec3(0.65, 0.82, 1.05), ice) * fresnel * (0.32 + ice * 0.55)
          + sparkleColor
          + streetSpec
          + lampSpec;

        // Sample only on the terrain, before atmospheric fog. Shadows can no
        // longer cross the horizon or darken props, skis, or trees.
        if (uTreeShadows) {
          vec2 shadowUv = (vWorldPos.xz - uTreeShadowBounds.xy) * uTreeShadowBounds.zw;
          float shade = texture2D(uTreeShadowMap, shadowUv).a;
          float daylight = smoothstep(0.08, 0.85, dot(uSunColor, vec3(0.3, 0.5, 0.2)));
          float visibility = 1.0 - smoothstep(110.0, 145.0, camDist);
          color = mix(color, uSkyShadowColor * 0.55, shade * daylight * visibility * 0.36);
        }

        // Deep cold cobalt recessed shadow inside player ski tracks
        color = mix(color, uSkyShadowColor * 0.52, trailDepression * 0.54);

        // 7. SHARED MIE HEIGHT & DISTANCE ATMOSPHERIC FOG
        color = applyAlpineFog(
          color,
          vWorldPos,
          cameraPosition,
          L,
          uFogColor,
          uSunMieColor,
          uFogDensity,
          uHeightFalloff,
          uMieStrength
        );

        gl_FragColor = vec4(color, 1.0);
      }
    `})}const Ut="alpine_ski_34_pb_v2_",Jt="alpine_ski_34_sprint_best_v1",Ge=.12;class He{meshGroup=new Q;bestTimeSec=null;activeTrackId="alpenglow_ridge";bestSamples=[];recording=[];recordTimer=0;playbackCursor=0;ghostMat;constructor(){this.ghostMat=new V({transparent:!0,depthWrite:!1,blending:Bt,uniforms:{uColor:{value:new E(6220500)},uOpacity:{value:.55}},vertexShader:`
        varying vec3 vNormalView;
        varying vec3 vViewPos;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mv.xyz;
          vNormalView = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mv;
        }
      `,fragmentShader:`
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec3 vNormalView;
        varying vec3 vViewPos;
        void main() {
          vec3 N = normalize(vNormalView);
          vec3 V = normalize(vViewPos);
          float fresnel = pow(1.0 - abs(dot(N, V)), 1.85);
          float alpha = (0.16 + fresnel * 0.72) * uOpacity;
          gl_FragColor = vec4(uColor * (1.2 + fresnel * 1.4), alpha);
        }
      `});const t=new N(new It(.24,.56,6,12),this.ghostMat);t.position.set(0,1.05,-.08),t.rotation.x=-.58;const s=new N(new bt(.18,12,10),this.ghostMat);s.position.set(0,1.44,-.34);const e=new N(new $(.085,.075,.84,8),this.ghostMat);e.position.set(-.22,.44,.05),e.rotation.x=.28;const i=new N(new $(.085,.075,.84,8),this.ghostMat);i.position.set(.22,.44,.05),i.rotation.x=.28;const o=new G(.11,.025,1.85),a=new N(o,this.ghostMat);a.position.set(-.23,.04,-.1);const r=new N(o,this.ghostMat);r.position.set(.23,.04,-.1),this.meshGroup.add(t,s,e,i,a,r),this.meshGroup.visible=!1,this.selectTrack("alpenglow_ridge")}selectTrack(t){this.activeTrackId=t,this.loadFromStorage(t)}getBestTimeForTrack(t){try{const s=window.localStorage.getItem(Ut+t)??(t==="alpenglow_ridge"?window.localStorage.getItem(Jt):null);if(!s)return null;const e=JSON.parse(s);return typeof e.bestTimeSec=="number"?e.bestTimeSec:null}catch{return null}}startRun(t,s){t!==this.activeTrackId&&this.selectTrack(t),this.recording.length=0,this.recordTimer=0,this.playbackCursor=0,this.meshGroup.visible=s&&this.bestSamples.length>=2}recordStep(t,s,e,i,o,a){this.recordTimer+=t,(this.recording.length===0||this.recordTimer>=Ge)&&(this.recordTimer=0,this.recording.push({t:s,x:e,y:i,z:o,yaw:a}))}updatePlayback(t,s,e,i){if(!i||this.bestSamples.length<2)return this.meshGroup.visible=!1,null;const o=this.bestSamples;for(;this.playbackCursor<o.length-2&&o[this.playbackCursor+1].t<t;)this.playbackCursor++;const a=o[this.playbackCursor],r=o[Math.min(this.playbackCursor+1,o.length-1)],n=Math.max(1e-4,r.t-a.t),h=k((t-a.t)/n,0,1),l=P(a.x,r.x,h),d=P(a.y,r.y,h),g=P(a.z,r.z,h),c=P(a.yaw,r.yaw,h);this.meshGroup.position.set(l,d,g),this.meshGroup.rotation.set(0,c,0);const m=Math.hypot(l-s,g-e),f=k((m-2)/5,.12,.72);this.ghostMat.uniforms.uOpacity.value=f,this.meshGroup.visible=t<=o[o.length-1].t+1.5;const p=-e;if(p<25)return null;let b=0,v=o.length-1;if(p>-o[v].z)return null;for(;b<v-1;){const T=b+v>>1;-o[T].z<=p?b=T:v=T}const w=o[b],S=o[v],M=-w.z,y=-S.z,C=k((p-M)/Math.max(.001,y-M),0,1),F=P(w.t,S.t,C);return t-F}commitSprintFinish(t){if(!(this.bestTimeSec===null||t<this.bestTimeSec))return!1;this.bestTimeSec=t,this.bestSamples=this.recording.slice();try{const e=[];for(let o=0;o<this.bestSamples.length;o++){const a=this.bestSamples[o];e.push(Math.round(a.t*100)/100,Math.round(a.x*100)/100,Math.round(a.y*100)/100,Math.round(a.z*100)/100,Math.round(a.yaw*1e3)/1e3)}const i={bestTimeSec:t,samples:e};window.localStorage.setItem(Ut+this.activeTrackId,JSON.stringify(i))}catch{}return!0}loadFromStorage(t){try{const s=window.localStorage.getItem(Ut+t)??(t==="alpenglow_ridge"?window.localStorage.getItem(Jt):null);if(!s){this.bestTimeSec=null,this.bestSamples=[];return}const e=JSON.parse(s);if(typeof e.bestTimeSec!="number"||!Array.isArray(e.samples)){this.bestTimeSec=null,this.bestSamples=[];return}this.bestTimeSec=e.bestTimeSec,this.bestSamples=[];for(let i=0;i+4<e.samples.length;i+=5)this.bestSamples.push({t:e.samples[i],x:e.samples[i+1],y:e.samples[i+2],z:e.samples[i+3],yaw:e.samples[i+4]})}catch{this.bestTimeSec=null,this.bestSamples=[]}}dispose(){this.ghostMat.dispose(),this.meshGroup.traverse(t=>{t instanceof N&&t.geometry.dispose()})}}const _t=["alpenglow","frost34","night"],Rt={alpenglow:{id:"alpenglow",label:"ALPENGLOW",sunDir:new K(-.54,.145,-.83).normalize(),sunColor:new E().setRGB(1.62,1.04,.68),skyShadowColor:new E().setRGB(.095,.215,.48),sssColor:new E().setRGB(.96,.44,.34),fogColor:new E().setRGB(.28,.38,.62),sunMieColor:new E().setRGB(1.78,.84,.48),skyZenithColor:new E().setRGB(.032,.095,.28),skyHorizonColor:new E().setRGB(.48,.4,.56),fogDensity:.0024,heightFalloff:.013,mieStrength:.94,headlampFactor:0,starIntensity:0,diamondDustFactor:.32,gradeTint:new E().setRGB(1.03,.99,.97),bloomStrength:.48,bloomThreshold:1.16,exposure:1.02},frost34:{id:"frost34",label:"FROST −34°",sunDir:new K(.42,.175,-.89).normalize(),sunColor:new E().setRGB(1.04,1.18,1.34),skyShadowColor:new E().setRGB(.095,.195,.34),sssColor:new E().setRGB(.36,.64,.86),fogColor:new E().setRGB(.34,.44,.56),sunMieColor:new E().setRGB(.92,1.04,1.18),skyZenithColor:new E().setRGB(.11,.19,.31),skyHorizonColor:new E().setRGB(.41,.5,.6),fogDensity:.0068,heightFalloff:.01,mieStrength:.72,headlampFactor:0,starIntensity:0,diamondDustFactor:1,gradeTint:new E().setRGB(.88,.97,1.09),bloomStrength:.46,bloomThreshold:1.16,exposure:1},night:{id:"night",label:"NIGHT",sunDir:new K(-.34,.52,-.78).normalize(),sunColor:new E().setRGB(.03,.056,.125),skyShadowColor:new E().setRGB(.0038,.0088,.024),sssColor:new E().setRGB(.015,.036,.088),fogColor:new E().setRGB(.0052,.011,.028),sunMieColor:new E().setRGB(.028,.058,.13),skyZenithColor:new E().setRGB(.0014,.0036,.012),skyHorizonColor:new E().setRGB(.0085,.018,.044),fogDensity:.0048,heightFalloff:.013,mieStrength:.38,headlampFactor:1,starIntensity:1,diamondDustFactor:.65,gradeTint:new E().setRGB(.93,.98,1.07),bloomStrength:.54,bloomThreshold:1.08,exposure:1.04}};class Be{uniforms;skyMesh;dirLight;hemiLight;dynamicLampLights=[];currentPresetId="alpenglow";currentGradeTint=new E(1,1,1);currentBloomStrength=.48;currentBloomThreshold=1.16;currentExposure=1.02;currentNightFactor=0;skyMat;skyZenithUniform=new E;skyHorizonUniform=new E;starIntensity=0;constructor(){const t=Rt.alpenglow,s=[];for(let i=0;i<Ht;i++)s.push(new yt(0,-9999,0,0));this.uniforms={uTime:{value:0},uSunDir:{value:t.sunDir.clone()},uSunColor:{value:t.sunColor.clone()},uSkyShadowColor:{value:t.skyShadowColor.clone()},uSssColor:{value:t.sssColor.clone()},uFogColor:{value:t.fogColor.clone()},uSunMieColor:{value:t.sunMieColor.clone()},uFogDensity:{value:t.fogDensity},uHeightFalloff:{value:t.heightFalloff},uMieStrength:{value:t.mieStrength},uHeadlampPos:{value:new K},uHeadlampDir:{value:new K(0,-.2,-1)},uHeadlampIntensity:{value:0},uDiamondDust:{value:t.diamondDustFactor},uLampPos:{value:s},uLampCount:{value:0}},this.skyZenithUniform.copy(t.skyZenithColor),this.skyHorizonUniform.copy(t.skyHorizonColor),this.currentGradeTint.copy(t.gradeTint),this.dirLight=new be(16768184,2.2),this.hemiLight=new ke(4946114,2110036,.95);for(let i=0;i<3;i++){const o=new Ce(16763786,0,42,1.5);this.dynamicLampLights.push(o)}const e=new bt(1550,40,24);this.skyMat=new V({side:me,depthWrite:!1,uniforms:{uSunDir:this.uniforms.uSunDir,uZenithColor:{value:this.skyZenithUniform},uHorizonColor:{value:this.skyHorizonUniform},uSunMieColor:this.uniforms.uSunMieColor,uMieStrength:this.uniforms.uMieStrength,uStarIntensity:{value:0},uNightFactor:{value:0},uTime:this.uniforms.uTime},vertexShader:`
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        uniform vec3 uSunDir;
        uniform vec3 uZenithColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunMieColor;
        uniform float uMieStrength;
        uniform float uStarIntensity;
        uniform float uNightFactor;
        uniform float uTime;
        varying vec3 vDir;

        float hash21(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }

        float noise2(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
            mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        float starHash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        void main() {
          vec3 dir = normalize(vDir);
          float h = clamp(dir.y, 0.0, 1.0);

          float horizonPow = pow(1.0 - h, 2.85);
          vec3 sky = mix(uZenithColor, uHorizonColor, horizonPow);

          if (dir.y < 0.0) {
            sky = mix(uHorizonColor, uHorizonColor * 0.55, clamp(-dir.y * 2.8, 0.0, 1.0));
          }

          vec3 L = normalize(uSunDir);
          float sunCos = max(dot(dir, L), 0.0);

          if (dir.y > 0.025 && uNightFactor < 0.95) {
            vec2 cloudUv = dir.xz / (dir.y + 0.18) * 1.45 + vec2(uTime * 0.004, -uTime * 0.002);
            float c1 = noise2(cloudUv * vec2(1.6, 0.7));
            float c2 = noise2(cloudUv * vec2(3.8, 1.9) + vec2(5.2, 1.3));
            float wisp = smoothstep(0.56, 0.88, c1 * 0.65 + c2 * 0.35);
            float cloudFade = smoothstep(0.025, 0.18, dir.y) * (1.0 - smoothstep(0.45, 0.85, dir.y));
            vec3 cloudCol = mix(uHorizonColor * 1.08, uSunMieColor * 0.95, pow(sunCos, 2.2) * 0.75 + 0.15);
            sky = mix(sky, cloudCol, wisp * cloudFade * 0.42 * (1.0 - uNightFactor));
          }

          float mieHalo = pow(sunCos, 5.0) * 0.42 + pow(sunCos, 28.0) * 0.88;
          sky += uSunMieColor * mieHalo * uMieStrength;

          float sunDisc = smoothstep(0.9988, 0.9997, sunCos);
          float dayWeight = 1.0 - uNightFactor;
          sky += uSunMieColor * sunDisc * (2.9 * uMieStrength + 0.5) * dayWeight;

          if (uNightFactor > 0.01) {
            float moonDisc = smoothstep(0.9991, 0.99965, sunCos);
            float moonGlow = pow(sunCos, 64.0) * 0.28;
            sky += vec3(0.55, 0.68, 0.95) * (moonDisc * 0.82 + moonGlow) * uNightFactor;

            // Layered aurora curtains with slow motion, vertical folds and a cool violet edge.
            float nightMask = smoothstep(0.38, 0.96, uNightFactor);
            float azimuth = atan(dir.z, dir.x);
            float broadNoise = noise2(vec2(azimuth * 1.7 - uTime * 0.018, 2.4 + uTime * 0.009));
            float ribbonCenter = 0.38
              + sin(azimuth * 2.15 + uTime * 0.052) * 0.12
              + (broadNoise - 0.5) * 0.12;
            float ribbon = exp(-pow((dir.y - ribbonCenter) * 13.0, 2.0));
            float folds = noise2(vec2(azimuth * 13.0 + uTime * 0.035, dir.y * 2.7 - uTime * 0.075));
            float curtain = ribbon * smoothstep(0.31, 0.68, folds) * smoothstep(0.06, 0.20, dir.y);

            float secondCenter = ribbonCenter + 0.105 + sin(azimuth * 3.1 - uTime * 0.035) * 0.035;
            float secondRibbon = exp(-pow((dir.y - secondCenter) * 19.0, 2.0));
            float secondFolds = noise2(vec2(azimuth * 19.0 - uTime * 0.048, dir.y * 3.4 + uTime * 0.06));
            float secondCurtain = secondRibbon * smoothstep(0.36, 0.74, secondFolds);
            vec3 auroraColor = mix(vec3(0.035, 0.72, 0.34), vec3(0.28, 0.18, 0.72),
              smoothstep(0.42, 0.78, noise2(vec2(azimuth * 2.6 + 1.7, uTime * 0.012 + 0.4))));
            sky += auroraColor * (curtain * 0.46 + secondCurtain * 0.20) * nightMask;
          }

          if (uStarIntensity > 0.01 && dir.y > 0.04) {
            vec3 starCell = floor(dir * 290.0);
            float rnd = starHash(starCell);
            if (rnd > 0.9958) {
              vec3 cellCenter = normalize(starCell + 0.5);
              float d = length(dir - cellCenter) * 290.0;
              float twinkle = 0.68 + 0.32 * sin(uTime * 2.2 + rnd * 110.0);
              float starBright = smoothstep(0.36, 0.08, d) * twinkle * smoothstep(0.04, 0.28, dir.y);
              vec3 starHue = mix(vec3(0.75, 0.86, 1.0), vec3(1.0, 0.92, 0.82), fract(rnd * 37.0));
              sky += starHue * starBright * 0.92 * uStarIntensity;
            }
          }

          gl_FragColor = vec4(sky, 1.0);
        }
      `}),this.skyMesh=new N(e,this.skyMat),this.skyMesh.frustumCulled=!1}addToScene(t){t.add(this.skyMesh),t.add(this.dirLight),t.add(this.dirLight.target),t.add(this.hemiLight);for(let s=0;s<this.dynamicLampLights.length;s++)t.add(this.dynamicLampLights[s])}setPreset(t,s=!1){if(this.currentPresetId=t,s){const e=Rt[t];this.uniforms.uSunDir.value.copy(e.sunDir),this.uniforms.uSunColor.value.copy(e.sunColor),this.uniforms.uSkyShadowColor.value.copy(e.skyShadowColor),this.uniforms.uSssColor.value.copy(e.sssColor),this.uniforms.uFogColor.value.copy(e.fogColor),this.uniforms.uSunMieColor.value.copy(e.sunMieColor),this.uniforms.uFogDensity.value=e.fogDensity,this.uniforms.uHeightFalloff.value=e.heightFalloff,this.uniforms.uMieStrength.value=e.mieStrength,this.uniforms.uDiamondDust.value=e.diamondDustFactor,this.skyZenithUniform.copy(e.skyZenithColor),this.skyHorizonUniform.copy(e.skyHorizonColor),this.currentGradeTint.copy(e.gradeTint),this.currentBloomStrength=e.bloomStrength,this.currentBloomThreshold=e.bloomThreshold,this.currentExposure=e.exposure,this.currentNightFactor=e.headlampFactor,this.starIntensity=e.starIntensity,this.skyMat.uniforms.uStarIntensity.value=this.starIntensity,this.skyMat.uniforms.uNightFactor.value=this.currentNightFactor}}cyclePreset(){const t=_t.indexOf(this.currentPresetId),s=_t[(t+1)%_t.length];return this.setPreset(s,!1),s}update(t,s,e,i){const o=Rt[this.currentPresetId],a=k(t*4.5,0,1);this.uniforms.uTime.value=s,this.uniforms.uSunDir.value.lerp(o.sunDir,a).normalize(),this.uniforms.uSunColor.value.lerp(o.sunColor,a),this.uniforms.uSkyShadowColor.value.lerp(o.skyShadowColor,a),this.uniforms.uSssColor.value.lerp(o.sssColor,a),this.uniforms.uFogColor.value.lerp(o.fogColor,a),this.uniforms.uSunMieColor.value.lerp(o.sunMieColor,a),this.uniforms.uFogDensity.value+=(o.fogDensity-this.uniforms.uFogDensity.value)*a,this.uniforms.uHeightFalloff.value+=(o.heightFalloff-this.uniforms.uHeightFalloff.value)*a,this.uniforms.uMieStrength.value+=(o.mieStrength-this.uniforms.uMieStrength.value)*a,this.uniforms.uDiamondDust.value+=(o.diamondDustFactor-this.uniforms.uDiamondDust.value)*a,this.skyZenithUniform.lerp(o.skyZenithColor,a),this.skyHorizonUniform.lerp(o.skyHorizonColor,a),this.currentGradeTint.lerp(o.gradeTint,a),this.currentBloomStrength+=(o.bloomStrength-this.currentBloomStrength)*a,this.currentBloomThreshold+=(o.bloomThreshold-this.currentBloomThreshold)*a,this.currentExposure+=(o.exposure-this.currentExposure)*a,this.currentNightFactor+=(o.headlampFactor-this.currentNightFactor)*a,this.starIntensity+=(o.starIntensity-this.starIntensity)*a,this.skyMat.uniforms.uStarIntensity.value=this.starIntensity,this.skyMat.uniforms.uNightFactor.value=this.currentNightFactor;const r=e.camera.position,n=i?i.fillNearestStreetLamps(r.z,this.uniforms.uLampPos.value):0;this.uniforms.uLampCount.value=n;const h=n>0?.56:1;this.uniforms.uHeadlampPos.value.copy(e.headlampPos),this.uniforms.uHeadlampDir.value.copy(e.headlampDir),this.uniforms.uHeadlampIntensity.value=e.headlampIntensity*h;const l=this.uniforms.uLampPos.value;if(n>0){let d=0,g=1/0;for(let m=0;m<n;m++){const f=Math.abs(l[m].z-r.z);f<g&&(g=f,d=m)}const c=Math.max(0,Math.min(d-1,n-3));for(let m=0;m<this.dynamicLampLights.length;m++){const f=c+m,p=this.dynamicLampLights[m];f<n&&l[f].w>.01?(p.position.set(l[f].x,l[f].y,l[f].z),p.intensity=185*l[f].w):p.intensity=0}}else for(let d=0;d<this.dynamicLampLights.length;d++)this.dynamicLampLights[d].intensity=0;this.skyMesh.position.copy(r),this.dirLight.position.copy(r).addScaledVector(this.uniforms.uSunDir.value,60),this.dirLight.target.position.copy(r),this.dirLight.target.updateMatrixWorld(),this.dirLight.color.setRGB(k(this.uniforms.uSunColor.value.r*.62,0,1.4),k(this.uniforms.uSunColor.value.g*.62,0,1.4),k(this.uniforms.uSunColor.value.b*.62,0,1.4)),this.dirLight.intensity=2.1*(1-this.currentNightFactor*.9),this.hemiLight.color.copy(this.skyHorizonUniform),this.hemiLight.groundColor.copy(this.uniforms.uSkyShadowColor.value),this.hemiLight.intensity=.95*(1-this.currentNightFactor*.88)}dispose(){this.skyMesh.geometry.dispose(),this.skyMat.dispose()}}const Gt=["alpenglow_ridge","night_piste","north_timber","backcountry_endless"],rt={alpenglow_ridge:{id:"alpenglow_ridge",name:"ALPENGLOW RIDGE",subtitle:"High sunset ridge, fast carving arcs, a run of wooden kickers and a wide finish.",badge:"2.5 KM · SUNSET",mode:"sprint",targetDistanceM:ut,seed:34025,difficulty:2,turnAmplitude:5.4,turnFrequency:.023,defaultTime:"alpenglow",groomBaseWidth:21.2,curveAmp:1,slopeSteepness:.32,kickerChance:.82,gladeTreeCount:4,rockDensity:.85,iceAmount:.14,hasStreetLamps:!1,hasChalets:!0,hasSnowCannons:!0,dynamicBiomes:!1},night_piste:{id:"night_piste",name:"NIGHT PISTE // FLOODLIGHTS",subtitle:"Floodlit night run with light masts, warm chalet glow and cones cutting through the haze.",badge:"2.5 KM · FLOODLIGHTS",mode:"sprint",targetDistanceM:ut,seed:88210,difficulty:3,turnAmplitude:6.8,turnFrequency:.026,defaultTime:"night",groomBaseWidth:20.5,curveAmp:.92,slopeSteepness:.31,kickerChance:.68,gladeTreeCount:5,rockDensity:.75,iceAmount:.28,hasStreetLamps:!0,hasChalets:!0,hasSnowCannons:!0,dynamicBiomes:!1},north_timber:{id:"north_timber",name:"NORTH −34° TIMBER",subtitle:"Dense northern forest, narrow glades for Near-Miss combos, wind-scoured ice and diamond dust.",badge:"2.5 KM · −34°",mode:"sprint",targetDistanceM:ut,seed:64193,difficulty:5,turnAmplitude:9.2,turnFrequency:.029,defaultTime:"frost34",groomBaseWidth:18.2,curveAmp:1.15,slopeSteepness:.335,kickerChance:.56,gladeTreeCount:11,rockDensity:1.15,iceAmount:.66,hasStreetLamps:!1,hasChalets:!0,hasSnowCannons:!1,dynamicBiomes:!1},backcountry_endless:{id:"backcountry_endless",name:"BACKCOUNTRY ENDLESS",subtitle:"Endless freeride with shifting biomes (forest, couloirs, powder, kickers) and changing light [L].",badge:"∞ · FREERIDE",mode:"endless",targetDistanceM:0,seed:91504,difficulty:4,turnAmplitude:8,turnFrequency:.025,defaultTime:"alpenglow",groomBaseWidth:20,curveAmp:1.08,slopeSteepness:.325,kickerChance:.72,gladeTreeCount:7,rockDensity:1.1,iceAmount:.32,hasStreetLamps:!1,hasChalets:!0,hasSnowCannons:!0,dynamicBiomes:!0}};function Ct(u){const t=Math.max(0,u),s=Math.floor(t/60),e=t-s*60,i=Math.floor(e),o=Math.floor((e-i)*100),a=s<10?`0${s}`:`${s}`,r=i<10?`0${i}`:`${i}`,n=o<10?`0${o}`:`${o}`;return`${a}:${r}.${n}`}class We{root;callbacks;isTouch;hudLayer;trackTagEl;timerEl;splitEl;distEl;progressFillEl;progressTrackEl;speedEl;surfaceEl;weatherChipLabelEl;perfEl;alertEl;alertTitleEl;alertComboEl;gestureHintEl;menuOverlay;pauseOverlay;resultOverlay;resultHeadingEl;resultSubEl;resultStatsEl;focalValEl;distValEl;bloomValEl;grainValEl;visorSnowValEl;volValEl;sensValEl;gogglesToggleEl;drsToggleEl;perfToggleEl;alertHideTimeout=null;gestureHintTimeout=null;gestureHintShownOnce=!1;selectedTrackId;lastSpeedText="";lastDistText="";lastSurfaceText="";constructor(t,s,e,i,o,a){this.root=t,this.isTouch=i,this.selectedTrackId=e,this.callbacks=a,i&&this.root.classList.add("touch-mode"),this.buildDom(s,e,o)}buildTrackCardsHtml(t,s){return Gt.map(e=>{const i=rt[e],o=s[e],a=i.mode==="sprint"?o!==null?`<span class="track-pb tabular" data-pb="${e}">PB ${Ct(o)} · GHOST</span>`:`<span class="track-pb muted" data-pb="${e}">NO RECORD</span>`:`<span class="track-pb muted" data-pb="${e}">BIOME SHIFT</span>`;return`
        <button type="button" class="track-card ${e===t?"active":""}" data-track="${e}">
          <div class="track-card-top">
            <span class="track-name">${i.name}</span>
            <span class="track-badge tabular">${i.badge} · ${i.difficulty}/5</span>
          </div>
          <div class="track-sub">${i.subtitle}</div>
          <div class="track-card-foot">${a}</div>
        </button>
      `}).join("")}buildPauseTrackButtonsHtml(t){const s={alpenglow_ridge:"Alpenglow",night_piste:"Night · Floodlights",north_timber:"Forest −34°",backcountry_endless:"Freeride ∞"};return Gt.map(e=>`<button type="button" class="seg-btn ${e===t?"active":""}" data-pause-track="${e}">${s[e]}</button>`).join("")}buildDom(t,s,e){const i=rt[s];this.root.innerHTML=`
      <div class="hud-layer hidden" id="hud-layer">
        <div class="hud-top">
          <div class="hud-timing">
            <div class="hud-track-tag" id="hud-track-tag">${i.name}</div>
            <div class="hud-timer-row">
              <div class="hud-timer tabular" id="hud-timer">00:00.00</div>
              <div class="hud-split tabular" id="hud-split" style="display:none"></div>
            </div>
            <div class="hud-dist-row tabular">
              <span id="hud-dist">0 / 2500 m</span>
            </div>
            <div class="hud-progress-track" id="hud-progress-track">
              <div class="hud-progress-fill" id="hud-progress-fill"></div>
            </div>
          </div>

          <div class="hud-perf tabular ${t.showPerfStats?"":"hidden"}" id="hud-perf">
            60 FPS · 0 DC · 100%
          </div>

          <div class="hud-controls-top ui-interactive">
            <button class="hud-chip-btn hud-desktop-only" id="btn-hud-weather" type="button">
              <span id="hud-weather-label">${t.weather==="clear"?"CLEAR":Rt[t.weather]?.label??t.weather.toUpperCase()}</span>
              <span class="hud-chip-key">L</span>
            </button>
            <button class="hud-chip-btn hud-desktop-only" id="btn-hud-pause-desktop" type="button">
              PAUSE<span class="hud-chip-key">ESC</span>
            </button>
            <button class="hud-pause-icon hud-mobile-only" id="btn-hud-pause-mobile" type="button" aria-label="Pause">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                <rect x="3" y="2.5" width="3.4" height="11" rx="0.8"/>
                <rect x="9.6" y="2.5" width="3.4" height="11" rx="0.8"/>
              </svg>
            </button>
          </div>
        </div>

        <div class="hud-alert" id="hud-alert">
          <span class="hud-alert-title" id="hud-alert-title">NEAR MISS</span>
          <span class="hud-alert-combo tabular" id="hud-alert-combo">×2</span>
        </div>

        <!-- 3-SECOND FIRST-RUN BUTTONLESS MOBILE GESTURE HINT -->
        <div class="gesture-hint hidden" id="touch-gesture-hint">
          <div class="gesture-hint-row"><span>← · →</span> Swipe: carving</div>
          <div class="gesture-hint-row"><span>↑ Hold</span> Tuck · <span>↓</span> Hockey stop</div>
          <div class="gesture-hint-row"><span>↑ Flick</span> or 2nd finger: jump</div>
        </div>

        <div class="hud-bottom">
          <div class="hud-speed-block">
            <div class="hud-speed-row">
              <div class="hud-speed-val tabular" id="hud-speed">0</div>
              <div class="hud-speed-unit">KM/H</div>
            </div>
            <div class="hud-surface-tag" id="hud-surface">VELVET</div>
          </div>

          <div class="hud-hints hud-desktop-only">
            <span>A/D Carve</span>
            <span>W Tuck</span>
            <span>S Stop</span>
            <span>Space Jump</span>
            <span>R Restart</span>
          </div>
        </div>
      </div>

      <!-- START MENU OVERLAY (4 TRACKS) -->
      <div class="overlay-backdrop" id="overlay-menu">
        <div class="panel panel-menu ui-interactive">
          <div class="title-block">
            <h1>ALPINE SKI // −34°</h1>
            <p class="title-sub">
              First-person downhill speed run through GoPro optics. Pick a track and drop in.
            </p>
          </div>

          <div class="seg-group">
            <div class="seg-label">Track</div>
            <div class="track-list" id="menu-track-list">
              ${this.buildTrackCardsHtml(s,e)}
            </div>
          </div>

          <div class="seg-group">
            <div class="seg-label">Time of day</div>
            <div class="seg-row" data-group="time">
              <button type="button" class="seg-btn ${t.timeOfDay==="alpenglow"?"active":""}" data-time="alpenglow">Sunset</button>
              <button type="button" class="seg-btn ${t.timeOfDay==="frost34"?"active":""}" data-time="frost34">Frost −34°</button>
              <button type="button" class="seg-btn ${t.timeOfDay==="night"?"active":""}" data-time="night">Night</button>
            </div>
            <div class="seg-label">Snowfall</div>
            <div class="seg-row" data-group="weather">
              <button type="button" class="seg-btn ${t.weather==="clear"?"active":""}" data-weather="clear">Clear</button>
              <button type="button" class="seg-btn ${t.weather==="snowfall"?"active":""}" data-weather="snowfall">Snow</button>
              <button type="button" class="seg-btn ${t.weather==="heavy_snow"?"active":""}" data-weather="heavy_snow">Heavy</button>
              <button type="button" class="seg-btn ${t.weather==="blizzard"?"active":""}" data-weather="blizzard">Blizzard</button>
            </div>
          </div>

          <button type="button" class="btn-primary" id="btn-start">Start run</button>

          <div class="controls-summary">
            ${this.isTouch?"One-finger gestures: ←→ carve · ↑ hold tuck · ↓ brake · quick ↑ flick or 2nd-finger tap jumps":"Desktop: A/D carve · W tuck · S hockey stop · Space jump · R restart · L weather<br/>Phone: one-finger gestures anywhere on screen, no buttons"}
          </div>
        </div>
      </div>

      <!-- PAUSE, OPTICS & PERFORMANCE OVERLAY -->
      <div class="overlay-backdrop hidden" id="overlay-pause">
        <div class="panel panel-pause ui-interactive">
          <div class="title-block">
            <h1 style="font-size:22px">Pause and optics</h1>
          </div>

          <div class="seg-group">
            <div class="seg-label">Track</div>
            <div class="seg-grid-2" data-group="pause-track">
              ${this.buildPauseTrackButtonsHtml(s)}
            </div>
          </div>

          <div class="seg-group">
            <div class="seg-label">Graphics quality</div>
            <div class="seg-row" data-group="quality">
              <button type="button" class="seg-btn ${t.quality==="ultra"?"active":""}" data-quality="ultra">Ultra</button>
              <button type="button" class="seg-btn ${t.quality==="high"?"active":""}" data-quality="high">High</button>
              <button type="button" class="seg-btn ${t.quality==="performance"?"active":""}" data-quality="performance">Perf</button>
            </div>
          </div>

          <div class="optics-grid">
            <div class="setting-row">
              <div class="setting-head">
                <span>Focal length</span>
                <span class="setting-val" id="val-focal">${t.focalMm.toFixed(1)} mm</span>
              </div>
              <input type="range" id="slider-focal" min="15" max="20" step="0.5" value="${t.focalMm}" />
            </div>

            <div class="setting-row">
              <div class="setting-head">
                <span>Distortion</span>
                <span class="setting-val" id="val-dist">${Math.round(t.distortion*100)}%</span>
              </div>
              <input type="range" id="slider-dist" min="0" max="100" step="1" value="${Math.round(t.distortion*100)}" />
            </div>

            <div class="setting-row">
              <div class="setting-head">
                <span>Bloom</span>
                <span class="setting-val" id="val-bloom">${Math.round(t.bloom*100)}%</span>
              </div>
              <input type="range" id="slider-bloom" min="0" max="100" step="1" value="${Math.round(t.bloom*100)}" />
            </div>

            <div class="setting-row">
              <div class="setting-head">
                <span>Film grain</span>
                <span class="setting-val" id="val-grain">${Math.round(t.filmGrain*100)}%</span>
              </div>
              <input type="range" id="slider-grain" min="0" max="100" step="1" value="${Math.round(t.filmGrain*100)}" />
            </div>

            <div class="setting-row">
              <div class="setting-head">
                <span>Visor snow</span>
                <span class="setting-val" id="val-visor-snow">${Math.round(t.visorSnow*100)}%</span>
              </div>
              <input type="range" id="slider-visor-snow" min="0" max="200" step="1" value="${Math.round(t.visorSnow*100)}" aria-label="Visor snow" />
            </div>

            <div class="setting-row">
              <div class="setting-head">
                <span>Volume</span>
                <span class="setting-val" id="val-vol">${Math.round(t.volume*100)}%</span>
              </div>
              <input type="range" id="slider-vol" min="0" max="100" step="1" value="${Math.round(t.volume*100)}" />
            </div>

            <div class="setting-row">
              <div class="setting-head">
                <span>Gesture sensitivity</span>
                <span class="setting-val" id="val-sens">${Math.round(t.touchSensitivity*100)}%</span>
              </div>
              <input type="range" id="slider-sens" min="60" max="160" step="5" value="${Math.round(t.touchSensitivity*100)}" />
            </div>
          </div>

          <div class="toggles-stack">
            <div class="toggle-row" id="row-goggles">
              <span>Goggles and visor snow</span>
              <div class="toggle-switch ${t.gogglesEnabled?"on":""}" id="toggle-goggles"></div>
            </div>
            <div class="toggle-row" id="row-drs">
              <span>Dynamic resolution (DRS)</span>
              <div class="toggle-switch ${t.drsEnabled?"on":""}" id="toggle-drs"></div>
            </div>
            <div class="toggle-row" id="row-perf">
              <span>FPS / Draw Calls counter</span>
              <div class="toggle-switch ${t.showPerfStats?"on":""}" id="toggle-perf"></div>
            </div>
          </div>

          <div class="seg-group">
            <div class="seg-label">Time of day</div>
            <div class="seg-row" data-group="time">
              <button type="button" class="seg-btn ${t.timeOfDay==="alpenglow"?"active":""}" data-time="alpenglow">Sunset</button>
              <button type="button" class="seg-btn ${t.timeOfDay==="frost34"?"active":""}" data-time="frost34">Frost −34°</button>
              <button type="button" class="seg-btn ${t.timeOfDay==="night"?"active":""}" data-time="night">Night</button>
            </div>
            <div class="seg-label">Snowfall [L]</div>
            <div class="seg-row" data-group="weather">
              <button type="button" class="seg-btn ${t.weather==="clear"?"active":""}" data-weather="clear">Clear</button>
              <button type="button" class="seg-btn ${t.weather==="snowfall"?"active":""}" data-weather="snowfall">Snow</button>
              <button type="button" class="seg-btn ${t.weather==="heavy_snow"?"active":""}" data-weather="heavy_snow">Heavy</button>
              <button type="button" class="seg-btn ${t.weather==="blizzard"?"active":""}" data-weather="blizzard">Blizzard</button>
            </div>
          </div>

          <div class="action-row">
            <button type="button" class="btn-primary" id="btn-resume">Resume</button>
            <button type="button" class="btn-secondary" id="btn-pause-restart">Restart [R]</button>
          </div>
        </div>
      </div>

      <!-- FINISH / CRASH RESULT OVERLAY -->
      <div class="overlay-backdrop hidden" id="overlay-result">
        <div class="panel panel-pause ui-interactive">
          <div class="title-block">
            <h1 id="result-heading" style="font-size:28px">Finish</h1>
            <p class="title-sub" id="result-sub"></p>
          </div>

          <div class="stats-grid" id="result-stats"></div>

          <div class="action-row">
            <button type="button" class="btn-primary" id="btn-result-restart">New run [R]</button>
            <button type="button" class="btn-secondary" id="btn-result-menu">Tracks and optics</button>
          </div>
        </div>
      </div>
    `,this.hudLayer=this.root.querySelector("#hud-layer"),this.trackTagEl=this.root.querySelector("#hud-track-tag"),this.timerEl=this.root.querySelector("#hud-timer"),this.splitEl=this.root.querySelector("#hud-split"),this.distEl=this.root.querySelector("#hud-dist"),this.progressFillEl=this.root.querySelector("#hud-progress-fill"),this.progressTrackEl=this.root.querySelector("#hud-progress-track"),this.speedEl=this.root.querySelector("#hud-speed"),this.surfaceEl=this.root.querySelector("#hud-surface"),this.weatherChipLabelEl=this.root.querySelector("#hud-weather-label"),this.perfEl=this.root.querySelector("#hud-perf"),this.alertEl=this.root.querySelector("#hud-alert"),this.alertTitleEl=this.root.querySelector("#hud-alert-title"),this.alertComboEl=this.root.querySelector("#hud-alert-combo"),this.gestureHintEl=this.root.querySelector("#touch-gesture-hint"),this.menuOverlay=this.root.querySelector("#overlay-menu"),this.pauseOverlay=this.root.querySelector("#overlay-pause"),this.resultOverlay=this.root.querySelector("#overlay-result"),this.resultHeadingEl=this.root.querySelector("#result-heading"),this.resultSubEl=this.root.querySelector("#result-sub"),this.resultStatsEl=this.root.querySelector("#result-stats"),this.focalValEl=this.root.querySelector("#val-focal"),this.distValEl=this.root.querySelector("#val-dist"),this.bloomValEl=this.root.querySelector("#val-bloom"),this.grainValEl=this.root.querySelector("#val-grain"),this.visorSnowValEl=this.root.querySelector("#val-visor-snow"),this.volValEl=this.root.querySelector("#val-vol"),this.sensValEl=this.root.querySelector("#val-sens"),this.gogglesToggleEl=this.root.querySelector("#toggle-goggles"),this.drsToggleEl=this.root.querySelector("#toggle-drs"),this.perfToggleEl=this.root.querySelector("#toggle-perf"),this.root.querySelector("#btn-hud-weather").addEventListener("click",()=>{this.callbacks.onCycleWeather()}),this.root.querySelector("#btn-hud-pause-desktop").addEventListener("click",()=>{this.callbacks.onTogglePause()}),this.root.querySelector("#btn-hud-pause-mobile").addEventListener("click",()=>{this.callbacks.onTogglePause()}),this.root.querySelector("#btn-start").addEventListener("click",()=>{this.callbacks.onStartRun(this.selectedTrackId)}),this.root.querySelector("#btn-resume").addEventListener("click",()=>{this.callbacks.onResume()}),this.root.querySelector("#btn-pause-restart").addEventListener("click",()=>{this.callbacks.onRestart()}),this.root.querySelector("#btn-result-restart").addEventListener("click",()=>{this.callbacks.onRestart()}),this.root.querySelector("#btn-result-menu").addEventListener("click",()=>{this.callbacks.onReturnToMenu()}),this.root.querySelectorAll("[data-track]").forEach(f=>{f.addEventListener("click",()=>{const p=f.dataset.track;this.syncTrackUI(p),this.callbacks.onSelectTrack(p)})}),this.root.querySelectorAll("[data-pause-track]").forEach(f=>{f.addEventListener("click",()=>{const p=f.dataset.pauseTrack;this.syncTrackUI(p),this.callbacks.onStartRun(p)})}),this.root.querySelectorAll("[data-weather]").forEach(f=>{f.addEventListener("click",()=>{const p=f.dataset.weather;this.syncWeatherUI(p),this.callbacks.onSelectWeather(p)})}),this.root.querySelectorAll("[data-time]").forEach(f=>{f.addEventListener("click",()=>this.callbacks.onSelectTime(f.dataset.time))}),this.root.querySelectorAll("[data-quality]").forEach(f=>{f.addEventListener("click",()=>{const p=f.dataset.quality;this.syncQualityUI(p),this.callbacks.onSettingsChange({quality:p})})});const o=this.root.querySelector("#slider-focal");o.addEventListener("input",()=>{const f=Number(o.value);this.focalValEl.textContent=`${f.toFixed(1)} mm`,this.callbacks.onSettingsChange({focalMm:f})});const a=this.root.querySelector("#slider-dist");a.addEventListener("input",()=>{const f=Number(a.value);this.distValEl.textContent=`${f}%`,this.callbacks.onSettingsChange({distortion:f/100})});const r=this.root.querySelector("#slider-bloom");r.addEventListener("input",()=>{const f=Number(r.value);this.bloomValEl.textContent=`${f}%`,this.callbacks.onSettingsChange({bloom:f/100})});const n=this.root.querySelector("#slider-grain");n.addEventListener("input",()=>{const f=Number(n.value);this.grainValEl.textContent=`${f}%`,this.callbacks.onSettingsChange({filmGrain:f/100})});const h=this.root.querySelector("#slider-visor-snow");h.addEventListener("input",()=>{const f=Number(h.value);this.visorSnowValEl.textContent=`${f}%`,this.callbacks.onSettingsChange({visorSnow:f/100})});const l=this.root.querySelector("#slider-vol");l.addEventListener("input",()=>{const f=Number(l.value);this.volValEl.textContent=`${f}%`,this.callbacks.onSettingsChange({volume:f/100})});const d=this.root.querySelector("#slider-sens");d.addEventListener("input",()=>{const f=Number(d.value);this.sensValEl.textContent=`${f}%`,this.callbacks.onSettingsChange({touchSensitivity:f/100})});let g=t.gogglesEnabled;this.root.querySelector("#row-goggles").addEventListener("click",()=>{g=!g,this.gogglesToggleEl.classList.toggle("on",g),this.callbacks.onSettingsChange({gogglesEnabled:g})});let c=t.drsEnabled;this.root.querySelector("#row-drs").addEventListener("click",()=>{c=!c,this.drsToggleEl.classList.toggle("on",c),this.callbacks.onSettingsChange({drsEnabled:c})});let m=t.showPerfStats;this.root.querySelector("#row-perf").addEventListener("click",()=>{m=!m,this.perfToggleEl.classList.toggle("on",m),this.perfEl.classList.toggle("hidden",!m),this.callbacks.onSettingsChange({showPerfStats:m})})}syncTrackUI(t){this.selectedTrackId=t;const s=rt[t];this.trackTagEl.textContent=s.name,this.progressTrackEl.style.display=s.mode==="sprint"?"block":"none",this.root.querySelectorAll("[data-track]").forEach(e=>{e.classList.toggle("active",e.dataset.track===t)}),this.root.querySelectorAll("[data-pause-track]").forEach(e=>{e.classList.toggle("active",e.dataset.pauseTrack===t)})}syncTrackBestTimes(t){for(const s of Gt){const e=this.root.querySelector(`[data-pb="${s}"]`);if(!e||rt[s].mode!=="sprint")continue;const o=t[s];o!==null?(e.textContent=`PB ${Ct(o)} · GHOST`,e.classList.remove("muted")):(e.textContent="NO RECORD",e.classList.add("muted"))}}syncWeatherUI(t){const s={clear:"CLEAR",snowfall:"SNOW",heavy_snow:"HEAVY SNOW",blizzard:"BLIZZARD"};this.weatherChipLabelEl.textContent=s[t],this.root.querySelectorAll("[data-weather]").forEach(e=>{e.classList.toggle("active",e.dataset.weather===t)})}syncTimeUI(t){this.root.querySelectorAll("[data-time]").forEach(s=>{s.classList.toggle("active",s.dataset.time===t)})}syncQualityUI(t){this.root.querySelectorAll("[data-quality]").forEach(s=>{s.classList.toggle("active",s.dataset.quality===t)})}showFirstRunGestureHint(){!this.isTouch||this.gestureHintShownOnce||(this.gestureHintShownOnce=!0,this.gestureHintEl.classList.remove("hidden"),this.gestureHintTimeout!==null&&window.clearTimeout(this.gestureHintTimeout),this.gestureHintTimeout=window.setTimeout(()=>{this.dismissGestureHint()},3200))}dismissGestureHint(){this.gestureHintEl.classList.add("hidden"),this.gestureHintTimeout!==null&&(window.clearTimeout(this.gestureHintTimeout),this.gestureHintTimeout=null)}updatePerfStats(t,s){this.perfEl.classList.toggle("hidden",!s),s&&(this.perfEl.textContent=`${t.fps} FPS · ${t.drawCalls} DC · ${t.resScalePct}%`)}setState(t,s,e,i){this.hudLayer.classList.toggle("hidden",t!=="playing"),this.menuOverlay.classList.toggle("hidden",t!=="menu"),this.pauseOverlay.classList.toggle("hidden",t!=="paused"),this.resultOverlay.classList.toggle("hidden",t!=="finished"&&t!=="crashed");const o=rt[s];if(i&&(t==="finished"||t==="crashed")){const a=i.telemetry;i.crashed?(this.resultHeadingEl.textContent="Crash",this.resultSubEl.textContent=i.mode==="sprint"?`${o.name} · crashed at ${Math.round(a.distanceM)} m.`:`${o.name} · distance ${Math.round(a.distanceM)} m.`):(this.resultHeadingEl.textContent=i.newRecord?`Record · ${o.name}`:`Finish · ${o.name}`,this.resultSubEl.textContent=i.newRecord?"This track’s ghost run is saved to localStorage.":e!==null?`Track best time: ${Ct(e)}`:"Sprint complete."),this.resultStatsEl.innerHTML=`
        <div class="stat-item">
          <span class="stat-label">Time</span>
          <span class="stat-value">${Ct(a.elapsedSec)}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">Distance</span>
          <span class="stat-value">${Math.round(a.distanceM)} m</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">Top speed</span>
          <span class="stat-value">${Math.round(a.maxSpeedKmh)} km/h</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">Near-Miss</span>
          <span class="stat-value">${a.nearMissTotal}</span>
        </div>
      `}}showNearMiss(t){this.alertTitleEl.textContent="NEAR MISS · +BOOST",this.alertComboEl.textContent=`×${t}`,this.alertEl.classList.add("visible"),this.alertHideTimeout!==null&&window.clearTimeout(this.alertHideTimeout),this.alertHideTimeout=window.setTimeout(()=>{this.alertEl.classList.remove("visible")},1150)}updateTelemetry(t,s){if(this.timerEl.textContent=Ct(t.elapsedSec),s==="sprint"&&t.ghostDeltaSec!==null){this.splitEl.style.display="inline-block";const r=t.ghostDeltaSec<=0,n=r?"−":"+";this.splitEl.textContent=`${n}${Math.abs(t.ghostDeltaSec).toFixed(2)}s`,this.splitEl.className=`hud-split tabular ${r?"ahead":"behind"}`}else this.splitEl.style.display="none";const e=Math.round(t.distanceM),i=s==="sprint"?`${e} / ${t.targetDistanceM} m`:`${e} m`;if(i!==this.lastDistText&&(this.distEl.textContent=i,this.lastDistText=i),s==="sprint"){const r=Math.min(100,t.distanceM/Math.max(1,t.targetDistanceM)*100);this.progressFillEl.style.width=`${r.toFixed(1)}%`}const o=`${Math.round(t.speedKmh)}`;o!==this.lastSpeedText&&(this.speedEl.textContent=o,this.speedEl.classList.toggle("fast",t.speedKmh>=105),this.lastSpeedText=o);const a=t.isAirborne?"AIRBORNE":t.brakeIntensity>.32?"HOCKEY STOP":t.iceFactor>.35?"ICE":t.groomFactor>.55?"VELVET":"POWDER";a!==this.lastSurfaceText&&(this.surfaceEl.textContent=a,this.surfaceEl.classList.toggle("ice",a==="ICE"),this.lastSurfaceText=a)}}function Oe(u){return new V({uniforms:{uTime:u.uTime,uSunDir:u.uSunDir,uSunColor:u.uSunColor,uSkyShadowColor:u.uSkyShadowColor,uSssColor:u.uSssColor,uFogColor:u.uFogColor,uSunMieColor:u.uSunMieColor,uFogDensity:u.uFogDensity,uHeightFalloff:u.uHeightFalloff,uMieStrength:u.uMieStrength,uHeadlampPos:u.uHeadlampPos,uHeadlampDir:u.uHeadlampDir,uHeadlampIntensity:u.uHeadlampIntensity,uLampPos:u.uLampPos,uLampCount:u.uLampCount},vertexShader:`
      uniform float uTime;

      attribute float aPartMask; // 0 = bark trunk, 1 = conifer boughs
      attribute float aOcclusion; // 0.35 deep inner core .. 1.0 outer tips

      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vInstColor;
      varying float vPartMask;
      varying float vOcclusion;
      varying float vLocalY;

      void main() {
        #ifdef USE_INSTANCING
          mat4 instMat = instanceMatrix;
        #else
          mat4 instMat = mat4(1.0);
        #endif
        #ifdef USE_INSTANCING_COLOR
          vec3 instCol = instanceColor;
        #else
          vec3 instCol = vec3(1.0);
        #endif

        vec3 pos = position;
        vec3 instOrigin = (modelMatrix * instMat * vec4(0.0, 0.0, 0.0, 1.0)).xyz;

        float heightNorm = clamp(pos.y / 11.2, 0.0, 1.0);
        float swayPhase = uTime * 1.55 + instOrigin.x * 0.17 + instOrigin.z * 0.13;
        float gust = sin(swayPhase) * 0.65 + sin(swayPhase * 2.1 + 1.2) * 0.35;
        float tipFlutter = sin(uTime * 3.8 + pos.x * 2.1 + pos.z * 2.3) * 0.035 * aPartMask * aOcclusion;
        float swayAmp = heightNorm * heightNorm * 0.34;
        pos.x += gust * swayAmp + tipFlutter;
        pos.z += cos(swayPhase * 0.85) * swayAmp * 0.52;

        vec4 worldPos = modelMatrix * instMat * vec4(pos, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * mat3(instMat) * normal);
        vInstColor = instCol;
        vPartMask = aPartMask;
        vOcclusion = aOcclusion;
        vLocalY = pos.y;

        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,fragmentShader:`
      ${dt}

      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyShadowColor;
      uniform vec3 uSssColor;
      uniform vec3 uFogColor;
      uniform vec3 uSunMieColor;
      uniform float uFogDensity;
      uniform float uHeightFalloff;
      uniform float uMieStrength;
      uniform vec3 uHeadlampPos;
      uniform vec3 uHeadlampDir;
      uniform float uHeadlampIntensity;
      uniform vec4 uLampPos[MAX_LAMPS];
      uniform float uLampCount;

      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vInstColor;
      varying float vPartMask;
      varying float vOcclusion;
      varying float vLocalY;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 L = normalize(uSunDir);
        vec3 V = normalize(cameraPosition - vWorldPos);

        // Bark vertical fissures vs dense boreal pine needles
        float barkGrain = valueNoise2(vec2(vWorldPos.x * 8.0 + vWorldPos.z * 8.0, vLocalY * 2.4));
        float nCoarse = valueNoise2(vWorldPos.xz * 1.65 + vec2(vLocalY * 1.2));
        float nFine = valueNoise2(vWorldPos.xz * 5.2 - vec2(vLocalY * 3.1));
        float detail = nCoarse * 0.65 + nFine * 0.35;

        vec3 barkCol = vec3(0.068, 0.044, 0.032) * (0.65 + 0.65 * barkGrain);
        vec3 needleCol = vec3(0.026, 0.066, 0.048) * vInstColor * (0.72 + 0.56 * detail);

        float snowThreshold = 0.24 + (detail - 0.5) * 0.30;
        float snowMask = smoothstep(snowThreshold, snowThreshold + 0.30, N.y) * vPartMask;
        snowMask *= smoothstep(0.32, 0.78, vOcclusion);
        snowMask = clamp(snowMask * (0.78 + 0.34 * clamp(vLocalY / 9.5, 0.0, 1.0)), 0.0, 1.0);

        vec3 baseAlbedo = mix(barkCol, needleCol, vPartMask);
        vec3 snowAlbedo = vec3(0.90, 0.94, 0.99);
        vec3 albedo = mix(baseAlbedo, snowAlbedo, snowMask);

        float heightAO = mix(0.45, 1.0, clamp(vLocalY / 8.0, 0.0, 1.0));
        float treeAO = mix(0.38, 1.0, vOcclusion) * heightAO;

        float wrapDiff = clamp((dot(N, L) + 0.22) / 1.22, 0.0, 1.0);
        vec3 ambient = uSkyShadowColor * (0.52 + 0.46 * clamp(N.y * 0.5 + 0.5, 0.0, 1.0)) * treeAO;
        vec3 sunLight = uSunColor * wrapDiff * 0.48 * treeAO;

        float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0) * max(dot(V, -L) * 0.5 + 0.5, 0.0);
        vec3 rimGlow = uSssColor * rim * (0.12 + 0.32 * snowMask) * vOcclusion;

        // Analytical Night Piste streetlamps + helmet headlamp
        float streetMask = 0.0;
        vec3 toStreet = vec3(0.0, 1.0, 0.0);
        vec3 streetLight = evalStreetLamps(
          vWorldPos, N, uLampPos, uLampCount, streetMask, toStreet
        );

        float lampMask = 0.0;
        vec3 toLamp = vec3(0.0, 1.0, 0.0);
        vec3 lampLight = evalHeadlamp(
          vWorldPos, N, uHeadlampPos, uHeadlampDir, uHeadlampIntensity, lampMask, toLamp
        );

        vec3 color = albedo * (ambient + sunLight + (streetLight + lampLight) * treeAO) + rimGlow;

        color = applyAlpineFog(
          color,
          vWorldPos,
          cameraPosition,
          L,
          uFogColor,
          uSunMieColor,
          uFogDensity,
          uHeightFalloff,
          uMieStrength
        );

        gl_FragColor = vec4(color, 1.0);
      }
    `})}function Ve(u){return new V({uniforms:{uSunDir:u.uSunDir,uSunColor:u.uSunColor,uSkyShadowColor:u.uSkyShadowColor,uFogColor:u.uFogColor,uSunMieColor:u.uSunMieColor,uFogDensity:u.uFogDensity,uHeightFalloff:u.uHeightFalloff,uMieStrength:u.uMieStrength,uHeadlampPos:u.uHeadlampPos,uHeadlampDir:u.uHeadlampDir,uHeadlampIntensity:u.uHeadlampIntensity,uLampPos:u.uLampPos,uLampCount:u.uLampCount},vertexShader:`
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vInstColor;
      varying float vLocalY;

      void main() {
        #ifdef USE_INSTANCING
          mat4 instMat = instanceMatrix;
        #else
          mat4 instMat = mat4(1.0);
        #endif
        #ifdef USE_INSTANCING_COLOR
          vec3 instCol = instanceColor;
        #else
          vec3 instCol = vec3(1.0);
        #endif
        vec4 worldPos = modelMatrix * instMat * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * mat3(instMat) * normal);
        vInstColor = instCol;
        vLocalY = position.y;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,fragmentShader:`
      ${dt}

      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyShadowColor;
      uniform vec3 uFogColor;
      uniform vec3 uSunMieColor;
      uniform float uFogDensity;
      uniform float uHeightFalloff;
      uniform float uMieStrength;
      uniform vec3 uHeadlampPos;
      uniform vec3 uHeadlampDir;
      uniform float uHeadlampIntensity;
      uniform vec4 uLampPos[MAX_LAMPS];
      uniform float uLampCount;

      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vInstColor;
      varying float vLocalY;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 L = normalize(uSunDir);

        float strata = sin(vWorldPos.y * 5.2 + valueNoise2(vWorldPos.xz * 1.1) * 3.4) * 0.5 + 0.5;
        float rockNoise = fbm2(vWorldPos.xz * 1.55 + vec2(vWorldPos.y * 2.1));
        vec3 granite = vec3(0.088, 0.102, 0.125) * vInstColor * (0.58 + 0.52 * rockNoise + 0.22 * strata);

        float ledgeSnow = smoothstep(0.46, 0.70, N.y + (rockNoise - 0.5) * 0.28);
        float baseDrift = 1.0 - smoothstep(-0.08, 0.30 + rockNoise * 0.14, vLocalY);
        float snowMask = clamp(max(ledgeSnow, baseDrift * 0.85), 0.0, 1.0);
        vec3 albedo = mix(granite, vec3(0.91, 0.95, 0.99), snowMask);

        float baseAO = mix(0.68, 1.0, smoothstep(-0.1, 0.55, vLocalY));
        float wrapDiff = clamp((dot(N, L) + 0.18) / 1.18, 0.0, 1.0);
        vec3 ambient = uSkyShadowColor * (0.56 + 0.42 * clamp(N.y, 0.0, 1.0)) * baseAO;
        vec3 sunLight = uSunColor * wrapDiff * 0.50 * baseAO;

        float streetMask = 0.0;
        vec3 toStreet = vec3(0.0, 1.0, 0.0);
        vec3 streetLight = evalStreetLamps(vWorldPos, N, uLampPos, uLampCount, streetMask, toStreet);

        float lampMask = 0.0;
        vec3 toLamp = vec3(0.0, 1.0, 0.0);
        vec3 lampLight = evalHeadlamp(
          vWorldPos, N, uHeadlampPos, uHeadlampDir, uHeadlampIntensity, lampMask, toLamp
        );

        vec3 color = albedo * (ambient + sunLight + streetLight + lampLight);
        color = applyAlpineFog(
          color, vWorldPos, cameraPosition, L,
          uFogColor, uSunMieColor, uFogDensity, uHeightFalloff, uMieStrength
        );
        gl_FragColor = vec4(color, 1.0);
      }
    `})}function Ue(u){return new V({transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-4,polygonOffsetUnits:-4,uniforms:{uSkyShadowColor:u.uSkyShadowColor,uFogDensity:u.uFogDensity},vertexShader:`
      varying vec2 vUv;
      varying float vCamDist;
      void main() {
        vUv = uv;
        #ifdef USE_INSTANCING
          vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);
        #else
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
        #endif
        vCamDist = length(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,fragmentShader:`
      uniform vec3 uSkyShadowColor;
      uniform float uFogDensity;
      varying vec2 vUv;
      varying float vCamDist;

      void main() {
        vec2 c = (vUv - 0.5) * 2.0;
        float r2 = dot(c, c);
        if (r2 > 1.0) discard;

        float core = exp(-r2 * 4.2) * 0.45;
        float skirt = pow(1.0 - r2, 1.75) * 0.52;
        float alpha = clamp(core + skirt, 0.0, 0.80);
        float fogFade = exp(-vCamDist * uFogDensity * 1.15);
        alpha *= fogFade;

        vec3 shadowCol = uSkyShadowColor * 0.16;
        gl_FragColor = vec4(shadowCol, alpha);
      }
    `})}function xt(u,t={}){const s=t.baseColor??new E(16777215);return new V({vertexColors:t.vertexColors??!1,defines:{...t.useEmissiveAttr?{USE_EMISSIVE_ATTR:1}:{}},uniforms:{uBaseColor:{value:s},uSnowTop:{value:t.snowTop??.35},uEmissive:{value:t.emissive??0},uSunDir:u.uSunDir,uSunColor:u.uSunColor,uSkyShadowColor:u.uSkyShadowColor,uFogColor:u.uFogColor,uSunMieColor:u.uSunMieColor,uFogDensity:u.uFogDensity,uHeightFalloff:u.uHeightFalloff,uMieStrength:u.uMieStrength,uHeadlampPos:u.uHeadlampPos,uHeadlampDir:u.uHeadlampDir,uHeadlampIntensity:u.uHeadlampIntensity,uLampPos:u.uLampPos,uLampCount:u.uLampCount},vertexShader:`
      #ifdef USE_EMISSIVE_ATTR
        attribute float aEmissive;
      #endif
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vColor;
      varying float vEmissive;

      void main() {
        #ifdef USE_EMISSIVE_ATTR
          vEmissive = aEmissive;
        #else
          vEmissive = 0.0;
        #endif
        #ifdef USE_COLOR
          vColor = color;
        #else
          vColor = vec3(1.0);
        #endif
        #ifdef USE_INSTANCING
          #ifdef USE_INSTANCING_COLOR
            vColor *= instanceColor;
          #endif
          vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vWorldNormal = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        #else
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
        #endif
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,fragmentShader:`
      ${dt}

      uniform vec3 uBaseColor;
      uniform float uSnowTop;
      uniform float uEmissive;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyShadowColor;
      uniform vec3 uFogColor;
      uniform vec3 uSunMieColor;
      uniform float uFogDensity;
      uniform float uHeightFalloff;
      uniform float uMieStrength;
      uniform vec3 uHeadlampPos;
      uniform vec3 uHeadlampDir;
      uniform float uHeadlampIntensity;
      uniform vec4 uLampPos[MAX_LAMPS];
      uniform float uLampCount;

      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vColor;
      varying float vEmissive;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 L = normalize(uSunDir);

        vec3 albedo = uBaseColor * vColor;
        // Subtle procedural timber / metal grain variation
        float grain = 0.90 + 0.18 * valueNoise2(vWorldPos.xz * 2.8 + vec2(vWorldPos.y * 4.5));
        albedo *= mix(grain, 1.0, clamp(vEmissive, 0.0, 1.0));

        if (uSnowTop > 0.01 && vEmissive < 0.1) {
          float sMask = smoothstep(0.66, 0.88, N.y) * uSnowTop;
          albedo = mix(albedo, vec3(0.91, 0.95, 0.99), sMask);
        }

        float wrapDiff = clamp((dot(N, L) + 0.22) / 1.22, 0.0, 1.0);
        vec3 ambient = uSkyShadowColor * 0.62;
        vec3 sunLight = uSunColor * wrapDiff * 0.52;

        float streetMask = 0.0;
        vec3 toStreet = vec3(0.0, 1.0, 0.0);
        vec3 streetLight = evalStreetLamps(vWorldPos, N, uLampPos, uLampCount, streetMask, toStreet);

        float lampMask = 0.0;
        vec3 toLamp = vec3(0.0, 1.0, 0.0);
        vec3 lampLight = evalHeadlamp(
          vWorldPos, N, uHeadlampPos, uHeadlampDir, uHeadlampIntensity, lampMask, toLamp
        );

        // Emissive HDR glow (glowing chalet warm windows & blazing Night Piste streetlamp bulbs!)
        float totalEmissive = uEmissive + vEmissive;
        vec3 color = albedo * (ambient + sunLight + streetLight + lampLight) + albedo * totalEmissive;

        color = applyAlpineFog(
          color, vWorldPos, cameraPosition, L,
          uFogColor, uSunMieColor, uFogDensity, uHeightFalloff, uMieStrength
        );
        gl_FragColor = vec4(color, 1.0);
      }
    `})}function _e(u){return new V({transparent:!0,depthWrite:!1,blending:Bt,side:ue,uniforms:{uTime:u.uTime,uFogDensity:u.uFogDensity},vertexShader:`
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying float vCamDist;

      void main() {
        vUv = uv; // uv.y = 1 at bulb apex, 0 at snow base
        vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vec4 mvPos = viewMatrix * worldPos;
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(mat3(viewMatrix) * mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        vCamDist = length(vViewPos);
        gl_Position = projectionMatrix * mvPos;
      }
    `,fragmentShader:`
      uniform float uTime;
      uniform float uFogDensity;

      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying float vCamDist;

      void main() {
        // vUv.y = 1 near luminaire bulb -> 0 near snow surface
        float topFade = smoothstep(1.0, 0.86, vUv.y);
        float bottomFade = smoothstep(0.0, 0.55, vUv.y);
        float heightCurve = pow(vUv.y, 1.45);

        vec3 V = normalize(vViewPos);
        float edge = abs(dot(normalize(vNormalView), V));
        float softEdge = pow(edge, 1.55);

        // Fade smoothly right next to camera lens & into distant horizon fog
        float nearFade = smoothstep(3.5, 11.0, vCamDist);
        float farFade = exp(-vCamDist * uFogDensity * 0.95) * (1.0 - smoothstep(170.0, 260.0, vCamDist));

        float alpha = topFade * bottomFade * (0.28 + 0.72 * heightCurve) * softEdge * nearFade * farFade * 0.19;
        if (alpha <= 0.002) discard;

        // Warm sodium-amber top fading gently to cool frosted mist below
        vec3 beamCol = mix(vec3(0.76, 0.88, 1.05), vec3(1.45, 1.06, 0.62), vUv.y);
        gl_FragColor = vec4(beamCol * alpha * 1.4, alpha);
      }
    `})}function qe(u){return new V({uniforms:{uSunDir:u.uSunDir,uSunColor:u.uSunColor,uSkyShadowColor:u.uSkyShadowColor,uSssColor:u.uSssColor,uFogColor:u.uFogColor,uSunMieColor:u.uSunMieColor,uFogDensity:u.uFogDensity,uMieStrength:u.uMieStrength},vertexShader:`
      attribute float aRangeLayer;

      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying float vElev;
      varying float vLayer;

      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vElev = position.y;
        vLayer = aRangeLayer;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,fragmentShader:`
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyShadowColor;
      uniform vec3 uSssColor;
      uniform vec3 uFogColor;
      uniform vec3 uSunMieColor;
      uniform float uFogDensity;
      uniform float uMieStrength;

      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying float vElev;
      varying float vLayer;

      ${dt}

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 L = normalize(uSunDir);
        vec3 rel = vWorldPos - cameraPosition;
        vec3 viewDir = normalize(rel);

        float ridgeNoise = fbm2(vWorldPos.xz * 0.011 + vec2(vElev * 0.015));
        float fineCrag = valueNoise2(vWorldPos.xz * 0.036);

        float elevBoost = smoothstep(45.0, 210.0, vElev) * 0.24;
        float snowLine = smoothstep(0.32, 0.62, N.y + (ridgeNoise - 0.45) * 0.42 + (fineCrag - 0.5) * 0.16 + elevBoost);

        vec3 graniteCol = vec3(0.065, 0.082, 0.118) * (0.72 + 0.55 * fineCrag);
        vec3 snowCol = vec3(0.90, 0.94, 0.99);
        vec3 albedo = mix(graniteCol, snowCol, clamp(snowLine, 0.0, 1.0));

        float ndl = max(dot(N, L), 0.0);
        float wrap = clamp((dot(N, L) + 0.16) / 1.16, 0.0, 1.0);

        float peakGlowMask = smoothstep(65.0, 215.0, vElev) * smoothstep(0.05, 0.55, ndl);
        vec3 alpenglow = uSssColor * peakGlowMask * 0.92;

        vec3 color = albedo * (uSkyShadowColor * 0.78 + uSunColor * wrap * 0.48) + alpenglow;

        float sunCos = dot(viewDir, L);
        float mieMix = clamp(
          (miePhase(sunCos, 0.56) * 0.85 + miePhase(sunCos, 0.82) * 0.28) * uMieStrength,
          0.0,
          1.0
        );
        vec3 aerialCol = mix(uFogColor, uSunMieColor, mieMix);

        float layerFog = mix(0.28, 0.56, vLayer);
        float baseHaze = 1.0 - smoothstep(-60.0, 135.0, vElev);
        float fogAmount = clamp(layerFog + uFogDensity * 48.0 + baseHaze * 0.58, 0.0, 0.985);
        color = mix(color, aerialCol, fogAmount);

        gl_FragColor = vec4(color, 1.0);
      }
    `})}const zt=110,Dt=34;class Xe{config;seed;phase1=0;phase2=0;phase3=0;phase4=0;kickerCache=new Map;constructor(t="alpenglow_ridge"){this.config=rt[t],this.seed=this.config.seed,this.configure(t,this.config.seed)}configure(t,s){this.config=rt[t],this.seed=(s??this.config.seed)>>>0;const e=new Et(this.seed);this.phase1=e.range(0,Math.PI*2),this.phase2=e.range(0,Math.PI*2),this.phase3=e.range(0,Math.PI*2),this.phase4=e.range(0,Math.PI*2),this.kickerCache.clear()}getBiomeAt(t){if(!this.config.dynamicBiomes)return"powder_bowl";const s=Math.max(0,-t),e=Math.floor(s/420)%4;return e===0?"timber":e===1?"couloir":e===2?"powder_bowl":"kicker_park"}getCenterX(t){const s=Math.max(0,-t),e=ot(10,140,s),i=this.config.curveAmp,o=Math.sin(s*.0068+this.phase1)*31+Math.sin(s*.0155+this.phase2)*13+Math.sin(s*.0031+this.phase3)*40-(Math.sin(this.phase1)*31+Math.sin(this.phase2)*13+Math.sin(this.phase3)*40),a=(Math.sin(s*this.config.turnFrequency+this.phase4)-Math.sin(this.phase4))*this.config.turnAmplitude;return(o*i+a)*e}getCenterSlope(t){return(this.getCenterX(t-1.5)-this.getCenterX(t+1.5))/(2*1.5)}getCurvature(t){const e=this.getCenterX(t+3),i=this.getCenterX(t);return(this.getCenterX(t-3)-2*i+e)/9}getGroomHalfWidth(t){const s=Math.max(0,-t);let e=this.config.groomBaseWidth+Math.sin(s*.0095+this.phase2)*2.1;if(this.config.dynamicBiomes){const i=this.getBiomeAt(t);i==="timber"?e-=2.2:i==="couloir"?e-=2.6:i==="powder_bowl"&&(e+=3.2)}return this.config.mode==="sprint"&&s>2280&&(e+=ot(2280,2460,s)*6.5),Math.max(8.2,e)}getGroomFactor(t,s){const e=this.getCenterX(s),i=this.getGroomHalfWidth(s),o=Math.abs(t-e);return 1-ot(i*.8,i*1.18,o)}getIceFactor(t,s){const e=this.config.iceAmount;if(e<=.01)return 0;const i=this.getGroomFactor(t,s);if(i<.25)return 0;const o=St(t*.055,s*.032,this.seed+503),a=St(t*.14,s*.09,this.seed+719),r=o*.68+a*.32,n=.82-e*.34;return ot(n,n+.16,r)*ot(.25,.75,i)}fillNearestStreetLamps(t,s){if(!this.config.hasStreetLamps){for(let o=0;o<Ht;o++)s[o].set(0,-9999,0,0);return 0}const e=Math.max(0,Math.floor(-t/Dt)-2);let i=0;for(let o=0;o<Ht;o++){const a=e+o,r=-(a*Dt+14),n=a%2===0?-1:1,h=this.getCenterX(r),l=this.getGroomHalfWidth(r),d=h+n*(l+1.45),g=d-n*2.55,m=this.getBaseHeight(d,r)+9.4;s[i].set(g,m,r,1),i++}return i}getKickerForChunk(t){if(t<1)return null;const s=this.kickerCache.get(t);if(s!==void 0)return s;const e=-(t*zt+55);let i=this.config.kickerChance;this.config.dynamicBiomes&&this.getBiomeAt(e)==="kicker_park"&&(i=.92);const o=new Et((this.seed^Math.imul(t+17,2654435761))>>>0);if(o.next()>i)return this.kickerCache.set(t,null),null;const a=-(t*zt+o.range(32,zt-26));if(this.config.mode==="sprint"&&Math.abs(a+this.config.targetDistanceM)<95)return this.kickerCache.set(t,null),null;const r=this.getCenterX(a),n=this.getGroomHalfWidth(a),h=o.range(-n*.38,n*.38),l=this.getCenterSlope(a),d={id:t,x:r+h,z:a,length:o.range(16,19.5),width:o.range(8,10.5),height:o.range(1.75,2.35),yaw:Math.atan2(l,-1)};return this.kickerCache.set(t,d),d}getKickerElevation(t,s){const e=-s;if(e<40)return 0;const i=Math.floor(e/zt);for(let o=i-1;o<=i+1;o++){const a=this.getKickerForChunk(o);if(!a)continue;const r=s-a.z,n=a.length*.5;if(r>n+1.5||r<-n-1)continue;const h=t-a.x,l=a.width*.5;if(Math.abs(h)>l+1.8)continue;const d=k((n-r)/a.length,0,1),g=r<-n?1-ot(0,1,-n-r):1,c=1-ot(l*.85,l+1.5,Math.abs(h)),m=d*d*(1.15-.15*d);return a.height*m*c*g}return 0}getBaseHeight(t,s){const e=-s,i=this.getCenterX(s),o=t-i,a=Math.abs(o),r=this.getGroomHalfWidth(s),n=-this.config.slopeSteepness*e+Math.sin(e*.0082+this.phase1)*4.6,h=Math.sin(e*.026+this.phase2)*2.1+Math.cos(e*.058+this.phase3)*.85,l=this.getCurvature(s),d=k(l*54,-.19,.19)*k(o,-r*1.4,r*1.4),g=ot(r*.7,r*2.4,a)*3.8,c=Math.max(0,a-(r+7.5)),m=c*.24+Math.min(c*c*.0065,38),f=ot(r*.85,r*1.5,a),p=St(t*.065,s*.065,this.seed+11)-.5,b=St(t*.16,s*.16,this.seed+29)-.5,v=f*(p*2.4+b*.85),w=ot(r+14,r+55,a)*(St(t*.025,s*.025,this.seed+71)-.3)*12;return n+h+d+g+m+v+w}getHeight(t,s){return this.getBaseHeight(t,s)+this.getKickerElevation(t,s)}getNormal(t,s,e){const o=this.getHeight(t-.45,s),a=this.getHeight(t+.45,s),r=this.getHeight(t,s+.45),n=this.getHeight(t,s-.45);return e.set(o-a,2*.45,n-r).normalize(),e}getBaseNormal(t,s,e){const o=this.getBaseHeight(t-.6,s),a=this.getBaseHeight(t+.6,s),r=this.getBaseHeight(t,s+.6),n=this.getBaseHeight(t,s-.6);return e.set(o-a,2*.6,n-r).normalize(),e}}class $e{mesh;geometry;cols=64;rows=96;stepZ=3;behindRows=10;posAttr;normAttr;groomAttr;iceAttr;tangentAttr;lateralOffsets;lastAnchorStep=Number.NaN;tmpNormal=new K;constructor(t){const s=this.cols*this.rows,e=new Float32Array(s*3),i=new Float32Array(s*3),o=new Float32Array(s),a=new Float32Array(s),r=new Float32Array(s*2);this.lateralOffsets=new Float32Array(this.cols);for(let d=0;d<this.cols;d++){const g=d/(this.cols-1)*2-1,c=g<0?-1:1,m=Math.abs(g);this.lateralOffsets[d]=c*(m*34+m*m*m*82)}const n=(this.cols-1)*(this.rows-1)*6,h=new Uint32Array(n);let l=0;for(let d=0;d<this.rows-1;d++)for(let g=0;g<this.cols-1;g++){const c=d*this.cols+g,m=c+1,f=(d+1)*this.cols+g,p=f+1;h[l++]=c,h[l++]=m,h[l++]=f,h[l++]=m,h[l++]=p,h[l++]=f}this.geometry=new mt,this.posAttr=new it(e,3),this.normAttr=new it(i,3),this.groomAttr=new it(o,1),this.iceAttr=new it(a,1),this.tangentAttr=new it(r,2),this.posAttr.setUsage(at),this.normAttr.setUsage(at),this.groomAttr.setUsage(at),this.iceAttr.setUsage(at),this.tangentAttr.setUsage(at),this.geometry.setAttribute("position",this.posAttr),this.geometry.setAttribute("normal",this.normAttr),this.geometry.setAttribute("aGroom",this.groomAttr),this.geometry.setAttribute("aIce",this.iceAttr),this.geometry.setAttribute("aTrackTangent",this.tangentAttr),this.geometry.setIndex(new it(h,1)),this.mesh=new N(this.geometry,t),this.mesh.frustumCulled=!1}forceRebuild(t,s){this.lastAnchorStep=Number.NaN,this.update(t,s)}update(t,s){const e=Math.floor(-s/this.stepZ);if(e===this.lastAnchorStep)return;const i=e-this.lastAnchorStep;this.lastAnchorStep=e;const o=this.posAttr.array,a=this.normAttr.array,r=this.groomAttr.array,n=this.iceAttr.array,h=this.tangentAttr.array,l=e-this.behindRows;let d=0;if(i>0&&i<this.rows){const c=i*this.cols;o.copyWithin(0,c*3),a.copyWithin(0,c*3),r.copyWithin(0,c),n.copyWithin(0,c),h.copyWithin(0,c*2),d=this.rows-i}let g=d*this.cols;for(let c=d;c<this.rows;c++){const m=-(l+c)*this.stepZ,f=t.getCenterX(m),p=t.getCenterSlope(m),b=1/Math.hypot(p,-1),v=p*b,w=-1*b;for(let S=0;S<this.cols;S++){const M=f+this.lateralOffsets[S],y=t.getBaseHeight(M,m);t.getBaseNormal(M,m,this.tmpNormal);const C=t.getGroomFactor(M,m),F=t.getIceFactor(M,m),T=g*3;o[T]=M,o[T+1]=y,o[T+2]=m,a[T]=this.tmpNormal.x,a[T+1]=this.tmpNormal.y,a[T+2]=this.tmpNormal.z,r[g]=C,n[g]=F;const z=g*2;h[z]=v,h[z+1]=w,g++}}this.posAttr.needsUpdate=!0,this.normAttr.needsUpdate=!0,this.groomAttr.needsUpdate=!0,this.iceAttr.needsUpdate=!0,this.tangentAttr.needsUpdate=!0}dispose(){this.geometry.dispose(),Array.isArray(this.mesh.material)?this.mesh.material.forEach(t=>t.dispose()):this.mesh.material.dispose()}}const tt=48,Ke=1,Ye=6,te=280,ee=360,fe=300;class Ze{constructor(t){this.atmo=t;const s=document.createElement("canvas");s.width=s.height=1024,this.ctx=s.getContext("2d"),this.texture=new ct(s),this.texture.flipY=!1,this.texture.minFilter=X,this.texture.generateMipmaps=!1,this.stamp.width=64,this.stamp.height=128;const e=this.stamp.getContext("2d"),i=e.createImageData(64,128);for(let o=0;o<128;o++){const a=(o+.5)/128,r=.86-.62*a+.07*Math.cos(a*32),n=Math.min(1,a*9,(1-a)*4);for(let h=0;h<64;h++){const l=(h-31.5)/(32*r),d=Math.max(0,1-l*l);i.data[(o*64+h)*4+3]=205*d*d*n}}e.putImageData(i,0,0)}enabled={value:!0};bounds=new yt;texture;count=0;trees=new Float32Array(fe*3);ctx;stamp=document.createElement("canvas");lastSun=new K;dirty=!0;clear(){this.count=0,this.dirty=!0}add(t,s,e){const i=this.count++*3;this.trees[i]=t,this.trees[i+1]=s,this.trees[i+2]=e}update(){if(!this.enabled.value)return;const t=this.atmo.uSunDir.value;if(!this.dirty&&this.lastSun.distanceToSquared(t)<25e-6)return;this.lastSun.copy(t),this.dirty=!1;const s=this.ctx;if(s.setTransform(1,0,0,1,0,0),s.clearRect(0,0,1024,1024),this.texture.needsUpdate=!0,!this.count)return;let e=1/0,i=1/0,o=-1/0,a=-1/0;for(let m=0;m<this.count*3;m+=3)e=Math.min(e,this.trees[m]),o=Math.max(o,this.trees[m]),i=Math.min(i,this.trees[m+1]),a=Math.max(a,this.trees[m+1]);const r=Math.max(320,Math.ceil(Math.max(o-e+64,a-i+64)/64)*64),n=1024/r,h=Math.floor((e-32)*n)/n,l=Math.floor((i-32)*n)/n;this.bounds.set(h,l,1/r,1/r);const d=Math.atan2(t.x,-t.z),g=Math.cos(d)*n,c=Math.sin(d)*n;for(let m=0;m<this.count*3;m+=3){const f=this.trees[m+2],p=Math.min(26,f*8.2/Math.max(.3,t.y*2.2));s.setTransform(g,c,-c,g,(this.trees[m]-h)*n,(this.trees[m+1]-l)*n),s.drawImage(this.stamp,-2.2*f,0,4.4*f,p)}}}const se=120,vt=760,ie=180,oe=6,ae=12,re=12,qt=16,ge=[-1,1];function Wt(u){const t=[],s=[],e=[],i=[],o=[];for(let r=0;r<u.length;r++){const n=u[r],h=n.geo.index?n.geo.toNonIndexed():n.geo;h.attributes.normal||h.computeVertexNormals();const l=h.attributes.position,d=h.attributes.normal,g=h.attributes.uv,c=n.emissive??0;for(let m=0;m<l.count;m++)t.push(l.getX(m),l.getY(m),l.getZ(m)),s.push(d?d.getX(m):0,d?d.getY(m):1,d?d.getZ(m):0),e.push(g?g.getX(m):0,g?g.getY(m):0),i.push(n.r,n.g,n.b),o.push(c);h!==n.geo&&h.dispose(),n.geo.dispose()}const a=new mt;return a.setAttribute("position",new Y(t,3)),a.setAttribute("normal",new Y(s,3)),a.setAttribute("uv",new Y(e,2)),a.setAttribute("color",new Y(i,3)),a.setAttribute("aEmissive",new Y(o,1)),a}function ne(u){const t=[],s=[],e=[],i=[],o=(w,S,M,y,C)=>{const F=t.length/3;return t.push(w,S,M),s.push(y),e.push(C),F},a=new Et(u==="near"?91337:44811),r=u==="near"?6:5,n=[-1.2,3.6,9.2],h=[.29,.16,.045],l=[0,.09,-.04],d=[0,-.06,.05],g=[.34,.45,.68],c=[];for(let w=0;w<n.length;w++){c.push(t.length/3);for(let S=0;S<r;S++){const M=S/r*Math.PI*2;o(l[w]+Math.cos(M)*h[w],n[w],d[w]+Math.sin(M)*h[w],0,g[w])}}for(let w=0;w<n.length-1;w++){const S=c[w],M=c[w+1];for(let y=0;y<r;y++){const C=(y+1)%r;i.push(S+y,S+C,M+C,S+y,M+C,M+y)}}const m=u==="near"?[{y:1.95,count:7,len:2.58,width:.94,droop:1.06,thick:.44,twist:.15},{y:3.3,count:7,len:2.26,width:.85,droop:.92,thick:.4,twist:.62},{y:4.65,count:6,len:1.88,width:.75,droop:.78,thick:.36,twist:1.18},{y:6,count:6,len:1.5,width:.64,droop:.62,thick:.31,twist:1.78},{y:7.25,count:5,len:1.12,width:.52,droop:.46,thick:.26,twist:2.35},{y:8.35,count:5,len:.78,width:.42,droop:.3,thick:.23,twist:2.95},{y:9.2,count:4,len:.5,width:.32,droop:.18,thick:.19,twist:.55}]:[{y:2.25,count:5,len:2.52,width:1.12,droop:1.05,thick:.5,twist:.2},{y:4.55,count:5,len:1.95,width:.92,droop:.82,thick:.42,twist:.9},{y:6.8,count:4,len:1.32,width:.7,droop:.55,thick:.34,twist:1.7},{y:8.65,count:4,len:.74,width:.46,droop:.26,thick:.25,twist:2.5}];for(let w=0;w<m.length;w++){const S=m[w],M=(S.y+1.2)/10.4,y=Math.sin(M*Math.PI)*.08,C=-Math.sin(M*Math.PI)*.05;for(let F=0;F<S.count;F++){const T=S.twist+F/S.count*Math.PI*2+a.range(-.18,.18),z=Math.cos(T),B=Math.sin(T),U=-B,I=z,x=S.len*a.range(.84,1.18),A=S.width*a.range(.86,1.14),H=S.droop*a.range(.82,1.22),D=S.y+a.range(-.18,.18),L=o(y+z*.08,D+S.thick*.85,C+B*.08,1,.38),O=o(y+z*.12,D-S.thick*.25,C+B*.12,1,.32),R=x*.54,W=D-H*.34,_=o(y+z*R,W+S.thick*.58,C+B*R,1,.84),q=o(y+z*R+U*A,W-S.thick*.12,C+B*R+I*A,1,.78),j=o(y+z*R-U*A,W-S.thick*.12,C+B*R-I*A,1,.78),J=o(y+z*x,D-H,C+B*x,1,1);i.push(L,q,_),i.push(L,_,j),i.push(_,q,J),i.push(_,J,j),i.push(O,j,q),i.push(q,j,J)}}const f=o(a.range(-.05,.05),10.9,a.range(-.05,.05),1,1),p=t.length/3,b=5;for(let w=0;w<b;w++){const S=w/b*Math.PI*2+.3,M=.44*a.range(.85,1.15);o(Math.cos(S)*M,8.95+a.range(-.1,.1),Math.sin(S)*M,1,.86)}for(let w=0;w<b;w++){const S=(w+1)%b;i.push(f,p+S,p+w)}const v=new mt;return v.setAttribute("position",new Y(t,3)),v.setAttribute("aPartMask",new Y(s,1)),v.setAttribute("aOcclusion",new Y(e,1)),v.setIndex(i),v.computeVertexNormals(),v}function Qe(){const u=new pe(1,2),t=u.attributes.position,s=new Et(4419),e=new Map;for(let o=0;o<t.count;o++){const a=t.getX(o),r=t.getY(o),n=t.getZ(o),h=`${Math.round(a*100)},${Math.round(r*100)},${Math.round(n*100)}`;let l=e.get(h);if(!l){const d=s.range(.74,1.24),g=r>.38?.68+(r-.38)*.42:r,c=r<-.1?1.32:1,m=1+Math.sin(n*3.1+r*2.4)*.16;l=[a*d*c*m,g*d*.78+.24,n*d*c],e.set(h,l)}t.setXYZ(o,l[0],l[1],l[2])}const i=u.index?u.toNonIndexed():u;return i.computeVertexNormals(),u.dispose(),i}function je(){const u=[];for(let e=0;e<22;e++){const i=e/22,o=(e+1)/22,a=(i+o)*.5,r=.5-a,n=i*i*(1.15-.15*i),h=o*o*(1.15-.15*o),l=(n+h)*.5,d=Math.atan2(h-n,o-i),g=Math.hypot(o-i,h-n)*.93,c=new G(.94,.048,g);c.rotateX(d),c.translate(0,l-.02,r);const m=a>.78,f=a>.58&&a<=.78&&e%2===0,p=.88+.18*Math.sin(e*4.3);u.push({geo:c,r:m?.86:f?.9:.42*p,g:m?.16:f?.91:.29*p,b:m?.1:f?.92:.19*p})}for(let e=0;e<2;e++){const i=ge[e];for(let a=0;a<22;a++){const r=a/22,n=(a+1)/22,h=(r+n)*.5,l=h*h*(1.15-.15*h),d=.5-h,g=Math.atan2(n*n*(1.15-.15*n)-r*r*(1.15-.15*r),n-r),c=new G(.055,.095,1.02/22);c.rotateX(g),c.translate(i*.49,l+.03,d),u.push({geo:c,r:.92,g:.24,b:.09})}const o=[.35,.65,.94];for(let a=0;a<o.length;a++){const r=o[a],n=r*r*(1.15-.15*r),h=n+.55,l=new G(.07,h,.06);l.translate(i*.47,n-h*.5,.5-r),u.push({geo:l,r:.24,g:.16,b:.1})}}const s=new G(.98,1.22,.05);return s.translate(0,.18,-.49),u.push({geo:s,r:.22,g:.15,b:.1}),Wt(u)}function Je(){const u=[],t=new $(.3,.36,1.8,8);t.translate(0,-.3,0),u.push({geo:t,r:.38,g:.41,b:.45});const s=new $(.11,.22,9.8,8);s.translate(0,5.1,0),u.push({geo:s,r:.34,g:.38,b:.44});const e=new $(.075,.095,2.75,8);e.rotateZ(-Math.PI*.44),e.translate(1.28,9.85,0),u.push({geo:e,r:.32,g:.36,b:.42});const i=new G(1.35,.08,.08);i.rotateZ(.42),i.translate(.58,9.35,0),u.push({geo:i,r:.26,g:.3,b:.36});const o=new G(.82,.22,1.15);o.rotateZ(-.18),o.translate(2.55,9.78,0),u.push({geo:o,r:.18,g:.21,b:.26});const a=new G(.68,.14,.96);return a.rotateZ(-.18),a.translate(2.55,9.62,0),u.push({geo:a,r:1,g:.84,b:.56,emissive:4.2}),Wt(u)}function ts(){const u=[],t=new G(7.6,3.6,9.2);t.translate(0,-.4,0),u.push({geo:t,r:.3,g:.32,b:.35});const s=new G(7.2,3.8,8.6);s.translate(0,3.2,0),u.push({geo:s,r:.34,g:.22,b:.14});const e=new $(4.1,4.1,8.5,3,1);e.rotateX(Math.PI*.5),e.rotateZ(Math.PI),e.scale(.95,.56,1),e.translate(0,6.25,0),u.push({geo:e,r:.32,g:.2,b:.13});const i=new G(5.5,.32,10.6);i.rotateZ(.56),i.translate(-2.25,6.45,0),u.push({geo:i,r:.18,g:.14,b:.12});const o=new G(5.5,.32,10.6);o.rotateZ(-.56),o.translate(2.25,6.45,0),u.push({geo:o,r:.18,g:.14,b:.12});const a=new G(5.55,.34,10.65);a.rotateZ(.56),a.translate(-2.25,6.72,0),u.push({geo:a,r:.92,g:.96,b:1});const r=new G(5.55,.34,10.65);r.rotateZ(-.56),r.translate(2.25,6.72,0),u.push({geo:r,r:.92,g:.96,b:1});const n=new G(.95,2.8,.95);n.translate(1.5,7.6,-1.6),u.push({geo:n,r:.28,g:.3,b:.33});const h=new G(7.6,.24,1.35);h.translate(0,3.65,4.9),u.push({geo:h,r:.28,g:.18,b:.11});const l=new G(7.8,.16,.22);l.translate(0,4.28,5.5),u.push({geo:l,r:.34,g:.22,b:.14});for(let c=0;c<7;c++){const m=new G(.16,.88,.18);m.translate(-3.55+c*(7.1/6),4.05,5.5),u.push({geo:m,r:.38,g:.25,b:.16})}for(let c=3.9;c<=4.16;c+=.26){const m=new G(7.35,.1,.12);m.translate(0,c,5.5),u.push({geo:m,r:.3,g:.19,b:.12})}const d=2.65,g=[[-1.8,2.7,4.34,1.25,1.15,.12],[1.8,2.7,4.34,1.25,1.15,.12],[0,4.6,4.34,1.55,1.15,.12],[3.64,2.7,-1.8,.12,1.15,1.45],[3.64,2.7,1.8,.12,1.15,1.45],[-3.64,2.7,-1.8,.12,1.15,1.45],[-3.64,2.7,1.8,.12,1.15,1.45]];for(let c=0;c<g.length;c++){const[m,f,p,b,v,w]=g[c],S=new G(b,v,w);S.translate(m,f,p),u.push({geo:S,r:1,g:.72,b:.32,emissive:d})}return Wt(u)}function es(){const u=[],t=new G(1.75,.22,1.95);t.translate(0,.12,0),u.push({geo:t,r:.25,g:.29,b:.34});const s=new G(.14,1.45,.18);s.translate(-.62,.88,0),u.push({geo:s,r:.22,g:.26,b:.32});const e=new G(.14,1.45,.18);e.translate(.62,.88,0),u.push({geo:e,r:.22,g:.26,b:.32});const i=new $(.56,.46,1.75,12);i.rotateX(Math.PI*.5-.42),i.translate(0,1.68,.15),u.push({geo:i,r:.94,g:.74,b:.1});const o=new Kt(.56,.065,6,14);o.rotateX(-.42),o.translate(0,2.02,.92),u.push({geo:o,r:.75,g:.8,b:.86});const a=new G(.48,.62,.36);a.translate(0,.68,-.58),u.push({geo:a,r:.16,g:.34,b:.62});const r=new bt(.11,8,6);return r.translate(0,2.38,-.25),u.push({geo:r,r:1,g:.55,b:.12,emissive:2.2}),Wt(u)}function ss(){const u=new $(.04,.048,2.65,6);return u.translate(0,1.18,0),u}function is(u,t,s){let e=0,i=.56,o=1,a=1;for(let r=0;r<4;r++){const n=St(u*o,t*o,s+r*37);let h=1-Math.abs(n*2-1);h=h*h*a,a=Math.min(1,Math.max(.2,h*1.65)),e+=h*i,o*=2.12,i*=.48}return e}function os(){const u=[],t=[],s=[],e=(o,a,r,n,h,l,d,g,c)=>{const m=u.length/3;for(let p=0;p<c;p++){const b=p/(c-1),v=Math.pow(Math.sin(b*Math.PI),1.35),w=o+b*(a-o);for(let S=0;S<=g;S++){const M=S/g*Math.PI*2,y=Math.cos(M),C=Math.sin(M),F=y*h,T=C*h,z=is(F+b*1.4,T+b*1.4,l),B=.65+.35*Math.sin(M*3+d*1.7)*Math.cos(M*2-.5),U=p===0||p===c-1?-170:-75+(r+z*n*B)*v,I=w+(z-.45)*42*v;u.push(y*I,U,C*I),t.push(d)}}const f=g+1;for(let p=0;p<c-1;p++)for(let b=0;b<g;b++){const v=m+p*f+b,w=v+1,S=m+(p+1)*f+b,M=S+1;s.push(v,S,w,w,S,M)}};e(560,760,48,125,3.8,3011,0,160,9),e(880,1240,88,225,4.6,7741,1,180,10);const i=new mt;return i.setAttribute("position",new Y(u,3)),i.setAttribute("aRangeLayer",new Y(t,1)),i.setIndex(s),i.computeVertexNormals(),i}class as{group=new Q;activeObstacles=[];spruceNearMesh;spruceFarMesh;rockMesh;aoMesh;treeShadows;poleMesh;kickerMesh;chaletMesh;cannonMesh;lampMastMesh;lampConeMesh;peaksMesh;finishArchGroup;lastCenterChunk=Number.NaN;quality="high";baseTreesPerChunk=56;nearLodDist=115;castShadowsEnabled=!0;dummy=new he;tmpNormal=new K;tmpUp=new K(0,1,0);tmpQuat=new Yt;tmpColor=new E;prevNearMissed=new Set;chunkRng=new Et(1);constructor(t){const s=Oe(t);this.spruceNearMesh=new st(ne("near"),s,te),this.spruceNearMesh.frustumCulled=!1,this.spruceNearMesh.setColorAt(0,this.tmpColor.setHex(16777215)),this.spruceFarMesh=new st(ne("far"),s,ee),this.spruceFarMesh.frustumCulled=!1,this.spruceFarMesh.setColorAt(0,this.tmpColor.setHex(16777215));const e=Ve(t);this.rockMesh=new st(Qe(),e,se),this.rockMesh.frustumCulled=!1,this.rockMesh.setColorAt(0,this.tmpColor.setHex(16777215));const i=new de(1,1);i.rotateX(-Math.PI*.5),this.aoMesh=new st(i,Ue(t),vt),this.aoMesh.frustumCulled=!1,this.aoMesh.renderOrder=2,this.treeShadows=new Ze(t),this.poleMesh=new st(ss(),xt(t,{baseColor:new E(16730644),snowTop:.14,emissive:.06}),ie),this.poleMesh.frustumCulled=!1;const o=xt(t,{snowTop:.28,vertexColors:!0,useEmissiveAttr:!0});this.kickerMesh=new st(je(),o,oe),this.kickerMesh.frustumCulled=!1,this.chaletMesh=new st(ts(),o,ae),this.chaletMesh.frustumCulled=!1,this.cannonMesh=new st(es(),o,re),this.cannonMesh.frustumCulled=!1,this.lampMastMesh=new st(Je(),o,qt),this.lampMastMesh.frustumCulled=!1;const a=11.2,r=new ce(7.2,a,20,1,!0);r.translate(0,-a*.5,0),this.lampConeMesh=new st(r,_e(t),qt),this.lampConeMesh.frustumCulled=!1,this.lampConeMesh.renderOrder=6,this.peaksMesh=new N(os(),qe(t)),this.peaksMesh.frustumCulled=!1,this.finishArchGroup=this.buildFinishArch(t),this.group.add(this.peaksMesh,this.aoMesh,this.spruceNearMesh,this.spruceFarMesh,this.rockMesh,this.poleMesh,this.kickerMesh,this.chaletMesh,this.cannonMesh,this.lampMastMesh,this.lampConeMesh,this.finishArchGroup)}setQuality(t,s,e){this.quality=t,t==="ultra"?(this.baseTreesPerChunk=64,this.nearLodDist=145,this.castShadowsEnabled=!0):t==="high"?(this.baseTreesPerChunk=52,this.nearLodDist=105,this.castShadowsEnabled=!0):(this.baseTreesPerChunk=34,this.nearLodDist=72,this.castShadowsEnabled=!1),this.treeShadows.enabled.value=this.castShadowsEnabled,s!==void 0&&e!==void 0&&(this.lastCenterChunk=Number.NaN,this.rebuildWindow(s,Math.floor(-e/tt),e))}buildFinishArch(t){const s=new Q,e=xt(t,{baseColor:new E(1449256),snowTop:.25}),i=xt(t,{baseColor:new E(16730644),snowTop:.1,emissive:.3}),o=xt(t,{baseColor:new E(16757844),snowTop:0,emissive:2.2}),a=new N(new G(.95,11.2,.95),e);a.position.set(-14.5,4.9,0);const r=new N(new G(.95,11.2,.95),e);r.position.set(14.5,4.9,0);const n=new N(new G(30.2,1.95,.85),i);n.position.set(0,9.8,0);const h=new N(new bt(.4,10,8),o);h.position.set(-14.5,10.8,0);const l=new N(new bt(.4,10,8),o);return l.position.set(14.5,10.8,0),s.add(a,r,n,h,l),s}reset(t,s){this.lastCenterChunk=Number.NaN;const e=t.config.mode==="sprint";if(this.finishArchGroup.visible=e,e){const i=-ut,o=t.getCenterX(i),a=t.getBaseHeight(o,i),r=t.getCenterSlope(i);this.finishArchGroup.position.set(o,a,i),this.finishArchGroup.rotation.set(0,Math.atan2(-r,1),0)}this.update(t,0,0,s)}update(t,s,e,i){this.peaksMesh.position.set(s,e-26,i);const o=Math.floor(-i/tt);o!==this.lastCenterChunk&&(this.lastCenterChunk=o,this.rebuildWindow(t,o,i))}rebuildWindow(t,s,e){let i=0,o=0;this.treeShadows.clear();let a=0,r=0,n=0,h=0,l=0,d=0,g=0;const c=t.config,m=c.mode==="sprint";this.prevNearMissed.clear();for(let y=0;y<this.activeObstacles.length;y++)this.activeObstacles[y].nearMissed&&this.prevNearMissed.add(this.activeObstacles[y].id);this.activeObstacles.length=0;const f=Math.max(-1,s-Ke),p=s+Ye,b=-(p+1)*tt,v=-f*tt+24;if(c.hasStreetLamps){const y=Math.max(0,Math.floor(-v/Dt)),C=Math.ceil(-b/Dt);for(let F=y;F<=C&&g<qt;F++){const T=-(F*Dt+14);if(T>8||m&&Math.abs(T+ut)<22)continue;const z=F%2===0?-1:1,B=t.getCenterX(T),U=t.getGroomHalfWidth(T),I=B+z*(U+1.45),x=t.getBaseHeight(I,T);this.dummy.position.set(I,x,T),this.dummy.rotation.set(0,z<0?0:Math.PI,0),this.dummy.scale.set(1,1,1),this.dummy.updateMatrix(),this.lampMastMesh.setMatrixAt(g,this.dummy.matrix);const A=I-z*2.55;this.dummy.position.set(A,x+9.55,T),this.dummy.rotation.set(0,0,z<0?.14:-.14),this.dummy.scale.set(1,1,1),this.dummy.updateMatrix(),this.lampConeMesh.setMatrixAt(g,this.dummy.matrix),g++,r<vt&&this.placeContactAo(t,I,x,T,2.2,r++);const H=9e5+F;this.activeObstacles.push({id:H,kind:"lamp",x:I,y:x,z:T,radius:.36,height:9.8,nearMissed:this.prevNearMissed.has(H)})}}const w=Math.max(1,Math.floor(f*tt/110)-1),S=Math.ceil((p+1)*tt/110)+1;for(let y=w;y<=S&&h<oe;y++){const C=t.getKickerForChunk(y);if(!C||C.z>v+10||C.z<b-20)continue;const F=t.getBaseHeight(C.x,C.z);t.getBaseNormal(C.x,C.z,this.tmpNormal),this.tmpQuat.setFromUnitVectors(this.tmpUp,this.tmpNormal),this.dummy.position.set(C.x,F-.04,C.z),this.dummy.quaternion.copy(this.tmpQuat),this.dummy.scale.set(C.width,C.height,C.length),this.dummy.updateMatrix(),this.kickerMesh.setMatrixAt(h++,this.dummy.matrix),r<vt&&this.placeContactAo(t,C.x,F,C.z-C.length*.2,Math.max(C.width,C.length)*1.15,r++)}const M=this.chunkRng;for(let y=f;y<=p;y++){const C=-y*tt,F=(t.seed^Math.imul(y+97,1597334677))>>>0;M.reseed(F);const T=t.getBiomeAt(C-tt*.5);for(let x=0;x<3&&n+1<ie;x++){const A=C-x*(tt/3)-6;if(A>10)continue;const H=t.getCenterX(A),D=t.getGroomHalfWidth(A);for(let L=0;L<2;L++){const O=ge[L],R=H+O*(D+.55),W=t.getBaseHeight(R,A);this.dummy.position.set(R,W,A),this.dummy.rotation.set(0,0,-O*.08),this.dummy.scale.set(1,1,1),this.dummy.updateMatrix(),this.poleMesh.setMatrixAt(n++,this.dummy.matrix)}}if(c.hasChalets&&y>=1&&y%3===1&&l<ae){const x=C-M.range(12,36);if(!m||Math.abs(x+ut)>35){const A=(y&1)===0?-1:1,H=t.getCenterX(x),D=t.getGroomHalfWidth(x),L=H+A*(D+M.range(9.5,12)),O=t.getBaseHeight(L,x);this.dummy.position.set(L,O-.35,x),this.dummy.rotation.set(0,A>0?-Math.PI*.44:Math.PI*.44,0);const R=M.range(.92,1.16);this.dummy.scale.set(R,R,R),this.dummy.updateMatrix(),this.chaletMesh.setMatrixAt(l++,this.dummy.matrix),r<vt&&this.placeContactAo(t,L,O,x,12*R,r++);const W=y*1e4+888;this.activeObstacles.push({id:W,kind:"chalet",x:L,y:O,z:x,radius:4.1*R,height:7.5*R,nearMissed:this.prevNearMissed.has(W)})}}if(c.hasSnowCannons&&y>=1&&y%3===2&&d<re){const x=C-M.range(14,34),A=y%6===2?1:-1,H=t.getCenterX(x),D=t.getGroomHalfWidth(x),L=H+A*(D+2.8),O=t.getBaseHeight(L,x);this.dummy.position.set(L,O,x),this.dummy.rotation.set(0,A>0?-Math.PI*.65:Math.PI*.65,0),this.dummy.scale.set(1,1,1),this.dummy.updateMatrix(),this.cannonMesh.setMatrixAt(d++,this.dummy.matrix),r<vt&&this.placeContactAo(t,L,O,x,2.8,r++);const R=y*1e4+777;this.activeObstacles.push({id:R,kind:"cannon",x:L,y:O,z:x,radius:.95,height:2.3,nearMissed:this.prevNearMissed.has(R)})}let z=this.baseTreesPerChunk,B=c.gladeTreeCount;c.dynamicBiomes&&(T==="timber"?(z=Math.round(this.baseTreesPerChunk*1.15),B=11):T==="powder_bowl"&&(B=4));for(let x=0;x<z;x++){const A=C-M.range(0,tt);if(A>14||m&&Math.abs(A+ut)<28)continue;const H=t.getCenterX(A),D=t.getGroomHalfWidth(A);let L,O=!1;x<B&&y>=1?(L=(M.next()<.5?-1:1)*M.range(D*.66,D+4.8),O=!0):x<B+18?(L=(M.next()<.5?-1:1)*M.range(D+2.4,D+17.5),O=!0):L=(M.next()<.5?-1:1)*M.range(D+16.5,D+76);const R=H+L;if(t.getKickerElevation(R,A)>.05)continue;const W=t.getBaseHeight(R,A),_=M.range(.76,1.54),q=_*M.range(.86,1.16),j=M.range(-.06,.06),J=M.range(-.06,.06),pt=M.range(0,Math.PI*2);this.dummy.position.set(R,W-.15,A),this.dummy.rotation.set(j,pt,J),this.dummy.scale.set(q,_,q),this.dummy.updateMatrix();const lt=M.range(.7,1.26),Ot=M.range(.9,1.18);this.tmpColor.setRGB(lt*.9,lt*1.04,lt*Ot);const Lt=Math.abs(A-e);if(Lt<this.nearLodDist&&Math.abs(L)<D+36&&i<te)this.spruceNearMesh.setMatrixAt(i,this.dummy.matrix),this.spruceNearMesh.setColorAt(i,this.tmpColor),i++;else if(o<ee)this.spruceFarMesh.setMatrixAt(o,this.dummy.matrix),this.spruceFarMesh.setColorAt(o,this.tmpColor),o++;else continue;if(r<vt&&Math.abs(L)<D+42&&this.placeContactAo(t,R,W,A,5.4*q,r++),this.castShadowsEnabled&&this.treeShadows.count<fe&&Math.abs(L)<D+26&&Lt<195&&this.treeShadows.add(R,A,_),O&&Math.abs(L)<D+25){const kt=y*1e4+x;this.activeObstacles.push({id:kt,kind:"tree",x:R,y:W,z:A,radius:.48*q,height:9.8*_,nearMissed:this.prevNearMissed.has(kt)})}}const U=c.dynamicBiomes&&T==="couloir"?1.85:c.rockDensity,I=Math.round(11*U);for(let x=0;x<I&&a<se;x++){const A=C-M.range(0,tt);if(A>8||m&&Math.abs(A+ut)<28)continue;const H=t.getCenterX(A),D=t.getGroomHalfWidth(A),L=M.next()<.5?-1:1,R=x<3&&y>=1?L*M.range(D*.68,D+4.5):L*M.range(D+5,D+42),W=H+R;if(t.getKickerElevation(W,A)>.05)continue;const _=t.getBaseHeight(W,A),q=M.range(.95,2.35),j=M.range(.75,1.85),J=M.range(.95,2.25);this.dummy.position.set(W,_-.14,A),this.dummy.rotation.set(M.range(-.18,.18),M.range(0,Math.PI*2),M.range(-.18,.18)),this.dummy.scale.set(q,j,J),this.dummy.updateMatrix(),this.rockMesh.setMatrixAt(a,this.dummy.matrix);const pt=M.range(.76,1.24);if(this.tmpColor.setRGB(pt*.96,pt,pt*1.07),this.rockMesh.setColorAt(a,this.tmpColor),a++,r<vt&&this.placeContactAo(t,W,_,A,Math.max(q,J)*2.9,r++),Math.abs(R)<D+22){const lt=y*1e4+5e3+x;this.activeObstacles.push({id:lt,kind:"rock",x:W,y:_,z:A,radius:Math.max(q,J)*.72,height:j*1.15,nearMissed:this.prevNearMissed.has(lt)})}}}this.spruceNearMesh.count=i,this.spruceNearMesh.instanceMatrix.needsUpdate=!0,this.spruceNearMesh.instanceColor&&(this.spruceNearMesh.instanceColor.needsUpdate=!0),this.spruceFarMesh.count=o,this.spruceFarMesh.instanceMatrix.needsUpdate=!0,this.spruceFarMesh.instanceColor&&(this.spruceFarMesh.instanceColor.needsUpdate=!0),this.rockMesh.count=a,this.rockMesh.instanceMatrix.needsUpdate=!0,this.rockMesh.instanceColor&&(this.rockMesh.instanceColor.needsUpdate=!0),this.aoMesh.count=r,this.aoMesh.instanceMatrix.needsUpdate=!0,this.poleMesh.count=n,this.poleMesh.instanceMatrix.needsUpdate=!0,this.kickerMesh.count=h,this.kickerMesh.instanceMatrix.needsUpdate=!0,this.chaletMesh.count=l,this.chaletMesh.instanceMatrix.needsUpdate=!0,this.cannonMesh.count=d,this.cannonMesh.instanceMatrix.needsUpdate=!0,this.lampMastMesh.count=g,this.lampMastMesh.instanceMatrix.needsUpdate=!0,this.lampConeMesh.count=this.quality==="performance"?0:g,this.lampConeMesh.instanceMatrix.needsUpdate=!0}placeContactAo(t,s,e,i,o,a){t.getBaseNormal(s,i,this.tmpNormal),this.tmpQuat.setFromUnitVectors(this.tmpUp,this.tmpNormal),this.dummy.position.set(s+this.tmpNormal.x*.14,e+this.tmpNormal.y*.14,i+this.tmpNormal.z*.14),this.dummy.quaternion.copy(this.tmpQuat),this.dummy.scale.set(o,1,o),this.dummy.updateMatrix(),this.aoMesh.setMatrixAt(a,this.dummy.matrix)}dispose(){this.treeShadows.texture.dispose();const t=new Set;this.group.traverse(s=>{if(s instanceof N||s instanceof xe){s.geometry.dispose();const e=Array.isArray(s.material)?s.material:[s.material];for(let i=0;i<e.length;i++)t.has(e[i])||(e[i].dispose(),t.add(e[i]))}})}}const rs={clear:0,snowfall:1.2,heavy_snow:1.5,blizzard:1.8},ns={clear:0,snowfall:1,heavy_snow:2,blizzard:4.2},nt=340,et=180,wt=3240,Xt=1400,ls=760,Tt=32,At=17,Pt=38;class hs{group=new Q;sprayPositions=new Float32Array(nt*3);sprayVelocities=new Float32Array(nt*3);sprayAges=new Float32Array(nt);sprayLifes=new Float32Array(nt);spraySizes=new Float32Array(nt);sprayAlphas=new Float32Array(nt);sprayPosAttr;sprayAlphaAttr;spraySizeAttr;sprayPoints;sprayCursor=0;emitAccum=0;chunkMesh;chunkPos=new Float32Array(et*3);chunkVel=new Float32Array(et*3);chunkRot=new Float32Array(et*3);chunkSpin=new Float32Array(et*3);chunkScale=new Float32Array(et);chunkAge=new Float32Array(et);chunkLife=new Float32Array(et);chunkCursor=0;chunkEmitAccum=0;chunkRateScale=.85;tmpMat=new Te;tmpPos=new K;tmpQuat=new Yt;tmpEuler=new le;tmpScale=new K;airPositions=new Float32Array(wt*3);airSeeds=new Float32Array(wt);airPosAttr;airPoints;activeAirCount=Xt;qualityAirCount=Xt;snowIntensity=.5;windStrength=.5;constructor(t){const s=new mt;this.sprayPosAttr=new it(this.sprayPositions,3),this.sprayAlphaAttr=new it(this.sprayAlphas,1),this.spraySizeAttr=new it(this.spraySizes,1),this.sprayPosAttr.setUsage(at),this.sprayAlphaAttr.setUsage(at),this.spraySizeAttr.setUsage(at),s.setAttribute("position",this.sprayPosAttr),s.setAttribute("aAlpha",this.sprayAlphaAttr),s.setAttribute("aSize",this.spraySizeAttr);const e=new V({transparent:!0,depthWrite:!1,uniforms:{uSunDir:t.uSunDir,uSunColor:t.uSunColor,uSkyShadowColor:t.uSkyShadowColor,uSunMieColor:t.uSunMieColor,uHeadlampPos:t.uHeadlampPos,uHeadlampDir:t.uHeadlampDir,uHeadlampIntensity:t.uHeadlampIntensity,uLampPos:t.uLampPos,uLampCount:t.uLampCount},vertexShader:`
        attribute float aAlpha;
        attribute float aSize;
        varying float vAlpha;
        varying vec3 vWorldPos;

        void main() {
          vAlpha = aAlpha;
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldPos = worldPos.xyz;
          vec4 mvPos = viewMatrix * worldPos;
          gl_PointSize = clamp(aSize * (450.0 / max(-mvPos.z, 0.75)), 2.0, 165.0);
          gl_Position = projectionMatrix * mvPos;
        }
      `,fragmentShader:`
        ${dt}

        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uSkyShadowColor;
        uniform vec3 uSunMieColor;
        uniform vec3 uHeadlampPos;
        uniform vec3 uHeadlampDir;
        uniform float uHeadlampIntensity;
        uniform vec4 uLampPos[MAX_LAMPS];
        uniform float uLampCount;

        varying float vAlpha;
        varying vec3 vWorldPos;

        void main() {
          if (vAlpha <= 0.005) discard;
          vec2 p = gl_PointCoord - 0.5;
          float r2 = dot(p, p);
          if (r2 > 0.25) discard;

          float soft = pow(1.0 - r2 * 4.0, 1.85);
          vec3 V = normalize(vWorldPos - cameraPosition);
          vec3 L = normalize(uSunDir);

          // Strong backlit Henyey-Greenstein Mie scattering so powder glows golden against low sun!
          float backlit = clamp(miePhase(dot(V, L), 0.65) * 1.45, 0.0, 1.8);
          vec3 col = uSkyShadowColor * 0.65 + uSunColor * 0.48 + uSunMieColor * backlit * 0.95;

          // Helmet headlamp + Night Piste streetlamp floodlights illuminating erupting snow clouds!
          float lampMask = 0.0;
          vec3 toLamp = vec3(0.0, 1.0, 0.0);
          col += evalHeadlamp(
            vWorldPos, -V, uHeadlampPos, uHeadlampDir, uHeadlampIntensity, lampMask, toLamp
          ) * 1.2;

          float sMask = 0.0;
          vec3 sDir = vec3(0.0, 1.0, 0.0);
          col += evalStreetLamps(vWorldPos, vec3(0.0, 1.0, 0.0), uLampPos, uLampCount, sMask, sDir) * 0.85;

          gl_FragColor = vec4(min(col, vec3(2.4)), soft * vAlpha * 0.66);
        }
      `});this.sprayPoints=new Qt(s,e),this.sprayPoints.frustumCulled=!1;const i=new pe(.056,1),o=i.attributes.position;for(let h=0;h<o.count;h++){const l=o.getX(h),d=o.getY(h),g=o.getZ(h),c=.84+.3*Math.abs(Math.sin(l*43.1+d*57.3+g*31.7));o.setXYZ(h,l*c,d*(c*.86),g*c)}i.computeVertexNormals();const a=new V({uniforms:{uSunDir:t.uSunDir,uSunColor:t.uSunColor,uSkyShadowColor:t.uSkyShadowColor,uSssColor:t.uSssColor,uFogColor:t.uFogColor,uSunMieColor:t.uSunMieColor,uFogDensity:t.uFogDensity,uHeightFalloff:t.uHeightFalloff,uMieStrength:t.uMieStrength,uHeadlampPos:t.uHeadlampPos,uHeadlampDir:t.uHeadlampDir,uHeadlampIntensity:t.uHeadlampIntensity,uLampPos:t.uLampPos,uLampCount:t.uLampCount},vertexShader:`
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;
        void main() {
          vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vWorldPos = worldPos.xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,fragmentShader:`
        ${dt}

        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uSkyShadowColor;
        uniform vec3 uSssColor;
        uniform vec3 uFogColor;
        uniform vec3 uSunMieColor;
        uniform float uFogDensity;
        uniform float uHeightFalloff;
        uniform float uMieStrength;
        uniform vec3 uHeadlampPos;
        uniform vec3 uHeadlampDir;
        uniform float uHeadlampIntensity;
        uniform vec4 uLampPos[MAX_LAMPS];
        uniform float uLampCount;

        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;

        void main() {
          vec3 N = normalize(vWorldNormal);
          vec3 L = normalize(uSunDir);
          vec3 V = normalize(cameraPosition - vWorldPos);

          float ndl = dot(N, L);
          float wrap = clamp((ndl + 0.35) / 1.35, 0.0, 1.0);
          float sss = pow(clamp(dot(V, -L) * 0.5 + 0.5, 0.0, 1.0), 2.5) * 0.25;

          vec3 col = uSkyShadowColor * (0.48 + 0.22 * (N.y * 0.5 + 0.5))
            + uSunColor * wrap * 0.72
            + uSssColor * sss * wrap;

          float hMask = 0.0;
          vec3 hDir = vec3(0.0, 1.0, 0.0);
          col += evalHeadlamp(vWorldPos, N, uHeadlampPos, uHeadlampDir, uHeadlampIntensity, hMask, hDir) * 0.95;

          float sMask = 0.0;
          vec3 sDir = vec3(0.0, 1.0, 0.0);
          col += evalStreetLamps(vWorldPos, N, uLampPos, uLampCount, sMask, sDir) * 0.9;

          col = applyAlpineFog(
            col, vWorldPos, cameraPosition, uSunDir,
            uFogColor, uSunMieColor, uFogDensity, uHeightFalloff, uMieStrength
          );
          gl_FragColor = vec4(col, 1.0);
        }
      `});this.chunkMesh=new st(i,a,et),this.chunkMesh.frustumCulled=!1,this.chunkMesh.instanceMatrix.setUsage(at);for(let h=0;h<wt;h++)this.airPositions[h*3]=(Math.random()*2-1)*Tt,this.airPositions[h*3+1]=(Math.random()*2-1)*At,this.airPositions[h*3+2]=(Math.random()*2-1)*Pt,this.airSeeds[h]=Math.random();const r=new mt;this.airPosAttr=new it(this.airPositions,3),this.airPosAttr.setUsage(at),r.setAttribute("position",this.airPosAttr),r.setAttribute("aSeed",new it(this.airSeeds,1)),r.setDrawRange(0,this.activeAirCount);const n=new V({transparent:!0,depthWrite:!1,blending:Bt,uniforms:{uTime:t.uTime,uSunDir:t.uSunDir,uSunColor:t.uSunColor,uSkyShadowColor:t.uSkyShadowColor,uSunMieColor:t.uSunMieColor,uDiamondDust:t.uDiamondDust,uHeadlampPos:t.uHeadlampPos,uHeadlampDir:t.uHeadlampDir,uHeadlampIntensity:t.uHeadlampIntensity,uLampPos:t.uLampPos,uLampCount:t.uLampCount},vertexShader:`
        attribute float aSeed;
        uniform float uTime;
        uniform float uDiamondDust;
        uniform float uHeadlampIntensity;
        varying float vSeed;
        varying vec3 vWorldPos;
        varying float vDist;

        void main() {
          vSeed = aSeed;
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldPos = worldPos.xyz;
          vec4 mvPos = viewMatrix * worldPos;
          vDist = -mvPos.z;
          float baseSize = mix(2.2, 5.0, aSeed) * mix(0.9, 1.38, max(uDiamondDust, uHeadlampIntensity * 0.9));
          gl_PointSize = clamp(baseSize * (18.0 / max(vDist, 1.0)), 1.5, 10.0);
          gl_Position = projectionMatrix * mvPos;
        }
      `,fragmentShader:`
        ${dt}

        uniform float uTime;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uSkyShadowColor;
        uniform vec3 uSunMieColor;
        uniform float uDiamondDust;
        uniform vec3 uHeadlampPos;
        uniform vec3 uHeadlampDir;
        uniform float uHeadlampIntensity;
        uniform vec4 uLampPos[MAX_LAMPS];
        uniform float uLampCount;

        varying float vSeed;
        varying vec3 vWorldPos;
        varying float vDist;

        void main() {
          vec2 p = gl_PointCoord - 0.5;
          float r2 = dot(p, p);
          if (r2 > 0.25) discard;

          float soft = pow(1.0 - r2 * 4.0, 2.0);
          float core = smoothstep(0.055, 0.008, r2);
          float distFade = smoothstep(2.4, 5.4, vDist) * (1.0 - smoothstep(22.0, 34.0, vDist));

          vec3 V = normalize(vWorldPos - cameraPosition);
          vec3 L = normalize(uSunDir);
          float sunAlign = pow(max(dot(V, L), 0.0), 3.0);
          float twinkle = pow(0.5 + 0.5 * sin(uTime * (7.0 + vSeed * 11.0) + vSeed * 62.8), 5.0);
          float crystalGlint = twinkle * uDiamondDust * (1.4 + sunAlign * 3.5);

          vec3 baseCol = uSkyShadowColor * 0.42 + uSunColor * 0.56 + uSunMieColor * sunAlign * 0.65;
          vec3 col = baseCol * (0.85 + crystalGlint * 1.9) + vec3(1.1, 1.25, 1.5) * core * crystalGlint * 2.1;

          // Helmet headlamp snowflakes
          float lampMask = 0.0;
          vec3 toLamp = vec3(0.0, 1.0, 0.0);
          vec3 lampLight = evalHeadlamp(
            vWorldPos, vec3(0.0, 1.0, 0.0), uHeadlampPos, uHeadlampDir, uHeadlampIntensity, lampMask, toLamp
          );
          col += lampLight * (1.85 + twinkle * 1.4);

          // Night Piste warm floodlight snowflakes glowing inside streetlamp pools!
          float sMask = 0.0;
          vec3 sDir = vec3(0.0, 1.0, 0.0);
          vec3 streetLight = evalStreetLamps(
            vWorldPos, vec3(0.0, 1.0, 0.0), uLampPos, uLampCount, sMask, sDir
          );
          col += streetLight * (1.5 + twinkle * 1.1);

          // Clamp HDR per-flake energy to 2.2 so bloom stays cleanly circular
          col = min(col, vec3(2.2));

          float nightDim = mix(1.0, 0.08, uHeadlampIntensity);
          float alpha = (soft * 0.72 + core * 0.32) * distFade *
            (0.24 * nightDim + uDiamondDust * 0.42 * nightDim + lampMask * 1.45 + sMask * 1.35);
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.94));
        }
      `});this.airPoints=new Qt(r,n),this.airPoints.frustumCulled=!1,this.group.add(this.sprayPoints,this.chunkMesh,this.airPoints),this.reset(0,2,0)}setQuality(t){t==="ultra"?(this.qualityAirCount=wt,this.chunkRateScale=1):t==="high"?(this.qualityAirCount=Xt,this.chunkRateScale=.85):(this.qualityAirCount=ls,this.chunkRateScale=.48),this.updateAirCount()}setWeather(t){this.snowIntensity=rs[t],this.windStrength=ns[t],this.updateAirCount()}updateAirCount(){this.activeAirCount=Math.min(wt,Math.round(this.qualityAirCount*this.snowIntensity)),this.airPoints.geometry.setDrawRange(0,this.activeAirCount)}reset(t,s,e){for(let i=0;i<nt;i++)this.sprayAges[i]=999,this.sprayLifes[i]=1,this.sprayAlphas[i]=0;this.sprayAlphaAttr.needsUpdate=!0,this.tmpScale.set(0,0,0),this.tmpPos.set(0,-9999,0),this.tmpQuat.identity(),this.tmpMat.compose(this.tmpPos,this.tmpQuat,this.tmpScale);for(let i=0;i<et;i++)this.chunkAge[i]=999,this.chunkLife[i]=1,this.chunkScale[i]=0,this.chunkMesh.setMatrixAt(i,this.tmpMat);this.chunkMesh.instanceMatrix.needsUpdate=!0;for(let i=0;i<wt;i++)this.airPositions[i*3]=t+(Math.random()*2-1)*Tt,this.airPositions[i*3+1]=s+(Math.random()*2-1)*At,this.airPositions[i*3+2]=e+(Math.random()*2-1)*Pt;this.airPosAttr.needsUpdate=!0}emitLandingBurst(t,s,e,i,o,a,r,n){const h=Math.cos(a),l=-Math.sin(a),d=-Math.sin(a),g=-Math.cos(a),c=1+(1-n)*.7,m=Math.round((18+r*28)*this.chunkRateScale);for(let p=0;p<m;p++){const b=(p/Math.max(1,m-1)-.5)*Math.PI*1.25,v=Math.sin(b),w=Math.cos(b),S=(3.2+Math.random()*5.2)*(.65+r*.7)*c;this.spawnSpray(t+h*v*.45+d*(.2+Math.random()*.6),s+.08+Math.random()*.18,e+l*v*.45+g*(.2+Math.random()*.6),i*.62+h*v*S+d*w*S*.75,1.8+Math.random()*(3.6*r+1.2),o*.62+l*v*S+g*w*S*.75,.48+Math.random()*.46,.52+Math.random()*.65*r*c)}const f=Math.round((14+r*22)*this.chunkRateScale);for(let p=0;p<f;p++){const b=(Math.random()-.5)*Math.PI*1.35,v=Math.sin(b),w=Math.cos(b),S=(3.5+Math.random()*6)*(.7+r*.65);this.spawnChunk(t+h*v*.42+d*(.35+Math.random()*.55),s+.09+Math.random()*.16,e+l*v*.42+g*(.35+Math.random()*.55),i*.7+h*v*S+d*w*S*.85,2.6+Math.random()*(4.4*r+1.2),o*.7+l*v*S+g*w*S*.85,.55+Math.random()*.95*c,.52+Math.random()*.48)}}spawnSpray(t,s,e,i,o,a,r,n){const h=this.sprayCursor;this.sprayCursor=(this.sprayCursor+1)%nt;const l=h*3;this.sprayPositions[l]=t,this.sprayPositions[l+1]=s,this.sprayPositions[l+2]=e,this.sprayVelocities[l]=i,this.sprayVelocities[l+1]=o,this.sprayVelocities[l+2]=a,this.sprayAges[h]=0,this.sprayLifes[h]=r,this.spraySizes[h]=n}spawnChunk(t,s,e,i,o,a,r,n){const h=this.chunkCursor;this.chunkCursor=(this.chunkCursor+1)%et;const l=h*3;this.chunkPos[l]=t,this.chunkPos[l+1]=s,this.chunkPos[l+2]=e,this.chunkVel[l]=i,this.chunkVel[l+1]=o,this.chunkVel[l+2]=a,this.chunkRot[l]=Math.random()*Math.PI*2,this.chunkRot[l+1]=Math.random()*Math.PI*2,this.chunkRot[l+2]=Math.random()*Math.PI*2,this.chunkSpin[l]=(Math.random()-.5)*14,this.chunkSpin[l+1]=(Math.random()-.5)*14,this.chunkSpin[l+2]=(Math.random()-.5)*14,this.chunkScale[h]=r,this.chunkAge[h]=0,this.chunkLife[h]=n}update(t,s,e,i,o,a){if(!e.isAirborne&&e.sprayIntensity>.14&&e.speed>4.5){const c=Math.cos(e.yaw),m=-Math.sin(e.yaw),f=-Math.sin(e.yaw),p=-Math.cos(e.yaw),b=e.edgeAngle>=0?-1:1,v=e.hockeyStopWall,w=1+(1-e.groomFactor)*.85,S=(e.sprayIntensity*145+v*120)*this.chunkRateScale;for(this.emitAccum+=S*t;this.emitAccum>=1;){this.emitAccum-=1;const y=v>.25&&Math.random()<.72,C=y?(Math.random()-.5)*1.15:(Math.random()-.5)*.52+b*.28,F=y?.45+Math.random()*.75:-Math.random()*.65,T=(2.6+Math.random()*4.6)*(.6+e.sprayIntensity*.78),z=y?2.6+Math.random()*(3.8+v*2.4):1.5+Math.random()*3*(.6+e.sprayIntensity*.6);this.spawnSpray(e.x+c*C+f*F,e.y+.08+Math.random()*(y?.35:.22),e.z+m*C+p*F,e.vx*(y?.72:.48)+c*(y?(Math.random()-.5)*4.5:b*T)+f*(y?2.5+Math.random()*3.5:0),z,e.vz*(y?.72:.48)+m*(y?(Math.random()-.5)*4.5:b*T)+p*(y?2.5+Math.random()*3.5:0),.44+Math.random()*(y?.56:.44),(.38+Math.random()*.58*(.7+e.sprayIntensity*.65))*(y?1.32:1))}const M=(e.carveIntensity*42*w+v*92)*this.chunkRateScale;for(this.chunkEmitAccum+=M*t;this.chunkEmitAccum>=1;){this.chunkEmitAccum-=1;const y=v>.25&&Math.random()<.78,C=y?(Math.random()-.5)*1.1:b*(.28+Math.random()*.32),F=y?.35+Math.random()*.75:.1-Math.random()*.5,T=(3+Math.random()*4.8)*(.65+e.sprayIntensity*.65);this.spawnChunk(e.x+c*C+f*F,e.y+.1+Math.random()*.2,e.z+m*C+p*F,e.vx*(y?.76:.56)+c*(y?(Math.random()-.5)*5.2:b*T)+f*(y?2.6+Math.random()*4.2:0),y?3+Math.random()*4.2:2.1+Math.random()*3.2,e.vz*(y?.76:.56)+m*(y?(Math.random()-.5)*5.2:b*T)+p*(y?2.6+Math.random()*4.2:0),(.45+Math.random()*.85)*(y?1.28:.92),.46+Math.random()*.45)}}const r=Math.exp(-2.8*t);for(let c=0;c<nt;c++){const m=this.sprayAges[c]+t;this.sprayAges[c]=m;const f=this.sprayLifes[c];if(m>=f){this.sprayAlphas[c]=0;continue}const p=c*3;this.sprayVelocities[p]*=r,this.sprayVelocities[p+1]=(this.sprayVelocities[p+1]-6.8*t)*r,this.sprayVelocities[p+2]*=r,this.sprayPositions[p]+=this.sprayVelocities[p]*t,this.sprayPositions[p+1]+=this.sprayVelocities[p+1]*t,this.sprayPositions[p+2]+=this.sprayVelocities[p+2]*t;const b=m/f;this.spraySizes[c]+=t*.68,this.sprayAlphas[c]=Math.sin(b*Math.PI)*(1-b*.35)}this.sprayPosAttr.needsUpdate=!0,this.sprayAlphaAttr.needsUpdate=!0,this.spraySizeAttr.needsUpdate=!0;const n=Math.exp(-1.35*t);let h=!1;for(let c=0;c<et;c++){const m=this.chunkAge[c]+t;this.chunkAge[c]=m;const f=this.chunkLife[c];if(m>=f){this.chunkScale[c]!==0&&(this.chunkScale[c]=0,this.tmpScale.set(0,0,0),this.tmpPos.set(0,-9999,0),this.tmpMat.compose(this.tmpPos,this.tmpQuat,this.tmpScale),this.chunkMesh.setMatrixAt(c,this.tmpMat),h=!0);continue}h=!0;const p=c*3;this.chunkVel[p]*=n,this.chunkVel[p+1]-=15.8*t,this.chunkVel[p+2]*=n,this.chunkPos[p]+=this.chunkVel[p]*t,this.chunkPos[p+1]+=this.chunkVel[p+1]*t,this.chunkPos[p+2]+=this.chunkVel[p+2]*t,this.chunkRot[p]+=this.chunkSpin[p]*t,this.chunkRot[p+1]+=this.chunkSpin[p+1]*t,this.chunkRot[p+2]+=this.chunkSpin[p+2]*t;const b=m/f,v=this.chunkScale[c]*Math.sin(Math.min(1,b*4.5)*Math.PI*.5)*(1-b*.72);this.tmpPos.set(this.chunkPos[p],this.chunkPos[p+1],this.chunkPos[p+2]),this.tmpEuler.set(this.chunkRot[p],this.chunkRot[p+1],this.chunkRot[p+2]),this.tmpQuat.setFromEuler(this.tmpEuler),this.tmpScale.set(v,v*.82,v*1.15),this.tmpMat.compose(this.tmpPos,this.tmpQuat,this.tmpScale),this.chunkMesh.setMatrixAt(c,this.tmpMat)}h&&(this.chunkMesh.instanceMatrix.needsUpdate=!0);const l=Tt*2,d=At*2,g=Pt*2;for(let c=0;c<this.activeAirCount;c++){const m=c*3,f=this.airSeeds[c],p=Math.sin(s*.62+f*24),b=this.airPositions[m]+(p*(1+this.windStrength*1.8)+Math.sin(s*1.1+f*19)*.65)*t,v=this.airPositions[m+1]-(1.8+f*2.8+this.snowIntensity*2.8)*t,w=this.airPositions[m+2]+(p*this.windStrength*2.4+Math.cos(s*.9+f*13)*.45)*t;let S=b-i,M=v-o,y=w-a;S>Tt?S-=l:S<-Tt&&(S+=l),M>At?M-=d:M<-At&&(M+=d),y>Pt?y-=g:y<-Pt&&(y+=g),this.airPositions[m]=i+S,this.airPositions[m+1]=o+M,this.airPositions[m+2]=a+y}this.airPosAttr.needsUpdate=!0}dispose(){this.sprayPoints.geometry.dispose(),this.sprayPoints.material.dispose(),this.chunkMesh.geometry.dispose(),this.chunkMesh.material.dispose(),this.airPoints.geometry.dispose(),this.airPoints.material.dispose()}}class cs{envMap;skiColorMap;skiRoughnessMap;skiNormalMap;skiSnowDustMap;gloveColorMap;gloveNormalMap;gloveRoughnessMap;envRT;constructor(t){this.envRT=this.bakeAlpineEnvironment(t),this.envMap=this.envRT.texture;const s=this.bakeSkiPbrTextures();this.skiColorMap=s.colorMap,this.skiRoughnessMap=s.roughnessMap,this.skiNormalMap=s.normalMap,this.skiSnowDustMap=s.snowDustMap;const e=this.bakeGlovePbrTextures();this.gloveColorMap=e.colorMap,this.gloveNormalMap=e.normalMap,this.gloveRoughnessMap=e.roughnessMap}bakeAlpineEnvironment(t){const s=new Ae(t);s.compileEquirectangularShader();const e=new Zt,i=new bt(20,24,16),o=new V({side:me,vertexShader:`
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          float h = clamp(d.y, -1.0, 1.0);
          vec3 zenith = vec3(0.08, 0.22, 0.56);
          vec3 horizon = vec3(0.75, 0.72, 0.80);
          vec3 snowBounce = vec3(0.42, 0.52, 0.68);
          vec3 col = h >= 0.0
            ? mix(horizon, zenith, pow(h, 0.6))
            : mix(horizon * 0.85, snowBounce, pow(-h, 0.5));

          vec3 sunDir = normalize(vec3(-0.5, 0.24, -0.82));
          float s = max(dot(d, sunDir), 0.0);
          col += vec3(3.4, 2.2, 1.4) * pow(s, 42.0);
          col += vec3(1.1, 0.78, 0.52) * pow(s, 6.0) * 0.55;
          gl_FragColor = vec4(col, 1.0);
        }
      `}),a=new N(i,o);e.add(a);const r=s.fromScene(e,.02);return i.dispose(),o.dispose(),s.dispose(),r}bakeSkiPbrTextures(){const e=document.createElement("canvas");e.width=512,e.height=1024;const i=e.getContext("2d"),o=document.createElement("canvas");o.width=512,o.height=1024;const a=o.getContext("2d"),r=document.createElement("canvas");r.width=512,r.height=1024;const n=r.getContext("2d");i.fillStyle="#141922",i.fillRect(0,0,512,1024),a.fillStyle="#b4b4b4",a.fillRect(0,0,512,1024),n.fillStyle="rgb(128, 128, 255)",n.fillRect(0,0,512,1024);for(let v=-512;v<1536;v+=14)i.strokeStyle="rgba(218, 232, 246, 0.048)",i.lineWidth=4,i.beginPath(),i.moveTo(0,v),i.lineTo(512,v+260),i.stroke(),a.strokeStyle="#888888",a.lineWidth=4,a.beginPath(),a.moveTo(0,v),a.lineTo(512,v+260),a.stroke(),n.strokeStyle="rgb(144, 118, 252)",n.lineWidth=2,n.beginPath(),n.moveTo(0,v),n.lineTo(512,v+260),n.stroke(),n.strokeStyle="rgb(112, 138, 252)",n.lineWidth=2,n.beginPath(),n.moveTo(0,v+3),n.lineTo(512,v+263),n.stroke();const h=i.createLinearGradient(512*.44,0,512*.56,0);h.addColorStop(0,"#5a6676"),h.addColorStop(.5,"#c7d3df"),h.addColorStop(1,"#4c5766"),i.fillStyle=h,i.fillRect(512*.465,290,512*.07,710),a.fillStyle="#484848",a.fillRect(512*.465,290,512*.07,710),n.fillStyle="rgb(88, 128, 248)",n.fillRect(512*.462,290,4,710),n.fillStyle="rgb(168, 128, 248)",n.fillRect(512*.535,290,4,710),i.fillStyle="#cf3c17",i.fillRect(0,0,512,250),a.fillStyle="#424242",a.fillRect(0,0,512,250),i.strokeStyle="rgba(255, 255, 255, 0.09)",a.strokeStyle="#d0d0d0";for(let v=0;v<42;v++){const w=v*97%472+20,S=v*173%944,M=28+v%5*22;i.lineWidth=1.5,i.beginPath(),i.moveTo(w,S),i.lineTo(w+(v%3-1)*8,S+M),i.stroke(),a.lineWidth=1.5,a.beginPath(),a.moveTo(w,S),a.lineTo(w+(v%3-1)*8,S+M),a.stroke()}i.fillStyle="#11161f",i.beginPath(),i.moveTo(0,184),i.lineTo(512,248),i.lineTo(512,304),i.lineTo(0,240),i.closePath(),i.fill(),i.fillStyle="#e4edf6",i.beginPath(),i.moveTo(0,246),i.lineTo(512,310),i.lineTo(512,328),i.lineTo(0,264),i.closePath(),i.fill(),i.fillStyle="rgba(210, 224, 238, 0.65)",i.fillRect(28,260,10,740),i.fillRect(474,260,10,740),i.fillStyle="#0d1118",i.font="bold 92px monospace",i.textAlign="center",i.fillText("−34°",512*.5,134),i.fillStyle="rgba(13, 17, 24, 0.78)",i.font="bold 34px monospace",i.fillText("ALPINE // CARBON GS",512*.5,176);const l=document.createElement("canvas");l.width=256,l.height=512;const d=l.getContext("2d");d.clearRect(0,0,256,512);const g=d.createLinearGradient(0,0,256,0);g.addColorStop(0,"rgba(235, 245, 255, 0.96)"),g.addColorStop(.22,"rgba(235, 245, 255, 0.52)"),g.addColorStop(.45,"rgba(235, 245, 255, 0.04)"),g.addColorStop(.55,"rgba(235, 245, 255, 0.04)"),g.addColorStop(.78,"rgba(235, 245, 255, 0.52)"),g.addColorStop(1,"rgba(235, 245, 255, 0.96)"),d.fillStyle=g,d.fillRect(0,0,256,512);const c=d.createLinearGradient(0,0,0,160);c.addColorStop(0,"rgba(240, 248, 255, 0.85)"),c.addColorStop(1,"rgba(240, 248, 255, 0.0)"),d.fillStyle=c,d.fillRect(0,0,256,160),d.globalCompositeOperation="destination-out";for(let v=0;v<650;v++){const w=Math.sin(v*12.9898)*43758.5453%1,S=Math.sin(v*78.233)*43758.5453%1,M=Math.abs(w)*256,y=Math.abs(S)*512,C=Math.abs(M-128)/128;if(C<.72){const F=4+v%7*2.5;d.fillStyle=`rgba(0,0,0,${(.35+(1-C)*.55).toFixed(2)})`,d.beginPath(),d.arc(M,y,F,0,Math.PI*2),d.fill()}}d.globalCompositeOperation="source-over";const m=new ct(e);m.colorSpace=Vt,m.anisotropy=4;const f=new ct(o);f.anisotropy=4;const p=new ct(r);p.anisotropy=4;const b=new ct(l);return b.colorSpace=Vt,b.anisotropy=4,{colorMap:m,roughnessMap:f,normalMap:p,snowDustMap:b}}bakeGlovePbrTextures(){const s=document.createElement("canvas");s.width=256,s.height=256;const e=s.getContext("2d"),i=document.createElement("canvas");i.width=256,i.height=256;const o=i.getContext("2d"),a=document.createElement("canvas");a.width=256,a.height=256;const r=a.getContext("2d");e.fillStyle="#171d27",e.fillRect(0,0,256,256),o.fillStyle="rgb(128, 128, 255)",o.fillRect(0,0,256,256),r.fillStyle="#c8c8c8",r.fillRect(0,0,256,256);for(let d=0;d<256;d+=8)e.fillStyle="rgba(255,255,255,0.035)",e.fillRect(d,0,1,256),e.fillRect(0,d,256,1),o.fillStyle="rgb(142, 128, 252)",o.fillRect(d,0,1,256),o.fillStyle="rgb(128, 142, 252)",o.fillRect(0,d,256,1);e.fillStyle="#273140",e.fillRect(0,96,256,32),e.fillStyle="#d8451a",e.fillRect(0,124,256,6);const n=new ct(s);n.colorSpace=Vt;const h=new ct(i),l=new ct(a);return{colorMap:n,normalMap:h,roughnessMap:l}}dispose(){this.envRT.dispose(),this.skiColorMap.dispose(),this.skiRoughnessMap.dispose(),this.skiNormalMap.dispose(),this.skiSnowDustMap.dispose(),this.gloveColorMap.dispose(),this.gloveNormalMap.dispose(),this.gloveRoughnessMap.dispose()}}class us{steer=0;tuckAmount=0;brakeAmount=0;tuck=!1;brake=!1;jumpQueued=!1;touchSensitivity=1;isTouchDevice;keys=new Set;touches=new Map;primaryTouchId=null;touchSteer=0;touchTuck=0;touchBrake=0;tuckSuppressTimer=0;hasTriggeredFirstTouch=!1;callbacks;boundKeyDown;boundKeyUp;boundBlur;boundTouchStart;boundTouchMove;boundTouchEnd;constructor(t,s){this.callbacks=s,this.isTouchDevice="ontouchstart"in window||typeof navigator<"u"&&navigator.maxTouchPoints>0||typeof window.matchMedia=="function"&&window.matchMedia("(pointer: coarse)").matches,this.boundKeyDown=e=>this.handleKeyDown(e),this.boundKeyUp=e=>this.handleKeyUp(e),this.boundBlur=()=>this.resetAll(),this.boundTouchStart=e=>this.handleTouchStart(e),this.boundTouchMove=e=>this.handleTouchMove(e),this.boundTouchEnd=e=>this.handleTouchEnd(e),window.addEventListener("keydown",this.boundKeyDown,!0),window.addEventListener("keyup",this.boundKeyUp),window.addEventListener("blur",this.boundBlur),t.addEventListener("touchstart",this.boundTouchStart,{passive:!1}),t.addEventListener("touchmove",this.boundTouchMove,{passive:!1}),t.addEventListener("touchend",this.boundTouchEnd,{passive:!1}),t.addEventListener("touchcancel",this.boundTouchEnd,{passive:!1})}update(t){this.tuckSuppressTimer>0&&(this.tuckSuppressTimer=Math.max(0,this.tuckSuppressTimer-t));const s=this.keys.has("KeyA")||this.keys.has("ArrowLeft"),i=(this.keys.has("KeyD")||this.keys.has("ArrowRight")?1:0)-(s?1:0),o=this.keys.has("KeyW")||this.keys.has("ArrowUp")?1:0,a=this.keys.has("KeyS")||this.keys.has("ArrowDown")?1:0;this.steer=i!==0?i:this.touchSteer,this.tuckAmount=o>0?1:this.tuckSuppressTimer>0?0:this.touchTuck,this.brakeAmount=a>0?1:this.touchBrake,this.tuck=this.tuckAmount>.22,this.brake=this.brakeAmount>.18}consumeJump(){return this.jumpQueued?(this.jumpQueued=!1,!0):!1}haptic(t){if(this.isTouchDevice)try{typeof navigator<"u"&&typeof navigator.vibrate=="function"&&navigator.vibrate(t)}catch{}}resetAll(){this.keys.clear(),this.touches.clear(),this.primaryTouchId=null,this.touchSteer=0,this.touchTuck=0,this.touchBrake=0,this.tuckSuppressTimer=0,this.steer=0,this.tuckAmount=0,this.brakeAmount=0,this.tuck=!1,this.brake=!1,this.jumpQueued=!1}handleKeyDown(t){const s=t.code==="Escape"||t.key==="Escape",e=s||t.code==="KeyP",i=t.target?.tagName;if(i==="INPUT"||i==="SELECT"||i==="TEXTAREA"){s&&!t.repeat&&(t.preventDefault(),this.callbacks.onTogglePause());return}this.callbacks.onAnyInteraction(),(s||t.code==="Space"||t.key===" "||t.code==="ArrowUp"||t.code==="ArrowDown"||t.code==="ArrowLeft"||t.code==="ArrowRight")&&t.preventDefault(),t.repeat||(t.code==="Space"||t.key===" "?this.jumpQueued=!0:t.code==="KeyR"||t.key==="r"||t.key==="R"?this.callbacks.onRestart():t.code==="KeyL"||t.key==="l"||t.key==="L"?this.callbacks.onCycleWeather():e&&this.callbacks.onTogglePause()),t.code&&this.keys.add(t.code)}handleKeyUp(t){this.keys.delete(t.code)}handleTouchStart(t){const s=t.target;if(s&&s.closest("button, input, label, .ui-interactive"))return;t.preventDefault(),this.callbacks.onAnyInteraction(),this.hasTriggeredFirstTouch||(this.hasTriggeredFirstTouch=!0,this.callbacks.onFirstTouch?.());const e=performance.now();for(let i=0;i<t.changedTouches.length;i++){const o=t.changedTouches[i],a={id:o.identifier,startX:o.clientX,startY:o.clientY,anchorX:o.clientX,anchorY:o.clientY,curX:o.clientX,curY:o.clientY,prevY:o.clientY,startTime:e,prevTime:e,flickConsumed:!1};this.touches.set(o.identifier,a),this.primaryTouchId===null?this.primaryTouchId=o.identifier:(this.jumpQueued=!0,this.haptic(14))}}handleTouchMove(t){if(this.touches.size===0)return;t.preventDefault();const s=performance.now(),e=k(this.touchSensitivity,.55,1.75),i=k(window.innerWidth*.22,66,128)/e,o=10;for(let a=0;a<t.changedTouches.length;a++){const r=t.changedTouches[a],n=this.touches.get(r.identifier);if(!n)continue;const h=Math.max(.004,(s-n.prevTime)/1e3),l=(r.clientY-n.prevY)/h;if(n.prevY=r.clientY,n.prevTime=s,n.curX=r.clientX,n.curY=r.clientY,r.identifier!==this.primaryTouchId)continue;const d=n.curX-n.anchorX,g=Math.abs(d);if(g<=o)this.touchSteer=0;else{const f=d>0?1:-1,p=k((g-o)/i,0,1);this.touchSteer=f*Math.pow(p,1.12);const b=o+i*1.15;g>b&&(n.anchorX=n.curX-f*b)}const c=n.curY-n.anchorY,m=s-n.startTime;if(!n.flickConsumed&&l<-460&&c<-28&&(m<320||this.touchTuck<.35)){this.jumpQueued=!0,n.flickConsumed=!0,this.touchTuck=0,this.touchBrake=0,this.tuckSuppressTimer=.28,n.anchorY=n.curY,this.haptic(14);continue}c<-36&&this.tuckSuppressTimer<=0?(this.touchTuck=k((-c-36)/70,0,1),this.touchBrake=0,c<-135&&(n.anchorY=n.curY+135)):c>28?(this.touchBrake=k((c-28)/86,0,1),this.touchTuck=0,n.flickConsumed=!1,c>142&&(n.anchorY=n.curY-142)):(this.touchTuck=0,this.touchBrake=0,Math.abs(c)<18&&(n.flickConsumed=!1))}}handleTouchEnd(t){for(let s=0;s<t.changedTouches.length;s++){const e=t.changedTouches[s].identifier;this.touches.delete(e),e===this.primaryTouchId&&(this.primaryTouchId=null)}if(this.primaryTouchId===null&&this.touches.size>0){const s=this.touches.values().next().value;s&&(this.primaryTouchId=s.id,s.anchorX=s.curX,s.anchorY=s.curY,s.startTime=performance.now(),s.flickConsumed=!1)}this.primaryTouchId===null&&(this.touchSteer=0,this.touchTuck=0,this.touchBrake=0)}dispose(t){window.removeEventListener("keydown",this.boundKeyDown,!0),window.removeEventListener("keyup",this.boundKeyUp),window.removeEventListener("blur",this.boundBlur),t.removeEventListener("touchstart",this.boundTouchStart),t.removeEventListener("touchmove",this.boundTouchMove),t.removeEventListener("touchend",this.boundTouchEnd),t.removeEventListener("touchcancel",this.boundTouchEnd)}}const $t=1/120;class ds{canvas;renderer;scene;isSoftwareGpu;isMobileDevice;pbr;track;atmosphere;physics;helmetCam;skiRig;terrain;environment;particles;postProcessor;sound;ghost;input;hud;state="menu";selectedTrackId="alpenglow_ridge";mode="sprint";settings;visorFlakes=[];flakeAge=new Float32Array(Z);flakeLife=new Float32Array(Z);flakeRadius=new Float32Array(Z);flakeDirX=new Float32Array(Z);flakeDirY=new Float32Array(Z);flakeCursor=0;flakeSpawnAccum=0;postState;telemetry={speedKmh:0,maxSpeedKmh:0,elapsedSec:0,distanceM:0,targetDistanceM:2500,comboCount:0,comboTimer:0,nearMissTotal:0,airtimeSec:0,isAirborne:!1,groomFactor:1,iceFactor:0,carveIntensity:0,brakeIntensity:0,ghostDeltaSec:null,bestSprintSec:null};perfSnap={fps:60,drawCalls:0,resScalePct:100};drsScale=1;fpsFrameCount=0;fpsAccumSec=0;drsAccumFrames=0;drsAccumSec=0;lowFpsStreak=0;highFpsStreak=0;adaptiveQuality="high";rafId=0;lastNow=0;elapsedTotal=0;runElapsed=0;physicsAccum=0;menuFlyZ=0;nearMissFlash=0;goggleFrost=0;comboCount=0;comboTimer=0;nearMissTotal=0;endlessRunSeed=91504;boundResize;boundVisibility;constructor(t,s){this.canvas=t,this.renderer=new Pe({canvas:t,antialias:!1,powerPreference:"high-performance",stencil:!1});const e=this.renderer.getContext(),i=e.getExtension("WEBGL_debug_renderer_info"),o=i?String(e.getParameter(i.UNMASKED_RENDERER_WEBGL)||""):"";this.isSoftwareGpu=/swiftshader|llvmpipe|software/i.test(o),this.isMobileDevice=/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent||"")||typeof navigator<"u"&&navigator.maxTouchPoints>0&&Math.min(window.innerWidth,window.innerHeight)<920;const a=this.isMobileDevice?"performance":"high";this.settings={focalMm:18,distortion:.55,bloom:.78,filmGrain:.3,volume:.72,gogglesEnabled:!0,visorSnow:1.5,quality:a,drsEnabled:!0,showPerfStats:!1,touchSensitivity:1,timeOfDay:rt[this.selectedTrackId].defaultTime,weather:"clear"};for(let l=0;l<Z;l++)this.visorFlakes.push(new yt(0,0,.01,0)),this.flakeAge[l]=99,this.flakeLife[l]=1;this.postState={time:0,speedKmh:0,nearMissFlash:0,distortion:this.settings.distortion,bloomScale:this.settings.bloom,filmGrain:this.settings.filmGrain,gogglesEnabled:this.settings.gogglesEnabled,visorSnow:this.settings.visorSnow,goggleFrost:0,visorFlakes:this.visorFlakes,bloomStrength:.48,bloomThreshold:1.16,exposure:1.02,gradeTint:new E(1,1,1)},this.renderer.toneMapping=Fe,this.scene=new Zt,this.pbr=new cs(this.renderer),this.scene.environment=this.pbr.envMap,this.track=new Xe(this.selectedTrackId),this.atmosphere=new Be,this.atmosphere.addToScene(this.scene),this.physics=new ze,this.helmetCam=new Ee(window.innerWidth/Math.max(1,window.innerHeight)),this.helmetCam.addToScene(this.scene),this.scene.add(this.helmetCam.camera),this.skiRig=new Le(this.pbr),this.skiRig.attachToCamera(this.helmetCam.camera);const r=Re(this.atmosphere.uniforms,this.physics.trailA,this.physics.trailB,this.physics.trailBounds);this.terrain=new $e(r),this.scene.add(this.terrain.mesh),this.environment=new as(this.atmosphere.uniforms),this.scene.add(this.environment.group);const n=this.environment.treeShadows;r.uniforms.uTreeShadowMap={value:n.texture},r.uniforms.uTreeShadowBounds={value:n.bounds},r.uniforms.uTreeShadows=n.enabled,this.particles=new hs(this.atmosphere.uniforms),this.scene.add(this.particles.group),this.ghost=new He,this.scene.add(this.ghost.meshGroup);const h=this.computeEffectiveDpr();this.renderer.setPixelRatio(h),this.renderer.setSize(window.innerWidth,window.innerHeight,!1),this.postProcessor=new Ie(this.renderer,Math.floor(window.innerWidth*h),Math.floor(window.innerHeight*h)),this.sound=new De,this.sound.setVolume(this.settings.volume),this.input=new us(t,{onRestart:()=>{this.state!=="menu"&&this.startRun(this.selectedTrackId)},onTogglePause:()=>this.togglePause(),onCycleWeather:()=>this.cycleWeather(),onAnyInteraction:()=>this.sound.unlock(),onFirstTouch:()=>this.hud.dismissGestureHint()}),this.input.touchSensitivity=this.settings.touchSensitivity,this.hud=new We(s,this.settings,this.selectedTrackId,this.input.isTouchDevice||this.isMobileDevice,this.collectTrackBestTimes(),{onStartRun:l=>this.startRun(l),onSelectTrack:l=>this.previewTrackInMenu(l),onResume:()=>this.resumeRun(),onRestart:()=>this.startRun(this.selectedTrackId),onReturnToMenu:()=>this.returnToMenu(),onTogglePause:()=>this.togglePause(),onCycleWeather:()=>this.cycleWeather(),onSelectWeather:l=>this.setWeather(l),onSelectTime:l=>this.setTimeOfDay(l),onSettingsChange:l=>this.updateSettings(l)}),this.applyQuality(this.settings.quality),this.atmosphere.setPreset(this.settings.timeOfDay,!0),this.particles.setWeather(this.settings.weather),this.physics.reset(this.track),this.terrain.forceRebuild(this.track,0),this.environment.reset(this.track,0),this.particles.reset(0,2,0),this.hud.setState("menu",this.selectedTrackId,this.ghost.bestTimeSec),this.skiRig.group.visible=!1,this.boundResize=()=>this.handleResize(),this.boundVisibility=()=>{document.hidden&&this.state==="playing"&&this.togglePause()},window.addEventListener("resize",this.boundResize),document.addEventListener("visibilitychange",this.boundVisibility),this.lastNow=performance.now(),this.rafId=requestAnimationFrame(l=>this.frame(l))}collectTrackBestTimes(){const t={};for(const s of Gt)t[s]=this.ghost.getBestTimeForTrack(s);return t}computeEffectiveDpr(){if(this.isSoftwareGpu)return 1;const t=window.devicePixelRatio||1;let s=1.5;return this.isMobileDevice?s=this.settings.quality==="ultra"?1.5:this.settings.quality==="high"?1.4:1.25:s=this.settings.quality==="ultra"?2:this.settings.quality==="high"?1.5:1.1,Math.min(t,s)}previewTrackInMenu(t){this.selectedTrackId=t;const s=rt[t];this.mode=s.mode,this.hud.syncTrackUI(t),this.track.configure(t,s.seed),this.ghost.selectTrack(t),this.menuFlyZ=0,this.terrain.forceRebuild(this.track,0),this.environment.reset(this.track,0)}startRun(t){this.sound.unlock(),this.selectedTrackId=t;const s=rt[t];this.mode=s.mode,this.hud.syncTrackUI(t),s.mode==="sprint"?this.track.configure(t,s.seed):(this.endlessRunSeed=this.endlessRunSeed+7919>>>0,this.track.configure(t,this.endlessRunSeed)),this.physics.reset(this.track),this.helmetCam.reset(this.physics),this.skiRig.reset(),this.terrain.forceRebuild(this.track,this.physics.z),this.environment.reset(this.track,this.physics.z),this.particles.reset(this.physics.x,this.physics.y+1.6,this.physics.z),this.ghost.startRun(t,s.mode==="sprint"),this.clearVisorFlakes(),this.runElapsed=0,this.physicsAccum=0,this.nearMissFlash=0,this.goggleFrost=0,this.comboCount=0,this.comboTimer=0,this.nearMissTotal=0,this.input.resetAll(),this.skiRig.group.visible=!0,this.state="playing",this.sound.setMuted(!1),document.activeElement?.blur?.(),this.hud.setState("playing",this.selectedTrackId,this.ghost.bestTimeSec),this.hud.showFirstRunGestureHint()}togglePause(){this.state==="playing"?(this.state="paused",this.input.resetAll(),this.sound.setMuted(!0),this.hud.setState("paused",this.selectedTrackId,this.ghost.bestTimeSec)):this.state==="paused"&&this.resumeRun()}returnToMenu(){this.input.resetAll(),this.sound.setMuted(!1),this.state="menu",this.skiRig.group.visible=!1,this.hud.setState("menu",this.selectedTrackId,this.ghost.bestTimeSec)}resumeRun(){this.state==="paused"&&(this.sound.unlock(),this.state="playing",this.sound.setMuted(!1),this.lastNow=performance.now(),document.activeElement?.blur?.(),this.hud.setState("playing",this.selectedTrackId,this.ghost.bestTimeSec))}cycleWeather(){const t=["clear","snowfall","heavy_snow","blizzard"],s=t[(t.indexOf(this.settings.weather)+1)%t.length];this.settings.weather=s,this.particles.setWeather(s),this.hud.syncWeatherUI(s)}setWeather(t){this.settings.weather=t,this.particles.setWeather(t),this.hud.syncWeatherUI(t)}setTimeOfDay(t){this.settings.timeOfDay=t,this.atmosphere.setPreset(t,!1),this.hud.syncTimeUI(t)}updateSettings(t){Object.assign(this.settings,t),t.visorSnow!==void 0&&t.visorSnow<=0&&(this.goggleFrost=0,this.clearVisorFlakes()),t.volume!==void 0&&this.sound.setVolume(t.volume),t.touchSensitivity!==void 0&&(this.input.touchSensitivity=t.touchSensitivity),t.weather!==void 0&&(this.particles.setWeather(t.weather),this.hud.syncWeatherUI(t.weather)),t.timeOfDay!==void 0&&(this.atmosphere.setPreset(t.timeOfDay,!1),this.hud.syncTimeUI(t.timeOfDay)),t.quality!==void 0&&this.applyQuality(t.quality),t.drsEnabled===!1&&this.drsScale!==1?(this.drsScale=1,this.adaptiveQuality=this.settings.quality,this.applyAdaptiveQuality(this.adaptiveQuality),this.handleResize()):t.drsEnabled===!1&&this.adaptiveQuality!==this.settings.quality&&(this.adaptiveQuality=this.settings.quality,this.applyAdaptiveQuality(this.adaptiveQuality)),t.drsEnabled===!0&&(this.lowFpsStreak=0,this.highFpsStreak=0),t.showPerfStats!==void 0&&this.hud.updatePerfStats(this.perfSnap,t.showPerfStats)}applyQuality(t){this.adaptiveQuality=t,this.applyAdaptiveQuality(t),this.drsScale=1,this.lowFpsStreak=0,this.highFpsStreak=0,this.handleResize()}applyAdaptiveQuality(t){this.postProcessor.setQuality(t),this.environment.setQuality(t,this.track,this.helmetCam.camera.position.z),this.particles.setQuality(t)}handleResize(){const t=Math.max(1,window.innerWidth),s=Math.max(1,window.innerHeight),e=this.computeEffectiveDpr();this.renderer.setPixelRatio(e),this.renderer.setSize(t,s,!1),this.helmetCam.resize(t/s),this.postProcessor.resize(Math.max(2,Math.floor(t*e*this.drsScale)),Math.max(2,Math.floor(s*e*this.drsScale)))}clearVisorFlakes(){for(let t=0;t<Z;t++)this.flakeAge[t]=99,this.flakeLife[t]=1,this.visorFlakes[t].set(0,0,.01,0);this.flakeSpawnAccum=0}spawnVisorFlakes(t,s){for(let e=0;e<t;e++){const i=this.flakeCursor;this.flakeCursor=(this.flakeCursor+1)%Z;const o=Math.random()*Math.PI*2,a=this.settings.visorSnow,r=a>1.35?(a-1.35)/.65:0,n=k(.18+r*.52,0,.7),h=s&&Math.random()<n,l=h?.43-r*.12+Math.random()*(.16-r*.04):.62+Math.random()*.3,d=Math.cos(o),g=Math.sin(o),c=k(.5+d*l*.52,.04,.96),m=k(.5+g*l*.5,.05,.95);this.flakeAge[i]=0,this.flakeLife[i]=(2.4+Math.random()*1.8)*(.72+a*.32),this.flakeRadius[i]=h?(.0075+Math.random()*.005)*(.82+a*.28):(.009+Math.random()*.0075)*(.82+a*.28),this.flakeDirX[i]=d,this.flakeDirY[i]=g,this.visorFlakes[i].set(c,m,this.flakeRadius[i],.01)}}updateVisorFlakes(t,s){if(!this.settings.gogglesEnabled||this.settings.visorSnow<=0||this.state!=="playing"){for(let l=0;l<Z;l++)this.visorFlakes[l].w=0;return}const e=this.settings.visorSnow,i=this.settings.weather==="clear"?.12:this.settings.weather==="snowfall"?.48:this.settings.weather==="heavy_snow"?.72:this.settings.weather==="blizzard"?.92:.12,o=e*(this.physics.hockeyStopWall*2.1+(1-this.physics.groomFactor)*this.physics.carveIntensity*1.15+i);this.flakeSpawnAccum+=o*t;const a=1.55-e*.4;this.flakeSpawnAccum>=a&&(this.flakeSpawnAccum-=a,this.spawnVisorFlakes(1,this.physics.hockeyStopWall>.35));const r=k((s-38)/92,0,1.25),n=1+r*.95,h=.014+r*.055;for(let l=0;l<Z;l++){const d=this.flakeAge[l]+t*n;this.flakeAge[l]=d;const g=this.flakeLife[l],c=this.visorFlakes[l];if(d>=g){c.w=0;continue}const m=d/g;c.x+=this.flakeDirX[l]*h*t,c.y+=(this.flakeDirY[l]*h-.006)*t;const f=Math.min(1,m*8),p=Math.pow(1-m,1.35);c.z=this.flakeRadius[l]*(.92+.15*(1-m)),c.w=f*p*.76}}updatePerfAndDrs(t,s){if(this.fpsFrameCount++,this.fpsAccumSec+=t,this.fpsAccumSec>=.25){const e=Math.round(this.fpsFrameCount/this.fpsAccumSec);this.perfSnap.fps=e,this.perfSnap.drawCalls=s,this.perfSnap.resScalePct=Math.round(this.drsScale*100),this.settings.showPerfStats&&this.hud.updatePerfStats(this.perfSnap,!0),this.fpsFrameCount=0,this.fpsAccumSec=0}if(!this.settings.drsEnabled||this.isSoftwareGpu||this.state!=="playing"){this.drsAccumFrames=0,this.drsAccumSec=0;return}if(this.drsAccumFrames++,this.drsAccumSec+=t,this.drsAccumSec>=1){const e=this.drsAccumFrames/this.drsAccumSec;this.drsAccumFrames=0,this.drsAccumSec=0,e<56?(this.lowFpsStreak++,this.highFpsStreak=0,this.lowFpsStreak>=2&&(this.adaptiveQuality==="ultra"&&this.settings.quality==="ultra"?(this.adaptiveQuality="high",this.applyAdaptiveQuality(this.adaptiveQuality)):this.adaptiveQuality==="high"&&this.settings.quality!=="performance"?(this.adaptiveQuality="performance",this.applyAdaptiveQuality(this.adaptiveQuality)):this.drsScale>.72&&(this.drsScale=this.drsScale>.9?.85:.72,this.handleResize()),this.lowFpsStreak=0)):e>60?(this.highFpsStreak++,this.lowFpsStreak=0,this.highFpsStreak>=3&&(this.drsScale<1?(this.drsScale=this.drsScale<.8?.85:1,this.handleResize()):this.adaptiveQuality==="performance"&&this.settings.quality!=="performance"?(this.adaptiveQuality="high",this.applyAdaptiveQuality(this.adaptiveQuality)):this.adaptiveQuality==="high"&&this.settings.quality==="ultra"&&(this.adaptiveQuality="ultra",this.applyAdaptiveQuality(this.adaptiveQuality)),this.highFpsStreak=0)):(this.lowFpsStreak=0,this.highFpsStreak=0)}}frame(t){this.rafId=requestAnimationFrame(i=>this.frame(i));const s=Math.max(.001,(t-this.lastNow)/1e3),e=k(s,.001,.05);this.lastNow=t,this.elapsedTotal+=e,this.state==="menu"?this.updateMenuFlyover(e):this.state==="playing"?this.updatePlaying(e):this.state==="paused"?(this.helmetCam.update(e,this.elapsedTotal,this.physics,this.settings,this.atmosphere.currentNightFactor),this.atmosphere.update(e,this.elapsedTotal,this.helmetCam,this.track),this.sound.updateContinuous(this.physics,!1)):(this.physics.step(e,this.input,this.track,this.environment.activeObstacles),this.helmetCam.update(e,this.elapsedTotal,this.physics,this.settings,this.atmosphere.currentNightFactor),this.atmosphere.update(e,this.elapsedTotal,this.helmetCam,this.track),this.particles.update(e,this.elapsedTotal,this.physics,this.helmetCam.camera.position.x,this.helmetCam.camera.position.y,this.helmetCam.camera.position.z),this.sound.updateContinuous(this.physics,!1)),this.postState.time=this.elapsedTotal,this.postState.speedKmh=this.state==="playing"?this.physics.speedKmh:20,this.postState.nearMissFlash=this.nearMissFlash,this.postState.distortion=this.settings.distortion,this.postState.bloomScale=this.settings.bloom,this.postState.filmGrain=this.settings.filmGrain,this.postState.gogglesEnabled=this.settings.gogglesEnabled&&this.state!=="menu",this.postState.visorSnow=this.settings.visorSnow,this.postState.goggleFrost=this.goggleFrost,this.postState.bloomStrength=this.atmosphere.currentBloomStrength,this.postState.bloomThreshold=this.atmosphere.currentBloomThreshold,this.postState.exposure=this.atmosphere.currentExposure,this.postState.gradeTint.copy(this.atmosphere.currentGradeTint),this.environment.treeShadows.update(),this.postProcessor.render(this.scene,this.helmetCam.camera,this.postState),this.updatePerfAndDrs(s,this.postProcessor.lastDrawCalls)}updateMenuFlyover(t){this.menuFlyZ-=16*t,this.menuFlyZ<-1400&&(this.menuFlyZ=0);const s=this.track.getCenterX(this.menuFlyZ),e=Math.sin(this.elapsedTotal*.45)*4.5,i=s+e,o=this.track.getBaseHeight(i,this.menuFlyZ)+4.4,a=this.menuFlyZ-38,r=this.track.getCenterX(a),n=this.track.getBaseHeight(r,a)+1.8;this.terrain.update(this.track,this.menuFlyZ),this.environment.update(this.track,i,o,this.menuFlyZ),this.helmetCam.camera.position.set(i,o,this.menuFlyZ),this.helmetCam.camera.lookAt(r,n,a);const h=this.atmosphere.currentNightFactor,l=this.track.config.hasStreetLamps?.55:1;this.helmetCam.headlampPos.set(i,o+.2,this.menuFlyZ),this.helmetCam.headlampDir.set(r-i,n-o-1.2,a-this.menuFlyZ).normalize(),this.helmetCam.headlampIntensity=h*l,this.helmetCam.headlamp.intensity=h*3*l,this.helmetCam.headlamp.position.copy(this.helmetCam.headlampPos),this.helmetCam.headlampTarget.position.copy(this.helmetCam.headlampPos).addScaledVector(this.helmetCam.headlampDir,25),this.helmetCam.headlampTarget.updateMatrixWorld(),this.helmetCam.lightConeGroup.visible=!1,this.atmosphere.update(t,this.elapsedTotal,this.helmetCam,this.track),this.particles.update(t,this.elapsedTotal,this.physics,i,o,this.menuFlyZ),this.sound.updateContinuous(this.physics,!1)}updatePlaying(t){this.input.update(t),this.runElapsed+=t,this.physicsAccum=Math.min(this.physicsAccum+t,.05);let s=0,e=!1;for(;this.physicsAccum>=$t;){if(this.physics.clearEvents(),this.physics.step($t,this.input,this.track,this.environment.activeObstacles),this.physicsAccum-=$t,this.physics.events.jumped&&(e=!0),this.physics.events.landedImpact>s&&(s=this.physics.events.landedImpact),this.physics.events.nearMiss){const l=this.physics.events.nearMiss;this.comboCount=this.comboTimer>0?this.comboCount+1:1,this.comboTimer=4.2,this.nearMissTotal++,this.nearMissFlash=1,this.helmetCam.applyNearMiss(l.side,l.closeness),this.sound.playNearMiss(l.side,l.closeness),this.input.haptic([12,24,18]),this.hud.showNearMiss(this.comboCount)}if(this.physics.events.crashed){this.helmetCam.applyCrash(),this.sound.playCrash(),this.input.haptic([45,30,70]),this.finishRun(!0);return}}e&&(this.sound.playJump(),this.input.haptic(12)),s>0&&(this.physics.events.landedImpact=s,this.skiRig.triggerLanding(s),this.particles.emitLandingBurst(this.physics.x,this.physics.y,this.physics.z,this.physics.vx,this.physics.vz,this.physics.yaw,s,this.physics.groomFactor),this.settings.visorSnow>0&&this.spawnVisorFlakes(s>.55?2:1,!0),this.sound.playLanding(s),this.input.haptic(Math.round(16+s*26))),this.nearMissFlash=Math.max(0,this.nearMissFlash-t*3.1),this.comboTimer>0&&(this.comboTimer=Math.max(0,this.comboTimer-t),this.comboTimer===0&&(this.comboCount=0));const i=this.settings.timeOfDay==="frost34"?.14:this.settings.weather==="snowfall"?.08:this.settings.weather==="heavy_snow"?.13:this.settings.weather==="blizzard"?.18:.02,o=this.settings.visorSnow>0?this.settings.visorSnow*i:0;if(this.settings.visorSnow<=0)this.goggleFrost=0;else if(this.physics.goggleSplashRate>.16)this.goggleFrost=k(this.goggleFrost+this.physics.goggleSplashRate*t*.45,o,.78);else{const l=.22+k((this.physics.speedKmh-45)/100,0,.35);this.goggleFrost=Math.max(o,this.goggleFrost-t*l)}this.updateVisorFlakes(t,this.physics.speedKmh);const a=this.atmosphere.currentNightFactor*(this.track.config.hasStreetLamps?.58:1);this.terrain.update(this.track,this.physics.z),this.helmetCam.update(t,this.elapsedTotal,this.physics,this.settings,a),this.skiRig.update(t,this.physics),this.environment.update(this.track,this.helmetCam.camera.position.x,this.helmetCam.camera.position.y,this.helmetCam.camera.position.z),this.atmosphere.update(t,this.elapsedTotal,this.helmetCam,this.track),this.particles.update(t,this.elapsedTotal,this.physics,this.helmetCam.camera.position.x,this.helmetCam.camera.position.y,this.helmetCam.camera.position.z),this.sound.updateContinuous(this.physics,!0);let r=null;this.mode==="sprint"?(this.ghost.recordStep(t,this.runElapsed,this.physics.x,this.physics.y,this.physics.z,this.physics.yaw),r=this.ghost.updatePlayback(this.runElapsed,this.physics.x,this.physics.z,!0)):this.ghost.meshGroup.visible=!1;const n=this.track.config.targetDistanceM,h=Math.max(0,-this.physics.z);this.telemetry.speedKmh=this.physics.speedKmh,this.telemetry.maxSpeedKmh=this.physics.maxSpeedKmh,this.telemetry.elapsedSec=this.runElapsed,this.telemetry.distanceM=h,this.telemetry.targetDistanceM=n,this.telemetry.comboCount=this.comboCount,this.telemetry.comboTimer=this.comboTimer,this.telemetry.nearMissTotal=this.nearMissTotal,this.telemetry.airtimeSec=this.physics.totalAirtime,this.telemetry.isAirborne=this.physics.isAirborne,this.telemetry.groomFactor=this.physics.groomFactor,this.telemetry.iceFactor=this.physics.iceFactor,this.telemetry.carveIntensity=this.physics.carveIntensity,this.telemetry.brakeIntensity=this.physics.brake,this.telemetry.ghostDeltaSec=r,this.telemetry.bestSprintSec=this.ghost.bestTimeSec,this.hud.updateTelemetry(this.telemetry,this.mode),this.mode==="sprint"&&n>0&&h>=n&&(this.sound.playFinishChime(),this.finishRun(!1))}finishRun(t){this.state=t?"crashed":"finished",this.input.resetAll();let s=!1;!t&&this.mode==="sprint"&&(s=this.ghost.commitSprintFinish(this.runElapsed),s&&this.hud.syncTrackBestTimes(this.collectTrackBestTimes())),this.telemetry.distanceM=Math.max(0,-this.physics.z),this.telemetry.elapsedSec=this.runElapsed,this.telemetry.maxSpeedKmh=this.physics.maxSpeedKmh,this.telemetry.nearMissTotal=this.nearMissTotal,this.telemetry.bestSprintSec=this.ghost.bestTimeSec,this.hud.setState(this.state,this.selectedTrackId,this.ghost.bestTimeSec,{crashed:t,newRecord:s,mode:this.mode,telemetry:this.telemetry})}dispose(){cancelAnimationFrame(this.rafId),window.removeEventListener("resize",this.boundResize),document.removeEventListener("visibilitychange",this.boundVisibility),this.input.dispose(this.canvas),this.terrain.dispose(),this.environment.dispose(),this.particles.dispose(),this.atmosphere.dispose(),this.helmetCam.dispose(),this.skiRig.dispose(),this.ghost.dispose(),this.pbr.dispose(),this.postProcessor.dispose(),this.renderer.dispose()}}const ve=document.getElementById("game-canvas"),ye=document.getElementById("ui-root");if(!ve||!ye)throw new Error("ALPINE SKI // −34°: missing #game-canvas or #ui-root");new ds(ve,ye);
