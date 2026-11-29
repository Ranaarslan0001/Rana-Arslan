import * as THREE from 'three';
import { GaliTextures } from './textures';
import { CharacterConfig, ObstacleKind, PowerupKind } from './types';

export interface RunnerRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  tail?: THREE.Group;
  jetpackMesh: THREE.Group;
  boardMesh: THREE.Group;
  shadow: THREE.Mesh;
}

function buildHoverboardMesh(): THREE.Group {
  const g = new THREE.Group();
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xff5a36,
    roughness: 0.32,
    metalness: 0.25,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xffd23f,
    roughness: 0.25,
    metalness: 0.55,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0x5be0ff,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.6,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.5,
    metalness: 0.4,
  });

  // Main skateboard/hoverboard deck oriented along -Z (forward)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.06, 1.35), deckMat);
  deck.castShadow = true;
  g.add(deck);

  // Upturned nose & tail kicktips
  for (const [zPos, rotX] of [
    [-0.75, 0.32],
    [0.75, -0.32],
  ] as const) {
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.055, 0.26), deckMat);
    tip.position.set(0, 0.035, zPos);
    tip.rotation.x = rotX;
    g.add(tip);
  }

  // Gold center racing stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.068, 1.32), stripeMat);
  g.add(stripe);

  // Cyan hover rails along deck edges
  for (const sx of [-0.24, 0.24]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 1.24), glowMat);
    rail.position.set(sx, 0, 0);
    g.add(rail);
  }

  // Twin skate trucks / hover thruster pods underneath
  for (const tz of [-0.44, 0.44]) {
    const axle = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.09), darkMat);
    axle.position.set(0, -0.06, tz);
    g.add(axle);
    for (const wx of [-0.23, 0.23]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 10), glowMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, -0.075, tz);
      g.add(wheel);
    }
  }

  g.position.set(0, -0.03, -0.04);
  g.visible = false;
  return g;
}

function makeContactShadow(tex: THREE.CanvasTexture, width: number, depth: number): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(width, depth);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.02;
  return mesh;
}

function buildWhiteLionRig(textures: GaliTextures): RunnerRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const shadow = makeContactShadow(textures.contactShadow, 1.5, 1.5);
  root.add(shadow);

  const suitWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.56,
    metalness: 0.06,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.65,
    metalness: 0.04,
  });
  const maneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.85,
    metalness: 0.02,
  });
  const maneShadeMat = new THREE.MeshStandardMaterial({
    color: 0xe5e7eb,
    roughness: 0.88,
    metalness: 0.02,
  });
  const furMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.78,
    metalness: 0.02,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffd23f,
    roughness: 0.22,
    metalness: 0.85,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.35,
    metalness: 0.25,
  });
  const amberEyeMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xb45309,
    emissiveIntensity: 0.3,
    roughness: 0.18,
  });

  // Broad muscular tailored white suit torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.36), suitWhiteMat);
  torso.position.y = 1.08;
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Lower blazer coat tail
  const coatSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.34), suitWhiteMat);
  coatSkirt.position.set(0, 0.72, 0.01);
  bodyPivot.add(coatSkirt);

  // Open-collar white dress shirt panel on front (-Z is forward!)
  const shirtV = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.42, 0.05), shirtMat);
  shirtV.position.set(0, 1.18, -0.17);
  bodyPivot.add(shirtV);

  // Left & Right tailored suit lapels
  for (const sx of [-0.15, 0.15]) {
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.38, 0.06), suitWhiteMat);
    lapel.position.set(sx, 1.17, -0.18);
    lapel.rotation.z = sx * 0.45;
    bodyPivot.add(lapel);
  }

  // Gold chain necklace across open collar
  const chain = new THREE.Mesh(
    new THREE.TorusGeometry(0.12, 0.022, 8, 16, Math.PI),
    goldMat
  );
  chain.rotation.z = Math.PI;
  chain.position.set(0, 1.32, -0.19);
  bodyPivot.add(chain);

  // Gold lapel pin & two gold suit buttons
  const pin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.03), goldMat);
  pin.position.set(0.22, 1.24, -0.2);
  bodyPivot.add(pin);
  for (const by of [0.96, 0.83]) {
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.03, 10), goldMat);
    btn.rotation.x = Math.PI / 2;
    btn.position.set(0, by, -0.19);
    bodyPivot.add(btn);
  }

  // Sculpted White Lion Head & Volumetric Layered Mane
  const head = new THREE.Group();
  head.position.set(0, 1.62, -0.02);

  // Layered mane halo (front ruff, crown, sides, and back cape so it reads from both front & back)
  const maneBack = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), maneShadeMat);
  maneBack.scale.set(1.08, 1.18, 0.92);
  maneBack.position.set(0, 0.02, 0.12);
  maneBack.castShadow = true;
  head.add(maneBack);

  const maneCrown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), maneMat);
  maneCrown.scale.set(1.15, 0.9, 1.0);
  maneCrown.position.set(0, 0.24, 0.02);
  head.add(maneCrown);

  for (const sx of [-0.24, 0.24]) {
    const cheekRuff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), maneMat);
    cheekRuff.position.set(sx, -0.04, 0.02);
    head.add(cheekRuff);
  }

  const maneDrape = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 0.26), maneShadeMat);
  maneDrape.position.set(0, -0.26, 0.14);
  head.add(maneDrape);

  // Lion skull & strong brow
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.38), furMat);
  skull.position.set(0, 0.02, -0.08);
  skull.castShadow = true;
  head.add(skull);

  // Protruding feline muzzle, nose bridge & chin shadow
  const noseBridge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.16), furMat);
  noseBridge.position.set(0, 0.03, -0.25);
  noseBridge.rotation.x = 0.25;
  head.add(noseBridge);

  const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.16, 0.2), maneMat);
  muzzle.position.set(0, -0.07, -0.31);
  head.add(muzzle);

  const jawShadow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.14), darkMat);
  jawShadow.position.set(0, -0.15, -0.3);
  head.add(jawShadow);

  // Black lion nose
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.07), darkMat);
  nose.position.set(0, -0.01, -0.4);
  head.add(nose);

  // Fierce amber eyes with dark eye frames, pupils & sculpted brow ridges
  for (const ex of [-0.1, 0.1]) {
    const eyeSocket = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.06, 0.045), darkMat);
    eyeSocket.position.set(ex, 0.08, -0.265);
    head.add(eyeSocket);
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.04, 0.05), amberEyeMat);
    eye.position.set(ex, 0.08, -0.275);
    head.add(eye);
    const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.036, 0.055), darkMat);
    pupil.position.set(ex, 0.08, -0.278);
    head.add(pupil);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.035, 0.06), furMat);
    brow.position.set(ex, 0.125, -0.28);
    brow.rotation.z = ex * -1.4;
    head.add(brow);
  }

  // Visible Rounded Lion Ears perched above the mane crown
  for (const ex of [-0.21, 0.21]) {
    const earOuter = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.13, 0.08), furMat);
    earOuter.position.set(ex, 0.3, -0.05);
    earOuter.rotation.z = ex * -0.6;
    head.add(earOuter);
    const earInner = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.075, 0.04), darkMat);
    earInner.position.set(ex, 0.295, -0.08);
    earInner.rotation.z = ex * -0.6;
    head.add(earInner);
  }

  bodyPivot.add(head);

  // Muscular white-suited arms with furry lion paws & black claws
  const makeLionArm = (side: number) => {
    const g = new THREE.Group();
    g.position.set(side * 0.44, 1.32, 0);
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.44, 0.22), suitWhiteMat);
    sleeve.position.y = -0.2;
    sleeve.castShadow = true;
    g.add(sleeve);
    const paw = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.19, 0.2), furMat);
    paw.position.set(0, -0.49, -0.02);
    paw.castShadow = true;
    g.add(paw);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.05), darkMat);
    pad.position.set(0, -0.51, -0.11);
    g.add(pad);
    for (const cx of [-0.055, 0, 0.055]) {
      const claw = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.05, 0.04), darkMat);
      claw.position.set(cx, -0.6, -0.08);
      g.add(claw);
    }
    return g;
  };
  const leftArm = makeLionArm(-1);
  const rightArm = makeLionArm(1);
  bodyPivot.add(leftArm, rightArm);

  // Crisp white suit trousers + lion paw boots with black claws
  const makeLionLeg = (side: number) => {
    const g = new THREE.Group();
    g.position.set(side * 0.17, 0.72, 0);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.56, 0.24), suitWhiteMat);
    leg.position.y = -0.28;
    leg.castShadow = true;
    g.add(leg);
    const paw = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.16, 0.36), furMat);
    paw.position.set(0, -0.62, -0.05);
    paw.castShadow = true;
    g.add(paw);
    // 3 black claws at tip of each paw
    for (const cx of [-0.07, 0, 0.07]) {
      const claw = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.05, 0.07), darkMat);
      claw.position.set(cx, -0.66, -0.24);
      g.add(claw);
    }
    return g;
  };
  const leftLeg = makeLionLeg(-1);
  const rightLeg = makeLionLeg(1);
  bodyPivot.add(leftLeg, rightLeg);

  // White lion tail with fluffy tip
  const tail = new THREE.Group();
  tail.position.set(0, 0.78, 0.2);
  const tailShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.58, 8), furMat);
  tailShaft.rotation.x = Math.PI * 0.38;
  tailShaft.position.set(0, -0.14, 0.24);
  tail.add(tailShaft);
  const tailTuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), maneShadeMat);
  tailTuft.position.set(0, -0.26, 0.48);
  tail.add(tailTuft);
  bodyPivot.add(tail);

  // Twin Chai-Jetpack canisters (hidden unless jetpack active)
  const jetpackMesh = new THREE.Group();
  jetpackMesh.position.set(0, 1.06, 0.32);
  const canMat = new THREE.MeshStandardMaterial({ color: 0xff5a36, roughness: 0.25, metalness: 0.65 });
  const nozzleMat = new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xff7b00, emissiveIntensity: 0.7, roughness: 0.3 });
  for (const s of [-0.14, 0.14]) {
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.48, 12), canMat);
    cyl.position.x = s;
    jetpackMesh.add(cyl);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 10), nozzleMat);
    cone.rotation.x = Math.PI;
    cone.position.set(s, -0.3, 0);
    jetpackMesh.add(cone);
  }
  jetpackMesh.visible = false;
  bodyPivot.add(jetpackMesh);

  const boardMesh = buildHoverboardMesh();
  bodyPivot.add(boardMesh);

  return {
    root,
    bodyPivot,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    tail,
    jetpackMesh,
    boardMesh,
    shadow,
  };
}

export function buildRunnerRig(cfg: CharacterConfig, textures: GaliTextures): RunnerRig {
  if (cfg.hatStyle === 'lion_mane') {
    return buildWhiteLionRig(textures);
  }

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const shadow = makeContactShadow(textures.contactShadow, 1.35, 1.35);
  root.add(shadow);

  const shirtMat = new THREE.MeshStandardMaterial({
    color: cfg.shirtColor,
    roughness: 0.72,
    metalness: 0.05,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: cfg.pantsColor,
    roughness: 0.82,
    metalness: 0.05,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: cfg.accentColor,
    roughness: 0.35,
    metalness: 0.25,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: cfg.skinColor,
    roughness: 0.65,
    metalness: 0.02,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.4,
    metalness: 0.1,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.35,
    metalness: 0.3,
  });

  // Torso (primary silhouette)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.62, 0.3), shirtMat);
  torso.position.y = 1.02;
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Backpack / street satchel (secondary silhouette)
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.18), accentMat);
  pack.position.set(0, 1.02, 0.22);
  pack.castShadow = true;
  bodyPivot.add(pack);

  // Head group
  const head = new THREE.Group();
  head.position.set(0, 1.48, 0);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.38), skinMat);
  skull.castShadow = true;
  head.add(skull);

  // Hair / Hat accessory based on character
  if (cfg.hatStyle === 'cap') {
    const capCrown = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.16, 0.41), accentMat);
    capCrown.position.y = 0.16;
    head.add(capCrown);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.06, 0.24), darkMat);
    visor.position.set(0, 0.11, -0.24);
    head.add(visor);
  } else if (cfg.hatStyle === 'headband') {
    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.16, 0.42), darkMat);
    hair.position.y = 0.16;
    head.add(hair);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.42), accentMat);
    band.position.y = 0.07;
    head.add(band);
  } else {
    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.13, 0.4), darkMat);
    hair.position.y = 0.15;
    head.add(hair);
    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.09, 0.08), darkMat);
    shades.position.set(0, 0.03, -0.19);
    head.add(shades);
  }
  bodyPivot.add(head);

  // Arms
  const makeArm = (side: number) => {
    const g = new THREE.Group();
    g.position.set(side * 0.35, 1.26, 0);
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.26, 0.16), shirtMat);
    sleeve.position.y = -0.11;
    sleeve.castShadow = true;
    g.add(sleeve);
    const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.28, 0.13), skinMat);
    forearm.position.y = -0.34;
    forearm.castShadow = true;
    g.add(forearm);
    return g;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  bodyPivot.add(leftArm, rightArm);

  // Legs + Sneakers
  const makeLeg = (side: number) => {
    const g = new THREE.Group();
    g.position.set(side * 0.15, 0.72, 0);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.56, 0.2), pantsMat);
    leg.position.y = -0.28;
    leg.castShadow = true;
    g.add(leg);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.34), shoeMat);
    shoe.position.set(0, -0.62, -0.05);
    shoe.castShadow = true;
    g.add(shoe);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.05, 0.35), accentMat);
    sole.position.set(0, -0.69, -0.05);
    g.add(sole);
    return g;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  bodyPivot.add(leftLeg, rightLeg);

  // Twin Chai-Jetpack canisters (hidden unless jetpack active)
  const jetpackMesh = new THREE.Group();
  jetpackMesh.position.set(0, 1.04, 0.28);
  const canMat = new THREE.MeshStandardMaterial({ color: 0xff5a36, roughness: 0.25, metalness: 0.65 });
  const nozzleMat = new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xff7b00, emissiveIntensity: 0.7, roughness: 0.3 });
  for (const s of [-0.14, 0.14]) {
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.48, 12), canMat);
    cyl.position.x = s;
    jetpackMesh.add(cyl);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 10), nozzleMat);
    cone.rotation.x = Math.PI;
    cone.position.set(s, -0.3, 0);
    jetpackMesh.add(cone);
  }
  jetpackMesh.visible = false;
  bodyPivot.add(jetpackMesh);

  const boardMesh = buildHoverboardMesh();
  bodyPivot.add(boardMesh);

  return {
    root,
    bodyPivot,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    jetpackMesh,
    boardMesh,
    shadow,
  };
}

export function buildObstacleMesh(kind: ObstacleKind, textures: GaliTextures): THREE.Group {
  const g = new THREE.Group();
  const shadow = makeContactShadow(
    textures.contactShadow,
    kind === 'chai_truck' || kind === 'ramp_truck' ? 2.2 : 1.9,
    kind === 'chai_truck' || kind === 'ramp_truck' ? 6.4 : kind === 'rickshaw' ? 3.4 : 1.4
  );
  g.add(shadow);

  if (kind === 'barrier_low') {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.82 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xffd23f, roughness: 0.4 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 });
    const coneMat = new THREE.MeshStandardMaterial({ color: 0xff5a36, roughness: 0.35 });

    // Two legs
    for (const sx of [-0.85, 0.85]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.96, 0.55), woodMat);
      leg.position.set(sx, 0.48, 0);
      leg.castShadow = true;
      g.add(leg);
    }
    // Main striped crossbar
    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.34, 0.18), stripeMat);
    bar.position.set(0, 0.82, 0);
    bar.castShadow = true;
    g.add(bar);
    // Dark chevron blocks
    for (const bx of [-0.6, 0, 0.6]) {
      const block = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.35, 0.2), darkMat);
      block.position.set(bx, 0.82, 0);
      g.add(block);
    }
    // Traffic cone beside it
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.48, 12), coneMat);
    cone.position.set(0.62, 0.24, 0.28);
    cone.castShadow = true;
    g.add(cone);
    return g;
  }

  if (kind === 'arch_high') {
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.45, metalness: 0.45 });
    const boardMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.35, metalness: 0.1 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xffd23f, roughness: 0.28, metalness: 0.35 });
    const flagMat = new THREE.MeshStandardMaterial({ color: 0xff5a36, roughness: 0.7 });

    // Side support pillars
    for (const sx of [-0.95, 0.95]) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.85, 10), poleMat);
      pillar.position.set(sx, 1.425, 0);
      pillar.castShadow = true;
      g.add(pillar);
    }
    // High bazaar signboard (bottom at y = 1.25 so sliding clears underneath!)
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.25, 0.28), boardMat);
    board.position.set(0, 1.98, 0);
    board.castShadow = true;
    g.add(board);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.14, 0.34), trimMat);
    frame.position.set(0, 1.32, 0);
    g.add(frame);

    const topFrame = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.14, 0.34), trimMat);
    topFrame.position.set(0, 2.64, 0);
    g.add(topFrame);

    // Decorative hanging pennants along bottom edge
    for (let i = -2; i <= 2; i++) {
      const flag = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 3), flagMat);
      flag.rotation.x = Math.PI;
      flag.position.set(i * 0.36, 1.15, 0.1);
      g.add(flag);
    }
    return g;
  }

  if (kind === 'rickshaw') {
    const bodyGreen = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.32, metalness: 0.25 });
    const canopyYellow = new THREE.MeshStandardMaterial({ color: 0xffd23f, roughness: 0.55, metalness: 0.05 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.88, metalness: 0.05 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.12, metalness: 0.45 });
    const lampMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffef9e, emissiveIntensity: 0.65, roughness: 0.2 });

    // Lower hull
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.78, 2.75), bodyGreen);
    hull.position.set(0, 0.66, 0);
    hull.castShadow = true;
    g.add(hull);

    // Front mudguard nose
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.68, 0.55), bodyGreen);
    nose.position.set(0, 0.62, 1.32);
    nose.castShadow = true;
    g.add(nose);

    // Curved yellow canopy roof
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.78, 2.35), canopyYellow);
    roof.position.set(0, 1.44, -0.15);
    roof.castShadow = true;
    g.add(roof);

    // Front windshield
    const shield = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.54, 0.1), glassMat);
    shield.position.set(0, 1.32, 1.05);
    shield.rotation.x = -0.18;
    g.add(shield);

    // Headlight
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 12), lampMat);
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(0, 0.74, 1.6);
    g.add(lamp);

    // 3 Wheels (1 front, 2 rear)
    const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.18, 14);
    wheelGeo.rotateZ(Math.PI / 2);
    const wFront = new THREE.Mesh(wheelGeo, tireMat);
    wFront.position.set(0, 0.28, 1.25);
    g.add(wFront);
    for (const wx of [-0.74, 0.74]) {
      const wRear = new THREE.Mesh(wheelGeo, tireMat);
      wRear.position.set(wx, 0.28, -0.95);
      g.add(wRear);
    }
    return g;
  }

  // chai_truck or ramp_truck (colorful South Asian truck art!)
  const truckPaint = new THREE.MeshStandardMaterial({
    color: kind === 'ramp_truck' ? 0x0284c7 : 0xe11d48,
    roughness: 0.35,
    metalness: 0.2,
  });
  const trimGold = new THREE.MeshStandardMaterial({ color: 0xffd23f, roughness: 0.28, metalness: 0.45 });
  const trimTeal = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.4 });
  const cabMat = new THREE.MeshStandardMaterial({ color: 0xff5a36, roughness: 0.32, metalness: 0.25 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.12, metalness: 0.45 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.88 });

  // Cargo box
  const cargoH = kind === 'ramp_truck' ? 2.2 : 2.48;
  const cargo = new THREE.Mesh(new THREE.BoxGeometry(1.96, cargoH, 4.35), truckPaint);
  cargo.position.set(0, 0.45 + cargoH / 2, -0.75);
  cargo.castShadow = true;
  cargo.receiveShadow = true;
  g.add(cargo);

  // Decorative truck art crown & side bands
  const sideStripe = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.28, 4.38), trimGold);
  sideStripe.position.set(0, 1.35, -0.75);
  g.add(sideStripe);

  const roofBorder = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.18, 4.4), trimTeal);
  roofBorder.position.set(0, 0.45 + cargoH + 0.06, -0.75);
  g.add(roofBorder);

  // Cab (facing +Z toward player, or parked facing player)
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.88, 1.75, 1.55), cabMat);
  cab.position.set(0, 1.32, 2.2);
  cab.castShadow = true;
  g.add(cab);

  if (kind === 'ramp_truck') {
    // Continuous flat roof deck over the cab so the ramp connects seamlessly to the cargo roof (y = 2.65)
    const cabDeck = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.48, 1.65), truckPaint);
    cabDeck.position.set(0, 2.41, 2.2);
    cabDeck.castShadow = true;
    cabDeck.receiveShadow = true;
    g.add(cabDeck);

    const deckTrim = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.18, 1.7), trimTeal);
    deckTrim.position.set(0, 2.66, 2.2);
    g.add(deckTrim);
  } else {
    // Truck Art Taj-Crown above cab
    const crown = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.42, 0.36), trimGold);
    crown.position.set(0, 2.4, 2.55);
    g.add(crown);
  }

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.65, 0.1), glassMat);
  windshield.position.set(0, 1.62, 2.98);
  g.add(windshield);

  // 4 Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.26, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const wz of [-1.85, 2.15]) {
    for (const wx of [-0.94, 0.94]) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(wx, 0.42, wz);
      g.add(w);
    }
  }

  // Front wooden boarding ramp meeting the cab deck cleanly at (y = 2.65, z = 2.98)
  if (kind === 'ramp_truck') {
    const rampMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.72 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0xff5a36, roughness: 0.5 });
    const rampLen = 3.5;
    const rampHeight = 2.65;
    const angle = Math.atan2(rampHeight, rampLen);
    const hyp = Math.hypot(rampLen, rampHeight);
    const rampCenterZ = 2.98 + rampLen * 0.5;

    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.16, hyp), rampMat);
    plank.position.set(0, rampHeight * 0.5 - 0.04, rampCenterZ);
    plank.rotation.x = angle;
    plank.castShadow = true;
    plank.receiveShadow = true;
    g.add(plank);

    // Side glowing chevron rails so ramp is unmistakable
    for (const rx of [-0.9, 0.9]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, hyp), railMat);
      rail.position.set(rx, rampHeight * 0.5 + 0.06, rampCenterZ);
      rail.rotation.x = angle;
      g.add(rail);
    }
  }

  return g;
}

export function buildCoinMesh(isKey = false): THREE.Group {
  const g = new THREE.Group();
  if (isKey) {
    const keyMat = new THREE.MeshStandardMaterial({
      color: 0x5be0ff,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.45,
      roughness: 0.18,
      metalness: 0.75,
    });
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.07, 10, 18), keyMat);
    bow.position.y = 0.24;
    g.add(bow);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.52, 10), keyMat);
    shaft.position.y = -0.14;
    g.add(shaft);
    const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.06), keyMat);
    tooth1.position.set(0.1, -0.32, 0);
    g.add(tooth1);
    const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.06), keyMat);
    tooth2.position.set(0.08, -0.2, 0);
    g.add(tooth2);
    return g;
  }

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffd23f,
    emissive: 0xb45309,
    emissiveIntensity: 0.22,
    roughness: 0.2,
    metalness: 0.85,
  });
  const innerMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    roughness: 0.28,
    metalness: 0.75,
  });

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.1, 18), goldMat);
  rim.rotation.x = Math.PI / 2;
  g.add(rim);

  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.13, 12), innerMat);
  core.rotation.x = Math.PI / 2;
  g.add(core);
  return g;
}

export function buildPowerupMesh(kind: PowerupKind): THREE.Group {
  const g = new THREE.Group();
  const auraColor =
    kind === 'magnet'
      ? 0xef4444
      : kind === 'multiplier'
      ? 0xffd23f
      : kind === 'jetpack'
      ? 0xff5a36
      : 0x22c55e;

  const auraMat = new THREE.MeshStandardMaterial({
    color: auraColor,
    emissive: auraColor,
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.4,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.055, 8, 22), auraMat);
  g.add(ring);

  if (kind === 'magnet') {
    const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3, metalness: 0.4 });
    const tipMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.8 });
    const u = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.085, 10, 16, Math.PI), redMat);
    u.rotation.z = Math.PI;
    u.position.y = 0.04;
    g.add(u);
    for (const sx of [-0.24, 0.24]) {
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.14), tipMat);
      tip.position.set(sx, 0.14, 0);
      g.add(tip);
    }
  } else if (kind === 'multiplier') {
    const starMat = new THREE.MeshStandardMaterial({
      color: 0xffd23f,
      emissive: 0xd97706,
      emissiveIntensity: 0.4,
      roughness: 0.2,
      metalness: 0.75,
    });
    const oct = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), starMat);
    g.add(oct);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.14), starMat);
    bar.rotation.z = Math.PI / 4;
    g.add(bar);
  } else if (kind === 'jetpack') {
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xff5a36, roughness: 0.25, metalness: 0.6 });
    const tipMat = new THREE.MeshStandardMaterial({ color: 0xffd23f, roughness: 0.3 });
    for (const sx of [-0.14, 0.14]) {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.45, 10), bodyMat);
      cyl.position.x = sx;
      g.add(cyl);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.14, 10), tipMat);
      cap.position.set(sx, 0.28, 0);
      g.add(cap);
    }
  } else {
    // Super sneakers
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.35, metalness: 0.2 });
    const soleMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.5), bootMat);
    boot.position.y = 0.06;
    g.add(boot);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.54), soleMat);
    sole.position.y = -0.11;
    g.add(sole);
  }

  return g;
}

export function buildGaliBuildingSection(
  length: number,
  textures: GaliTextures,
  seed: number
): THREE.Group {
  const g = new THREE.Group();

  const facadeTextures = [textures.facadeWarm, textures.facadeMint, textures.facadeSky];
  const awningMat = new THREE.MeshStandardMaterial({
    map: textures.awningStripe,
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.02,
  });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0xe7c6a5, roughness: 0.88 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xd97757, roughness: 0.85 });
  const tankMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35, metalness: 0.2 });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.45 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.75 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfde047,
    emissiveIntensity: 0.7,
  });

  const blockCount = 3;
  const blockLen = length / blockCount;

  for (const side of [-1, 1]) {
    // Continuous raised sidewalk slab bridging road edge (x=5.0) to building bases (x=11.0)
    const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.22, length + 0.2), sidewalkMat);
    sidewalk.position.set(side * 7.8, 0.11, -length * 0.5);
    sidewalk.receiveShadow = true;
    g.add(sidewalk);

    for (let i = 0; i < blockCount; i++) {
      const idx = (seed + i + (side > 0 ? 1 : 0)) % 3;
      const height = 9.6 + ((seed + i * 2 + (side > 0 ? 1 : 0)) % 3) * 2.0;
      const depth = 6.8;
      // Inner wall sits flush at x = ±5.75 over the sidewalk
      const bX = side * (5.75 + depth * 0.5);
      const bZ = -i * blockLen - blockLen * 0.5;

      const bMat = new THREE.MeshStandardMaterial({
        map: facadeTextures[idx],
        color: 0xffffff,
        roughness: 0.82,
        metalness: 0.04,
      });

      const building = new THREE.Mesh(new THREE.BoxGeometry(depth, height, blockLen - 0.25), bMat);
      building.position.set(bX, height * 0.5 + 0.2, bZ);
      building.receiveShadow = true;
      g.add(building);

      // Parapet roof rim
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(depth + 0.3, 0.4, blockLen - 0.12), roofMat);
      parapet.position.set(bX, height + 0.35, bZ);
      g.add(parapet);

      // Rooftop water tank on alternate buildings
      if ((seed + i) % 2 === 0) {
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.15, 12), tankMat);
        tank.position.set(bX - side * 1.1, height + 1.05, bZ);
        g.add(tank);
      }

      // Bazaar shopfront awning jutting toward sidewalk
      const awning = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.16, blockLen * 0.62), awningMat);
      awning.position.set(side * 5.05, 3.05, bZ);
      awning.rotation.z = side * 0.26;
      awning.castShadow = true;
      g.add(awning);

      // Streetlamp or potted neem tree on sidewalk
      if (i % 2 === 0) {
        const lampX = side * 4.85;
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 4.6, 8), poleMat);
        pole.position.set(lampX, 2.4, bZ);
        g.add(pole);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 0.08), poleMat);
        arm.position.set(lampX - side * 0.35, 4.65, bZ);
        g.add(arm);
        const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), bulbMat);
        lantern.position.set(lampX - side * 0.65, 4.48, bZ);
        g.add(lantern);
      } else {
        const treeX = side * 5.1;
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.42, 10), roofMat);
        pot.position.set(treeX, 0.42, bZ);
        g.add(pot);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 1.1, 8), trunkMat);
        trunk.position.set(treeX, 1.1, bZ);
        g.add(trunk);
        const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), leafMat);
        canopy.position.set(treeX, 1.95, bZ);
        canopy.castShadow = true;
        g.add(canopy);
      }
    }

    // Overhead festive street bunting strung high above both Title subtitle and Jetpack sightline (y = 10.6)
    if (side === 1) {
      const ropeZ = -length * 0.45;
      const rope = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 11.8, 6),
        poleMat
      );
      rope.rotation.z = Math.PI / 2;
      rope.position.set(0, 10.6, ropeZ);
      g.add(rope);

      const flagColors = [0xff5a36, 0xffd23f, 0x16a34a, 0x5be0ff, 0xe11d48];
      for (let f = -4; f <= 4; f++) {
        const fMat = new THREE.MeshStandardMaterial({
          color: flagColors[Math.abs(f) % flagColors.length],
          roughness: 0.65,
        });
        const flag = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.48, 3), fMat);
        flag.rotation.x = Math.PI;
        flag.position.set(f * 1.15, 10.33 - (1 - (f * f) / 20) * 0.3, ropeZ);
        g.add(flag);
      }
    }
  }

  return g;
}
