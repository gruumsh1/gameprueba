import * as THREE from 'three';

interface Particle {
  mesh: THREE.Mesh | THREE.Points;
  velocity: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
  fadeOut: boolean;
  scaleOut: boolean;
  rotationSpeed?: number;
  shrink?: boolean;
}

interface FloatingText {
  element: HTMLDivElement;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  life: number;
  maxLife: number;
}

export class ParticleSystem {
  scene: THREE.Scene;
  particles: Particle[] = [];
  floatingTexts: FloatingText[] = [];
  camera: THREE.Camera;
  container: HTMLElement;
  
  // Pre-made geometries and materials for performance
  sparkGeo: THREE.SphereGeometry;
  ringGeo: THREE.RingGeometry;
  starGeo: THREE.BufferGeometry;

  constructor(scene: THREE.Scene, camera: THREE.Camera, container: HTMLElement) {
    this.scene = scene;
    this.camera = camera;
    this.container = container;
    
    this.sparkGeo = new THREE.SphereGeometry(0.06, 4, 4);
    this.ringGeo = new THREE.RingGeometry(0.5, 0.7, 24);
    this.starGeo = this.createStarGeometry();
  }

  createStarGeometry(): THREE.BufferGeometry {
    const shape = new THREE.Shape();
    const points = 5;
    const outerRadius = 0.15;
    const innerRadius = 0.06;
    
    for (let i = 0; i < points * 2; i++) {
      const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
      const radius = i % 2 === 0 ? outerRadius : innerRadius;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    
    return new THREE.ShapeGeometry(shape);
  }

  // ===== HIT EFFECTS =====
  emitSlash(position: THREE.Vector3, direction: number) {
    // Sword slash arc
    const slashGeo = new THREE.RingGeometry(0.3, 1.5, 16, 1, 0, Math.PI * 0.8);
    const slashMat = new THREE.MeshBasicMaterial({ 
      color: 0xffffff, 
      transparent: true, 
      opacity: 0.9,
      side: THREE.DoubleSide
    });
    const slash = new THREE.Mesh(slashGeo, slashMat);
    slash.position.copy(position);
    slash.position.y += 1.2;
    slash.rotation.y = direction;
    slash.rotation.x = Math.PI / 4;
    
    this.particles.push({
      mesh: slash,
      velocity: new THREE.Vector3(0, 0, 0),
      life: 0.25,
      maxLife: 0.25,
      gravity: 0,
      fadeOut: true,
      scaleOut: false,
      shrink: true
    });
    this.scene.add(slash);

    // Sparks
    for (let i = 0; i < 12; i++) {
      const angle = direction + (Math.random() - 0.5) * 1.5;
      const speed = 3 + Math.random() * 5;
      const geo = this.sparkGeo;
      const colors = [0xffffff, 0xffdd00, 0xff8800, 0xffaa44];
      const mat = new THREE.MeshBasicMaterial({ color: colors[Math.floor(Math.random() * colors.length)] });
      const spark = new THREE.Mesh(geo, mat);
      spark.position.copy(position);
      spark.position.y += 1 + Math.random() * 0.5;
      
      this.particles.push({
        mesh: spark,
        velocity: new THREE.Vector3(
          Math.sin(angle) * speed,
          Math.random() * 4 + 2,
          Math.cos(angle) * speed
        ),
        life: 0.4 + Math.random() * 0.3,
        maxLife: 0.7,
        gravity: -15,
        fadeOut: true,
        scaleOut: true
      });
      this.scene.add(spark);
    }

    // Impact flash
    const flashGeo = new THREE.SphereGeometry(0.5, 8, 8);
    const flashMat = new THREE.MeshBasicMaterial({ 
      color: 0xffffff, 
      transparent: true, 
      opacity: 1 
    });
    const flash = new THREE.Mesh(flashGeo, flashMat);
    flash.position.copy(position);
    flash.position.y += 1.2;
    
    this.particles.push({
      mesh: flash,
      velocity: new THREE.Vector3(0, 0, 0),
      life: 0.15,
      maxLife: 0.15,
      gravity: 0,
      fadeOut: true,
      scaleOut: false,
      shrink: false
    });
    this.scene.add(flash);
  }

  emitHit(position: THREE.Vector3, color: number = 0xffaa00, intensity: number = 1) {
    // Impact ring
    const ringMat = new THREE.MeshBasicMaterial({ 
      color: color, 
      transparent: true, 
      opacity: 0.9,
      side: THREE.DoubleSide 
    });
    const ring = new THREE.Mesh(this.ringGeo, ringMat);
    ring.position.copy(position);
    ring.position.y += 0.5;
    ring.rotation.x = -Math.PI / 2;
    
    this.particles.push({
      mesh: ring,
      velocity: new THREE.Vector3(0, 0, 0),
      life: 0.4,
      maxLife: 0.4,
      gravity: 0,
      fadeOut: true,
      scaleOut: false
    });
    this.scene.add(ring);

    // Burst particles
    const count = Math.floor(15 * intensity);
    for (let i = 0; i < count; i++) {
      const geo = this.sparkGeo;
      const colors = [color, 0xffffff, 0xffdd00];
      const mat = new THREE.MeshBasicMaterial({ color: colors[Math.floor(Math.random() * colors.length)] });
      const spark = new THREE.Mesh(geo, mat);
      spark.position.copy(position);
      spark.position.y += 1;
      
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      const speed = (3 + Math.random() * 4) * intensity;
      
      this.particles.push({
        mesh: spark,
        velocity: new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta) * speed,
          Math.abs(Math.cos(phi)) * speed * 0.8 + 2,
          Math.sin(phi) * Math.sin(theta) * speed
        ),
        life: 0.5 + Math.random() * 0.4,
        maxLife: 0.9,
        gravity: -12,
        fadeOut: true,
        scaleOut: true
      });
      this.scene.add(spark);
    }

    // Cross-shaped flash
    const crossGeo = new THREE.PlaneGeometry(1.5 * intensity, 0.2);
    const crossMat = new THREE.MeshBasicMaterial({ 
      color: 0xffffff, 
      transparent: true, 
      opacity: 1,
      side: THREE.DoubleSide 
    });
    
    for (let r = 0; r < 4; r++) {
      const cross = new THREE.Mesh(crossGeo, crossMat.clone());
      cross.position.copy(position);
      cross.position.y += 1;
      cross.rotation.y = (r / 4) * Math.PI;
      
      this.particles.push({
        mesh: cross,
        velocity: new THREE.Vector3(0, 0, 0),
        life: 0.2,
        maxLife: 0.2,
        gravity: 0,
        fadeOut: true,
        scaleOut: false,
        shrink: true
      });
      this.scene.add(cross);
    }
  }

  // ===== SKILL EFFECTS =====
  emitSkill(position: THREE.Vector3, range: number = 5) {
    // Magic circle on ground
    this.emitMagicCircle(position, range);
    
    // Rising energy pillars
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const dist = range * 0.6;
      const pillarGeo = new THREE.CylinderGeometry(0.1, 0.3, 4, 8);
      const pillarMat = new THREE.MeshBasicMaterial({ 
        color: 0x00aaff, 
        transparent: true, 
        opacity: 0.7 
      });
      const pillar = new THREE.Mesh(pillarGeo, pillarMat);
      pillar.position.set(
        position.x + Math.cos(angle) * dist,
        2,
        position.z + Math.sin(angle) * dist
      );
      
      this.particles.push({
        mesh: pillar,
        velocity: new THREE.Vector3(0, 3, 0),
        life: 0.8,
        maxLife: 0.8,
        gravity: 0,
        fadeOut: true,
        scaleOut: false,
        shrink: true
      });
      this.scene.add(pillar);
    }

    // Spiral energy burst
    for (let i = 0; i < 40; i++) {
      const angle = (i / 40) * Math.PI * 4;
      const delay = i * 0.02;
      const radius = 0.5 + (i / 40) * range;
      
      const geo = this.sparkGeo;
      const colors = [0x00ddff, 0x0088ff, 0x00ffaa, 0xffffff];
      const mat = new THREE.MeshBasicMaterial({ color: colors[i % colors.length] });
      const spark = new THREE.Mesh(geo, mat);
      spark.position.copy(position);
      spark.position.y += 0.5 + Math.random();
      
      const speed = 5 + Math.random() * 3;
      this.particles.push({
        mesh: spark,
        velocity: new THREE.Vector3(
          Math.cos(angle + delay) * speed,
          2 + Math.random() * 3,
          Math.sin(angle + delay) * speed
        ),
        life: 1.0 + Math.random() * 0.5,
        maxLife: 1.5,
        gravity: -4,
        fadeOut: true,
        scaleOut: true,
        rotationSpeed: Math.random() * 5
      });
      this.scene.add(spark);
    }

    // Expanding shockwave rings
    for (let r = 0; r < 3; r++) {
      setTimeout(() => {
        const waveGeo = new THREE.RingGeometry(0.3, 0.5, 32);
        const waveMat = new THREE.MeshBasicMaterial({ 
          color: 0x00ccff, 
          transparent: true, 
          opacity: 0.8,
          side: THREE.DoubleSide 
        });
        const wave = new THREE.Mesh(waveGeo, waveMat);
        wave.position.copy(position);
        wave.position.y += 0.2;
        wave.rotation.x = -Math.PI / 2;
        
        this.particles.push({
          mesh: wave,
          velocity: new THREE.Vector3(0, 0, 0),
          life: 0.6,
          maxLife: 0.6,
          gravity: 0,
          fadeOut: true,
          scaleOut: false
        });
        this.scene.add(wave);
      }, r * 100);
    }
  }

  emitMagicCircle(position: THREE.Vector3, radius: number) {
    // Outer ring
    const outerGeo = new THREE.RingGeometry(radius - 0.2, radius, 48);
    const outerMat = new THREE.MeshBasicMaterial({ 
      color: 0x00aaff, 
      transparent: true, 
      opacity: 0.6,
      side: THREE.DoubleSide 
    });
    const outer = new THREE.Mesh(outerGeo, outerMat);
    outer.position.copy(position);
    outer.position.y += 0.1;
    outer.rotation.x = -Math.PI / 2;
    
    this.particles.push({
      mesh: outer,
      velocity: new THREE.Vector3(0, 0, 0),
      life: 1.2,
      maxLife: 1.2,
      gravity: 0,
      fadeOut: true,
      scaleOut: false,
      rotationSpeed: 2
    });
    this.scene.add(outer);

    // Inner ring
    const innerGeo = new THREE.RingGeometry(radius * 0.5 - 0.15, radius * 0.5, 32);
    const innerMat = new THREE.MeshBasicMaterial({ 
      color: 0x0066ff, 
      transparent: true, 
      opacity: 0.5,
      side: THREE.DoubleSide 
    });
    const inner = new THREE.Mesh(innerGeo, innerMat);
    inner.position.copy(position);
    inner.position.y += 0.12;
    inner.rotation.x = -Math.PI / 2;
    
    this.particles.push({
      mesh: inner,
      velocity: new THREE.Vector3(0, 0, 0),
      life: 1.2,
      maxLife: 1.2,
      gravity: 0,
      fadeOut: true,
      scaleOut: false,
      rotationSpeed: -3
    });
    this.scene.add(inner);

    // Rune symbols (star shapes around circle)
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const star = new THREE.Mesh(this.starGeo, new THREE.MeshBasicMaterial({ 
        color: 0x44ddff, 
        transparent: true, 
        opacity: 0.8,
        side: THREE.DoubleSide 
      }));
      star.position.set(
        position.x + Math.cos(angle) * radius * 0.75,
        0.15,
        position.z + Math.sin(angle) * radius * 0.75
      );
      star.rotation.x = -Math.PI / 2;
      
      this.particles.push({
        mesh: star,
        velocity: new THREE.Vector3(0, 1, 0),
        life: 1.0,
        maxLife: 1.0,
        gravity: 0,
        fadeOut: true,
        scaleOut: true,
        rotationSpeed: 4
      });
      this.scene.add(star);
    }
  }

  // ===== DEATH EFFECTS =====
  emitDeath(position: THREE.Vector3, type: string) {
    let color1: number, color2: number, color3: number;
    
    switch (type) {
      case 'skeleton':
        color1 = 0xccbbaa; color2 = 0xffdd88; color3 = 0x886644;
        break;
      case 'crab':
        color1 = 0xff4444; color2 = 0xff8800; color3 = 0xffaa00;
        break;
      case 'ghost_pirate':
        color1 = 0x44aaff; color2 = 0x88ddff; color3 = 0x00ff88;
        break;
      case 'boss':
        color1 = 0xff0000; color2 = 0xff4400; color3 = 0xffaa00;
        break;
      default:
        color1 = 0xff4444; color2 = 0xff8800; color3 = 0xffdd00;
    }

    // Massive explosion
    for (let i = 0; i < 30; i++) {
      const geo = this.sparkGeo;
      const colors = [color1, color2, color3, 0xffffff];
      const mat = new THREE.MeshBasicMaterial({ color: colors[Math.floor(Math.random() * colors.length)] });
      const spark = new THREE.Mesh(geo, mat);
      spark.position.copy(position);
      spark.position.y += 1;
      
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      const speed = 2 + Math.random() * 6;
      
      this.particles.push({
        mesh: spark,
        velocity: new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta) * speed,
          Math.abs(Math.cos(phi)) * speed + 3,
          Math.sin(phi) * Math.sin(theta) * speed
        ),
        life: 0.8 + Math.random() * 0.8,
        maxLife: 1.6,
        gravity: -8,
        fadeOut: true,
        scaleOut: true
      });
      this.scene.add(spark);
    }

    // Rising soul/energy
    for (let i = 0; i < 8; i++) {
      const soulGeo = new THREE.SphereGeometry(0.15 + Math.random() * 0.1, 6, 6);
      const soulMat = new THREE.MeshBasicMaterial({ 
        color: color2, 
        transparent: true, 
        opacity: 0.8 
      });
      const soul = new THREE.Mesh(soulGeo, soulMat);
      soul.position.copy(position);
      soul.position.x += (Math.random() - 0.5) * 0.5;
      soul.position.z += (Math.random() - 0.5) * 0.5;
      
      this.particles.push({
        mesh: soul,
        velocity: new THREE.Vector3(
          (Math.random() - 0.5) * 1,
          3 + Math.random() * 2,
          (Math.random() - 0.5) * 1
        ),
        life: 1.5,
        maxLife: 1.5,
        gravity: -0.5,
        fadeOut: true,
        scaleOut: false,
        shrink: true
      });
      this.scene.add(soul);
    }

    // Ground impact ring
    const impactGeo = new THREE.RingGeometry(0.2, 0.4, 24);
    const impactMat = new THREE.MeshBasicMaterial({ 
      color: color1, 
      transparent: true, 
      opacity: 0.9,
      side: THREE.DoubleSide 
    });
    const impact = new THREE.Mesh(impactGeo, impactMat);
    impact.position.copy(position);
    impact.position.y += 0.1;
    impact.rotation.x = -Math.PI / 2;
    
    this.particles.push({
      mesh: impact,
      velocity: new THREE.Vector3(0, 0, 0),
      life: 0.5,
      maxLife: 0.5,
      gravity: 0,
      fadeOut: true,
      scaleOut: false
    });
    this.scene.add(impact);

    // Flash
    const flashGeo = new THREE.SphereGeometry(1.5, 8, 8);
    const flashMat = new THREE.MeshBasicMaterial({ 
      color: 0xffffff, 
      transparent: true, 
      opacity: 0.8 
    });
    const flash = new THREE.Mesh(flashGeo, flashMat);
    flash.position.copy(position);
    flash.position.y += 1;
    
    this.particles.push({
      mesh: flash,
      velocity: new THREE.Vector3(0, 0, 0),
      life: 0.2,
      maxLife: 0.2,
      gravity: 0,
      fadeOut: true,
      scaleOut: false,
      shrink: true
    });
    this.scene.add(flash);
  }

  // ===== LEVEL UP =====
  emitLevelUp(position: THREE.Vector3) {
    // Golden spiral upward
    for (let i = 0; i < 50; i++) {
      const angle = (i / 50) * Math.PI * 6;
      const height = (i / 50) * 5;
      const radius = 0.5 + (i / 50) * 1.5;
      
      const geo = this.starGeo;
      const colors = [0xFFD700, 0xFFA500, 0xFFFF00, 0xffffff];
      const mat = new THREE.MeshBasicMaterial({ 
        color: colors[i % colors.length],
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide
      });
      const star = new THREE.Mesh(geo, mat);
      star.position.set(
        position.x + Math.cos(angle) * radius,
        height * 0.3,
        position.z + Math.sin(angle) * radius
      );
      star.scale.set(1.5, 1.5, 1.5);
      
      this.particles.push({
        mesh: star,
        velocity: new THREE.Vector3(
          Math.cos(angle) * 0.5,
          3 + Math.random() * 2,
          Math.sin(angle) * 0.5
        ),
        life: 2.0,
        maxLife: 2.0,
        gravity: -1,
        fadeOut: true,
        scaleOut: true,
        rotationSpeed: 5 + Math.random() * 3
      });
      this.scene.add(star);
    }

    // Light pillars
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2;
      const pillarGeo = new THREE.CylinderGeometry(0.05, 0.2, 6, 8);
      const pillarMat = new THREE.MeshBasicMaterial({ 
        color: 0xFFD700, 
        transparent: true, 
        opacity: 0.6 
      });
      const pillar = new THREE.Mesh(pillarGeo, pillarMat);
      pillar.position.set(
        position.x + Math.cos(angle) * 1.5,
        3,
        position.z + Math.sin(angle) * 1.5
      );
      
      this.particles.push({
        mesh: pillar,
        velocity: new THREE.Vector3(0, 2, 0),
        life: 1.5,
        maxLife: 1.5,
        gravity: 0,
        fadeOut: true,
        scaleOut: false,
        shrink: true
      });
      this.scene.add(pillar);
    }

    // Expanding rings
    for (let r = 0; r < 3; r++) {
      setTimeout(() => {
        const ringGeo = new THREE.RingGeometry(0.5, 0.7, 32);
        const ringMat = new THREE.MeshBasicMaterial({ 
          color: 0xFFD700, 
          transparent: true, 
          opacity: 0.8,
          side: THREE.DoubleSide 
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.copy(position);
        ring.position.y += 0.2;
        ring.rotation.x = -Math.PI / 2;
        
        this.particles.push({
          mesh: ring,
          velocity: new THREE.Vector3(0, 0, 0),
          life: 0.8,
          maxLife: 0.8,
          gravity: 0,
          fadeOut: true,
          scaleOut: false
        });
        this.scene.add(ring);
      }, r * 150);
    }
  }

  // ===== HEAL EFFECT =====
  emitHeal(position: THREE.Vector3) {
    // Rising green crosses and sparkles
    for (let i = 0; i < 20; i++) {
      const geo = this.starGeo;
      const colors = [0x00ff44, 0x44ff88, 0x88ffaa, 0xffffff];
      const mat = new THREE.MeshBasicMaterial({ 
        color: colors[i % colors.length],
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide
      });
      const star = new THREE.Mesh(geo, mat);
      star.position.copy(position);
      star.position.x += (Math.random() - 0.5) * 1.5;
      star.position.z += (Math.random() - 0.5) * 1.5;
      star.scale.set(1.2, 1.2, 1.2);
      
      this.particles.push({
        mesh: star,
        velocity: new THREE.Vector3(
          (Math.random() - 0.5) * 0.5,
          2 + Math.random() * 3,
          (Math.random() - 0.5) * 0.5
        ),
        life: 1.2 + Math.random() * 0.5,
        maxLife: 1.7,
        gravity: -0.5,
        fadeOut: true,
        scaleOut: true,
        rotationSpeed: 3
      });
      this.scene.add(star);
    }

    // Healing circle
    const circleGeo = new THREE.RingGeometry(0.8, 1.0, 24);
    const circleMat = new THREE.MeshBasicMaterial({ 
      color: 0x00ff44, 
      transparent: true, 
      opacity: 0.6,
      side: THREE.DoubleSide 
    });
    const circle = new THREE.Mesh(circleGeo, circleMat);
    circle.position.copy(position);
    circle.position.y += 0.1;
    circle.rotation.x = -Math.PI / 2;
    
    this.particles.push({
      mesh: circle,
      velocity: new THREE.Vector3(0, 0.5, 0),
      life: 1.0,
      maxLife: 1.0,
      gravity: 0,
      fadeOut: true,
      scaleOut: false,
      rotationSpeed: 2
    });
    this.scene.add(circle);
  }

  // ===== ENEMY ATTACK EFFECT =====
  emitEnemyAttack(position: THREE.Vector3, targetPos: THREE.Vector3) {
    // Projectile trail
    const dir = targetPos.clone().sub(position).normalize();
    for (let i = 0; i < 5; i++) {
      const geo = this.sparkGeo;
      const mat = new THREE.MeshBasicMaterial({ color: 0xff4444 });
      const spark = new THREE.Mesh(geo, mat);
      spark.position.copy(position);
      spark.position.y += 1;
      spark.position.add(dir.clone().multiplyScalar(i * 0.3));
      
      this.particles.push({
        mesh: spark,
        velocity: dir.clone().multiplyScalar(8).add(new THREE.Vector3(0, 1, 0)),
        life: 0.3,
        maxLife: 0.3,
        gravity: -5,
        fadeOut: true,
        scaleOut: true
      });
      this.scene.add(spark);
    }
  }

  // ===== FLOATING TEXT =====
  showDamageNumber(position: THREE.Vector3, damage: number, isCrit: boolean = false) {
    const element = document.createElement('div');
    element.className = 'damage-number';
    element.textContent = Math.floor(damage).toString();
    
    if (isCrit) {
      element.style.color = '#ffdd00';
      element.style.fontSize = '32px';
      element.style.textShadow = '0 0 10px #ff8800, 0 0 20px #ff4400, 2px 2px 4px rgba(0,0,0,0.9)';
      element.textContent = `${Math.floor(damage)}!`;
    } else {
      element.style.color = '#ffffff';
      element.style.fontSize = '22px';
      element.style.textShadow = '2px 2px 4px rgba(0,0,0,0.9), 0 0 8px rgba(255,100,0,0.5)';
    }
    
    element.style.fontWeight = 'bold';
    element.style.position = 'absolute';
    element.style.pointerEvents = 'none';
    element.style.fontFamily = 'Arial Black, Arial, sans-serif';
    element.style.zIndex = '100';
    element.style.letterSpacing = '1px';
    
    this.container.appendChild(element);

    this.floatingTexts.push({
      element,
      position: position.clone().add(new THREE.Vector3(
        (Math.random() - 0.5) * 0.5,
        2 + Math.random() * 0.5,
        0
      )),
      velocity: new THREE.Vector3(
        (Math.random() - 0.5) * 2,
        2.5,
        0
      ),
      life: 1.5,
      maxLife: 1.5
    });
  }

  showGoldNumber(position: THREE.Vector3, gold: number) {
    const element = document.createElement('div');
    element.textContent = `+${gold} 💰`;
    element.style.color = '#FFD700';
    element.style.fontSize = '18px';
    element.style.fontWeight = 'bold';
    element.style.textShadow = '0 0 8px rgba(255,200,0,0.5), 2px 2px 4px rgba(0,0,0,0.9)';
    element.style.position = 'absolute';
    element.style.pointerEvents = 'none';
    element.style.fontFamily = 'Arial, sans-serif';
    element.style.zIndex = '100';
    
    this.container.appendChild(element);

    this.floatingTexts.push({
      element,
      position: position.clone().add(new THREE.Vector3(0, 2.5, 0)),
      velocity: new THREE.Vector3(0, 1.5, 0),
      life: 2.0,
      maxLife: 2.0
    });
  }

  showExpNumber(position: THREE.Vector3, exp: number) {
    const element = document.createElement('div');
    element.textContent = `+${exp} EXP`;
    element.style.color = '#aa88ff';
    element.style.fontSize = '16px';
    element.style.fontWeight = 'bold';
    element.style.textShadow = '0 0 8px rgba(150,100,255,0.5), 2px 2px 4px rgba(0,0,0,0.9)';
    element.style.position = 'absolute';
    element.style.pointerEvents = 'none';
    element.style.fontFamily = 'Arial, sans-serif';
    element.style.zIndex = '100';
    
    this.container.appendChild(element);

    this.floatingTexts.push({
      element,
      position: position.clone().add(new THREE.Vector3(0.5, 2.8, 0)),
      velocity: new THREE.Vector3(0.5, 1.5, 0),
      life: 2.0,
      maxLife: 2.0
    });
  }

  // ===== AMBIENT EFFECTS =====
  emitAmbientSparkle(position: THREE.Vector3) {
    const geo = this.starGeo;
    const colors = [0xffdd88, 0xffffff, 0x88ddff];
    const mat = new THREE.MeshBasicMaterial({ 
      color: colors[Math.floor(Math.random() * colors.length)],
      transparent: true,
      opacity: 0.7,
      side: THREE.DoubleSide
    });
    const star = new THREE.Mesh(geo, mat);
    star.position.copy(position);
    star.position.y += Math.random() * 3;
    star.scale.set(0.5, 0.5, 0.5);
    
    this.particles.push({
      mesh: star,
      velocity: new THREE.Vector3(0, 0.5, 0),
      life: 2.0,
      maxLife: 2.0,
      gravity: 0,
      fadeOut: true,
      scaleOut: true,
      rotationSpeed: 2
    });
    this.scene.add(star);
  }

  update(delta: number) {
    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= delta;
      
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        if (p.mesh instanceof THREE.Mesh) {
          p.mesh.geometry.dispose();
          if (Array.isArray(p.mesh.material)) {
            p.mesh.material.forEach(m => m.dispose());
          } else {
            p.mesh.material.dispose();
          }
        }
        this.particles.splice(i, 1);
        continue;
      }

      p.velocity.y += p.gravity * delta;
      p.mesh.position.add(p.velocity.clone().multiplyScalar(delta));

      const lifeRatio = p.life / p.maxLife;
      
      if (p.fadeOut && p.mesh instanceof THREE.Mesh && p.mesh.material instanceof THREE.MeshBasicMaterial) {
        p.mesh.material.transparent = true;
        p.mesh.material.opacity = lifeRatio;
      }
      
      if (p.scaleOut) {
        const scale = lifeRatio;
        p.mesh.scale.set(scale, scale, scale);
      }

      if (p.shrink) {
        const s = 1 + (1 - lifeRatio) * 2;
        p.mesh.scale.set(s, s, s);
      }

      // Rotation
      if (p.rotationSpeed) {
        if (p.mesh.geometry instanceof THREE.RingGeometry) {
          p.mesh.rotation.z += p.rotationSpeed * delta;
        } else {
          p.mesh.rotation.x += p.rotationSpeed * delta;
          p.mesh.rotation.y += p.rotationSpeed * delta * 0.7;
        }
      }

      // Scale ring particles (expanding)
      if (p.mesh.geometry instanceof THREE.RingGeometry && !p.rotationSpeed) {
        const s = 1 + (1 - lifeRatio) * 6;
        p.mesh.scale.set(s, s, s);
      }
    }

    // Update floating texts
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= delta;
      
      if (ft.life <= 0) {
        ft.element.remove();
        this.floatingTexts.splice(i, 1);
        continue;
      }

      ft.position.add(ft.velocity.clone().multiplyScalar(delta));
      ft.velocity.y -= 1.5 * delta;

      // Project to screen
      const screenPos = ft.position.clone().project(this.camera);
      
      if (screenPos.z > 1) {
        ft.element.style.display = 'none';
        continue;
      }
      ft.element.style.display = '';
      
      const x = (screenPos.x * 0.5 + 0.5) * this.container.clientWidth;
      const y = (-screenPos.y * 0.5 + 0.5) * this.container.clientHeight;
      
      ft.element.style.left = `${x}px`;
      ft.element.style.top = `${y}px`;
      
      const opacity = Math.min(1, ft.life / (ft.maxLife * 0.3));
      ft.element.style.opacity = `${opacity}`;
      
      // Scale animation
      const scale = ft.life > ft.maxLife * 0.8 
        ? 1 + (1 - (ft.life - ft.maxLife * 0.8) / (ft.maxLife * 0.2)) * 0.3
        : 1;
      ft.element.style.transform = `translate(-50%, -50%) scale(${scale})`;
    }
  }

  cleanup() {
    this.particles.forEach(p => {
      this.scene.remove(p.mesh);
      if (p.mesh instanceof THREE.Mesh) {
        p.mesh.geometry.dispose();
        if (Array.isArray(p.mesh.material)) {
          p.mesh.material.forEach(m => m.dispose());
        } else {
          p.mesh.material.dispose();
        }
      }
    });
    this.particles = [];
    
    this.floatingTexts.forEach(ft => ft.element.remove());
    this.floatingTexts = [];
  }
}
