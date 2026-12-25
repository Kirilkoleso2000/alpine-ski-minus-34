import{G as Q,V as _,E as ge,Q as se,P as Pe,S as Fe,O as ve,M as z,C as ye,a as U,b as P,D as we,A as Ot,c as lt,d as St,B as mt,F as K,e as Y,T as ee,f as It,g as yt,h as ie,i as De,W as ft,L as q,H as gt,j as Se,k as Mt,l as B,m as Le,n as ze,o as Ne,p as Me,q as it,r as rt,I as st,s as Re,t as ke,u as ht,v as Ie,w as oe,x as Ee,y as Vt,z as Be,N as Ge}from"./three-CjoI4iKQ.js";(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const i of document.querySelectorAll('link[rel="modulepreload"]'))e(i);new MutationObserver(i=>{for(const o of i)if(o.type==="childList")for(const a of o.addedNodes)a.tagName==="LINK"&&a.rel==="modulepreload"&&e(a)}).observe(document,{childList:!0,subtree:!0});function s(i){const o={};return i.integrity&&(o.integrity=i.integrity),i.referrerPolicy&&(o.referrerPolicy=i.referrerPolicy),i.crossOrigin==="use-credentials"?o.credentials="include":i.crossOrigin==="anonymous"?o.credentials="omit":o.credentials="same-origin",o}function e(i){if(i.ep)return;i.ep=!0;const o=s(i);fetch(i.href,o)}})();class At{state;constructor(t){this.state=t>>>0}reseed(t){this.state=t>>>0}next(){let t=this.state+=1831565813;return t=Math.imul(t^t>>>15,t|1),t^=t+Math.imul(t^t>>>7,t|61),((t^t>>>14)>>>0)/4294967296}range(t,s){return t+this.next()*(s-t)}int(t,s){return Math.floor(this.range(t,s+1))}}function Ft(u,t,s){let e=Math.imul(u,374761393)+Math.imul(t,668265263)+Math.imul(s,1442695041);return e=(e^e>>>13)>>>0,e=Math.imul(e,1274126177)>>>0,((e^e>>>16)>>>0)/4294967296}function wt(u,t,s){const e=Math.floor(u),i=Math.floor(t),o=u-e,a=t-i,n=o*o*(3-2*o),r=a*a*(3-2*a),c=Ft(e,i,s),h=Ft(e+1,i,s),l=Ft(e,i+1,s),d=Ft(e+1,i+1,s);return c+(h-c)*n+(l-c)*r+(c-h-l+d)*n*r}function k(u,t,s){return u<t?t:u>s?s:u}function ot(u,t,s){const e=k((s-u)/(t-u),0,1);return e*e*(3-2*e)}function A(u,t,s){return u+(t-u)*s}class He{ctx=null;masterGain=null;noiseBuffer=null;pinkBuffer=null;windFilter=null;windGain=null;whistleFilter=null;whistleGain=null;carveFilter=null;carveGain=null;powderFilter=null;powderGain=null;volume=.7;muted=!1;initialized=!1;unlock(){this.initialized||this.initGraph(),this.ctx&&this.ctx.state==="suspended"&&this.ctx.resume()}setVolume(t){this.volume=k(t,0,1),this.masterGain&&this.ctx&&this.masterGain.gain.setTargetAtTime(this.muted?0:this.volume,this.ctx.currentTime,.03)}setMuted(t){this.muted=t,this.masterGain&&this.ctx&&this.masterGain.gain.setTargetAtTime(this.muted?0:this.volume,this.ctx.currentTime,.04)}initGraph(){const t=window.AudioContext||window.webkitAudioContext;if(!t)return;this.ctx=new t,this.initialized=!0,this.masterGain=this.ctx.createGain(),this.masterGain.gain.value=this.muted?0:this.volume,this.masterGain.connect(this.ctx.destination);const s=this.ctx.sampleRate,e=s*3;this.noiseBuffer=this.ctx.createBuffer(1,e,s),this.pinkBuffer=this.ctx.createBuffer(1,e,s);const i=this.noiseBuffer.getChannelData(0),o=this.pinkBuffer.getChannelData(0);let a=0,n=0,r=0,c=0,h=0,l=0,d=0;for(let g=0;g<e;g++){const v=Math.random()*2-1;i[g]=v,a=.99886*a+v*.0555179,n=.99332*n+v*.0750759,r=.969*r+v*.153852,c=.8665*c+v*.3104856,h=.55*h+v*.5329522,l=-.7616*l-v*.016898,o[g]=(a+n+r+c+h+l+d+v*.5362)*.11,d=v*.115926}const m=this.ctx.createBufferSource();m.buffer=this.pinkBuffer,m.loop=!0,this.windFilter=this.ctx.createBiquadFilter(),this.windFilter.type="bandpass",this.windFilter.frequency.value=260,this.windFilter.Q.value=1.15,this.windGain=this.ctx.createGain(),this.windGain.gain.value=0,m.connect(this.windFilter),this.windFilter.connect(this.windGain),this.windGain.connect(this.masterGain),m.start();const p=this.ctx.createBufferSource();p.buffer=this.noiseBuffer,p.loop=!0,this.whistleFilter=this.ctx.createBiquadFilter(),this.whistleFilter.type="bandpass",this.whistleFilter.frequency.value=1600,this.whistleFilter.Q.value=3.2,this.whistleGain=this.ctx.createGain(),this.whistleGain.gain.value=0,p.connect(this.whistleFilter),this.whistleFilter.connect(this.whistleGain),this.whistleGain.connect(this.masterGain),p.start();const w=this.ctx.createBufferSource();w.buffer=this.noiseBuffer,w.loop=!0;const S=this.ctx.createBiquadFilter();S.type="highpass",S.frequency.value=950,this.carveFilter=this.ctx.createBiquadFilter(),this.carveFilter.type="bandpass",this.carveFilter.frequency.value=2600,this.carveFilter.Q.value=1.9,this.carveGain=this.ctx.createGain(),this.carveGain.gain.value=0,w.connect(S),S.connect(this.carveFilter),this.carveFilter.connect(this.carveGain),this.carveGain.connect(this.masterGain),w.start();const f=this.ctx.createBufferSource();f.buffer=this.pinkBuffer,f.loop=!0,this.powderFilter=this.ctx.createBiquadFilter(),this.powderFilter.type="lowpass",this.powderFilter.frequency.value=620,this.powderGain=this.ctx.createGain(),this.powderGain.gain.value=0,f.connect(this.powderFilter),this.powderFilter.connect(this.powderGain),this.powderGain.connect(this.masterGain),f.start()}updateContinuous(t,s){if(!this.ctx||!this.windGain||!this.windFilter||!this.whistleGain||!this.whistleFilter)return;const e=this.ctx.currentTime;if(!s){this.windGain.gain.setTargetAtTime(.02,e,.15),this.whistleGain.gain.setTargetAtTime(0,e,.12),this.carveGain?.gain.setTargetAtTime(0,e,.08),this.powderGain?.gain.setTargetAtTime(0,e,.08);return}const i=k(t.speedKmh/125,0,1.2),o=t.isAirborne?1.25:1;this.windFilter.frequency.setTargetAtTime(210+i*680,e,.05),this.windGain.gain.setTargetAtTime(k(.04+i*i*.42*o,0,.65),e,.06);const a=k((t.speedKmh-55)/75,0,1);if(this.whistleFilter.frequency.setTargetAtTime(1350+a*1300,e,.06),this.whistleGain.gain.setTargetAtTime(a*a*.12*o,e,.06),t.isAirborne||t.speed<2.5)this.carveGain?.gain.setTargetAtTime(0,e,.04),this.powderGain?.gain.setTargetAtTime(0,e,.04);else{const n=t.groomFactor,r=1-n,c=t.iceFactor,h=k(.16+t.carveIntensity*.72+t.brake*1.15,0,1.65);this.carveFilter?.frequency.setTargetAtTime(1850+t.carveIntensity*1850+t.brake*1050+c*980,e,.04),this.carveFilter&&this.carveFilter.Q.setTargetAtTime(1.85+c*1.65,e,.06),this.carveGain?.gain.setTargetAtTime(k((n+c*.55)*h*i*.26,0,.42),e,.04),this.powderFilter?.frequency.setTargetAtTime(390+t.sprayIntensity*520+t.hockeyStopWall*380,e,.05),this.powderGain?.gain.setTargetAtTime(k((r*.85+t.brake*.92+t.hockeyStopWall*.45)*(.28+h*.72)*i*.48,0,.66),e,.05)}}playNearMiss(t,s){if(!this.ctx||!this.masterGain||!this.noiseBuffer)return;const e=this.ctx.currentTime,i=this.ctx.createBufferSource();i.buffer=this.noiseBuffer;const o=this.ctx.createBiquadFilter();o.type="bandpass",o.Q.value=3.6,o.frequency.setValueAtTime(2100+s*700,e),o.frequency.exponentialRampToValueAtTime(240,e+.23);const a=this.ctx.createGain();a.gain.setValueAtTime(.001,e),a.gain.linearRampToValueAtTime(.45+s*.28,e+.035),a.gain.exponentialRampToValueAtTime(.001,e+.25);const n=this.ctx.createStereoPanner?this.ctx.createStereoPanner():null;n?(n.pan.setValueAtTime(k(t*.75,-1,1),e),i.connect(o),o.connect(a),a.connect(n),n.connect(this.masterGain)):(i.connect(o),o.connect(a),a.connect(this.masterGain)),i.start(e,Math.random()*1.5,.27)}playLanding(t){if(!this.ctx||!this.masterGain||!this.pinkBuffer)return;const s=this.ctx.currentTime,e=k(t,.22,1),i=this.ctx.createOscillator();i.type="triangle",i.frequency.setValueAtTime(104+e*28,s),i.frequency.exponentialRampToValueAtTime(32,s+.19);const o=this.ctx.createGain();o.gain.setValueAtTime(.5*e,s),o.gain.exponentialRampToValueAtTime(.001,s+.21),i.connect(o),o.connect(this.masterGain),i.start(s),i.stop(s+.22);const a=this.ctx.createBufferSource();a.buffer=this.pinkBuffer;const n=this.ctx.createBiquadFilter();n.type="lowpass",n.frequency.setValueAtTime(480+e*520,s),n.frequency.exponentialRampToValueAtTime(210,s+.22);const r=this.ctx.createGain();r.gain.setValueAtTime(.46*e,s),r.gain.exponentialRampToValueAtTime(.001,s+.23),a.connect(n),n.connect(r),r.connect(this.masterGain),a.start(s,Math.random(),.24)}playJump(){if(!this.ctx||!this.masterGain||!this.pinkBuffer)return;const t=this.ctx.currentTime,s=this.ctx.createBufferSource();s.buffer=this.pinkBuffer;const e=this.ctx.createBiquadFilter();e.type="bandpass",e.Q.value=1.8,e.frequency.setValueAtTime(380,t),e.frequency.exponentialRampToValueAtTime(1250,t+.11);const i=this.ctx.createGain();i.gain.setValueAtTime(.18,t),i.gain.exponentialRampToValueAtTime(.001,t+.13),s.connect(e),e.connect(i),i.connect(this.masterGain),s.start(t,Math.random(),.14)}playCrash(){if(!this.ctx||!this.masterGain||!this.pinkBuffer)return;const t=this.ctx.currentTime,s=this.ctx.createOscillator();s.type="sawtooth",s.frequency.setValueAtTime(92,t),s.frequency.exponentialRampToValueAtTime(24,t+.32);const e=this.ctx.createGain();e.gain.setValueAtTime(.45,t),e.gain.exponentialRampToValueAtTime(.001,t+.35),s.connect(e),e.connect(this.masterGain),s.start(t),s.stop(t+.36);const i=this.ctx.createBufferSource();i.buffer=this.pinkBuffer;const o=this.ctx.createBiquadFilter();o.type="lowpass",o.frequency.setValueAtTime(780,t),o.frequency.exponentialRampToValueAtTime(140,t+.4);const a=this.ctx.createGain();a.gain.setValueAtTime(.55,t),a.gain.exponentialRampToValueAtTime(.001,t+.42),i.connect(o),o.connect(a),a.connect(this.masterGain),i.start(t,Math.random(),.45)}playFinishChime(){if(!this.ctx||!this.masterGain)return;const t=this.ctx.currentTime;[880,1318.5].forEach((e,i)=>{if(!this.ctx||!this.masterGain)return;const o=this.ctx.createOscillator();o.type="sine",o.frequency.setValueAtTime(e,t+i*.11);const a=this.ctx.createGain();a.gain.setValueAtTime(.001,t+i*.11),a.gain.linearRampToValueAtTime(.22,t+i*.11+.015),a.gain.exponentialRampToValueAtTime(.001,t+i*.11+.45),o.connect(a),a.connect(this.masterGain),o.start(t+i*.11),o.stop(t+i*.11+.48)})}}class We{camera;headlamp;headlampTarget;lightConeGroup=new Q;headlampPos=new _;headlampDir=new _(0,-.2,-1);headlampIntensity=0;currentRoll=0;currentPitch=-.22;currentYaw=0;currentEyeHeight=1.62;currentFov=68;springOffset=0;springVel=0;nearMissImpulseRoll=0;nearMissImpulseYaw=0;crashShake=0;chatterPhase=0;lampYaw=0;lampPitch=-.22;tmpEuler=new ge(0,0,0,"YXZ");tmpQuat=new se;coneUniforms;constructor(t){this.camera=new Pe(68,t,.08,1900),this.headlamp=new Fe(14216959,0,55,Math.PI/4.2,.72,1.25),this.headlampTarget=new ve,this.headlamp.target=this.headlampTarget,this.coneUniforms={uIntensity:{value:0},uTime:{value:0}};const s=(o,a,n,r)=>{const c=new ye(a,o,24,1,!0);c.translate(0,-o*.5,0),c.rotateX(Math.PI*.5);const h=new U({transparent:!0,depthWrite:!1,blending:Ot,side:we,uniforms:{uIntensity:this.coneUniforms.uIntensity,uTime:this.coneUniforms.uTime,uColor:{value:new P(r)},uLength:{value:o},uOpacity:{value:n}},vertexShader:`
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
        `}),l=new z(c,h);return l.frustumCulled=!1,l.renderOrder=8,l},e=s(38,3.8,.24,14479615),i=s(46,9.2,.13,9224952);this.lightConeGroup.add(e,i),this.lightConeGroup.visible=!1}addToScene(t){t.add(this.headlamp),t.add(this.headlampTarget),t.add(this.lightConeGroup)}resize(t){this.camera.aspect=t,this.camera.updateProjectionMatrix()}reset(t){this.currentRoll=0,this.currentPitch=-.22,this.currentYaw=t.yaw,this.currentEyeHeight=1.62,this.springOffset=0,this.springVel=0,this.nearMissImpulseRoll=0,this.nearMissImpulseYaw=0,this.crashShake=0,this.lampYaw=t.yaw,this.lampPitch=-.2}applyNearMiss(t,s){this.nearMissImpulseRoll=-t*(.095+s*.085),this.nearMissImpulseYaw=t*(.042+s*.036)}applyCrash(){this.crashShake=1,this.springVel=-4.2}update(t,s,e,i,o){e.events.landedImpact>0&&(this.springVel-=1.8+e.events.landedImpact*4);const n=-58*this.springOffset-12*this.springVel;this.springVel+=n*t,this.springOffset=k(this.springOffset+this.springVel*t,-.58,.26);const r=Math.exp(-8.5*t);this.nearMissImpulseRoll*=r,this.nearMissImpulseYaw*=r,this.crashShake=Math.max(0,this.crashShake-t*2.2);const c=k((e.speedKmh-25)/105,0,1),h=k(i.focalMm-c*2.25-e.tuck*1.45-e.nearMissBoost*1.1,11.5,24),l=k(2*Math.atan(24/(2*h))*(180/Math.PI),52,104);this.currentFov=A(this.currentFov,l,k(t*6.5,0,1)),Math.abs(this.camera.fov-this.currentFov)>.02&&(this.camera.fov=this.currentFov,this.camera.updateProjectionMatrix());const d=A(1.62,1.12,e.tuck)-e.brake*.14;this.currentEyeHeight=A(this.currentEyeHeight,d,k(t*8.2,0,1));const m=28+e.speed*1.95+e.iceFactor*16;this.chatterPhase+=t*m;const p=e.isAirborne?0:(e.groomFactor+e.iceFactor*.65)*k(e.speedKmh/95,0,1)*(.003+e.carveIntensity*.004+e.tuck*.002),w=e.isAirborne?0:e.hockeyStopWall*.009,S=Math.sin(this.chatterPhase)*p+Math.sin(s*44)*w,f=Math.cos(s*39)*w*.85,g=Math.cos(this.chatterPhase*1.37)*p*.45+Math.sin(s*34)*w*1.25,v=this.crashShake*this.crashShake*.24,y=Math.sin(s*53)*v,M=Math.cos(s*61)*v,C=e.yaw-e.edgeAngle*.085+this.nearMissImpulseYaw;this.currentYaw=A(this.currentYaw,C,k(t*11,0,1));const b=e.isAirborne?k(e.vy*.018,-.1,.14):0,N=e.brake*.075*k(e.speedKmh/45,0,1),F=-.25-e.tuck*.055+N+b+this.springOffset*.24;this.currentPitch=A(this.currentPitch,F,k(t*7.8,0,1));const R=-e.edgeAngle*(.2+c*.12)-e.skidAngle*.08+this.nearMissImpulseRoll+g;this.currentRoll=A(this.currentRoll,R,k(t*7.8,0,1));const G=Math.cos(this.currentYaw),V=-Math.sin(this.currentYaw),I=e.edgeAngle*.36;this.camera.position.set(e.x+G*I+f+y,e.y+this.currentEyeHeight+this.springOffset+S+M,e.z+V*I),this.tmpEuler.set(this.currentPitch,this.currentYaw,this.currentRoll,"YXZ"),this.camera.quaternion.setFromEuler(this.tmpEuler),this.lampYaw=A(this.lampYaw,this.currentYaw,k(t*5,0,1)),this.lampPitch=A(this.lampPitch,this.currentPitch+.015,k(t*5,0,1)),this.headlampIntensity=o,this.headlamp.intensity=o*3.2,this.headlampPos.set(this.camera.position.x,this.camera.position.y+.26,this.camera.position.z),this.headlamp.position.copy(this.headlampPos);const x=Math.cos(this.lampPitch);this.headlampDir.set(-Math.sin(this.lampYaw)*x,Math.sin(this.lampPitch),-Math.cos(this.lampYaw)*x).normalize(),this.headlampTarget.position.copy(this.headlampPos).addScaledVector(this.headlampDir,28),this.headlampTarget.updateMatrixWorld(),this.lightConeGroup.visible=o>.01,this.lightConeGroup.visible&&(this.lightConeGroup.position.copy(this.headlampPos).addScaledVector(this.headlampDir,.35),this.tmpEuler.set(this.lampPitch,this.lampYaw,0,"YXZ"),this.tmpQuat.setFromEuler(this.tmpEuler),this.lightConeGroup.quaternion.copy(this.tmpQuat),this.coneUniforms.uIntensity.value=o,this.coneUniforms.uTime.value=s)}dispose(){this.lightConeGroup.traverse(t=>{t instanceof z&&(t.geometry.dispose(),Array.isArray(t.material)?t.material.forEach(s=>s.dispose()):t.material.dispose())})}}class Oe{group=new Q;leftSkiPivot=new Q;rightSkiPivot=new Q;leftPolePivot=new Q;rightPolePivot=new Q;topsheetMat;edgeMat;snowDustMat;animRoll=0;animSkid=0;animSink=0;animAirPitch=0;animTuck=0;animBrake=0;landingSlap=0;landingVibration=0;snowCling=.08;chatterPhase=0;constructor(t){this.topsheetMat=new lt({map:t?.skiColorMap??null,roughnessMap:t?.skiRoughnessMap??null,normalMap:t?.skiNormalMap??null,normalScale:new St(.55,.55),roughness:.92,metalness:.28,envMapIntensity:1.25}),this.edgeMat=new lt({color:15660799,roughness:.11,metalness:.96,envMapIntensity:1.8,emissive:1187115,emissiveIntensity:.25}),this.snowDustMat=new lt({color:15791871,map:t?.skiSnowDustMap??null,alphaMap:t?.skiSnowDustMap??null,transparent:!0,opacity:.08,roughness:.88,metalness:.02,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-1});const s=new lt({color:1448998,roughness:.26,metalness:.78,envMapIntensity:1.35}),e=new lt({color:856344,roughness:.86,metalness:.05}),i=new lt({color:14238488,roughness:.36,metalness:.18,envMapIntensity:1.1}),o=new lt({map:t?.gloveColorMap??null,normalMap:t?.gloveNormalMap??null,normalScale:new St(.65,.65),roughnessMap:t?.gloveRoughnessMap??null,roughness:.88,metalness:.06,envMapIntensity:.85}),a=new lt({color:1844789,map:t?.gloveColorMap??null,normalMap:t?.gloveNormalMap??null,roughness:.78,metalness:.08}),n=this.createSkiGeometry(0),r=this.createSkiGeometry(.0022),c=this.createSkiEdgesGeometry(),h=()=>{const d=new Q,m=new z(n,this.topsheetMat),p=new z(c,this.edgeMat),w=new z(r,this.snowDustMat);return w.renderOrder=3,d.add(m,p,w),d};this.leftSkiPivot.add(h()),this.rightSkiPivot.add(h()),this.leftSkiPivot.position.set(-.23,-1.12,-.24),this.rightSkiPivot.position.set(.23,-1.12,-.24),this.group.add(this.leftSkiPivot,this.rightSkiPivot);const l=d=>{const m=new Q,p=new z(new Y(.0078,.0052,1.28,10),s);p.position.set(0,-.56,0),m.add(p);const w=new z(new Y(.0135,.0115,.02,12),this.edgeMat);w.position.set(0,-.005,0),m.add(w);const S=new z(new Y(.0155,.0135,.16,12),e);S.position.set(0,.075,0),m.add(S);const f=new z(new Y(.0175,.016,.022,12),e);f.position.set(0,.152,0),m.add(f);const g=new z(new Y(.0178,.0178,.007,12),i);g.position.set(0,.142,0),m.add(g);const v=new z(new ee(.032,.004,6,14,Math.PI*1.25),e);v.position.set(d*.016,.095,.022),v.rotation.set(.25,d*.55,d*.18),m.add(v);const y=new z(new ee(.046,.006,6,16),e);y.rotation.x=Math.PI*.5,y.position.set(0,-1.06,0),m.add(y);const M=new z(new Y(.015,.011,.014,10),i);M.position.set(0,-1.06,0),m.add(M);const C=new z(new It(.033,.04,6,12),o);C.scale.set(.92,1,1.12),C.position.set(d*.01,.068,.014),C.rotation.set(.12,0,-d*.08),m.add(C);const b=new z(new It(.013,.022,5,8),o);b.position.set(-d*.017,.092,-.005),b.rotation.set(-.22,0,d*.55),m.add(b);const N=new z(new It(.036,.13,6,12),a);N.position.set(d*.036,-.042,-.032),N.rotation.set(.42,0,d*.28),m.add(N);const F=new z(new Y(.036,.038,.016,12),e);return F.position.set(d*.02,.018,-.01),F.rotation.set(.42,0,d*.28),m.add(F),m};this.leftPolePivot.add(l(-1)),this.rightPolePivot.add(l(1)),this.leftPolePivot.position.set(-.46,-.54,-.64),this.rightPolePivot.position.set(.46,-.54,-.64),this.group.add(this.leftPolePivot,this.rightPolePivot),this.group.traverse(d=>{d.frustumCulled=!1})}createSkiGeometry(t){const i=[],o=[],a=[];for(let r=0;r<=32;r++){const c=r/32,h=-c*1.7;let l=.05+Math.pow(c,1.55)*.025;if(c>.8){const f=(c-.8)/.2;l*=Math.sqrt(Math.max(.015,1-f*f))}const d=c>.67?Math.pow((c-.67)/.33,2.25)*.152:0,m=Math.sin(c*Math.PI)*.0085,p=d+m+t,w=A(.019,.0065,c),S=w*.24*(1-c*.55);i.push(-l,p,h,-l*.8,p+w,h,0,p+w+S,h,l*.8,p+w,h,l,p,h),o.push(0,c,.14,c,.5,c,.86,c,1,c)}for(let r=0;r<32;r++){const c=r*5,h=(r+1)*5;a.push(c+0,c+1,h+1,c+0,h+1,h+0),a.push(c+1,c+2,h+2,c+1,h+2,h+1),a.push(c+2,c+3,h+3,c+2,h+3,h+2),a.push(c+3,c+4,h+4,c+3,h+4,h+3)}const n=new mt;return n.setAttribute("position",new K(i,3)),n.setAttribute("uv",new K(o,2)),n.setIndex(a),n.computeVertexNormals(),n}createSkiEdgesGeometry(){const e=[],i=[],o=n=>{const r=e.length/3;for(let c=0;c<=32;c++){const h=c/32,l=-h*1.7;let d=.05+Math.pow(h,1.55)*.025;if(h>.8){const g=(h-.8)/.2;d*=Math.sqrt(Math.max(.015,1-g*g))}const m=h>.67?Math.pow((h-.67)/.33,2.25)*.152:0,p=Math.sin(h*Math.PI)*.0085,w=m+p,S=n*(d+.0044),f=n*(d-.0055);e.push(S,w-.002,l,S,w+.0072,l,f,w+.0088,l)}for(let c=0;c<32;c++){const h=r+c*3,l=r+(c+1)*3;n>0?(i.push(h,l,l+1,h,l+1,h+1),i.push(h+1,l+1,l+2,h+1,l+2,h+2)):(i.push(h,l+1,l,h,h+1,l+1),i.push(h+1,l+2,l+1,h+1,h+2,l+2))}};o(-1),o(1);const a=new mt;return a.setAttribute("position",new K(e,3)),a.setIndex(i),a.computeVertexNormals(),a}attachToCamera(t){t.add(this.group)}reset(){this.animRoll=this.animSkid=this.animSink=this.animAirPitch=0,this.animTuck=this.animBrake=this.landingSlap=this.landingVibration=0,this.snowCling=.08,this.chatterPhase=0}triggerLanding(t){this.landingSlap=.16+t*.46,this.landingVibration=t,this.snowCling=k(this.snowCling+.28+t*.32,0,.95)}update(t,s){const e=k(t*12.5,0,1);this.animRoll=A(this.animRoll,s.edgeAngle,e),this.animSkid=A(this.animSkid,s.skidAngle,k(t*13.5,0,1)),this.animTuck=A(this.animTuck,s.tuck,k(t*9,0,1)),this.animBrake=A(this.animBrake,s.brake,k(t*11.5,0,1)),this.landingSlap*=Math.exp(-8.5*t),this.landingVibration*=Math.exp(-11*t);const i=1-s.groomFactor,o=s.isAirborne?0:(i*(.32+s.carveIntensity*.55)+this.animBrake*.75)*t*.72,a=k((s.speedKmh-50)/85,0,1)*t*.34+t*.04;this.snowCling=k(this.snowCling+o-a,.04,.92),this.snowDustMat.opacity=this.snowCling*.85;const n=s.isAirborne?-.15:i*.145;this.animSink=A(this.animSink,n,k(t*8,0,1));const r=s.isAirborne?k(.26+s.vy*.028,.08,.46):0;this.animAirPitch=A(this.animAirPitch,r,k(t*7.5,0,1)),this.chatterPhase+=t*(20+s.speed*.92+this.animBrake*8);const c=k(s.groomFactor+s.iceFactor*.5,0,1.3),h=s.isAirborne?0:c*k(s.speedKmh/95,.1,1.1)*(.0025+s.carveIntensity*.004+this.animBrake*.006)+this.landingVibration*.008,l=Math.sin(this.chatterPhase)*h,d=Math.sin(this.chatterPhase+.55)*h,m=-.96-this.animSink+this.animTuck*.19-this.landingSlap*.09,p=-.22+this.animTuck*.08-this.animBrake*.12,w=A(.23,.175,this.animTuck)+this.animBrake*.04,S=1-this.animTuck*.55,f=this.animSkid/1.24,g=-this.animRoll*.16*S-this.animSkid*.96,v=-this.animRoll*.56*S-f*.42,y=.24+this.animAirPitch-this.landingSlap*.16+this.animBrake*.08,M=this.animRoll*.068+f*.09;this.leftSkiPivot.position.set(-w,m+l,p-M),this.leftSkiPivot.rotation.set(y+l*1.6,g,v,"YXZ"),this.rightSkiPivot.position.set(w,m+d,p+M),this.rightSkiPivot.rotation.set(y+d*1.6,g,v,"YXZ");const C=A(.47,.3,this.animTuck)+this.animBrake*.05+this.landingSlap*.05,b=A(-.56,-.37,this.animTuck)+this.animBrake*.13+this.landingSlap*.13+Math.sin(this.chatterPhase*.35)*.004,N=A(-.66,-.53,this.animTuck)-this.animBrake*.05-this.landingSlap*.09,F=A(-.88,-1.52,this.animTuck)+this.animAirPitch*.38-this.animBrake*.24-this.landingSlap*.28,R=-this.animRoll*.15;this.leftPolePivot.position.set(-C,b,N),this.leftPolePivot.rotation.set(F,.2-this.animTuck*.26+this.animBrake*.14,.26+R+this.animTuck*.16),this.rightPolePivot.position.set(C,b,N),this.rightPolePivot.rotation.set(F,-.2+this.animTuck*.26-this.animBrake*.14,-.26+R-this.animTuck*.16)}dispose(){this.group.traverse(t=>{t instanceof z&&(t.geometry.dispose(),Array.isArray(t.material)?t.material.forEach(s=>s.dispose()):t.material.dispose())})}}const Et=["frost34","alpenglow","evening","night"],Bt=["clear","snowfall","heavy_snow","blizzard"],ct=2500,_e=55,ae=1.6,Wt=12,xt=32;class Ue{x=0;y=0;z=0;vx=0;vy=0;vz=-12;yaw=0;edgeAngle=0;tuck=0;brake=0;skidAngle=0;speed=12;speedKmh=43.2;maxSpeedKmh=43.2;groomFactor=1;iceFactor=0;carveIntensity=0;sprayIntensity=0;hockeyStopWall=0;landingBurst=0;goggleSplashRate=0;isAirborne=!1;airtime=0;totalAirtime=0;crashed=!1;nearMissBoost=0;trailA=[];trailB=[];trailBounds=new yt(1e6,-1e6,1e6,-1e6);trailHead=0;events={landedImpact:0,jumped:!1,crashed:!1,nearMiss:null};nearMissEventObj={side:1,closeness:0,speedKmh:0};tmpNormal=new _;coyoteTimer=0;lastTrailX=0;lastTrailZ=0;lastGroundHeight=0;prevSlopePitch=0;skidDir=1;constructor(){for(let t=0;t<xt;t++)this.trailA.push(new yt(0,99999,0,99999)),this.trailB.push(new yt(0,.2,0,0))}reset(t){this.z=0,this.x=t.getCenterX(0),this.y=t.getHeight(this.x,this.z),this.lastGroundHeight=this.y,this.vx=0,this.vy=0,this.vz=-14.5,this.yaw=0,this.edgeAngle=0,this.tuck=0,this.brake=0,this.skidAngle=0,this.speed=14.5,this.speedKmh=this.speed*3.6,this.maxSpeedKmh=this.speedKmh,this.groomFactor=1,this.iceFactor=0,this.carveIntensity=0,this.sprayIntensity=0,this.hockeyStopWall=0,this.landingBurst=0,this.goggleSplashRate=0,this.isAirborne=!1,this.airtime=0,this.totalAirtime=0,this.crashed=!1,this.nearMissBoost=0,this.coyoteTimer=0,this.prevSlopePitch=0,this.skidDir=1,this.lastTrailX=this.x,this.lastTrailZ=this.z,this.trailHead=0,this.trailBounds.set(1e6,-1e6,1e6,-1e6);for(let s=0;s<xt;s++)this.trailA[s].set(0,99999,0,99999),this.trailB[s].set(0,.2,0,0);this.clearEvents()}clearEvents(){this.events.landedImpact=0,this.events.jumped=!1,this.events.crashed=!1,this.events.nearMiss=null}triggerNearMissBoost(){this.nearMissBoost=Math.min(1,this.nearMissBoost+.65);const t=-Math.sin(this.yaw),s=-Math.cos(this.yaw);this.vx+=t*3.2,this.vz+=s*3.2}step(t,s,e,i){if(this.crashed){this.vx*=Math.exp(-5*t),this.vz*=Math.exp(-5*t),this.speed=Math.hypot(this.vx,this.vz),this.speedKmh=this.speed*3.6,this.sprayIntensity=0,this.hockeyStopWall=0,this.landingBurst=Math.max(0,this.landingBurst-t*2.5),this.goggleSplashRate=0;return}e.getNormal(this.x,this.z,this.tmpNormal),this.groomFactor=e.getGroomFactor(this.x,this.z),this.iceFactor=e.getIceFactor(this.x,this.z);const o=1-this.groomFactor,a=this.isAirborne?0:s.brakeAmount,n=a<.15?s.tuckAmount:0;this.tuck=A(this.tuck,n,k(t*8.5,0,1)),this.brake=A(this.brake,a,k(t*11.5,0,1)),this.nearMissBoost=Math.max(0,this.nearMissBoost-t*.55),this.landingBurst=Math.max(0,this.landingBurst-t*2.6);const r=s.steer;Math.abs(r)>.08&&(this.skidDir=r>0?1:-1);const c=this.isAirborne?9:A(6.8,11.8,this.groomFactor)*A(1,.85,this.iceFactor);this.edgeAngle=A(this.edgeAngle,r,k(t*c,0,1));const h=this.brake*this.skidDir*1.24;this.skidAngle=A(this.skidAngle,h,k(t*11.5,0,1));const l=k(this.speed/18,.35,1.4),d=this.isAirborne?1.05:A(1.32,1.9,this.groomFactor)*A(1,.86,this.iceFactor)*(1-this.tuck*.22);this.yaw-=this.edgeAngle*d*l*t;const m=e.getCenterSlope(this.z),p=Math.atan2(-m,1),w=k(this.yaw-p,-1.08,1.08);this.yaw=p+w;const S=-Math.sin(this.yaw),f=-Math.cos(this.yaw),g=Math.cos(this.yaw),v=-Math.sin(this.yaw);if(this.isAirborne?this.coyoteTimer=Math.max(0,this.coyoteTimer-t):this.coyoteTimer=.13,s.consumeJump()&&this.coyoteTimer>0){const I=e.getKickerElevation(this.x,this.z)>.25?2.8:0;this.vy=Math.max(this.vy,0)+6.2+I,this.isAirborne=!0,this.coyoteTimer=0,this.events.jumped=!0}const y=25.5;if(this.isAirborne){const I=Math.exp(-.08*t),x=this.vx*g+this.vz*v,T=k(x*4.5,-16,16)*Math.abs(r)*t/Math.max(this.speed,1),H=Math.cos(T)*I,D=Math.sin(T)*I,L=this.vx;this.vx=L*H+this.vz*D,this.vz=this.vz*H-L*D,this.carveIntensity=A(this.carveIntensity,0,k(t*8,0,1)),this.sprayIntensity=A(this.sprayIntensity,0,k(t*12,0,1)),this.hockeyStopWall=A(this.hockeyStopWall,0,k(t*14,0,1)),this.goggleSplashRate=0}else{const I=y*this.tmpNormal.y*this.tmpNormal.x,x=y*this.tmpNormal.y*this.tmpNormal.z,T=this.tuck*10.2+this.nearMissBoost*9,H=A(3.4,5.2,this.groomFactor)+this.iceFactor*1.15;this.vx+=(I+S*(H+T))*t,this.vz+=(x+f*(H+T))*t;let D=this.vx*S+this.vz*f,L=this.vx*g+this.vz*v;const O=A(1,.56,this.iceFactor),E=A(3.6,10.8,this.groomFactor)*O*(1-this.brake*.58),W=Math.exp(-E*t),X=L;L*=W;const $=Math.abs(this.edgeAngle)*A(.24,.085,this.groomFactor),j=A(.0056,.0034,this.tuck),J=A(.26,.035,this.groomFactor)*A(1,.55,this.iceFactor),pt=this.brake*A(2.8,4.6,this.groomFactor)*A(1,.72,this.iceFactor),nt=J+$+pt+j*Math.max(0,D);D=Math.max(4.5,D*Math.exp(-nt*t)),this.vx=S*D+g*L,this.vz=f*D+v*L;const Ut=Math.abs(X)/Math.max(8,D),Pt=k(D/20,.15,1.15);this.carveIntensity=k(Math.abs(this.edgeAngle)*k(D/22,.2,1)+Ut*.85,0,1),this.hockeyStopWall=k(this.brake*Pt*(.95+o*.55)*(1-this.iceFactor*.35),0,1.5),this.sprayIntensity=k(this.carveIntensity*(.35+o*.98)+this.hockeyStopWall*1.15,0,1.65),this.goggleSplashRate=k(this.hockeyStopWall*(.65+o*.75)+o*this.carveIntensity*.62,0,1.5)}const M=this.x,C=this.z;this.x+=this.vx*t,this.z+=this.vz*t;const b=e.getCenterX(this.z),N=e.getGroomHalfWidth(this.z)+34,F=this.x-b;if(Math.abs(F)>N){const I=F>0?1:-1;this.x=b+I*N,this.vx*I>0&&(this.vx*=-.35)}const R=e.getHeight(this.x,this.z),G=Math.hypot(this.x-M,this.z-C),V=(R-this.lastGroundHeight)/Math.max(t,.001);if(this.isAirborne){if(this.vy-=y*t,this.y+=this.vy*t,this.airtime+=t,this.totalAirtime+=t,this.y<=R){const I=Math.max(0,V-this.vy);if(this.y=R,this.vy=V,this.isAirborne=!1,this.airtime>.14){const x=k(I/13.5,.22,1);this.events.landedImpact=x,this.landingBurst=Math.max(this.landingBurst,x),this.sprayIntensity=Math.min(1.65,this.sprayIntensity+x*1.25),this.goggleSplashRate=Math.min(1.5,this.goggleSplashRate+x*(.45+o*.85))}this.airtime=0}}else{const I=e.getKickerElevation(this.x,this.z),x=e.getKickerElevation(M,C);x>.7&&I<x-.15||this.prevSlopePitch>1.8&&V<this.prevSlopePitch-5.5?(this.vy=Math.max(this.prevSlopePitch*.92,5.2),this.isAirborne=!0,this.y+=this.vy*t,this.events.jumped=!0):(this.y=R,this.vy=V),this.prevSlopePitch=V}this.lastGroundHeight=R,this.speed=Math.hypot(this.vx,this.vz),this.speedKmh=this.speed*3.6,this.speedKmh>this.maxSpeedKmh&&(this.maxSpeedKmh=this.speedKmh),!this.isAirborne&&G>.01&&Math.hypot(this.x-this.lastTrailX,this.z-this.lastTrailZ)>=.72&&(this.pushTrailSample(g,v,o),this.lastTrailX=this.x,this.lastTrailZ=this.z),this.checkObstacles(i,g,v)}pushTrailSample(t,s,e){const o=this.x-t*.24,a=this.z-s*.24,n=this.x+t*.24,r=this.z+s*.24,c=k((.32+this.carveIntensity*.48+this.brake*.62+e*.36)*A(1,.45,this.iceFactor),.2,1),h=.16+this.brake*.34+e*.12;this.trailA[this.trailHead].set(o,a,n,r),this.trailB[this.trailHead].set(c,h,1,0),this.trailHead=(this.trailHead+1)%xt;let l=1e6,d=-1e6,m=1e6,p=-1e6;for(let w=0;w<xt;w++){if(this.trailB[w].z<.5)continue;const S=this.trailA[w],f=this.trailB[w].y*1.4,g=Math.min(S.x,S.z)-f,v=Math.max(S.x,S.z)+f,y=Math.min(S.y,S.w)-f,M=Math.max(S.y,S.w)+f;g<l&&(l=g),v>d&&(d=v),y<m&&(m=y),M>p&&(p=M)}this.trailBounds.set(l,d,m,p)}checkObstacles(t,s,e){for(let o=0;o<t.length;o++){const a=t[o],n=a.z-this.z;if(n>5||n<-5)continue;const r=a.x-this.x,c=r*r+n*n,h=a.radius+.36,l=a.radius+ae;if(c>l*l||this.y>a.y+a.height-.15)continue;const d=Math.sqrt(c);if(d<h){this.crashed=!0,this.events.crashed=!0,this.vx*=.15,this.vz*=.15;return}const m=a.kind==="tree"||a.kind==="rock"||a.kind==="lamp"||a.kind==="cannon";if(!a.nearMissed&&m&&this.speedKmh>=_e&&n>-.6){a.nearMissed=!0;const p=r*s+n*e,w=Math.max(0,d-a.radius);this.nearMissEventObj.side=p>=0?1:-1,this.nearMissEventObj.closeness=k(1-w/ae,.15,1),this.nearMissEventObj.speedKmh=this.speedKmh,this.events.nearMiss=this.nearMissEventObj,this.triggerNearMissBoost()}}}}const Z=10;class Ve{renderer;quadScene=new ie;quadCamera=new De(-1,1,1,-1,0,1);quadMesh;sceneTarget;brightTarget;blurQ1;blurQ2;blurE1;blurE2;brightMat;blurMat;compositeMat;texelSizeBright=new St(1/640,1/360);texelSizeQ=new St(1/320,1/180);texelSizeE=new St(1/160,1/90);quality="high";isSoftwareGpu;constructor(t,s,e){this.renderer=t;const i=t.getContext(),o=i.getExtension("WEBGL_debug_renderer_info"),a=o?String(i.getParameter(o.UNMASKED_RENDERER_WEBGL)||""):"";this.isSoftwareGpu=/swiftshader|llvmpipe|software/i.test(a);const n=t.capabilities.isWebGL2&&!this.isSoftwareGpu?Math.min(2,t.capabilities.maxSamples||0):0;this.sceneTarget=new ft(s,e,{type:gt,minFilter:q,magFilter:q,depthBuffer:!0,samples:n});const r=Math.max(2,Math.floor(s*.5)),c=Math.max(2,Math.floor(e*.5));this.brightTarget=new ft(r,c,{type:gt,minFilter:q,magFilter:q,depthBuffer:!1});const h=Math.max(2,Math.floor(s*.25)),l=Math.max(2,Math.floor(e*.25));this.blurQ1=new ft(h,l,{type:gt,minFilter:q,magFilter:q,depthBuffer:!1}),this.blurQ2=new ft(h,l,{type:gt,minFilter:q,magFilter:q,depthBuffer:!1});const d=Math.max(2,Math.floor(s*.125)),m=Math.max(2,Math.floor(e*.125));this.blurE1=new ft(d,m,{type:gt,minFilter:q,magFilter:q,depthBuffer:!1}),this.blurE2=new ft(d,m,{type:gt,minFilter:q,magFilter:q,depthBuffer:!1}),this.texelSizeBright.set(1/Math.max(1,s),1/Math.max(1,e)),this.texelSizeQ.set(1/h,1/l),this.texelSizeE.set(1/d,1/m);const p=`
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `;this.brightMat=new U({depthTest:!1,depthWrite:!1,uniforms:{tInput:{value:this.sceneTarget.texture},uTexelSize:{value:this.texelSizeBright},uThreshold:{value:1.15}},vertexShader:p,fragmentShader:`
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
      `}),this.blurMat=new U({depthTest:!1,depthWrite:!1,uniforms:{tInput:{value:null},uDirection:{value:new St(1,0)}},vertexShader:p,fragmentShader:`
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
      `});const w=[];for(let S=0;S<Z;S++)w.push(new yt(0,0,.01,0));this.compositeMat=new U({depthTest:!1,depthWrite:!1,uniforms:{tScene:{value:this.sceneTarget.texture},tBloomTight:{value:this.blurQ2.texture},tBloomWide:{value:this.blurE2.texture},uHasWideBloom:{value:1},uBlurTier:{value:1},uAspect:{value:s/Math.max(1,e)},uTime:{value:0},uDistortion:{value:.55},uMotionBlur:{value:0},uChromatic:{value:.001},uBloomStrength:{value:.48},uFilmGrain:{value:.32},uExposure:{value:1.02},uGradeTint:{value:new P(1,1,1)},uGogglesEnabled:{value:1},uGoggleFrost:{value:0},uVisorSnow:{value:1},uVisorFlakes:{value:w},uNearMissFlash:{value:0}},vertexShader:p,fragmentShader:`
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
      `}),this.quadMesh=new z(new Se(2,2),this.compositeMat),this.quadMesh.frustumCulled=!1,this.quadScene.add(this.quadMesh)}setQuality(t){if(this.quality=t,this.compositeMat.uniforms.uHasWideBloom.value=t==="performance"?0:1,this.compositeMat.uniforms.uBlurTier.value=t==="ultra"?2:t==="high"?1:0,this.renderer.capabilities.isWebGL2&&!this.isSoftwareGpu){const s=t==="performance"?0:Math.min(2,this.renderer.capabilities.maxSamples||0);if(this.sceneTarget.samples!==s){const e=this.sceneTarget.width,i=this.sceneTarget.height;this.sceneTarget.dispose(),this.sceneTarget=new ft(e,i,{type:gt,minFilter:q,magFilter:q,depthBuffer:!0,samples:s})}}}resize(t,s){const e=Math.max(2,Math.floor(t)),i=Math.max(2,Math.floor(s)),o=Math.max(2,Math.floor(e*.5)),a=Math.max(2,Math.floor(i*.5)),n=Math.max(2,Math.floor(e*.25)),r=Math.max(2,Math.floor(i*.25)),c=Math.max(2,Math.floor(e*.125)),h=Math.max(2,Math.floor(i*.125));this.sceneTarget.setSize(e,i),this.brightTarget.setSize(o,a),this.blurQ1.setSize(n,r),this.blurQ2.setSize(n,r),this.blurE1.setSize(c,h),this.blurE2.setSize(c,h),this.texelSizeBright.set(1/e,1/i),this.texelSizeQ.set(1/n,1/r),this.texelSizeE.set(1/c,1/h),this.compositeMat.uniforms.uAspect.value=e/i}lastDrawCalls=0;lastSceneDrawCalls=0;render(t,s,e){let i=0;this.renderer.setRenderTarget(this.sceneTarget),this.renderer.render(t,s),this.lastSceneDrawCalls=this.renderer.info.render.calls,i+=this.lastSceneDrawCalls;const o=e.bloomStrength*e.bloomScale;o>.004&&(this.brightMat.uniforms.tInput.value=this.sceneTarget.texture,this.brightMat.uniforms.uThreshold.value=e.bloomThreshold,this.quadMesh.material=this.brightMat,this.renderer.setRenderTarget(this.brightTarget),this.renderer.render(this.quadScene,this.quadCamera),i+=this.renderer.info.render.calls,this.quadMesh.material=this.blurMat,this.blurMat.uniforms.tInput.value=this.brightTarget.texture,this.blurMat.uniforms.uDirection.value.set(this.texelSizeQ.x,0),this.renderer.setRenderTarget(this.blurQ1),this.renderer.render(this.quadScene,this.quadCamera),i+=this.renderer.info.render.calls,this.blurMat.uniforms.tInput.value=this.blurQ1.texture,this.blurMat.uniforms.uDirection.value.set(0,this.texelSizeQ.y),this.renderer.setRenderTarget(this.blurQ2),this.renderer.render(this.quadScene,this.quadCamera),i+=this.renderer.info.render.calls,this.quality!=="performance"&&(this.blurMat.uniforms.tInput.value=this.blurQ2.texture,this.blurMat.uniforms.uDirection.value.set(this.texelSizeE.x,0),this.renderer.setRenderTarget(this.blurE1),this.renderer.render(this.quadScene,this.quadCamera),i+=this.renderer.info.render.calls,this.blurMat.uniforms.tInput.value=this.blurE1.texture,this.blurMat.uniforms.uDirection.value.set(0,this.texelSizeE.y),this.renderer.setRenderTarget(this.blurE2),this.renderer.render(this.quadScene,this.quadCamera),i+=this.renderer.info.render.calls));const a=Math.max(0,Math.min(1,(e.speedKmh-50)/76)),n=Math.max(0,Math.min(1,e.speedKmh/130)),r=this.compositeMat.uniforms;r.tScene.value=this.sceneTarget.texture,r.tBloomTight.value=this.blurQ2.texture,r.tBloomWide.value=this.blurE2.texture,r.uTime.value=e.time,r.uDistortion.value=e.distortion,r.uMotionBlur.value=a,r.uChromatic.value=45e-5+n*.00155,r.uBloomStrength.value=o,r.uFilmGrain.value=e.filmGrain,r.uExposure.value=e.exposure,r.uGradeTint.value.copy(e.gradeTint),r.uGogglesEnabled.value=e.gogglesEnabled?1:0,r.uVisorSnow.value=e.visorSnow,r.uGoggleFrost.value=e.goggleFrost,r.uVisorFlakes.value=e.visorFlakes,r.uNearMissFlash.value=e.nearMissFlash,this.quadMesh.material=this.compositeMat,this.renderer.setRenderTarget(null),this.renderer.render(this.quadScene,this.quadCamera),i+=this.renderer.info.render.calls,this.lastDrawCalls=i}dispose(){this.sceneTarget.dispose(),this.brightTarget.dispose(),this.blurQ1.dispose(),this.blurQ2.dispose(),this.blurE1.dispose(),this.blurE2.dispose(),this.brightMat.dispose(),this.blurMat.dispose(),this.compositeMat.dispose(),this.quadMesh.geometry.dispose()}}const ut=`
#ifndef MAX_LAMPS
#define MAX_LAMPS ${Wt}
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
`;function Xe(u,t,s,e){return new U({uniforms:{uTime:u.uTime,uSunDir:u.uSunDir,uSunColor:u.uSunColor,uSkyShadowColor:u.uSkyShadowColor,uSssColor:u.uSssColor,uFogColor:u.uFogColor,uSunMieColor:u.uSunMieColor,uFogDensity:u.uFogDensity,uHeightFalloff:u.uHeightFalloff,uMieStrength:u.uMieStrength,uHeadlampPos:u.uHeadlampPos,uHeadlampDir:u.uHeadlampDir,uHeadlampIntensity:u.uHeadlampIntensity,uDiamondDust:u.uDiamondDust,uLampPos:u.uLampPos,uLampCount:u.uLampCount,uTrailA:{value:t},uTrailB:{value:s},uTrailBounds:{value:e}},vertexShader:`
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
      #define TRAIL_COUNT ${xt}
      ${ut}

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
    `})}const Xt="alpine_ski_34_pb_v2_",re="alpine_ski_34_sprint_best_v1",$e=.12;class qe{meshGroup=new Q;bestTimeSec=null;activeTrackId="alpenglow_ridge";bestSamples=[];recording=[];recordTimer=0;playbackCursor=0;ghostMat;constructor(){this.ghostMat=new U({transparent:!0,depthWrite:!1,blending:Ot,uniforms:{uColor:{value:new P(6220500)},uOpacity:{value:.55}},vertexShader:`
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
      `});const t=new z(new It(.24,.56,6,12),this.ghostMat);t.position.set(0,1.05,-.08),t.rotation.x=-.58;const s=new z(new Mt(.18,12,10),this.ghostMat);s.position.set(0,1.44,-.34);const e=new z(new Y(.085,.075,.84,8),this.ghostMat);e.position.set(-.22,.44,.05),e.rotation.x=.28;const i=new z(new Y(.085,.075,.84,8),this.ghostMat);i.position.set(.22,.44,.05),i.rotation.x=.28;const o=new B(.11,.025,1.85),a=new z(o,this.ghostMat);a.position.set(-.23,.04,-.1);const n=new z(o,this.ghostMat);n.position.set(.23,.04,-.1),this.meshGroup.add(t,s,e,i,a,n),this.meshGroup.visible=!1,this.selectTrack("alpenglow_ridge")}selectTrack(t){this.activeTrackId=t,this.loadFromStorage(t)}getBestTimeForTrack(t){try{const s=window.localStorage.getItem(Xt+t)??(t==="alpenglow_ridge"?window.localStorage.getItem(re):null);if(!s)return null;const e=JSON.parse(s);return typeof e.bestTimeSec=="number"?e.bestTimeSec:null}catch{return null}}startRun(t,s){t!==this.activeTrackId&&this.selectTrack(t),this.recording.length=0,this.recordTimer=0,this.playbackCursor=0,this.meshGroup.visible=s&&this.bestSamples.length>=2}recordStep(t,s,e,i,o,a){this.recordTimer+=t,(this.recording.length===0||this.recordTimer>=$e)&&(this.recordTimer=0,this.recording.push({t:s,x:e,y:i,z:o,yaw:a}))}updatePlayback(t,s,e,i){if(!i||this.bestSamples.length<2)return this.meshGroup.visible=!1,null;const o=this.bestSamples;for(;this.playbackCursor<o.length-2&&o[this.playbackCursor+1].t<t;)this.playbackCursor++;const a=o[this.playbackCursor],n=o[Math.min(this.playbackCursor+1,o.length-1)],r=Math.max(1e-4,n.t-a.t),c=k((t-a.t)/r,0,1),h=A(a.x,n.x,c),l=A(a.y,n.y,c),d=A(a.z,n.z,c),m=A(a.yaw,n.yaw,c);this.meshGroup.position.set(h,l,d),this.meshGroup.rotation.set(0,m,0);const p=Math.hypot(h-s,d-e),w=k((p-2)/5,.12,.72);this.ghostMat.uniforms.uOpacity.value=w,this.meshGroup.visible=t<=o[o.length-1].t+1.5;const S=-e;if(S<25)return null;let f=0,g=o.length-1;if(S>-o[g].z)return null;for(;f<g-1;){const F=f+g>>1;-o[F].z<=S?f=F:g=F}const v=o[f],y=o[g],M=-v.z,C=-y.z,b=k((S-M)/Math.max(.001,C-M),0,1),N=A(v.t,y.t,b);return t-N}commitSprintFinish(t){if(!(this.bestTimeSec===null||t<this.bestTimeSec))return!1;this.bestTimeSec=t,this.bestSamples=this.recording.slice();try{const e=[];for(let o=0;o<this.bestSamples.length;o++){const a=this.bestSamples[o];e.push(Math.round(a.t*100)/100,Math.round(a.x*100)/100,Math.round(a.y*100)/100,Math.round(a.z*100)/100,Math.round(a.yaw*1e3)/1e3)}const i={bestTimeSec:t,samples:e};window.localStorage.setItem(Xt+this.activeTrackId,JSON.stringify(i))}catch{}return!0}loadFromStorage(t){try{const s=window.localStorage.getItem(Xt+t)??(t==="alpenglow_ridge"?window.localStorage.getItem(re):null);if(!s){this.bestTimeSec=null,this.bestSamples=[];return}const e=JSON.parse(s);if(typeof e.bestTimeSec!="number"||!Array.isArray(e.samples)){this.bestTimeSec=null,this.bestSamples=[];return}this.bestTimeSec=e.bestTimeSec,this.bestSamples=[];for(let i=0;i+4<e.samples.length;i+=5)this.bestSamples.push({t:e.samples[i],x:e.samples[i+1],y:e.samples[i+2],z:e.samples[i+3],yaw:e.samples[i+4]})}catch{this.bestTimeSec=null,this.bestSamples=[]}}dispose(){this.ghostMat.dispose(),this.meshGroup.traverse(t=>{t instanceof z&&t.geometry.dispose()})}}const Gt=["alpenglow_ridge","night_piste","north_timber","backcountry_endless"],dt={alpenglow_ridge:{id:"alpenglow_ridge",name:"ALPENGLOW RIDGE",subtitle:"High sunset ridge, fast carving arcs, a run of wooden kickers and a wide finish.",badge:"2.5 KM · SUNSET",mode:"sprint",targetDistanceM:ct,seed:34025,difficulty:2,turnAmplitude:5.4,turnFrequency:.023,defaultTime:"alpenglow",groomBaseWidth:21.2,curveAmp:1,slopeSteepness:.32,kickerChance:.82,gladeTreeCount:4,rockDensity:.85,iceAmount:.14,hasStreetLamps:!1,hasChalets:!0,hasSnowCannons:!0,dynamicBiomes:!1},night_piste:{id:"night_piste",name:"NIGHT PISTE // FLOODLIGHTS",subtitle:"Floodlit night run with light masts, warm chalet glow and cones cutting through the haze.",badge:"2.5 KM · FLOODLIGHTS",mode:"sprint",targetDistanceM:ct,seed:88210,difficulty:3,turnAmplitude:6.8,turnFrequency:.026,defaultTime:"night",groomBaseWidth:20.5,curveAmp:.92,slopeSteepness:.31,kickerChance:.68,gladeTreeCount:5,rockDensity:.75,iceAmount:.28,hasStreetLamps:!0,hasChalets:!0,hasSnowCannons:!0,dynamicBiomes:!1},north_timber:{id:"north_timber",name:"NORTH −34° TIMBER",subtitle:"Dense northern forest, narrow glades for Near-Miss combos, wind-scoured ice and diamond dust.",badge:"2.5 KM · −34°",mode:"sprint",targetDistanceM:ct,seed:64193,difficulty:5,turnAmplitude:9.2,turnFrequency:.029,defaultTime:"frost34",groomBaseWidth:18.2,curveAmp:1.15,slopeSteepness:.335,kickerChance:.56,gladeTreeCount:11,rockDensity:1.15,iceAmount:.66,hasStreetLamps:!1,hasChalets:!0,hasSnowCannons:!1,dynamicBiomes:!1},backcountry_endless:{id:"backcountry_endless",name:"BACKCOUNTRY ENDLESS",subtitle:"Endless freeride with shifting biomes (forest, couloirs, powder, kickers) and changing light [L].",badge:"∞ · FREERIDE",mode:"endless",targetDistanceM:0,seed:91504,difficulty:4,turnAmplitude:8,turnFrequency:.025,defaultTime:"alpenglow",groomBaseWidth:20,curveAmp:1.08,slopeSteepness:.325,kickerChance:.72,gladeTreeCount:7,rockDensity:1.1,iceAmount:.32,hasStreetLamps:!1,hasChalets:!0,hasSnowCannons:!0,dynamicBiomes:!0}},Ye={start:"Start run",pause:"Paused",pauseButton:"Pause",resume:"Resume",restart:"Restart",newRun:"New run",menu:"Main menu",tracks:"Track",changeTrack:"Change track · starts a new run",settings:"Settings",light:"Time of day",weather:"Snowfall",language:"Interface language",quality:"Graphics quality",lamp:"Headlamp brightness",lampHint:"Active at evening and night. 0% turns it off.",focal:"Focal length",distortion:"Distortion",bloom:"Bloom",grain:"Film grain",visor:"Visor snow",volume:"Volume",sensitivity:"Gesture sensitivity",goggles:"Goggles and visor snow",drs:"Adaptive quality (DRS)",fps:"Show FPS",record:"Record",finish:"Finish",crash:"Crash",time:"Time",distance:"Distance",topSpeed:"Top speed",nearMiss:"Near misses",noRecord:"No record",ghost:"Ghost",ghostSaved:"Your ghost is saved on this device.",bestTime:"Track best",sprintComplete:"Sprint complete.",airborne:"AIRBORNE",braking:"HOCKEY STOP",ice:"ICE",velvet:"GROOMED",powder:"POWDER",boost:"NEAR MISS · BOOST",kmh:"km/h",mm:"mm",metres:"m",seconds:"s",carve:"Carve",tuck:"Tuck",stop:"Brake",jump:"Jump",swipe:"Swipe to carve",hold:"Hold to tuck",flick:"Flick up or tap with a second finger to jump"},Ke={start:"Начать спуск",pause:"Пауза",pauseButton:"Пауза",resume:"Продолжить",restart:"Заново",newRun:"Новый спуск",menu:"Главное меню",tracks:"Трасса",changeTrack:"Смена трассы · начнётся новый спуск",settings:"Настройки",light:"Время суток",weather:"Осадки",language:"Язык интерфейса",quality:"Качество графики",lamp:"Яркость фонаря",lampHint:"Работает вечером и ночью. 0% выключает фонарь.",focal:"Фокусное расстояние",distortion:"Дисторсия",bloom:"Свечение",grain:"Зерно",visor:"Снег на визоре",volume:"Громкость",sensitivity:"Чувствительность жестов",goggles:"Маска и снег на визоре",drs:"Адаптивное качество (DRS)",fps:"Показывать FPS",record:"Рекорд",finish:"Финиш",crash:"Столкновение",time:"Время",distance:"Дистанция",topSpeed:"Макс. скорость",nearMiss:"Опасные сближения",noRecord:"Нет рекорда",ghost:"Призрак",ghostSaved:"Призрак заезда сохранён на этом устройстве.",bestTime:"Лучшее время",sprintComplete:"Спуск завершён.",airborne:"В ВОЗДУХЕ",braking:"ТОРМОЖЕНИЕ",ice:"ЛЁД",velvet:"ВЕЛЬВЕТ",powder:"ПУХЛЯК",boost:"ОПАСНОЕ СБЛИЖЕНИЕ · РАЗГОН",kmh:"км/ч",mm:"мм",metres:"м",seconds:"с",carve:"Поворот",tuck:"Стойка",stop:"Тормоз",jump:"Прыжок",swipe:"Свайп для поворота",hold:"Удерживай для стойки",flick:"Свайп вверх или касание вторым пальцем для прыжка"},Ze={en:Ye,ru:Ke},Qe={en:{frost34:"Frost −34°",alpenglow:"Sunset",evening:"Blue hour",night:"Night"},ru:{frost34:"Мороз −34°",alpenglow:"Закат",evening:"Вечер",night:"Ночь"}},ne={en:{clear:"Clear",snowfall:"Snow",heavy_snow:"Heavy snow",blizzard:"Blizzard"},ru:{clear:"Ясно",snowfall:"Снег",heavy_snow:"Сильный снег",blizzard:"Метель"}},je={en:{performance:"Performance",high:"High",ultra:"Ultra"},ru:{performance:"Быстро",high:"Высокое",ultra:"Ультра"}},Dt={en:{alpenglow_ridge:{name:"Alpenglow Ridge",short:"Alpenglow",badge:"2.5 km · Ridge",description:"Fast turns, wooden jumps and a wide finish."},night_piste:{name:"Night Piste",short:"Night Piste",badge:"2.5 km · Floodlit",description:"Floodlights and warm chalet windows along the piste."},north_timber:{name:"North Timber −34°",short:"Forest −34°",badge:"2.5 km · Forest",description:"Tight glades, wind-polished ice and diamond dust."},backcountry_endless:{name:"Backcountry",short:"Backcountry ∞",badge:"∞ · Freeride",description:"An endless run through forests, couloirs and powder bowls."}},ru:{alpenglow_ridge:{name:"Закатный хребет",short:"Хребет",badge:"2,5 км · Хребет",description:"Скоростные повороты, деревянные трамплины и широкий финиш."},night_piste:{name:"Ночная трасса",short:"Ночная трасса",badge:"2,5 км · Фонари",description:"Трасса с прожекторами и тёплым светом шале."},north_timber:{name:"Северный лес −34°",short:"Лес −34°",badge:"2,5 км · Лес",description:"Узкие просеки, выдутый ветром лёд и алмазная пыль."},backcountry_endless:{name:"Бэккантри",short:"Бэккантри ∞",badge:"∞ · Фрирайд",description:"Бесконечный спуск через лес, кулуары и снежные чаши."}}},Je=["performance","high","ultra"],$t=[{key:"headlamp",id:"headlamp",label:"lamp",min:0,max:200,step:5},{key:"visorSnow",id:"visor-snow",label:"visor",min:0,max:200,step:1},{key:"volume",id:"vol",label:"volume",min:0,max:100,step:1},{key:"focalMm",id:"focal",label:"focal",min:15,max:20,step:.5},{key:"distortion",id:"dist",label:"distortion",min:0,max:100,step:1},{key:"bloom",id:"bloom",label:"bloom",min:0,max:100,step:1},{key:"filmGrain",id:"grain",label:"grain",min:0,max:100,step:1},{key:"touchSensitivity",id:"sens",label:"sensitivity",min:60,max:160,step:5}],qt=[{key:"gogglesEnabled",id:"goggles",label:"goggles"},{key:"drsEnabled",id:"drs",label:"drs"},{key:"showPerfStats",id:"perf",label:"fps"}];function Lt(u){const t=Math.floor(Math.max(0,u)*100),s=String(Math.floor(t/6e3)).padStart(2,"0"),e=String(Math.floor(t/100)%60).padStart(2,"0");return`${s}:${e}.${String(t%100).padStart(2,"0")}`}function zt(u){return`aria-pressed="${u}"`}function Nt(u,t){u.classList.toggle("hidden",!t),u.hidden=!t}class ts{constructor(t,s,e,i,o,a){this.root=t,this.settings=s,this.selectedTrack=e,this.isTouch=i,this.trackBestTimes=o,this.callbacks=a,this.root.classList.toggle("touch-mode",i),this.render(),this.root.addEventListener("click",this.onClick),this.root.addEventListener("input",this.onInput)}state="menu";bestTime=null;result;fps=60;alertTimeout=0;gestureTimeout=0;gestureHintShownOnce=!1;layer;menuOverlay;pauseOverlay;resultOverlay;trackTag;trackDescription;trackBest;timer;split;distance;progressTrack;progressFill;speed;surface;fpsEl;weatherChip;alert;alertCombo;gestureHint;lastTimer="";lastSpeed=-1;lastDistance=-1;lastSurface="";get lang(){return this.settings.language}get t(){return Ze[this.lang]}el(t){return this.root.querySelector(`#${t}`)}languageButtons(t){return`<div class="language-switch" role="group" aria-label="${this.t.language}">
      <button type="button" id="${t}-lang-en" data-language="en" lang="en" aria-label="English" ${zt(this.lang==="en")}>EN</button>
      <button type="button" id="${t}-lang-ru" data-language="ru" lang="ru" aria-label="Русский" ${zt(this.lang==="ru")}>RU</button>
    </div>`}segments(t,s,e,i,o){return`<div class="seg-group">
      <div class="seg-label" aria-hidden="true">${s}</div>
      <div class="seg-row" data-group="${t}" role="group" aria-label="${s}">
        ${e.map(a=>`<button type="button" class="seg-btn" data-${t}="${a}" ${zt(a===o)}>${i[a]}</button>`).join("")}
      </div>
    </div>`}conditions(){return`<div class="conditions">
      ${this.segments("time",this.t.light,Et,Qe[this.lang],this.settings.timeOfDay)}
      ${this.segments("weather",this.t.weather,Bt,ne[this.lang],this.settings.weather)}
    </div>`}trackCards(){return`<div class="track-list" role="group" aria-label="${this.t.tracks}">${Gt.map((t,s)=>{const e=Dt[this.lang][t];return`<button type="button" class="track-card" data-track="${t}" ${zt(t===this.selectedTrack)}>
        <span class="track-index tabular" aria-hidden="true">0${s+1}</span>
        <span class="track-name">${e.name}</span>
        <span class="track-badge">${e.badge} · ${dt[t].difficulty}/5</span>
      </button>`}).join("")}</div>`}settingsPanel(t){const s=$t.filter(({key:e})=>this.isTouch||e!=="touchSensitivity").map(e=>{const i=`${t==="menu"?"menu-":""}slider-${e.id}`,o=e.key==="focalMm"?this.settings[e.key]:Math.round(this.settings[e.key]*100);return`<div class="setting-row ${e.key==="headlamp"?"setting-headlamp":""}">
        <div class="setting-head">
          <label for="${i}">${this.t[e.label]}</label>
          <output class="setting-val tabular" data-value="${e.key}">${this.sliderText(e.key,o)}</output>
        </div>
        <input id="${i}" type="range" min="${e.min}" max="${e.max}" step="${e.step}" value="${o}" data-slider="${e.key}"${e.key==="headlamp"?` aria-describedby="${t}-lamp-hint"`:""}>
        ${e.key==="headlamp"?`<small class="setting-hint" id="${t}-lamp-hint">${this.t.lampHint}</small>`:""}
      </div>`});return`<div class="settings-content">
      ${this.segments("quality",this.t.quality,Je,je[this.lang],this.settings.quality)}
      <div class="optics-grid">${s.join("")}</div>
      <div class="toggles-stack">${qt.map(({id:e,key:i,label:o})=>`<button type="button" class="toggle-row" id="${t==="menu"?"menu-":""}row-${e}" role="switch" aria-checked="${this.settings[i]}" data-toggle="${i}">
        <span>${this.t[o]}</span><span class="toggle-switch" aria-hidden="true"></span>
      </button>`).join("")}</div>
    </div>`}sliderText(t,s){if(t!=="focalMm")return`${s}%`;const e=s.toFixed(1);return`${this.lang==="ru"?e.replace(".",","):e} ${this.t.mm}`}controls(){const t=this.t;return this.isTouch?`<span><kbd>↔</kbd> ${t.swipe}</span><span><kbd>↑</kbd> ${t.hold}</span><span><kbd>↓</kbd> ${t.stop}</span>`:`<span><kbd>A</kbd><kbd>D</kbd> ${t.carve}</span><span><kbd>W</kbd> ${t.tuck}</span><span><kbd>S</kbd> ${t.stop}</span><span><kbd>Space</kbd> ${t.jump}</span><span><kbd>R</kbd> ${t.restart}</span>`}render(){const t=this.t,s=Object.fromEntries(Gt.map(e=>[e,Dt[this.lang][e].short]));document.documentElement.lang=this.lang,this.root.innerHTML=`
      <div class="hud-layer" id="hud-layer">
        <div class="hud-top">
          <div class="hud-timing">
            <div class="hud-track-tag" id="hud-track-tag"></div>
            <div class="hud-timer-row">
              <div class="hud-timer tabular" id="hud-timer">00:00.00</div>
              <div class="hud-split tabular" id="hud-split" hidden></div>
            </div>
            <div class="hud-dist-row tabular" id="hud-dist"></div>
            <div class="hud-progress-track" id="hud-progress-track"><div class="hud-progress-fill" id="hud-progress-fill"></div></div>
          </div>
          <div class="hud-perf tabular" id="hud-perf"></div>
          <div class="hud-controls-top ui-interactive">
            <button class="hud-chip-btn hud-desktop-only" id="btn-hud-weather" type="button" data-action="weather">
              <span id="hud-weather-label"></span><span class="hud-chip-key">L</span>
            </button>
            <button class="hud-chip-btn hud-desktop-only" id="btn-hud-pause-desktop" type="button" data-action="pause">
              ${t.pauseButton}<span class="hud-chip-key">Esc</span>
            </button>
            <button class="hud-pause-icon hud-mobile-only" id="btn-hud-pause-mobile" type="button" data-action="pause" aria-label="${t.pauseButton}">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="3" y="3" width="3.5" height="10" rx="1"/><rect x="9.5" y="3" width="3.5" height="10" rx="1"/></svg>
            </button>
          </div>
        </div>
        <div class="hud-alert" id="hud-alert">
          <span class="hud-alert-title">${t.boost}</span><span class="hud-alert-combo tabular" id="hud-alert-combo"></span>
        </div>
        <div class="gesture-hint hidden" id="touch-gesture-hint">
          <div class="gesture-hint-row"><span>↔</span> ${t.swipe}</div>
          <div class="gesture-hint-row"><span>↑</span> ${t.hold} · <span>↓</span> ${t.stop}</div>
          <div class="gesture-hint-row">${t.flick}</div>
        </div>
        <div class="hud-bottom">
          <div class="hud-speed-block">
            <div class="hud-speed-row"><div class="hud-speed-val tabular" id="hud-speed">0</div><div class="hud-speed-unit">${t.kmh}</div></div>
            <div class="hud-surface-tag" id="hud-surface">${t.velvet}</div>
          </div>
          <div class="hud-hints hud-desktop-only">${this.controls()}</div>
        </div>
      </div>

      <div class="overlay-backdrop" id="overlay-menu">
        <section class="panel panel-menu ui-interactive" aria-labelledby="menu-heading">
          <header class="panel-header">
            <svg class="piste-mark" width="34" height="25" viewBox="0 0 34 25" fill="none" aria-hidden="true">
              <path d="M1 22 12 3l8 14 4-7 8 12H1Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>
              <path d="m8.5 9 3.5 2.5L15.5 9" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>
            </svg>
            ${this.languageButtons("menu")}
            <h1 id="menu-heading">Alpine Ski <span>−34°</span></h1>
          </header>
          <div class="panel-scroll">
            <div class="seg-label" aria-hidden="true">${t.tracks}</div>
            ${this.trackCards()}
            <div class="track-preview"><p id="track-description"></p><span class="track-pb tabular" id="track-pb"></span></div>
            ${this.conditions()}
            <details class="settings-disclosure" id="menu-settings">
              <summary id="menu-settings-toggle">${t.settings}</summary>
              ${this.settingsPanel("menu")}
            </details>
          </div>
          <footer class="panel-footer">
            <button type="button" class="btn-primary start-btn" id="btn-start" data-action="start"><span>${t.start}</span><span aria-hidden="true">↘</span></button>
            <div class="controls-summary">${this.controls()}</div>
          </footer>
        </section>
      </div>

      <div class="overlay-backdrop" id="overlay-pause">
        <section class="panel panel-pause ui-interactive" aria-labelledby="pause-heading">
          <header class="panel-header">
            <h2 id="pause-heading">${t.pause}</h2>${this.languageButtons("pause")}
          </header>
          <div class="panel-scroll">
            ${this.conditions()}
            ${this.settingsPanel("pause")}
            ${this.segments("pause-track",t.changeTrack,Gt,s,this.selectedTrack)}
          </div>
          <footer class="panel-footer action-row">
            <button type="button" class="btn-primary" id="btn-resume" data-action="resume">${t.resume}</button>
            <button type="button" class="btn-secondary" id="btn-pause-restart" data-action="restart">${t.restart}</button>
            <button type="button" class="btn-secondary" id="btn-pause-menu" data-action="menu">${t.menu}</button>
          </footer>
        </section>
      </div>

      <div class="overlay-backdrop" id="overlay-result">
        <section class="panel panel-result ui-interactive" aria-labelledby="result-heading">
          <header class="panel-header">
            <h2 id="result-heading">${t.finish}</h2>${this.languageButtons("result")}
          </header>
          <div class="panel-scroll">
            <p class="result-track" id="result-track"></p>
            <div class="stats-grid" id="result-stats"></div>
            <p class="result-note" id="result-sub"></p>
          </div>
          <footer class="panel-footer action-row">
            <button type="button" class="btn-primary" id="btn-result-restart" data-action="restart">${t.newRun}</button>
            <button type="button" class="btn-secondary" id="btn-result-menu" data-action="menu">${t.menu}</button>
          </footer>
        </section>
      </div>`,this.layer=this.el("hud-layer"),this.menuOverlay=this.el("overlay-menu"),this.pauseOverlay=this.el("overlay-pause"),this.resultOverlay=this.el("overlay-result"),this.trackTag=this.el("hud-track-tag"),this.trackDescription=this.el("track-description"),this.trackBest=this.el("track-pb"),this.timer=this.el("hud-timer"),this.split=this.el("hud-split"),this.distance=this.el("hud-dist"),this.progressTrack=this.el("hud-progress-track"),this.progressFill=this.el("hud-progress-fill"),this.speed=this.el("hud-speed"),this.surface=this.el("hud-surface"),this.fpsEl=this.el("hud-perf"),this.weatherChip=this.el("hud-weather-label"),this.alert=this.el("hud-alert"),this.alertCombo=this.el("hud-alert-combo"),this.gestureHint=this.el("touch-gesture-hint"),this.lastTimer="",this.lastSpeed=this.lastDistance=-1,this.lastSurface="",this.syncTrackUI(this.selectedTrack),this.syncWeatherUI(this.settings.weather),this.updatePerfStats(this.fps,this.settings.showPerfStats),this.showState()}onClick=t=>{const s=t.target?.closest("button");if(!s)return;const e=s.dataset;if(e.language)e.language!==this.lang&&this.callbacks.onSettingsChange({language:e.language});else if(e.track)this.callbacks.onSelectTrack(e.track);else if(e.pauseTrack)this.callbacks.onStartRun(e.pauseTrack);else if(e.time)this.callbacks.onSelectTime(e.time);else if(e.weather)this.callbacks.onSelectWeather(e.weather);else if(e.quality)this.callbacks.onSettingsChange({quality:e.quality});else if(e.toggle){const i=qt.find(o=>o.key===e.toggle)?.key;i&&this.callbacks.onSettingsChange({[i]:!this.settings[i]})}else switch(e.action){case"start":this.callbacks.onStartRun(this.selectedTrack);break;case"resume":this.callbacks.onResume();break;case"restart":this.callbacks.onRestart();break;case"menu":this.callbacks.onReturnToMenu();break;case"pause":this.callbacks.onTogglePause();break;case"weather":this.callbacks.onCycleWeather();break}};onInput=t=>{if(!(t.target instanceof HTMLInputElement))return;const s=$t.find(i=>i.key===t.target.dataset.slider)?.key;if(!s)return;const e=t.target.valueAsNumber;this.callbacks.onSettingsChange({[s]:s==="focalMm"?e:e/100})};syncPressed(t,s){this.root.querySelectorAll(`[data-${t}]`).forEach(e=>{e.setAttribute("aria-pressed",String(e.getAttribute(`data-${t}`)===s))})}syncSettings(t){t.quality!==void 0&&this.syncPressed("quality",t.quality);for(const{key:s}of qt)t[s]!==void 0&&this.root.querySelectorAll(`[data-toggle="${s}"]`).forEach(e=>{e.setAttribute("aria-checked",String(this.settings[s]))});for(const{key:s}of $t){if(t[s]===void 0)continue;const e=s==="focalMm"?this.settings[s]:Math.round(this.settings[s]*100);this.root.querySelectorAll(`[data-slider="${s}"]`).forEach(i=>{i.valueAsNumber!==e&&(i.value=String(e))}),this.root.querySelectorAll(`[data-value="${s}"]`).forEach(i=>{i.value=this.sliderText(s,e)})}}syncLanguage(){const t=document.activeElement?.id,s=this.el("menu-settings").open,e=[...this.root.querySelectorAll(".panel-scroll")].map(i=>i.scrollTop);this.render(),this.el("menu-settings").open=s,this.root.querySelectorAll(".panel-scroll").forEach((i,o)=>{i.scrollTop=e[o]}),t&&document.getElementById(t)?.focus({preventScroll:!0})}syncTrackUI(t){this.selectedTrack=t;const s=Dt[this.lang][t];this.trackTag.textContent=s.name,this.trackDescription.textContent=s.description,this.progressTrack.hidden=dt[t].mode!=="sprint",this.lastDistance=-1,this.syncPressed("track",t),this.syncPressed("pause-track",t),this.updateTrackBest()}updateTrackBest(){const t=this.trackBestTimes[this.selectedTrack];this.trackBest.hidden=dt[this.selectedTrack].mode!=="sprint",this.trackBest.classList.toggle("muted",t===null),this.trackBest.textContent=t===null?this.t.noRecord:`${Lt(t)} · ${this.t.ghost}`}syncTrackBestTimes(t){this.trackBestTimes=t,this.updateTrackBest()}syncWeatherUI(t){this.weatherChip.textContent=ne[this.lang][t],this.syncPressed("weather",t)}syncTimeUI(t){this.syncPressed("time",t)}showFirstRunGestureHint(){!this.isTouch||this.gestureHintShownOnce||(this.gestureHintShownOnce=!0,this.gestureHint.classList.remove("hidden"),this.gestureTimeout=window.setTimeout(()=>this.dismissGestureHint(),3200))}dismissGestureHint(){this.gestureHint.classList.add("hidden"),window.clearTimeout(this.gestureTimeout)}updatePerfStats(t,s){if(this.fps=t,this.fpsEl.hidden=!s,s){const e=`${t} FPS`;this.fpsEl.textContent!==e&&(this.fpsEl.textContent=e)}}setState(t,s,e,i){this.state=t,this.bestTime=e,this.result=i,s!==this.selectedTrack&&this.syncTrackUI(s),this.alert.classList.remove("visible"),this.showState(),t==="paused"&&this.el("btn-resume").focus({preventScroll:!0}),(t==="crashed"||t==="finished")&&this.el("btn-result-restart").focus({preventScroll:!0})}showState(){Nt(this.layer,this.state==="playing"),Nt(this.menuOverlay,this.state==="menu"),Nt(this.pauseOverlay,this.state==="paused");const t=this.state==="finished"||this.state==="crashed";Nt(this.resultOverlay,t),t&&this.result&&this.renderResult(this.result)}renderResult(t){const s=this.t,e=t.telemetry;this.el("result-heading").textContent=t.crashed?s.crash:t.newRecord?s.record:s.finish,this.el("result-track").textContent=Dt[this.lang][this.selectedTrack].name,this.el("result-sub").textContent=t.newRecord?s.ghostSaved:t.mode==="sprint"&&this.bestTime!==null?`${s.bestTime}: ${Lt(this.bestTime)}`:t.crashed?"":s.sprintComplete;const i=[[s.time,Lt(e.elapsedSec)],[s.distance,`${Math.round(e.distanceM)} ${s.metres}`],[s.topSpeed,`${Math.round(e.maxSpeedKmh)} ${s.kmh}`],[s.nearMiss,e.nearMissTotal]];this.el("result-stats").innerHTML=i.map(([o,a])=>`<div class="stat-item"><span class="stat-label">${o}</span><span class="stat-value tabular">${a}</span></div>`).join("")}showNearMiss(t){this.alertCombo.textContent=`×${t}`,this.alert.classList.add("visible"),window.clearTimeout(this.alertTimeout),this.alertTimeout=window.setTimeout(()=>this.alert.classList.remove("visible"),1150)}updateTelemetry(t,s){const e=this.t,i=Lt(t.elapsedSec);i!==this.lastTimer&&(this.timer.textContent=this.lastTimer=i);const o=s==="sprint"?t.ghostDeltaSec:null;if(this.split.hidden=o===null,o!==null){const c=o<=0;this.split.textContent=`${c?"−":"+"}${Math.abs(o).toFixed(2)} ${e.seconds}`,this.split.classList.toggle("ahead",c),this.split.classList.toggle("behind",!c)}const a=Math.round(t.distanceM);a!==this.lastDistance&&(this.distance.textContent=s==="sprint"?`${a} / ${t.targetDistanceM} ${e.metres}`:`${a} ${e.metres}`,s==="sprint"&&(this.progressFill.style.transform=`scaleX(${Math.min(1,a/t.targetDistanceM)})`),this.lastDistance=a);const n=Math.round(t.speedKmh);n!==this.lastSpeed&&(this.speed.textContent=String(n),this.speed.classList.toggle("fast",t.speedKmh>=105),this.lastSpeed=n);const r=t.isAirborne?"airborne":t.brakeIntensity>.32?"braking":t.iceFactor>.35?"ice":t.groomFactor>.55?"velvet":"powder";r!==this.lastSurface&&(this.surface.textContent=e[r],this.surface.classList.toggle("ice",r==="ice"),this.lastSurface=r)}dispose(){this.root.removeEventListener("click",this.onClick),this.root.removeEventListener("input",this.onInput),window.clearTimeout(this.alertTimeout),window.clearTimeout(this.gestureTimeout)}}const Yt={alpenglow:{id:"alpenglow",label:"ALPENGLOW",sunDir:new _(-.54,.145,-.83).normalize(),sunColor:new P().setRGB(1.62,1.04,.68),skyShadowColor:new P().setRGB(.095,.215,.48),sssColor:new P().setRGB(.96,.44,.34),fogColor:new P().setRGB(.28,.38,.62),sunMieColor:new P().setRGB(1.78,.84,.48),skyZenithColor:new P().setRGB(.032,.095,.28),skyHorizonColor:new P().setRGB(.48,.4,.56),fogDensity:.0024,heightFalloff:.013,mieStrength:.94,headlampFactor:0,starIntensity:0,diamondDustFactor:.32,gradeTint:new P().setRGB(1.03,.99,.97),bloomStrength:.48,bloomThreshold:1.16,exposure:1.02},frost34:{id:"frost34",label:"FROST −34°",sunDir:new _(.42,.175,-.89).normalize(),sunColor:new P().setRGB(1.04,1.18,1.34),skyShadowColor:new P().setRGB(.095,.195,.34),sssColor:new P().setRGB(.36,.64,.86),fogColor:new P().setRGB(.34,.44,.56),sunMieColor:new P().setRGB(.92,1.04,1.18),skyZenithColor:new P().setRGB(.11,.19,.31),skyHorizonColor:new P().setRGB(.41,.5,.6),fogDensity:.0068,heightFalloff:.01,mieStrength:.72,headlampFactor:0,starIntensity:0,diamondDustFactor:1,gradeTint:new P().setRGB(.88,.97,1.09),bloomStrength:.46,bloomThreshold:1.16,exposure:1},evening:{id:"evening",label:"BLUE HOUR",sunDir:new _(.38,.048,-.92).normalize(),sunColor:new P().setRGB(.64,.31,.28),skyShadowColor:new P().setRGB(.052,.089,.245),sssColor:new P().setRGB(.38,.19,.38),fogColor:new P().setRGB(.144,.159,.32),sunMieColor:new P().setRGB(1.15,.38,.19),skyZenithColor:new P().setRGB(.009,.018,.09),skyHorizonColor:new P().setRGB(.32,.155,.295),fogDensity:.0036,heightFalloff:.012,mieStrength:.58,headlampFactor:.28,starIntensity:.45,diamondDustFactor:.46,gradeTint:new P().setRGB(1.01,.98,1.06),bloomStrength:.45,bloomThreshold:1.08,exposure:1},night:{id:"night",label:"NIGHT",sunDir:new _(-.34,.52,-.78).normalize(),sunColor:new P().setRGB(.03,.056,.125),skyShadowColor:new P().setRGB(.0038,.0088,.024),sssColor:new P().setRGB(.015,.036,.088),fogColor:new P().setRGB(.0052,.011,.028),sunMieColor:new P().setRGB(.028,.058,.13),skyZenithColor:new P().setRGB(.0014,.0036,.012),skyHorizonColor:new P().setRGB(.0085,.018,.044),fogDensity:.0048,heightFalloff:.013,mieStrength:.38,headlampFactor:1,starIntensity:1,diamondDustFactor:.65,gradeTint:new P().setRGB(.93,.98,1.07),bloomStrength:.54,bloomThreshold:1.08,exposure:1.04}};class es{uniforms;skyMesh;dirLight;hemiLight;dynamicLampLights=[];currentPresetId="alpenglow";currentGradeTint=new P(1,1,1);currentBloomStrength=.48;currentBloomThreshold=1.16;currentExposure=1.02;currentNightFactor=0;weather="clear";skyMat;skyZenithUniform=new P;skyHorizonUniform=new P;starIntensity=0;constructor(){const t=Yt.alpenglow,s=[];for(let i=0;i<Wt;i++)s.push(new yt(0,-9999,0,0));this.uniforms={uTime:{value:0},uSunDir:{value:t.sunDir.clone()},uSunColor:{value:t.sunColor.clone()},uSkyShadowColor:{value:t.skyShadowColor.clone()},uSssColor:{value:t.sssColor.clone()},uFogColor:{value:t.fogColor.clone()},uSunMieColor:{value:t.sunMieColor.clone()},uFogDensity:{value:t.fogDensity},uHeightFalloff:{value:t.heightFalloff},uMieStrength:{value:t.mieStrength},uHeadlampPos:{value:new _},uHeadlampDir:{value:new _(0,-.2,-1)},uHeadlampIntensity:{value:0},uDiamondDust:{value:t.diamondDustFactor},uStorm:{value:0},uLampPos:{value:s},uLampCount:{value:0}},this.skyZenithUniform.copy(t.skyZenithColor),this.skyHorizonUniform.copy(t.skyHorizonColor),this.currentGradeTint.copy(t.gradeTint),this.dirLight=new Le(16768184,2.2),this.hemiLight=new ze(4946114,2110036,.95);for(let i=0;i<3;i++){const o=new Ne(16763786,0,42,1.5);this.dynamicLampLights.push(o)}const e=new Mt(1550,40,24);this.skyMat=new U({side:Me,depthWrite:!1,uniforms:{uSunDir:this.uniforms.uSunDir,uZenithColor:{value:this.skyZenithUniform},uHorizonColor:{value:this.skyHorizonUniform},uFogColor:this.uniforms.uFogColor,uStorm:this.uniforms.uStorm,uSunMieColor:this.uniforms.uSunMieColor,uMieStrength:this.uniforms.uMieStrength,uStarIntensity:{value:0},uNightFactor:{value:0},uTime:this.uniforms.uTime},vertexShader:`
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        uniform vec3 uSunDir;
        uniform vec3 uZenithColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uFogColor;
        uniform float uStorm;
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

          float horizonPow = pow(1.0 - h, 2.85 + 3.8 * uNightFactor);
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

          if (uNightFactor > 0.38) {
            float nightMask = smoothstep(0.38, 0.96, uNightFactor);
            float moonDisc = smoothstep(0.9991, 0.99965, sunCos);
            float moonGlow = pow(sunCos, 64.0) * 0.28;
            sky += vec3(0.55, 0.68, 0.95) * (moonDisc * 0.82 + moonGlow) * nightMask;

            // Layered aurora curtains with slow motion, vertical folds and a cool violet edge.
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
              float starBright = (1.0 - smoothstep(0.08, 0.36, d)) * twinkle * smoothstep(0.04, 0.28, dir.y);
              vec3 starHue = mix(vec3(0.75, 0.86, 1.0), vec3(1.0, 0.92, 0.82), fract(rnd * 37.0));
              sky += starHue * starBright * 0.92 * uStarIntensity;
            }
          }

          gl_FragColor = vec4(mix(sky, uFogColor, min(0.97, uStorm * 1.28)), 1.0);
        }
      `}),this.skyMesh=new z(e,this.skyMat),this.skyMesh.frustumCulled=!1,this.skyMesh.renderOrder=100}addToScene(t){t.add(this.skyMesh),t.add(this.dirLight),t.add(this.dirLight.target),t.add(this.hemiLight);for(let s=0;s<this.dynamicLampLights.length;s++)t.add(this.dynamicLampLights[s])}setPreset(t,s=!1){if(this.currentPresetId=t,s){const e=Yt[t];this.uniforms.uSunDir.value.copy(e.sunDir),this.uniforms.uSunColor.value.copy(e.sunColor),this.uniforms.uSkyShadowColor.value.copy(e.skyShadowColor),this.uniforms.uSssColor.value.copy(e.sssColor),this.uniforms.uFogColor.value.copy(e.fogColor),this.uniforms.uSunMieColor.value.copy(e.sunMieColor),this.uniforms.uFogDensity.value=e.fogDensity,this.uniforms.uHeightFalloff.value=e.heightFalloff,this.uniforms.uMieStrength.value=e.mieStrength,this.uniforms.uDiamondDust.value=e.diamondDustFactor,this.skyZenithUniform.copy(e.skyZenithColor),this.skyHorizonUniform.copy(e.skyHorizonColor),this.currentGradeTint.copy(e.gradeTint),this.currentBloomStrength=e.bloomStrength,this.currentBloomThreshold=e.bloomThreshold,this.currentExposure=e.exposure,this.currentNightFactor=e.headlampFactor,this.starIntensity=e.starIntensity,this.skyMat.uniforms.uStarIntensity.value=this.starIntensity,this.skyMat.uniforms.uNightFactor.value=this.currentNightFactor}}cyclePreset(){const t=Et.indexOf(this.currentPresetId),s=Et[(t+1)%Et.length];return this.setPreset(s,!1),s}update(t,s,e,i){const o=Yt[this.currentPresetId],a=k(t*4.5,0,1),n=this.weather==="blizzard"?.79+.15*Math.sin(s*1.8)+.06*Math.sin(s*4.7):0,r=this.uniforms.uStorm.value+=(n-this.uniforms.uStorm.value)*a,c=this.weather==="heavy_snow"?.005:this.weather==="snowfall"?.0015:0;this.uniforms.uTime.value=s,this.uniforms.uSunDir.value.lerp(o.sunDir,a).normalize(),this.uniforms.uSunColor.value.lerp(o.sunColor,a),this.uniforms.uSkyShadowColor.value.lerp(o.skyShadowColor,a),this.uniforms.uSssColor.value.lerp(o.sssColor,a),this.uniforms.uFogColor.value.lerp(o.fogColor,a),this.uniforms.uSunMieColor.value.lerp(o.sunMieColor,a);const h=o.fogDensity+c+r*.034;this.uniforms.uFogDensity.value+=(h-this.uniforms.uFogDensity.value)*a,this.uniforms.uHeightFalloff.value+=(o.heightFalloff-this.uniforms.uHeightFalloff.value)*a,this.uniforms.uMieStrength.value+=(o.mieStrength*(1-.9*r)-this.uniforms.uMieStrength.value)*a,this.uniforms.uDiamondDust.value+=(o.diamondDustFactor-this.uniforms.uDiamondDust.value)*a,this.skyZenithUniform.lerp(o.skyZenithColor,a),this.skyHorizonUniform.lerp(o.skyHorizonColor,a),this.currentGradeTint.lerp(o.gradeTint,a),this.currentBloomStrength+=(o.bloomStrength-this.currentBloomStrength)*a,this.currentBloomThreshold+=(o.bloomThreshold-this.currentBloomThreshold)*a,this.currentExposure+=(o.exposure-this.currentExposure)*a,this.currentNightFactor+=(o.headlampFactor-this.currentNightFactor)*a,this.starIntensity+=(o.starIntensity-this.starIntensity)*a,this.skyMat.uniforms.uStarIntensity.value=this.starIntensity,this.skyMat.uniforms.uNightFactor.value=this.currentNightFactor;const l=e.camera.position,d=i?i.fillNearestStreetLamps(l.z,this.uniforms.uLampPos.value):0;this.uniforms.uLampCount.value=d,this.uniforms.uHeadlampPos.value.copy(e.headlampPos),this.uniforms.uHeadlampDir.value.copy(e.headlampDir),this.uniforms.uHeadlampIntensity.value=e.headlampIntensity;const m=this.uniforms.uLampPos.value;if(d>0){let p=0,w=1/0;for(let f=0;f<d;f++){const g=Math.abs(m[f].z-l.z);g<w&&(w=g,p=f)}const S=Math.max(0,Math.min(p-1,d-3));for(let f=0;f<this.dynamicLampLights.length;f++){const g=S+f,v=this.dynamicLampLights[f];g<d&&m[g].w>.01?(v.position.set(m[g].x,m[g].y,m[g].z),v.intensity=185*m[g].w):v.intensity=0}}else for(let p=0;p<this.dynamicLampLights.length;p++)this.dynamicLampLights[p].intensity=0;this.skyMesh.position.copy(l),this.dirLight.position.copy(l).addScaledVector(this.uniforms.uSunDir.value,60),this.dirLight.target.position.copy(l),this.dirLight.target.updateMatrixWorld(),this.dirLight.color.setRGB(k(this.uniforms.uSunColor.value.r*.62,0,1.4),k(this.uniforms.uSunColor.value.g*.62,0,1.4),k(this.uniforms.uSunColor.value.b*.62,0,1.4)),this.dirLight.intensity=2.1*(1-this.currentNightFactor*.9),this.hemiLight.color.copy(this.skyHorizonUniform),this.hemiLight.groundColor.copy(this.uniforms.uSkyShadowColor.value),this.hemiLight.intensity=.95*(1-this.currentNightFactor*.88)}dispose(){this.skyMesh.geometry.dispose(),this.skyMat.dispose()}}function ss(u){return new U({uniforms:{uTime:u.uTime,uSunDir:u.uSunDir,uSunColor:u.uSunColor,uSkyShadowColor:u.uSkyShadowColor,uSssColor:u.uSssColor,uFogColor:u.uFogColor,uSunMieColor:u.uSunMieColor,uFogDensity:u.uFogDensity,uHeightFalloff:u.uHeightFalloff,uMieStrength:u.uMieStrength,uHeadlampPos:u.uHeadlampPos,uHeadlampDir:u.uHeadlampDir,uHeadlampIntensity:u.uHeadlampIntensity,uLampPos:u.uLampPos,uLampCount:u.uLampCount},vertexShader:`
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
      ${ut}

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
    `})}function is(u){return new U({uniforms:{uSunDir:u.uSunDir,uSunColor:u.uSunColor,uSkyShadowColor:u.uSkyShadowColor,uFogColor:u.uFogColor,uSunMieColor:u.uSunMieColor,uFogDensity:u.uFogDensity,uHeightFalloff:u.uHeightFalloff,uMieStrength:u.uMieStrength,uHeadlampPos:u.uHeadlampPos,uHeadlampDir:u.uHeadlampDir,uHeadlampIntensity:u.uHeadlampIntensity,uLampPos:u.uLampPos,uLampCount:u.uLampCount},vertexShader:`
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
      ${ut}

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
    `})}function os(u){return new U({transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-4,polygonOffsetUnits:-4,uniforms:{uSkyShadowColor:u.uSkyShadowColor,uFogDensity:u.uFogDensity},vertexShader:`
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
    `})}function bt(u,t={}){const s=t.baseColor??new P(16777215);return new U({vertexColors:t.vertexColors??!1,defines:{...t.useEmissiveAttr?{USE_EMISSIVE_ATTR:1}:{}},uniforms:{uBaseColor:{value:s},uSnowTop:{value:t.snowTop??.35},uEmissive:{value:t.emissive??0},uSunDir:u.uSunDir,uSunColor:u.uSunColor,uSkyShadowColor:u.uSkyShadowColor,uFogColor:u.uFogColor,uSunMieColor:u.uSunMieColor,uFogDensity:u.uFogDensity,uHeightFalloff:u.uHeightFalloff,uMieStrength:u.uMieStrength,uHeadlampPos:u.uHeadlampPos,uHeadlampDir:u.uHeadlampDir,uHeadlampIntensity:u.uHeadlampIntensity,uLampPos:u.uLampPos,uLampCount:u.uLampCount},vertexShader:`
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
          // Cofactor columns give the inverse-transpose direction, including ramp shear.
          mat3 m = mat3(modelMatrix * instanceMatrix);
          mat3 cofactors = mat3(cross(m[1], m[2]), cross(m[2], m[0]), cross(m[0], m[1]));
          vWorldNormal = normalize(cofactors * normal);
        #else
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
        #endif
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,fragmentShader:`
      ${ut}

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
    `})}function as(u){return new U({transparent:!0,depthWrite:!1,blending:Ot,side:we,uniforms:{uTime:u.uTime,uFogDensity:u.uFogDensity},vertexShader:`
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
    `})}function rs(u){return new U({uniforms:{uSunDir:u.uSunDir,uSunColor:u.uSunColor,uSkyShadowColor:u.uSkyShadowColor,uSssColor:u.uSssColor,uFogColor:u.uFogColor,uSunMieColor:u.uSunMieColor,uFogDensity:u.uFogDensity,uMieStrength:u.uMieStrength},vertexShader:`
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

      ${ut}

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
    `})}const Rt=110,Tt=34;function Ht(u){return u*u*(1.15-.15*u)}class ns{config;seed;phase1=0;phase2=0;phase3=0;phase4=0;kickerCache=new Map;constructor(t="alpenglow_ridge"){this.config=dt[t],this.seed=this.config.seed,this.configure(t,this.config.seed)}configure(t,s){this.config=dt[t],this.seed=(s??this.config.seed)>>>0;const e=new At(this.seed);this.phase1=e.range(0,Math.PI*2),this.phase2=e.range(0,Math.PI*2),this.phase3=e.range(0,Math.PI*2),this.phase4=e.range(0,Math.PI*2),this.kickerCache.clear()}getBiomeAt(t){if(!this.config.dynamicBiomes)return"powder_bowl";const s=Math.max(0,-t),e=Math.floor(s/420)%4;return e===0?"timber":e===1?"couloir":e===2?"powder_bowl":"kicker_park"}getCenterX(t){const s=Math.max(0,-t),e=ot(10,140,s),i=this.config.curveAmp,o=Math.sin(s*.0068+this.phase1)*31+Math.sin(s*.0155+this.phase2)*13+Math.sin(s*.0031+this.phase3)*40-(Math.sin(this.phase1)*31+Math.sin(this.phase2)*13+Math.sin(this.phase3)*40),a=(Math.sin(s*this.config.turnFrequency+this.phase4)-Math.sin(this.phase4))*this.config.turnAmplitude;return(o*i+a)*e}getCenterSlope(t){return(this.getCenterX(t-1.5)-this.getCenterX(t+1.5))/(2*1.5)}getCurvature(t){const e=this.getCenterX(t+3),i=this.getCenterX(t);return(this.getCenterX(t-3)-2*i+e)/9}getGroomHalfWidth(t){const s=Math.max(0,-t);let e=this.config.groomBaseWidth+Math.sin(s*.0095+this.phase2)*2.1;if(this.config.dynamicBiomes){const i=this.getBiomeAt(t);i==="timber"?e-=2.2:i==="couloir"?e-=2.6:i==="powder_bowl"&&(e+=3.2)}return this.config.mode==="sprint"&&s>2280&&(e+=ot(2280,2460,s)*6.5),Math.max(8.2,e)}getGroomFactor(t,s){const e=this.getCenterX(s),i=this.getGroomHalfWidth(s),o=Math.abs(t-e);return 1-ot(i*.8,i*1.18,o)}getIceFactor(t,s){const e=this.config.iceAmount;if(e<=.01)return 0;const i=this.getGroomFactor(t,s);if(i<.25)return 0;const o=wt(t*.055,s*.032,this.seed+503),a=wt(t*.14,s*.09,this.seed+719),n=o*.68+a*.32,r=.82-e*.34;return ot(r,r+.16,n)*ot(.25,.75,i)}fillNearestStreetLamps(t,s){if(!this.config.hasStreetLamps){for(let o=0;o<Wt;o++)s[o].set(0,-9999,0,0);return 0}const e=Math.max(0,Math.floor(-t/Tt)-2);let i=0;for(let o=0;o<Wt;o++){const a=e+o,n=-(a*Tt+14),r=a%2===0?-1:1,c=this.getCenterX(n),h=this.getGroomHalfWidth(n),l=c+r*(h+1.45),d=l-r*2.55,p=this.getBaseHeight(l,n)+9.4;s[i].set(d,p,n,1),i++}return i}getKickerForChunk(t){if(t<1)return null;const s=this.kickerCache.get(t);if(s!==void 0)return s;const e=-(t*Rt+55);let i=this.config.kickerChance;this.config.dynamicBiomes&&this.getBiomeAt(e)==="kicker_park"&&(i=.92);const o=new At((this.seed^Math.imul(t+17,2654435761))>>>0);if(o.next()>i)return this.kickerCache.set(t,null),null;const a=-(t*Rt+o.range(32,Rt-26));if(this.config.mode==="sprint"&&Math.abs(a+this.config.targetDistanceM)<95)return this.kickerCache.set(t,null),null;const n=this.getCenterX(a),r=this.getGroomHalfWidth(a),c=o.range(-r*.38,r*.38),h=this.getCenterSlope(a),l={id:t,x:n+c,z:a,length:o.range(16,19.5),width:o.range(8,10.5),height:o.range(1.75,2.35),yaw:Math.atan2(h,-1)};return this.kickerCache.set(t,l),l}getKickerElevation(t,s){const e=-s;if(e<40)return 0;const i=Math.floor(e/Rt);for(let o=i-1;o<=i+1;o++){const a=this.getKickerForChunk(o);if(!a)continue;const n=s-a.z,r=a.length*.5;if(n>r+1.5||n<-r-1)continue;const c=t-a.x,h=a.width*.5;if(Math.abs(c)>h+1.8)continue;const l=k((r-n)/a.length,0,1),d=n<-r?1-ot(0,1,-r-n):1,m=1-ot(h*.85,h+1.5,Math.abs(c));return a.height*Ht(l)*m*d}return 0}getBaseHeight(t,s){const e=-s,i=this.getCenterX(s),o=t-i,a=Math.abs(o),n=this.getGroomHalfWidth(s),r=-this.config.slopeSteepness*e+Math.sin(e*.0082+this.phase1)*4.6,c=Math.sin(e*.026+this.phase2)*2.1+Math.cos(e*.058+this.phase3)*.85,h=this.getCurvature(s),l=k(h*54,-.19,.19)*k(o,-n*1.4,n*1.4),d=ot(n*.7,n*2.4,a)*3.8,m=Math.max(0,a-(n+7.5)),p=m*.24+Math.min(m*m*.0065,38),w=ot(n*.85,n*1.5,a),S=wt(t*.065,s*.065,this.seed+11)-.5,f=wt(t*.16,s*.16,this.seed+29)-.5,g=w*(S*2.4+f*.85),v=ot(n+14,n+55,a)*(wt(t*.025,s*.025,this.seed+71)-.3)*12;return r+c+l+d+p+g+v}getHeight(t,s){return this.getBaseHeight(t,s)+this.getKickerElevation(t,s)}getNormal(t,s,e){const o=this.getHeight(t-.45,s),a=this.getHeight(t+.45,s),n=this.getHeight(t,s+.45),r=this.getHeight(t,s-.45);return e.set(o-a,2*.45,r-n).normalize(),e}getBaseNormal(t,s,e){const o=this.getBaseHeight(t-.6,s),a=this.getBaseHeight(t+.6,s),n=this.getBaseHeight(t,s+.6),r=this.getBaseHeight(t,s-.6);return e.set(o-a,2*.6,r-n).normalize(),e}}class ls{mesh;geometry;cols=64;rows=96;stepZ=3;behindRows=10;posAttr;normAttr;groomAttr;iceAttr;tangentAttr;lateralOffsets;lastAnchorStep=Number.NaN;tmpNormal=new _;constructor(t){const s=this.cols*this.rows,e=new Float32Array(s*3),i=new Float32Array(s*3),o=new Float32Array(s),a=new Float32Array(s),n=new Float32Array(s*2);this.lateralOffsets=new Float32Array(this.cols);for(let l=0;l<this.cols;l++){const d=l/(this.cols-1)*2-1,m=d<0?-1:1,p=Math.abs(d);this.lateralOffsets[l]=m*(p*34+p*p*p*82)}const r=(this.cols-1)*(this.rows-1)*6,c=new Uint32Array(r);let h=0;for(let l=0;l<this.rows-1;l++)for(let d=0;d<this.cols-1;d++){const m=l*this.cols+d,p=m+1,w=(l+1)*this.cols+d,S=w+1;c[h++]=m,c[h++]=p,c[h++]=w,c[h++]=p,c[h++]=S,c[h++]=w}this.geometry=new mt,this.posAttr=new it(e,3),this.normAttr=new it(i,3),this.groomAttr=new it(o,1),this.iceAttr=new it(a,1),this.tangentAttr=new it(n,2),this.posAttr.setUsage(rt),this.normAttr.setUsage(rt),this.groomAttr.setUsage(rt),this.iceAttr.setUsage(rt),this.tangentAttr.setUsage(rt),this.geometry.setAttribute("position",this.posAttr),this.geometry.setAttribute("normal",this.normAttr),this.geometry.setAttribute("aGroom",this.groomAttr),this.geometry.setAttribute("aIce",this.iceAttr),this.geometry.setAttribute("aTrackTangent",this.tangentAttr),this.geometry.setIndex(new it(c,1)),this.mesh=new z(this.geometry,t),this.mesh.frustumCulled=!1}forceRebuild(t,s){this.lastAnchorStep=Number.NaN,this.update(t,s)}update(t,s){const e=Math.floor(-s/this.stepZ);if(e===this.lastAnchorStep)return;const i=e-this.lastAnchorStep;this.lastAnchorStep=e;const o=this.posAttr.array,a=this.normAttr.array,n=this.groomAttr.array,r=this.iceAttr.array,c=this.tangentAttr.array,h=e-this.behindRows;let l=0;if(i>0&&i<this.rows){const m=i*this.cols;o.copyWithin(0,m*3),a.copyWithin(0,m*3),n.copyWithin(0,m),r.copyWithin(0,m),c.copyWithin(0,m*2),l=this.rows-i}let d=l*this.cols;for(let m=l;m<this.rows;m++){const p=-(h+m)*this.stepZ,w=t.getCenterX(p),S=t.getCenterSlope(p),f=1/Math.hypot(S,-1),g=S*f,v=-1*f;for(let y=0;y<this.cols;y++){const M=w+this.lateralOffsets[y],C=t.getBaseHeight(M,p);t.getBaseNormal(M,p,this.tmpNormal);const b=t.getGroomFactor(M,p),N=t.getIceFactor(M,p),F=d*3;o[F]=M,o[F+1]=C,o[F+2]=p,a[F]=this.tmpNormal.x,a[F+1]=this.tmpNormal.y,a[F+2]=this.tmpNormal.z,n[d]=b,r[d]=N;const R=d*2;c[R]=g,c[R+1]=v,d++}}this.posAttr.needsUpdate=!0,this.normAttr.needsUpdate=!0,this.groomAttr.needsUpdate=!0,this.iceAttr.needsUpdate=!0,this.tangentAttr.needsUpdate=!0}dispose(){this.geometry.dispose(),Array.isArray(this.mesh.material)?this.mesh.material.forEach(t=>t.dispose()):this.mesh.material.dispose()}}const tt=48,hs=1,cs=6,le=280,he=360,be=300;class us{constructor(t){this.atmo=t;const s=document.createElement("canvas");s.width=s.height=1024,this.ctx=s.getContext("2d"),this.texture=new ht(s),this.texture.flipY=!1,this.texture.minFilter=q,this.texture.generateMipmaps=!1,this.stamp.width=64,this.stamp.height=128;const e=this.stamp.getContext("2d"),i=e.createImageData(64,128);for(let o=0;o<128;o++){const a=(o+.5)/128,n=.86-.62*a+.07*Math.cos(a*32),r=Math.min(1,a*9,(1-a)*4);for(let c=0;c<64;c++){const h=(c-31.5)/(32*n),l=Math.max(0,1-h*h);i.data[(o*64+c)*4+3]=205*l*l*r}}e.putImageData(i,0,0)}enabled={value:!0};bounds=new yt;texture;count=0;trees=new Float32Array(be*3);ctx;stamp=document.createElement("canvas");lastSun=new _;dirty=!0;clear(){this.count=0,this.dirty=!0}add(t,s,e){const i=this.count++*3;this.trees[i]=t,this.trees[i+1]=s,this.trees[i+2]=e}update(){if(!this.enabled.value)return;const t=this.atmo.uSunDir.value;if(!this.dirty&&this.lastSun.distanceToSquared(t)<25e-6)return;this.lastSun.copy(t),this.dirty=!1;const s=this.ctx;if(s.setTransform(1,0,0,1,0,0),s.clearRect(0,0,1024,1024),this.texture.needsUpdate=!0,!this.count)return;let e=1/0,i=1/0,o=-1/0,a=-1/0;for(let p=0;p<this.count*3;p+=3)e=Math.min(e,this.trees[p]),o=Math.max(o,this.trees[p]),i=Math.min(i,this.trees[p+1]),a=Math.max(a,this.trees[p+1]);const n=Math.max(320,Math.ceil(Math.max(o-e+64,a-i+64)/64)*64),r=1024/n,c=Math.floor((e-32)*r)/r,h=Math.floor((i-32)*r)/r;this.bounds.set(c,h,1/n,1/n);const l=Math.atan2(t.x,-t.z),d=Math.cos(l)*r,m=Math.sin(l)*r;for(let p=0;p<this.count*3;p+=3){const w=this.trees[p+2],S=Math.min(26,w*8.2/Math.max(.3,t.y*2.2));s.setTransform(d,m,-m,d,(this.trees[p]-c)*r,(this.trees[p+1]-h)*r),s.drawImage(this.stamp,-2.2*w,0,4.4*w,S)}}}const ce=120,vt=760,ue=180,de=6,me=12,pe=12,Kt=16,Ce=[-1,1];function _t(u){const t=[],s=[],e=[],i=[],o=[];for(let n=0;n<u.length;n++){const r=u[n],c=r.geo.index?r.geo.toNonIndexed():r.geo;c.attributes.normal||c.computeVertexNormals();const h=c.attributes.position,l=c.attributes.normal,d=c.attributes.uv,m=r.emissive??0;for(let p=0;p<h.count;p++)t.push(h.getX(p),h.getY(p),h.getZ(p)),s.push(l?l.getX(p):0,l?l.getY(p):1,l?l.getZ(p):0),e.push(d?d.getX(p):0,d?d.getY(p):0),i.push(r.r,r.g,r.b),o.push(m);c!==r.geo&&c.dispose(),r.geo.dispose()}const a=new mt;return a.setAttribute("position",new K(t,3)),a.setAttribute("normal",new K(s,3)),a.setAttribute("uv",new K(e,2)),a.setAttribute("color",new K(i,3)),a.setAttribute("aEmissive",new K(o,1)),a}function fe(u){const t=[],s=[],e=[],i=[],o=(v,y,M,C,b)=>{const N=t.length/3;return t.push(v,y,M),s.push(C),e.push(b),N},a=new At(u==="near"?91337:44811),n=u==="near"?6:5,r=[-1.2,3.6,9.2],c=[.29,.16,.045],h=[0,.09,-.04],l=[0,-.06,.05],d=[.34,.45,.68],m=[];for(let v=0;v<r.length;v++){m.push(t.length/3);for(let y=0;y<n;y++){const M=y/n*Math.PI*2;o(h[v]+Math.cos(M)*c[v],r[v],l[v]+Math.sin(M)*c[v],0,d[v])}}for(let v=0;v<r.length-1;v++){const y=m[v],M=m[v+1];for(let C=0;C<n;C++){const b=(C+1)%n;i.push(y+C,y+b,M+b,y+C,M+b,M+C)}}const p=u==="near"?[{y:1.95,count:7,len:2.58,width:.94,droop:1.06,thick:.44,twist:.15},{y:3.3,count:7,len:2.26,width:.85,droop:.92,thick:.4,twist:.62},{y:4.65,count:6,len:1.88,width:.75,droop:.78,thick:.36,twist:1.18},{y:6,count:6,len:1.5,width:.64,droop:.62,thick:.31,twist:1.78},{y:7.25,count:5,len:1.12,width:.52,droop:.46,thick:.26,twist:2.35},{y:8.35,count:5,len:.78,width:.42,droop:.3,thick:.23,twist:2.95},{y:9.2,count:4,len:.5,width:.32,droop:.18,thick:.19,twist:.55}]:[{y:2.25,count:5,len:2.52,width:1.12,droop:1.05,thick:.5,twist:.2},{y:4.55,count:5,len:1.95,width:.92,droop:.82,thick:.42,twist:.9},{y:6.8,count:4,len:1.32,width:.7,droop:.55,thick:.34,twist:1.7},{y:8.65,count:4,len:.74,width:.46,droop:.26,thick:.25,twist:2.5}];for(let v=0;v<p.length;v++){const y=p[v],M=(y.y+1.2)/10.4,C=Math.sin(M*Math.PI)*.08,b=-Math.sin(M*Math.PI)*.05;for(let N=0;N<y.count;N++){const F=y.twist+N/y.count*Math.PI*2+a.range(-.18,.18),R=Math.cos(F),G=Math.sin(F),V=-G,I=R,x=y.len*a.range(.84,1.18),T=y.width*a.range(.86,1.14),H=y.droop*a.range(.82,1.22),D=y.y+a.range(-.18,.18),L=o(C+R*.08,D+y.thick*.85,b+G*.08,1,.38),O=o(C+R*.12,D-y.thick*.25,b+G*.12,1,.32),E=x*.54,W=D-H*.34,X=o(C+R*E,W+y.thick*.58,b+G*E,1,.84),$=o(C+R*E+V*T,W-y.thick*.12,b+G*E+I*T,1,.78),j=o(C+R*E-V*T,W-y.thick*.12,b+G*E-I*T,1,.78),J=o(C+R*x,D-H,b+G*x,1,1);i.push(L,$,X),i.push(L,X,j),i.push(X,$,J),i.push(X,J,j),i.push(O,j,$),i.push($,j,J)}}const w=o(a.range(-.05,.05),10.9,a.range(-.05,.05),1,1),S=t.length/3,f=5;for(let v=0;v<f;v++){const y=v/f*Math.PI*2+.3,M=.44*a.range(.85,1.15);o(Math.cos(y)*M,8.95+a.range(-.1,.1),Math.sin(y)*M,1,.86)}for(let v=0;v<f;v++){const y=(v+1)%f;i.push(w,S+y,S+v)}const g=new mt;return g.setAttribute("position",new K(t,3)),g.setAttribute("aPartMask",new K(s,1)),g.setAttribute("aOcclusion",new K(e,1)),g.setIndex(i),g.computeVertexNormals(),g}function ds(){const u=new ke(1,2),t=u.attributes.position,s=new At(4419),e=new Map;for(let o=0;o<t.count;o++){const a=t.getX(o),n=t.getY(o),r=t.getZ(o),c=`${Math.round(a*100)},${Math.round(n*100)},${Math.round(r*100)}`;let h=e.get(c);if(!h){const l=s.range(.74,1.24),d=n>.38?.68+(n-.38)*.42:n,m=n<-.1?1.32:1,p=1+Math.sin(r*3.1+n*2.4)*.16;h=[a*l*m*p,d*l*.78+.24,r*l*m],e.set(c,h)}t.setXYZ(o,h[0],h[1],h[2])}const i=u.index?u.toNonIndexed():u;return i.computeVertexNormals(),u.dispose(),i}function ms(){const u=[];function s(i,o,a,n,r,c){const h=new B(i,o,c-r);h.translate(a,n-o/2,.5-(r+c)/2);const l=h.attributes.position;for(let d=0;d<l.count;d++)l.setY(d,l.getY(d)+Ht(.5-l.getZ(d)));return h.computeVertexNormals(),h}for(let i=0;i<22;i++){const o=i/22,a=(i+1)/22,n=(o+a)*.5,r=s(.85,.06,0,0,o+.001,i===21?1:a-.001),c=i===21||i===17,h=n>.78&&!c,l=.88+.18*Math.sin(i*4.3);u.push({geo:r,r:h?.86:c?.9:.42*l,g:h?.16:c?.91:.29*l,b:h?.1:c?.92:.19*l})}for(let i=0;i<2;i++){const o=Ce[i];for(let n=0;n<22;n++){const r=n/22,c=(n+1)/22,h=s(.042,.105,o*.447,.033,r,c);u.push({geo:h,r:.88,g:.22,b:.08})}const a=[.35,.65,.94];for(let n=0;n<a.length;n++){const r=a[n],c=Ht(r),h=c+.55,l=new B(.07,h,.06);l.translate(o*.47,c-h*.5,.5-r),u.push({geo:l,r:.24,g:.16,b:.1})}for(let n=1;n<a.length;n++){const r=a[n-1],c=a[n],h=-.12,l=Ht(c)-.1,d=new B(.037,.09,Math.hypot(c-r,l-h));d.rotateX(Math.atan2(l-h,c-r)),d.translate(o*.45,(h+l)/2,.5-(r+c)/2),u.push({geo:d,r:.32,g:.22,b:.15})}}const e=new B(.91,1.38,.018);return e.translate(0,.24,-.49),u.push({geo:e,r:.22,g:.15,b:.1}),_t(u)}function ps(){const u=[],t=new Y(.3,.36,1.8,8);t.translate(0,-.3,0),u.push({geo:t,r:.38,g:.41,b:.45});const s=new Y(.11,.22,9.8,8);s.translate(0,5.1,0),u.push({geo:s,r:.34,g:.38,b:.44});const e=new Y(.075,.095,2.75,8);e.rotateZ(-Math.PI*.44),e.translate(1.28,9.85,0),u.push({geo:e,r:.32,g:.36,b:.42});const i=new B(1.35,.08,.08);i.rotateZ(.42),i.translate(.58,9.35,0),u.push({geo:i,r:.26,g:.3,b:.36});const o=new B(.82,.22,1.15);o.rotateZ(-.18),o.translate(2.55,9.78,0),u.push({geo:o,r:.18,g:.21,b:.26});const a=new B(.68,.14,.96);return a.rotateZ(-.18),a.translate(2.55,9.62,0),u.push({geo:a,r:1,g:.84,b:.56,emissive:4.2}),_t(u)}function fs(){const u=[],t=new B(7.6,3.6,9.2);t.translate(0,-.4,0),u.push({geo:t,r:.3,g:.32,b:.35});const s=new B(7.2,3.8,8.6);s.translate(0,3.2,0),u.push({geo:s,r:.34,g:.22,b:.14});const e=new Y(4.1,4.1,8.5,3,1);e.rotateX(Math.PI*.5),e.rotateZ(Math.PI),e.scale(.95,.56,1),e.translate(0,6.25,0),u.push({geo:e,r:.32,g:.2,b:.13});const i=new B(5.5,.32,10.6);i.rotateZ(.56),i.translate(-2.25,6.45,0),u.push({geo:i,r:.18,g:.14,b:.12});const o=new B(5.5,.32,10.6);o.rotateZ(-.56),o.translate(2.25,6.45,0),u.push({geo:o,r:.18,g:.14,b:.12});const a=new B(5.55,.34,10.65);a.rotateZ(.56),a.translate(-2.25,6.72,0),u.push({geo:a,r:.92,g:.96,b:1});const n=new B(5.55,.34,10.65);n.rotateZ(-.56),n.translate(2.25,6.72,0),u.push({geo:n,r:.92,g:.96,b:1});const r=new B(.95,2.8,.95);r.translate(1.5,7.6,-1.6),u.push({geo:r,r:.28,g:.3,b:.33});const c=new B(7.6,.24,1.35);c.translate(0,3.65,4.9),u.push({geo:c,r:.28,g:.18,b:.11});const h=new B(7.8,.16,.22);h.translate(0,4.28,5.5),u.push({geo:h,r:.34,g:.22,b:.14});for(let m=0;m<7;m++){const p=new B(.16,.88,.18);p.translate(-3.55+m*(7.1/6),4.05,5.5),u.push({geo:p,r:.38,g:.25,b:.16})}for(let m=3.9;m<=4.16;m+=.26){const p=new B(7.35,.1,.12);p.translate(0,m,5.5),u.push({geo:p,r:.3,g:.19,b:.12})}const l=2.65,d=[[-1.8,2.7,4.34,1.25,1.15,.12],[1.8,2.7,4.34,1.25,1.15,.12],[0,4.6,4.34,1.55,1.15,.12],[3.64,2.7,-1.8,.12,1.15,1.45],[3.64,2.7,1.8,.12,1.15,1.45],[-3.64,2.7,-1.8,.12,1.15,1.45],[-3.64,2.7,1.8,.12,1.15,1.45]];for(let m=0;m<d.length;m++){const[p,w,S,f,g,v]=d[m],y=new B(f,g,v);y.translate(p,w,S),u.push({geo:y,r:1,g:.72,b:.32,emissive:l})}return _t(u)}function gs(){const u=[],t=new B(1.75,.22,1.95);t.translate(0,.12,0),u.push({geo:t,r:.25,g:.29,b:.34});const s=new B(.14,1.45,.18);s.translate(-.62,.88,0),u.push({geo:s,r:.22,g:.26,b:.32});const e=new B(.14,1.45,.18);e.translate(.62,.88,0),u.push({geo:e,r:.22,g:.26,b:.32});const i=new Y(.56,.46,1.75,12);i.rotateX(Math.PI*.5-.42),i.translate(0,1.68,.15),u.push({geo:i,r:.94,g:.74,b:.1});const o=new ee(.56,.065,6,14);o.rotateX(-.42),o.translate(0,2.02,.92),u.push({geo:o,r:.75,g:.8,b:.86});const a=new B(.48,.62,.36);a.translate(0,.68,-.58),u.push({geo:a,r:.16,g:.34,b:.62});const n=new Mt(.11,8,6);return n.translate(0,2.38,-.25),u.push({geo:n,r:1,g:.55,b:.12,emissive:2.2}),_t(u)}function vs(){const u=new Y(.04,.048,2.65,6);return u.translate(0,1.18,0),u}function ys(u,t,s){let e=0,i=.56,o=1,a=1;for(let n=0;n<4;n++){const r=wt(u*o,t*o,s+n*37);let c=1-Math.abs(r*2-1);c=c*c*a,a=Math.min(1,Math.max(.2,c*1.65)),e+=c*i,o*=2.12,i*=.48}return e}function ws(){const u=[],t=[],s=[],e=(o,a,n,r,c,h,l,d,m)=>{const p=u.length/3;for(let S=0;S<m;S++){const f=S/(m-1),g=Math.pow(Math.sin(f*Math.PI),1.35),v=o+f*(a-o);for(let y=0;y<=d;y++){const M=y/d*Math.PI*2,C=Math.cos(M),b=Math.sin(M),N=C*c,F=b*c,R=ys(N+f*1.4,F+f*1.4,h),G=.65+.35*Math.sin(M*3+l*1.7)*Math.cos(M*2-.5),V=S===0||S===m-1?-170:-75+(n+R*r*G)*g,I=v+(R-.45)*42*g;u.push(C*I,V,b*I),t.push(l)}}const w=d+1;for(let S=0;S<m-1;S++)for(let f=0;f<d;f++){const g=p+S*w+f,v=g+1,y=p+(S+1)*w+f,M=y+1;s.push(g,y,v,v,y,M)}};e(560,760,48,125,3.8,3011,0,160,9),e(880,1240,88,225,4.6,7741,1,180,10);const i=new mt;return i.setAttribute("position",new K(u,3)),i.setAttribute("aRangeLayer",new K(t,1)),i.setIndex(s),i.computeVertexNormals(),i}class Ss{group=new Q;activeObstacles=[];spruceNearMesh;spruceFarMesh;rockMesh;aoMesh;treeShadows;poleMesh;kickerMesh;chaletMesh;cannonMesh;lampMastMesh;lampConeMesh;peaksMesh;finishArchGroup;lastCenterChunk=Number.NaN;quality="high";baseTreesPerChunk=56;nearLodDist=115;castShadowsEnabled=!0;dummy=new ve;tmpNormal=new _;tmpUp=new _(0,1,0);tmpQuat=new se;tmpColor=new P;prevNearMissed=new Set;chunkRng=new At(1);constructor(t){const s=ss(t);this.spruceNearMesh=new st(fe("near"),s,le),this.spruceNearMesh.frustumCulled=!1,this.spruceNearMesh.setColorAt(0,this.tmpColor.setHex(16777215)),this.spruceFarMesh=new st(fe("far"),s,he),this.spruceFarMesh.frustumCulled=!1,this.spruceFarMesh.setColorAt(0,this.tmpColor.setHex(16777215));const e=is(t);this.rockMesh=new st(ds(),e,ce),this.rockMesh.frustumCulled=!1,this.rockMesh.setColorAt(0,this.tmpColor.setHex(16777215));const i=new Se(1,1);i.rotateX(-Math.PI*.5),this.aoMesh=new st(i,os(t),vt),this.aoMesh.frustumCulled=!1,this.aoMesh.renderOrder=2,this.treeShadows=new us(t),this.poleMesh=new st(vs(),bt(t,{baseColor:new P(16730644),snowTop:.14,emissive:.06}),ue),this.poleMesh.frustumCulled=!1;const o=bt(t,{snowTop:.28,vertexColors:!0,useEmissiveAttr:!0});this.kickerMesh=new st(ms(),o,de),this.kickerMesh.frustumCulled=!1,this.chaletMesh=new st(fs(),o,me),this.chaletMesh.frustumCulled=!1,this.cannonMesh=new st(gs(),o,pe),this.cannonMesh.frustumCulled=!1,this.lampMastMesh=new st(ps(),o,Kt),this.lampMastMesh.frustumCulled=!1;const a=11.2,n=new ye(7.2,a,20,1,!0);n.translate(0,-a*.5,0),this.lampConeMesh=new st(n,as(t),Kt),this.lampConeMesh.frustumCulled=!1,this.lampConeMesh.renderOrder=6,this.peaksMesh=new z(ws(),rs(t)),this.peaksMesh.frustumCulled=!1,this.finishArchGroup=this.buildFinishArch(t),this.group.add(this.peaksMesh,this.aoMesh,this.spruceNearMesh,this.spruceFarMesh,this.rockMesh,this.poleMesh,this.kickerMesh,this.chaletMesh,this.cannonMesh,this.lampMastMesh,this.lampConeMesh,this.finishArchGroup)}setQuality(t,s,e){this.quality=t,t==="ultra"?(this.baseTreesPerChunk=64,this.nearLodDist=145,this.castShadowsEnabled=!0):t==="high"?(this.baseTreesPerChunk=52,this.nearLodDist=105,this.castShadowsEnabled=!0):(this.baseTreesPerChunk=34,this.nearLodDist=72,this.castShadowsEnabled=!1),this.treeShadows.enabled.value=this.castShadowsEnabled,s!==void 0&&e!==void 0&&(this.lastCenterChunk=Number.NaN,this.rebuildWindow(s,Math.floor(-e/tt),e))}buildFinishArch(t){const s=new Q,e=bt(t,{baseColor:new P(1449256),snowTop:.25}),i=bt(t,{baseColor:new P(16730644),snowTop:.1,emissive:.3}),o=bt(t,{baseColor:new P(16757844),snowTop:0,emissive:2.2}),a=new z(new B(.95,11.2,.95),e);a.position.set(-14.5,4.9,0);const n=new z(new B(.95,11.2,.95),e);n.position.set(14.5,4.9,0);const r=new z(new B(30.2,1.95,.85),i);r.position.set(0,9.8,0);const c=new z(new Mt(.4,10,8),o);c.position.set(-14.5,10.8,0);const h=new z(new Mt(.4,10,8),o);return h.position.set(14.5,10.8,0),s.add(a,n,r,c,h),s}reset(t,s){this.lastCenterChunk=Number.NaN;const e=t.config.mode==="sprint";if(this.finishArchGroup.visible=e,e){const i=-ct,o=t.getCenterX(i),a=t.getBaseHeight(o,i),n=t.getCenterSlope(i);this.finishArchGroup.position.set(o,a,i),this.finishArchGroup.rotation.set(0,Math.atan2(-n,1),0)}this.update(t,0,0,s)}update(t,s,e,i){this.peaksMesh.position.set(s,e-26,i);const o=Math.floor(-i/tt);o!==this.lastCenterChunk&&(this.lastCenterChunk=o,this.rebuildWindow(t,o,i))}rebuildWindow(t,s,e){let i=0,o=0;this.treeShadows.clear();let a=0,n=0,r=0,c=0,h=0,l=0,d=0;const m=t.config,p=m.mode==="sprint";this.prevNearMissed.clear();for(let C=0;C<this.activeObstacles.length;C++)this.activeObstacles[C].nearMissed&&this.prevNearMissed.add(this.activeObstacles[C].id);this.activeObstacles.length=0;const w=Math.max(-1,s-hs),S=s+cs,f=-(S+1)*tt,g=-w*tt+24;if(m.hasStreetLamps){const C=Math.max(0,Math.floor(-g/Tt)),b=Math.ceil(-f/Tt);for(let N=C;N<=b&&d<Kt;N++){const F=-(N*Tt+14);if(F>8||p&&Math.abs(F+ct)<22)continue;const R=N%2===0?-1:1,G=t.getCenterX(F),V=t.getGroomHalfWidth(F),I=G+R*(V+1.45),x=t.getBaseHeight(I,F);this.dummy.position.set(I,x,F),this.dummy.rotation.set(0,R<0?0:Math.PI,0),this.dummy.scale.set(1,1,1),this.dummy.updateMatrix(),this.lampMastMesh.setMatrixAt(d,this.dummy.matrix);const T=I-R*2.55;this.dummy.position.set(T,x+9.55,F),this.dummy.rotation.set(0,0,R<0?.14:-.14),this.dummy.scale.set(1,1,1),this.dummy.updateMatrix(),this.lampConeMesh.setMatrixAt(d,this.dummy.matrix),d++,n<vt&&this.placeContactAo(t,I,x,F,2.2,n++);const H=9e5+N;this.activeObstacles.push({id:H,kind:"lamp",x:I,y:x,z:F,radius:.36,height:9.8,nearMissed:this.prevNearMissed.has(H)})}}const v=Math.max(1,Math.floor(w*tt/110)-1),y=Math.ceil((S+1)*tt/110)+1;for(let C=v;C<=y&&c<de;C++){const b=t.getKickerForChunk(C);if(!b||b.z>g+10||b.z<f-20)continue;const N=t.getBaseHeight(b.x,b.z);t.getBaseNormal(b.x,b.z,this.tmpNormal);const F=b.length/2,R=t.getBaseHeight(b.x,b.z+F),G=t.getBaseHeight(b.x,b.z-F);this.dummy.matrix.set(b.width,0,0,b.x,-this.tmpNormal.x/this.tmpNormal.y*b.width,b.height,R-G,(R+G)*.5,0,0,b.length,b.z,0,0,0,1),this.kickerMesh.setMatrixAt(c++,this.dummy.matrix),n<vt&&this.placeContactAo(t,b.x,N,b.z-b.length*.2,Math.max(b.width,b.length)*1.15,n++)}const M=this.chunkRng;for(let C=w;C<=S;C++){const b=-C*tt,N=(t.seed^Math.imul(C+97,1597334677))>>>0;M.reseed(N);const F=t.getBiomeAt(b-tt*.5);for(let x=0;x<3&&r+1<ue;x++){const T=b-x*(tt/3)-6;if(T>10)continue;const H=t.getCenterX(T),D=t.getGroomHalfWidth(T);for(let L=0;L<2;L++){const O=Ce[L],E=H+O*(D+.55),W=t.getBaseHeight(E,T);this.dummy.position.set(E,W,T),this.dummy.rotation.set(0,0,-O*.08),this.dummy.scale.set(1,1,1),this.dummy.updateMatrix(),this.poleMesh.setMatrixAt(r++,this.dummy.matrix)}}if(m.hasChalets&&C>=1&&C%3===1&&h<me){const x=b-M.range(12,36);if(!p||Math.abs(x+ct)>35){const T=(C&1)===0?-1:1,H=t.getCenterX(x),D=t.getGroomHalfWidth(x),L=H+T*(D+M.range(9.5,12)),O=t.getBaseHeight(L,x);this.dummy.position.set(L,O-.35,x),this.dummy.rotation.set(0,T>0?-Math.PI*.44:Math.PI*.44,0);const E=M.range(.92,1.16);this.dummy.scale.set(E,E,E),this.dummy.updateMatrix(),this.chaletMesh.setMatrixAt(h++,this.dummy.matrix),n<vt&&this.placeContactAo(t,L,O,x,12*E,n++);const W=C*1e4+888;this.activeObstacles.push({id:W,kind:"chalet",x:L,y:O,z:x,radius:4.1*E,height:7.5*E,nearMissed:this.prevNearMissed.has(W)})}}if(m.hasSnowCannons&&C>=1&&C%3===2&&l<pe){const x=b-M.range(14,34),T=C%6===2?1:-1,H=t.getCenterX(x),D=t.getGroomHalfWidth(x),L=H+T*(D+2.8),O=t.getBaseHeight(L,x);this.dummy.position.set(L,O,x),this.dummy.rotation.set(0,T>0?-Math.PI*.65:Math.PI*.65,0),this.dummy.scale.set(1,1,1),this.dummy.updateMatrix(),this.cannonMesh.setMatrixAt(l++,this.dummy.matrix),n<vt&&this.placeContactAo(t,L,O,x,2.8,n++);const E=C*1e4+777;this.activeObstacles.push({id:E,kind:"cannon",x:L,y:O,z:x,radius:.95,height:2.3,nearMissed:this.prevNearMissed.has(E)})}let R=this.baseTreesPerChunk,G=m.gladeTreeCount;m.dynamicBiomes&&(F==="timber"?(R=Math.round(this.baseTreesPerChunk*1.15),G=11):F==="powder_bowl"&&(G=4));for(let x=0;x<R;x++){const T=b-M.range(0,tt);if(T>14||p&&Math.abs(T+ct)<28)continue;const H=t.getCenterX(T),D=t.getGroomHalfWidth(T);let L,O=!1;x<G&&C>=1?(L=(M.next()<.5?-1:1)*M.range(D*.66,D+4.8),O=!0):x<G+18?(L=(M.next()<.5?-1:1)*M.range(D+2.4,D+17.5),O=!0):L=(M.next()<.5?-1:1)*M.range(D+16.5,D+76);const E=H+L;if(t.getKickerElevation(E,T)>.05)continue;const W=t.getBaseHeight(E,T),X=M.range(.76,1.54),$=X*M.range(.86,1.16),j=M.range(-.06,.06),J=M.range(-.06,.06),pt=M.range(0,Math.PI*2);this.dummy.position.set(E,W-.15,T),this.dummy.rotation.set(j,pt,J),this.dummy.scale.set($,X,$),this.dummy.updateMatrix();const nt=M.range(.7,1.26),Ut=M.range(.9,1.18);this.tmpColor.setRGB(nt*.9,nt*1.04,nt*Ut);const Pt=Math.abs(T-e);if(Pt<this.nearLodDist&&Math.abs(L)<D+36&&i<le)this.spruceNearMesh.setMatrixAt(i,this.dummy.matrix),this.spruceNearMesh.setColorAt(i,this.tmpColor),i++;else if(o<he)this.spruceFarMesh.setMatrixAt(o,this.dummy.matrix),this.spruceFarMesh.setColorAt(o,this.tmpColor),o++;else continue;if(n<vt&&Math.abs(L)<D+42&&this.placeContactAo(t,E,W,T,5.4*$,n++),this.castShadowsEnabled&&this.treeShadows.count<be&&Math.abs(L)<D+26&&Pt<195&&this.treeShadows.add(E,T,X),O&&Math.abs(L)<D+25){const kt=C*1e4+x;this.activeObstacles.push({id:kt,kind:"tree",x:E,y:W,z:T,radius:.48*$,height:9.8*X,nearMissed:this.prevNearMissed.has(kt)})}}const V=m.dynamicBiomes&&F==="couloir"?1.85:m.rockDensity,I=Math.round(11*V);for(let x=0;x<I&&a<ce;x++){const T=b-M.range(0,tt);if(T>8||p&&Math.abs(T+ct)<28)continue;const H=t.getCenterX(T),D=t.getGroomHalfWidth(T),L=M.next()<.5?-1:1,E=x<3&&C>=1?L*M.range(D*.68,D+4.5):L*M.range(D+5,D+42),W=H+E;if(t.getKickerElevation(W,T)>.05)continue;const X=t.getBaseHeight(W,T),$=M.range(.95,2.35),j=M.range(.75,1.85),J=M.range(.95,2.25);this.dummy.position.set(W,X-.14,T),this.dummy.rotation.set(M.range(-.18,.18),M.range(0,Math.PI*2),M.range(-.18,.18)),this.dummy.scale.set($,j,J),this.dummy.updateMatrix(),this.rockMesh.setMatrixAt(a,this.dummy.matrix);const pt=M.range(.76,1.24);if(this.tmpColor.setRGB(pt*.96,pt,pt*1.07),this.rockMesh.setColorAt(a,this.tmpColor),a++,n<vt&&this.placeContactAo(t,W,X,T,Math.max($,J)*2.9,n++),Math.abs(E)<D+22){const nt=C*1e4+5e3+x;this.activeObstacles.push({id:nt,kind:"rock",x:W,y:X,z:T,radius:Math.max($,J)*.72,height:j*1.15,nearMissed:this.prevNearMissed.has(nt)})}}}this.spruceNearMesh.count=i,this.spruceNearMesh.instanceMatrix.needsUpdate=!0,this.spruceNearMesh.instanceColor&&(this.spruceNearMesh.instanceColor.needsUpdate=!0),this.spruceFarMesh.count=o,this.spruceFarMesh.instanceMatrix.needsUpdate=!0,this.spruceFarMesh.instanceColor&&(this.spruceFarMesh.instanceColor.needsUpdate=!0),this.rockMesh.count=a,this.rockMesh.instanceMatrix.needsUpdate=!0,this.rockMesh.instanceColor&&(this.rockMesh.instanceColor.needsUpdate=!0),this.aoMesh.count=n,this.aoMesh.instanceMatrix.needsUpdate=!0,this.poleMesh.count=r,this.poleMesh.instanceMatrix.needsUpdate=!0,this.kickerMesh.count=c,this.kickerMesh.instanceMatrix.needsUpdate=!0,this.chaletMesh.count=h,this.chaletMesh.instanceMatrix.needsUpdate=!0,this.cannonMesh.count=l,this.cannonMesh.instanceMatrix.needsUpdate=!0,this.lampMastMesh.count=d,this.lampMastMesh.instanceMatrix.needsUpdate=!0,this.lampConeMesh.count=this.quality==="performance"?0:d,this.lampConeMesh.instanceMatrix.needsUpdate=!0}placeContactAo(t,s,e,i,o,a){t.getBaseNormal(s,i,this.tmpNormal),this.tmpQuat.setFromUnitVectors(this.tmpUp,this.tmpNormal),this.dummy.position.set(s+this.tmpNormal.x*.14,e+this.tmpNormal.y*.14,i+this.tmpNormal.z*.14),this.dummy.quaternion.copy(this.tmpQuat),this.dummy.scale.set(o,1,o),this.dummy.updateMatrix(),this.aoMesh.setMatrixAt(a,this.dummy.matrix)}dispose(){this.treeShadows.texture.dispose();const t=new Set;this.group.traverse(s=>{if(s instanceof z||s instanceof Re){s.geometry.dispose();const e=Array.isArray(s.material)?s.material:[s.material];for(let i=0;i<e.length;i++)t.has(e[i])||(e[i].dispose(),t.add(e[i]))}})}}const Ms={clear:0,snowfall:1.2,heavy_snow:1.5,blizzard:2.1},ks={clear:0,snowfall:1,heavy_snow:2,blizzard:13},at=340,et=180,Ct=3240,Zt=1400,bs=760,Qt=32,jt=17,Jt=38;class Cs{group=new Q;sprayPositions=new Float32Array(at*3);sprayVelocities=new Float32Array(at*3);sprayAges=new Float32Array(at);sprayLifes=new Float32Array(at);spraySizes=new Float32Array(at);sprayAlphas=new Float32Array(at);sprayPosAttr;sprayAlphaAttr;spraySizeAttr;sprayPoints;sprayCursor=0;emitAccum=0;chunkMesh;chunkPos=new Float32Array(et*3);chunkVel=new Float32Array(et*3);chunkRot=new Float32Array(et*3);chunkSpin=new Float32Array(et*3);chunkScale=new Float32Array(et);chunkAge=new Float32Array(et);chunkLife=new Float32Array(et);chunkCursor=0;chunkEmitAccum=0;chunkRateScale=.85;tmpMat=new Ie;tmpPos=new _;tmpQuat=new se;tmpEuler=new ge;tmpScale=new _;airPoints;storm;airDrift=new _;activeAirCount=Zt;qualityAirCount=Zt;snowIntensity=.5;windStrength=.5;constructor(t){this.storm=t.uStorm;const s=new mt;this.sprayPosAttr=new it(this.sprayPositions,3),this.sprayAlphaAttr=new it(this.sprayAlphas,1),this.spraySizeAttr=new it(this.spraySizes,1),this.sprayPosAttr.setUsage(rt),this.sprayAlphaAttr.setUsage(rt),this.spraySizeAttr.setUsage(rt),s.setAttribute("position",this.sprayPosAttr),s.setAttribute("aAlpha",this.sprayAlphaAttr),s.setAttribute("aSize",this.spraySizeAttr);const e=new U({transparent:!0,depthWrite:!1,uniforms:{uSunDir:t.uSunDir,uSunColor:t.uSunColor,uSkyShadowColor:t.uSkyShadowColor,uSunMieColor:t.uSunMieColor,uHeadlampPos:t.uHeadlampPos,uHeadlampDir:t.uHeadlampDir,uHeadlampIntensity:t.uHeadlampIntensity,uLampPos:t.uLampPos,uLampCount:t.uLampCount},vertexShader:`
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
        ${ut}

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
      `});this.sprayPoints=new oe(s,e),this.sprayPoints.frustumCulled=!1;const i=new ke(.056,1),o=i.attributes.position;for(let l=0;l<o.count;l++){const d=o.getX(l),m=o.getY(l),p=o.getZ(l),w=.84+.3*Math.abs(Math.sin(d*43.1+m*57.3+p*31.7));o.setXYZ(l,d*w,m*(w*.86),p*w)}i.computeVertexNormals();const a=new U({uniforms:{uSunDir:t.uSunDir,uSunColor:t.uSunColor,uSkyShadowColor:t.uSkyShadowColor,uSssColor:t.uSssColor,uFogColor:t.uFogColor,uSunMieColor:t.uSunMieColor,uFogDensity:t.uFogDensity,uHeightFalloff:t.uHeightFalloff,uMieStrength:t.uMieStrength,uHeadlampPos:t.uHeadlampPos,uHeadlampDir:t.uHeadlampDir,uHeadlampIntensity:t.uHeadlampIntensity,uLampPos:t.uLampPos,uLampCount:t.uLampCount},vertexShader:`
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;
        void main() {
          vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vWorldPos = worldPos.xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,fragmentShader:`
        ${ut}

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
      `});this.chunkMesh=new st(i,a,et),this.chunkMesh.frustumCulled=!1,this.chunkMesh.instanceMatrix.setUsage(rt);const n=new Float32Array(Ct*3),r=new Float32Array(Ct);for(let l=0;l<Ct;l++)n[l*3]=(Math.random()*2-1)*Qt,n[l*3+1]=(Math.random()*2-1)*jt,n[l*3+2]=(Math.random()*2-1)*Jt,r[l]=Math.random();const c=new mt;c.setAttribute("position",new it(n,3)),c.setAttribute("aSeed",new it(r,1)),c.setDrawRange(0,this.activeAirCount);const h=new U({transparent:!0,depthWrite:!1,blending:Ot,uniforms:{uTime:t.uTime,uStorm:t.uStorm,uAirDrift:{value:this.airDrift},uAirHalfSize:{value:new _(Qt,jt,Jt)},uSunDir:t.uSunDir,uSunColor:t.uSunColor,uSkyShadowColor:t.uSkyShadowColor,uSunMieColor:t.uSunMieColor,uDiamondDust:t.uDiamondDust,uHeadlampPos:t.uHeadlampPos,uHeadlampDir:t.uHeadlampDir,uHeadlampIntensity:t.uHeadlampIntensity,uLampPos:t.uLampPos,uLampCount:t.uLampCount},vertexShader:`
        attribute float aSeed;
        uniform float uTime;
        uniform float uStorm;
        uniform vec3 uAirDrift;
        uniform vec3 uAirHalfSize;
        uniform float uDiamondDust;
        uniform float uHeadlampIntensity;
        varying float vSeed;
        varying vec3 vWorldPos;
        varying float vDist;

        void main() {
          vSeed = aSeed;
          // Tile a static point buffer around the camera. A shared wind offset preserves
          // the direction of a gust without streaming thousands of positions each frame.
          float phase = uTime * 1.7 + aSeed * 23.0;
          vec3 flutter = vec3(sin(phase) * 0.85, -aSeed * uTime * 3.2, cos(phase * 0.73) * 0.65);
          vec3 local = mod(position + uAirDrift + flutter - cameraPosition + uAirHalfSize, 2.0 * uAirHalfSize);
          vWorldPos = cameraPosition + local - uAirHalfSize;
          vec4 mvPos = viewMatrix * vec4(vWorldPos, 1.0);
          vDist = -mvPos.z;
          float baseSize = mix(2.2, 5.0, aSeed) * mix(0.9, 1.38, max(uDiamondDust, min(1.0, uHeadlampIntensity * 0.9)));
          gl_PointSize = clamp(baseSize * (18.0 / max(vDist, 1.0)) * (1.0 + 0.22 * uStorm), 1.5, 11.0);
          gl_Position = projectionMatrix * mvPos;
        }
      `,fragmentShader:`
        ${ut}

        uniform float uTime;
        uniform float uStorm;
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
          float acrossWind = dot(p, vec2(0.38, 0.925));
          float r2 = dot(p, p) + acrossWind * acrossWind * uStorm * 4.2;
          if (r2 > 0.25) discard;

          float edge = 1.0 - r2 * 4.0;
          float soft = edge * edge;
          float core = 1.0 - smoothstep(0.008, 0.055, r2);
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

          float daylight = clamp(dot(uSunColor, vec3(0.21, 0.72, 0.07)) * 1.5, 0.08, 1.0);
          float alpha = (soft * 0.72 + core * 0.32) * distFade *
            ((0.24 + uDiamondDust * 0.42 + uStorm * 0.9) * daylight + lampMask * 1.45 + sMask * 1.35);
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.94));
        }
      `});this.airPoints=new oe(c,h),this.airPoints.frustumCulled=!1,this.group.add(this.sprayPoints,this.chunkMesh,this.airPoints),this.reset()}setQuality(t){t==="ultra"?(this.qualityAirCount=Ct,this.chunkRateScale=1):t==="high"?(this.qualityAirCount=Zt,this.chunkRateScale=.85):(this.qualityAirCount=bs,this.chunkRateScale=.48),this.updateAirCount()}setWeather(t){this.snowIntensity=Ms[t],this.windStrength=ks[t],this.updateAirCount()}updateAirCount(){this.activeAirCount=Math.min(Ct,Math.round(this.qualityAirCount*this.snowIntensity)),this.airPoints.geometry.setDrawRange(0,this.activeAirCount),this.airPoints.visible=this.activeAirCount>0}reset(){this.sprayPoints.visible=!1,this.chunkMesh.visible=!1,this.emitAccum=0,this.chunkEmitAccum=0;for(let t=0;t<at;t++)this.sprayAges[t]=999,this.sprayLifes[t]=1,this.sprayAlphas[t]=0;this.sprayAlphaAttr.needsUpdate=!0,this.tmpScale.set(0,0,0),this.tmpPos.set(0,-9999,0),this.tmpQuat.identity(),this.tmpMat.compose(this.tmpPos,this.tmpQuat,this.tmpScale);for(let t=0;t<et;t++)this.chunkAge[t]=999,this.chunkLife[t]=1,this.chunkScale[t]=0,this.chunkMesh.setMatrixAt(t,this.tmpMat);this.chunkMesh.instanceMatrix.needsUpdate=!0,this.airDrift.set(0,0,0)}emitLandingBurst(t,s,e,i,o,a,n,r){const c=Math.cos(a),h=-Math.sin(a),l=-Math.sin(a),d=-Math.cos(a),m=1+(1-r)*.7,p=Math.round((18+n*28)*this.chunkRateScale);for(let S=0;S<p;S++){const f=(S/Math.max(1,p-1)-.5)*Math.PI*1.25,g=Math.sin(f),v=Math.cos(f),y=(3.2+Math.random()*5.2)*(.65+n*.7)*m;this.spawnSpray(t+c*g*.45+l*(.2+Math.random()*.6),s+.08+Math.random()*.18,e+h*g*.45+d*(.2+Math.random()*.6),i*.62+c*g*y+l*v*y*.75,1.8+Math.random()*(3.6*n+1.2),o*.62+h*g*y+d*v*y*.75,.48+Math.random()*.46,.52+Math.random()*.65*n*m)}const w=Math.round((14+n*22)*this.chunkRateScale);for(let S=0;S<w;S++){const f=(Math.random()-.5)*Math.PI*1.35,g=Math.sin(f),v=Math.cos(f),y=(3.5+Math.random()*6)*(.7+n*.65);this.spawnChunk(t+c*g*.42+l*(.35+Math.random()*.55),s+.09+Math.random()*.16,e+h*g*.42+d*(.35+Math.random()*.55),i*.7+c*g*y+l*v*y*.85,2.6+Math.random()*(4.4*n+1.2),o*.7+h*g*y+d*v*y*.85,.55+Math.random()*.95*m,.52+Math.random()*.48)}}spawnSpray(t,s,e,i,o,a,n,r){const c=this.sprayCursor;this.sprayCursor=(this.sprayCursor+1)%at;const h=c*3;this.sprayPositions[h]=t,this.sprayPositions[h+1]=s,this.sprayPositions[h+2]=e,this.sprayVelocities[h]=i,this.sprayVelocities[h+1]=o,this.sprayVelocities[h+2]=a,this.sprayAges[c]=0,this.sprayLifes[c]=n,this.spraySizes[c]=r}spawnChunk(t,s,e,i,o,a,n,r){const c=this.chunkCursor;this.chunkCursor=(this.chunkCursor+1)%et;const h=c*3;this.chunkPos[h]=t,this.chunkPos[h+1]=s,this.chunkPos[h+2]=e,this.chunkVel[h]=i,this.chunkVel[h+1]=o,this.chunkVel[h+2]=a,this.chunkRot[h]=Math.random()*Math.PI*2,this.chunkRot[h+1]=Math.random()*Math.PI*2,this.chunkRot[h+2]=Math.random()*Math.PI*2,this.chunkSpin[h]=(Math.random()-.5)*14,this.chunkSpin[h+1]=(Math.random()-.5)*14,this.chunkSpin[h+2]=(Math.random()-.5)*14,this.chunkScale[c]=n,this.chunkAge[c]=0,this.chunkLife[c]=r}update(t,s){if(!s.isAirborne&&s.sprayIntensity>.14&&s.speed>4.5){const r=Math.cos(s.yaw),c=-Math.sin(s.yaw),h=-Math.sin(s.yaw),l=-Math.cos(s.yaw),d=s.edgeAngle>=0?-1:1,m=s.hockeyStopWall,p=1+(1-s.groomFactor)*.85,w=(s.sprayIntensity*145+m*120)*this.chunkRateScale;for(this.emitAccum+=w*t;this.emitAccum>=1;){this.emitAccum-=1;const f=m>.25&&Math.random()<.72,g=f?(Math.random()-.5)*1.15:(Math.random()-.5)*.52+d*.28,v=f?.45+Math.random()*.75:-Math.random()*.65,y=(2.6+Math.random()*4.6)*(.6+s.sprayIntensity*.78),M=f?2.6+Math.random()*(3.8+m*2.4):1.5+Math.random()*3*(.6+s.sprayIntensity*.6);this.spawnSpray(s.x+r*g+h*v,s.y+.08+Math.random()*(f?.35:.22),s.z+c*g+l*v,s.vx*(f?.72:.48)+r*(f?(Math.random()-.5)*4.5:d*y)+h*(f?2.5+Math.random()*3.5:0),M,s.vz*(f?.72:.48)+c*(f?(Math.random()-.5)*4.5:d*y)+l*(f?2.5+Math.random()*3.5:0),.44+Math.random()*(f?.56:.44),(.38+Math.random()*.58*(.7+s.sprayIntensity*.65))*(f?1.32:1))}const S=(s.carveIntensity*42*p+m*92)*this.chunkRateScale;for(this.chunkEmitAccum+=S*t;this.chunkEmitAccum>=1;){this.chunkEmitAccum-=1;const f=m>.25&&Math.random()<.78,g=f?(Math.random()-.5)*1.1:d*(.28+Math.random()*.32),v=f?.35+Math.random()*.75:.1-Math.random()*.5,y=(3+Math.random()*4.8)*(.65+s.sprayIntensity*.65);this.spawnChunk(s.x+r*g+h*v,s.y+.1+Math.random()*.2,s.z+c*g+l*v,s.vx*(f?.76:.56)+r*(f?(Math.random()-.5)*5.2:d*y)+h*(f?2.6+Math.random()*4.2:0),f?3+Math.random()*4.2:2.1+Math.random()*3.2,s.vz*(f?.76:.56)+c*(f?(Math.random()-.5)*5.2:d*y)+l*(f?2.6+Math.random()*4.2:0),(.45+Math.random()*.85)*(f?1.28:.92),.46+Math.random()*.45)}}const e=Math.exp(-2.8*t);let i=!1;for(let r=0;r<at;r++){const c=this.sprayAges[r]+t;this.sprayAges[r]=c;const h=this.sprayLifes[r];if(c>=h){this.sprayAlphas[r]=0;continue}const l=r*3;i=!0,this.sprayVelocities[l]*=e,this.sprayVelocities[l+1]=(this.sprayVelocities[l+1]-6.8*t)*e,this.sprayVelocities[l+2]*=e,this.sprayPositions[l]+=this.sprayVelocities[l]*t,this.sprayPositions[l+1]+=this.sprayVelocities[l+1]*t,this.sprayPositions[l+2]+=this.sprayVelocities[l+2]*t;const d=c/h;this.spraySizes[r]+=t*.68,this.sprayAlphas[r]=Math.sin(d*Math.PI)*(1-d*.35)}this.sprayPoints.visible=i,i&&(this.sprayPosAttr.needsUpdate=!0,this.sprayAlphaAttr.needsUpdate=!0,this.spraySizeAttr.needsUpdate=!0);const o=Math.exp(-1.35*t);let a=!1,n=!1;for(let r=0;r<et;r++){const c=this.chunkAge[r]+t;this.chunkAge[r]=c;const h=this.chunkLife[r];if(c>=h){this.chunkScale[r]!==0&&(this.chunkScale[r]=0,this.tmpScale.set(0,0,0),this.tmpPos.set(0,-9999,0),this.tmpMat.compose(this.tmpPos,this.tmpQuat,this.tmpScale),this.chunkMesh.setMatrixAt(r,this.tmpMat),n=!0);continue}a=!0;const l=r*3;this.chunkVel[l]*=o,this.chunkVel[l+1]-=15.8*t,this.chunkVel[l+2]*=o,this.chunkPos[l]+=this.chunkVel[l]*t,this.chunkPos[l+1]+=this.chunkVel[l+1]*t,this.chunkPos[l+2]+=this.chunkVel[l+2]*t,this.chunkRot[l]+=this.chunkSpin[l]*t,this.chunkRot[l+1]+=this.chunkSpin[l+1]*t,this.chunkRot[l+2]+=this.chunkSpin[l+2]*t;const d=c/h,m=this.chunkScale[r]*Math.sin(Math.min(1,d*4.5)*Math.PI*.5)*(1-d*.72);this.tmpPos.set(this.chunkPos[l],this.chunkPos[l+1],this.chunkPos[l+2]),this.tmpEuler.set(this.chunkRot[l],this.chunkRot[l+1],this.chunkRot[l+2]),this.tmpQuat.setFromEuler(this.tmpEuler),this.tmpScale.set(m,m*.82,m*1.15),this.tmpMat.compose(this.tmpPos,this.tmpQuat,this.tmpScale),this.chunkMesh.setMatrixAt(r,this.tmpMat)}this.chunkMesh.visible=a,(a||n)&&(this.chunkMesh.instanceMatrix.needsUpdate=!0),this.updateAir(t)}updateAir(t){if(this.activeAirCount===0)return;const s=this.windStrength*(1+this.storm.value*1.7)*t;this.airDrift.x=(this.airDrift.x+s)%(Qt*2),this.airDrift.y=(this.airDrift.y-(2.2+this.snowIntensity*1.9)*t)%(jt*2),this.airDrift.z=(this.airDrift.z+s*.52)%(Jt*2)}dispose(){this.sprayPoints.geometry.dispose(),this.sprayPoints.material.dispose(),this.chunkMesh.geometry.dispose(),this.chunkMesh.material.dispose(),this.airPoints.geometry.dispose(),this.airPoints.material.dispose()}}class xs{envMap;skiColorMap;skiRoughnessMap;skiNormalMap;skiSnowDustMap;gloveColorMap;gloveNormalMap;gloveRoughnessMap;envRT;constructor(t){this.envRT=this.bakeAlpineEnvironment(t),this.envMap=this.envRT.texture;const s=this.bakeSkiPbrTextures();this.skiColorMap=s.colorMap,this.skiRoughnessMap=s.roughnessMap,this.skiNormalMap=s.normalMap,this.skiSnowDustMap=s.snowDustMap;const e=this.bakeGlovePbrTextures();this.gloveColorMap=e.colorMap,this.gloveNormalMap=e.normalMap,this.gloveRoughnessMap=e.roughnessMap}bakeAlpineEnvironment(t){const s=new Ee(t);s.compileEquirectangularShader();const e=new ie,i=new Mt(20,24,16),o=new U({side:Me,vertexShader:`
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
      `}),a=new z(i,o);e.add(a);const n=s.fromScene(e,.02);return i.dispose(),o.dispose(),s.dispose(),n}bakeSkiPbrTextures(){const e=document.createElement("canvas");e.width=512,e.height=1024;const i=e.getContext("2d"),o=document.createElement("canvas");o.width=512,o.height=1024;const a=o.getContext("2d"),n=document.createElement("canvas");n.width=512,n.height=1024;const r=n.getContext("2d");i.fillStyle="#141922",i.fillRect(0,0,512,1024),a.fillStyle="#b4b4b4",a.fillRect(0,0,512,1024),r.fillStyle="rgb(128, 128, 255)",r.fillRect(0,0,512,1024);for(let g=-512;g<1536;g+=14)i.strokeStyle="rgba(218, 232, 246, 0.048)",i.lineWidth=4,i.beginPath(),i.moveTo(0,g),i.lineTo(512,g+260),i.stroke(),a.strokeStyle="#888888",a.lineWidth=4,a.beginPath(),a.moveTo(0,g),a.lineTo(512,g+260),a.stroke(),r.strokeStyle="rgb(144, 118, 252)",r.lineWidth=2,r.beginPath(),r.moveTo(0,g),r.lineTo(512,g+260),r.stroke(),r.strokeStyle="rgb(112, 138, 252)",r.lineWidth=2,r.beginPath(),r.moveTo(0,g+3),r.lineTo(512,g+263),r.stroke();const c=i.createLinearGradient(512*.44,0,512*.56,0);c.addColorStop(0,"#5a6676"),c.addColorStop(.5,"#c7d3df"),c.addColorStop(1,"#4c5766"),i.fillStyle=c,i.fillRect(512*.465,290,512*.07,710),a.fillStyle="#484848",a.fillRect(512*.465,290,512*.07,710),r.fillStyle="rgb(88, 128, 248)",r.fillRect(512*.462,290,4,710),r.fillStyle="rgb(168, 128, 248)",r.fillRect(512*.535,290,4,710),i.fillStyle="#cf3c17",i.fillRect(0,0,512,250),a.fillStyle="#424242",a.fillRect(0,0,512,250),i.strokeStyle="rgba(255, 255, 255, 0.09)",a.strokeStyle="#d0d0d0";for(let g=0;g<42;g++){const v=g*97%472+20,y=g*173%944,M=28+g%5*22;i.lineWidth=1.5,i.beginPath(),i.moveTo(v,y),i.lineTo(v+(g%3-1)*8,y+M),i.stroke(),a.lineWidth=1.5,a.beginPath(),a.moveTo(v,y),a.lineTo(v+(g%3-1)*8,y+M),a.stroke()}i.fillStyle="#11161f",i.beginPath(),i.moveTo(0,184),i.lineTo(512,248),i.lineTo(512,304),i.lineTo(0,240),i.closePath(),i.fill(),i.fillStyle="#e4edf6",i.beginPath(),i.moveTo(0,246),i.lineTo(512,310),i.lineTo(512,328),i.lineTo(0,264),i.closePath(),i.fill(),i.fillStyle="rgba(210, 224, 238, 0.65)",i.fillRect(28,260,10,740),i.fillRect(474,260,10,740),i.fillStyle="#0d1118",i.font="bold 92px monospace",i.textAlign="center",i.fillText("−34°",512*.5,134),i.fillStyle="rgba(13, 17, 24, 0.78)",i.font="bold 34px monospace",i.fillText("ALPINE // CARBON GS",512*.5,176);const h=document.createElement("canvas");h.width=256,h.height=512;const l=h.getContext("2d");l.clearRect(0,0,256,512);const d=l.createLinearGradient(0,0,256,0);d.addColorStop(0,"rgba(235, 245, 255, 0.96)"),d.addColorStop(.22,"rgba(235, 245, 255, 0.52)"),d.addColorStop(.45,"rgba(235, 245, 255, 0.04)"),d.addColorStop(.55,"rgba(235, 245, 255, 0.04)"),d.addColorStop(.78,"rgba(235, 245, 255, 0.52)"),d.addColorStop(1,"rgba(235, 245, 255, 0.96)"),l.fillStyle=d,l.fillRect(0,0,256,512);const m=l.createLinearGradient(0,0,0,160);m.addColorStop(0,"rgba(240, 248, 255, 0.85)"),m.addColorStop(1,"rgba(240, 248, 255, 0.0)"),l.fillStyle=m,l.fillRect(0,0,256,160),l.globalCompositeOperation="destination-out";for(let g=0;g<650;g++){const v=Math.sin(g*12.9898)*43758.5453%1,y=Math.sin(g*78.233)*43758.5453%1,M=Math.abs(v)*256,C=Math.abs(y)*512,b=Math.abs(M-128)/128;if(b<.72){const N=4+g%7*2.5;l.fillStyle=`rgba(0,0,0,${(.35+(1-b)*.55).toFixed(2)})`,l.beginPath(),l.arc(M,C,N,0,Math.PI*2),l.fill()}}l.globalCompositeOperation="source-over";const p=new ht(e);p.colorSpace=Vt,p.anisotropy=4;const w=new ht(o);w.anisotropy=4;const S=new ht(n);S.anisotropy=4;const f=new ht(h);return f.colorSpace=Vt,f.anisotropy=4,{colorMap:p,roughnessMap:w,normalMap:S,snowDustMap:f}}bakeGlovePbrTextures(){const s=document.createElement("canvas");s.width=256,s.height=256;const e=s.getContext("2d"),i=document.createElement("canvas");i.width=256,i.height=256;const o=i.getContext("2d"),a=document.createElement("canvas");a.width=256,a.height=256;const n=a.getContext("2d");e.fillStyle="#171d27",e.fillRect(0,0,256,256),o.fillStyle="rgb(128, 128, 255)",o.fillRect(0,0,256,256),n.fillStyle="#c8c8c8",n.fillRect(0,0,256,256);for(let l=0;l<256;l+=8)e.fillStyle="rgba(255,255,255,0.035)",e.fillRect(l,0,1,256),e.fillRect(0,l,256,1),o.fillStyle="rgb(142, 128, 252)",o.fillRect(l,0,1,256),o.fillStyle="rgb(128, 142, 252)",o.fillRect(0,l,256,1);e.fillStyle="#273140",e.fillRect(0,96,256,32),e.fillStyle="#d8451a",e.fillRect(0,124,256,6);const r=new ht(s);r.colorSpace=Vt;const c=new ht(i),h=new ht(a);return{colorMap:r,normalMap:c,roughnessMap:h}}dispose(){this.envRT.dispose(),this.skiColorMap.dispose(),this.skiRoughnessMap.dispose(),this.skiNormalMap.dispose(),this.skiSnowDustMap.dispose(),this.gloveColorMap.dispose(),this.gloveNormalMap.dispose(),this.gloveRoughnessMap.dispose()}}class Ts{steer=0;tuckAmount=0;brakeAmount=0;tuck=!1;brake=!1;jumpQueued=!1;touchSensitivity=1;isTouchDevice;keys=new Set;touches=new Map;primaryTouchId=null;touchSteer=0;touchTuck=0;touchBrake=0;tuckSuppressTimer=0;hasTriggeredFirstTouch=!1;callbacks;boundKeyDown;boundKeyUp;boundBlur;boundTouchStart;boundTouchMove;boundTouchEnd;constructor(t,s){this.callbacks=s,this.isTouchDevice="ontouchstart"in window||typeof navigator<"u"&&navigator.maxTouchPoints>0||typeof window.matchMedia=="function"&&window.matchMedia("(pointer: coarse)").matches,this.boundKeyDown=e=>this.handleKeyDown(e),this.boundKeyUp=e=>this.handleKeyUp(e),this.boundBlur=()=>this.resetAll(),this.boundTouchStart=e=>this.handleTouchStart(e),this.boundTouchMove=e=>this.handleTouchMove(e),this.boundTouchEnd=e=>this.handleTouchEnd(e),window.addEventListener("keydown",this.boundKeyDown,!0),window.addEventListener("keyup",this.boundKeyUp),window.addEventListener("blur",this.boundBlur),t.addEventListener("touchstart",this.boundTouchStart,{passive:!1}),t.addEventListener("touchmove",this.boundTouchMove,{passive:!1}),t.addEventListener("touchend",this.boundTouchEnd,{passive:!1}),t.addEventListener("touchcancel",this.boundTouchEnd,{passive:!1})}update(t){this.tuckSuppressTimer>0&&(this.tuckSuppressTimer=Math.max(0,this.tuckSuppressTimer-t));const s=this.keys.has("KeyA")||this.keys.has("ArrowLeft"),i=(this.keys.has("KeyD")||this.keys.has("ArrowRight")?1:0)-(s?1:0),o=this.keys.has("KeyW")||this.keys.has("ArrowUp")?1:0,a=this.keys.has("KeyS")||this.keys.has("ArrowDown")?1:0;this.steer=i!==0?i:this.touchSteer,this.tuckAmount=o>0?1:this.tuckSuppressTimer>0?0:this.touchTuck,this.brakeAmount=a>0?1:this.touchBrake,this.tuck=this.tuckAmount>.22,this.brake=this.brakeAmount>.18}consumeJump(){return this.jumpQueued?(this.jumpQueued=!1,!0):!1}haptic(t){if(this.isTouchDevice)try{typeof navigator<"u"&&typeof navigator.vibrate=="function"&&navigator.vibrate(t)}catch{}}resetAll(){this.keys.clear(),this.touches.clear(),this.primaryTouchId=null,this.touchSteer=0,this.touchTuck=0,this.touchBrake=0,this.tuckSuppressTimer=0,this.steer=0,this.tuckAmount=0,this.brakeAmount=0,this.tuck=!1,this.brake=!1,this.jumpQueued=!1}handleKeyDown(t){const s=t.code==="Escape"||t.key==="Escape",e=s||t.code==="KeyP",i=t.target?.tagName;if(!((i==="BUTTON"||i==="SUMMARY")&&(t.code==="Space"||t.key===" "))){if(i==="INPUT"||i==="SELECT"||i==="TEXTAREA"){s&&!t.repeat&&(t.preventDefault(),this.callbacks.onTogglePause());return}this.callbacks.onAnyInteraction(),(s||t.code==="Space"||t.key===" "||t.code==="ArrowUp"||t.code==="ArrowDown"||t.code==="ArrowLeft"||t.code==="ArrowRight")&&t.preventDefault(),t.repeat||(t.code==="Space"||t.key===" "?this.jumpQueued=!0:t.code==="KeyR"||t.key==="r"||t.key==="R"?this.callbacks.onRestart():t.code==="KeyL"||t.key==="l"||t.key==="L"?this.callbacks.onCycleWeather():e&&this.callbacks.onTogglePause()),t.code&&this.keys.add(t.code)}}handleKeyUp(t){this.keys.delete(t.code)}handleTouchStart(t){const s=t.target;if(s&&s.closest("button, input, label, .ui-interactive"))return;t.preventDefault(),this.callbacks.onAnyInteraction(),this.hasTriggeredFirstTouch||(this.hasTriggeredFirstTouch=!0,this.callbacks.onFirstTouch?.());const e=performance.now();for(let i=0;i<t.changedTouches.length;i++){const o=t.changedTouches[i],a={id:o.identifier,startX:o.clientX,startY:o.clientY,anchorX:o.clientX,anchorY:o.clientY,curX:o.clientX,curY:o.clientY,prevY:o.clientY,startTime:e,prevTime:e,flickConsumed:!1};this.touches.set(o.identifier,a),this.primaryTouchId===null?this.primaryTouchId=o.identifier:(this.jumpQueued=!0,this.haptic(14))}}handleTouchMove(t){if(this.touches.size===0)return;t.preventDefault();const s=performance.now(),e=k(this.touchSensitivity,.55,1.75),i=k(window.innerWidth*.22,66,128)/e,o=10;for(let a=0;a<t.changedTouches.length;a++){const n=t.changedTouches[a],r=this.touches.get(n.identifier);if(!r)continue;const c=Math.max(.004,(s-r.prevTime)/1e3),h=(n.clientY-r.prevY)/c;if(r.prevY=n.clientY,r.prevTime=s,r.curX=n.clientX,r.curY=n.clientY,n.identifier!==this.primaryTouchId)continue;const l=r.curX-r.anchorX,d=Math.abs(l);if(d<=o)this.touchSteer=0;else{const w=l>0?1:-1,S=k((d-o)/i,0,1);this.touchSteer=w*Math.pow(S,1.12);const f=o+i*1.15;d>f&&(r.anchorX=r.curX-w*f)}const m=r.curY-r.anchorY,p=s-r.startTime;if(!r.flickConsumed&&h<-460&&m<-28&&(p<320||this.touchTuck<.35)){this.jumpQueued=!0,r.flickConsumed=!0,this.touchTuck=0,this.touchBrake=0,this.tuckSuppressTimer=.28,r.anchorY=r.curY,this.haptic(14);continue}m<-36&&this.tuckSuppressTimer<=0?(this.touchTuck=k((-m-36)/70,0,1),this.touchBrake=0,m<-135&&(r.anchorY=r.curY+135)):m>28?(this.touchBrake=k((m-28)/86,0,1),this.touchTuck=0,r.flickConsumed=!1,m>142&&(r.anchorY=r.curY-142)):(this.touchTuck=0,this.touchBrake=0,Math.abs(m)<18&&(r.flickConsumed=!1))}}handleTouchEnd(t){for(let s=0;s<t.changedTouches.length;s++){const e=t.changedTouches[s].identifier;this.touches.delete(e),e===this.primaryTouchId&&(this.primaryTouchId=null)}if(this.primaryTouchId===null&&this.touches.size>0){const s=this.touches.values().next().value;s&&(this.primaryTouchId=s.id,s.anchorX=s.curX,s.anchorY=s.curY,s.startTime=performance.now(),s.flickConsumed=!1)}this.primaryTouchId===null&&(this.touchSteer=0,this.touchTuck=0,this.touchBrake=0)}dispose(t){window.removeEventListener("keydown",this.boundKeyDown,!0),window.removeEventListener("keyup",this.boundKeyUp),window.removeEventListener("blur",this.boundBlur),t.removeEventListener("touchstart",this.boundTouchStart),t.removeEventListener("touchmove",this.boundTouchMove),t.removeEventListener("touchend",this.boundTouchEnd),t.removeEventListener("touchcancel",this.boundTouchEnd)}}const te=1/120,xe="alpine-language";function As(){try{return localStorage.getItem(xe)==="ru"?"ru":"en"}catch{return"en"}}class Ps{canvas;renderer;scene;isSoftwareGpu;isMobileDevice;pbr;track;atmosphere;physics;helmetCam;skiRig;terrain;environment;particles;postProcessor;sound;ghost;input;hud;state="menu";selectedTrackId="alpenglow_ridge";mode="sprint";settings;visorFlakes=[];flakeAge=new Float32Array(Z);flakeLife=new Float32Array(Z);flakeRadius=new Float32Array(Z);flakeDirX=new Float32Array(Z);flakeDirY=new Float32Array(Z);flakeCursor=0;flakeSpawnAccum=0;postState;telemetry={speedKmh:0,maxSpeedKmh:0,elapsedSec:0,distanceM:0,targetDistanceM:2500,comboCount:0,comboTimer:0,nearMissTotal:0,airtimeSec:0,isAirborne:!1,groomFactor:1,iceFactor:0,carveIntensity:0,brakeIntensity:0,ghostDeltaSec:null,bestSprintSec:null};fps=60;drsScale=1;fpsFrameCount=0;fpsAccumSec=0;drsAccumFrames=0;drsAccumSec=0;lowFpsStreak=0;highFpsStreak=0;adaptiveQuality="high";rafId=0;lastNow=0;elapsedTotal=0;runElapsed=0;physicsAccum=0;menuFlyZ=0;nearMissFlash=0;goggleFrost=0;comboCount=0;comboTimer=0;nearMissTotal=0;endlessRunSeed=91504;boundResize;boundVisibility;constructor(t,s){this.canvas=t,this.renderer=new Be({canvas:t,antialias:!1,powerPreference:"high-performance",stencil:!1});const e=this.renderer.getContext(),i=e.getExtension("WEBGL_debug_renderer_info"),o=i?String(e.getParameter(i.UNMASKED_RENDERER_WEBGL)||""):"";this.isSoftwareGpu=/swiftshader|llvmpipe|software/i.test(o),this.isMobileDevice=/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent||"")||typeof navigator<"u"&&navigator.maxTouchPoints>0&&Math.min(window.innerWidth,window.innerHeight)<920;const a=this.isMobileDevice?"performance":"high";this.settings={focalMm:18,distortion:.55,bloom:.78,filmGrain:.3,volume:.72,gogglesEnabled:!0,visorSnow:1.5,quality:a,drsEnabled:!0,showPerfStats:!1,headlamp:1,language:As(),touchSensitivity:1,timeOfDay:dt[this.selectedTrackId].defaultTime,weather:"clear"};for(let h=0;h<Z;h++)this.visorFlakes.push(new yt(0,0,.01,0)),this.flakeAge[h]=99,this.flakeLife[h]=1;this.postState={time:0,speedKmh:0,nearMissFlash:0,distortion:this.settings.distortion,bloomScale:this.settings.bloom,filmGrain:this.settings.filmGrain,gogglesEnabled:this.settings.gogglesEnabled,visorSnow:this.settings.visorSnow,goggleFrost:0,visorFlakes:this.visorFlakes,bloomStrength:.48,bloomThreshold:1.16,exposure:1.02,gradeTint:new P(1,1,1)},this.renderer.toneMapping=Ge,this.scene=new ie,this.pbr=new xs(this.renderer),this.scene.environment=this.pbr.envMap,this.track=new ns(this.selectedTrackId),this.atmosphere=new es,this.atmosphere.addToScene(this.scene),this.physics=new Ue,this.helmetCam=new We(window.innerWidth/Math.max(1,window.innerHeight)),this.helmetCam.addToScene(this.scene),this.scene.add(this.helmetCam.camera),this.skiRig=new Oe(this.pbr),this.skiRig.attachToCamera(this.helmetCam.camera);const n=Xe(this.atmosphere.uniforms,this.physics.trailA,this.physics.trailB,this.physics.trailBounds);this.terrain=new ls(n),this.scene.add(this.terrain.mesh),this.environment=new Ss(this.atmosphere.uniforms),this.scene.add(this.environment.group);const r=this.environment.treeShadows;n.uniforms.uTreeShadowMap={value:r.texture},n.uniforms.uTreeShadowBounds={value:r.bounds},n.uniforms.uTreeShadows=r.enabled,this.particles=new Cs(this.atmosphere.uniforms),this.scene.add(this.particles.group),this.ghost=new qe,this.scene.add(this.ghost.meshGroup);const c=this.computeEffectiveDpr();this.renderer.setPixelRatio(c),this.renderer.setSize(window.innerWidth,window.innerHeight,!1),this.postProcessor=new Ve(this.renderer,Math.floor(window.innerWidth*c),Math.floor(window.innerHeight*c)),this.sound=new He,this.sound.setVolume(this.settings.volume),this.input=new Ts(t,{onRestart:()=>{this.state!=="menu"&&this.startRun(this.selectedTrackId)},onTogglePause:()=>this.togglePause(),onCycleWeather:()=>this.cycleWeather(),onAnyInteraction:()=>this.sound.unlock(),onFirstTouch:()=>this.hud.dismissGestureHint()}),this.input.touchSensitivity=this.settings.touchSensitivity,this.hud=new ts(s,this.settings,this.selectedTrackId,this.input.isTouchDevice||this.isMobileDevice,this.collectTrackBestTimes(),{onStartRun:h=>this.startRun(h),onSelectTrack:h=>this.previewTrackInMenu(h),onResume:()=>this.resumeRun(),onRestart:()=>this.startRun(this.selectedTrackId),onReturnToMenu:()=>this.returnToMenu(),onTogglePause:()=>this.togglePause(),onCycleWeather:()=>this.cycleWeather(),onSelectWeather:h=>this.setWeather(h),onSelectTime:h=>this.setTimeOfDay(h),onSettingsChange:h=>this.updateSettings(h)}),this.applyQuality(this.settings.quality),this.atmosphere.setPreset(this.settings.timeOfDay,!0),this.atmosphere.weather=this.settings.weather,this.particles.setWeather(this.settings.weather),this.physics.reset(this.track),this.terrain.forceRebuild(this.track,0),this.environment.reset(this.track,0),this.particles.reset(),this.hud.setState("menu",this.selectedTrackId,this.ghost.bestTimeSec),this.skiRig.group.visible=!1,this.boundResize=()=>this.handleResize(),this.boundVisibility=()=>{document.hidden&&this.state==="playing"&&this.togglePause()},window.addEventListener("resize",this.boundResize),document.addEventListener("visibilitychange",this.boundVisibility),this.lastNow=performance.now(),this.rafId=requestAnimationFrame(h=>this.frame(h))}collectTrackBestTimes(){const t={};for(const s of Gt)t[s]=this.ghost.getBestTimeForTrack(s);return t}computeEffectiveDpr(){if(this.isSoftwareGpu)return 1;const t=window.devicePixelRatio||1;let s=1.5;return this.isMobileDevice?s=this.settings.quality==="ultra"?1.5:this.settings.quality==="high"?1.4:1.25:s=this.settings.quality==="ultra"?2:this.settings.quality==="high"?1.5:1.1,Math.min(t,s)}previewTrackInMenu(t){this.selectedTrackId=t;const s=dt[t];this.mode=s.mode,this.hud.syncTrackUI(t),this.track.configure(t,s.seed),this.ghost.selectTrack(t),this.menuFlyZ=0,this.terrain.forceRebuild(this.track,0),this.environment.reset(this.track,0)}startRun(t){this.sound.unlock(),this.selectedTrackId=t;const s=dt[t];this.mode=s.mode,this.hud.syncTrackUI(t),s.mode==="sprint"?this.track.configure(t,s.seed):(this.endlessRunSeed=this.endlessRunSeed+7919>>>0,this.track.configure(t,this.endlessRunSeed)),this.physics.reset(this.track),this.helmetCam.reset(this.physics),this.skiRig.reset(),this.terrain.forceRebuild(this.track,this.physics.z),this.environment.reset(this.track,this.physics.z),this.particles.reset(),this.ghost.startRun(t,s.mode==="sprint"),this.clearVisorFlakes(),this.runElapsed=0,this.physicsAccum=0,this.nearMissFlash=0,this.goggleFrost=0,this.comboCount=0,this.comboTimer=0,this.nearMissTotal=0,this.input.resetAll(),this.skiRig.group.visible=!0,this.state="playing",this.sound.setMuted(!1),document.activeElement?.blur?.(),this.hud.setState("playing",this.selectedTrackId,this.ghost.bestTimeSec),this.hud.showFirstRunGestureHint()}togglePause(){this.state==="playing"?(this.state="paused",this.input.resetAll(),this.sound.setMuted(!0),this.hud.setState("paused",this.selectedTrackId,this.ghost.bestTimeSec)):this.state==="paused"&&this.resumeRun()}returnToMenu(){this.input.resetAll(),this.sound.setMuted(!1),this.state="menu",this.skiRig.group.visible=!1,this.hud.setState("menu",this.selectedTrackId,this.ghost.bestTimeSec)}resumeRun(){this.state==="paused"&&(this.sound.unlock(),this.state="playing",this.sound.setMuted(!1),this.lastNow=performance.now(),document.activeElement?.blur?.(),this.hud.setState("playing",this.selectedTrackId,this.ghost.bestTimeSec))}cycleWeather(){this.setWeather(Bt[(Bt.indexOf(this.settings.weather)+1)%Bt.length])}setWeather(t){this.settings.weather=t,this.atmosphere.weather=t,this.particles.setWeather(t),this.hud.syncWeatherUI(t)}setTimeOfDay(t){this.settings.timeOfDay=t,this.atmosphere.setPreset(t,!1),this.hud.syncTimeUI(t)}updateSettings(t){if(Object.assign(this.settings,t),t.language!==void 0){try{localStorage.setItem(xe,t.language)}catch{}this.hud.syncLanguage()}(t.gogglesEnabled===!1||t.visorSnow===0)&&(this.goggleFrost=0,this.clearVisorFlakes()),t.volume!==void 0&&this.sound.setVolume(t.volume),t.touchSensitivity!==void 0&&(this.input.touchSensitivity=t.touchSensitivity),t.weather!==void 0&&this.setWeather(t.weather),t.timeOfDay!==void 0&&this.setTimeOfDay(t.timeOfDay),t.quality!==void 0&&this.applyQuality(t.quality),t.drsEnabled===!1&&this.drsScale!==1?(this.drsScale=1,this.adaptiveQuality=this.settings.quality,this.applyAdaptiveQuality(this.adaptiveQuality),this.handleResize()):t.drsEnabled===!1&&this.adaptiveQuality!==this.settings.quality&&(this.adaptiveQuality=this.settings.quality,this.applyAdaptiveQuality(this.adaptiveQuality)),t.drsEnabled===!0&&(this.lowFpsStreak=0,this.highFpsStreak=0),t.showPerfStats!==void 0&&this.hud.updatePerfStats(this.fps,t.showPerfStats),this.hud.syncSettings(t)}applyQuality(t){this.adaptiveQuality=t,this.applyAdaptiveQuality(t),this.drsScale=1,this.lowFpsStreak=0,this.highFpsStreak=0,this.handleResize()}applyAdaptiveQuality(t){this.postProcessor.setQuality(t),this.environment.setQuality(t,this.track,this.helmetCam.camera.position.z),this.particles.setQuality(t)}handleResize(){const t=Math.max(1,window.innerWidth),s=Math.max(1,window.innerHeight),e=this.computeEffectiveDpr();this.renderer.setPixelRatio(e),this.renderer.setSize(t,s,!1),this.helmetCam.resize(t/s),this.postProcessor.resize(Math.max(2,Math.floor(t*e*this.drsScale)),Math.max(2,Math.floor(s*e*this.drsScale)))}clearVisorFlakes(){for(let t=0;t<Z;t++)this.flakeAge[t]=99,this.flakeLife[t]=1,this.visorFlakes[t].set(0,0,.01,0);this.flakeSpawnAccum=0}spawnVisorFlakes(t,s){for(let e=0;e<t;e++){const i=this.flakeCursor;this.flakeCursor=(this.flakeCursor+1)%Z;const o=Math.random()*Math.PI*2,a=this.settings.visorSnow,n=a>1.35?(a-1.35)/.65:0,r=k(.18+n*.52,0,.7),c=s&&Math.random()<r,h=c?.43-n*.12+Math.random()*(.16-n*.04):.62+Math.random()*.3,l=Math.cos(o),d=Math.sin(o),m=k(.5+l*h*.52,.04,.96),p=k(.5+d*h*.5,.05,.95);this.flakeAge[i]=0,this.flakeLife[i]=(2.4+Math.random()*1.8)*(.72+a*.32),this.flakeRadius[i]=c?(.0075+Math.random()*.005)*(.82+a*.28):(.009+Math.random()*.0075)*(.82+a*.28),this.flakeDirX[i]=l,this.flakeDirY[i]=d,this.visorFlakes[i].set(m,p,this.flakeRadius[i],.01)}}updateVisorFlakes(t,s,e){if(!this.settings.gogglesEnabled||this.settings.visorSnow<=0||this.state!=="playing"){for(let l=0;l<Z;l++)this.visorFlakes[l].w=0;return}const i=this.settings.visorSnow,o=this.settings.weather==="clear"?.12:this.settings.weather==="snowfall"?.48:this.settings.weather==="heavy_snow"?.72:this.settings.weather==="blizzard"?.92:.12,a=i*(this.physics.hockeyStopWall*2.1+(1-this.physics.groomFactor)*this.physics.carveIntensity*1.15+o);this.flakeSpawnAccum+=a*t*e;const n=1.55-i*.4;this.flakeSpawnAccum>=n&&(this.flakeSpawnAccum-=n,this.spawnVisorFlakes(1,this.physics.hockeyStopWall>.35));const r=k((s-38)/92,0,1.25),c=1+r*.95,h=.014+r*.055;for(let l=0;l<Z;l++){const d=this.flakeAge[l]+t*c;this.flakeAge[l]=d;const m=this.flakeLife[l],p=this.visorFlakes[l];if(d>=m){p.w=0;continue}const w=d/m;p.x+=this.flakeDirX[l]*h*t,p.y+=(this.flakeDirY[l]*h-.006)*t;const S=Math.min(1,w*8),f=Math.pow(1-w,1.35);p.z=this.flakeRadius[l]*(.92+.15*(1-w)),p.w=S*f*.76*e}}updatePerfAndDrs(t){if(this.fpsFrameCount++,this.fpsAccumSec+=t,this.fpsAccumSec>=.25&&(this.fps=Math.round(this.fpsFrameCount/this.fpsAccumSec),this.settings.showPerfStats&&this.hud.updatePerfStats(this.fps,!0),this.fpsFrameCount=0,this.fpsAccumSec=0),!this.settings.drsEnabled||this.isSoftwareGpu||this.state!=="playing"){this.drsAccumFrames=0,this.drsAccumSec=0;return}if(this.drsAccumFrames++,this.drsAccumSec+=t,this.drsAccumSec>=1){const s=this.drsAccumFrames/this.drsAccumSec;this.drsAccumFrames=0,this.drsAccumSec=0,s<56?(this.lowFpsStreak++,this.highFpsStreak=0,this.lowFpsStreak>=2&&(this.adaptiveQuality==="ultra"&&this.settings.quality==="ultra"?(this.adaptiveQuality="high",this.applyAdaptiveQuality(this.adaptiveQuality)):this.adaptiveQuality==="high"&&this.settings.quality!=="performance"?(this.adaptiveQuality="performance",this.applyAdaptiveQuality(this.adaptiveQuality)):this.drsScale>.72&&(this.drsScale=this.drsScale>.9?.85:.72,this.handleResize()),this.lowFpsStreak=0)):s>60?(this.highFpsStreak++,this.lowFpsStreak=0,this.highFpsStreak>=3&&(this.drsScale<1?(this.drsScale=this.drsScale<.8?.85:1,this.handleResize()):this.adaptiveQuality==="performance"&&this.settings.quality!=="performance"?(this.adaptiveQuality="high",this.applyAdaptiveQuality(this.adaptiveQuality)):this.adaptiveQuality==="high"&&this.settings.quality==="ultra"&&(this.adaptiveQuality="ultra",this.applyAdaptiveQuality(this.adaptiveQuality)),this.highFpsStreak=0)):(this.lowFpsStreak=0,this.highFpsStreak=0)}}get headlampIntensity(){const t=this.track.config.hasStreetLamps?.58:1;return this.atmosphere.currentNightFactor*this.settings.headlamp*t}frame(t){this.rafId=requestAnimationFrame(i=>this.frame(i));const s=Math.max(.001,(t-this.lastNow)/1e3),e=k(s,.001,.05);this.lastNow=t,this.elapsedTotal+=e,this.state==="menu"?this.updateMenuFlyover(e):this.state==="playing"?this.updatePlaying(e):this.state==="paused"?(this.helmetCam.update(e,this.elapsedTotal,this.physics,this.settings,this.headlampIntensity),this.atmosphere.update(e,this.elapsedTotal,this.helmetCam,this.track),this.particles.updateAir(e),this.sound.updateContinuous(this.physics,!1)):(this.physics.step(e,this.input,this.track,this.environment.activeObstacles),this.helmetCam.update(e,this.elapsedTotal,this.physics,this.settings,this.headlampIntensity),this.atmosphere.update(e,this.elapsedTotal,this.helmetCam,this.track),this.particles.update(e,this.physics),this.sound.updateContinuous(this.physics,!1)),this.postState.time=this.elapsedTotal,this.postState.speedKmh=this.state==="playing"?this.physics.speedKmh:20,this.postState.nearMissFlash=this.nearMissFlash,this.postState.distortion=this.settings.distortion,this.postState.bloomScale=this.settings.bloom,this.postState.filmGrain=this.settings.filmGrain,this.postState.gogglesEnabled=this.settings.gogglesEnabled&&this.state!=="menu",this.postState.visorSnow=this.settings.visorSnow,this.postState.goggleFrost=this.goggleFrost,this.postState.bloomStrength=this.atmosphere.currentBloomStrength,this.postState.bloomThreshold=this.atmosphere.currentBloomThreshold,this.postState.exposure=this.atmosphere.currentExposure,this.postState.gradeTint.copy(this.atmosphere.currentGradeTint),this.environment.treeShadows.update(),this.postProcessor.render(this.scene,this.helmetCam.camera,this.postState),this.updatePerfAndDrs(s)}updateMenuFlyover(t){this.menuFlyZ-=16*t,this.menuFlyZ<-1400&&(this.menuFlyZ=0);const s=this.track.getCenterX(this.menuFlyZ),e=Math.sin(this.elapsedTotal*.45)*4.5,i=s+e,o=this.track.getBaseHeight(i,this.menuFlyZ)+4.4,a=this.menuFlyZ-38,n=this.track.getCenterX(a),r=this.track.getBaseHeight(n,a)+1.8;this.terrain.update(this.track,this.menuFlyZ),this.environment.update(this.track,i,o,this.menuFlyZ),this.helmetCam.camera.position.set(i,o,this.menuFlyZ),this.helmetCam.camera.lookAt(n,r,a),this.helmetCam.headlampPos.set(i,o+.2,this.menuFlyZ),this.helmetCam.headlampDir.set(n-i,r-o-1.2,a-this.menuFlyZ).normalize(),this.helmetCam.headlampIntensity=this.headlampIntensity,this.helmetCam.headlamp.intensity=this.headlampIntensity*3.2,this.helmetCam.headlamp.position.copy(this.helmetCam.headlampPos),this.helmetCam.headlampTarget.position.copy(this.helmetCam.headlampPos).addScaledVector(this.helmetCam.headlampDir,25),this.helmetCam.headlampTarget.updateMatrixWorld(),this.helmetCam.lightConeGroup.visible=!1,this.atmosphere.update(t,this.elapsedTotal,this.helmetCam,this.track),this.particles.updateAir(t),this.sound.updateContinuous(this.physics,!1)}updatePlaying(t){this.input.update(t),this.runElapsed+=t,this.physicsAccum=Math.min(this.physicsAccum+t,.05);let s=0,e=!1;for(;this.physicsAccum>=te;){if(this.physics.clearEvents(),this.physics.step(te,this.input,this.track,this.environment.activeObstacles),this.physicsAccum-=te,this.physics.events.jumped&&(e=!0),this.physics.events.landedImpact>s&&(s=this.physics.events.landedImpact),this.physics.events.nearMiss){const h=this.physics.events.nearMiss;this.comboCount=this.comboTimer>0?this.comboCount+1:1,this.comboTimer=4.2,this.nearMissTotal++,this.nearMissFlash=1,this.helmetCam.applyNearMiss(h.side,h.closeness),this.sound.playNearMiss(h.side,h.closeness),this.input.haptic([12,24,18]),this.hud.showNearMiss(this.comboCount)}if(this.physics.events.crashed){this.helmetCam.applyCrash(),this.sound.playCrash(),this.input.haptic([45,30,70]),this.finishRun(!0);return}}e&&(this.sound.playJump(),this.input.haptic(12)),s>0&&(this.physics.events.landedImpact=s,this.skiRig.triggerLanding(s),this.particles.emitLandingBurst(this.physics.x,this.physics.y,this.physics.z,this.physics.vx,this.physics.vz,this.physics.yaw,s,this.physics.groomFactor),this.settings.gogglesEnabled&&this.settings.visorSnow>0&&this.spawnVisorFlakes(s>.55?2:1,!0),this.sound.playLanding(s),this.input.haptic(Math.round(16+s*26))),this.nearMissFlash=Math.max(0,this.nearMissFlash-t*3.1),this.comboTimer>0&&(this.comboTimer=Math.max(0,this.comboTimer-t),this.comboTimer===0&&(this.comboCount=0));const i=this.settings.timeOfDay==="frost34"?.14:this.settings.weather==="snowfall"?.08:this.settings.weather==="heavy_snow"?.13:this.settings.weather==="blizzard"?.18:.02,o=.1+.9*Math.min(this.runElapsed/22,1),a=this.settings.visorSnow*i*o;if(!this.settings.gogglesEnabled||this.settings.visorSnow<=0)this.goggleFrost=0;else if(this.physics.goggleSplashRate>.16)this.goggleFrost=k(this.goggleFrost+this.physics.goggleSplashRate*t*.45*o,a,.78*o);else{const h=.22+k((this.physics.speedKmh-45)/100,0,.35);this.goggleFrost=Math.max(a,this.goggleFrost-t*h)}this.updateVisorFlakes(t,this.physics.speedKmh,o),this.terrain.update(this.track,this.physics.z),this.helmetCam.update(t,this.elapsedTotal,this.physics,this.settings,this.headlampIntensity),this.skiRig.update(t,this.physics),this.environment.update(this.track,this.helmetCam.camera.position.x,this.helmetCam.camera.position.y,this.helmetCam.camera.position.z),this.atmosphere.update(t,this.elapsedTotal,this.helmetCam,this.track),this.particles.update(t,this.physics),this.sound.updateContinuous(this.physics,!0);let n=null;this.mode==="sprint"?(this.ghost.recordStep(t,this.runElapsed,this.physics.x,this.physics.y,this.physics.z,this.physics.yaw),n=this.ghost.updatePlayback(this.runElapsed,this.physics.x,this.physics.z,!0)):this.ghost.meshGroup.visible=!1;const r=this.track.config.targetDistanceM,c=Math.max(0,-this.physics.z);this.telemetry.speedKmh=this.physics.speedKmh,this.telemetry.maxSpeedKmh=this.physics.maxSpeedKmh,this.telemetry.elapsedSec=this.runElapsed,this.telemetry.distanceM=c,this.telemetry.targetDistanceM=r,this.telemetry.comboCount=this.comboCount,this.telemetry.comboTimer=this.comboTimer,this.telemetry.nearMissTotal=this.nearMissTotal,this.telemetry.airtimeSec=this.physics.totalAirtime,this.telemetry.isAirborne=this.physics.isAirborne,this.telemetry.groomFactor=this.physics.groomFactor,this.telemetry.iceFactor=this.physics.iceFactor,this.telemetry.carveIntensity=this.physics.carveIntensity,this.telemetry.brakeIntensity=this.physics.brake,this.telemetry.ghostDeltaSec=n,this.telemetry.bestSprintSec=this.ghost.bestTimeSec,this.hud.updateTelemetry(this.telemetry,this.mode),this.mode==="sprint"&&r>0&&c>=r&&(this.sound.playFinishChime(),this.finishRun(!1))}finishRun(t){this.state=t?"crashed":"finished",this.input.resetAll();let s=!1;!t&&this.mode==="sprint"&&(s=this.ghost.commitSprintFinish(this.runElapsed),s&&this.hud.syncTrackBestTimes(this.collectTrackBestTimes())),this.telemetry.distanceM=Math.max(0,-this.physics.z),this.telemetry.elapsedSec=this.runElapsed,this.telemetry.maxSpeedKmh=this.physics.maxSpeedKmh,this.telemetry.nearMissTotal=this.nearMissTotal,this.telemetry.bestSprintSec=this.ghost.bestTimeSec,this.hud.setState(this.state,this.selectedTrackId,this.ghost.bestTimeSec,{crashed:t,newRecord:s,mode:this.mode,telemetry:this.telemetry})}dispose(){cancelAnimationFrame(this.rafId),window.removeEventListener("resize",this.boundResize),document.removeEventListener("visibilitychange",this.boundVisibility),this.input.dispose(this.canvas),this.hud.dispose(),this.terrain.dispose(),this.environment.dispose(),this.particles.dispose(),this.atmosphere.dispose(),this.helmetCam.dispose(),this.skiRig.dispose(),this.ghost.dispose(),this.pbr.dispose(),this.postProcessor.dispose(),this.renderer.dispose()}}const Te=document.getElementById("game-canvas"),Ae=document.getElementById("ui-root");if(!Te||!Ae)throw new Error("ALPINE SKI // −34°: missing #game-canvas or #ui-root");new Ps(Te,Ae);
