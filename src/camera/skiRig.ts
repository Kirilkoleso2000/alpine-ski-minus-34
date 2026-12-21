import * as THREE from 'three';
import { clamp, lerp } from '../core/rng';
import { SkiPhysics } from '../physics/skiPhysics';

/**
 * First-person 3D twin-tip alpine skis and carbon ski poles rendered in the lower frame.
 * Features upturned curved ski shovels, gleaming metallic steel edges, procedural topsheet graphics,
 * edging roll, corduroy chatter, deep powder sink, hockey-stop twist, and airtime tip-up lift.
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
    const topsheetTex = this.createTopsheetTexture();

    this.topsheetMat = new THREE.MeshStandardMaterial({
      map: topsheetTex,
      roughness: 0.42,
      metalness: 0.12,
    });

    // High-sheen brushed steel edges that catch crisp sun & headlamp specular glints
    this.edgeMat = new THREE.MeshStandardMaterial({
      color: 0xe6f1fc,
      roughness: 0.12,
      metalness: 0.92,
      emissive: 0x162230,
      emissiveIntensity: 0.35,
    });

    const poleShaftMat = new THREE.MeshStandardMaterial({
      color: 0x161b22,
      roughness: 0.35,
      metalness: 0.65,
    });

    const gripMat = new THREE.MeshStandardMaterial({
      color: 0x0e1116,
      roughness: 0.85,
      metalness: 0.05,
    });

    const accentMat = new THREE.MeshStandardMaterial({
      color: 0xff4d1a, // Alpine race international orange
      roughness: 0.4,
      metalness: 0.1,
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

    this.leftSkiPivot.position.set(-0.24, -1.16, -0.25);
    this.rightSkiPivot.position.set(0.24, -1.16, -0.25);
    this.group.add(this.leftSkiPivot, this.rightSkiPivot);

    // Build Left & Right Carbon Poles peeking naturally into bottom corners
    const buildPole = (side: -1 | 1): THREE.Group => {
      const pole = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0065, 1.15, 10), poleShaftMat);
      shaft.position.set(0, -0.45, 0);
      pole.add(shaft);

      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.015, 0.16, 10), gripMat);
      grip.position.set(0, 0.08, 0);
      pole.add(grip);

      const strapBand = new THREE.Mesh(new THREE.CylinderGeometry(0.0185, 0.0185, 0.025, 10), accentMat);
      strapBand.position.set(0, 0.13, 0);
      pole.add(strapBand);

      const basket = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.007, 6, 14), gripMat);
      basket.rotation.x = Math.PI * 0.5;
      basket.position.set(0, -0.96, 0);
      pole.add(basket);

      // Subtle glove cuff silhouette at hand grip
      const glove = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), gripMat);
      glove.scale.set(0.9, 1.15, 1.3);
      glove.position.set(side * 0.01, 0.06, 0.02);
      pole.add(glove);

      return pole;
    };

    this.leftPolePivot.add(buildPole(-1));
    this.rightPolePivot.add(buildPole(1));

    this.leftPolePivot.position.set(-0.56, -0.48, -0.58);
    this.rightPolePivot.position.set(0.56, -0.48, -0.58);
    this.group.add(this.leftPolePivot, this.rightPolePivot);

    // Ensure skis render cleanly with no frustum culling glitches
    this.group.traverse((obj) => {
      obj.frustumCulled = false;
    });
  }

  /**
   * Procedural curved alpine ski mesh extending forward along -Z with upturned shovel tip.
   */
  private createSkiGeometry(): THREE.BufferGeometry {
    const segsZ = 24;
    const skiLength = 1.65; // visible forward portion from boots to upturned nose
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    // Profile cross-section: 4 vertices per slice (bottom-left, top-left, top-right, bottom-right)
    for (let i = 0; i <= segsZ; i++) {
      const t = i / segsZ; // 0 = under boot, 1 = ski tip
      const z = -t * skiLength;

      // Realistic alpine sidecut width (waist narrower, shovel wider, tapered rounded tip)
      let halfW = 0.048 + Math.pow(t, 1.6) * 0.022;
      if (t > 0.82) {
        const tipT = (t - 0.82) / 0.18;
        halfW *= Math.sqrt(Math.max(0.02, 1.0 - tipT * tipT));
      }

      // Rocker / upturned curved shovel tip
      const tipCurve = t > 0.72 ? Math.pow((t - 0.72) / 0.28, 2.25) * 0.135 : 0;
      const camber = Math.sin(t * Math.PI) * 0.008;
      const yBase = tipCurve + camber;
      const thickness = lerp(0.017, 0.007, t);

      // 4 vertices for top & side bevels
      positions.push(
        -halfW, yBase, z, // 0: outer-left bottom
        -halfW * 0.86, yBase + thickness, z, // 1: top-left
        halfW * 0.86, yBase + thickness, z, // 2: top-right
        halfW, yBase, z // 3: outer-right bottom
      );

      uvs.push(0.0, t, 0.12, t, 0.88, t, 1.0, t);
    }

    for (let i = 0; i < segsZ; i++) {
      const r0 = i * 4;
      const r1 = (i + 1) * 4;
      // Left bevel (normal points -X/+Y)
      indices.push(r0 + 0, r0 + 1, r1 + 1, r0 + 0, r1 + 1, r1 + 0);
      // Top surface (normal points +Y)
      indices.push(r0 + 1, r0 + 2, r1 + 2, r0 + 1, r1 + 2, r1 + 1);
      // Right bevel (normal points +X/+Y)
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
   * Gleaming metallic steel strips running along both left & right ski edges.
   */
  private createSkiEdgesGeometry(): THREE.BufferGeometry {
    const segsZ = 24;
    const skiLength = 1.65;
    const positions: number[] = [];
    const indices: number[] = [];

    const buildSide = (side: -1 | 1): void => {
      const baseOffset = positions.length / 3;
      for (let i = 0; i <= segsZ; i++) {
        const t = i / segsZ;
        const z = -t * skiLength;
        let halfW = 0.048 + Math.pow(t, 1.6) * 0.022;
        if (t > 0.82) {
          const tipT = (t - 0.82) / 0.18;
          halfW *= Math.sqrt(Math.max(0.02, 1.0 - tipT * tipT));
        }
        const tipCurve = t > 0.72 ? Math.pow((t - 0.72) / 0.28, 2.25) * 0.135 : 0;
        const camber = Math.sin(t * Math.PI) * 0.008;
        const yBase = tipCurve + camber;

        const xOuter = side * (halfW + 0.003);
        const xInner = side * (halfW - 0.004);
        positions.push(
          xOuter, yBase - 0.002, z,
          xOuter, yBase + 0.0055, z,
          xInner, yBase + 0.0065, z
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
   * Procedural high-contrast carbon + alpine orange ski topsheet texture.
   */
  private createTopsheetTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    // Deep brushed carbon slate base
    ctx.fillStyle = '#151a22';
    ctx.fillRect(0, 0, 128, 512);

    // Subtle carbon diagonal weave texture
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.lineWidth = 2;
    for (let y = -128; y < 640; y += 10) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(128, y + 80);
      ctx.stroke();
    }

    // Crisp alpine white center racing stripe
    ctx.fillStyle = '#e5edf5';
    ctx.fillRect(59, 60, 10, 390);

    // International safety orange nose tip graphic (UV t=1 is top/bottom depending on flipY; canvas y=0 is t=1)
    ctx.fillStyle = '#ff4d1a';
    ctx.fillRect(0, 0, 128, 125);

    // Diagonal technical slash across shovel
    ctx.fillStyle = '#151a22';
    ctx.beginPath();
    ctx.moveTo(0, 92);
    ctx.lineTo(128, 128);
    ctx.lineTo(128, 148);
    ctx.lineTo(0, 112);
    ctx.closePath();
    ctx.fill();

    // Technical markings
    ctx.fillStyle = '#0c1016';
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('-34°', 64, 64);

    // Silver-white side edge pinstripes
    ctx.fillStyle = 'rgba(220, 234, 248, 0.6)';
    ctx.fillRect(6, 125, 4, 380);
    ctx.fillRect(118, 125, 4, 380);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  public attachToCamera(camera: THREE.Camera): void {
    camera.add(this.group);
  }

  public update(dt: number, physics: SkiPhysics): void {
    const smooth = clamp(dt * 12.0, 0, 1);

    this.animRoll = lerp(this.animRoll, physics.edgeAngle, smooth);
    this.animSkid = lerp(this.animSkid, physics.skidAngle, smooth);
    this.animTuck = lerp(this.animTuck, physics.tuck, clamp(dt * 9.0, 0, 1));

    // Sink skis deeper into fluffy powder vs riding high on crisp groomed corduroy
    const targetSink = physics.isAirborne ? -0.14 : (1.0 - physics.groomFactor) * 0.14;
    this.animSink = lerp(this.animSink, targetSink, clamp(dt * 8.0, 0, 1));

    // Dramatic tip-up pitch lift when airborne!
    const targetAirPitch = physics.isAirborne
      ? clamp(0.24 + physics.vy * 0.025, 0.08, 0.42)
      : 0.0;
    this.animAirPitch = lerp(this.animAirPitch, targetAirPitch, clamp(dt * 7.5, 0, 1));

    // High-frequency ski-tip vibration on hard groomed corduroy
    this.chatterPhase += dt * (44.0 + physics.speed * 2.5);
    const chatterAmp = !physics.isAirborne
      ? physics.groomFactor *
        clamp(physics.speedKmh / 95, 0.1, 1.0) *
        (0.008 + physics.carveIntensity * 0.015)
      : 0.002;
    const leftChatter = Math.sin(this.chatterPhase) * chatterAmp;
    const rightChatter = Math.sin(this.chatterPhase * 1.13 + 1.2) * chatterAmp;

    // Position skis in lower viewport (pulled slightly closer & higher visually when tucked)
    const baseY = -0.98 - this.animSink + this.animTuck * 0.18;
    const baseZ = -0.22 + this.animTuck * 0.06;
    const stance = lerp(0.24, 0.19, this.animTuck);

    // Carving leans both skis strongly onto their metallic edges!
    const skiRoll = -this.animRoll * 0.52;
    // Ski yaw shifts with carving arc + sideways hockey-stop drift
    const skiYaw = -this.animRoll * 0.16 - this.animSkid * 0.62;
    // Natural slight pitch following camera downward gaze + airtime lift
    const skiPitch = 0.24 + this.animAirPitch;

    // Outside ski leads slightly in a carve
    const leadOffset = this.animRoll * 0.06;

    this.leftSkiPivot.position.set(-stance, baseY + leftChatter, baseZ - leadOffset);
    this.leftSkiPivot.rotation.set(skiPitch + leftChatter * 2.5, skiYaw, skiRoll, 'YXZ');

    this.rightSkiPivot.position.set(stance, baseY + rightChatter, baseZ + leadOffset);
    this.rightSkiPivot.rotation.set(skiPitch + rightChatter * 2.5, skiYaw, skiRoll, 'YXZ');

    // Poles tuck tightly under arms during W tuck and stabilize during carving/airtime
    const poleX = lerp(0.56, 0.34, this.animTuck);
    const poleY = lerp(-0.46, -0.34, this.animTuck) + Math.sin(this.chatterPhase * 0.35) * 0.006;
    const poleZ = lerp(-0.56, -0.44, this.animTuck);
    const polePitch = lerp(-0.78, -1.25, this.animTuck) + this.animAirPitch * 0.45;
    const poleRoll = -this.animRoll * 0.14;

    this.leftPolePivot.position.set(-poleX, poleY, poleZ);
    this.leftPolePivot.rotation.set(polePitch, 0.14 - this.animTuck * 0.18, 0.22 + poleRoll);

    this.rightPolePivot.position.set(poleX, poleY, poleZ);
    this.rightPolePivot.rotation.set(polePitch, -0.14 + this.animTuck * 0.18, -0.22 + poleRoll);
  }
}
