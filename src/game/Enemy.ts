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

  // Body parts
  body: THREE.Mesh;
  head: THREE.Mesh;

  constructor(scene: THREE.Scene, type: EnemyData['type'], x: number, z: number) {
    this.data = this.getEnemyData(type);
    this.position = new THREE.Vector3(x, 0, z);
    this.spawnPosition = new THREE.Vector3(x, 0, z);
    
    this.mesh = new THREE.Group();
    const { body, head } = this.createEnemyModel(type);
    this.body = body;
    this.head = head;
    this.mesh.add(body);
    this.mesh.add(head);
    
    this.mesh.position.copy(this.position);
    scene.add(this.mesh);
  }

  getEnemyData(type: EnemyData['type']): EnemyData {
    switch (type) {
      case 'skeleton':
        return {
          type: 'skeleton',
          health: 40,
          maxHealth: 40,
          attack: 8,
          defense: 2,
          speed: 3,
          expReward: 25,
          goldReward: 5,
          aggroRange: 8,
          attackRange: 1.5,
          attackCooldown: 1.5
        };
      case 'crab':
        return {
          type: 'crab',
          health: 25,
          maxHealth: 25,
          attack: 5,
          defense: 4,
          speed: 2,
          expReward: 15,
          goldReward: 3,
          aggroRange: 5,
          attackRange: 1.2,
          attackCooldown: 2.0
        };
      case 'ghost_pirate':
        return {
          type: 'ghost_pirate',
          health: 60,
          maxHealth: 60,
          attack: 12,
          defense: 3,
          speed: 4,
          expReward: 40,
          goldReward: 10,
          aggroRange: 10,
          attackRange: 2.0,
          attackCooldown: 1.8
        };
      case 'boss':
        return {
          type: 'boss',
          health: 200,
          maxHealth: 200,
          attack: 20,
          defense: 8,
          speed: 3.5,
          expReward: 150,
          goldReward: 50,
          aggroRange: 12,
          attackRange: 2.5,
          attackCooldown: 2.0
        };
    }
  }

  createEnemyModel(type: EnemyData['type']): { body: THREE.Mesh; head: THREE.Mesh } {
    let body: THREE.Mesh;
    let head: THREE.Mesh;

    switch (type) {
      case 'skeleton': {
        const bodyGeo = new THREE.BoxGeometry(0.5, 0.8, 0.3);
        const bodyMat = new THREE.MeshLambertMaterial({ color: 0xd4c5a9 });
        body = new THREE.Mesh(bodyGeo, bodyMat);
        body.position.y = 1.2;

        const headGeo = new THREE.SphereGeometry(0.25, 8, 8);
        const headMat = new THREE.MeshLambertMaterial({ color: 0xe8dcc8 });
        head = new THREE.Mesh(headGeo, headMat);
        head.position.y = 1.9;

        // Skull eyes
        const eyeGeo = new THREE.SphereGeometry(0.05, 6, 6);
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
        const le = new THREE.Mesh(eyeGeo, eyeMat);
        le.position.set(-0.08, 0, 0.22);
        head.add(le);
        const re = new THREE.Mesh(eyeGeo, eyeMat);
        re.position.set(0.08, 0, 0.22);
        head.add(re);

        // Sword
        const swordGeo = new THREE.BoxGeometry(0.05, 0.7, 0.02);
        const swordMat = new THREE.MeshPhongMaterial({ color: 0x888888 });
        const sword = new THREE.Mesh(swordGeo, swordMat);
        sword.position.set(0.4, 1.2, 0);
        sword.rotation.z = -0.3;
        this.mesh.add(sword);
        break;
      }
      case 'crab': {
        const bodyGeo = new THREE.SphereGeometry(0.5, 8, 6);
        const bodyMat = new THREE.MeshLambertMaterial({ color: 0xe74c3c });
        body = new THREE.Mesh(bodyGeo, bodyMat);
        body.position.y = 0.5;
        body.scale.y = 0.6;

        const headGeo = new THREE.SphereGeometry(0.2, 8, 6);
        const headMat = new THREE.MeshLambertMaterial({ color: 0xc0392b });
        head = new THREE.Mesh(headGeo, headMat);
        head.position.y = 0.7;

        // Claws
        const clawGeo = new THREE.SphereGeometry(0.2, 6, 6);
        const clawMat = new THREE.MeshLambertMaterial({ color: 0xe74c3c });
        const lc = new THREE.Mesh(clawGeo, clawMat);
        lc.position.set(-0.6, 0.5, 0);
        lc.scale.set(1.2, 0.6, 0.8);
        this.mesh.add(lc);
        const rc = new THREE.Mesh(clawGeo, clawMat);
        rc.position.set(0.6, 0.5, 0);
        rc.scale.set(1.2, 0.6, 0.8);
        this.mesh.add(rc);

        // Eyes on stalks
        const stalkGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.2, 4);
        const stalkMat = new THREE.MeshLambertMaterial({ color: 0xc0392b });
        const eyeGeo = new THREE.SphereGeometry(0.05, 6, 6);
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
        [-0.1, 0.1].forEach(x => {
          const stalk = new THREE.Mesh(stalkGeo, stalkMat);
          stalk.position.set(x, 0.8, 0.15);
          head.add(stalk);
          const eye = new THREE.Mesh(eyeGeo, eyeMat);
          eye.position.set(x, 0.9, 0.15);
          head.add(eye);
        });
        break;
      }
      case 'ghost_pirate': {
        const bodyGeo = new THREE.ConeGeometry(0.5, 1.5, 8);
        const bodyMat = new THREE.MeshLambertMaterial({ 
          color: 0x5dade2, 
          transparent: true, 
          opacity: 0.7 
        });
        body = new THREE.Mesh(bodyGeo, bodyMat);
        body.position.y = 1.2;

        const headGeo = new THREE.SphereGeometry(0.3, 8, 8);
        const headMat = new THREE.MeshLambertMaterial({ 
          color: 0xaed6f1, 
          transparent: true, 
          opacity: 0.8 
        });
        head = new THREE.Mesh(headGeo, headMat);
        head.position.y = 2.1;

        // Ghostly hat
        const hatGeo = new THREE.ConeGeometry(0.35, 0.5, 8);
        const hatMat = new THREE.MeshLambertMaterial({ 
          color: 0x2c3e50, 
          transparent: true, 
          opacity: 0.7 
        });
        const hat = new THREE.Mesh(hatGeo, hatMat);
        hat.position.y = 2.4;
        head.add(hat);

        // Glowing eyes
        const eyeGeo = new THREE.SphereGeometry(0.06, 6, 6);
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0x00ff88 });
        const le = new THREE.Mesh(eyeGeo, eyeMat);
        le.position.set(-0.1, 0, 0.25);
        head.add(le);
        const re = new THREE.Mesh(eyeGeo, eyeMat);
        re.position.set(0.1, 0, 0.25);
        head.add(re);
        break;
      }
      case 'boss': {
        const bodyGeo = new THREE.BoxGeometry(1.2, 1.5, 0.7);
        const bodyMat = new THREE.MeshLambertMaterial({ color: 0x4a0e0e });
        body = new THREE.Mesh(bodyGeo, bodyMat);
        body.position.y = 1.8;

        const headGeo = new THREE.SphereGeometry(0.45, 10, 10);
        const headMat = new THREE.MeshLambertMaterial({ color: 0x8B0000 });
        head = new THREE.Mesh(headGeo, headMat);
        head.position.y = 2.9;

        // Crown
        const crownGeo = new THREE.CylinderGeometry(0.3, 0.35, 0.3, 6);
        const crownMat = new THREE.MeshLambertMaterial({ color: 0xFFD700, emissive: 0x332200 });
        const crown = new THREE.Mesh(crownGeo, crownMat);
        crown.position.y = 3.2;
        head.add(crown);

        // Evil eyes
        const eyeGeo = new THREE.SphereGeometry(0.08, 6, 6);
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
        const le = new THREE.Mesh(eyeGeo, eyeMat);
        le.position.set(-0.15, 0, 0.4);
        head.add(le);
        const re = new THREE.Mesh(eyeGeo, eyeMat);
        re.position.set(0.15, 0, 0.4);
        head.add(re);

        // Big weapon
        const axeGeo = new THREE.BoxGeometry(0.1, 1.5, 0.05);
        const axeMat = new THREE.MeshLambertMaterial({ color: 0x333333 });
        const axe = new THREE.Mesh(axeGeo, axeMat);
        axe.position.set(0.8, 1.8, 0);
        this.mesh.add(axe);

        const bladeGeo = new THREE.BoxGeometry(0.4, 0.5, 0.05);
        const bladeMat = new THREE.MeshPhongMaterial({ color: 0xaaaaaa, shininess: 80 });
        const blade = new THREE.Mesh(bladeGeo, bladeMat);
        blade.position.set(0.9, 2.5, 0);
        this.mesh.add(blade);
        break;
      }
    }

    body.castShadow = true;
    head.castShadow = true;
    return { body, head };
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
      // Return to spawn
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
        this.position.x += dir.x * this.data.speed * delta;
        this.position.z += dir.z * this.data.speed * delta;
        
        // Face direction
        this.mesh.rotation.y = Math.atan2(dir.x, dir.z);
      }
    }

    // Animation
    this.animate(time);

    // Update mesh position
    this.mesh.position.x = this.position.x;
    this.mesh.position.z = this.position.z;

    // Hit flash effect
    if (this.hitFlash > 0) {
      this.body.material = new THREE.MeshLambertMaterial({ color: 0xffffff });
    }
  }

  animate(time: number) {
    const bob = Math.sin(this.animTime * 3) * 0.1;
    
    if (this.state === 'chase' || this.state === 'wander') {
      this.body.position.y = (this.data.type === 'boss' ? 1.8 : 1.2) + Math.abs(bob) * 0.5;
      this.head.position.y = (this.data.type === 'boss' ? 2.9 : 1.9) + Math.abs(bob) * 0.5;
    } else if (this.data.type === 'ghost_pirate') {
      // Ghosts float
      this.body.position.y = 1.2 + Math.sin(time * 2) * 0.3;
      this.head.position.y = 2.1 + Math.sin(time * 2) * 0.3;
    }

    // Attack animation
    if (this.state === 'attack') {
      this.body.rotation.x = Math.sin(this.animTime * 8) * 0.2;
    } else {
      this.body.rotation.x *= 0.9;
    }
  }

  takeDamage(damage: number): boolean {
    if (!this.isAlive) return false;
    
    const actualDamage = Math.max(1, damage - this.data.defense);
    this.data.health -= actualDamage;
    this.hitFlash = 0.15;

    // Reset material after flash
    setTimeout(() => {
      if (this.isAlive) {
        this.resetMaterial();
      }
    }, 150);

    if (this.data.health <= 0) {
      this.die();
      return true;
    }
    return false;
  }

  resetMaterial() {
    const colors: Record<string, number> = {
      skeleton: 0xd4c5a9,
      crab: 0xe74c3c,
      ghost_pirate: 0x5dade2,
      boss: 0x4a0e0e
    };
    (this.body.material as THREE.MeshLambertMaterial).color.setHex(colors[this.data.type]);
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

  shouldDropLoot(): boolean {
    return !this.isAlive && this.deathTimer < 0.1;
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
    this.resetMaterial();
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
    // Skeletons near the forest
    this.enemies.push(new Enemy(this.scene, 'skeleton', -12, -8));
    this.enemies.push(new Enemy(this.scene, 'skeleton', -14, -12));
    this.enemies.push(new Enemy(this.scene, 'skeleton', -10, -14));
    
    // Crabs near the beach
    this.enemies.push(new Enemy(this.scene, 'crab', 20, -15));
    this.enemies.push(new Enemy(this.scene, 'crab', 22, -12));
    this.enemies.push(new Enemy(this.scene, 'crab', 18, -18));
    this.enemies.push(new Enemy(this.scene, 'crab', -20, -15));
    
    // Ghost pirates
    this.enemies.push(new Enemy(this.scene, 'ghost_pirate', 15, 15));
    this.enemies.push(new Enemy(this.scene, 'ghost_pirate', 18, 12));
    
    // Boss
    this.enemies.push(new Enemy(this.scene, 'boss', -25, -20));
  }

  update(delta: number, playerPos: THREE.Vector3, time: number) {
    this.enemies.forEach(enemy => {
      enemy.update(delta, playerPos, time);
      
      // Respawn dead enemies after some time
      if (!enemy.isAlive) {
        const timer = this.respawnTimers.get(enemy) || 0;
        this.respawnTimers.set(enemy, timer + delta);
        if (timer > 15) {
          enemy.respawn();
          this.respawnTimers.delete(enemy);
        }
      }
    });
  }

  getEnemiesInRange(pos: THREE.Vector3, range: number): Enemy[] {
    return this.enemies.filter(e => 
      e.isAlive && e.position.distanceTo(pos) < range
    );
  }
}
