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
  direction: number = 0; // radians
  attackCooldown: number = 0;
  skillCooldown: number = 0;
  invulnerable: number = 0;
  animTime: number = 0;
  
  // Body parts for animation
  body: THREE.Mesh;
  head: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  weapon: THREE.Group;
  cape: THREE.Mesh;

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
      speed: 8,
      gold: 0
    };

    this.mesh = new THREE.Group();
    
    // Create character model
    const { body, head, leftArm, rightArm, leftLeg, rightLeg, weapon, cape } = this.createCharacter();
    this.body = body;
    this.head = head;
    this.leftArm = leftArm;
    this.rightArm = rightArm;
    this.leftLeg = leftLeg;
    this.rightLeg = rightLeg;
    this.weapon = weapon;
    this.cape = cape;

    this.mesh.add(body);
    this.mesh.add(head);
    this.mesh.add(leftArm);
    this.mesh.add(rightArm);
    this.mesh.add(leftLeg);
    this.mesh.add(rightLeg);
    this.mesh.add(weapon);
    this.mesh.add(cape);

    this.mesh.position.set(0, 0, 5);
    this.mesh.castShadow = true;
    scene.add(this.mesh);
  }

  createCharacter() {
    // Body (torso)
    const bodyGeo = new THREE.BoxGeometry(0.8, 1.0, 0.5);
    const bodyMat = new THREE.MeshLambertMaterial({ color: 0x1a5276 });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 1.5;
    body.castShadow = true;

    // Head
    const headGeo = new THREE.SphereGeometry(0.35, 12, 10);
    const headMat = new THREE.MeshLambertMaterial({ color: 0xf5cba7 });
    const head = new THREE.Mesh(headGeo, headMat);
    head.position.y = 2.35;
    head.castShadow = true;

    // Hat (pirate style)
    const hatBrimGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.05, 12);
    const hatMat = new THREE.MeshLambertMaterial({ color: 0x1c1c1c });
    const hatBrim = new THREE.Mesh(hatBrimGeo, hatMat);
    hatBrim.position.y = 2.55;
    head.add(hatBrim);

    const hatTopGeo = new THREE.CylinderGeometry(0.25, 0.35, 0.3, 12);
    const hatTop = new THREE.Mesh(hatTopGeo, hatMat);
    hatTop.position.y = 2.7;
    head.add(hatTop);

    // Eyes
    const eyeGeo = new THREE.SphereGeometry(0.06, 8, 8);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
    leftEye.position.set(-0.12, 0, 0.3);
    head.add(leftEye);
    const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
    rightEye.position.set(0.12, 0, 0.3);
    head.add(rightEye);

    // Arms
    const armGeo = new THREE.BoxGeometry(0.25, 0.8, 0.25);
    const armMat = new THREE.MeshLambertMaterial({ color: 0x1a5276 });
    
    const leftArm = new THREE.Mesh(armGeo, armMat);
    leftArm.position.set(-0.55, 1.5, 0);
    leftArm.castShadow = true;

    const rightArm = new THREE.Mesh(armGeo, armMat);
    rightArm.position.set(0.55, 1.5, 0);
    rightArm.castShadow = true;

    // Legs
    const legGeo = new THREE.BoxGeometry(0.3, 0.8, 0.3);
    const legMat = new THREE.MeshLambertMaterial({ color: 0x4a2d14 });
    
    const leftLeg = new THREE.Mesh(legGeo, legMat);
    leftLeg.position.set(-0.2, 0.5, 0);
    leftLeg.castShadow = true;

    const rightLeg = new THREE.Mesh(legGeo, legMat);
    rightLeg.position.set(0.2, 0.5, 0);
    rightLeg.castShadow = true;

    // Boots
    const bootGeo = new THREE.BoxGeometry(0.32, 0.2, 0.4);
    const bootMat = new THREE.MeshLambertMaterial({ color: 0x2c1810 });
    const leftBoot = new THREE.Mesh(bootGeo, bootMat);
    leftBoot.position.set(0, -0.35, 0.05);
    leftLeg.add(leftBoot);
    const rightBoot = new THREE.Mesh(bootGeo, bootMat);
    rightBoot.position.set(0, -0.35, 0.05);
    rightLeg.add(rightBoot);

    // Weapon - Cutlass sword
    const weapon = new THREE.Group();
    const bladeGeo = new THREE.BoxGeometry(0.06, 1.0, 0.02);
    const bladeMat = new THREE.MeshPhongMaterial({ color: 0xcccccc, shininess: 100, specular: 0xffffff });
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.position.y = 0.5;
    weapon.add(blade);

    const hiltGeo = new THREE.BoxGeometry(0.3, 0.08, 0.08);
    const hiltMat = new THREE.MeshLambertMaterial({ color: 0x8B4513 });
    const hilt = new THREE.Mesh(hiltGeo, hiltMat);
    weapon.add(hilt);

    const guardGeo = new THREE.TorusGeometry(0.12, 0.02, 8, 12, Math.PI);
    const guardMat = new THREE.MeshLambertMaterial({ color: 0xFFD700 });
    const guard = new THREE.Mesh(guardGeo, guardMat);
    guard.position.y = 0.05;
    guard.rotation.x = Math.PI / 2;
    weapon.add(guard);

    weapon.position.set(0.55, 1.1, 0.2);
    weapon.rotation.z = -0.3;

    // Cape
    const capeGeo = new THREE.PlaneGeometry(0.7, 1.0, 4, 6);
    const capeMat = new THREE.MeshLambertMaterial({ 
      color: 0x8B0000, 
      side: THREE.DoubleSide 
    });
    const cape = new THREE.Mesh(capeGeo, capeMat);
    cape.position.set(0, 1.5, -0.3);
    cape.castShadow = true;

    return { body, head, leftArm, rightArm, leftLeg, rightLeg, weapon, cape };
  }

  update(delta: number, keys: Set<string>, time: number) {
    // Movement
    const moveDir = new THREE.Vector3();
    
    if (keys.has('w') || keys.has('arrowup')) moveDir.z -= 1;
    if (keys.has('s') || keys.has('arrowdown')) moveDir.z += 1;
    if (keys.has('a') || keys.has('arrowleft')) moveDir.x -= 1;
    if (keys.has('d') || keys.has('arrowright')) moveDir.x += 1;

    this.isMoving = moveDir.length() > 0;

    if (this.isMoving) {
      moveDir.normalize();
      this.velocity.x = moveDir.x * this.state.speed;
      this.velocity.z = moveDir.z * this.state.speed;
      
      // Face movement direction
      this.direction = Math.atan2(moveDir.x, moveDir.z);
    } else {
      this.velocity.x *= 0.85;
      this.velocity.z *= 0.85;
    }

    // Apply velocity
    this.mesh.position.x += this.velocity.x * delta;
    this.mesh.position.z += this.velocity.z * delta;

    // Boundary check
    const maxDist = 40;
    const dist = Math.sqrt(this.mesh.position.x ** 2 + this.mesh.position.z ** 2);
    if (dist > maxDist) {
      this.mesh.position.x *= maxDist / dist;
      this.mesh.position.z *= maxDist / dist;
    }

    // Rotate character to face direction
    this.mesh.rotation.y = this.direction;

    // Animation
    this.animTime += delta * (this.isMoving ? 8 : 2);
    this.animate(time);

    // Cooldowns
    if (this.attackCooldown > 0) this.attackCooldown -= delta;
    if (this.skillCooldown > 0) this.skillCooldown -= delta;
    if (this.invulnerable > 0) this.invulnerable -= delta;

    // Mana regen
    if (this.state.mana < this.state.maxMana) {
      this.state.mana = Math.min(this.state.maxMana, this.state.mana + 2 * delta);
    }

    // Health regen (slow)
    if (this.state.health < this.state.maxHealth && this.state.health > 0) {
      this.state.health = Math.min(this.state.maxHealth, this.state.health + 0.5 * delta);
    }
  }

  animate(time: number) {
    if (this.isMoving) {
      // Walking animation
      const walkCycle = Math.sin(this.animTime) * 0.5;
      this.leftLeg.rotation.x = walkCycle;
      this.rightLeg.rotation.x = -walkCycle;
      this.leftArm.rotation.x = -walkCycle * 0.7;
      this.rightArm.rotation.x = walkCycle * 0.7;
      
      // Body bob
      this.body.position.y = 1.5 + Math.abs(Math.sin(this.animTime)) * 0.05;
      this.head.position.y = 2.35 + Math.abs(Math.sin(this.animTime)) * 0.05;
    } else {
      // Idle animation
      this.leftLeg.rotation.x *= 0.9;
      this.rightLeg.rotation.x *= 0.9;
      this.leftArm.rotation.x *= 0.9;
      this.rightArm.rotation.x *= 0.9;
      
      // Breathing
      const breathe = Math.sin(time * 2) * 0.02;
      this.body.scale.y = 1 + breathe;
      this.body.position.y = 1.5 + breathe * 0.5;
    }

    // Cape animation
    const capePositions = (this.cape.geometry as THREE.PlaneGeometry).attributes.position;
    for (let i = 0; i < capePositions.count; i++) {
      const y = capePositions.getY(i);
      const baseZ = -0.3 - (1.0 - y) * 0.2;
      const wave = Math.sin(time * 3 + y * 2) * 0.05 * (this.isMoving ? 2 : 1);
      capePositions.setZ(i, baseZ + wave);
    }
    capePositions.needsUpdate = true;

    // Invulnerability flash
    if (this.invulnerable > 0) {
      this.mesh.visible = Math.sin(time * 20) > 0;
    } else {
      this.mesh.visible = true;
    }
  }

  attack(): boolean {
    if (this.attackCooldown > 0) return false;
    this.attackCooldown = 0.5;
    
    // Attack animation
    const startRot = this.weapon.rotation.z;
    this.weapon.rotation.z = -1.5;
    setTimeout(() => {
      this.weapon.rotation.z = startRot;
    }, 200);
    
    return true;
  }

  useSkill(): boolean {
    if (this.skillCooldown > 0 || this.state.mana < 15) return false;
    this.skillCooldown = 2;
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
      // Death - respawn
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
