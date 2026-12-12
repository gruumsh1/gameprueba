import * as THREE from 'three';

export interface PlayerState {
  health: number;
  maxHealth: number;
  mana: number;
  maxMana: number;
  level: number;
  exp: number;
  expToNext: number;
  attack: number;
  defense: number;
  speed: number;
  gold: number;
}

export class Player {
  mesh: THREE.Group;
  state: PlayerState;
  velocity: THREE.Vector3 = new THREE.Vector3();
  isMoving: boolean = false;
  direction: number = 0;
  attackCooldown: number = 0;
  skillCooldown: number = 0;
  invulnerable: number = 0;
  animTime: number = 0;
  attackAnim: number = 0;
  
  // Body parts
  body: THREE.Mesh;
  head: THREE.Mesh;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  weapon: THREE.Group;
  cape: THREE.Mesh;
  shadow: THREE.Mesh;

  constructor(scene: THREE.Scene) {
    this.state = {
      health: 100,
      maxHealth: 100,
      mana: 50,
      maxMana: 50,
      level: 1,
      exp: 0,
      expToNext: 100,
      attack: 15,
      defense: 5,
      speed: 9,
      gold: 0
    };

    this.mesh = new THREE.Group();
    
    const parts = this.createCharacter();
    this.body = parts.body;
    this.head = parts.head;
    this.leftArm = parts.leftArm;
    this.rightArm = parts.rightArm;
    this.leftLeg = parts.leftLeg;
    this.rightLeg = parts.rightLeg;
    this.weapon = parts.weapon;
    this.cape = parts.cape;
    this.shadow = parts.shadow;

    this.mesh.add(this.body);
    this.mesh.add(this.head);
    this.mesh.add(this.leftArm);
    this.mesh.add(this.rightArm);
    this.mesh.add(this.leftLeg);
    this.mesh.add(this.rightLeg);
    this.mesh.add(this.weapon);
    this.mesh.add(this.cape);
    this.mesh.add(this.shadow);

    this.mesh.position.set(0, 0, 5);
    scene.add(this.mesh);
  }

  createCharacter() {
    // === BODY (Armored torso) ===
    const bodyGroup = new THREE.Group();
    
    // Main torso
    const torsoGeo = new THREE.BoxGeometry(0.85, 1.0, 0.5);
    const torsoMat = new THREE.MeshPhongMaterial({ 
      color: 0x1a3c5e,
      shininess: 30,
      specular: 0x222244
    });
    const torso = new THREE.Mesh(torsoGeo, torsoMat);
    torso.position.y = 1.5;
    torso.castShadow = true;
    bodyGroup.add(torso);

    // Chest armor plate
    const chestGeo = new THREE.BoxGeometry(0.7, 0.5, 0.15);
    const chestMat = new THREE.MeshPhongMaterial({ 
      color: 0x8B7355,
      shininess: 60,
      specular: 0x444444
    });
    const chest = new THREE.Mesh(chestGeo, chestMat);
    chest.position.set(0, 1.6, 0.25);
    bodyGroup.add(chest);

    // Belt
    const beltGeo = new THREE.BoxGeometry(0.9, 0.12, 0.55);
    const beltMat = new THREE.MeshPhongMaterial({ color: 0x4a2d14, shininess: 40 });
    const belt = new THREE.Mesh(beltGeo, beltMat);
    belt.position.y = 1.05;
    bodyGroup.add(belt);

    // Belt buckle
    const buckleGeo = new THREE.BoxGeometry(0.15, 0.12, 0.05);
    const buckleMat = new THREE.MeshPhongMaterial({ color: 0xFFD700, shininess: 100, specular: 0xffffff });
    const buckle = new THREE.Mesh(buckleGeo, buckleMat);
    buckle.position.set(0, 1.05, 0.3);
    bodyGroup.add(buckle);

    // Shoulder pads
    const shoulderGeo = new THREE.SphereGeometry(0.2, 8, 6);
    const shoulderMat = new THREE.MeshPhongMaterial({ color: 0x8B7355, shininess: 50 });
    const lShoulder = new THREE.Mesh(shoulderGeo, shoulderMat);
    lShoulder.position.set(-0.55, 1.9, 0);
    lShoulder.scale.set(1.2, 0.8, 1);
    bodyGroup.add(lShoulder);
    const rShoulder = new THREE.Mesh(shoulderGeo, shoulderMat);
    rShoulder.position.set(0.55, 1.9, 0);
    rShoulder.scale.set(1.2, 0.8, 1);
    bodyGroup.add(rShoulder);

    const body = bodyGroup as unknown as THREE.Mesh;

    // === HEAD ===
    const headGroup = new THREE.Group();
    
    const headGeo = new THREE.SphereGeometry(0.32, 12, 10);
    const headMat = new THREE.MeshPhongMaterial({ color: 0xf5cba7, shininess: 10 });
    const head = new THREE.Mesh(headGeo, headMat);
    head.position.y = 2.35;
    head.castShadow = true;

    // Hair
    const hairGeo = new THREE.SphereGeometry(0.34, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6);
    const hairMat = new THREE.MeshPhongMaterial({ color: 0x1c1c1c });
    const hair = new THREE.Mesh(hairGeo, hairMat);
    hair.position.y = 0.05;
    head.add(hair);

    // Pirate bandana
    const bandanaGeo = new THREE.TorusGeometry(0.33, 0.04, 6, 16);
    const bandanaMat = new THREE.MeshPhongMaterial({ color: 0xcc0000 });
    const bandana = new THREE.Mesh(bandanaGeo, bandanaMat);
    bandana.position.y = 0.1;
    bandana.rotation.x = Math.PI / 2;
    head.add(bandana);

    // Bandana tail
    const tailGeo = new THREE.BoxGeometry(0.04, 0.25, 0.02);
    const tail = new THREE.Mesh(tailGeo, bandanaMat);
    tail.position.set(-0.3, 0.05, -0.1);
    tail.rotation.z = 0.5;
    head.add(tail);

    // Eyes
    const eyeGeo = new THREE.SphereGeometry(0.05, 8, 8);
    const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const eyePupilMat = new THREE.MeshBasicMaterial({ color: 0x222222 });
    
    [-0.1, 0.1].forEach(x => {
      const eyeWhite = new THREE.Mesh(eyeGeo, eyeWhiteMat);
      eyeWhite.position.set(x, 0.02, 0.28);
      eyeWhite.scale.set(1, 0.8, 0.5);
      head.add(eyeWhite);
      
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), eyePupilMat);
      pupil.position.set(x, 0.02, 0.31);
      head.add(pupil);
    });

    // Mouth (smirk)
    const mouthGeo = new THREE.BoxGeometry(0.1, 0.02, 0.02);
    const mouthMat = new THREE.MeshBasicMaterial({ color: 0x8B4513 });
    const mouth = new THREE.Mesh(mouthGeo, mouthMat);
    mouth.position.set(0.02, -0.1, 0.3);
    head.add(mouth);

    // Earring
    const earringGeo = new THREE.TorusGeometry(0.04, 0.01, 6, 8);
    const earringMat = new THREE.MeshPhongMaterial({ color: 0xFFD700, shininess: 100 });
    const earring = new THREE.Mesh(earringGeo, earringMat);
    earring.position.set(-0.32, -0.05, 0);
    head.add(earring);

    // === ARMS ===
    const armGeo = new THREE.BoxGeometry(0.22, 0.75, 0.22);
    const armMat = new THREE.MeshPhongMaterial({ color: 0x1a3c5e, shininess: 20 });
    
    // Left arm group (for animation)
    const leftArm = new THREE.Group();
    const lArmMesh = new THREE.Mesh(armGeo, armMat);
    lArmMesh.position.y = -0.35;
    lArmMesh.castShadow = true;
    leftArm.add(lArmMesh);
    
    // Left hand
    const handGeo = new THREE.SphereGeometry(0.1, 8, 6);
    const handMat = new THREE.MeshPhongMaterial({ color: 0xf5cba7 });
    const lHand = new THREE.Mesh(handGeo, handMat);
    lHand.position.y = -0.75;
    leftArm.add(lHand);
    
    // Left bracer
    const bracerGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.2, 8);
    const bracerMat = new THREE.MeshPhongMaterial({ color: 0x8B7355, shininess: 40 });
    const lBracer = new THREE.Mesh(bracerGeo, bracerMat);
    lBracer.position.y = -0.55;
    leftArm.add(lBracer);
    
    leftArm.position.set(-0.55, 1.85, 0);

    // Right arm group (weapon arm)
    const rightArm = new THREE.Group();
    const rArmMesh = new THREE.Mesh(armGeo, armMat);
    rArmMesh.position.y = -0.35;
    rArmMesh.castShadow = true;
    rightArm.add(rArmMesh);
    
    const rHand = new THREE.Mesh(handGeo, handMat);
    rHand.position.y = -0.75;
    rightArm.add(rHand);
    
    const rBracer = new THREE.Mesh(bracerGeo, bracerMat);
    rBracer.position.y = -0.55;
    rightArm.add(rBracer);
    
    rightArm.position.set(0.55, 1.85, 0);

    // === LEGS ===
    const legGeo = new THREE.BoxGeometry(0.28, 0.7, 0.28);
    const legMat = new THREE.MeshPhongMaterial({ color: 0x3d2b1f });
    
    // Left leg group
    const leftLeg = new THREE.Group();
    const lLegMesh = new THREE.Mesh(legGeo, legMat);
    lLegMesh.position.y = -0.35;
    lLegMesh.castShadow = true;
    leftLeg.add(lLegMesh);
    
    // Boot
    const bootGeo = new THREE.BoxGeometry(0.3, 0.25, 0.38);
    const bootMat = new THREE.MeshPhongMaterial({ color: 0x1c1c1c, shininess: 30 });
    const lBoot = new THREE.Mesh(bootGeo, bootMat);
    lBoot.position.set(0, -0.7, 0.04);
    leftLeg.add(lBoot);
    
    leftLeg.position.set(-0.2, 1.0, 0);

    // Right leg group
    const rightLeg = new THREE.Group();
    const rLegMesh = new THREE.Mesh(legGeo, legMat);
    rLegMesh.position.y = -0.35;
    rLegMesh.castShadow = true;
    rightLeg.add(rLegMesh);
    
    const rBoot = new THREE.Mesh(bootGeo, bootMat);
    rBoot.position.set(0, -0.7, 0.04);
    rightLeg.add(rBoot);
    
    rightLeg.position.set(0.2, 1.0, 0);

    // === WEAPON (Cutlass) ===
    const weapon = new THREE.Group();
    
    // Handle
    const handleGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.25, 8);
    const handleMat = new THREE.MeshPhongMaterial({ color: 0x4a2d14 });
    const handle = new THREE.Mesh(handleGeo, handleMat);
    handle.position.y = -0.1;
    weapon.add(handle);

    // Guard (curved)
    const guardGeo = new THREE.TorusGeometry(0.1, 0.015, 8, 12, Math.PI);
    const guardMat = new THREE.MeshPhongMaterial({ color: 0xFFD700, shininess: 100, specular: 0xffffff });
    const guard = new THREE.Mesh(guardGeo, guardMat);
    guard.position.y = 0.05;
    guard.rotation.x = Math.PI / 2;
    weapon.add(guard);

    // Blade
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0, 0);
    bladeShape.lineTo(0.04, 0.3);
    bladeShape.lineTo(0.035, 0.6);
    bladeShape.quadraticCurveTo(0.02, 0.75, 0, 0.8);
    bladeShape.quadraticCurveTo(-0.02, 0.75, -0.01, 0.6);
    bladeShape.lineTo(-0.02, 0.3);
    bladeShape.lineTo(0, 0);
    
    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.015, bevelEnabled: false });
    const bladeMat = new THREE.MeshPhongMaterial({ 
      color: 0xcccccc, 
      shininess: 120, 
      specular: 0xffffff,
      emissive: 0x111111
    });
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.position.set(0, 0.05, -0.007);
    weapon.add(blade);

    // Blade edge glow
    const edgeGeo = new THREE.BoxGeometry(0.005, 0.7, 0.005);
    const edgeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3 });
    const edge = new THREE.Mesh(edgeGeo, edgeMat);
    edge.position.set(0.03, 0.4, 0);
    weapon.add(edge);

    weapon.position.set(0, -0.7, 0.15);
    weapon.rotation.z = -0.2;
    rightArm.add(weapon);

    // === CAPE ===
    const capeGeo = new THREE.PlaneGeometry(0.75, 1.1, 5, 8);
    const capeMat = new THREE.MeshPhongMaterial({ 
      color: 0x8B0000, 
      side: THREE.DoubleSide,
      shininess: 20
    });
    const cape = new THREE.Mesh(capeGeo, capeMat);
    cape.position.set(0, 1.5, -0.3);
    cape.castShadow = true;

    // === SHADOW ===
    const shadowGeo = new THREE.CircleGeometry(0.5, 16);
    const shadowMat = new THREE.MeshBasicMaterial({ 
      color: 0x000000, 
      transparent: true, 
      opacity: 0.3 
    });
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;

    return { body, head, leftArm, rightArm, leftLeg, rightLeg, weapon, cape, shadow };
  }

  update(delta: number, keys: Set<string>, time: number, isDashing: boolean = false) {
    const moveDir = new THREE.Vector3();
    
    if (keys.has('w') || keys.has('arrowup')) moveDir.z -= 1;
    if (keys.has('s') || keys.has('arrowdown')) moveDir.z += 1;
    if (keys.has('a') || keys.has('arrowleft')) moveDir.x -= 1;
    if (keys.has('d') || keys.has('arrowright')) moveDir.x += 1;

    this.isMoving = moveDir.length() > 0;
    const speed = isDashing ? this.state.speed * 2.5 : this.state.speed;

    if (this.isMoving) {
      moveDir.normalize();
      this.velocity.x = moveDir.x * speed;
      this.velocity.z = moveDir.z * speed;
      this.direction = Math.atan2(moveDir.x, moveDir.z);
    } else {
      this.velocity.x *= 0.82;
      this.velocity.z *= 0.82;
    }

    this.mesh.position.x += this.velocity.x * delta;
    this.mesh.position.z += this.velocity.z * delta;

    // Boundary
    const maxDist = 42;
    const dist = Math.sqrt(this.mesh.position.x ** 2 + this.mesh.position.z ** 2);
    if (dist > maxDist) {
      this.mesh.position.x *= maxDist / dist;
      this.mesh.position.z *= maxDist / dist;
    }

    // Smooth rotation
    const targetRot = this.direction;
    let diff = targetRot - this.mesh.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.mesh.rotation.y += diff * 0.15;

    // Animation
    this.animTime += delta * (this.isMoving ? 10 : 2);
    if (this.attackAnim > 0) this.attackAnim -= delta * 5;
    this.animate(time, isDashing);

    // Cooldowns
    if (this.attackCooldown > 0) this.attackCooldown -= delta;
    if (this.skillCooldown > 0) this.skillCooldown -= delta;
    if (this.invulnerable > 0) this.invulnerable -= delta;

    // Regen
    if (this.state.mana < this.state.maxMana) {
      this.state.mana = Math.min(this.state.maxMana, this.state.mana + 2.5 * delta);
    }
    if (this.state.health < this.state.maxHealth && this.state.health > 0) {
      this.state.health = Math.min(this.state.maxHealth, this.state.health + 0.5 * delta);
    }
  }

  animate(time: number, isDashing: boolean) {
    if (this.isMoving) {
      const walkCycle = Math.sin(this.animTime) * 0.6;
      const walkSpeed = isDashing ? 1.5 : 1;
      
      this.leftLeg.rotation.x = walkCycle * walkSpeed;
      this.rightLeg.rotation.x = -walkCycle * walkSpeed;
      this.leftArm.rotation.x = -walkCycle * 0.5 * walkSpeed;
      
      // Weapon arm swings less
      if (this.attackAnim <= 0) {
        this.rightArm.rotation.x = walkCycle * 0.3 * walkSpeed;
      }
      
      // Body bob and lean
      const bob = Math.abs(Math.sin(this.animTime)) * 0.06;
      (this.body as unknown as THREE.Group).position.y = bob;
      this.head.position.y = 2.35 + bob;
      
      // Lean forward when dashing
      if (isDashing) {
        (this.body as unknown as THREE.Group).rotation.x = -0.3;
        this.head.rotation.x = -0.2;
      } else {
        (this.body as unknown as THREE.Group).rotation.x = -0.05;
        this.head.rotation.x = 0;
      }

      // Slight body sway
      (this.body as unknown as THREE.Group).rotation.z = Math.sin(this.animTime * 0.5) * 0.03;
    } else {
      // Idle
      this.leftLeg.rotation.x *= 0.9;
      this.rightLeg.rotation.x *= 0.9;
      this.leftArm.rotation.x *= 0.9;
      if (this.attackAnim <= 0) {
        this.rightArm.rotation.x *= 0.9;
      }
      
      // Breathing
      const breathe = Math.sin(time * 2) * 0.015;
      (this.body as unknown as THREE.Group).position.y = breathe;
      (this.body as unknown as THREE.Group).scale.y = 1 + breathe * 0.5;
      this.head.position.y = 2.35 + breathe;
      (this.body as unknown as THREE.Group).rotation.x = 0;
      this.head.rotation.x = 0;
      (this.body as unknown as THREE.Group).rotation.z = 0;

      // Idle weapon sway
      if (this.attackAnim <= 0) {
        this.rightArm.rotation.z = Math.sin(time * 1.5) * 0.05;
      }
    }

    // Attack animation
    if (this.attackAnim > 0) {
      const t = this.attackAnim;
      this.rightArm.rotation.x = -Math.sin(t * Math.PI) * 2.0;
      this.rightArm.rotation.z = Math.sin(t * Math.PI * 2) * 0.5;
    }

    // Cape physics
    const capePositions = (this.cape.geometry as THREE.PlaneGeometry).attributes.position;
    for (let i = 0; i < capePositions.count; i++) {
      const y = capePositions.getY(i);
      const normalizedY = (y + 0.55) / 1.1; // 0 at top, 1 at bottom
      const baseZ = -0.3 - normalizedY * 0.15;
      
      let wave = Math.sin(time * 3 + normalizedY * 3) * 0.04;
      if (this.isMoving) {
        wave += Math.sin(time * 5 + normalizedY * 4) * 0.08;
        wave -= normalizedY * 0.15; // Cape flows back when moving
      }
      if (isDashing) {
        wave -= normalizedY * 0.4; // Cape flies back when dashing
      }
      
      capePositions.setZ(i, baseZ + wave);
    }
    capePositions.needsUpdate = true;

    // Invulnerability flash
    if (this.invulnerable > 0) {
      this.mesh.visible = Math.sin(time * 25) > 0;
    } else {
      this.mesh.visible = true;
    }

    // Shadow scale based on height (if jumping)
    this.shadow.scale.set(1, 1, 1);
  }

  attack(): boolean {
    if (this.attackCooldown > 0) return false;
    this.attackCooldown = 0.4;
    this.attackAnim = 1;
    return true;
  }

  useSkill(): boolean {
    if (this.skillCooldown > 0 || this.state.mana < 15) return false;
    this.skillCooldown = 2.5;
    this.state.mana -= 15;
    return true;
  }

  takeDamage(damage: number) {
    if (this.invulnerable > 0) return;
    const actualDamage = Math.max(1, damage - this.state.defense);
    this.state.health -= actualDamage;
    this.invulnerable = 0.5;
    
    if (this.state.health <= 0) {
      this.state.health = 0;
      setTimeout(() => {
        this.state.health = this.state.maxHealth;
        this.state.mana = this.state.maxMana;
        this.mesh.position.set(0, 0, 5);
      }, 2000);
    }
  }

  gainExp(amount: number) {
    this.state.exp += amount;
    while (this.state.exp >= this.state.expToNext) {
      this.state.exp -= this.state.expToNext;
      this.state.level++;
      this.state.expToNext = Math.floor(this.state.expToNext * 1.5);
      this.state.maxHealth += 10;
      this.state.health = this.state.maxHealth;
      this.state.maxMana += 5;
      this.state.mana = this.state.maxMana;
      this.state.attack += 3;
      this.state.defense += 1;
    }
  }

  getPosition(): THREE.Vector3 {
    return this.mesh.position.clone();
  }
}
