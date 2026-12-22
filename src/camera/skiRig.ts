import * as THREE from 'three';
import { clamp, lerp } from '../core/rng';
import { SkiPhysics } from '../physics/skiPhysics';

/**
 * First-person 3D twin-tip alpine skis and carbon ski poles rendered in the lower frame.
 * Features high-resolution procedural carbon-weave + roughness map topsheets, upturned curved
 * ski shovels, gleaming brushed-steel edges that glint in sunlight & headlamp, symmetrical
 * HUD-clear carbon poles, edging roll, corduroy chatter, deep powder sink, and airtime lift.
 */
export class FirstPersonSkiRig {
  public readonly group = new THREE.Group();

  private readonly leftSkiPivot = new THREE.Group();
  private readonly rightSkiPivot = new THREE.Group();
  private readonly leftPolePivot = new THREE.Group();
  private readonly rightPolePivot = new THREE.Group();

  private readonly edgeMat: THREE.MeshStandardMaterial;
  private readonly topsheetMat: THREE.MeshStandardMaterial;

  private animRoll = 0;
  private animSkid = 0;
  private animSink = 0;
  private animAirPitch = 0;
  private animTuck = 0;
  private chatterPhase = 0;

  constructor() {
    const { colorTex, roughTex } = this.createTopsheetTextures();

    this.topsheetMat = new THREE.MeshStandardMaterial({
      map: colorTex,
      roughnessMap: roughTex,
      roughness: 0.9, // Modulated by roughTex (0.22 glossy graphics .. 0.68 matte carbon)
      metalness: 0.24,
    });

    // High-sheen brushed steel ski edges catching crisp HDR sun & headlamp specular glints
    this.edgeMat = new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      roughness: 0.11,
      metalness: 0.95,
      emissive: 0x1b2b3d,
      emissiveIntensity: 0.32,
    });

    const poleShaftMat = new THREE.MeshStandardMaterial({
      color: 0x171d26,
      roughness: 0.32,
      metalness: 0.72,
    });

    const gripMat = new THREE.MeshStandardMaterial({
      color: 0x0d1118,
      roughness: 0.84,
      metalness: 0.06,
    });

    const accentMat = new THREE.MeshStandardMaterial({
      color: 0xff4d1a,
      roughness: 0.38,
      metalness: 0.14,
    });

    // Build Left & Right Skis
    const skiGeo = this.createSkiGeometry();
    const edgeGeo = this.createSkiEdgesGeometry();

    const buildSki = (): THREE.Group => {
      const ski = new THREE.Group();
      const body = new THREE.Mesh(skiGeo, this.topsheetMat);
      const edges = new THREE.Mesh(edgeGeo, this.edgeMat);
      ski.add(body, edges);
      return ski;
    };

    const leftSki = buildSki();
    const rightSki = buildSki();
    this.leftSkiPivot.add(leftSki);
    this.rightSkiPivot.add(rightSki);

    this.leftSkiPivot.position.set(-0.23, -1.12, -0.24);
    this.rightSkiPivot.position.set(0.23, -1.12, -0.24);
    this.group.add(this.leftSkiPivot, this.rightSkiPivot);

    // Build Left & Right Carbon Ski Poles positioned cleanly inward of outer HUD plates
    const buildPole = (side: -1 | 1): THREE.Group => {
      const pole = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.006, 1.18, 10), poleShaftMat);
      shaft.position.set(0, -0.48, 0);
      pole.add(shaft);

      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.0165, 0.0145, 0.17, 10), gripMat);
      grip.position.set(0, 0.08, 0);
      pole.add(grip);

      const strapBand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0185, 0.0185, 0.028, 10),
        accentMat
      );
      strapBand.position.set(0, 0.14, 0);
      pole.add(strapBand);

      const collarRing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0155, 0.014, 0.018, 10),
        this.edgeMat
      );
      collarRing.position.set(0, -0.015, 0);
      pole.add(collarRing);

      const basket = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.007, 6, 14), gripMat);
      basket.rotation.x = Math.PI * 0.5;
      basket.position.set(0, -0.98, 0);
      pole.add(basket);

      // Subtle insulated ski-glove silhouette gripping pole handle
      const glove = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), gripMat);
      glove.scale.set(0.88, 1.12, 1.25);
      glove.position.set(side * 0.01, 0.06, 0.02);
      pole.add(glove);

      return pole;
    };

    this.leftPolePivot.add(buildPole(-1));
    this.rightPolePivot.add(buildPole(1));

    this.leftPolePivot.position.set(-0.46, -0.52, -0.58);
    this.rightPolePivot.position.set(0.46, -0.52, -0.58);
    this.group.add(this.leftPolePivot, this.rightPolePivot);

    this.group.traverse((obj) => {
      obj.frustumCulled = false;
    });
  }

  /**
   * Procedural curved alpine ski mesh extending forward along -Z with upturned rocker shovel.
   */
  private createSkiGeometry(): THREE.BufferGeometry {
    const segsZ = 28;
    const skiLength = 1.68;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i <= segsZ; i++) {
      const t = i / segsZ;
      const z = -t * skiLength;

      let halfW = 0.049 + Math.pow(t, 1.55) * 0.024;
      if (t > 0.81) {
        const tipT = (t - 0.81) / 0.19;
        halfW *= Math.sqrt(Math.max(0.02, 1.0 - tipT * tipT));
      }

      // Upturned shovel rocker + gentle underfoot camber
      const tipCurve = t > 0.70 ? Math.pow((t - 0.70) / 0.30, 2.2) * 0.142 : 0;
      const camber = Math.sin(t * Math.PI) * 0.008;
      const yBase = tipCurve + camber;
      const thickness = lerp(0.018, 0.007, t);

      positions.push(
        -halfW, yBase, z,
        -halfW * 0.84, yBase + thickness, z,
        halfW * 0.84, yBase + thickness, z,
        halfW, yBase, z
      );

      uvs.push(0.0, t, 0.14, t, 0.86, t, 1.0, t);
    }

    for (let i = 0; i < segsZ; i++) {
      const r0 = i * 4;
      const r1 = (i + 1) * 4;
      // Left bevel (CCW outward -X/+Y)
      indices.push(r0 + 0, r0 + 1, r1 + 1, r0 + 0, r1 + 1, r1 + 0);
      // Top surface (CCW outward +Y)
      indices.push(r0 + 1, r0 + 2, r1 + 2, r0 + 1, r1 + 2, r1 + 1);
      // Right bevel (CCW outward +X/+Y)
      indices.push(r0 + 2, r0 + 3, r1 + 3, r0 + 2, r1 + 3, r1 + 2);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  /**
   * Gleaming brushed-steel rails wrapping both edges of the curved ski shovel.
   */
  private createSkiEdgesGeometry(): THREE.BufferGeometry {
    const segsZ = 28;
    const skiLength = 1.68;
    const positions: number[] = [];
    const indices: number[] = [];

    const buildSide = (side: -1 | 1): void => {
      const baseOffset = positions.length / 3;
      for (let i = 0; i <= segsZ; i++) {
        const t = i / segsZ;
        const z = -t * skiLength;
        let halfW = 0.049 + Math.pow(t, 1.55) * 0.024;
        if (t > 0.81) {
          const tipT = (t - 0.81) / 0.19;
          halfW *= Math.sqrt(Math.max(0.02, 1.0 - tipT * tipT));
        }
        const tipCurve = t > 0.70 ? Math.pow((t - 0.70) / 0.30, 2.2) * 0.142 : 0;
        const camber = Math.sin(t * Math.PI) * 0.008;
        const yBase = tipCurve + camber;

        const xOuter = side * (halfW + 0.0042);
        const xInner = side * (halfW - 0.0055);
        positions.push(
          xOuter, yBase - 0.002, z,
          xOuter, yBase + 0.007, z,
          xInner, yBase + 0.0085, z
        );
      }

      for (let i = 0; i < segsZ; i++) {
        const r0 = baseOffset + i * 3;
        const r1 = baseOffset + (i + 1) * 3;
        if (side > 0) {
          indices.push(r0, r1, r1 + 1, r0, r1 + 1, r0 + 1);
          indices.push(r0 + 1, r1 + 1, r1 + 2, r0 + 1, r1 + 2, r0 + 2);
        } else {
          indices.push(r0, r1 + 1, r1, r0, r0 + 1, r1 + 1);
          indices.push(r0 + 1, r1 + 2, r1 + 1, r0 + 1, r0 + 2, r1 + 2);
        }
      }
    };

    buildSide(-1);
    buildSide(1);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  /**
   * High-resolution (256x1024) procedural carbon-weave alpine ski topsheet + roughness map.
   */
  private createTopsheetTextures(): {
    colorTex: THREE.CanvasTexture;
    roughTex: THREE.CanvasTexture;
  } {
    const w = 256;
    const h = 1024;

    const cCanvas = document.createElement('canvas');
    cCanvas.width = w;
    cCanvas.height = h;
    const ctx = cCanvas.getContext('2d')!;

    const rCanvas = document.createElement('canvas');
    rCanvas.width = w;
    rCanvas.height = h;
    const rCtx = rCanvas.getContext('2d')!;

    // Matte dark carbon-slate base
    ctx.fillStyle = '#11161f';
    ctx.fillRect(0, 0, w, h);
    rCtx.fillStyle = '#a8a8a8'; // Matte carbon roughness (~0.66)
    rCtx.fillRect(0, 0, w, h);

    // Woven diagonal carbon fiber micro-pattern
    ctx.strokeStyle = 'rgba(215, 232, 248, 0.055)';
    ctx.lineWidth = 3;
    rCtx.strokeStyle = '#707070';
    rCtx.lineWidth = 3;
    for (let y = -w; y < h + w; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y + 140);
      ctx.stroke();

      rCtx.beginPath();
      rCtx.moveTo(0, y);
      rCtx.lineTo(w, y + 140);
      rCtx.stroke();
    }

    // Glossy international-orange alpine race shovel graphic
    ctx.fillStyle = '#ff4b18';
    ctx.fillRect(0, 0, w, 255);
    rCtx.fillStyle = '#383838'; // Glossy clearcoat over race tip (~0.22)
    rCtx.fillRect(0, 0, w, 255);

    // Precision technical dark diagonal slash across shovel
    ctx.fillStyle = '#0e131b';
    ctx.beginPath();
    ctx.moveTo(0, 182);
    ctx.lineTo(w, 246);
    ctx.lineTo(w, 294);
    ctx.lineTo(0, 230);
    ctx.closePath();
    ctx.fill();

    // Subtle secondary race chevron
    ctx.fillStyle = '#edf4fa';
    ctx.beginPath();
    ctx.moveTo(0, 238);
    ctx.lineTo(w, 302);
    ctx.lineTo(w, 318);
    ctx.lineTo(0, 254);
    ctx.closePath();
    ctx.fill();

    // Crisp alpine center racing rib
    ctx.fillStyle = '#e2ecf6';
    ctx.fillRect(118, 280, 20, 720);
    rCtx.fillStyle = '#404040';
    rCtx.fillRect(118, 280, 20, 720);

    // Metallic titanium side pinstripes
    ctx.fillStyle = 'rgba(225, 238, 250, 0.72)';
    ctx.fillRect(14, 256, 7, 750);
    ctx.fillRect(w - 21, 256, 7, 750);

    // Clean technical nose typography
    ctx.fillStyle = '#0c1016';
    ctx.font = 'bold 52px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('−34°', w * 0.5, 134);

    ctx.fillStyle = 'rgba(12, 16, 22, 0.72)';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('ALPINE // GS', w * 0.5, 168);

    const colorTex = new THREE.CanvasTexture(cCanvas);
    colorTex.colorSpace = THREE.SRGBColorSpace;
    colorTex.anisotropy = 4;

    const roughTex = new THREE.CanvasTexture(rCanvas);
    roughTex.anisotropy = 4;

    return { colorTex, roughTex };
  }

  public attachToCamera(camera: THREE.Camera): void {
    camera.add(this.group);
  }

  public update(dt: number, physics: SkiPhysics): void {
    const smooth = clamp(dt * 12.0, 0, 1);

    this.animRoll = lerp(this.animRoll, physics.edgeAngle, smooth);
    this.animSkid = lerp(this.animSkid, physics.skidAngle, smooth);
    this.animTuck = lerp(this.animTuck, physics.tuck, clamp(dt * 9.0, 0, 1));

    // Sink skis deeper into fluffy off-piste powder vs riding high on crisp groomed corduroy
    const targetSink = physics.isAirborne ? -0.15 : (1.0 - physics.groomFactor) * 0.145;
    this.animSink = lerp(this.animSink, targetSink, clamp(dt * 8.0, 0, 1));

    // Dramatic tip-up pitch lift when launching off kickers!
    const targetAirPitch = physics.isAirborne
      ? clamp(0.25 + physics.vy * 0.026, 0.08, 0.44)
      : 0.0;
    this.animAirPitch = lerp(this.animAirPitch, targetAirPitch, clamp(dt * 7.5, 0, 1));

    // High-frequency ski-tip vibration on hard corduroy snowpack
    this.chatterPhase += dt * (44.0 + physics.speed * 2.5);
    const chatterAmp = !physics.isAirborne
      ? physics.groomFactor *
        clamp(physics.speedKmh / 95, 0.1, 1.0) *
        (0.0085 + physics.carveIntensity * 0.015)
      : 0.002;
    const leftChatter = Math.sin(this.chatterPhase) * chatterAmp;
    const rightChatter = Math.sin(this.chatterPhase * 1.13 + 1.2) * chatterAmp;

    const baseY = -0.96 - this.animSink + this.animTuck * 0.18;
    const baseZ = -0.22 + this.animTuck * 0.06;
    const stance = lerp(0.23, 0.185, this.animTuck);

    const skiRoll = -this.animRoll * 0.54;
    const skiYaw = -this.animRoll * 0.16 - this.animSkid * 0.62;
    const skiPitch = 0.24 + this.animAirPitch;
    const leadOffset = this.animRoll * 0.065;

    this.leftSkiPivot.position.set(-stance, baseY + leftChatter, baseZ - leadOffset);
    this.leftSkiPivot.rotation.set(skiPitch + leftChatter * 2.5, skiYaw, skiRoll, 'YXZ');

    this.rightSkiPivot.position.set(stance, baseY + rightChatter, baseZ + leadOffset);
    this.rightSkiPivot.rotation.set(skiPitch + rightChatter * 2.5, skiYaw, skiRoll, 'YXZ');

    // Symmetrical carbon ski poles visibly framing lower-mid flanks between skis and outer HUD cards
    const poleX = lerp(0.39, 0.29, this.animTuck);
    const poleY = lerp(-0.37, -0.30, this.animTuck) + Math.sin(this.chatterPhase * 0.35) * 0.005;
    const poleZ = lerp(-0.54, -0.44, this.animTuck);
    const polePitch = lerp(-0.62, -1.12, this.animTuck) + this.animAirPitch * 0.38;
    const poleRoll = -this.animRoll * 0.15;

    this.leftPolePivot.position.set(-poleX, poleY, poleZ);
    this.leftPolePivot.rotation.set(polePitch, 0.18 - this.animTuck * 0.16, 0.22 + poleRoll);

    this.rightPolePivot.position.set(poleX, poleY, poleZ);
    this.rightPolePivot.rotation.set(polePitch, -0.18 + this.animTuck * 0.16, -0.22 + poleRoll);
  }
}
