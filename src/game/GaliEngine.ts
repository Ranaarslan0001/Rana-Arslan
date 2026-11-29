import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundEngine } from './audio';
import {
  buildCoinMesh,
  buildGaliBuildingSection,
  buildObstacleMesh,
  buildPowerupMesh,
  buildRunnerRig,
  RunnerRig,
} from './galiModels';
import {
  CHARACTERS,
  computeEffectiveMultiplier,
  computeRunSpeed,
  evaluateObstacleInteraction,
  generateTrackChunk,
  GRAVITY,
  HOVERBOARD_COOLDOWN,
  JUMP_VELOCITY,
  laneToX,
  POWERUP_DURATIONS,
  SLIDE_DURATION,
  SUPER_JUMP_VELOCITY,
  tryActivateHoverboard,
} from './runnerLogic';
import { createGaliTextures, GaliTextures } from './textures';
import {
  ActivePowerups,
  BannerMessage,
  CharacterId,
  CoinEntity,
  GameScreenState,
  HudSnapshot,
  Lane,
  ObstacleEntity,
  PowerupEntity,
  PowerupKind,
  RunMissionStats,
} from './types';
import { ZERO_RUN_MISSION_STATS } from './missions';

// Reusable scratch objects to keep render loop zero-GC
const _mat4 = new THREE.Matrix4();
const _vec3 = new THREE.Vector3();
const _scaleVec = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _color = new THREE.Color();

interface PooledParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  colorHex: number;
}

interface StreetSection {
  group: THREE.Group;
  zStart: number; // +Z edge; spans [zStart, zStart - SECTION_LENGTH]
}

interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onBanner: (msg: BannerMessage) => void;
  onCrash: (causeLabel: string, finalHud: HudSnapshot) => void;
  onKeyCollected: () => void;
  onCoinCollected: (amount: number) => void;
  onBoardConsumed: () => void;
}

const SECTION_LENGTH = 36;
const SECTION_COUNT = 5;
const PARTICLE_POOL_SIZE = 120;

export class GaliEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: GaliTextures;
  private sunLight: THREE.DirectionalLight;
  private isSoftwareGl: boolean;

  private frameId = 0;
  private disposed = false;
  private lastTime = performance.now();

  private screenState: GameScreenState = 'title';
  private selectedCharId: CharacterId = 'zain';
  private runnerRig!: RunnerRig;

  // Road & building sections
  private sections: StreetSection[] = [];
  private roadMeshTemplateGeo: THREE.PlaneGeometry;
  private roadMaterial: THREE.MeshStandardMaterial;

  // Dynamic entities & their 3D meshes
  private obstacles: ObstacleEntity[] = [];
  private obstacleMeshes = new Map<number, THREE.Group>();
  private coins: CoinEntity[] = [];
  private coinMeshes = new Map<number, THREE.Group>();
  private powerups: PowerupEntity[] = [];
  private powerupMeshes = new Map<number, THREE.Group>();
  private nextGenZ = -42;
  private chunkCounter = 0;
  private genIds = { nextId: 1 };

  // Pooled particles
  private particleMesh: THREE.InstancedMesh;
  private particles: PooledParticle[] = [];
  private particleCursor = 0;

  // Player simulation state
  private lane: Lane = 0;
  private playerX = 0;
  private playerY = 0;
  private playerZ = 0;
  private vy = 0;
  private grounded = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private slideBufferTimer = 0;
  private slideTimer = 0;
  private recentlySwitchedTimer = 0;
  private squashX = 1;
  private squashY = 1;
  private stridePhase = 0;

  // Run progression & timers
  private runElapsed = 0;
  private speed = 15.5;
  private distance = 0;
  private score = 0;
  private runCoins = 0;
  private totalCoinsBank = 0;
  private keysBank = 0;
  private boardsBank = 10;
  private revivesUsed = 0;
  private invulnTimer = 0;
  private hitstopTimer = 0;
  private crashBeatTimer = 0;
  private pendingCrashCause = '';
  private cameraTrauma = 0;
  private nextMilestone = 250;
  private bannerIdCounter = 1;
  private hudEmitTimer = 0;
  private jetpackEmitTimer = 0;
  private boardEmitTimer = 0;
  private boardTimer = 0;
  private boardCooldown = 0;
  private runMissionStats: RunMissionStats = { ...ZERO_RUN_MISSION_STATS };

  private activePowerups: ActivePowerups = {
    magnet: 0,
    multiplier: 0,
    jetpack: 0,
    sneakers: 0,
  };

  // Camera tracking
  private camPos = new THREE.Vector3(0, 4.3, 7.6);
  private camLook = new THREE.Vector3(0, 1.5, -10);

  // Touch swipe & double-tap tracking
  private touchStartX = 0;
  private touchStartY = 0;
  private touchActive = false;
  private pointerMoved = false;
  private lastTapTime = 0;
  private lastTapX = 0;
  private lastTapY = 0;

  private resizeObserver: ResizeObserver;

  constructor(
    container: HTMLElement,
    initialChar: CharacterId,
    totalCoins: number,
    keys: number,
    boards: number,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.selectedCharId = initialChar;
    this.totalCoinsBank = totalCoins;
    this.keysBank = keys;
    this.boardsBank = boards;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#7ad0ff');
    this.scene.fog = new THREE.Fog('#7ad0ff', 58, 132);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(58, width / height, 0.2, 200);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    // Warm sun key light + cool sky/earth hemisphere + soft rim light
    const hemi = new THREE.HemisphereLight(0xa5e4ff, 0xd89f74, 0.85);
    this.scene.add(hemi);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 1.85);
    this.sunLight.position.set(18, 28, 14);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 90;
    this.sunLight.shadow.camera.left = -22;
    this.sunLight.shadow.camera.right = 22;
    this.sunLight.shadow.camera.top = 24;
    this.sunLight.shadow.camera.bottom = -24;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    const rim = new THREE.DirectionalLight(0xffffff, 0.45);
    rim.position.set(-12, 10, -24);
    this.scene.add(rim);

    // Procedural textures & road material
    this.textures = createGaliTextures(this.renderer);
    this.roadMeshTemplateGeo = new THREE.PlaneGeometry(10.6, SECTION_LENGTH);
    this.roadMeshTemplateGeo.rotateX(-Math.PI / 2);
    this.roadMaterial = new THREE.MeshStandardMaterial({
      map: this.textures.roadAlbedo,
      bumpMap: this.textures.roadBump,
      bumpScale: 0.04,
      color: 0xffffff,
      roughness: 0.85,
      metalness: 0.04,
    });

    // Build initial street sections
    this.initStreetSections();

    // Build character rig
    this.rebuildRunnerMesh();

    // Build pooled particle ring buffer
    const pGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
    const pMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.35,
      metalness: 0.1,
    });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, PARTICLE_POOL_SIZE);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.frustumCulled = false;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        size: 1,
        colorHex: 0xffd23f,
      });
      _mat4.makeScale(0, 0, 0);
      this.particleMesh.setMatrixAt(i, _mat4);
      _color.setHex(0xffffff);
      this.particleMesh.setColorAt(i, _color);
    }
    this.scene.add(this.particleMesh);

    // Seed decorative starter coins on the title vista
    this.spawnStarterRunwayCoins();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind events
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.handlePointerDown);
    canvas.addEventListener('pointermove', this.handlePointerMove);
    canvas.addEventListener('pointerup', this.handlePointerUp);
    canvas.addEventListener('pointercancel', this.handlePointerUp);
    canvas.addEventListener('dblclick', this.handleDblClick);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.scheduleNextFrame();
  }

  private initStreetSections() {
    for (let i = 0; i < SECTION_COUNT; i++) {
      const zStart = 12 - i * SECTION_LENGTH;
      const group = new THREE.Group();

      const road = new THREE.Mesh(this.roadMeshTemplateGeo, this.roadMaterial);
      road.position.set(0, 0, -SECTION_LENGTH * 0.5);
      road.receiveShadow = true;
      group.add(road);

      const buildings = buildGaliBuildingSection(SECTION_LENGTH, this.textures, i + 1);
      group.add(buildings);

      group.position.z = zStart;
      this.scene.add(group);
      this.sections.push({ group, zStart });
    }
  }

  private disposeObject3D(root: THREE.Object3D) {
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m && typeof m.dispose === 'function') {
            m.dispose();
          }
        }
      }
    });
  }

  private clearParticles() {
    let anyCleared = false;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const p = this.particles[i];
      if (p.active) {
        p.active = false;
        _mat4.makeScale(0, 0, 0);
        this.particleMesh.setMatrixAt(i, _mat4);
        anyCleared = true;
      }
    }
    if (anyCleared && this.particleMesh) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
    }
  }

  private rebuildRunnerMesh() {
    if (this.runnerRig) {
      this.scene.remove(this.runnerRig.root);
      this.disposeObject3D(this.runnerRig.root);
    }
    const cfg = CHARACTERS.find((c) => c.id === this.selectedCharId) ?? CHARACTERS[0];
    this.runnerRig = buildRunnerRig(cfg, this.textures);
    this.runnerRig.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.scene.add(this.runnerRig.root);
  }

  public setCharacter(charId: CharacterId) {
    if (this.selectedCharId === charId) return;
    this.selectedCharId = charId;
    this.rebuildRunnerMesh();
  }

  public syncBank(totalCoins: number, keys: number, boards: number) {
    this.totalCoinsBank = totalCoins;
    this.keysBank = keys;
    this.boardsBank = boards;
    this.emitHud();
  }

  public setScreenState(state: GameScreenState) {
    const prev = this.screenState;
    this.screenState = state;
    if (state === 'title') {
      this.resetWorldForTitle();
    } else if (state === 'playing' && prev !== 'playing') {
      this.lastTime = performance.now();
    }
  }

  public startNewRun() {
    soundEngine.unlock();
    this.clearDynamicEntities();
    this.clearParticles();

    this.lane = 0;
    this.playerX = 0;
    this.playerY = 0;
    this.playerZ = 0;
    this.vy = 0;
    this.grounded = true;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.slideBufferTimer = 0;
    this.slideTimer = 0;
    this.recentlySwitchedTimer = 0;
    this.squashX = 1;
    this.squashY = 1;
    this.stridePhase = 0;

    this.runElapsed = 0;
    this.speed = computeRunSpeed(0);
    this.distance = 0;
    this.score = 0;
    this.runCoins = 0;
    this.revivesUsed = 0;
    this.invulnTimer = 0;
    this.hitstopTimer = 0;
    this.crashBeatTimer = 0;
    this.pendingCrashCause = '';
    this.cameraTrauma = 0;
    this.nextMilestone = 250;
    this.boardTimer = 0;
    this.boardCooldown = 0;
    this.boardEmitTimer = 0;
    this.lastTapTime = 0;
    this.runMissionStats = { ...ZERO_RUN_MISSION_STATS };
    this.activePowerups = { magnet: 0, multiplier: 0, jetpack: 0, sneakers: 0 };

    // Reset street sections around z=0
    for (let i = 0; i < this.sections.length; i++) {
      this.sections[i].zStart = 12 - i * SECTION_LENGTH;
      this.sections[i].group.position.z = this.sections[i].zStart;
    }

    this.runnerRig.root.visible = true;
    this.runnerRig.root.position.set(0, 0, 0);
    this.runnerRig.root.rotation.set(0, 0, 0);
    this.runnerRig.bodyPivot.position.set(0, 0, 0);
    this.runnerRig.bodyPivot.rotation.set(0, 0, 0);
    this.runnerRig.bodyPivot.scale.set(1, 1, 1);
    this.runnerRig.jetpackMesh.visible = false;
    this.runnerRig.boardMesh.visible = false;
    this.runnerRig.shadow.position.y = 0.02;
    this.runnerRig.shadow.scale.set(1, 1, 1);

    this.camPos.set(0, 4.3, 7.6);
    this.camLook.set(0, 1.5, -12);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    this.nextGenZ = -42;
    this.chunkCounter = 0;
    this.spawnStarterRunwayCoins();
    this.ensureAheadTrack();

    this.lastTime = performance.now();
    this.screenState = 'playing';
    this.emitHud();
    this.pushBanner('Chalo! Dash Ahead!', 'boost');
  }

  public reviveWithKey(keysCost: number) {
    if (this.keysBank < keysCost) return;
    this.keysBank -= keysCost;
    this.revivesUsed += 1;
    this.performSafeRevive('Key Save! Keep Dashing!');
  }

  public reviveFromAd() {
    this.performSafeRevive('Ad Save! Keep Dashing!');
  }

  private performSafeRevive(bannerText: string) {
    this.crashBeatTimer = 0;
    this.hitstopTimer = 0;
    this.cameraTrauma = 0;
    this.pendingCrashCause = '';
    this.invulnTimer = 2.6;
    this.vy = 0;
    this.playerY = 0;
    this.grounded = true;
    this.slideTimer = 0;
    this.boardTimer = 0;
    this.squashX = 1;
    this.squashY = 1;
    this.runnerRig.root.visible = true;
    this.runnerRig.bodyPivot.position.set(0, 0, 0);
    this.runnerRig.bodyPivot.rotation.set(0, 0, 0);
    this.runnerRig.bodyPivot.scale.set(1, 1, 1);
    this.runnerRig.boardMesh.visible = false;

    // Clear nearby obstacles so player spawns safely
    const toRemove: number[] = [];
    for (const obs of this.obstacles) {
      if (obs.z < this.playerZ + 12 && obs.z > this.playerZ - 34) {
        toRemove.push(obs.id);
      }
    }
    for (const id of toRemove) {
      this.removeObstacleById(id);
    }

    this.spawnBurst(this.playerX, 1.2, this.playerZ, 0x5be0ff, 20);
    soundEngine.playRevive();
    this.lastTime = performance.now();
    this.screenState = 'playing';
    this.pushBanner(bannerText, 'key');
    this.emitHud();
  }

  private resetWorldForTitle() {
    this.clearDynamicEntities();
    this.clearParticles();
    this.lane = 0;
    this.playerX = 0;
    this.playerY = 0;
    this.playerZ = 0;
    this.vy = 0;
    this.grounded = true;
    this.slideTimer = 0;
    this.crashBeatTimer = 0;
    this.hitstopTimer = 0;
    this.invulnTimer = 0;
    this.cameraTrauma = 0;
    this.squashX = 1;
    this.squashY = 1;
    this.boardTimer = 0;
    this.boardCooldown = 0;
    this.lastTapTime = 0;
    this.activePowerups = { magnet: 0, multiplier: 0, jetpack: 0, sneakers: 0 };
    this.runnerRig.root.visible = true;
    this.runnerRig.root.position.set(0, 0, 0);
    this.runnerRig.root.rotation.set(0, 0, 0);
    this.runnerRig.bodyPivot.position.set(0, 0, 0);
    this.runnerRig.bodyPivot.rotation.set(0, 0, 0);
    this.runnerRig.bodyPivot.scale.set(1, 1, 1);
    this.runnerRig.jetpackMesh.visible = false;
    this.runnerRig.boardMesh.visible = false;
    this.runnerRig.shadow.position.y = 0.02;
    this.runnerRig.shadow.scale.set(1, 1, 1);

    for (let i = 0; i < this.sections.length; i++) {
      this.sections[i].zStart = 12 - i * SECTION_LENGTH;
      this.sections[i].group.position.z = this.sections[i].zStart;
    }
    this.nextGenZ = -42;
    this.spawnStarterRunwayCoins();
  }

  private spawnStarterRunwayCoins() {
    // Safe opening streak of gold coins straight ahead on center lane
    for (let i = 0; i < 6; i++) {
      const coin: CoinEntity = {
        id: this.genIds.nextId++,
        lane: 0,
        x: 0,
        y: 0.85,
        z: -10 - i * 3.2,
        collected: false,
      };
      this.coins.push(coin);
      const mesh = buildCoinMesh(false);
      mesh.position.set(coin.x, coin.y, coin.z);
      this.scene.add(mesh);
      this.coinMeshes.set(coin.id, mesh);
    }
  }

  private clearDynamicEntities() {
    for (const m of this.obstacleMeshes.values()) {
      this.scene.remove(m);
      this.disposeObject3D(m);
    }
    for (const m of this.coinMeshes.values()) {
      this.scene.remove(m);
      this.disposeObject3D(m);
    }
    for (const m of this.powerupMeshes.values()) {
      this.scene.remove(m);
      this.disposeObject3D(m);
    }
    this.obstacleMeshes.clear();
    this.coinMeshes.clear();
    this.powerupMeshes.clear();
    this.obstacles = [];
    this.coins = [];
    this.powerups = [];
  }

  private removeObstacleById(id: number) {
    const mesh = this.obstacleMeshes.get(id);
    if (mesh) {
      this.scene.remove(mesh);
      this.disposeObject3D(mesh);
      this.obstacleMeshes.delete(id);
    }
    this.obstacles = this.obstacles.filter((o) => o.id !== id);
  }

  private ensureAheadTrack() {
    while (this.nextGenZ > this.playerZ - 145) {
      const difficulty01 = Math.min(1, this.runElapsed / 90);
      const chunk = generateTrackChunk(this.nextGenZ, difficulty01, this.genIds);
      this.nextGenZ = chunk.nextStartZ;
      this.chunkCounter++;

      for (const obs of chunk.obstacles) {
        this.obstacles.push(obs);
        const mesh = buildObstacleMesh(obs.kind, this.textures);
        mesh.position.set(laneToX(obs.lane), 0, obs.z);
        this.scene.add(mesh);
        this.obstacleMeshes.set(obs.id, mesh);
      }

      for (const coin of chunk.coins) {
        this.coins.push(coin);
        const mesh = buildCoinMesh(Boolean(coin.isKey));
        mesh.position.set(coin.x, coin.y, coin.z);
        this.scene.add(mesh);
        this.coinMeshes.set(coin.id, mesh);
      }

      for (const p of chunk.powerups) {
        this.powerups.push(p);
        const mesh = buildPowerupMesh(p.kind);
        mesh.position.set(laneToX(p.lane), p.y, p.z);
        this.scene.add(mesh);
        this.powerupMeshes.set(p.id, mesh);
      }
    }
  }

  // Input actions (exposed for touch buttons + keyboard + swipe)
  public moveLeft() {
    if (this.screenState !== 'playing' || this.crashBeatTimer > 0) return;
    if (this.lane > -1) {
      this.lane = (this.lane - 1) as Lane;
      this.recentlySwitchedTimer = 0.45;
      soundEngine.playDodge();
    }
  }

  public moveRight() {
    if (this.screenState !== 'playing' || this.crashBeatTimer > 0) return;
    if (this.lane < 1) {
      this.lane = (this.lane + 1) as Lane;
      this.recentlySwitchedTimer = 0.45;
      soundEngine.playDodge();
    }
  }

  public triggerJump() {
    if (this.screenState !== 'playing' || this.crashBeatTimer > 0) return;
    if (this.activePowerups.jetpack > 0) return;
    this.jumpBufferTimer = 0.14;
  }

  public triggerSlide() {
    if (this.screenState !== 'playing' || this.crashBeatTimer > 0) return;
    if (this.activePowerups.jetpack > 0) return;
    if (!this.grounded && this.playerY > 0.15) {
      // Fast-fall slam to ground!
      this.vy = Math.min(this.vy, -24);
      this.slideBufferTimer = 0.22;
      soundEngine.playSlide();
      return;
    }
    this.slideBufferTimer = 0.12;
  }

  public triggerHoverboard() {
    if (this.screenState !== 'playing' || this.crashBeatTimer > 0) return;
    if (this.activePowerups.jetpack > 0) return;
    const res = tryActivateHoverboard(this.boardTimer, this.boardCooldown, this.boardsBank);
    if (!res.activated) {
      if (res.reason && (this.boardCooldown > 0 || this.boardsBank <= 0)) {
        this.pushBanner(res.reason, this.boardsBank <= 0 ? 'warn' : 'key');
      }
      return;
    }
    this.boardsBank = Math.max(0, this.boardsBank - 1);
    this.callbacks.onBoardConsumed();
    this.runMissionStats.boardsUsed += 1;
    this.boardTimer = res.boardRemaining;
    this.boardCooldown = res.boardCooldown;
    this.runnerRig.boardMesh.visible = true;
    this.squashX = 1.18;
    this.squashY = 0.82;
    soundEngine.playBoardOpen();
    this.spawnBurst(this.playerX, this.playerY + 0.3, this.playerZ, 0x5be0ff, 18);
    this.pushBanner(`Hoverboard Open! (${this.boardsBank} left)`, 'key');
    this.emitHud();
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    if (this.screenState !== 'playing') return;
    if (e.repeat) return;

    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      e.preventDefault();
      this.moveLeft();
    } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      e.preventDefault();
      this.moveRight();
    } else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
      e.preventDefault();
      this.triggerJump();
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      e.preventDefault();
      this.triggerSlide();
    } else if (e.code === 'KeyB' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      e.preventDefault();
      this.triggerHoverboard();
    }
  };

  private handlePointerDown = (e: PointerEvent) => {
    if (this.screenState !== 'playing') return;
    soundEngine.unlock();
    this.touchStartX = e.clientX;
    this.touchStartY = e.clientY;
    this.touchActive = true;
    this.pointerMoved = false;
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (!this.touchActive || this.screenState !== 'playing') return;
    const dx = e.clientX - this.touchStartX;
    const dy = e.clientY - this.touchStartY;
    if (Math.hypot(dx, dy) >= 16) {
      this.pointerMoved = true;
    }
    const threshold = 26;
    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

    this.touchActive = false;
    this.pointerMoved = true;
    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) this.moveLeft();
      else this.moveRight();
    } else {
      if (dy < 0) this.triggerJump();
      else this.triggerSlide();
    }
  };

  private handlePointerUp = (e: PointerEvent) => {
    const wasTap = this.touchActive && !this.pointerMoved;
    this.touchActive = false;
    if (!wasTap || this.screenState !== 'playing') return;

    const now = performance.now();
    const dist = Math.hypot(e.clientX - this.lastTapX, e.clientY - this.lastTapY);
    if (now - this.lastTapTime <= 450 && dist < 90) {
      this.lastTapTime = 0;
      this.triggerHoverboard();
    } else {
      this.lastTapTime = now;
      this.lastTapX = e.clientX;
      this.lastTapY = e.clientY;
    }
  };

  private handleDblClick = () => {
    if (this.screenState !== 'playing') return;
    if (this.boardTimer <= 0) {
      this.triggerHoverboard();
    }
  };

  private handleWindowBlur = () => {
    this.touchActive = false;
  };

  private handleVisibilityChange = () => {
    if (document.hidden) {
      this.touchActive = false;
    }
  };

  private handleResize() {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    if (w <= 0 || h <= 0) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private pushBanner(text: string, tone: BannerMessage['tone']) {
    this.callbacks.onBanner({
      id: this.bannerIdCounter++,
      text,
      tone,
    });
  }

  private buildRunStatsSnapshot(): RunMissionStats {
    return {
      ...this.runMissionStats,
      runCoins: this.runCoins,
      distance: Math.floor(this.distance),
      score: Math.floor(this.score),
    };
  }

  private emitHud() {
    this.callbacks.onHudUpdate({
      score: Math.floor(this.score),
      distance: Math.floor(this.distance),
      runCoins: this.runCoins,
      totalCoins: this.totalCoinsBank,
      keys: this.keysBank,
      boards: this.boardsBank,
      multiplier: computeEffectiveMultiplier(this.activePowerups),
      speed: Math.round(this.speed),
      activePowerups: { ...this.activePowerups },
      boardRemaining: this.boardTimer,
      boardCooldown: this.boardCooldown,
      revivesUsed: this.revivesUsed,
      runStats: this.buildRunStatsSnapshot(),
    });
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: number, count: number) {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
      p.active = true;
      p.x = x + (Math.random() - 0.5) * 0.4;
      p.y = y + (Math.random() - 0.5) * 0.35;
      p.z = z + (Math.random() - 0.5) * 0.4;
      p.vx = (Math.random() - 0.5) * 6.5;
      p.vy = 2.0 + Math.random() * 5.2;
      p.vz = (Math.random() - 0.5) * 5.0 - 2.0;
      p.maxLife = 0.35 + Math.random() * 0.3;
      p.life = p.maxLife;
      p.size = 0.65 + Math.random() * 0.85;
      p.colorHex = colorHex;
    }
  }

  private updateParticles(dt: number) {
    let anyUpdated = false;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyUpdated = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        _mat4.makeScale(0, 0, 0);
        this.particleMesh.setMatrixAt(i, _mat4);
        continue;
      }
      p.vy -= 18 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const s = p.size * (p.life / p.maxLife);
      _vec3.set(p.x, Math.max(0.05, p.y), p.z);
      _scaleVec.set(s, s, s);
      _quat.identity();
      _mat4.compose(_vec3, _quat, _scaleVec);
      this.particleMesh.setMatrixAt(i, _mat4);
      _color.setHex(p.colorHex);
      this.particleMesh.setColorAt(i, _color);
    }
    if (anyUpdated) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) {
        this.particleMesh.instanceColor.needsUpdate = true;
      }
    }
  }

  private tick = () => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    if (this.screenState === 'title') {
      this.updateTitleCameraAndIdle(dt, now * 0.001);
    } else if (this.screenState === 'playing') {
      this.updatePlaying(dt, now * 0.001);
    } else if (this.screenState === 'gameover') {
      this.updateParticles(dt);
    }

    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  };

  private scheduleNextFrame() {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateTitleCameraAndIdle(dt: number, elapsedSec: number) {
    // Gentle camera tour pan looking down the sunlit Gali with runner framed cleanly above bottom dock
    const sway = Math.sin(elapsedSec * 0.7) * 0.65;
    _vec3.set(sway, 2.25 + Math.sin(elapsedSec * 1.1) * 0.12, 4.9);
    this.camera.position.lerp(_vec3, 1 - Math.exp(-3 * dt));
    _vec3.set(0, 0.65, -7);
    this.camera.lookAt(_vec3);

    // Face runner 3/4 toward camera on Title screen so White Lion face, mane & white suit shine
    this.runnerRig.root.rotation.y = Math.PI * 0.86 + Math.sin(elapsedSec * 0.9) * 0.12;

    // Subtle breathing idle on runner
    this.runnerRig.bodyPivot.position.y = Math.sin(elapsedSec * 3.4) * 0.03;
    this.runnerRig.leftArm.rotation.x = Math.sin(elapsedSec * 2.2) * 0.08;
    this.runnerRig.rightArm.rotation.x = -Math.sin(elapsedSec * 2.2) * 0.08;
    this.runnerRig.leftLeg.rotation.x = 0;
    this.runnerRig.rightLeg.rotation.x = 0;
    if (this.runnerRig.tail) {
      this.runnerRig.tail.rotation.y = Math.sin(elapsedSec * 3.1) * 0.22;
    }

    // Spin starter coins on street ahead
    for (const coin of this.coins) {
      const m = this.coinMeshes.get(coin.id);
      if (m) {
        m.rotation.y += dt * 2.8;
        m.position.y = coin.y + Math.sin(elapsedSec * 3.5 + coin.z) * 0.08;
      }
    }
  }

  private updatePlaying(dt: number, elapsedSec: number) {
    // Always decay camera trauma & particles in real dt
    this.cameraTrauma = Math.max(0, this.cameraTrauma - dt * 1.8);
    this.updateParticles(dt);

    // Crash beat animation (brief topple before gameover modal appears)
    if (this.crashBeatTimer > 0) {
      this.crashBeatTimer -= dt;
      this.runnerRig.bodyPivot.rotation.x = THREE.MathUtils.damp(
        this.runnerRig.bodyPivot.rotation.x,
        -Math.PI * 0.45,
        12,
        dt
      );
      this.runnerRig.bodyPivot.position.y = THREE.MathUtils.damp(
        this.runnerRig.bodyPivot.position.y,
        0.2,
        10,
        dt
      );
      this.updateCameraRig(dt);
      if (this.crashBeatTimer <= 0) {
        const finalHud: HudSnapshot = {
          score: Math.floor(this.score),
          distance: Math.floor(this.distance),
          runCoins: this.runCoins,
          totalCoins: this.totalCoinsBank,
          keys: this.keysBank,
          boards: this.boardsBank,
          multiplier: computeEffectiveMultiplier(this.activePowerups),
          speed: Math.round(this.speed),
          activePowerups: { ...this.activePowerups },
          boardRemaining: this.boardTimer,
          boardCooldown: this.boardCooldown,
          revivesUsed: this.revivesUsed,
          runStats: this.buildRunStatsSnapshot(),
        };
        this.screenState = 'gameover';
        this.callbacks.onCrash(this.pendingCrashCause, finalHud);
      }
      return;
    }

    // Hitstop freeze
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.updateCameraRig(dt);
      return;
    }

    // Sub-step simulation so ramps, jumps, and high-speed collisions stay smooth even at coarse frame times
    const subSteps = Math.max(1, Math.min(4, Math.ceil(dt / 0.017)));
    const subDt = dt / subSteps;
    let supportY = 0;
    let lastVx = 0;
    let totalDz = 0;

    for (let step = 0; step < subSteps; step++) {
      this.runElapsed += subDt;
      const jetpackActive = this.activePowerups.jetpack > 0;
      const baseSpeed = computeRunSpeed(this.runElapsed);
      this.speed = jetpackActive ? Math.max(baseSpeed + 9, 28) : baseSpeed;

      for (const key of ['magnet', 'multiplier', 'jetpack', 'sneakers'] as PowerupKind[]) {
        if (this.activePowerups[key] > 0) {
          this.activePowerups[key] = Math.max(0, this.activePowerups[key] - subDt);
        }
      }
      if (this.boardTimer > 0) {
        this.boardTimer = Math.max(0, this.boardTimer - subDt);
        if (this.boardTimer === 0) {
          this.boardCooldown = HOVERBOARD_COOLDOWN;
        }
      } else if (this.boardCooldown > 0) {
        this.boardCooldown = Math.max(0, this.boardCooldown - subDt);
      }
      this.invulnTimer = Math.max(0, this.invulnTimer - subDt);
      this.recentlySwitchedTimer = Math.max(0, this.recentlySwitchedTimer - subDt);

      // Forward movement toward -Z
      const dz = this.speed * subDt;
      totalDz += dz;
      this.playerZ -= dz;
      this.distance += dz;
      const mult = computeEffectiveMultiplier(this.activePowerups);
      this.score += dz * 1.4 * mult;

      if (this.distance >= this.nextMilestone) {
        this.pushBanner(`${this.nextMilestone}m Shabaash!`, 'boost');
        this.nextMilestone += 250;
      }

      // Smooth lane X damping + tilt lean
      const targetX = laneToX(this.lane);
      const prevX = this.playerX;
      this.playerX = THREE.MathUtils.damp(this.playerX, targetX, 16, subDt);
      lastVx = (this.playerX - prevX) / subDt;

      // Jump / Slide buffering & vertical physics
      if (this.grounded) {
        this.coyoteTimer = 0.1;
      } else {
        this.coyoteTimer = Math.max(0, this.coyoteTimer - subDt);
      }
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - subDt);
      this.slideBufferTimer = Math.max(0, this.slideBufferTimer - subDt);

      if (jetpackActive) {
        this.playerY = THREE.MathUtils.damp(this.playerY, 4.4, 7, subDt);
        this.vy = 0;
        this.grounded = false;
        this.slideTimer = 0;
        this.runnerRig.jetpackMesh.visible = true;
        this.jetpackEmitTimer -= subDt;
        if (this.jetpackEmitTimer <= 0) {
          this.jetpackEmitTimer = 0.04;
          this.spawnBurst(this.playerX, this.playerY + 0.6, this.playerZ + 0.4, 0xff5a36, 2);
        }
      } else {
        this.runnerRig.jetpackMesh.visible = false;

        if (this.jumpBufferTimer > 0 && (this.grounded || this.coyoteTimer > 0)) {
          const superJump = this.activePowerups.sneakers > 0;
          this.vy = superJump ? SUPER_JUMP_VELOCITY : JUMP_VELOCITY;
          this.grounded = false;
          this.coyoteTimer = 0;
          this.jumpBufferTimer = 0;
          this.slideTimer = 0;
          this.squashX = 0.84;
          this.squashY = 1.2;
          this.runMissionStats.jumps += 1;
          soundEngine.playJump(superJump);
          this.spawnBurst(this.playerX, this.playerY + 0.1, this.playerZ, 0xfef3c7, 5);
        }

        if (this.slideBufferTimer > 0 && this.grounded) {
          this.slideTimer = SLIDE_DURATION;
          this.slideBufferTimer = 0;
          this.squashX = 1.2;
          this.squashY = 0.72;
          this.runMissionStats.slides += 1;
          soundEngine.playSlide();
        }

        if (this.slideTimer > 0) {
          this.slideTimer = Math.max(0, this.slideTimer - subDt);
        }

        this.vy += GRAVITY * subDt;
        this.playerY += this.vy * subDt;
      }

      // Check obstacle interactions & landing surfaces (ramps / truck roofs)
      supportY = 0;
      const isSliding = this.slideTimer > 0;

      if (!jetpackActive) {
        for (const obs of this.obstacles) {
          const res = evaluateObstacleInteraction(
            this.playerX,
            this.playerY,
            this.playerZ,
            isSliding,
            obs
          );

          if (res.onTopY !== null && res.onTopY > supportY) {
            supportY = res.onTopY;
          }

          if (res.nearMiss && !obs.nearMissAwarded && this.recentlySwitchedTimer > 0) {
            obs.nearMissAwarded = true;
            this.runMissionStats.nearMisses += 1;
            this.score += 25 * mult;
            soundEngine.playNearMiss();
            this.pushBanner(`Near Miss +${25 * mult}`, 'boost');
          }

          if (res.hit && this.invulnTimer <= 0) {
            if (this.boardTimer > 0) {
              // Hoverboard / Skateboard absorbs the crash and clears nearby traffic!
              this.boardTimer = 0;
              this.boardCooldown = HOVERBOARD_COOLDOWN;
              this.invulnTimer = 2.2;
              this.cameraTrauma = 0.45;
              this.runnerRig.boardMesh.visible = false;
              soundEngine.playBoardBreak();
              this.spawnBurst(this.playerX, this.playerY + 0.6, this.playerZ, 0x5be0ff, 22);
              this.pushBanner('Board Shield Saved You!', 'key');
              const clearIds = this.obstacles
                .filter((o) => o.z < this.playerZ + 8 && o.z > this.playerZ - 22)
                .map((o) => o.id);
              for (const cid of clearIds) {
                this.removeObstacleById(cid);
              }
              this.emitHud();
              break;
            }
            this.pendingCrashCause = res.causeLabel;
            this.crashBeatTimer = 0.48;
            this.hitstopTimer = 0.05;
            this.cameraTrauma = 1.0;
            soundEngine.playCrash();
            this.spawnBurst(this.playerX, this.playerY + 1.0, this.playerZ, 0xff5a36, 22);
            this.runnerRig.root.position.set(this.playerX, this.playerY, this.playerZ);
            return;
          }
        }

        if (this.playerY <= supportY) {
          if (!this.grounded && this.vy < -5) {
            this.squashX = 1.22;
            this.squashY = 0.78;
            soundEngine.playLand();
            this.spawnBurst(this.playerX, supportY + 0.05, this.playerZ, 0xe2e8f0, 4);
          }
          this.playerY = supportY;
          this.vy = 0;
          this.grounded = true;
        } else {
          this.grounded = false;
        }
      }

      // Collect coins & keys (with optional Magnet pull!)
      const magnetOn = this.activePowerups.magnet > 0;
      const playerCenterY = this.playerY + (isSliding ? 0.5 : 0.95);
      for (const coin of this.coins) {
        if (coin.collected) continue;
        const mesh = this.coinMeshes.get(coin.id);
        if (!mesh) continue;

        mesh.rotation.y += subDt * 3.8;

        if (magnetOn && !coin.isKey) {
          const dx = this.playerX - coin.x;
          const dy = playerCenterY - coin.y;
          const dzCoin = this.playerZ - coin.z;
          const distSq = dx * dx + dy * dy + dzCoin * dzCoin;
          if (distSq < 144) {
            const pull = Math.min(1, subDt * 15);
            coin.x += dx * pull;
            coin.y += dy * pull;
            coin.z += dzCoin * pull;
            mesh.position.set(coin.x, coin.y, coin.z);
          }
        }

        const dx = Math.abs(this.playerX - coin.x);
        const dy = Math.abs(playerCenterY - coin.y);
        const dzc = Math.abs(this.playerZ - coin.z);

        if (dx < 0.95 && dy < 1.15 && dzc < 1.15) {
          coin.collected = true;
          mesh.visible = false;
          if (coin.isKey) {
            this.keysBank += 1;
            soundEngine.playKey();
            this.spawnBurst(coin.x, coin.y, coin.z, 0x5be0ff, 14);
            this.pushBanner('+1 Cyan Key!', 'key');
            this.callbacks.onKeyCollected();
          } else {
            const gain = mult;
            this.runCoins += gain;
            this.totalCoinsBank += gain;
            this.score += 10 * gain;
            soundEngine.playCoin();
            this.spawnBurst(coin.x, coin.y, coin.z, 0xffd23f, 6);
            this.callbacks.onCoinCollected(gain);
          }
          this.emitHud();
        }
      }

      // Collect powerups
      for (const p of this.powerups) {
        if (p.collected) continue;
        const mesh = this.powerupMeshes.get(p.id);
        if (!mesh) continue;
        mesh.rotation.y += subDt * 2.4;
        mesh.position.y = p.y + Math.sin(elapsedSec * 4 + p.z) * 0.14;

        const px = laneToX(p.lane);
        if (
          Math.abs(this.playerX - px) < 1.0 &&
          Math.abs(playerCenterY - p.y) < 1.25 &&
          Math.abs(this.playerZ - p.z) < 1.25
        ) {
          p.collected = true;
          mesh.visible = false;
          this.runMissionStats.powerups += 1;
          this.activePowerups[p.kind] = POWERUP_DURATIONS[p.kind];
          soundEngine.playPowerup();
          this.spawnBurst(px, p.y, p.z, 0xff5a36, 16);

          const label =
            p.kind === 'magnet'
              ? 'Coin Magnet Active!'
              : p.kind === 'multiplier'
              ? '2x Score & Coins!'
              : p.kind === 'jetpack'
              ? 'Chai Jetpack Boost!'
              : 'Super Sneakers!';
          this.pushBanner(label, 'boost');
          this.emitHud();
        }
      }
    }

    const jetpackActive = this.activePowerups.jetpack > 0;
    const boardActive = this.boardTimer > 0 && !jetpackActive;
    const isSliding = this.slideTimer > 0;

    this.runnerRig.boardMesh.visible = boardActive;
    if (boardActive) {
      this.boardEmitTimer -= dt;
      if (this.boardEmitTimer <= 0) {
        this.boardEmitTimer = 0.06;
        this.spawnBurst(this.playerX, this.playerY + 0.14, this.playerZ + 0.55, 0x5be0ff, 1);
      }
    }

    // Update runner 3D rig & stride animation
    this.squashX = THREE.MathUtils.damp(this.squashX, 1, 14, dt);
    this.squashY = THREE.MathUtils.damp(this.squashY, 1, 14, dt);

    const boardLift = boardActive ? 0.14 + (this.grounded ? Math.sin(elapsedSec * 9) * 0.03 : 0) : 0;
    this.runnerRig.root.position.set(this.playerX, this.playerY + boardLift, this.playerZ);
    this.runnerRig.root.rotation.y = THREE.MathUtils.damp(this.runnerRig.root.rotation.y, 0, 14, dt);
    this.runnerRig.bodyPivot.position.set(0, 0, 0);
    // Invulnerability blink
    this.runnerRig.root.visible =
      this.invulnTimer <= 0 || Math.floor(elapsedSec * 18) % 2 === 0;

    // Contact shadow stays pinned to supportY (ground or truck roof)
    this.runnerRig.shadow.position.y = Math.max(0.02, supportY - (this.playerY + boardLift) + 0.02);
    const heightAboveFloor = Math.max(0, this.playerY - supportY);
    const shadowScale = Math.max(0.35, 1 - heightAboveFloor * 0.14);
    this.runnerRig.shadow.scale.set(shadowScale, 1, shadowScale);

    // Body pose
    this.runnerRig.bodyPivot.scale.set(
      this.squashX,
      isSliding ? 0.56 : this.squashY,
      this.squashX
    );
    this.runnerRig.bodyPivot.rotation.y = THREE.MathUtils.damp(
      this.runnerRig.bodyPivot.rotation.y,
      boardActive && !isSliding ? 0.36 : 0,
      14,
      dt
    );
    this.runnerRig.bodyPivot.rotation.z = THREE.MathUtils.clamp(-lastVx * 0.032, -0.32, 0.32);
    this.runnerRig.bodyPivot.rotation.x = isSliding
      ? 0.48
      : jetpackActive
      ? -0.22
      : !this.grounded
      ? -0.1
      : -0.06;

    // Stride sync to distance traveled (skate/surf stance while riding hoverboard!)
    this.stridePhase += totalDz * 0.9;
    const swing = boardActive
      ? 0.18
      : this.grounded && !isSliding
      ? Math.sin(this.stridePhase) * 0.88
      : 0.25;
    this.runnerRig.leftLeg.rotation.x = swing;
    this.runnerRig.rightLeg.rotation.x = -swing;
    this.runnerRig.leftArm.rotation.x = boardActive ? -0.3 : -swing * 0.85;
    this.runnerRig.rightArm.rotation.x = boardActive ? 0.3 : swing * 0.85;
    if (this.runnerRig.tail) {
      this.runnerRig.tail.rotation.y = Math.sin(this.stridePhase * 1.1) * 0.28;
    }

    // Recycle street sections ahead of player
    for (const sec of this.sections) {
      if (sec.zStart - SECTION_LENGTH > this.playerZ + 18) {
        let minZ = Infinity;
        for (const s of this.sections) {
          if (s.zStart < minZ) minZ = s.zStart;
        }
        sec.zStart = minZ - SECTION_LENGTH;
        sec.group.position.z = sec.zStart;
      }
    }

    // Prune passed entities behind camera
    this.pruneBehindEntities();
    this.ensureAheadTrack();

    // Update sun shadow follower & camera
    this.sunLight.position.set(this.playerX + 18, 28, this.playerZ + 14);
    this.sunLight.target.position.set(this.playerX, 0, this.playerZ - 14);
    this.updateCameraRig(dt);

    // Throttled HUD updates (~10Hz)
    this.hudEmitTimer -= dt;
    if (this.hudEmitTimer <= 0) {
      this.hudEmitTimer = 0.1;
      this.emitHud();
    }
  }

  private updateCameraRig(dt: number) {
    const targetFov = this.activePowerups.jetpack > 0 ? 67 : 58 + (this.speed - 15.5) * 0.22;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 6, dt);
      this.camera.updateProjectionMatrix();
    }

    const desiredX = this.playerX * 0.65;
    const desiredY = this.playerY + 4.35;
    const desiredZ = this.playerZ + 7.8;

    this.camPos.x = THREE.MathUtils.damp(this.camPos.x, desiredX, 9, dt);
    this.camPos.y = THREE.MathUtils.damp(this.camPos.y, desiredY, 8, dt);
    this.camPos.z = THREE.MathUtils.damp(this.camPos.z, desiredZ, 18, dt);

    const shakeMag = this.cameraTrauma * this.cameraTrauma * 0.42;
    const sx = shakeMag > 0 ? (Math.random() - 0.5) * shakeMag : 0;
    const sy = shakeMag > 0 ? (Math.random() - 0.5) * shakeMag : 0;

    this.camera.position.set(this.camPos.x + sx, this.camPos.y + sy, this.camPos.z);
    _vec3.set(this.playerX * 0.45, this.playerY + 1.55, this.playerZ - 13);
    this.camera.lookAt(_vec3);
  }

  private pruneBehindEntities() {
    const cutoffZ = this.playerZ + 16;

    if (this.obstacles.some((o) => o.z > cutoffZ)) {
      const kept: ObstacleEntity[] = [];
      for (const o of this.obstacles) {
        if (o.z > cutoffZ) {
          const m = this.obstacleMeshes.get(o.id);
          if (m) {
            this.scene.remove(m);
            this.disposeObject3D(m);
          }
          this.obstacleMeshes.delete(o.id);
        } else {
          kept.push(o);
        }
      }
      this.obstacles = kept;
    }

    if (this.coins.some((c) => c.z > cutoffZ || c.collected)) {
      const kept: CoinEntity[] = [];
      for (const c of this.coins) {
        if (c.z > cutoffZ || c.collected) {
          const m = this.coinMeshes.get(c.id);
          if (m) {
            this.scene.remove(m);
            this.disposeObject3D(m);
          }
          this.coinMeshes.delete(c.id);
        } else {
          kept.push(c);
        }
      }
      this.coins = kept;
    }

    if (this.powerups.some((p) => p.z > cutoffZ || p.collected)) {
      const kept: PowerupEntity[] = [];
      for (const p of this.powerups) {
        if (p.z > cutoffZ || p.collected) {
          const m = this.powerupMeshes.get(p.id);
          if (m) {
            this.scene.remove(m);
            this.disposeObject3D(m);
          }
          this.powerupMeshes.delete(p.id);
        } else {
          kept.push(p);
        }
      }
      this.powerups = kept;
    }
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('blur', this.handleWindowBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.handlePointerDown);
    canvas.removeEventListener('pointermove', this.handlePointerMove);
    canvas.removeEventListener('pointerup', this.handlePointerUp);
    canvas.removeEventListener('pointercancel', this.handlePointerUp);
    canvas.removeEventListener('dblclick', this.handleDblClick);

    this.resizeObserver.disconnect();
    this.clearDynamicEntities();
    if (this.runnerRig) {
      this.disposeObject3D(this.runnerRig.root);
    }
    this.particleMesh.geometry.dispose();
    if (Array.isArray(this.particleMesh.material)) {
      this.particleMesh.material.forEach((m) => m.dispose());
    } else {
      this.particleMesh.material.dispose();
    }
    this.roadMeshTemplateGeo.dispose();
    this.roadMaterial.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
