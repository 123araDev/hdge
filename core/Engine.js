// Engine.js - Main engine class
class Engine {
    constructor(canvas) {
        this.canvas = canvas;
        this.gl = null;
        
        // Engine systems
        this.renderer = null;
        this.scene = null;
        this.assetManager = null;
        this.gameLoop = null;
        
        // State
        this.isRunning = false;
        this.isPaused = false;
        
        // Initialize the engine
        this.init();
    }
    
    init() {
        try {
            // Get WebGL2 context
            this.gl = this.canvas.getContext('webgl2');
            
            if (!this.gl) {
                throw new Error('WebGL2 not supported');
            }
            
            // Initialize systems
            this.renderer = new Renderer(this.gl);
            this.scene = new Scene();
            this.assetManager = new AssetManager(this.gl);
            
            // Initialize game loop
            this.gameLoop = new GameLoop()
                .setUpdateCallback((deltaTime) => this.update(deltaTime))
                .setRenderCallback(() => this.render());
            
            console.log('Engine initialized successfully');
        } catch (error) {
            console.error('Failed to initialize engine:', error);
            throw error;
        }
    }
    
    // Start the engine loop
    start() {
        if (this.isRunning) return;
        
        this.isRunning = true;
        this.gameLoop.start();
    }
    
    // Stop the engine loop
    stop() {
        this.isRunning = false;
        if (this.gameLoop) {
            this.gameLoop.stop();
        }
    }
    
    // Pause the engine
    pause() {
        this.isPaused = !this.isPaused;
        if (this.gameLoop) {
            this.gameLoop.pause();
        }
    }
    
    // Update all systems
    update(deltaTime) {
        // Update scene
        this.scene.update(deltaTime);
        
        // Update components
        this.scene.traverse(entity => {
            if (entity.componentSystem) {
                entity.componentSystem.update(deltaTime);
            }
        });
    }
    
    // Render the scene
    render() {
        this.renderer.render(this.scene);
    }
    
    // Resize the engine viewport
    resize(width, height) {
        this.canvas.width = width;
        this.canvas.height = height;
        this.renderer.setSize(width, height);
    }
}

// Export for use in modules
if (typeof window !== 'undefined') {
    window.Engine = Engine;
} else if (typeof module !== 'undefined' && module.exports) {
    module.exports = Engine;
}
