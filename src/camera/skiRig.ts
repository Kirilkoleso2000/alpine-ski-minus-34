import * as THREE from 'three';
import { clamp, lerp } from '../core/rng';
import { SkiPhysics } from '../physics/skiPhysics';
import { AlpinePbrAssets } from '../world/textures';

/**
 * Hero First-Person Rig:
 * - Sculpted 3D twin-tip alpine skis with rocker nose profile, beveled sidewalls, gleaming brushed
 *   steel edges (PMREM + dynamic streetlamp reflections), matte woven-carbon PBR topsheets,
 *   and dynamic clinging snow-dust crust along the ski edges that builds in powder & blows off at speed.
 * - Realistic carbon ski poles with ergonomic grips, wrist-strap loops, anodized collars, baskets,
 *   and anatomical technical winter ski-gloves & jacket cuffs entering the lower corners on tuck,
 *   hockey-stop braking, and landing balance.
 * - Expressive synchronized animations: 65-75° sideways hockey-stop slash, landing slap & forward
 *   pole balance impulse, aerodynamic racer tuck, carving edge roll, and corduroy chatter.
 */
export class FirstPersonSkiRig {
  public readonly group = new THREE.Group();

  private readonly leftSkiPivot = new THREE.Group();
  private readonly rightSkiPivot = new THREE.Group();
  private readonly leftPolePivot = new THREE.Group();
  private readonly rightPolePivot = new THREE.Group();

  private readonly topsheetMat: THREE.MeshStandardMaterial;
  private readonly edgeMat: THREE.MeshStandardMaterial;
  private readonly snowDustMat: THREE.MeshStandardMaterial;

  // Smooth body & equipment animation state
  private animRoll = 0;
  private animSkid = 0;
  private animSink = 0;
  private animAirPitch = 0;
  private animTuck = 0;
  private animBrake = 0;
  private landingSlap = 0; // Sharp ski-tip slap & pole balance pulse after touchdown
  private landingVibration = 0;
  private snowCling = 0.08; // 0..1 snow dust sticking to ski edges
  private chatterPhase = 0;

  constructor(pbr?: AlpinePbrAssets) {
    this.topsheetMat = new THREE.MeshStandardMaterial({
      map: pbr?.skiColorMap ?? null,
      roughnessMap: pbr?.skiRoughnessMap ?? null,
      normalMap: pbr?.skiNormalMap ?? null,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.92,
      metalness: 0.28,
      envMapIntensity: 1.25,
    });

    // High-sheen brushed steel edges catching PMREM sky, sun, and nearby Night Piste streetlamps!
    this.edgeMat = new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      roughness: 0.11,
      metalness: 0.96,
      envMapIntensity: 1.8,
      emissive: 0x121d2b,
      emissiveIntensity: 0.25,
    });

    // Dynamic snow-dust crust clinging to outer edges & upturned ski shovels
    this.snowDustMat = new THREE.MeshStandardMaterial({
      color: 0xf0f6ff,
      map: pbr?.skiSnowDustMap ?? null,
      alphaMap: pbr?.skiSnowDustMap ?? null,
      transparent: true,
      opacity: 0.08,
      roughness: 0.88,
      metalness: 0.02,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });

    const poleShaftMat = new THREE.MeshStandardMaterial({
      color: 0x161c26,
      roughness: 0.26,
      metalness: 0.78,
      envMapIntensity: 1.35,
    });

    const gripMat = new THREE.MeshStandardMaterial({
      color: 0x0d1118,
      roughness: 0.86,
      metalness: 0.05,
    });

    const accentMat = new THREE.MeshStandardMaterial({
      color: 0xd94318,
      roughness: 0.36,
      metalness: 0.18,
      envMapIntensity: 1.1,
    });

    const gloveMat = new THREE.MeshStandardMaterial({
      map: pbr?.gloveColorMap ?? null,
      normalMap: pbr?.gloveNormalMap ?? null,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughnessMap: pbr?.gloveRoughnessMap ?? null,
      roughness: 0.88,
      metalness: 0.06,
      envMapIntensity: 0.85,
    });

    const sleeveMat = new THREE.MeshStandardMaterial({
      color: 0x1c2635,
      map: pbr?.gloveColorMap ?? null,
      normalMap: pbr?.gloveNormalMap ?? null,
      roughness: 0.78,
      metalness: 0.08,
    });

    // 1. Build Sculpted Left & Right Rocker Skis with Metallic Edges & Dynamic Snow Dust Overlay
    const skiGeo = this.createSkiGeometry(0);
    const snowCrustGeo = this.createSkiGeometry(0.0022); // Micro-lifted conformal snow-dust shell
    const edgeGeo = this.createSkiEdgesGeometry();

    const buildSki = (): THREE.Group => {
      const ski = new THREE.Group();
      const body = new THREE.Mesh(skiGeo, this.topsheetMat);
      const edges = new THREE.Mesh(edgeGeo, this.edgeMat);
      const snowCrust = new THREE.Mesh(snowCrustGeo, this.snowDustMat);
      snowCrust.renderOrder = 3;
      ski.add(body, edges, snowCrust);
      return ski;
    };

    this.leftSkiPivot.add(buildSki());
    this.rightSkiPivot.add(buildSki());
    this.leftSkiPivot.position.set(-0.23, -1.12, -0.24);
    this.rightSkiPivot.position.set(0.23, -1.12, -0.24);
    this.group.add(this.leftSkiPivot, this.rightSkiPivot);

    // 2. Build Sleek Carbon Ski Poles + Compact Anatomical Winter Gloves & Closed Jacket Cuffs
    const buildPoleAndHand = (side: -1 | 1): THREE.Group => {
      const pole = new THREE.Group();

      // Tapered carbon shaft extending forward/downward into view
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0078, 0.0052, 1.28, 10), poleShaftMat);
      shaft.position.set(0, -0.56, 0);
      pole.add(shaft);

      // Machined aluminum grip collar
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.0135, 0.0115, 0.02, 12), this.edgeMat);
      collar.position.set(0, -0.005, 0);
      pole.add(collar);

      // Ergonomic contoured rubber grip
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.0155, 0.0135, 0.16, 12), gripMat);
      grip.position.set(0, 0.075, 0);
      pole.add(grip);

      // Subtle dark-anodized pommel cap with thin burnt-orange accent ring
      const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.0175, 0.016, 0.022, 12), gripMat);
      pommel.position.set(0, 0.152, 0);
      pole.add(pommel);

      const pommelRing = new THREE.Mesh(new THREE.CylinderGeometry(0.0178, 0.0178, 0.007, 12), accentMat);
      pommelRing.position.set(0, 0.142, 0);
      pole.add(pommelRing);

      // Compact nylon wrist-strap hugging closely around the back of the glove
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.004, 6, 14, Math.PI * 1.25), gripMat);
      strap.position.set(side * 0.016, 0.095, 0.022);
      strap.rotation.set(0.25, side * 0.55, side * 0.18);
      pole.add(strap);

      // Powder snow-basket ring + hub near pole tip
      const basketRing = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.006, 6, 16), gripMat);
      basketRing.rotation.x = Math.PI * 0.5;
      basketRing.position.set(0, -1.06, 0);
      pole.add(basketRing);

      const basketHub = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.011, 0.014, 10), accentMat);
      basketHub.position.set(0, -1.06, 0);
      pole.add(basketHub);

      // Compact technical winter glove fist gripping the handle cleanly
      const palm = new THREE.Mesh(new THREE.CapsuleGeometry(0.033, 0.040, 6, 12), gloveMat);
      palm.scale.set(0.92, 1.0, 1.12);
      palm.position.set(side * 0.010, 0.068, 0.014);
      palm.rotation.set(0.12, 0, -side * 0.08);
      pole.add(palm);

      // Tucked thumb wrapping naturally around inner grip
      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.022, 5, 8), gloveMat);
      thumb.position.set(-side * 0.017, 0.092, -0.005);
      thumb.rotation.set(-0.22, 0, side * 0.55);
      pole.add(thumb);

      // Closed jacket wrist-cuff angled along the forearm toward the skier's lower shoulder
      // (In pole local space under negative X pitch, -Y/-Z points cleanly down & back toward camera hips!)
      const cuff = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.13, 6, 12), sleeveMat);
      cuff.position.set(side * 0.036, -0.042, -0.032);
      cuff.rotation.set(0.42, 0, side * 0.28);
      pole.add(cuff);

      // Subtle wrist gaiter band bridging glove to sleeve cuff
      const cinch = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.016, 12), gripMat);
      cinch.position.set(side * 0.020, 0.018, -0.010);
      cinch.rotation.set(0.42, 0, side * 0.28);
      pole.add(cinch);

      return pole;
    };

    this.leftPolePivot.add(buildPoleAndHand(-1));
    this.rightPolePivot.add(buildPoleAndHand(1));

    this.leftPolePivot.position.set(-0.46, -0.54, -0.64);
    this.rightPolePivot.position.set(0.46, -0.54, -0.64);
    this.group.add(this.leftPolePivot, this.rightPolePivot);

    this.group.traverse((obj) => {
      obj.frustumCulled = false;
    });
  }

  /**
   * Procedural sculpted rocker alpine ski mesh with beveled sidewalls and raised structural spine.
   */
  private createSkiGeometry(yOffset: number): THREE.BufferGeometry {
    const segsZ = 32;
    const skiLength = 1.70;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    // 5 vertices per cross-section: outer-left bottom, top-left bevel, crown spine, top-right bevel, outer-right bottom
    for (let i = 0; i <= segsZ; i++) {
      const t = i / segsZ;
      const z = -t * skiLength;

      // Authentic alpine carving sidecut + rounded freeride shovel tip
      let halfW = 0.050 + Math.pow(t, 1.55) * 0.025;
      if (t > 0.80) {
        const tipT = (t - 0.80) / 0.20;
        halfW *= Math.sqrt(Math.max(0.015, 1.0 - tipT * tipT));
      }

      // Smooth progressive tip rocker + underfoot camber
      const tipCurve = t > 0.67 ? Math.pow((t - 0.67) / 0.33, 2.25) * 0.152 : 0;
      const camber = Math.sin(t * Math.PI) * 0.0085;
      const yBase = tipCurve + camber + yOffset;
      const thick = lerp(0.019, 0.0065, t);
      const spineBoost = thick * 0.24 * (1.0 - t * 0.55);

      positions.push(
        -halfW, yBase, z,
        -halfW * 0.80, yBase + thick, z,
        0.0, yBase + thick + spineBoost, z,
        halfW * 0.80, yBase + thick, z,
        halfW, yBase, z
      );

      uvs.push(0.0, t, 0.14, t, 0.5, t, 0.86, t, 1.0, t);
    }

    for (let i = 0; i < segsZ; i++) {
      const r0 = i * 5;
      const r1 = (i + 1) * 5;
      // Left bevel
      indices.push(r0 + 0, r0 + 1, r1 + 1, r0 + 0, r1 + 1, r1 + 0);
      // Left top facet
      indices.push(r0 + 1, r0 + 2, r1 + 2, r0 + 1, r1 + 2, r1 + 1);
      // Right top facet
      indices.push(r0 + 2, r0 + 3, r1 + 3, r0 + 2, r1 + 3, r1 + 2);
      // Right bevel
      indices.push(r0 + 3, r0 + 4, r1 + 4, r0 + 3, r1 + 4, r1 + 3);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  /**
   * Machined steel ski edge strips running around both curved ski rails.
   */
  private createSkiEdgesGeometry(): THREE.BufferGeometry {
    const segsZ = 32;
    const skiLength = 1.70;
    const positions: number[] = [];
    const indices: number[] = [];

    const buildSide = (side: -1 | 1): void => {
      const baseOffset = positions.length / 3;
      for (let i = 0; i <= segsZ; i++) {
        const t = i / segsZ;
        const z = -t * skiLength;
        let halfW = 0.050 + Math.pow(t, 1.55) * 0.025;
        if (t > 0.80) {
          const tipT = (t - 0.80) / 0.20;
          halfW *= Math.sqrt(Math.max(0.015, 1.0 - tipT * tipT));
        }
        const tipCurve = t > 0.67 ? Math.pow((t - 0.67) / 0.33, 2.25) * 0.152 : 0;
        const camber = Math.sin(t * Math.PI) * 0.0085;
        const yBase = tipCurve + camber;

        const xOuter = side * (halfW + 0.0044);
        const xInner = side * (halfW - 0.0055);
        positions.push(
          xOuter, yBase - 0.002, z,
          xOuter, yBase + 0.0072, z,
          xInner, yBase + 0.0088, z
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

  public attachToCamera(camera: THREE.Camera): void {
    camera.add(this.group);
  }

  public reset(): void {
    this.animRoll = this.animSkid = this.animSink = this.animAirPitch = 0;
    this.animTuck = this.animBrake = this.landingSlap = this.landingVibration = 0;
    this.snowCling = 0.08;
    this.chatterPhase = 0;
  }

  public triggerLanding(impact: number): void {
    this.landingSlap = 0.16 + impact * 0.46;
    this.landingVibration = impact;
    // Landing kicks a dusting of snow onto the ski shovels
    this.snowCling = clamp(this.snowCling + 0.28 + impact * 0.32, 0, 0.95);
  }

  public update(dt: number, physics: SkiPhysics): void {
    const smooth = clamp(dt * 12.5, 0, 1);

    this.animRoll = lerp(this.animRoll, physics.edgeAngle, smooth);
    this.animSkid = lerp(this.animSkid, physics.skidAngle, clamp(dt * 13.5, 0, 1));
    this.animTuck = lerp(this.animTuck, physics.tuck, clamp(dt * 9.0, 0, 1));
    this.animBrake = lerp(this.animBrake, physics.brake, clamp(dt * 11.5, 0, 1));

    // Decay landing slap & tip vibration crisply
    this.landingSlap *= Math.exp(-8.5 * dt);
    this.landingVibration *= Math.exp(-11.0 * dt);

    // Dynamic snow dust clinging to ski edges (accumulates in powder/carving/braking, sheds at high speed!)
    const powderFactor = 1.0 - physics.groomFactor;
    const snowBuild = !physics.isAirborne
      ? (powderFactor * (0.32 + physics.carveIntensity * 0.55) + this.animBrake * 0.75) * dt * 0.72
      : 0;
    const windShed = clamp((physics.speedKmh - 50) / 85, 0, 1) * dt * 0.34 + dt * 0.04;
    this.snowCling = clamp(this.snowCling + snowBuild - windShed, 0.04, 0.92);
    this.snowDustMat.opacity = this.snowCling * 0.85;

    // Sink skis deeper into fluffy powder vs gliding high on groomed corduroy & glazed ice
    const targetSink = physics.isAirborne ? -0.15 : powderFactor * 0.145;
    this.animSink = lerp(this.animSink, targetSink, clamp(dt * 8.0, 0, 1));

    // Airtime tip lift + momentary landing slap flattening the shovels onto the slope
    const targetAirPitch = physics.isAirborne
      ? clamp(0.26 + physics.vy * 0.028, 0.08, 0.46)
      : 0.0;
    this.animAirPitch = lerp(this.animAirPitch, targetAirPitch, clamp(dt * 7.5, 0, 1));

    // Keep the tips steady in flight and let both skis ride the same surface ripple.
    this.chatterPhase += dt * (20 + physics.speed * 0.92 + this.animBrake * 8);
    const surfaceHardness = clamp(physics.groomFactor + physics.iceFactor * 0.5, 0, 1.3);
    const chatterAmp = !physics.isAirborne
      ? surfaceHardness *
          clamp(physics.speedKmh / 95, 0.1, 1.1) *
          (0.0025 + physics.carveIntensity * 0.004 + this.animBrake * 0.006) +
        this.landingVibration * 0.008
      : 0;
    const leftChatter = Math.sin(this.chatterPhase) * chatterAmp;
    const rightChatter = Math.sin(this.chatterPhase + 0.55) * chatterAmp;

    // 1. Ski Transform:
    // - Tuck sets skis completely flat & parallel on base
    // - Carving leans skis sharply on edges
    // - Hockey-Stop slashes skis sideways up to 68-74° (1.22 rad) with hard inward edge bite!
    const baseY = -0.96 - this.animSink + this.animTuck * 0.19 - this.landingSlap * 0.09;
    const baseZ = -0.22 + this.animTuck * 0.08 - this.animBrake * 0.12;
    const stance = lerp(0.23, 0.175, this.animTuck) + this.animBrake * 0.04;

    const tuckFlat = 1.0 - this.animTuck * 0.55;
    const signedBrake = this.animSkid / 1.24;
    // Expressive 65-75 deg sideways slash on hockey-stop (animSkid reaches ~1.20 rad!)
    const skiYaw = -this.animRoll * 0.16 * tuckFlat - this.animSkid * 0.96;
    // Hard inward edge roll when slashing sideways in hockey-stop + carving edge roll
    const skiRoll = -this.animRoll * 0.56 * tuckFlat - signedBrake * 0.42;
    const skiPitch = 0.24 + this.animAirPitch - this.landingSlap * 0.16 + this.animBrake * 0.08;
    const leadOffset = this.animRoll * 0.068 + signedBrake * 0.09;

    this.leftSkiPivot.position.set(-stance, baseY + leftChatter, baseZ - leadOffset);
    this.leftSkiPivot.rotation.set(skiPitch + leftChatter * 1.6, skiYaw, skiRoll, 'YXZ');

    this.rightSkiPivot.position.set(stance, baseY + rightChatter, baseZ + leadOffset);
    this.rightSkiPivot.rotation.set(skiPitch + rightChatter * 1.6, skiYaw, skiRoll, 'YXZ');

    // 2. Poles + Winter Gloves / Jacket Cuffs Animation:
    // - Cruising: sleek carbon pole shafts frame the lower corners; gloved grips peek subtly near bottom edges
    // - Tuck: hands pull inward & forward along chest, shafts sweep back aerodynamically along ribs!
    // - Hockey-Stop & Landing: gloved hands & jacket cuffs rise cleanly into lower corners for balance!
    const poleX = lerp(0.47, 0.30, this.animTuck) + this.animBrake * 0.05 + this.landingSlap * 0.05;
    const poleY =
      lerp(-0.56, -0.37, this.animTuck) +
      this.animBrake * 0.13 +
      this.landingSlap * 0.13 +
      Math.sin(this.chatterPhase * 0.35) * 0.004;
    const poleZ =
      lerp(-0.66, -0.53, this.animTuck) - this.animBrake * 0.05 - this.landingSlap * 0.09;
    // In aerodynamic tuck, shafts sweep steeply backward along ribs (-1.52 rad)!
    const polePitch =
      lerp(-0.88, -1.52, this.animTuck) +
      this.animAirPitch * 0.38 -
      this.animBrake * 0.24 -
      this.landingSlap * 0.28;
    const poleRoll = -this.animRoll * 0.15;

    this.leftPolePivot.position.set(-poleX, poleY, poleZ);
    this.leftPolePivot.rotation.set(
      polePitch,
      0.20 - this.animTuck * 0.26 + this.animBrake * 0.14,
      0.26 + poleRoll + this.animTuck * 0.16
    );

    this.rightPolePivot.position.set(poleX, poleY, poleZ);
    this.rightPolePivot.rotation.set(
      polePitch,
      -0.20 + this.animTuck * 0.26 - this.animBrake * 0.14,
      -0.26 + poleRoll - this.animTuck * 0.16
    );
  }

  public dispose(): void {
    this.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
  }
}
