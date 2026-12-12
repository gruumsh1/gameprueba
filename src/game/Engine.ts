import * as THREE from 'three';
import { World } from './World';
import { Player } from './Player';
import { EnemyManager } from './Enemy';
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
  
  // Combat
  attackRange: number = 2.5;
  skillRange: number = 5;

  constructor(container: HTMLElement, callbacks: GameCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.clock = new THREE.Clock();

    // Scene
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0x87CEEB, 50, 100);

    // Camera - isometric-ish perspective
    this.camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / container.clientHeight,
      0.1,
      200
    );

    // Renderer
    this.renderer = new THREE.WebGLRenderer({ 
      antialias: true,
      alpha: false 
    });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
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

    // Input
    this.setupInput();

    // Resize handler
    window.addEventListener('resize', this.onResize.bind(this));
  }

  setupInput() {
    window.addEventListener('keydown', (e) => {
      this.keys.add(e.key.toLowerCase());
      
      // Attack
      if (e.key === ' ' || e.key === 'j') {
        this.performAttack();
      }
      
      // Skill
      if (e.key === 'k' || e.key === 'e') {
        this.performSkill();
      }

      // Heal (if has mana)
      if (e.key === 'h') {
        this.performHeal();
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

  performAttack() {
    if (!this.player.attack()) return;
    
    const playerPos = this.player.getPosition();
    const enemies = this.enemyManager.getEnemiesInRange(playerPos, this.attackRange);
    
    if (enemies.length > 0) {
      const target = enemies[0];
      const killed = target.takeDamage(this.player.state.attack);
      
      const damage = Math.max(1, this.player.state.attack - target.data.defense);
      this.particles.emitHit(target.position, 0xffaa00);
      this.particles.showDamageNumber(target.position, damage);
      this.callbacks.onCombatLog(`¡Golpe! ${damage} de daño al ${target.data.type}`, 'damage');
      
      if (killed) {
        this.particles.emitDeath(target.position, 0xff4444);
        this.player.gainExp(target.data.expReward);
        this.player.state.gold += target.data.goldReward;
        
        this.particles.showGoldNumber(target.position, target.data.goldReward);
        this.callbacks.onCombatLog(
          `¡${target.data.type} derrotado! +${target.data.expReward} EXP, +${target.data.goldReward} oro`,
          'loot'
        );
      }
    }
  }

  performSkill() {
    if (!this.player.useSkill()) return;
    
    const playerPos = this.player.getPosition();
    this.particles.emitSkill(playerPos);
    
    const enemies = this.enemyManager.getEnemiesInRange(playerPos, this.skillRange);
    enemies.forEach(enemy => {
      const damage = Math.floor(this.player.state.attack * 1.8);
      const killed = enemy.takeDamage(damage);
      this.particles.showDamageNumber(enemy.position, damage, true);
      
      if (killed) {
        this.particles.emitDeath(enemy.position, 0x00aaff);
        this.player.gainExp(enemy.data.expReward);
        this.player.state.gold += enemy.data.goldReward;
        this.particles.showGoldNumber(enemy.position, enemy.data.goldReward);
        this.callbacks.onCombatLog(
          `¡${enemy.data.type} destruido! +${enemy.data.expReward} EXP`,
          'loot'
        );
      }
    });
    
    if (enemies.length > 0) {
      this.callbacks.onCombatLog(`¡Tormenta Marina! ${enemies.length} enemigos golpeados`, 'info');
    }
  }

  performHeal() {
    if (this.player.state.mana < 20) return;
    this.player.state.mana -= 20;
    const healAmount = 30;
    this.player.state.health = Math.min(
      this.player.state.maxHealth,
      this.player.state.health + healAmount
    );
    this.particles.emitHeal(this.player.getPosition());
    this.callbacks.onCombatLog(`Curación: +${healAmount} HP`, 'heal');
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
    window.removeEventListener('resize', this.onResize.bind(this));
  }

  gameLoop() {
    if (!this.isRunning) return;
    
    const delta = Math.min(this.clock.getDelta(), 0.05);
    const time = this.clock.getElapsedTime();

    // Update player
    this.player.update(delta, this.keys, time);

    // Update enemies
    this.enemyManager.update(delta, this.player.getPosition(), time);

    // Enemy attacks on player
    this.enemyManager.enemies.forEach(enemy => {
      if (enemy.canAttack()) {
        enemy.doAttack();
        this.player.takeDamage(enemy.data.attack);
        this.particles.emitHit(this.player.getPosition(), 0xff0000);
        this.particles.showDamageNumber(this.player.getPosition(), enemy.data.attack);
        this.callbacks.onCombatLog(
          `¡${enemy.data.type} te golpea! -${Math.max(1, enemy.data.attack - this.player.state.defense)} HP`,
          'damage'
        );
      }
    });

    // Update world
    this.world.update(time);

    // Update particles
    this.particles.update(delta);

    // Update camera
    this.updateCamera();

    // Update UI callbacks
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

    // Update minimap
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

  updateCamera() {
    const targetPos = this.player.getPosition();
    
    // Smooth camera follow
    const desiredPos = new THREE.Vector3(
      targetPos.x + this.cameraOffset.x,
      this.cameraOffset.y,
      targetPos.z + this.cameraOffset.z
    );
    
    this.camera.position.lerp(desiredPos, 0.05);
    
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
