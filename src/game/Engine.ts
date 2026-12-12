import * as THREE from 'three';
import { World } from './World';
import { Player } from './Player';
import { EnemyManager, Enemy } from './Enemy';
import { ParticleSystem } from './Particles';

export interface GameCallbacks {
  onStatsUpdate: (stats: {
    health: number;
    maxHealth: number;
    mana: number;
    maxMana: number;
    level: number;
    exp: number;
    expToNext: number;
    gold: number;
    attack: number;
    defense: number;
  }) => void;
  onCombatLog: (message: string, type: 'damage' | 'heal' | 'info' | 'loot' | 'levelup') => void;
  onMinimapUpdate: (playerPos: { x: number; z: number }, enemies: { x: number; z: number; alive: boolean; type: string }[]) => void;
  onScreenShake?: (intensity: number) => void;
}

export class GameEngine {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  world: World;
  player: Player;
  enemyManager: EnemyManager;
  particles: ParticleSystem;
  callbacks: GameCallbacks;
  
  keys: Set<string> = new Set();
  clock: THREE.Clock;
  container: HTMLElement;
  animationId: number = 0;
  isRunning: boolean = false;
  
  // Camera
  cameraOffset: THREE.Vector3 = new THREE.Vector3(0, 18, 14);
  cameraLookOffset: THREE.Vector3 = new THREE.Vector3(0, 0, -2);
  cameraShake: { intensity: number; duration: number; timer: number } = { intensity: 0, duration: 0, timer: 0 };
  
  // Combat feel
  hitStop: number = 0;
  comboCount: number = 0;
  comboTimer: number = 0;
  lastAttackTime: number = 0;
  
  // Combat ranges
  attackRange: number = 2.8;
  skillRange: number = 5.5;
  
  // Post processing
  bloomLight: THREE.PointLight;
  
  // Ambient effects timer
  ambientTimer: number = 0;
  
  // Dash
  isDashing: boolean = false;
  dashTimer: number = 0;
  dashCooldown: number = 0;

  constructor(container: HTMLElement, callbacks: GameCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.clock = new THREE.Clock();

    // Scene
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x87CEEB, 0.008);

    // Camera
    this.camera = new THREE.PerspectiveCamera(
      50,
      container.clientWidth / container.clientHeight,
      0.1,
      200
    );

    // Renderer with better quality
    this.renderer = new THREE.WebGLRenderer({ 
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;
    container.appendChild(this.renderer.domElement);

    // World
    this.world = new World(this.scene);
    this.world.create();

    // Player
    this.player = new Player(this.scene);

    // Enemies
    this.enemyManager = new EnemyManager(this.scene);
    this.enemyManager.spawnEnemies();

    // Particles
    this.particles = new ParticleSystem(this.scene, this.camera, container);

    // Dynamic light for combat effects
    this.bloomLight = new THREE.PointLight(0xffaa00, 0, 10);
    this.bloomLight.position.set(0, 2, 0);
    this.scene.add(this.bloomLight);

    // Input
    this.setupInput();

    // Resize
    window.addEventListener('resize', this.onResize.bind(this));
  }

  setupInput() {
    window.addEventListener('keydown', (e) => {
      this.keys.add(e.key.toLowerCase());
      
      // Attack
      if (e.key === ' ' || e.key === 'j') {
        e.preventDefault();
        this.performAttack();
      }
      
      // Skill
      if (e.key === 'k' || e.key === 'e') {
        this.performSkill();
      }

      // Heal
      if (e.key === 'h') {
        this.performHeal();
      }

      // Dash
      if (e.key === 'shift') {
        this.performDash();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.toLowerCase());
    });

    // Mouse click to attack
    this.renderer.domElement.addEventListener('click', () => {
      this.performAttack();
    });
  }

  performDash() {
    if (this.dashCooldown > 0 || this.isDashing) return;
    this.isDashing = true;
    this.dashTimer = 0.2;
    this.dashCooldown = 1.0;
    this.player.invulnerable = 0.3;
    
    // Dash particles
    const pos = this.player.getPosition();
    for (let i = 0; i < 8; i++) {
      this.particles.emitAmbientSparkle(pos.clone().add(new THREE.Vector3(
        (Math.random() - 0.5) * 0.5,
        Math.random(),
        (Math.random() - 0.5) * 0.5
      )));
    }
  }

  performAttack() {
    if (!this.player.attack()) return;
    
    const playerPos = this.player.getPosition();
    const enemies = this.enemyManager.getEnemiesInRange(playerPos, this.attackRange);
    
    // Combo system
    const now = performance.now();
    if (now - this.lastAttackTime < 800) {
      this.comboCount++;
    } else {
      this.comboCount = 1;
    }
    this.lastAttackTime = now;
    this.comboTimer = 2.0;
    
    const comboMultiplier = 1 + (this.comboCount - 1) * 0.15;
    
    if (enemies.length > 0) {
      const target = enemies[0];
      const baseDamage = this.player.state.attack * comboMultiplier;
      const isCrit = Math.random() < 0.2; // 20% crit chance
      const finalDamage = isCrit ? baseDamage * 1.8 : baseDamage;
      
      const killed = target.takeDamage(finalDamage);
      const damage = Math.max(1, Math.floor(finalDamage - target.data.defense));
      
      // VISUAL FEEDBACK - The important stuff!
      this.particles.emitSlash(target.position, this.player.direction);
      this.particles.emitHit(target.position, isCrit ? 0xffdd00 : 0xff8800, isCrit ? 1.5 : 1);
      this.particles.showDamageNumber(target.position, damage, isCrit);
      
      // Screen shake
      this.triggerShake(isCrit ? 0.4 : 0.2, isCrit ? 0.2 : 0.1);
      
      // Hit stop (freeze frame for impact)
      this.hitStop = isCrit ? 0.08 : 0.04;
      
      // Dynamic light flash
      this.bloomLight.position.copy(target.position);
      this.bloomLight.position.y += 1.5;
      this.bloomLight.color.setHex(isCrit ? 0xffdd00 : 0xff8800);
      this.bloomLight.intensity = isCrit ? 5 : 3;
      
      // Knockback
      const knockDir = target.position.clone().sub(playerPos).normalize();
      target.position.add(knockDir.multiplyScalar(isCrit ? 1.5 : 0.8));
      
      const critText = isCrit ? ' ¡CRÍTICO!' : '';
      const comboText = this.comboCount > 1 ? ` [${this.comboCount}x Combo]` : '';
      this.callbacks.onCombatLog(`⚔️ ${damage} daño${critText}${comboText}`, 'damage');
      
      if (killed) {
        this.onEnemyKilled(target);
      }
    } else {
      // Miss - still show slash effect
      const slashPos = playerPos.clone().add(
        new THREE.Vector3(Math.sin(this.player.direction), 0, Math.cos(this.player.direction)).multiplyScalar(1.5)
      );
      this.particles.emitSlash(slashPos, this.player.direction);
    }
  }

  performSkill() {
    if (!this.player.useSkill()) return;
    
    const playerPos = this.player.getPosition();
    
    // MASSIVE skill effects
    this.particles.emitSkill(playerPos, this.skillRange);
    
    // Big screen shake
    this.triggerShake(0.5, 0.3);
    
    // Hit stop
    this.hitStop = 0.1;
    
    // Dynamic light
    this.bloomLight.position.copy(playerPos);
    this.bloomLight.position.y += 2;
    this.bloomLight.color.setHex(0x00aaff);
    this.bloomLight.intensity = 8;
    
    const enemies = this.enemyManager.getEnemiesInRange(playerPos, this.skillRange);
    let killCount = 0;
    
    enemies.forEach((enemy, index) => {
      setTimeout(() => {
        if (!enemy.isAlive) return;
        const damage = Math.floor(this.player.state.attack * 2.0);
        const killed = enemy.takeDamage(damage);
        
        this.particles.emitHit(enemy.position, 0x00ddff, 1.5);
        this.particles.showDamageNumber(enemy.position, damage, true);
        
        // Knockback from center
        const knockDir = enemy.position.clone().sub(playerPos).normalize();
        enemy.position.add(knockDir.multiplyScalar(2));
        
        if (killed) {
          killCount++;
          this.onEnemyKilled(enemy);
        }
      }, index * 80); // Stagger hits
    });
    
    if (enemies.length > 0) {
      this.callbacks.onCombatLog(`🌊 ¡Tormenta Marina! ${enemies.length} enemigos`, 'info');
    }
  }

  performHeal() {
    if (this.player.state.mana < 20) return;
    this.player.state.mana -= 20;
    const healAmount = 30 + this.player.state.level * 5;
    this.player.state.health = Math.min(
      this.player.state.maxHealth,
      this.player.state.health + healAmount
    );
    this.particles.emitHeal(this.player.getPosition());
    
    // Gentle light
    this.bloomLight.position.copy(this.player.getPosition());
    this.bloomLight.position.y += 2;
    this.bloomLight.color.setHex(0x00ff44);
    this.bloomLight.intensity = 4;
    
    this.callbacks.onCombatLog(`💚 Curación: +${healAmount} HP`, 'heal');
  }

  onEnemyKilled(enemy: Enemy) {
    // Epic death effect
    this.particles.emitDeath(enemy.position, enemy.data.type);
    
    // Rewards
    this.player.gainExp(enemy.data.expReward);
    this.player.state.gold += enemy.data.goldReward;
    
    this.particles.showGoldNumber(enemy.position, enemy.data.goldReward);
    this.particles.showExpNumber(enemy.position, enemy.data.expReward);
    
    // Screen shake for boss kills
    if (enemy.data.type === 'boss') {
      this.triggerShake(0.8, 0.5);
      this.callbacks.onCombatLog(`👑 ¡JEFE DERROTADO! +${enemy.data.expReward} EXP, +${enemy.data.goldReward} oro`, 'levelup');
    } else {
      this.triggerShake(0.2, 0.15);
      this.callbacks.onCombatLog(`💀 ${enemy.data.type} eliminado +${enemy.data.expReward}EXP +${enemy.data.goldReward}g`, 'loot');
    }
    
    // Check level up
    const prevLevel = this.player.state.level;
    if (this.player.state.level > prevLevel || this.player.state.exp === 0) {
      // Level up happened
    }
  }

  triggerShake(intensity: number, duration: number) {
    this.cameraShake.intensity = Math.max(this.cameraShake.intensity, intensity);
    this.cameraShake.duration = Math.max(this.cameraShake.duration, duration);
    this.cameraShake.timer = this.cameraShake.duration;
  }

  start() {
    this.isRunning = true;
    this.clock.start();
    this.gameLoop();
  }

  stop() {
    this.isRunning = false;
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }
    this.particles.cleanup();
  }

  gameLoop() {
    if (!this.isRunning) return;
    
    let delta = Math.min(this.clock.getDelta(), 0.05);
    const time = this.clock.getElapsedTime();

    // Hit stop effect - freeze game briefly on impact
    if (this.hitStop > 0) {
      this.hitStop -= delta;
      // Only update rendering, not game logic
      this.renderer.render(this.scene, this.camera);
      this.animationId = requestAnimationFrame(() => this.gameLoop());
      return;
    }

    // Dash update
    if (this.isDashing) {
      this.dashTimer -= delta;
      if (this.dashTimer <= 0) {
        this.isDashing = false;
      }
    }
    if (this.dashCooldown > 0) this.dashCooldown -= delta;

    // Combo timer
    if (this.comboTimer > 0) {
      this.comboTimer -= delta;
      if (this.comboTimer <= 0) {
        this.comboCount = 0;
      }
    }

    // Update player
    this.player.update(delta, this.keys, time, this.isDashing);

    // Update enemies
    this.enemyManager.update(delta, this.player.getPosition(), time);

    // Enemy attacks on player
    this.enemyManager.enemies.forEach(enemy => {
      if (enemy.canAttack()) {
        enemy.doAttack();
        const damage = Math.max(1, enemy.data.attack - this.player.state.defense);
        this.player.takeDamage(enemy.data.attack);
        
        // Enemy attack effects
        this.particles.emitEnemyAttack(enemy.position, this.player.getPosition());
        this.particles.emitHit(this.player.getPosition(), 0xff0000, 0.8);
        this.particles.showDamageNumber(this.player.getPosition(), damage);
        this.triggerShake(0.3, 0.15);
        
        this.callbacks.onCombatLog(
          `🔴 ¡${enemy.data.type} te golpea! -${damage} HP`,
          'damage'
        );
      }
    });

    // Update world
    this.world.update(time);

    // Update particles
    this.particles.update(delta);

    // Ambient sparkles
    this.ambientTimer += delta;
    if (this.ambientTimer > 0.3) {
      this.ambientTimer = 0;
      const playerPos = this.player.getPosition();
      if (Math.random() < 0.3) {
        this.particles.emitAmbientSparkle(
          playerPos.clone().add(new THREE.Vector3(
            (Math.random() - 0.5) * 10,
            0,
            (Math.random() - 0.5) * 10
          ))
        );
      }
    }

    // Fade bloom light
    if (this.bloomLight.intensity > 0) {
      this.bloomLight.intensity *= 0.92;
      if (this.bloomLight.intensity < 0.1) this.bloomLight.intensity = 0;
    }

    // Update camera with shake
    this.updateCamera(time);

    // Update UI
    this.callbacks.onStatsUpdate({
      health: Math.floor(this.player.state.health),
      maxHealth: this.player.state.maxHealth,
      mana: Math.floor(this.player.state.mana),
      maxMana: this.player.state.maxMana,
      level: this.player.state.level,
      exp: this.player.state.exp,
      expToNext: this.player.state.expToNext,
      gold: this.player.state.gold,
      attack: this.player.state.attack,
      defense: this.player.state.defense
    });

    this.callbacks.onMinimapUpdate(
      { x: this.player.getPosition().x, z: this.player.getPosition().z },
      this.enemyManager.enemies.map(e => ({
        x: e.position.x,
        z: e.position.z,
        alive: e.isAlive,
        type: e.data.type
      }))
    );

    // Render
    this.renderer.render(this.scene, this.camera);
    
    this.animationId = requestAnimationFrame(() => this.gameLoop());
  }

  updateCamera(time: number) {
    const targetPos = this.player.getPosition();
    
    const desiredPos = new THREE.Vector3(
      targetPos.x + this.cameraOffset.x,
      this.cameraOffset.y,
      targetPos.z + this.cameraOffset.z
    );

    // Apply camera shake
    if (this.cameraShake.timer > 0) {
      this.cameraShake.timer -= this.clock.getDelta() || 0.016;
      const progress = this.cameraShake.timer / this.cameraShake.duration;
      const currentIntensity = this.cameraShake.intensity * progress;
      
      desiredPos.x += (Math.random() - 0.5) * currentIntensity * 2;
      desiredPos.y += (Math.random() - 0.5) * currentIntensity;
      desiredPos.z += (Math.random() - 0.5) * currentIntensity * 2;
      
      if (this.cameraShake.timer <= 0) {
        this.cameraShake.intensity = 0;
      }
    }
    
    this.camera.position.lerp(desiredPos, 0.08);
    
    const lookAt = new THREE.Vector3(
      targetPos.x + this.cameraLookOffset.x,
      this.cameraLookOffset.y,
      targetPos.z + this.cameraLookOffset.z
    );
    this.camera.lookAt(lookAt);
  }

  onResize() {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }
}
