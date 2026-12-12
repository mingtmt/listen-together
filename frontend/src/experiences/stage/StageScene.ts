import * as THREE from 'three';
import { subscribeFrame } from '@/core/beat/beatClock';
import type { BeatSnapshot, SpectrumFrame } from '@/types';
import type { RGB } from '../shared/color';
import {
  clamp,
  createRng,
  damp,
  hashString,
  lerp,
  mixSeed,
  pick,
  type Rng,
} from '../shared/seed';
import {
  BARS_FRAG,
  BARS_VERT,
  BEAM_FRAG,
  BEAM_VERT,
  FLOOR_FRAG,
  FLOOR_VERT,
  PEOPLE_FRAG,
  PEOPLE_VERT,
  SCREEN_FRAG,
  SCREEN_VERT,
} from './shaders';
import {
  drawBadge,
  drawMarquee,
  drawScreen,
  SCREEN_H,
  SCREEN_W,
  softSprite,
} from './textures';

export interface TrackInfo {
  id: string;
  title: string;
  artist: string;
  thumbnail: string;
  index: number;
  total: number;
}

export type CameraMode = 'auto' | 'fixed';

/** Number of spectrum bands the scene wants (StageView passes it to `useSpectrum`). */
export const stageBins = (lowPower: boolean) => (lowPower ? 20 : 32);

/** Smoothed band energies + hit detectors, fed by the spectrum every frame. */
interface Bands {
  bass: number;
  mid: number;
  treble: number;
  level: number;
}

interface Fixture {
  pivot: THREE.Group;
  beam: THREE.Mesh;
  mBeam: THREE.Mesh | null;
  mirror: THREE.Group | null;
  mat: THREE.ShaderMaterial;
  flare: THREE.Sprite;
  pos: THREE.Vector3;
  /** Current floor target (x, z). */
  aim: THREE.Vector2;
  color: THREE.Color;
  phase: number;
}

interface Person {
  x: number;
  z: number;
  scale: number;
  delay: number;
  hype: number;
  armPh: number;
  sway: number;
}

const BEAM_LEN = 18;
const SCREEN_Z = -7.0;
const SCREEN_Y = 5.4;
const SCREEN_WORLD_W = 15;
const SCREEN_WORLD_H = (SCREEN_WORLD_W * SCREEN_H) / SCREEN_W;
const STRIP_H = 0.8;
const SPEC_BASE_Y = 0.6;
const SPEC_HALF_W = 6.5;

const WHITE = new THREE.Color(1, 1, 1);
/** Raw sRGB values: the stage does its own (linear) math, no color management. */
const col = (c: RGB) =>
  new THREE.Color().setRGB(
    c[0] / 255,
    c[1] / 255,
    c[2] / 255,
    THREE.LinearSRGBColorSpace
  );

/** Hard-cut camera poses: [position, target]. `s` mirrors left/right. */
const CUTS: ((s: number) => [THREE.Vector3, THREE.Vector3])[] = [
  (s) => [new THREE.Vector3(3 * s, 2.4, 7), new THREE.Vector3(0, 4.6, -7)],
  (s) => [new THREE.Vector3(15 * s, 7.5, 5), new THREE.Vector3(0, 2.5, -3)],
  (s) => [new THREE.Vector3(3.5 * s, 2.6, -2.6), new THREE.Vector3(0, 2.2, 9)],
  () => [new THREE.Vector3(0, 15, 10), new THREE.Vector3(0, 0, -1)],
  (s) => [new THREE.Vector3(-2 * s, 1.1, 13), new THREE.Vector3(0, 3.4, -4)],
  (s) => [
    new THREE.Vector3(12 * s, 4.5, 3),
    new THREE.Vector3(-1 * s, 2.8, -2),
  ],
];

export class StageScene {
  readonly renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private container: HTMLElement;
  private disposables: { dispose(): void }[] = [];
  private lowPower: boolean;
  private disposed = false;

  // state
  private pal: RGB[];
  private palC: THREE.Color[] = [];
  private fx = 0.6;
  private cameraMode: CameraMode = 'auto';
  private manual = { az: 0, el: 0.1 };
  private active = true;
  private wakeUntil = 0;
  private unsub: (() => void) | null = null;
  private time = 0;
  private live = 0;
  private lastT = 0;
  private lastBeat = -1;
  private beatT = 1;
  private seed = 1;
  private trackKey = '';
  private lightMode = 0;
  private laserGate = 0;
  private laserTarget = 1;
  private cut: {
    pos: THREE.Vector3;
    target: THREE.Vector3;
    dir: THREE.Vector3;
    endBeat: number;
  } | null = null;
  private camWasCut = false;
  private camPos = new THREE.Vector3(0, 4.8, 16);
  private camTarget = new THREE.Vector3(0, 3.2, -2);
  private w = 1;
  private h = 1;
  private pixelRatio = 1;
  private maxPixelRatio = 1.75;
  private slowFrames = 0;
  private fastFrames = 0;
  private frameAcc = 0;
  private frameN = 0;

  // objects
  private floorMat!: THREE.ShaderMaterial;
  private screenMat!: THREE.ShaderMaterial;
  private screenReflectMat!: THREE.ShaderMaterial;
  private screenTex!: THREE.CanvasTexture;
  private screenCanvas = document.createElement('canvas');
  private marqueeTex: THREE.CanvasTexture | null = null;
  private marqueeCanvas = document.createElement('canvas');
  private marqueeW = 512;
  private marqueeMat!: THREE.MeshBasicMaterial;
  private fixtures: Fixture[] = [];
  private lasers: {
    pivot: THREE.Group;
    core: THREE.MeshBasicMaterial;
    glow: THREE.MeshBasicMaterial;
    i: number;
  }[] = [];
  private ambient!: THREE.AmbientLight;
  private key!: THREE.DirectionalLight;
  private accentStrips: THREE.MeshBasicMaterial[] = [];
  private people!: {
    body: THREE.InstancedMesh;
    head: THREE.InstancedMesh;
    armL: THREE.InstancedMesh;
    armR: THREE.InstancedMesh;
    mat: THREE.ShaderMaterial;
  };
  private persons: Person[] = [];
  private badges: THREE.Sprite[] = [];
  private userRing!: THREE.Mesh;
  private userRingMat!: THREE.MeshBasicMaterial;
  private smoke!: THREE.Points;
  private smokePos!: Float32Array;
  private smokeVel!: Float32Array;
  private smokeMat!: THREE.PointsMaterial;
  private confetti!: THREE.Points;
  private confettiPos!: Float32Array;
  private confettiVel!: Float32Array;
  private confettiCol!: Float32Array;
  private confettiLife = 0;
  private dummy = new THREE.Object3D();
  private thumb: HTMLImageElement | null = null;
  private track: TrackInfo | null = null;
  private userName = '';
  private memberNames: string[] = [];
  private poolUniform: THREE.Vector4[] = [];
  private poolColUniform: THREE.Color[] = [];
  private beamTint = new THREE.Color();
  private tmpC = new THREE.Color();

  // spectrum
  private getSpectrum: (() => SpectrumFrame) | null = null;
  private nBins: number;
  private bands: Bands = { bass: 0, mid: 0, treble: 0, level: 0 };
  private realAudio = false;
  private specBars!: THREE.InstancedMesh;
  private specCaps!: THREE.InstancedMesh;
  private specMat!: THREE.ShaderMaterial;
  private specTex!: THREE.DataTexture;
  private specData!: Uint8Array;
  private specPeak!: Float32Array;
  private specHold!: Float32Array;
  private specColumnX: Float32Array = new Float32Array(0);
  private bassAvg = 0;
  private bassKick = 0;
  private lastBassHit = -10;
  private lastConfetti = -10;
  private hitCount = 0;
  private laserKick = 0;
  private sweepT = 0;
  private tmpV = new THREE.Vector3();
  private ro: ResizeObserver;
  private dragging = false;
  private lastPointer = { x: 0, y: 0 };

  constructor(container: HTMLElement, palette: RGB[], lowPower: boolean) {
    this.container = container;
    this.lowPower = lowPower;
    this.pal = palette;
    this.nBins = stageBins(lowPower);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !lowPower,
      alpha: false,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.renderer.setClearColor(0x030308, 1);
    this.renderer.localClippingEnabled = true;
    this.maxPixelRatio = lowPower ? 1.25 : 1.75;
    this.pixelRatio = Math.min(
      window.devicePixelRatio || 1,
      this.maxPixelRatio
    );
    this.renderer.setPixelRatio(this.pixelRatio);
    const el = this.renderer.domElement;
    el.style.cssText =
      'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y;';
    el.addEventListener('webglcontextlost', this.onLost);
    el.addEventListener('webglcontextrestored', this.onRestored);
    container.appendChild(el);

    this.camera = new THREE.PerspectiveCamera(52, 1, 0.1, 140);
    this.scene.fog = new THREE.FogExp2(0x030308, 0.012);

    this.palC = palette.map(col);
    this.buildEnvironment();
    this.buildScreen();
    this.buildSpectrum();
    this.buildFixtures();
    this.buildLasers();
    this.buildCrowd();
    this.buildAtmosphere();
    this.applyPalette();
    this.setTrack(null);
    this.setCrowd();

    el.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(container);
    this.resize();
  }

  private onLost = (e: Event) => e.preventDefault();
  private onRestored = () => this.wake();

  /* ------------------------------------------------------------- building */

  private own<T extends { dispose(): void }>(o: T): T {
    this.disposables.push(o);
    return o;
  }

  private buildEnvironment() {
    const { scene } = this;
    this.ambient = new THREE.AmbientLight(0x6066a0, 1.1);
    this.key = new THREE.DirectionalLight(0xffffff, 1.4);
    this.key.position.set(3, 9, 12);
    scene.add(this.ambient, this.key);

    const trussMat = this.own(
      new THREE.MeshLambertMaterial({ color: 0x40424f })
    );
    const darkMat = this.own(
      new THREE.MeshLambertMaterial({ color: 0x15151f })
    );

    // Floor.
    const floorGeo = this.own(new THREE.PlaneGeometry(120, 120));
    floorGeo.rotateX(-Math.PI / 2);
    const pools = 10;
    this.poolUniform = Array.from(
      { length: pools },
      () => new THREE.Vector4(0, 0, 1, 0)
    );
    this.poolColUniform = Array.from(
      { length: pools },
      () => new THREE.Color()
    );
    this.floorMat = this.own(
      new THREE.ShaderMaterial({
        vertexShader: FLOOR_VERT,
        fragmentShader: FLOOR_FRAG,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uEnergy: { value: 0 },
          uBeatT: { value: 1 },
          uFx: { value: 0.6 },
          uBass: { value: 0 },
          uMid: { value: 0 },
          uAccent: { value: new THREE.Color() },
          uAccent2: { value: new THREE.Color() },
          uPool: { value: this.poolUniform },
          uPoolCol: { value: this.poolColUniform },
          uPoolN: { value: 0 },
        },
      })
    );
    const floor = new THREE.Mesh(floorGeo, this.floorMat);
    floor.renderOrder = -1;
    scene.add(floor);

    // Platform with glowing edge.
    const plat = new THREE.Mesh(
      this.own(new THREE.BoxGeometry(13.4, 0.6, 6.2)),
      darkMat
    );
    plat.position.set(0, 0.3, -4.1);
    scene.add(plat);
    const stripGeo = this.own(new THREE.BoxGeometry(13.5, 0.07, 0.07));
    const stripMat = this.own(new THREE.MeshBasicMaterial({ color: 0xffffff }));
    this.accentStrips.push(stripMat);
    for (const y of [0.55, 0.05]) {
      const m = new THREE.Mesh(stripGeo, stripMat);
      m.position.set(0, y, -0.98);
      scene.add(m);
    }

    // Speaker stacks.
    const spk = this.own(new THREE.BoxGeometry(1.7, 1.2, 1.5));
    const spkStrip = this.own(new THREE.BoxGeometry(1.5, 0.05, 0.04));
    const spkMat = this.own(new THREE.MeshBasicMaterial({ color: 0xffffff }));
    this.accentStrips.push(spkMat);
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const m = new THREE.Mesh(spk, darkMat);
        m.position.set(sx * 8.9, 0.6 + i * 1.22, -5);
        scene.add(m);
        const s = new THREE.Mesh(spkStrip, spkMat);
        s.position.set(sx * 8.9, 0.6 + i * 1.22 + 0.45, -4.23);
        scene.add(s);
      }
    }

    // Truss (instanced thin boxes: 4 chords + zig-zag braces per section).
    const segs: { a: THREE.Vector3; b: THREE.Vector3; r: number }[] = [];
    const truss = (a: THREE.Vector3, b: THREE.Vector3, size: number) => {
      const dir = b.clone().sub(a);
      const len = dir.length();
      dir.normalize();
      const up =
        Math.abs(dir.y) > 0.9
          ? new THREE.Vector3(1, 0, 0)
          : new THREE.Vector3(0, 1, 0);
      const u = new THREE.Vector3()
        .crossVectors(dir, up)
        .normalize()
        .multiplyScalar(size / 2);
      const v = new THREE.Vector3()
        .crossVectors(dir, u)
        .normalize()
        .multiplyScalar(size / 2);
      const corners = [
        u.clone().add(v),
        u.clone().sub(v),
        u.clone().negate().sub(v),
        u.clone().negate().add(v),
      ];
      for (const c of corners)
        segs.push({ a: a.clone().add(c), b: b.clone().add(c), r: 0.045 });
      const n = Math.max(1, Math.round(len / (size * 1.05)));
      for (let i = 0; i < n; i++) {
        const t0 = (i / n) * len;
        const t1 = ((i + 1) / n) * len;
        for (let f = 0; f < 4; f++) {
          const c0 = corners[f];
          const c1 = corners[(f + 1) % 4];
          segs.push({
            a: a
              .clone()
              .addScaledVector(dir, i % 2 ? t1 : t0)
              .add(c0),
            b: a
              .clone()
              .addScaledVector(dir, i % 2 ? t0 : t1)
              .add(c1),
            r: 0.025,
          });
        }
      }
    };
    const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    truss(V(-8.2, 0.6, -6.4), V(-8.2, 9.7, -6.4), 0.55);
    truss(V(8.2, 0.6, -6.4), V(8.2, 9.7, -6.4), 0.55);
    truss(V(-8.2, 9.7, -6.4), V(8.2, 9.7, -6.4), 0.6);
    truss(V(-7.6, 8.5, -2.6), V(7.6, 8.5, -2.6), 0.5);
    truss(V(-7.6, 0.6, -2.6), V(-7.6, 8.5, -2.6), 0.4);
    truss(V(7.6, 0.6, -2.6), V(7.6, 8.5, -2.6), 0.4);
    truss(V(-7.6, 8.5, -2.6), V(-8.2, 9.7, -6.4), 0.35);
    truss(V(7.6, 8.5, -2.6), V(8.2, 9.7, -6.4), 0.35);
    const boxGeo = this.own(new THREE.BoxGeometry(1, 1, 1));
    const trussMesh = new THREE.InstancedMesh(boxGeo, trussMat, segs.length);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const yAxis = new THREE.Vector3(0, 1, 0);
    segs.forEach((s, i) => {
      const d = s.b.clone().sub(s.a);
      const len = d.length();
      q.setFromUnitVectors(yAxis, d.normalize());
      m4.compose(
        s.a.clone().add(s.b).multiplyScalar(0.5),
        q,
        new THREE.Vector3(s.r, len, s.r)
      );
      trussMesh.setMatrixAt(i, m4);
    });
    trussMesh.instanceMatrix.needsUpdate = true;
    scene.add(trussMesh);
    this.own({ dispose: () => trussMesh.dispose() });
  }

  private buildScreen() {
    const { scene } = this;
    this.screenCanvas.width = SCREEN_W;
    this.screenCanvas.height = SCREEN_H;
    this.screenTex = this.own(new THREE.CanvasTexture(this.screenCanvas));
    this.screenTex.minFilter = THREE.LinearFilter;
    this.screenTex.generateMipmaps = false;

    // One texel per band (r = bar, g = peak cap) read by the wall shader.
    this.specData = new Uint8Array(this.nBins * 4);
    for (let i = 3; i < this.specData.length; i += 4) this.specData[i] = 255;
    this.specTex = this.own(
      new THREE.DataTexture(
        this.specData,
        this.nBins,
        1,
        THREE.RGBAFormat,
        THREE.UnsignedByteType
      )
    );
    this.specTex.minFilter = THREE.NearestFilter;
    this.specTex.magFilter = THREE.NearestFilter;
    this.specTex.generateMipmaps = false;
    this.specTex.needsUpdate = true;

    const mk = (reflect: number) =>
      new THREE.ShaderMaterial({
        vertexShader: SCREEN_VERT,
        fragmentShader: SCREEN_FRAG,
        transparent: !!reflect,
        depthWrite: !reflect,
        side: THREE.DoubleSide,
        uniforms: {
          uTex: { value: this.screenTex },
          uGrid: { value: new THREE.Vector2(170, 74) },
          uEnergy: { value: 0 },
          uTime: { value: 0 },
          uFx: { value: 0.6 },
          uReflect: { value: reflect },
          uAccent: { value: new THREE.Color() },
          uAccent2: { value: new THREE.Color() },
          uSpec: { value: this.specTex },
          uBars: { value: this.nBins },
          uBass: { value: 0 },
        },
      });
    this.screenMat = this.own(mk(0));
    this.screenReflectMat = this.own(mk(1));
    const geo = this.own(
      new THREE.PlaneGeometry(SCREEN_WORLD_W, SCREEN_WORLD_H)
    );
    const screen = new THREE.Mesh(geo, this.screenMat);
    screen.position.set(0, SCREEN_Y, SCREEN_Z);
    scene.add(screen);
    const refl = new THREE.Mesh(geo, this.screenReflectMat);
    refl.position.set(0, -SCREEN_Y, SCREEN_Z);
    refl.scale.y = -1;
    refl.renderOrder = -3;
    scene.add(refl);

    // Bezel + neon edge.
    const bezelMat = this.own(
      new THREE.MeshLambertMaterial({ color: 0x0b0b12 })
    );
    const bezel = new THREE.Mesh(
      this.own(
        new THREE.BoxGeometry(SCREEN_WORLD_W + 0.6, SCREEN_WORLD_H + 0.6, 0.3)
      ),
      bezelMat
    );
    bezel.position.set(0, SCREEN_Y, SCREEN_Z - 0.22);
    scene.add(bezel);
    const edgeMat = this.own(new THREE.MeshBasicMaterial({ color: 0xffffff }));
    this.accentStrips.push(edgeMat);
    const hGeo = this.own(
      new THREE.BoxGeometry(SCREEN_WORLD_W + 0.7, 0.08, 0.08)
    );
    const vGeo = this.own(
      new THREE.BoxGeometry(0.08, SCREEN_WORLD_H + 0.7, 0.08)
    );
    for (const sy of [-1, 1]) {
      const m = new THREE.Mesh(hGeo, edgeMat);
      m.position.set(
        0,
        SCREEN_Y + (sy * (SCREEN_WORLD_H + 0.6)) / 2,
        SCREEN_Z + 0.04
      );
      scene.add(m);
    }
    for (const sx of [-1, 1]) {
      const m = new THREE.Mesh(vGeo, edgeMat);
      m.position.set(
        (sx * (SCREEN_WORLD_W + 0.6)) / 2,
        SCREEN_Y,
        SCREEN_Z + 0.04
      );
      scene.add(m);
    }

    // Scrolling title strip along the lower part of the wall.
    this.marqueeMat = this.own(
      new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })
    );
    const strip = new THREE.Mesh(
      this.own(new THREE.PlaneGeometry(SCREEN_WORLD_W, STRIP_H)),
      this.marqueeMat
    );
    // Title ticker along the top of the wall (the bottom band shows the spectrum).
    strip.position.set(
      0,
      SCREEN_Y + SCREEN_WORLD_H / 2 - STRIP_H / 2 - 0.1,
      SCREEN_Z + 0.02
    );
    strip.renderOrder = 1;
    scene.add(strip);
  }

  /** Two mirrored rows of LED columns along the front of the platform (bass in the middle). */
  private buildSpectrum() {
    const B = this.nBins;
    const cols = B * 2;
    this.specPeak = new Float32Array(B);
    this.specHold = new Float32Array(B);
    const geo = this.own(new THREE.BoxGeometry(1, 1, 1));
    geo.translate(0, 0.5, 0);
    this.specMat = this.own(
      new THREE.ShaderMaterial({
        vertexShader: BARS_VERT,
        fragmentShader: BARS_FRAG,
        uniforms: { uGlow: { value: 0 } },
      })
    );
    const capMat = this.own(new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const mk = (mat: THREE.Material) => {
      const m = new THREE.InstancedMesh(geo, mat, cols);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false;
      const c = new THREE.Color(1, 1, 1);
      for (let i = 0; i < cols; i++) m.setColorAt(i, c);
      this.scene.add(m);
      this.own({ dispose: () => m.dispose() });
      return m;
    };
    this.specBars = mk(this.specMat);
    this.specCaps = mk(capMat);
    this.specColumnX = new Float32Array(cols);
    const pitch = (SPEC_HALF_W * 2) / cols;
    for (let j = 0; j < cols; j++)
      this.specColumnX[j] = (j - (cols - 1) / 2) * pitch;
  }

  private recolorSpectrum() {
    const B = this.nBins;
    const cols = B * 2;
    const p = this.palC;
    const stops = [p[0], p[1] ?? p[0], p[2] ?? p[0], p[0]];
    const c = this.tmpC;
    for (let j = 0; j < cols; j++) {
      const t =
        clamp(Math.abs(this.specColumnX[j]) / SPEC_HALF_W) * (stops.length - 1);
      const i = Math.min(stops.length - 2, Math.floor(t));
      c.copy(stops[i]).lerp(stops[i + 1], t - i);
      this.specBars.setColorAt(j, c);
      c.lerp(WHITE, 0.45);
      this.specCaps.setColorAt(j, c);
    }
    if (this.specBars.instanceColor)
      this.specBars.instanceColor.needsUpdate = true;
    if (this.specCaps.instanceColor)
      this.specCaps.instanceColor.needsUpdate = true;
  }

  private buildFixtures() {
    const { scene } = this;
    const beamGeo = this.own(
      new THREE.CylinderGeometry(
        0.06,
        1.7,
        BEAM_LEN,
        this.lowPower ? 20 : 32,
        1,
        true
      )
    );
    beamGeo.translate(0, -BEAM_LEN / 2, 0);
    const headGeo = this.own(new THREE.CylinderGeometry(0.28, 0.22, 0.5, 12));
    const headMat = this.own(
      new THREE.MeshLambertMaterial({ color: 0x1b1b26 })
    );
    const glowTex = this.own(new THREE.CanvasTexture(softSprite('glow')));

    const front = this.lowPower ? 4 : 8;
    const back = this.lowPower ? 0 : 4;
    const slots: THREE.Vector3[] = [];
    for (let i = 0; i < front; i++)
      slots.push(
        new THREE.Vector3(((i + 0.5) / front - 0.5) * 14.2, 8.15, -2.6)
      );
    for (let i = 0; i < back; i++)
      slots.push(new THREE.Vector3(((i + 0.5) / back - 0.5) * 13, 9.35, -6.1));

    slots.forEach((p, i) => {
      const mat = this.own(
        new THREE.ShaderMaterial({
          vertexShader: BEAM_VERT,
          fragmentShader: BEAM_FRAG,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          uniforms: {
            uColor: { value: new THREE.Color() },
            uIntensity: { value: 0 },
            uLen: { value: BEAM_LEN },
          },
        })
      );
      const pivot = new THREE.Group();
      pivot.position.copy(p);
      const beam = new THREE.Mesh(beamGeo, mat);
      beam.renderOrder = 3;
      pivot.add(beam);
      const head = new THREE.Mesh(headGeo, headMat);
      head.position.y = -0.1;
      pivot.add(head);
      const flareMat = this.own(
        new THREE.SpriteMaterial({
          map: glowTex,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          transparent: true,
        })
      );
      const flare = new THREE.Sprite(flareMat);
      flare.position.y = -0.38;
      flare.renderOrder = 4;
      pivot.add(flare);
      scene.add(pivot);

      let mBeam: THREE.Mesh | null = null;
      let mirror: THREE.Group | null = null;
      if (!this.lowPower) {
        // Reflection of the beam in the glossy floor.
        mBeam = new THREE.Mesh(beamGeo, mat);
        mBeam.renderOrder = -2;
        mirror = new THREE.Group();
        mirror.position.set(p.x, -p.y, p.z);
        mirror.scale.y = -1;
        mirror.add(mBeam);
        scene.add(mirror);
      }
      this.fixtures.push({
        pivot,
        beam,
        mBeam,
        mirror,
        mat,
        flare,
        pos: p.clone(),
        aim: new THREE.Vector2(p.x, 5),
        color: new THREE.Color(),
        phase: i * 0.7,
      });
    });
  }

  private buildLasers() {
    const n = this.lowPower ? 5 : 10;
    const coreGeo = this.own(
      new THREE.CylinderGeometry(0.018, 0.018, 46, 6, 1, true)
    );
    coreGeo.translate(0, -23, 0);
    const glowGeo = this.own(
      new THREE.CylinderGeometry(0.07, 0.07, 46, 8, 1, true)
    );
    glowGeo.translate(0, -23, 0);
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.02);
    const mk = () =>
      this.own(
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
          clippingPlanes: [plane],
        })
      );
    for (let i = 0; i < n; i++) {
      const core = mk();
      const glow = mk();
      const pivot = new THREE.Group();
      pivot.position.set(((i + 0.5) / n - 0.5) * 3.2, 9.05, -6.0);
      pivot.add(new THREE.Mesh(coreGeo, core), new THREE.Mesh(glowGeo, glow));
      pivot.visible = false;
      this.scene.add(pivot);
      this.lasers.push({ pivot, core, glow, i });
    }
  }

  private buildCrowd() {
    const N = this.lowPower ? 34 : 72;
    const rng = createRng(4242);
    const slots: { x: number; z: number }[] = [];
    const rows = this.lowPower ? 4 : 6;
    const perRow = Math.ceil((N - 1) / rows);
    for (let r = 0; r < rows; r++) {
      const z = 1.0 + r * 1.3;
      const half = 3.8 + r * 0.95;
      for (let k = 0; k < perRow; k++) {
        const t = perRow === 1 ? 0.5 : k / (perRow - 1);
        slots.push({
          x: lerp(-half, half, t) + (rng() - 0.5) * 0.5,
          z: z + (rng() - 0.5) * 0.5,
        });
      }
    }
    // Front-most / most central first: these become the named avatars.
    slots.sort(
      (a, b) => b.z - Math.abs(b.x) * 0.35 - (a.z - Math.abs(a.x) * 0.35)
    );
    this.persons = [
      { x: -1.9, z: 8.9, scale: 1.18, delay: 0, hype: 1, armPh: 0, sway: 0.4 },
      ...slots.slice(0, N - 1).map<Person>((s) => ({
        x: s.x,
        z: s.z,
        scale: 0.92 + rng() * 0.22,
        delay: rng() * 0.12,
        hype: rng(),
        armPh: rng() * 6.28,
        sway: rng() * 6.28,
      })),
    ];

    const body = this.own(new THREE.CapsuleGeometry(0.29, 0.66, 4, 10));
    body.translate(0, 0.78, 0);
    const head = this.own(new THREE.SphereGeometry(0.21, 14, 12));
    head.translate(0, 1.62, 0);
    const arm = this.own(new THREE.CapsuleGeometry(0.075, 0.5, 3, 6));
    arm.translate(0, 0.34, 0);

    const mat = this.own(
      new THREE.ShaderMaterial({
        vertexShader: PEOPLE_VERT,
        fragmentShader: PEOPLE_FRAG,
        uniforms: {
          uEnergy: { value: 0 },
          uFx: { value: 0.6 },
          uBeamTint: { value: new THREE.Color() },
        },
      })
    );
    const init = new THREE.Color(1, 1, 1);
    const mk = (g: THREE.BufferGeometry) => {
      const m = new THREE.InstancedMesh(g, mat, this.persons.length);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false;
      for (let i = 0; i < this.persons.length; i++) m.setColorAt(i, init);
      this.scene.add(m);
      this.own({ dispose: () => m.dispose() });
      return m;
    };
    this.people = {
      body: mk(body),
      head: mk(head),
      armL: mk(arm),
      armR: mk(arm),
      mat,
    };

    // User halo.
    this.userRingMat = this.own(
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.6,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const ringGeo = this.own(new THREE.RingGeometry(0.62, 0.82, 40));
    ringGeo.rotateX(-Math.PI / 2);
    this.userRing = new THREE.Mesh(ringGeo, this.userRingMat);
    this.userRing.position.set(this.persons[0].x, 0.03, this.persons[0].z);
    this.userRing.renderOrder = 2;
    this.scene.add(this.userRing);
  }

  private buildAtmosphere() {
    // Haze.
    const n = this.lowPower ? 36 : 90;
    this.smokePos = new Float32Array(n * 3);
    this.smokeVel = new Float32Array(n * 3);
    const rng = createRng(99);
    for (let i = 0; i < n; i++) {
      this.smokePos.set(
        [(rng() - 0.5) * 34, 0.4 + rng() * 5, -6 + rng() * 20],
        i * 3
      );
      this.smokeVel.set(
        [(rng() - 0.5) * 0.5, 0.05 + rng() * 0.2, (rng() - 0.5) * 0.3],
        i * 3
      );
    }
    const geo = this.own(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(this.smokePos, 3));
    const tex = this.own(new THREE.CanvasTexture(softSprite('smoke', 128)));
    this.smokeMat = this.own(
      new THREE.PointsMaterial({
        map: tex,
        size: 9,
        sizeAttenuation: true,
        transparent: true,
        depthWrite: false,
        opacity: 0.16,
        color: 0x9090c0,
        blending: THREE.AdditiveBlending,
      })
    );
    this.smoke = new THREE.Points(geo, this.smokeMat);
    this.smoke.frustumCulled = false;
    this.smoke.renderOrder = 5;
    this.scene.add(this.smoke);

    // Confetti.
    const cn = this.lowPower ? 80 : 180;
    this.confettiPos = new Float32Array(cn * 3).fill(-999);
    this.confettiVel = new Float32Array(cn * 3);
    this.confettiCol = new Float32Array(cn * 3);
    const cg = this.own(new THREE.BufferGeometry());
    cg.setAttribute('position', new THREE.BufferAttribute(this.confettiPos, 3));
    cg.setAttribute('color', new THREE.BufferAttribute(this.confettiCol, 3));
    this.confetti = new THREE.Points(
      cg,
      this.own(
        new THREE.PointsMaterial({
          size: 0.22,
          sizeAttenuation: true,
          vertexColors: true,
          transparent: true,
          depthWrite: false,
        })
      )
    );
    this.confetti.frustumCulled = false;
    this.confetti.renderOrder = 6;
    this.scene.add(this.confetti);
  }

  /* ------------------------------------------------------------ public API */

  setPalette(palette: RGB[]) {
    this.pal = palette;
    this.palC = palette.map(col);
    this.applyPalette();
    this.redrawScreen();
    this.redrawMarquee();
    this.setCrowd();
  }

  private applyPalette() {
    const p = this.palC;
    const a = p[0];
    const b = p[1] ?? p[0];
    (this.floorMat.uniforms.uAccent.value as THREE.Color).copy(a);
    (this.floorMat.uniforms.uAccent2.value as THREE.Color).copy(b);
    (this.screenMat.uniforms.uAccent.value as THREE.Color).copy(a);
    (this.screenReflectMat.uniforms.uAccent.value as THREE.Color).copy(a);
    (this.screenMat.uniforms.uAccent2.value as THREE.Color).copy(b);
    (this.screenReflectMat.uniforms.uAccent2.value as THREE.Color).copy(b);
    this.recolorSpectrum();
    this.key.color.copy(a).lerp(WHITE, 0.5);
    this.ambient.color.copy(b).lerp(new THREE.Color(0.3, 0.3, 0.5), 0.6);
    this.smokeMat.color.copy(a).lerp(new THREE.Color(0.5, 0.5, 0.7), 0.5);
    this.userRingMat.color.copy(a);
  }

  /** Source of spectrum frames (`useSpectrum().getSpectrumFrame`), read once per render frame. */
  setSpectrum(get: (() => SpectrumFrame) | null) {
    this.getSpectrum = get;
    this.wake();
  }

  setIntensity(v: number) {
    this.fx = clamp(v);
    this.wake();
  }

  setCameraMode(m: CameraMode) {
    this.cameraMode = m;
    this.cut = null;
    this.wake();
  }

  setUser(name: string) {
    if (name === this.userName) return;
    this.userName = name;
    this.setCrowd();
  }

  setMembers(names: string[]) {
    if (names.join('\u0000') === this.memberNames.join('\u0000')) return;
    this.memberNames = names;
    this.setCrowd();
  }

  setTrack(info: TrackInfo | null) {
    const key = info
      ? `${info.id}|${info.title}|${info.artist}|${info.index}|${info.total}`
      : '';
    if (key === this.trackKey && this.trackKey !== '') return;
    this.trackKey = key;
    this.track = info;
    this.seed = hashString(info?.id ?? 'stage');
    this.thumb = null;
    this.redrawScreen();
    this.redrawMarquee();
    if (info?.thumbnail) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (this.disposed || this.trackKey !== key) return;
        this.thumb = img;
        this.redrawScreen();
        this.wake();
      };
      img.src = info.thumbnail;
    }
    this.wake();
  }

  /** Enables / disables rendering (tab hidden, scrolled away...). */
  setActive(active: boolean) {
    this.active = active;
    if (active) this.wake();
    else this.stopLoop();
  }

  /** Render for a little while (also after interactions while paused). */
  wake(ms = 1800) {
    if (this.disposed) return;
    this.wakeUntil = performance.now() + ms;
    this.ensureLoop();
  }

  private ensureLoop() {
    if (this.unsub || this.disposed || !this.active) return;
    this.lastT = performance.now();
    this.unsub = subscribeFrame(this.onFrame);
  }

  private stopLoop() {
    this.unsub?.();
    this.unsub = null;
  }

  private onFrame = (snap: BeatSnapshot) => {
    if (this.disposed) return;
    const now = performance.now();
    if (!snap.playing && now > this.wakeUntil && this.live < 0.01) {
      // Fully faded out: draw the last (dark) frame and stop the loop.
      this.update(snap, 0.016, now);
      this.renderer.render(this.scene, this.camera);
      this.stopLoop();
      return;
    }
    const dt = Math.min(0.1, (now - this.lastT) / 1000);
    this.lastT = now;
    if (dt <= 0) return;
    this.update(snap, dt, now);
    this.renderer.render(this.scene, this.camera);
    this.adaptQuality(dt);
  };

  /** Lowers the pixel ratio if the GPU can't keep ~45 fps; raises it back when it can. */
  private adaptQuality(dt: number) {
    this.frameAcc += dt;
    this.frameN++;
    if (this.frameAcc < 1.5) return;
    const avg = this.frameAcc / this.frameN;
    this.frameAcc = 0;
    this.frameN = 0;
    const cap = Math.min(window.devicePixelRatio || 1, this.maxPixelRatio);
    if (avg > 0.026 && this.pixelRatio > 0.75) {
      this.slowFrames++;
      this.fastFrames = 0;
      this.setPixelRatio(Math.max(0.75, this.pixelRatio - 0.25));
    } else if (avg < 0.0185 && this.pixelRatio < cap && this.slowFrames < 3) {
      if (++this.fastFrames > 4) {
        this.fastFrames = 0;
        this.setPixelRatio(Math.min(cap, this.pixelRatio + 0.25));
      }
    }
  }

  private setPixelRatio(r: number) {
    this.pixelRatio = r;
    this.renderer.setPixelRatio(r);
    this.renderer.setSize(this.w, this.h, false);
  }

  resize() {
    const r = this.container.getBoundingClientRect();
    this.w = Math.max(2, Math.round(r.width));
    this.h = Math.max(2, Math.round(r.height));
    this.renderer.setSize(this.w, this.h, false);
    this.camera.aspect = this.w / this.h;
    this.camera.updateProjectionMatrix();
    // A resize clears the canvas: keep rendering briefly so it is repainted.
    this.wake(500);
  }

  /* -------------------------------------------------------------- content */

  private redrawScreen() {
    drawScreen(this.screenCanvas, {
      title: this.track?.title ?? '',
      artist: this.track?.artist ?? '',
      index: this.track?.index ?? 0,
      total: this.track?.total ?? 0,
      img: this.thumb,
      pal: this.pal,
    });
    this.screenTex.needsUpdate = true;
  }

  private redrawMarquee() {
    const w = drawMarquee(
      this.marqueeCanvas,
      this.track?.title ?? 'Sân khấu · Listen Together',
      this.pal
    );
    this.marqueeW = w;
    this.marqueeTex?.dispose();
    const tex = new THREE.CanvasTexture(this.marqueeCanvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    // Canvas is 128px tall for STRIP_H world units: visible width in canvas pixels.
    tex.repeat.set(((SCREEN_WORLD_W / STRIP_H) * 128) / w, 1);
    this.marqueeTex = tex;
    this.marqueeMat.map = tex;
    this.marqueeMat.needsUpdate = true;
  }

  /** Recreates the avatar badges and recolors the crowd. */
  private setCrowd() {
    for (const b of this.badges) {
      this.scene.remove(b);
      b.material.map?.dispose();
      b.material.dispose();
    }
    this.badges = [];
    const you = this.userName || 'Bạn';
    const named = this.memberNames
      .filter((n) => n && n !== this.userName)
      .slice(0, 12);
    const list: { idx: number; name: string; you: boolean }[] = [
      { idx: 0, name: you, you: true },
    ];
    named.forEach((name, i) => {
      if (i + 1 < this.persons.length)
        list.push({ idx: i + 1, name, you: false });
    });
    list.forEach((it, k) => {
      const canvas = document.createElement('canvas');
      drawBadge(
        canvas,
        it.name,
        it.you ? this.pal[0] : this.pal[(k + 1) % this.pal.length],
        it.you
      );
      const tex = new THREE.CanvasTexture(canvas);
      tex.minFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: tex,
          transparent: true,
          depthWrite: false,
        })
      );
      const p = this.persons[it.idx];
      const s = it.you ? 0.62 : 0.5;
      sp.scale.set(1.6 * s, 2 * s, 1);
      sp.position.set(p.x, 2.1 * p.scale + sp.scale.y / 2 + 0.05, p.z);
      sp.renderOrder = 7;
      sp.userData.base = sp.position.y;
      sp.userData.idx = it.idx;
      this.scene.add(sp);
      this.badges.push(sp);
    });
    this.recolorCrowd();
    this.wake();
  }

  private recolorCrowd() {
    const c = new THREE.Color();
    const named = this.badges.length;
    const parts = [
      this.people.body,
      this.people.head,
      this.people.armL,
      this.people.armR,
    ];
    for (let i = 0; i < this.persons.length; i++) {
      const base = this.palC[i % this.palC.length];
      if (i === 0) c.copy(this.palC[0]).lerp(WHITE, 0.25);
      else if (i < named) c.copy(base).lerp(WHITE, 0.2);
      else c.copy(base).multiplyScalar(0.55 + ((i * 37) % 10) / 25);
      for (const m of parts) m.setColorAt(i, c);
    }
    for (const m of parts)
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }

  /* -------------------------------------------------------------- update */

  private onBeat(beat: number, rng: Rng) {
    this.beatT = 0;
    // Lasers fire on every (real or simulated) beat; downbeats hit harder.
    this.laserKick = beat % 4 === 0 ? 1 : 0.7;
    if (beat % 4 !== 0) return;
    const bar = beat / 4;
    if (bar % 2 === 0) {
      this.lightMode = Math.floor(rng() * 5);
      this.laserTarget = rng() < 0.65 ? 1 : 0;
    }
    // Camera cut on a downbeat (seeded per track + bar).
    if (this.cameraMode === 'auto' && this.fx > 0.15 && bar > 0) {
      if (this.cut && beat >= this.cut.endBeat) this.cut = null;
      else if (!this.cut && rng() < 0.3 + 0.2 * this.fx) {
        const [pos, target] = pick(rng, CUTS)(rng() < 0.5 ? 1 : -1);
        this.cut = {
          pos,
          target,
          dir: target.clone().sub(pos).normalize(),
          endBeat: beat + (rng() < 0.5 ? 8 : 16),
        };
      }
    }
    // With live audio confetti is fired by strong bass hits instead (see readSpectrum).
    if (!this.realAudio && this.fx > 0.45 && rng() < 0.5)
      this.burstConfetti(rng);
  }

  private burstConfetti(rng: Rng) {
    const n = this.confettiPos.length / 3;
    const cnt = Math.floor(n * (0.5 + 0.5 * this.fx));
    for (let i = 0; i < n; i++) {
      if (i >= cnt) {
        this.confettiPos[i * 3 + 1] = -999;
        continue;
      }
      const left = i % 2 === 0;
      this.confettiPos.set([left ? -6.2 : 6.2, 1.2, -1.3 + rng() * 1.5], i * 3);
      this.confettiVel.set(
        [(left ? 1 : -1) * (1 + rng() * 5), 7 + rng() * 8, 1 + rng() * 6],
        i * 3
      );
      const c = this.palC[i % this.palC.length];
      this.confettiCol.set([c.r, c.g, c.b], i * 3);
    }
    (
      this.confetti.geometry.getAttribute('color') as THREE.BufferAttribute
    ).needsUpdate = true;
    this.confettiLife = 3.2;
  }

  private update(raw: BeatSnapshot, dt: number, now: number) {
    // The beat clock can briefly report beat -1 right after start: clamp.
    const snap = raw.beat < 0 ? { ...raw, beat: 0 } : raw;
    this.time += dt;
    const playing = snap.playing;
    this.live += ((playing ? 1 : 0) - this.live) * damp(2.2, dt);
    const live = this.live;
    const fx = this.fx;
    const punch = snap.energy * live * (0.25 + 0.75 * fx);
    const base = (0.18 + 0.82 * fx) * (0.14 + 0.86 * live);
    const frame = this.readSpectrum(snap, dt);

    if (playing && snap.beat !== this.lastBeat) {
      this.onBeat(snap.beat, createRng(mixSeed(this.seed, snap.beat)));
      this.lastBeat = snap.beat;
    }
    if (!playing) this.lastBeat = -1;
    this.beatT = Math.min(1, this.beatT + dt * (snap.bpm / 60));

    this.updateSpectrum(frame, dt, live);
    this.updateFixtures(snap, dt, base, punch, frame);
    this.updateLasers(snap, dt, live, punch);
    this.updateScreen(dt, punch);
    this.updateCrowd(snap, live, punch);
    this.updateAtmosphere(dt, live, punch);
    this.updateCamera(dt, now, punch);

    const bd = this.bands;
    const bassNow = Math.max(bd.bass, this.bassKick * 0.8) * live;
    const fu = this.floorMat.uniforms;
    fu.uTime.value = this.time;
    fu.uEnergy.value = punch;
    fu.uBeatT.value = this.beatT;
    fu.uFx.value = fx;
    fu.uBass.value = bassNow;
    fu.uMid.value = bd.mid * live;

    this.ambient.intensity = 0.8 + 0.6 * punch;
    this.key.intensity = 0.9 + 1.2 * punch;
    const gain = (0.25 + 0.75 * live) * (0.55 + 0.9 * punch + 0.5 * bassNow);
    for (const m of this.accentStrips)
      m.color.copy(this.palC[0]).multiplyScalar(gain);
  }

  /**
   * Pulls the frame from the spectrum source (once per render frame), smooths
   * the band energies and detects strong bass hits (-> confetti, bass kick).
   * Without a source the bands follow the beat energy (gentle fallback).
   */
  private readSpectrum(snap: BeatSnapshot, dt: number): SpectrumFrame | null {
    const f = this.getSpectrum ? this.getSpectrum() : null;
    const b = this.bands;
    const live = snap.playing;
    const tb = f ? f.bass : snap.energy * 0.5;
    const tm = f ? f.mid : snap.energy * 0.35;
    const tt = f ? f.treble : snap.energy * 0.25;
    const tl = f ? f.level : snap.energy * 0.4;
    const k = (to: number, from: number) => damp(to > from ? 22 : 7, dt);
    b.bass += (tb - b.bass) * k(tb, b.bass);
    b.mid += (tm - b.mid) * k(tm, b.mid);
    b.treble += (tt - b.treble) * k(tt, b.treble);
    b.level += (tl - b.level) * k(tl, b.level);
    this.realAudio = !!f && f.real && live;

    const rise = tb - this.bassAvg;
    this.bassAvg += (tb - this.bassAvg) * damp(1.8, dt);
    this.bassKick *= Math.exp(-6 * dt);
    this.laserKick *= Math.exp(-3.4 * dt);
    if (
      this.realAudio &&
      tb > 0.42 &&
      rise > 0.12 &&
      this.time - this.lastBassHit > 0.28
    ) {
      this.lastBassHit = this.time;
      const strength = clamp(rise / 0.3);
      this.bassKick = Math.max(this.bassKick, strength);
      if (
        strength > 0.55 &&
        this.fx > 0.45 &&
        this.time - this.lastConfetti > 1.6 &&
        this.confettiLife < 1.2
      ) {
        this.lastConfetti = this.time;
        this.burstConfetti(
          createRng(mixSeed(this.seed, 0xc0f, this.hitCount++))
        );
      }
    }
    return f;
  }

  /** LED columns + the bars on the wall texture (all driven by the same frame). */
  private updateSpectrum(
    frame: SpectrumFrame | null,
    dt: number,
    live: number
  ) {
    const B = this.nBins;
    const bins = frame?.bins;
    const L = bins?.length ?? 0;
    const d = this.dummy;
    const maxH = this.lowPower ? 1.9 : 2.4;
    const gain = (0.5 + 0.5 * this.fx) * maxH;
    const pitch = (SPEC_HALF_W * 2) / (B * 2);
    const w = pitch * 0.72;
    const data = this.specData;
    d.rotation.set(0, 0, 0);
    for (let k = 0; k < B; k++) {
      let v = 0;
      if (bins && L)
        v = clamp(bins[L === B ? k : Math.min(L - 1, Math.floor((k * L) / B))]);
      // Peak cap: holds briefly, then falls with gravity.
      if (v >= this.specPeak[k]) {
        this.specPeak[k] = v;
        this.specHold[k] = -0.32;
      } else {
        this.specHold[k] += dt;
        if (this.specHold[k] > 0)
          this.specPeak[k] = Math.max(
            v,
            this.specPeak[k] - this.specHold[k] * 1.7 * dt
          );
      }
      const pk = this.specPeak[k];
      const h = 0.05 + v * gain;
      const capY = SPEC_BASE_Y + 0.07 + pk * gain;
      const j0 = B - 1 - k;
      const j1 = B + k;
      for (let side = 0; side < 2; side++) {
        const j = side ? j1 : j0;
        const x = this.specColumnX[j];
        const z = -1.25 - (Math.abs(x) / SPEC_HALF_W) ** 2 * 0.9;
        d.position.set(x, SPEC_BASE_Y, z);
        d.scale.set(w, h, 0.22);
        d.updateMatrix();
        this.specBars.setMatrixAt(j, d.matrix);
        d.position.set(x, capY, z);
        d.scale.set(w, 0.05, 0.24);
        d.updateMatrix();
        this.specCaps.setMatrixAt(j, d.matrix);
      }
      data[k * 4] = Math.round(v * 255);
      data[k * 4 + 1] = Math.round(pk * 255);
    }
    this.specBars.instanceMatrix.needsUpdate = true;
    this.specCaps.instanceMatrix.needsUpdate = true;
    this.specTex.needsUpdate = true;
    this.specMat.uniforms.uGlow.value = this.bands.bass * 0.35 * live;
    const bass = Math.max(this.bands.bass, this.bassKick * 0.8) * live;
    for (const m of [this.screenMat, this.screenReflectMat])
      m.uniforms.uBass.value = bass;
  }

  private updateFixtures(
    snap: BeatSnapshot,
    dt: number,
    base: number,
    punch: number,
    frame: SpectrumFrame | null
  ) {
    this.sweepT += dt * (0.8 + 0.9 * this.bands.mid);
    const t = this.sweepT;
    const clock = this.time;
    const { mid, treble } = this.bands;
    const bins = frame?.bins;
    const L = bins?.length ?? 0;
    const n = this.fixtures.length;
    const mode = this.lightMode;
    const k = damp(3.2, dt);
    let poolN = 0;
    this.beamTint.setRGB(0, 0, 0);
    const colorStep = Math.floor(snap.beat / 2);
    for (let i = 0; i < n; i++) {
      const f = this.fixtures[i];
      const u = n > 1 ? i / (n - 1) : 0.5;
      let ax = 0;
      let az = 4;
      switch (mode) {
        case 0: // sweep
          ax = Math.sin(t * 0.9 + f.phase) * 8;
          az = 4.5 + Math.sin(t * 0.6 + f.phase * 1.3) * 4.5;
          break;
        case 1: // fan
          ax = (u - 0.5) * 17 * (0.55 + 0.45 * Math.sin(t * 0.5));
          az = 5 + Math.sin(t * 1.3 + u * 3) * 3;
          break;
        case 2: // converge on the crowd
          ax = Math.sin(t * 0.7) * 3.2 + (u - 0.5) * 1.4;
          az = 5.5 + Math.cos(t * 0.5) * 2.5;
          break;
        case 3: // criss-cross
          ax = (i % 2 ? 1 : -1) * (1.2 + (0.5 + 0.5 * Math.sin(t * 0.8)) * 7);
          az = 2.5 + ((i * 1.7) % 6);
          break;
        default: // wash the stage
          ax = (u - 0.5) * 12 + Math.sin(t * 1.4 + i) * 0.8;
          az = -3.8 + Math.sin(t * 0.9 + i * 0.5) * 1.2;
      }
      ax += Math.sin(i * 12.9898) * punch * 1.8; // kick on the beat
      f.aim.x += (ax - f.aim.x) * k;
      f.aim.y += (az - f.aim.y) * k;

      // Aim the beam at (aim.x, 0, aim.y).
      this.tmpV.set(f.aim.x - f.pos.x, -f.pos.y, f.aim.y - f.pos.z);
      const dist = this.tmpV.length();
      this.tmpV.divideScalar(dist);
      const tz = Math.asin(clamp(this.tmpV.x, -1, 1));
      const tx = Math.atan2(-this.tmpV.z, -this.tmpV.y);
      f.pivot.rotation.set(tx, 0, tz);
      const s = dist / BEAM_LEN;
      f.beam.scale.set(s, s, s);
      if (f.mBeam && f.mirror) {
        f.mBeam.rotation.set(tx, 0, tz);
        f.mBeam.scale.set(s, s, s);
        f.mirror.visible = base > 0.01;
      }

      // Colors drift to white with the treble; each beam also listens to "its" band
      // (centre = bass, outer beams = highs, like the LED columns).
      this.tmpC
        .copy(this.palC[(i + colorStep) % this.palC.length])
        .lerp(WHITE, clamp(treble * 0.5));
      f.color.lerp(this.tmpC, damp(5 + treble * 8, dt));
      const bv =
        bins && L
          ? bins[Math.min(L - 1, Math.floor(Math.abs(u * 2 - 1) * L * 0.8))]
          : 0;
      const inten =
        base *
        (0.34 + 0.5 * punch + 0.7 * mid + 0.55 * bv) *
        (0.72 + 0.28 * Math.sin(clock * 2 + f.phase));
      f.mat.uniforms.uIntensity.value = inten;
      (f.mat.uniforms.uColor.value as THREE.Color).copy(f.color);
      f.beam.visible = inten > 0.01;
      f.flare.visible = inten > 0.01;
      f.flare.material.color.copy(f.color);
      f.flare.material.opacity = clamp(inten * 0.9, 0, 1);
      const fs = 1.4 + punch * 1.2 + treble * 0.9;
      f.flare.scale.set(fs, fs, 1);

      if (poolN < 10) {
        this.poolUniform[poolN].set(
          f.aim.x,
          f.aim.y,
          0.55 + dist * 0.085,
          inten * 0.55
        );
        this.poolColUniform[poolN].copy(f.color);
        poolN++;
        this.beamTint.r += f.color.r / n;
        this.beamTint.g += f.color.g / n;
        this.beamTint.b += f.color.b / n;
      }
    }
    this.floorMat.uniforms.uPoolN.value = poolN;
  }

  private updateLasers(
    snap: BeatSnapshot,
    dt: number,
    live: number,
    punch: number
  ) {
    this.laserGate +=
      (this.laserTarget * (this.fx > 0.3 ? 1 : 0) * live - this.laserGate) *
      damp(1.6, dt);
    const t = this.time;
    const n = this.lasers.length;
    const fanMode = (Math.floor(snap.beat / 8) + 0) % 3;
    // Beat kick: lasers flash on every beat even when the bar-level gate is closed.
    const kick = this.fx > 0.3 ? this.laserKick * live : 0;
    const gate = Math.max(this.laserGate, kick);
    const on = gate > 0.03;
    for (const l of this.lasers) {
      l.pivot.visible = on;
      if (!on) continue;
      const u = n > 1 ? l.i / (n - 1) - 0.5 : 0;
      let tz: number;
      let tx: number;
      if (fanMode === 0) {
        tz = u * (1.2 + Math.sin(t * 0.8) * 0.9);
        tx = -0.45 + Math.sin(t * 1.1 + l.i * 0.4) * 0.35;
      } else if (fanMode === 1) {
        tz = Math.sin(t * 1.3 + l.i * 0.5) * 1.1;
        tx = -0.7 + Math.cos(t * 0.9 + l.i) * 0.25;
      } else {
        tz = u * 2.6 * Math.sin(t * 0.6);
        tx = -0.4 - Math.abs(Math.sin(t * 0.9 + l.i * 0.3)) * 0.5;
      }
      l.pivot.rotation.set(tx - kick * 0.1, 0, tz * (1 + kick * 0.25));
      const c = this.palC[(l.i + (fanMode & 1)) % this.palC.length];
      const g = gate * (0.5 + 0.5 * punch) * (this.fx * 0.8 + 0.2);
      l.core.color.copy(c).lerp(WHITE, 0.55);
      l.glow.color.copy(c);
      l.core.opacity = clamp(g * 0.95, 0, 1);
      l.glow.opacity = clamp(g * 0.22, 0, 1);
    }
  }

  private updateScreen(dt: number, punch: number) {
    for (const m of [this.screenMat, this.screenReflectMat]) {
      m.uniforms.uEnergy.value = punch;
      m.uniforms.uTime.value = this.time;
      m.uniforms.uFx.value = this.fx;
    }
    if (this.marqueeTex) {
      const speedPx = 150;
      this.marqueeTex.offset.x =
        (this.marqueeTex.offset.x + (speedPx * dt) / this.marqueeW) % 1;
    }
    this.marqueeMat.opacity = 0.92;
    this.marqueeMat.color.setScalar(0.8 + 0.2 * this.live * (0.5 + punch));
  }

  private updateCrowd(snap: BeatSnapshot, live: number, punch: number) {
    const d = this.dummy;
    const t = this.time;
    const ph = snap.phase;
    const { body, head, armL, armR, mat } = this.people;
    mat.uniforms.uEnergy.value = punch;
    mat.uniforms.uFx.value = this.fx;
    (mat.uniforms.uBeamTint.value as THREE.Color).copy(this.beamTint);

    const bassDrive = Math.max(this.bands.bass, this.bassKick * 0.9);
    const jumpAmp = (0.1 + 0.34 * this.fx) * (0.5 + 1.0 * bassDrive);
    const accent = snap.beat % 4 === 0 ? 1 : 0.7;
    for (let i = 0; i < this.persons.length; i++) {
      const p = this.persons[i];
      // Jump shaped around the beat (each person reacts a touch late).
      const phi = clamp((ph - p.delay) / 0.6);
      const jump =
        Math.sin(Math.PI * phi) *
        accent *
        live *
        (0.45 + 0.55 * p.hype) *
        jumpAmp *
        (i === 0 ? 1.25 : 1);
      const bob =
        (Math.sin(t * 1.6 + p.sway) * 0.025 + 0.025) * (1 - live * 0.5);
      const y = jump + bob;
      const s = p.scale;
      const squash = 1 + Math.sin(Math.PI * phi) * 0.04 * live;

      d.rotation.set(0, 0, Math.sin(t * 0.9 + p.sway) * 0.05 * (0.4 + live));
      d.position.set(p.x, y, p.z);
      d.scale.set(s / Math.sqrt(squash), s * squash, s / Math.sqrt(squash));
      d.updateMatrix();
      body.setMatrixAt(i, d.matrix);
      head.setMatrixAt(i, d.matrix);

      // Arms: down when idle, raised and waving when hyped.
      const raise = clamp(
        live * (0.25 + 0.9 * p.hype * (0.3 + this.fx)) +
          punch * 0.4 * p.hype +
          this.bands.mid * 0.2,
        0,
        1
      );
      const wave = Math.sin(t * 5 + p.armPh) * 0.25 * raise;
      const lift = jump > 0 ? -jump * 0.6 : 0;
      const angleL = lerp(2.9, 0.35, raise) + wave + lift;
      const angleR =
        lerp(2.9, 0.35, raise) - wave * (i % 3 === 0 ? -1 : 1) + lift;
      d.scale.set(s, s, s);
      d.rotation.set(0, 0, angleL);
      d.position.set(p.x - 0.33 * s, y + 1.3 * s, p.z);
      d.updateMatrix();
      armL.setMatrixAt(i, d.matrix);
      d.rotation.set(0, 0, -angleR);
      d.position.set(p.x + 0.33 * s, y + 1.3 * s, p.z);
      d.updateMatrix();
      armR.setMatrixAt(i, d.matrix);
    }
    for (const m of [body, head, armL, armR])
      m.instanceMatrix.needsUpdate = true;

    // Badges ride on their person.
    for (const b of this.badges) {
      const p = this.persons[b.userData.idx as number];
      const j =
        Math.sin(Math.PI * clamp((ph - p.delay) / 0.6)) * live * 0.3 * jumpAmp;
      b.position.y =
        (b.userData.base as number) + j + Math.sin(t * 2 + p.sway) * 0.03;
    }
    const pulse = 1 + punch * 0.35;
    this.userRing.scale.set(pulse, 1, pulse);
    this.userRingMat.opacity = 0.3 + 0.5 * punch * live;
  }

  private updateAtmosphere(dt: number, live: number, punch: number) {
    const n = this.smokePos.length / 3;
    const p = this.smokePos;
    const v = this.smokeVel;
    const lvl = this.bands.level * live;
    const flow = 1 + lvl * 1.4;
    for (let i = 0; i < n; i++) {
      const o = i * 3;
      p[o] += v[o] * dt * flow + Math.sin(this.time * 0.3 + i) * 0.1 * dt;
      p[o + 1] += v[o + 1] * dt * flow;
      p[o + 2] += v[o + 2] * dt * flow;
      if (p[o + 1] > 6) p[o + 1] = 0.2;
      if (p[o] > 17) p[o] = -17;
      if (p[o] < -17) p[o] = 17;
      if (p[o + 2] > 14) p[o + 2] = -6;
      if (p[o + 2] < -6) p[o + 2] = 14;
    }
    (
      this.smoke.geometry.getAttribute('position') as THREE.BufferAttribute
    ).needsUpdate = true;
    // Haze density follows the loudness.
    this.smokeMat.size = 9 + lvl * 3;
    this.smokeMat.opacity =
      (0.06 + 0.1 * this.fx) * (0.45 + 0.55 * live) * (0.7 + 0.9 * lvl) +
      punch * 0.05;

    if (this.confettiLife > 0) {
      this.confettiLife -= dt;
      const cp = this.confettiPos;
      const cv = this.confettiVel;
      for (let i = 0; i < cp.length; i += 3) {
        if (cp[i + 1] < -100) continue;
        cv[i + 1] -= 9 * dt;
        cv[i] *= 1 - 0.6 * dt;
        cv[i + 2] *= 1 - 0.6 * dt;
        cp[i] += cv[i] * dt;
        cp[i + 1] += cv[i + 1] * dt;
        cp[i + 2] += cv[i + 2] * dt;
        if (cp[i + 1] < 0.05) cp[i + 1] = -999;
      }
      (
        this.confetti.geometry.getAttribute('position') as THREE.BufferAttribute
      ).needsUpdate = true;
      (this.confetti.material as THREE.PointsMaterial).opacity = clamp(
        this.confettiLife,
        0,
        1
      );
    }
  }

  private updateCamera(dt: number, now: number, punch: number) {
    const t = this.time;
    const aspect = this.camera.aspect;
    const portrait = aspect < 1;
    const dist =
      (portrait ? 1.15 + (1 - aspect) * 0.9 : aspect < 1.4 ? 1.1 : 1) * 15.5;
    const orbit = (az: number, el: number, target: THREE.Vector3) =>
      new THREE.Vector3(
        target.x + Math.sin(az) * dist * Math.cos(el),
        target.y + Math.sin(el) * dist,
        target.z + Math.cos(az) * dist * Math.cos(el)
      );
    let pos: THREE.Vector3;
    let tgt: THREE.Vector3;

    if (this.cameraMode === 'fixed') {
      tgt = new THREE.Vector3(0, 3.2, -2);
      pos = orbit(this.manual.az, this.manual.el, tgt);
    } else if (this.cut) {
      const c = this.cut;
      pos = c.pos
        .clone()
        .addScaledVector(c.dir, ((t * 0.35) % 6) * 0.15 - (portrait ? 2 : 0));
      tgt = c.target.clone();
    } else {
      const az = Math.sin(t * 0.1) * 0.55 + Math.sin(t * 0.043 + 1) * 0.22;
      const el = 0.1 + 0.05 * Math.sin(t * 0.13);
      tgt = new THREE.Vector3(Math.sin(t * 0.07) * 0.8, 3.2, -2);
      pos = orbit(az, el, tgt);
    }
    const isCut = !!this.cut && this.cameraMode === 'auto';
    if (isCut !== this.camWasCut) {
      // Hard cut.
      this.camPos.copy(pos);
      this.camTarget.copy(tgt);
    } else {
      const k = damp(this.cameraMode === 'fixed' ? 6 : 4, dt);
      this.camPos.lerp(pos, k);
      this.camTarget.lerp(tgt, k);
    }
    this.camWasCut = isCut;
    const shake = this.fx * punch * 0.045;
    this.camera.position.set(
      this.camPos.x + Math.sin(now * 0.05) * shake,
      this.camPos.y + Math.cos(now * 0.067) * shake,
      this.camPos.z
    );
    this.camera.lookAt(this.camTarget);
    this.camera.fov =
      (portrait ? 62 : 52) - punch * 1.2 - this.bassKick * this.fx * 0.7;
    this.camera.updateProjectionMatrix();
  }

  /* -------------------------------------------------------- interaction */

  private onPointerDown = (e: PointerEvent) => {
    if (this.cameraMode !== 'fixed') return;
    this.dragging = true;
    this.lastPointer = { x: e.clientX, y: e.clientY };
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.dragging) return;
    const dx = e.clientX - this.lastPointer.x;
    const dy = e.clientY - this.lastPointer.y;
    this.lastPointer = { x: e.clientX, y: e.clientY };
    this.manual.az = clamp(this.manual.az - dx * 0.005, -1.4, 1.4);
    this.manual.el = clamp(this.manual.el + dy * 0.004, 0.02, 0.9);
    this.wake(1200);
  };

  private onPointerUp = () => {
    this.dragging = false;
  };

  /* ------------------------------------------------------------- dispose */

  dispose() {
    this.disposed = true;
    this.stopLoop();
    this.ro.disconnect();
    const el = this.renderer.domElement;
    el.removeEventListener('pointerdown', this.onPointerDown);
    el.removeEventListener('webglcontextlost', this.onLost);
    el.removeEventListener('webglcontextrestored', this.onRestored);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    for (const b of this.badges) {
      b.material.map?.dispose();
      b.material.dispose();
    }
    this.marqueeTex?.dispose();
    for (const d of this.disposables) d.dispose();
    this.disposables = [];
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    el.remove();
  }
}

/** True when a WebGL2 context can be created (three.js needs WebGL2). */
export function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!c.getContext('webgl2');
  } catch {
    return false;
  }
}
