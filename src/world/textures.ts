import * as THREE from 'three';

/**
 * Procedurally baked high-detail PBR texture library and PMREM environment map.
 * Generates tangent-space normal maps, roughness maps, sRGB color maps, and a crisp
 * alpine IBL environment cubemap with zero external asset downloads and clean dispose().
 */
export class AlpinePbrAssets {
  public readonly envMap: THREE.Texture;
  public readonly skiColorMap: THREE.CanvasTexture;
  public readonly skiRoughnessMap: THREE.CanvasTexture;
  public readonly skiNormalMap: THREE.CanvasTexture;
  public readonly skiSnowDustMap: THREE.CanvasTexture;
  public readonly gloveColorMap: THREE.CanvasTexture;
  public readonly gloveNormalMap: THREE.CanvasTexture;
  public readonly gloveRoughnessMap: THREE.CanvasTexture;

  private readonly envRT: THREE.WebGLRenderTarget;

  constructor(renderer: THREE.WebGLRenderer) {
    this.envRT = this.bakeAlpineEnvironment(renderer);
    this.envMap = this.envRT.texture;

    const ski = this.bakeSkiPbrTextures();
    this.skiColorMap = ski.colorMap;
    this.skiRoughnessMap = ski.roughnessMap;
    this.skiNormalMap = ski.normalMap;
    this.skiSnowDustMap = ski.snowDustMap;

    const glove = this.bakeGlovePbrTextures();
    this.gloveColorMap = glove.colorMap;
    this.gloveNormalMap = glove.normalMap;
    this.gloveRoughnessMap = glove.roughnessMap;
  }

  /**
   * Bakes an alpine sky + golden sun + snow-bounce PMREM environment map for crisp
   * metallic ski steel edge, pole collar, and clearcoat reflections.
   */
  private bakeAlpineEnvironment(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    const domeGeo = new THREE.SphereGeometry(20, 24, 16);
    const domeMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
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
      `,
    });

    const dome = new THREE.Mesh(domeGeo, domeMat);
    envScene.add(dome);
    const rt = pmrem.fromScene(envScene, 0.02);

    domeGeo.dispose();
    domeMat.dispose();
    pmrem.dispose();
    return rt;
  }

  /**
   * Bakes 512x1024 athletic matte-carbon alpine ski PBR maps (albedo, roughness, tangent normal, snow dust mask).
   */
  private bakeSkiPbrTextures(): {
    colorMap: THREE.CanvasTexture;
    roughnessMap: THREE.CanvasTexture;
    normalMap: THREE.CanvasTexture;
    snowDustMap: THREE.CanvasTexture;
  } {
    const w = 512;
    const h = 1024;

    const cCanvas = document.createElement('canvas');
    cCanvas.width = w;
    cCanvas.height = h;
    const ctx = cCanvas.getContext('2d')!;

    const rCanvas = document.createElement('canvas');
    rCanvas.width = w;
    rCanvas.height = h;
    const rCtx = rCanvas.getContext('2d')!;

    const nCanvas = document.createElement('canvas');
    nCanvas.width = w;
    nCanvas.height = h;
    const nCtx = nCanvas.getContext('2d')!;

    // 1. Base matte forged-carbon graphite topsheet (refined athletic look, zero loud neon)
    ctx.fillStyle = '#141922';
    ctx.fillRect(0, 0, w, h);

    rCtx.fillStyle = '#b4b4b4'; // Matte satin carbon (~0.70)
    rCtx.fillRect(0, 0, w, h);

    // Neutral flat normal base (128, 128, 255)
    nCtx.fillStyle = 'rgb(128, 128, 255)';
    nCtx.fillRect(0, 0, w, h);

    // 2. Twill carbon-fiber weave across color, roughness, and normal map!
    for (let y = -w; y < h + w; y += 14) {
      ctx.strokeStyle = 'rgba(218, 232, 246, 0.048)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y + 260);
      ctx.stroke();

      rCtx.strokeStyle = '#888888';
      rCtx.lineWidth = 4;
      rCtx.beginPath();
      rCtx.moveTo(0, y);
      rCtx.lineTo(w, y + 260);
      rCtx.stroke();

      // Subtle tangent normal bevel along carbon diagonal rib
      nCtx.strokeStyle = 'rgb(144, 118, 252)';
      nCtx.lineWidth = 2;
      nCtx.beginPath();
      nCtx.moveTo(0, y);
      nCtx.lineTo(w, y + 260);
      nCtx.stroke();

      nCtx.strokeStyle = 'rgb(112, 138, 252)';
      nCtx.lineWidth = 2;
      nCtx.beginPath();
      nCtx.moveTo(0, y + 3);
      nCtx.lineTo(w, y + 263);
      nCtx.stroke();
    }

    // Subtle brushed titanium longitudinal centerline inlay
    const metalGrad = ctx.createLinearGradient(w * 0.44, 0, w * 0.56, 0);
    metalGrad.addColorStop(0, '#5a6676');
    metalGrad.addColorStop(0.5, '#c7d3df');
    metalGrad.addColorStop(1, '#4c5766');
    ctx.fillStyle = metalGrad;
    ctx.fillRect(w * 0.465, 290, w * 0.07, 710);

    rCtx.fillStyle = '#484848'; // Satin-gloss brushed alloy
    rCtx.fillRect(w * 0.465, 290, w * 0.07, 710);

    // Deep bevel seam normals flanking the titanium spine
    nCtx.fillStyle = 'rgb(88, 128, 248)';
    nCtx.fillRect(w * 0.462, 290, 4, 710);
    nCtx.fillStyle = 'rgb(168, 128, 248)';
    nCtx.fillRect(w * 0.535, 290, 4, 710);

    // 3. Restrained alpine race burnt-vermilion nose graphic (classic backcountry GS style)
    ctx.fillStyle = '#cf3c17';
    ctx.fillRect(0, 0, w, 250);
    rCtx.fillStyle = '#424242'; // Clearcoated glossy tip
    rCtx.fillRect(0, 0, w, 250);

    // Subtle micro-scratches from alpine snow & ice wear
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
    rCtx.strokeStyle = '#d0d0d0';
    for (let i = 0; i < 42; i++) {
      const sx = ((i * 97) % (w - 40)) + 20;
      const sy = (i * 173) % (h - 80);
      const len = 28 + (i % 5) * 22;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + ((i % 3) - 1) * 8, sy + len);
      ctx.stroke();

      rCtx.lineWidth = 1.5;
      rCtx.beginPath();
      rCtx.moveTo(sx, sy);
      rCtx.lineTo(sx + ((i % 3) - 1) * 8, sy + len);
      rCtx.stroke();
    }

    // Crisp matte carbon diagonal slash across shovel
    ctx.fillStyle = '#11161f';
    ctx.beginPath();
    ctx.moveTo(0, 184);
    ctx.lineTo(w, 248);
    ctx.lineTo(w, 304);
    ctx.lineTo(0, 240);
    ctx.closePath();
    ctx.fill();

    // Thin alpine ice-white technical chevron
    ctx.fillStyle = '#e4edf6';
    ctx.beginPath();
    ctx.moveTo(0, 246);
    ctx.lineTo(w, 310);
    ctx.lineTo(w, 328);
    ctx.lineTo(0, 264);
    ctx.closePath();
    ctx.fill();

    // Fine machined silver-grey edge pinstripes
    ctx.fillStyle = 'rgba(210, 224, 238, 0.65)';
    ctx.fillRect(28, 260, 10, 740);
    ctx.fillRect(w - 38, 260, 10, 740);

    // Clean Swiss technical shovel stencil
    ctx.fillStyle = '#0d1118';
    ctx.font = 'bold 92px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('−34°', w * 0.5, 134);

    ctx.fillStyle = 'rgba(13, 17, 24, 0.78)';
    ctx.font = 'bold 34px monospace';
    ctx.fillText('ALPINE // CARBON GS', w * 0.5, 176);

    // 4. Dynamic Snow-Dust Edge Cling Alpha Map (thick powder around outer ski edges & nose!)
    const sCanvas = document.createElement('canvas');
    sCanvas.width = 256;
    sCanvas.height = 512;
    const sCtx = sCanvas.getContext('2d')!;
    sCtx.clearRect(0, 0, 256, 512);

    // Soft gradient from outer left/right edges inward + dusted shovel nose
    const edgeGrad = sCtx.createLinearGradient(0, 0, 256, 0);
    edgeGrad.addColorStop(0.0, 'rgba(235, 245, 255, 0.96)');
    edgeGrad.addColorStop(0.22, 'rgba(235, 245, 255, 0.52)');
    edgeGrad.addColorStop(0.45, 'rgba(235, 245, 255, 0.04)');
    edgeGrad.addColorStop(0.55, 'rgba(235, 245, 255, 0.04)');
    edgeGrad.addColorStop(0.78, 'rgba(235, 245, 255, 0.52)');
    edgeGrad.addColorStop(1.0, 'rgba(235, 245, 255, 0.96)');
    sCtx.fillStyle = edgeGrad;
    sCtx.fillRect(0, 0, 256, 512);

    // Extra frosted snow dusting at very front shovel (canvas y = 0..140)
    const tipGrad = sCtx.createLinearGradient(0, 0, 0, 160);
    tipGrad.addColorStop(0.0, 'rgba(240, 248, 255, 0.85)');
    tipGrad.addColorStop(1.0, 'rgba(240, 248, 255, 0.0)');
    sCtx.fillStyle = tipGrad;
    sCtx.fillRect(0, 0, 256, 160);

    // Break up snow-dust mask organically with grainy powder clumps
    sCtx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 650; i++) {
      const gx = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      const gy = (Math.sin(i * 78.233) * 43758.5453) % 1;
      const px = Math.abs(gx) * 256;
      const py = Math.abs(gy) * 512;
      const centerDist = Math.abs(px - 128) / 128;
      if (centerDist < 0.72) {
        const rad = 4 + (i % 7) * 2.5;
        sCtx.fillStyle = `rgba(0,0,0,${(0.35 + (1 - centerDist) * 0.55).toFixed(2)})`;
        sCtx.beginPath();
        sCtx.arc(px, py, rad, 0, Math.PI * 2);
        sCtx.fill();
      }
    }
    sCtx.globalCompositeOperation = 'source-over';

    const colorMap = new THREE.CanvasTexture(cCanvas);
    colorMap.colorSpace = THREE.SRGBColorSpace;
    colorMap.anisotropy = 4;

    const roughnessMap = new THREE.CanvasTexture(rCanvas);
    roughnessMap.anisotropy = 4;

    const normalMap = new THREE.CanvasTexture(nCanvas);
    normalMap.anisotropy = 4;

    const snowDustMap = new THREE.CanvasTexture(sCanvas);
    snowDustMap.colorSpace = THREE.SRGBColorSpace;
    snowDustMap.anisotropy = 4;

    return { colorMap, roughnessMap, normalMap, snowDustMap };
  }

  /**
   * Bakes 256x256 technical alpine Gore-Tex / ripstop winter glove & sleeve fabric PBR maps.
   */
  private bakeGlovePbrTextures(): {
    colorMap: THREE.CanvasTexture;
    normalMap: THREE.CanvasTexture;
    roughnessMap: THREE.CanvasTexture;
  } {
    const size = 256;

    const cCanvas = document.createElement('canvas');
    cCanvas.width = size;
    cCanvas.height = size;
    const ctx = cCanvas.getContext('2d')!;

    const nCanvas = document.createElement('canvas');
    nCanvas.width = size;
    nCanvas.height = size;
    const nCtx = nCanvas.getContext('2d')!;

    const rCanvas = document.createElement('canvas');
    rCanvas.width = size;
    rCanvas.height = size;
    const rCtx = rCanvas.getContext('2d')!;

    ctx.fillStyle = '#171d27';
    ctx.fillRect(0, 0, size, size);
    nCtx.fillStyle = 'rgb(128, 128, 255)';
    nCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#c8c8c8';
    rCtx.fillRect(0, 0, size, size);

    // Technical ripstop grid + quilted winter stitching
    for (let p = 0; p < size; p += 8) {
      ctx.fillStyle = 'rgba(255,255,255,0.035)';
      ctx.fillRect(p, 0, 1, size);
      ctx.fillRect(0, p, size, 1);

      nCtx.fillStyle = 'rgb(142, 128, 252)';
      nCtx.fillRect(p, 0, 1, size);
      nCtx.fillStyle = 'rgb(128, 142, 252)';
      nCtx.fillRect(0, p, size, 1);
    }

    // Subtle snow-frosted fabric seam accent strip
    ctx.fillStyle = '#273140';
    ctx.fillRect(0, 96, size, 32);
    ctx.fillStyle = '#d8451a';
    ctx.fillRect(0, 124, size, 6);

    const colorMap = new THREE.CanvasTexture(cCanvas);
    colorMap.colorSpace = THREE.SRGBColorSpace;
    const normalMap = new THREE.CanvasTexture(nCanvas);
    const roughnessMap = new THREE.CanvasTexture(rCanvas);

    return { colorMap, normalMap, roughnessMap };
  }

  public dispose(): void {
    this.envRT.dispose();
    this.skiColorMap.dispose();
    this.skiRoughnessMap.dispose();
    this.skiNormalMap.dispose();
    this.skiSnowDustMap.dispose();
    this.gloveColorMap.dispose();
    this.gloveNormalMap.dispose();
    this.gloveRoughnessMap.dispose();
  }
}
