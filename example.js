// example.js - Complete example showing how to use the engine
class GameExample {
    constructor() {
        this.engine = null;
        this.scene = null;
        this.camera = null;
        this.cubes = [];
        
        // Input handling
        this.keys = {};
        this.mouse = { x: 0, y: 0, locked: false };
        
        // Performance monitoring
        this.frameCount = 0;
        this.lastStatsUpdate = 0;
        
        // Initialize when page loads
        window.addEventListener('load', () => this.init());
    }
    
    async init() {
        const canvas = document.getElementById('canvas');
        if (!canvas) {
            console.error('Canvas element not found');
            return;
        }
        
        // Set canvas size
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        
        try {
            // Create engine instance
            this.engine = new Engine(canvas);
            this.scene = this.engine.scene;
            
            // Setup input handling
            this.setupInput(canvas);
            
            // Create scene
            await this.createScene();
            
            // Start the engine
            this.engine.start();
            
            // Setup UI
            this.setupUI();
            
        } catch (error) {
            console.error('Failed to initialize game:', error);
        }
    }
    
    setupInput(canvas) {
        // Keyboard input
        window.addEventListener('keydown', (event) => {
            this.keys[event.key.toLowerCase()] = true;
        });
        
        window.addEventListener('keyup', (event) => {
            this.keys[event.key.toLowerCase()] = false;
        });
        
        // Mouse input
        canvas.addEventListener('click', () => {
            if (!this.mouse.locked) {
                canvas.requestPointerLock();
            }
        });
        
        document.addEventListener('pointerlockchange', () => {
            this.mouse.locked = document.pointerLockElement === canvas;
        });
        
        window.addEventListener('mousemove', (event) => {
            if (this.mouse.locked) {
                this.mouse.x += event.movementX;
                this.mouse.y += event.movementY;
            }
        });
        
        // Window resize
        window.addEventListener('resize', () => {
            const canvas = document.getElementById('canvas');
            if (canvas) {
                canvas.width = window.innerWidth;
                canvas.height = window.innerHeight;
                this.engine.resize(canvas.width, canvas.height);
            }
        });
    }
    
    async createScene() {
        // Create camera
        this.camera = this.scene.mainCamera;
        this.camera.transform.setPosition(0, 2, 5);
        
        // Create lights
        const lightEntity = new Entity('DirectionalLight');
        lightEntity.transform.setPosition(5, 10, 5);
        this.scene.addEntity(lightEntity);
        
        // Create ground
        const ground = new Entity('Ground');
        const groundMesh = PrimitiveGenerator.createPlane(20, 20, 20, 20);
        const groundMaterial = new PBRMaterial({
            albedo: [0.3, 0.5, 0.3],
            metallic: 0.1,
            roughness: 0.8
        });
        const groundRenderer = new MeshRenderer(groundMesh, groundMaterial);
        ground.addComponent(groundRenderer);
        ground.transform.setPosition(0, -1, 0);
        this.scene.addEntity(ground);
        
        // Create cubes
        for (let i = 0; i < 20; i++) {
            const cube = new Entity(`Cube${i}`);
            const cubeMesh = PrimitiveGenerator.createBox(1, 1, 1);
            const cubeMaterial = new PBRMaterial({
                albedo: [
                    Math.random() * 0.5 + 0.5,
                    Math.random() * 0.5 + 0.5,
                    Math.random() * 0.5 + 0.5
                ],
                metallic: Math.random() * 0.8,
                roughness: Math.random() * 0.8 + 0.2
            });
            const cubeRenderer = new MeshRenderer(cubeMesh, cubeMaterial);
            cube.addComponent(cubeRenderer);
            
            // Position in a grid pattern
            const x = (i % 5 - 2) * 3;
            const z = Math.floor(i / 5 - 2) * 3;
            cube.transform.setPosition(x, Math.sin(i) + 1, z);
            
            this.scene.addEntity(cube);
            this.cubes.push(cube);
        }
        
        // Add update script to camera
        const cameraScript = new ScriptComponent((entity, deltaTime) => {
            this.updateCamera(deltaTime);
        });
        this.camera.addComponent(cameraScript);
        
        // Add animation script to cubes
        this.cubes.forEach((cube, index) => {
            const cubeScript = new ScriptComponent((entity, deltaTime) => {
                // Rotate cube
                entity.transform.rotateY(deltaTime * 0.5);
                
                // Bob up and down
                const posY = Math.sin(performance.now() / 1000 + index) * 0.5;
                const pos = entity.transform.position;
                entity.transform.setPosition(pos.x, posY + 1, pos.z);
            });
            cube.addComponent(cubeScript);
        });
        
        // Add performance monitoring script
        this.setupPerformanceMonitoring();
    }
    
    setupPerformanceMonitoring() {
        // Add a script to monitor performance
        const performanceScript = new ScriptComponent((entity, deltaTime) => {
            this.frameCount++;
            
            // Update stats every 10 frames for better performance
            if (this.frameCount % 10 === 0) {
                this.updateStats();
            }
        });
        
        // Add to a dummy entity for global updates
        const perfEntity = new Entity('PerformanceMonitor');
        perfEntity.addComponent(performanceScript);
        this.scene.addEntity(perfEntity);
    }
    
    updateStats() {
        if (this.engine && this.engine.renderer) {
            const stats = this.engine.renderer.getStats();
            const drawCallsElement = document.getElementById('drawCalls');
            const fpsElement = document.getElementById('fps');
            const entitiesElement = document.getElementById('entities');
            
            if (drawCallsElement) {
                drawCallsElement.textContent = stats.drawCalls || 0;
            }
            
            if (fpsElement && this.engine.gameLoop) {
                fpsElement.textContent = this.engine.gameLoop.getFPS() || 0;
            }
            
            if (entitiesElement) {
                entitiesElement.textContent = this.scene.entities.length;
            }
        }
    }
    
    updateCamera(deltaTime) {
        if (!this.camera) return;
        
        const speed = 5 * deltaTime;
        const transform = this.camera.transform;
        const position = transform.position;
        
        // Movement
        if (this.keys['w']) {
            transform.translate(0, 0, -speed);
        }
        if (this.keys['s']) {
            transform.translate(0, 0, speed);
        }
        if (this.keys['a']) {
            transform.translate(-speed, 0, 0);
        }
        if (this.keys['d']) {
            transform.translate(speed, 0, 0);
        }
        if (this.keys[' ']) {
            transform.translate(0, speed, 0);
        }
        if (this.keys['shift']) {
            transform.translate(0, -speed, 0);
        }
        
        // Mouse look
        if (this.mouse.locked) {
            const sensitivity = 0.002;
            this.camera.transform.rotateY(-this.mouse.x * sensitivity);
            this.mouse.x = 0;
            this.mouse.y = 0;
        }
    }
    
    setupUI() {
        // Create stats display
        const ui = document.createElement('div');
        ui.id = 'stats';
        ui.style.position = 'absolute';
        ui.style.top = '10px';
        ui.style.left = '10px';
        ui.style.color = 'white';
        ui.style.backgroundColor = 'rgba(0, 0, 0, 0.5)';
        ui.style.padding = '10px';
        ui.style.borderRadius = '5px';
        ui.style.fontFamily = 'Arial, sans-serif';
        ui.style.fontSize = '12px';
        
        ui.innerHTML = `
            <div>Draw Calls: <span id="drawCalls">0</span></div>
            <div>FPS: <span id="fps">0</span></div>
            <div>Entities: <span id="entities">${this.scene.entities.length}</span></div>
        `;
        
        document.body.appendChild(ui);
    }
}

// Start the example when the page loads
const game = new GameExample();

// Export for module usage
if (typeof window !== 'undefined') {
    window.GameExample = GameExample;
} else if (typeof module !== 'undefined' && module.exports) {
    module.exports = GameExample;
}
