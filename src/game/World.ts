import * as THREE from 'three';

export class World {
  scene: THREE.Scene;
  terrain: THREE.Mesh[] = [];
  water: THREE.Mesh | null = null;
  trees: THREE.Group[] = [];
  buildings: THREE.Group[] = [];
  decorations: THREE.Mesh[] = [];

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  create() {
    this.createTerrain();
    this.createWater();
    this.createTrees();
    this.createBuildings();
    this.createDecorations();
    this.createLighting();
    this.createSkybox();
  }

  createTerrain() {
    // Main island terrain - multiple chunks
    const terrainSize = 120;
    const segments = 60;
    const geometry = new THREE.PlaneGeometry(terrainSize, terrainSize, segments, segments);
    
    // Create height variation
    const positions = geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const y = positions.getY(i);
      const distFromCenter = Math.sqrt(x * x + y * y);
      const height = Math.sin(x * 0.1) * 0.5 + Math.cos(y * 0.1) * 0.5 + 
                     Math.sin(x * 0.05 + y * 0.05) * 1.5;
      
      // Create beach edges
      if (distFromCenter > 45) {
        positions.setZ(i, Math.max(-0.5, height - (distFromCenter - 45) * 0.15));
      } else {
        positions.setZ(i, height);
      }
    }
    geometry.computeVertexNormals();

    const material = new THREE.MeshLambertMaterial({ 
      color: 0x4a8c3f,
      flatShading: false
    });
    
    const terrain = new THREE.Mesh(geometry, material);
    terrain.rotation.x = -Math.PI / 2;
    terrain.receiveShadow = true;
    this.scene.add(terrain);
    this.terrain.push(terrain);

    // Beach/sand areas
    const beachGeo = new THREE.RingGeometry(42, 55, 64);
    const beachMat = new THREE.MeshLambertMaterial({ color: 0xf4d68c });
    const beach = new THREE.Mesh(beachGeo, beachMat);
    beach.rotation.x = -Math.PI / 2;
    beach.position.y = -0.3;
    this.scene.add(beach);

    // Paths
    this.createPaths();
  }

  createPaths() {
    const pathMat = new THREE.MeshLambertMaterial({ color: 0xc4a265 });
    
    // Main road
    for (let i = -20; i < 20; i += 2) {
      const pathGeo = new THREE.PlaneGeometry(2.5, 2.5);
      const path = new THREE.Mesh(pathGeo, pathMat);
      path.rotation.x = -Math.PI / 2;
      path.position.set(i, 0.05, 0);
      this.scene.add(path);
    }
    
    // Cross road
    for (let i = -15; i < 15; i += 2) {
      const pathGeo = new THREE.PlaneGeometry(2.5, 2.5);
      const path = new THREE.Mesh(pathGeo, pathMat);
      path.rotation.x = -Math.PI / 2;
      path.position.set(0, 0.05, i);
      this.scene.add(path);
    }
  }

  createWater() {
    const waterGeo = new THREE.PlaneGeometry(200, 200, 40, 40);
    const waterMat = new THREE.MeshPhongMaterial({
      color: 0x006994,
      transparent: true,
      opacity: 0.75,
      shininess: 100,
      specular: 0x4488aa,
      flatShading: false
    });
    
    this.water = new THREE.Mesh(waterGeo, waterMat);
    this.water.rotation.x = -Math.PI / 2;
    this.water.position.y = -1.0;
    this.scene.add(this.water);
  }

  createTree(x: number, z: number, scale: number = 1): THREE.Group {
    const tree = new THREE.Group();
    
    // Trunk
    const trunkGeo = new THREE.CylinderGeometry(0.2 * scale, 0.35 * scale, 2.5 * scale, 8);
    const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5c3a1e });
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 1.25 * scale;
    trunk.castShadow = true;
    tree.add(trunk);

    // Palm leaves (tropical style for pirate theme)
    const leafColors = [0x2d8c3c, 0x3aa34d, 0x228b22];
    for (let i = 0; i < 6; i++) {
      const leafGeo = new THREE.ConeGeometry(1.5 * scale, 2 * scale, 4);
      const leafMat = new THREE.MeshLambertMaterial({ 
        color: leafColors[i % leafColors.length] 
      });
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.position.y = 3 * scale;
      leaf.rotation.z = Math.PI / 6;
      leaf.rotation.y = (i / 6) * Math.PI * 2;
      leaf.castShadow = true;
      tree.add(leaf);
    }

    // Top foliage
    const topGeo = new THREE.SphereGeometry(1.2 * scale, 8, 6);
    const topMat = new THREE.MeshLambertMaterial({ color: 0x2d8c3c });
    const top = new THREE.Mesh(topGeo, topMat);
    top.position.y = 3.5 * scale;
    top.castShadow = true;
    tree.add(top);

    tree.position.set(x, 0, z);
    return tree;
  }

  createTrees() {
    const treePositions = [
      [-15, -10], [-18, -5], [-12, -15], [-20, 8], [-16, 12],
      [15, -12], [18, -8], [12, -18], [20, 5], [16, 15],
      [-8, 18], [8, -20], [-25, 0], [25, -3], [10, 20],
      [-10, -22], [22, 18], [-22, -18], [5, 25], [-5, -25],
      [-30, 10], [30, -10], [-28, -15], [28, 15], [0, -30],
    ];

    treePositions.forEach(([x, z]) => {
      const scale = 0.7 + Math.random() * 0.6;
      const tree = this.createTree(x, z, scale);
      this.scene.add(tree);
      this.trees.push(tree);
    });
  }

  createBuildings() {
    // Tavern
    this.createBuilding(8, 8, 5, 4, 5, 0x8B4513, 'Tavern');
    // Shop
    this.createBuilding(-8, 8, 4, 3, 4, 0x654321, 'Shop');
    // Port authority
    this.createBuilding(0, -10, 6, 5, 6, 0x4a3728, 'Port');
    // Small houses
    this.createBuilding(-15, 5, 3, 2.5, 3, 0x9c6b3c, 'House');
    this.createBuilding(15, -5, 3, 2.5, 3, 0x7c5b2c, 'House');
  }

  createBuilding(x: number, z: number, w: number, h: number, d: number, color: number, _name: string) {
    const building = new THREE.Group();
    
    // Walls
    const wallGeo = new THREE.BoxGeometry(w, h, d);
    const wallMat = new THREE.MeshLambertMaterial({ color });
    const walls = new THREE.Mesh(wallGeo, wallMat);
    walls.position.y = h / 2;
    walls.castShadow = true;
    walls.receiveShadow = true;
    building.add(walls);

    // Roof
    const roofGeo = new THREE.ConeGeometry(Math.max(w, d) * 0.75, 2, 4);
    const roofMat = new THREE.MeshLambertMaterial({ color: 0x8B0000 });
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.y = h + 1;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    building.add(roof);

    // Door
    const doorGeo = new THREE.PlaneGeometry(1, 1.8);
    const doorMat = new THREE.MeshLambertMaterial({ color: 0x3d2b1f });
    const door = new THREE.Mesh(doorGeo, doorMat);
    door.position.set(0, 0.9, d / 2 + 0.01);
    building.add(door);

    // Windows
    const winGeo = new THREE.PlaneGeometry(0.6, 0.6);
    const winMat = new THREE.MeshLambertMaterial({ color: 0xffdd44, emissive: 0x443300 });
    [-1.2, 1.2].forEach(wx => {
      const win = new THREE.Mesh(winGeo, winMat);
      win.position.set(wx, h * 0.6, d / 2 + 0.01);
      building.add(win);
    });

    building.position.set(x, 0, z);
    this.scene.add(building);
    this.buildings.push(building);
  }

  createDecorations() {
    // Rocks
    const rockMat = new THREE.MeshLambertMaterial({ color: 0x777777 });
    for (let i = 0; i < 20; i++) {
      const rockGeo = new THREE.DodecahedronGeometry(0.3 + Math.random() * 0.5, 0);
      const rock = new THREE.Mesh(rockGeo, rockMat);
      const angle = Math.random() * Math.PI * 2;
      const dist = 10 + Math.random() * 30;
      rock.position.set(Math.cos(angle) * dist, 0.1, Math.sin(angle) * dist);
      rock.rotation.set(Math.random(), Math.random(), Math.random());
      rock.castShadow = true;
      this.scene.add(rock);
      this.decorations.push(rock);
    }

    // Crates and barrels near buildings
    this.createCrate(6, 10);
    this.createCrate(6.5, 10.5);
    this.createBarrel(10, 7);
    this.createBarrel(10.5, 7.5);
    this.createBarrel(-6, 10);

    // Treasure chest
    this.createTreasureChest(20, 15);
    this.createTreasureChest(-18, -12);

    // Ship dock
    this.createDock();
  }

  createCrate(x: number, z: number) {
    const geo = new THREE.BoxGeometry(0.8, 0.8, 0.8);
    const mat = new THREE.MeshLambertMaterial({ color: 0x8B6914 });
    const crate = new THREE.Mesh(geo, mat);
    crate.position.set(x, 0.4, z);
    crate.castShadow = true;
    this.scene.add(crate);
  }

  createBarrel(x: number, z: number) {
    const geo = new THREE.CylinderGeometry(0.35, 0.35, 0.9, 12);
    const mat = new THREE.MeshLambertMaterial({ color: 0x6B4226 });
    const barrel = new THREE.Mesh(geo, mat);
    barrel.position.set(x, 0.45, z);
    barrel.castShadow = true;
    this.scene.add(barrel);
  }

  createTreasureChest(x: number, z: number) {
    const chest = new THREE.Group();
    
    const baseGeo = new THREE.BoxGeometry(1, 0.6, 0.7);
    const baseMat = new THREE.MeshLambertMaterial({ color: 0x8B4513 });
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = 0.3;
    chest.add(base);

    const lidGeo = new THREE.CylinderGeometry(0.35, 0.35, 1, 8, 1, false, 0, Math.PI);
    const lidMat = new THREE.MeshLambertMaterial({ color: 0x654321 });
    const lid = new THREE.Mesh(lidGeo, lidMat);
    lid.rotation.z = Math.PI / 2;
    lid.position.y = 0.6;
    chest.add(lid);

    // Gold trim
    const trimGeo = new THREE.BoxGeometry(1.05, 0.1, 0.75);
    const trimMat = new THREE.MeshLambertMaterial({ color: 0xFFD700, emissive: 0x332200 });
    const trim = new THREE.Mesh(trimGeo, trimMat);
    trim.position.y = 0.6;
    chest.add(trim);

    chest.position.set(x, 0, z);
    this.scene.add(chest);
  }

  createDock() {
    const dockMat = new THREE.MeshLambertMaterial({ color: 0x5c3a1e });
    
    // Dock planks
    for (let i = 0; i < 8; i++) {
      const plankGeo = new THREE.BoxGeometry(3, 0.15, 1.2);
      const plank = new THREE.Mesh(plankGeo, dockMat);
      plank.position.set(0, -0.3, -12 - i * 1.3);
      plank.castShadow = true;
      this.scene.add(plank);
    }

    // Dock posts
    const postMat = new THREE.MeshLambertMaterial({ color: 0x4a2d14 });
    [-1.3, 1.3].forEach(x => {
      for (let i = 0; i < 4; i++) {
        const postGeo = new THREE.CylinderGeometry(0.1, 0.1, 2, 6);
        const post = new THREE.Mesh(postGeo, postMat);
        post.position.set(x, -0.5, -13 - i * 3);
        this.scene.add(post);
      }
    });

    // Small boat
    this.createBoat(3, -22);
  }

  createBoat(x: number, z: number) {
    const boat = new THREE.Group();
    
    // Hull
    const hullShape = new THREE.Shape();
    hullShape.moveTo(-2, 0);
    hullShape.quadraticCurveTo(-2.2, 0.8, -1.5, 1);
    hullShape.lineTo(1.5, 1);
    hullShape.quadraticCurveTo(2.2, 0.8, 2, 0);
    hullShape.lineTo(-2, 0);

    const hullGeo = new THREE.BoxGeometry(1.5, 0.6, 4);
    const hullMat = new THREE.MeshLambertMaterial({ color: 0x8B4513 });
    const hull = new THREE.Mesh(hullGeo, hullMat);
    boat.add(hull);

    // Mast
    const mastGeo = new THREE.CylinderGeometry(0.05, 0.05, 3, 6);
    const mastMat = new THREE.MeshLambertMaterial({ color: 0x4a2d14 });
    const mast = new THREE.Mesh(mastGeo, mastMat);
    mast.position.y = 1.5;
    boat.add(mast);

    // Sail
    const sailGeo = new THREE.PlaneGeometry(1.5, 2);
    const sailMat = new THREE.MeshLambertMaterial({ 
      color: 0xfff8dc, 
      side: THREE.DoubleSide 
    });
    const sail = new THREE.Mesh(sailGeo, sailMat);
    sail.position.set(0.8, 1.5, 0);
    boat.add(sail);

    boat.position.set(x, -0.5, z);
    boat.rotation.y = 0.3;
    this.scene.add(boat);
  }

  createLighting() {
    // Ambient light
    const ambient = new THREE.AmbientLight(0x6688aa, 0.5);
    this.scene.add(ambient);

    // Sun light
    const sun = new THREE.DirectionalLight(0xffeedd, 1.2);
    sun.position.set(30, 40, 20);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 0.5;
    sun.shadow.camera.far = 100;
    sun.shadow.camera.left = -40;
    sun.shadow.camera.right = 40;
    sun.shadow.camera.top = 40;
    sun.shadow.camera.bottom = -40;
    this.scene.add(sun);

    // Fill light
    const fill = new THREE.DirectionalLight(0x4488ff, 0.3);
    fill.position.set(-20, 10, -10);
    this.scene.add(fill);

    // Hemisphere light for sky/ground color
    const hemi = new THREE.HemisphereLight(0x87CEEB, 0x4a8c3f, 0.4);
    this.scene.add(hemi);
  }

  createSkybox() {
    // Gradient sky using a large sphere
    const skyGeo = new THREE.SphereGeometry(100, 32, 32);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: {
        topColor: { value: new THREE.Color(0x0077ff) },
        bottomColor: { value: new THREE.Color(0xffa726) },
        offset: { value: 10 },
        exponent: { value: 0.6 }
      },
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        uniform float offset;
        uniform float exponent;
        varying vec3 vWorldPosition;
        void main() {
          float h = normalize(vWorldPosition + offset).y;
          gl_FragColor = vec4(mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0)), 1.0);
        }
      `,
      side: THREE.BackSide
    });
    
    const sky = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(sky);

    // Clouds
    this.createClouds();
  }

  createClouds() {
    const cloudMat = new THREE.MeshLambertMaterial({ 
      color: 0xffffff, 
      transparent: true, 
      opacity: 0.8 
    });

    for (let i = 0; i < 15; i++) {
      const cloud = new THREE.Group();
      const numPuffs = 3 + Math.floor(Math.random() * 4);
      
      for (let j = 0; j < numPuffs; j++) {
        const puffGeo = new THREE.SphereGeometry(1 + Math.random() * 2, 8, 6);
        const puff = new THREE.Mesh(puffGeo, cloudMat);
        puff.position.set(
          (Math.random() - 0.5) * 4,
          (Math.random() - 0.5) * 0.5,
          (Math.random() - 0.5) * 2
        );
        puff.scale.y = 0.6;
        cloud.add(puff);
      }

      cloud.position.set(
        (Math.random() - 0.5) * 150,
        25 + Math.random() * 15,
        (Math.random() - 0.5) * 150
      );
      this.scene.add(cloud);
    }
  }

  update(time: number) {
    // Animate water
    if (this.water) {
      const positions = (this.water.geometry as THREE.PlaneGeometry).attributes.position;
      for (let i = 0; i < positions.count; i++) {
        const x = positions.getX(i);
        const y = positions.getY(i);
        const z = Math.sin(x * 0.3 + time * 2) * 0.15 + Math.cos(y * 0.3 + time * 1.5) * 0.15;
        positions.setZ(i, z);
      }
      positions.needsUpdate = true;
    }
  }
}
