import * as THREE from 'three';

export interface EnemyData {
  type: 'skeleton' | 'crab' | 'ghost_pirate' | 'boss';
  health: number;
  maxHealth: number;
  attack: number;
  defense: number;
  speed: number;
  expReward: number;
  goldReward: number;
  aggroRange: number;
  attackRange: number;
  attackCooldown: number;
}

export class Enemy {
  mesh: THREE.Group;
  data: EnemyData;
  position: THREE.Vector3;
  spawnPosition: THREE.Vector3;
  isAlive: boolean = true;
  currentTarget: THREE.Vector3 | null = null;
  attackTimer: number = 0;
  animTime: number = 0;
  hitFlash: number = 0;
  deathTimer: number = 0;
  wanderAngle: number = 0;
  wanderTimer: number = 0;
  state: 'idle' | 'wander' | 'chase' | 'attack' | 'dead' = 'idle';

  body: THREE.Group;
  head: THREE.Mesh;
  shadow: THREE.Mesh;
  originalMaterials: Map<THREE.Mesh, THREE.Color> = new Map();

  constructor(scene: THREE.Scene, type: EnemyData['type'], x: number, z: number) {
    this.data = this.getEnemyData(type);
    this.position = new THREE.Vector3(x, 0, z);
    this.spawnPosition = new THREE.Vector3(x, 0, z);
    
    this.mesh = new THREE.Group();
    const { body, head, shadow } = this.createEnemyModel(type);
    this.body = body;
    this.head = head;
    this.shadow = shadow;
    this.mesh.add(body);
    this.mesh.add(head);
    this.mesh.add(shadow);
    
    this.mesh.position.copy(this.position);
    scene.add(this.mesh);
  }

  getEnemyData(type: EnemyData['type']): EnemyData {
    switch (type) {
      case 'skeleton':
        return { type: 'skeleton', health: 40, maxHealth: 40, attack: 8, defense: 2, speed: 3.5, expReward: 25, goldReward: 5, aggroRange: 8, attackRange: 1.5, attackCooldown: 1.5 };
      case 'crab':
        return { type: 'crab', health: 25, maxHealth: 25, attack: 5, defense: 4, speed: 2.5, expReward: 15, goldReward: 3, aggroRange: 5, attackRange: 1.2, attackCooldown: 2.0 };
      case 'ghost_pirate':
        return { type: 'ghost_pirate', health: 60, maxHealth: 60, attack: 12, defense: 3, speed: 4, expReward: 40, goldReward: 10, aggroRange: 10, attackRange: 2.0, attackCooldown: 1.8 };
      case 'boss':
        return { type: 'boss', health: 200, maxHealth: 200, attack: 20, defense: 8, speed: 3.5, expReward: 150, goldReward: 50, aggroRange: 12, attackRange: 2.5, attackCooldown: 2.0 };
    }
  }

  createEnemyModel(type: EnemyData['type']): { body: THREE.Group; head: THREE.Mesh; shadow: THREE.Mesh } {
    const body = new THREE.Group();
    let head: THREE.Mesh;

    switch (type) {
      case 'skeleton': {
        // Torso
        const torsoGeo = new THREE.BoxGeometry(0.45, 0.7, 0.25);
        const boneMat = new THREE.MeshPhongMaterial({ color: 0xd4c5a9, shininess: 10 });
        const torso = new THREE.Mesh(torsoGeo, boneMat);
        torso.position.y = 1.2;
        torso.castShadow = true;
        body.add(torso);
        this.originalMaterials.set(torso, new THREE.Color(0xd4c5a9));

        // Ribs
        for (let i = 0; i < 3; i++) {
          const ribGeo = new THREE.BoxGeometry(0.5, 0.04, 0.2);
          const rib = new THREE.Mesh(ribGeo, boneMat);
          rib.position.set(0, 1.0 + i * 0.15, 0.05);
          body.add(rib);
        }

        // Arms (bones)
        const armGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.6, 6);
        [-0.35, 0.35].forEach(x => {
          const arm = new THREE.Mesh(armGeo, boneMat);
          arm.position.set(x, 1.2, 0);
          arm.rotation.z = x > 0 ? -0.2 : 0.2;
          body.add(arm);
        });

        // Legs
        const legGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.7, 6);
        [-0.12, 0.12].forEach(x => {
          const leg = new THREE.Mesh(legGeo, boneMat);
          leg.position.set(x, 0.5, 0);
          body.add(leg);
        });

        // Rusty sword
        const swordGeo = new THREE.BoxGeometry(0.05, 0.8, 0.02);
        const swordMat = new THREE.MeshPhongMaterial({ color: 0x666655, shininess: 30 });
        const sword = new THREE.Mesh(swordGeo, swordMat);
        sword.position.set(0.4, 1.0, 0.1);
        sword.rotation.z = -0.3;
        body.add(sword);

        // Head (skull)
        const headGeo = new THREE.SphereGeometry(0.22, 10, 8);
        const headMat = new THREE.MeshPhongMaterial({ color: 0xe8dcc8, shininess: 10 });
        head = new THREE.Mesh(headGeo, headMat);
        head.position.y = 1.8;
        head.castShadow = true;

        // Eye sockets
        const socketGeo = new THREE.SphereGeometry(0.06, 6, 6);
        const socketMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
        [-0.07, 0.07].forEach(x => {
          const socket = new THREE.Mesh(socketGeo, socketMat);
          socket.position.set(x, 0.02, 0.18);
          head.add(socket);
        });

        // Glowing eyes
        const eyeGeo = new THREE.SphereGeometry(0.03, 6, 6);
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff3300 });
        [-0.07, 0.07].forEach(x => {
          const eye = new THREE.Mesh(eyeGeo, eyeMat);
          eye.position.set(x, 0.02, 0.2);
          head.add(eye);
        });

        // Jaw
        const jawGeo = new THREE.BoxGeometry(0.15, 0.05, 0.1);
        const jaw = new THREE.Mesh(jawGeo, headMat);
        jaw.position.set(0, -0.15, 0.1);
        head.add(jaw);
        break;
      }
      case 'crab': {
        // Shell body
        const shellGeo = new THREE.SphereGeometry(0.5, 10, 8);
        const shellMat = new THREE.MeshPhongMaterial({ color: 0xe74c3c, shininess: 40, specular: 0x441111 });
        const shell = new THREE.Mesh(shellGeo, shellMat);
        shell.position.y = 0.4;
        shell.scale.set(1.2, 0.6, 1);
        shell.castShadow = true;
        body.add(shell);
        this.originalMaterials.set(shell, new THREE.Color(0xe74c3c));

        // Shell pattern
        const patternGeo = new THREE.SphereGeometry(0.3, 8, 6);
        const patternMat = new THREE.MeshPhongMaterial({ color: 0xc0392b, shininess: 30 });
        const pattern = new THREE.Mesh(patternGeo, patternMat);
        pattern.position.set(0, 0.5, 0);
        pattern.scale.set(1, 0.4, 0.8);
        body.add(pattern);

        // Claws
        const clawGroup1 = new THREE.Group();
        const clawBase = new THREE.SphereGeometry(0.18, 8, 6);
        const clawMat = new THREE.MeshPhongMaterial({ color: 0xff5533, shininess: 30 });
        const cb1 = new THREE.Mesh(clawBase, clawMat);
        clawGroup1.add(cb1);
        
        const pincerGeo = new THREE.ConeGeometry(0.08, 0.2, 6);
        const p1 = new THREE.Mesh(pincerGeo, clawMat);
        p1.position.set(0.1, 0, 0.1);
        p1.rotation.z = -0.5;
        clawGroup1.add(p1);
        const p2 = new THREE.Mesh(pincerGeo, clawMat);
        p2.position.set(0.1, 0, -0.1);
        p2.rotation.z = 0.5;
        clawGroup1.add(p2);
        
        clawGroup1.position.set(-0.65, 0.4, 0);
        body.add(clawGroup1);

        const clawGroup2 = clawGroup1.clone();
        clawGroup2.position.set(0.65, 0.4, 0);
        clawGroup2.scale.x = -1;
        body.add(clawGroup2);

        // Legs (small)
        const legGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.3, 4);
        const legMat = new THREE.MeshPhongMaterial({ color: 0xcc3322 });
        for (let side = -1; side <= 1; side += 2) {
          for (let i = 0; i < 3; i++) {
            const leg = new THREE.Mesh(legGeo, legMat);
            leg.position.set(side * 0.4, 0.15, -0.2 + i * 0.2);
            leg.rotation.z = side * 0.8;
            body.add(leg);
          }
        }

        // Eyes on stalks
        const headGeo = new THREE.SphereGeometry(0.01, 4, 4); // Dummy
        const headMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
        head = new THREE.Mesh(headGeo, headMat);
        head.position.y = 0.7;
        head.visible = false;

        const stalkGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.2, 4);
        const stalkMat = new THREE.MeshPhongMaterial({ color: 0xcc3322 });
        const eyeGeo = new THREE.SphereGeometry(0.06, 8, 6);
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
        
        [-0.12, 0.12].forEach(x => {
          const stalk = new THREE.Mesh(stalkGeo, stalkMat);
          stalk.position.set(x, 0.65, 0.2);
          body.add(stalk);
          const eye = new THREE.Mesh(eyeGeo, eyeMat);
          eye.position.set(x, 0.78, 0.2);
          body.add(eye);
          
          // Eye highlight
          const hlGeo = new THREE.SphereGeometry(0.02, 4, 4);
          const hlMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
          const hl = new THREE.Mesh(hlGeo, hlMat);
          hl.position.set(x + 0.02, 0.8, 0.24);
          body.add(hl);
        });
        break;
      }
      case 'ghost_pirate': {
        // Ethereal body (flowing robe)
        const robeGeo = new THREE.ConeGeometry(0.5, 1.8, 10);
        const robeMat = new THREE.MeshPhongMaterial({ 
          color: 0x3498db, 
          transparent: true, 
          opacity: 0.6,
          emissive: 0x112244,
          shininess: 5
        });
        const robe = new THREE.Mesh(robeGeo, robeMat);
        robe.position.y = 1.0;
        robe.castShadow = true;
        body.add(robe);
        this.originalMaterials.set(robe, new THREE.Color(0x3498db));

        // Inner glow
        const glowGeo = new THREE.SphereGeometry(0.3, 8, 8);
        const glowMat = new THREE.MeshBasicMaterial({ 
          color: 0x88ccff, 
          transparent: true, 
          opacity: 0.3 
        });
        const glow = new THREE.Mesh(glowGeo, glowMat);
        glow.position.y = 1.2;
        body.add(glow);

        // Tattered edges (small planes)
        for (let i = 0; i < 6; i++) {
          const angle = (i / 6) * Math.PI * 2;
          const tatterGeo = new THREE.PlaneGeometry(0.15, 0.3);
          const tatterMat = new THREE.MeshBasicMaterial({ 
            color: 0x2980b9, 
            transparent: true, 
            opacity: 0.4,
            side: THREE.DoubleSide 
          });
          const tatter = new THREE.Mesh(tatterGeo, tatterMat);
          tatter.position.set(Math.cos(angle) * 0.4, 0.2, Math.sin(angle) * 0.4);
          tatter.rotation.y = angle;
          body.add(tatter);
        }

        // Ghostly chain
        const chainGeo = new THREE.TorusGeometry(0.04, 0.01, 6, 8);
        const chainMat = new THREE.MeshPhongMaterial({ color: 0x888888, shininess: 80 });
        for (let i = 0; i < 5; i++) {
          const link = new THREE.Mesh(chainGeo, chainMat);
          link.position.set(-0.3, 0.8 + i * 0.12, 0.2);
          link.rotation.x = i % 2 === 0 ? 0 : Math.PI / 2;
          body.add(link);
        }

        // Head
        const headGeo = new THREE.SphereGeometry(0.28, 10, 8);
        const headMat = new THREE.MeshPhongMaterial({ 
          color: 0xaed6f1, 
          transparent: true, 
          opacity: 0.7,
          emissive: 0x112233
        });
        head = new THREE.Mesh(headGeo, headMat);
        head.position.y = 2.1;
        head.castShadow = true;

        // Ghost hat (tricorn)
        const hatGeo = new THREE.ConeGeometry(0.35, 0.4, 3);
        const hatMat = new THREE.MeshPhongMaterial({ 
          color: 0x1a1a2e, 
          transparent: true, 
          opacity: 0.7 
        });
        const hat = new THREE.Mesh(hatGeo, hatMat);
        hat.position.y = 0.3;
        hat.rotation.y = Math.PI / 6;
        head.add(hat);

        // Glowing eyes
        const eyeGeo = new THREE.SphereGeometry(0.05, 6, 6);
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0x00ff88 });
        [-0.08, 0.08].forEach(x => {
          const eye = new THREE.Mesh(eyeGeo, eyeMat);
          eye.position.set(x, 0, 0.24);
          head.add(eye);
        });

        // Ghostly mouth
        const mouthGeo = new THREE.PlaneGeometry(0.12, 0.06);
        const mouthMat = new THREE.MeshBasicMaterial({ 
          color: 0x00ff88, 
          transparent: true, 
          opacity: 0.5,
          side: THREE.DoubleSide 
        });
        const mouth = new THREE.Mesh(mouthGeo, mouthMat);
        mouth.position.set(0, -0.1, 0.25);
        head.add(mouth);
        break;
      }
      case 'boss': {
        // Massive armored body
        const torsoGeo = new THREE.BoxGeometry(1.1, 1.4, 0.6);
        const armorMat = new THREE.MeshPhongMaterial({ 
          color: 0x2c0a0a, 
          shininess: 40,
          specular: 0x440000
        });
        const torso = new THREE.Mesh(torsoGeo, armorMat);
        torso.position.y = 1.8;
        torso.castShadow = true;
        body.add(torso);
        this.originalMaterials.set(torso, new THREE.Color(0x2c0a0a));

        // Chest plate
        const plateGeo = new THREE.BoxGeometry(0.9, 0.8, 0.15);
        const plateMat = new THREE.MeshPhongMaterial({ color: 0x4a0e0e, shininess: 60, specular: 0x660000 });
        const plate = new THREE.Mesh(plateGeo, plateMat);
        plate.position.set(0, 1.9, 0.3);
        body.add(plate);

        // Skull emblem on chest
        const emblemGeo = new THREE.SphereGeometry(0.12, 8, 6);
        const emblemMat = new THREE.MeshPhongMaterial({ color: 0xFFD700, shininess: 100, emissive: 0x332200 });
        const emblem = new THREE.Mesh(emblemGeo, emblemMat);
        emblem.position.set(0, 2.0, 0.4);
        emblem.scale.set(1, 0.8, 0.3);
        body.add(emblem);

        // Massive shoulder pads
        const shoulderGeo = new THREE.SphereGeometry(0.3, 8, 6);
        const shoulderMat = new THREE.MeshPhongMaterial({ color: 0x4a0e0e, shininess: 50 });
        [-0.7, 0.7].forEach(x => {
          const shoulder = new THREE.Mesh(shoulderGeo, shoulderMat);
          shoulder.position.set(x, 2.3, 0);
          shoulder.scale.set(1.2, 0.8, 1);
          body.add(shoulder);
          
          // Spikes on shoulders
          const spikeGeo = new THREE.ConeGeometry(0.05, 0.25, 6);
          const spikeMat = new THREE.MeshPhongMaterial({ color: 0x888888, shininess: 80 });
          const spike = new THREE.Mesh(spikeGeo, spikeMat);
          spike.position.set(x, 2.55, 0);
          body.add(spike);
        });

        // Arms
        const armGeo = new THREE.BoxGeometry(0.25, 0.9, 0.25);
        const armMat = new THREE.MeshPhongMaterial({ color: 0x3d0a0a });
        [-0.65, 0.65].forEach(x => {
          const arm = new THREE.Mesh(armGeo, armMat);
          arm.position.set(x, 1.5, 0);
          body.add(arm);
        });

        // Legs
        const legGeo = new THREE.BoxGeometry(0.3, 0.9, 0.3);
        const legMat = new THREE.MeshPhongMaterial({ color: 0x2c0a0a });
        [-0.25, 0.25].forEach(x => {
          const leg = new THREE.Mesh(legGeo, legMat);
          leg.position.set(x, 0.55, 0);
          body.add(leg);
        });

        // Giant axe
        const axeHandleGeo = new THREE.CylinderGeometry(0.04, 0.04, 2.0, 8);
        const axeHandleMat = new THREE.MeshPhongMaterial({ color: 0x3d2b1f });
        const axeHandle = new THREE.Mesh(axeHandleGeo, axeHandleMat);
        axeHandle.position.set(0.85, 1.8, 0);
        axeHandle.rotation.z = -0.2;
        body.add(axeHandle);

        const bladeGeo = new THREE.BoxGeometry(0.5, 0.6, 0.04);
        const bladeMat = new THREE.MeshPhongMaterial({ color: 0x888888, shininess: 100, specular: 0xffffff });
        const blade = new THREE.Mesh(bladeGeo, bladeMat);
        blade.position.set(1.0, 2.8, 0);
        body.add(blade);

        // Red glow on blade
        const bladeGlowGeo = new THREE.BoxGeometry(0.52, 0.62, 0.02);
        const bladeGlowMat = new THREE.MeshBasicMaterial({ color: 0xff0000, transparent: true, opacity: 0.3 });
        const bladeGlow = new THREE.Mesh(bladeGlowGeo, bladeGlowMat);
        bladeGlow.position.set(1.0, 2.8, 0.03);
        body.add(bladeGlow);

        // Head
        const headGeo = new THREE.SphereGeometry(0.4, 10, 10);
        const headMat = new THREE.MeshPhongMaterial({ color: 0x8B0000, shininess: 20 });
        head = new THREE.Mesh(headGeo, headMat);
        head.position.y = 2.9;
        head.castShadow = true;

        // Crown of thorns
        const crownGeo = new THREE.TorusGeometry(0.35, 0.03, 6, 12);
        const crownMat = new THREE.MeshPhongMaterial({ color: 0xFFD700, shininess: 100, emissive: 0x443300 });
        const crown = new THREE.Mesh(crownGeo, crownMat);
        crown.position.y = 0.3;
        crown.rotation.x = Math.PI / 2;
        head.add(crown);

        // Crown spikes
        for (let i = 0; i < 5; i++) {
          const angle = (i / 5) * Math.PI * 2;
          const spikeGeo = new THREE.ConeGeometry(0.03, 0.2, 4);
          const spike = new THREE.Mesh(spikeGeo, crownMat);
          spike.position.set(Math.cos(angle) * 0.35, 0.4, Math.sin(angle) * 0.35);
          head.add(spike);
        }

        // Evil glowing eyes
        const eyeGeo = new THREE.SphereGeometry(0.07, 6, 6);
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
        [-0.12, 0.12].forEach(x => {
          const eye = new THREE.Mesh(eyeGeo, eyeMat);
          eye.position.set(x, 0, 0.35);
          head.add(eye);
        });

        // Scar
        const scarGeo = new THREE.BoxGeometry(0.02, 0.2, 0.02);
        const scarMat = new THREE.MeshBasicMaterial({ color: 0x440000 });
        const scar = new THREE.Mesh(scarGeo, scarMat);
        scar.position.set(-0.15, -0.05, 0.35);
        scar.rotation.z = 0.3;
        head.add(scar);
        break;
      }
    }

    // Shadow for all enemies
    const shadowGeo = new THREE.CircleGeometry(type === 'boss' ? 0.8 : 0.4, 12);
    const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25 });
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;

    return { body, head, shadow };
  }

  update(delta: number, playerPos: THREE.Vector3, time: number) {
    if (!this.isAlive) {
      this.deathTimer += delta;
      this.mesh.position.y -= delta * 2;
      this.mesh.scale.multiplyScalar(0.97);
      if (this.deathTimer > 1.5) {
        this.mesh.visible = false;
      }
      return;
    }

    this.animTime += delta;
    this.attackTimer -= delta;
    if (this.hitFlash > 0) this.hitFlash -= delta;

    const distToPlayer = this.position.distanceTo(playerPos);
    const distToSpawn = this.position.distanceTo(this.spawnPosition);

    // State machine
    if (distToPlayer < this.data.attackRange) {
      this.state = 'attack';
    } else if (distToPlayer < this.data.aggroRange) {
      this.state = 'chase';
    } else if (distToSpawn > 15) {
      this.state = 'wander';
      this.currentTarget = this.spawnPosition.clone();
    } else {
      this.wanderTimer -= delta;
      if (this.wanderTimer <= 0) {
        this.wanderTimer = 2 + Math.random() * 3;
        this.wanderAngle = Math.random() * Math.PI * 2;
        this.state = 'wander';
        this.currentTarget = this.spawnPosition.clone().add(
          new THREE.Vector3(Math.cos(this.wanderAngle) * 3, 0, Math.sin(this.wanderAngle) * 3)
        );
      }
      if (!this.currentTarget) this.state = 'idle';
    }

    // Movement
    if (this.state === 'chase' || this.state === 'wander') {
      const target = this.state === 'chase' ? playerPos : this.currentTarget;
      if (target) {
        const dir = target.clone().sub(this.position).normalize();
        const speed = this.state === 'chase' ? this.data.speed * 1.2 : this.data.speed * 0.5;
        this.position.x += dir.x * speed * delta;
        this.position.z += dir.z * speed * delta;
        
        // Smooth rotation
        const targetRot = Math.atan2(dir.x, dir.z);
        let diff = targetRot - this.mesh.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.mesh.rotation.y += diff * 0.1;
      }
    }

    this.animate(time);

    this.mesh.position.x = this.position.x;
    this.mesh.position.z = this.position.z;

    // Hit flash
    if (this.hitFlash > 0) {
      this.body.traverse((child) => {
        if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshPhongMaterial) {
          child.material.emissive.setHex(0xffffff);
          child.material.emissiveIntensity = this.hitFlash * 5;
        }
      });
    } else {
      this.body.traverse((child) => {
        if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshPhongMaterial) {
          child.material.emissiveIntensity = 0;
        }
      });
    }
  }

  animate(time: number) {
    const bob = Math.sin(this.animTime * 3) * 0.1;
    
    if (this.state === 'chase' || this.state === 'wander') {
      this.body.position.y = Math.abs(bob) * 0.3;
      
      // Walking leg animation for skeleton/boss
      if (this.data.type === 'skeleton' || this.data.type === 'boss') {
        this.body.children.forEach((child, i) => {
          if (i > 5 && i < 8) { // legs
            child.rotation.x = Math.sin(this.animTime * 5 + i) * 0.3;
          }
        });
      }
    }

    if (this.data.type === 'ghost_pirate') {
      // Ghosts float ethereally
      this.body.position.y = Math.sin(time * 2) * 0.3;
      this.head.position.y = 2.1 + Math.sin(time * 2) * 0.3;
      this.body.rotation.y = Math.sin(time * 0.5) * 0.1;
      
      // Pulsing glow
      this.body.children.forEach(child => {
        if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshBasicMaterial) {
          child.material.opacity = 0.2 + Math.sin(time * 3) * 0.1;
        }
      });
    }

    if (this.data.type === 'crab') {
      // Crab sideways movement and claw snapping
      this.body.children.forEach((child, i) => {
        if (i === 3 || i === 4) { // claws
          child.rotation.y = Math.sin(this.animTime * 4) * 0.3;
        }
      });
    }

    // Attack animation
    if (this.state === 'attack') {
      this.body.rotation.x = Math.sin(this.animTime * 8) * 0.15;
      this.body.rotation.z = Math.sin(this.animTime * 6) * 0.1;
    } else {
      this.body.rotation.x *= 0.9;
      this.body.rotation.z *= 0.9;
    }

    // Boss special: constant menacing aura
    if (this.data.type === 'boss' && this.isAlive) {
      this.body.children.forEach(child => {
        if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshBasicMaterial) {
          if (child.material.color.getHex() === 0xff0000) {
            child.material.opacity = 0.2 + Math.sin(time * 4) * 0.15;
          }
        }
      });
    }
  }

  takeDamage(damage: number): boolean {
    if (!this.isAlive) return false;
    
    const actualDamage = Math.max(1, damage - this.data.defense);
    this.data.health -= actualDamage;
    this.hitFlash = 0.2;

    if (this.data.health <= 0) {
      this.die();
      return true;
    }
    return false;
  }

  die() {
    this.isAlive = false;
    this.state = 'dead';
    this.data.health = 0;
  }

  canAttack(): boolean {
    return this.isAlive && this.state === 'attack' && this.attackTimer <= 0;
  }

  doAttack() {
    this.attackTimer = this.data.attackCooldown;
  }

  respawn() {
    this.isAlive = true;
    this.data.health = this.data.maxHealth;
    this.position.copy(this.spawnPosition);
    this.mesh.position.copy(this.spawnPosition);
    this.mesh.position.y = 0;
    this.mesh.scale.set(1, 1, 1);
    this.mesh.visible = true;
    this.deathTimer = 0;
    this.state = 'idle';
  }
}

export class EnemyManager {
  enemies: Enemy[] = [];
  scene: THREE.Scene;
  respawnTimers: Map<Enemy, number> = new Map();

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  spawnEnemies() {
    // Skeletons
    this.enemies.push(new Enemy(this.scene, 'skeleton', -12, -8));
    this.enemies.push(new Enemy(this.scene, 'skeleton', -14, -12));
    this.enemies.push(new Enemy(this.scene, 'skeleton', -10, -14));
    this.enemies.push(new Enemy(this.scene, 'skeleton', -16, -6));
    
    // Crabs
    this.enemies.push(new Enemy(this.scene, 'crab', 20, -15));
    this.enemies.push(new Enemy(this.scene, 'crab', 22, -12));
    this.enemies.push(new Enemy(this.scene, 'crab', 18, -18));
    this.enemies.push(new Enemy(this.scene, 'crab', -20, -15));
    this.enemies.push(new Enemy(this.scene, 'crab', -22, -18));
    
    // Ghost pirates
    this.enemies.push(new Enemy(this.scene, 'ghost_pirate', 15, 15));
    this.enemies.push(new Enemy(this.scene, 'ghost_pirate', 18, 12));
    this.enemies.push(new Enemy(this.scene, 'ghost_pirate', 12, 18));
    
    // Boss
    this.enemies.push(new Enemy(this.scene, 'boss', -25, -20));
  }

  update(delta: number, playerPos: THREE.Vector3, time: number) {
    this.enemies.forEach(enemy => {
      enemy.update(delta, playerPos, time);
      
      if (!enemy.isAlive) {
        const timer = this.respawnTimers.get(enemy) || 0;
        this.respawnTimers.set(enemy, timer + delta);
        if (timer > 20) {
          enemy.respawn();
          this.respawnTimers.delete(enemy);
        }
      }
    });
  }

  getEnemiesInRange(pos: THREE.Vector3, range: number): Enemy[] {
    return this.enemies.filter(e => 
      e.isAlive && e.position.distanceTo(pos) < range
    ).sort((a, b) => a.position.distanceTo(pos) - b.position.distanceTo(pos));
  }
}
