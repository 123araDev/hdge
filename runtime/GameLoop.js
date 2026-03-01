// GameLoop.js - Ultra-high-performance game loop implementation
class GameLoop {
    constructor() {
        this.running = false;
        this.paused = false;
        this.lastTime = 0;
        this.accumulator = 0;
        
        // Time management
        this.deltaTime = 0;
        this.fixedDeltaTime = 1/60; // 60 FPS fixed update
        this.maxFrameTime = 1/10; // Maximum frame time (10 FPS minimum)
        
        // Frame counting
        this.frameCount = 0;
        this.lastFpsUpdate = 0;
        this.fps = 0;
        
        // Callback functions
        this.updateCallback = null;
        this.renderCallback = null;
        this.frameRate = 0;
        
        // Performance monitoring
        this.performance = {
            updateDuration: 0,
            renderDuration: 0,
            frameDuration: 0
        };
        
        // Binding for requestAnimationFrame
        this.boundLoop = this.loop.bind(this);
    }
    
    setUpdateCallback(callback) {
        this.updateCallback = callback;
        return this;
    }
    
    setRenderCallback(callback) {
        this.renderCallback = callback;
        return this;
    }
    
    setFrameRate(fps) {
        this.frameRate = fps;
        return this;
    }
    
    setFixedDeltaTime(seconds) {
        this.fixedDeltaTime = seconds;
        return this;
    }
    
    start() {
        if (this.running) return this;
        
        this.running = true;
        this.lastTime = performance.now() * 0.001; // Convert to seconds
        this.lastFpsUpdate = this.lastTime;
        
        requestAnimationFrame(this.boundLoop);
        return this;
    }
    
    stop() {
        this.running = false;
        return this;
    }
    
    pause() {
        this.paused = !this.paused;
        return this;
    }
    
    loop(currentTimeMs) {
        if (!this.running) return;
        
        const currentTime = currentTimeMs * 0.001; // Convert to seconds
        let frameTime = currentTime - this.lastTime;
        
        // Prevent spiral of death
        if (frameTime > this.maxFrameTime) {
            frameTime = this.maxFrameTime;
        }
        
        this.lastTime = currentTime;
        this.accumulator += frameTime;
        
        // Update FPS counter
        this.frameCount++;
        if (currentTime - this.lastFpsUpdate >= 1.0) {
            this.fps = this.frameCount;
            this.frameCount = 0;
            this.lastFpsUpdate = currentTime;
        }
        
        // Fixed timestep updates
        while (this.accumulator >= this.fixedDeltaTime && !this.paused) {
            const updateStart = performance.now();
            
            if (this.updateCallback) {
                this.updateCallback(this.fixedDeltaTime);
            }
            
            this.performance.updateDuration = performance.now() - updateStart;
            this.accumulator -= this.fixedDeltaTime;
        }
        
        // Render (interpolated)
        const renderStart = performance.now();
        
        if (this.renderCallback) {
            // Pass interpolation factor for smooth rendering between fixed updates
            const alpha = this.accumulator / this.fixedDeltaTime;
            this.renderCallback(alpha);
        }
        
        this.performance.renderDuration = performance.now() - renderStart;
        this.performance.frameDuration = frameTime * 1000; // Convert to ms
        
        // Continue the loop
        requestAnimationFrame(this.boundLoop);
    }
    
    getFPS() {
        return this.fps;
    }
    
    getDeltaTime() {
        return this.deltaTime;
    }
    
    getPerformance() {
        return { ...this.performance };
    }
}

// ECS System for component management - optimized version
class ComponentSystem {
    constructor() {
        this.components = new Map(); // Map of component arrays by type
        this.entities = new Map();   // Map of entity ids to component types
    }
    
    registerComponent(type, factory = null) {
        if (!this.components.has(type)) {
            this.components.set(type, []);
        }
        return this;
    }
    
    addComponent(entity, component) {
        const type = component.constructor.name;
        
        // Ensure component type is registered
        if (!this.components.has(type)) {
            this.registerComponent(type);
        }
        
        // Add to components array
        const components = this.components.get(type);
        components[components.length] = component; // Faster than push in hot paths
        
        // Track entity-component relationship
        if (!this.entities.has(entity.id)) {
            this.entities.set(entity.id, new Set());
        }
        this.entities.get(entity.id).add(type);
        
        // Initialize component
        component.entity = entity;
        if (component.onAdded) {
            component.onAdded();
        }
        
        return this;
    }
    
    removeComponent(entity, component) {
        const type = component.constructor.name;
        
        if (this.components.has(type)) {
            const components = this.components.get(type);
            const index = components.indexOf(component);
            if (index !== -1) {
                // Remove component efficiently
                components[index] = components[components.length - 1];
                components.length--;
                
                // Clean up entity tracking
                if (this.entities.has(entity.id)) {
                    this.entities.get(entity.id).delete(type);
                }
                
                // Cleanup component
                component.entity = null;
                if (component.onRemoved) {
                    component.onRemoved();
                }
            }
        }
        
        return this;
    }
    
    getComponents(type) {
        return this.components.get(typeof type === 'string' ? type : type.name) || [];
    }
    
    getEntityComponents(entity) {
        const types = this.entities.get(entity.id);
        if (!types) return [];
        
        const components = [];
        let count = 0;
        
        for (const type of types) {
            const typeComponents = this.components.get(type);
            for (let i = 0, len = typeComponents.length; i < len; i++) {
                const component = typeComponents[i];
                if (component.entity === entity) {
                    components[count++] = component;
                }
            }
        }
        return components;
    }
    
    update(deltaTime) {
        // Update all components
        for (const [type, components] of this.components) {
            for (let i = 0, len = components.length; i < len; i++) {
                const component = components[i];
                if (component.enabled !== false && component.update) {
                    component.update(deltaTime);
                }
            }
        }
    }
    
    // Clean up when entity is destroyed
    destroyEntity(entity) {
        const types = this.entities.get(entity.id);
        if (!types) return;
        
        // Remove all components for this entity
        for (const type of types) {
            const components = this.components.get(type);
            for (let i = components.length - 1; i >= 0; i--) {
                if (components[i].entity === entity) {
                    const component = components[i];
                    
                    // Remove component efficiently
                    components[i] = components[components.length - 1];
                    components.length--;
                    
                    // Cleanup
                    component.entity = null;
                    if (component.onRemoved) {
                        component.onRemoved();
                    }
                }
            }
        }
        
        // Remove entity tracking
        this.entities.delete(entity.id);
    }
}

// Export for use in modules
if (typeof window !== 'undefined') {
    window.GameLoop = GameLoop;
    window.ComponentSystem = ComponentSystem;
} else if (typeof module !== 'undefined' && module.exports) {
    module.exports = { GameLoop, ComponentSystem };
}
