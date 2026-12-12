import * as THREE from 'three';

interface Particle {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
  fadeOut: boolean;
  scaleOut: boolean;
}

interface FloatingText {
  element: HTMLDivElement;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  life: number;
}

export class ParticleSystem {
  scene: THREE.Scene;
  particles: Particle[] = [];
  floatingTexts: FloatingText[] = [];
  camera: THREE.Camera;
  container: HTMLElement;

  constructor(scene: THREE.Scene, camera: THREE.Camera, container: HTMLElement) {
    this.scene = scene;
    this.camera = camera;
    this.container = container;
  }

  emitHit(position: THREE.Vector3, color: number = 0xffaa00) {
    for (let i = 0; i < 8; i++) {
      const geo = new THREE.SphereGeometry(0.08, 4, 4);
      const mat = new THREE.MeshBasicMaterial({ color });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(position);
      mesh.position.y += 1;
      
      const velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 5,
        Math.random() * 4 + 2,
        (Math.random() - 0.5) * 5
      );

      this.particles.push({
        mesh,
        velocity,
        life: 0.6,
        maxLife: 0.6,
        gravity: -10,
        fadeOut: true,
        scaleOut: true
      });
      
      this.scene.add(mesh);
    }
  }

  emitSkill(position: THREE.Vector3) {
    // Spiral energy burst
    for (let i = 0; i < 20; i++) {
      const angle = (i / 20) * Math.PI * 2;
      const geo = new THREE.SphereGeometry(0.1, 6, 6);
      const mat = new THREE.MeshBasicMaterial({ color: 0x00aaff });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(position);
      mesh.position.y += 1;
      
      const velocity = new THREE.Vector3(
        Math.cos(angle) * 4,
        2 + Math.random() * 2,
        Math.sin(angle) * 4
      );

      this.particles.push({
        mesh,
        velocity,
        life: 1.0,
        maxLife: 1.0,
        gravity: -3,
        fadeOut: true,
        scaleOut: true
      });
      
      this.scene.add(mesh);
    }

    // Ring effect
    const ringGeo = new THREE.RingGeometry(0.1, 0.3, 16);
    const ringMat = new THREE.MeshBasicMaterial({ 
      color: 0x00ddff, 
      transparent: true, 
      opacity: 0.8,
      side: THREE.DoubleSide 
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.copy(position);
    ring.position.y += 0.5;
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
  }

  emitDeath(position: THREE.Vector3, color: number = 0xff4444) {
    for (let i = 0; i < 15; i++) {
      const geo = new THREE.SphereGeometry(0.12, 4, 4);
      const mat = new THREE.MeshBasicMaterial({ color });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(position);
      mesh.position.y += 1;
      
      const velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 3,
        Math.random() * 5 + 1,
        (Math.random() - 0.5) * 3
      );

      this.particles.push({
        mesh,
        velocity,
        life: 1.2,
        maxLife: 1.2,
        gravity: -5,
        fadeOut: true,
        scaleOut: true
      });
      
      this.scene.add(mesh);
    }
  }

  emitLevelUp(position: THREE.Vector3) {
    for (let i = 0; i < 30; i++) {
      const angle = (i / 30) * Math.PI * 2;
      const geo = new THREE.SphereGeometry(0.06, 4, 4);
      const colors = [0xFFD700, 0xFFA500, 0xFFFF00];
      const mat = new THREE.MeshBasicMaterial({ color: colors[i % 3] });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(position);
      
      const velocity = new THREE.Vector3(
        Math.cos(angle) * 2,
        3 + Math.random() * 3,
        Math.sin(angle) * 2
      );

      this.particles.push({
        mesh,
        velocity,
        life: 1.5,
        maxLife: 1.5,
        gravity: -2,
        fadeOut: true,
        scaleOut: true
      });
      
      this.scene.add(mesh);
    }
  }

  emitHeal(position: THREE.Vector3) {
    for (let i = 0; i < 10; i++) {
      const geo = new THREE.SphereGeometry(0.05, 4, 4);
      const mat = new THREE.MeshBasicMaterial({ color: 0x00ff44 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(position);
      mesh.position.x += (Math.random() - 0.5) * 0.5;
      mesh.position.z += (Math.random() - 0.5) * 0.5;
      
      const velocity = new THREE.Vector3(0, 2 + Math.random() * 2, 0);

      this.particles.push({
        mesh,
        velocity,
        life: 1.0,
        maxLife: 1.0,
        gravity: 0,
        fadeOut: true,
        scaleOut: false
      });
      
      this.scene.add(mesh);
    }
  }

  showDamageNumber(position: THREE.Vector3, damage: number, isCrit: boolean = false) {
    const element = document.createElement('div');
    element.className = 'damage-number';
    element.textContent = Math.floor(damage).toString();
    element.style.color = isCrit ? '#ffdd00' : '#ffffff';
    element.style.fontSize = isCrit ? '24px' : '18px';
    element.style.fontWeight = 'bold';
    element.style.textShadow = '2px 2px 4px rgba(0,0,0,0.8)';
    element.style.position = 'absolute';
    element.style.pointerEvents = 'none';
    element.style.fontFamily = 'Arial, sans-serif';
    element.style.zIndex = '100';
    
    this.container.appendChild(element);

    this.floatingTexts.push({
      element,
      position: position.clone(),
      velocity: new THREE.Vector3(
        (Math.random() - 0.5) * 2,
        3,
        0
      ),
      life: 1.2
    });
  }

  showGoldNumber(position: THREE.Vector3, gold: number) {
    const element = document.createElement('div');
    element.className = 'gold-number';
    element.textContent = `+${gold}g`;
    element.style.color = '#FFD700';
    element.style.fontSize = '16px';
    element.style.fontWeight = 'bold';
    element.style.textShadow = '2px 2px 4px rgba(0,0,0,0.8)';
    element.style.position = 'absolute';
    element.style.pointerEvents = 'none';
    element.style.fontFamily = 'Arial, sans-serif';
    element.style.zIndex = '100';
    
    this.container.appendChild(element);

    this.floatingTexts.push({
      element,
      position: position.clone().add(new THREE.Vector3(0, 0.5, 0)),
      velocity: new THREE.Vector3(0, 2, 0),
      life: 1.5
    });
  }

  update(delta: number) {
    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= delta;
      
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        this.particles.splice(i, 1);
        continue;
      }

      p.velocity.y += p.gravity * delta;
      p.mesh.position.add(p.velocity.clone().multiplyScalar(delta));

      const lifeRatio = p.life / p.maxLife;
      
      if (p.fadeOut && p.mesh.material instanceof THREE.MeshBasicMaterial) {
        p.mesh.material.transparent = true;
        p.mesh.material.opacity = lifeRatio;
      }
      
      if (p.scaleOut) {
        const scale = lifeRatio;
        p.mesh.scale.set(scale, scale, scale);
      }

      // Scale ring particles differently
      if (p.mesh.geometry instanceof THREE.RingGeometry) {
        const s = 1 + (1 - lifeRatio) * 5;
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
      ft.velocity.y -= 2 * delta;

      // Project to screen
      const screenPos = ft.position.clone().project(this.camera);
      const x = (screenPos.x * 0.5 + 0.5) * this.container.clientWidth;
      const y = (-screenPos.y * 0.5 + 0.5) * this.container.clientHeight;
      
      ft.element.style.left = `${x}px`;
      ft.element.style.top = `${y}px`;
      ft.element.style.opacity = `${Math.min(1, ft.life)}`;
    }
  }

  cleanup() {
    this.particles.forEach(p => {
      this.scene.remove(p.mesh);
      p.mesh.geometry.dispose();
    });
    this.particles = [];
    
    this.floatingTexts.forEach(ft => ft.element.remove());
    this.floatingTexts = [];
  }
}
