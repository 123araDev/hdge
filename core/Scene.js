// Scene.js - Scene management class
class Scene {
    constructor() {
        this.entities = [];
        this.root = new Entity('Root');
        this.mainCamera = null;
        this.lights = [];
        
        // Spatial partitioning for optimization
        this.spatialGrid = null;
        this.gridSize = 32;
        
        // Scene graph
        this.sceneGraph = new Map(); // Maps entity IDs to entities
        
        // Default camera
        this.setupDefaultCamera();
    }
    
    setupDefaultCamera() {
        const camera = new Entity('MainCamera');
        camera.addComponent(new CameraComponent());
        this.addEntity(camera);
        this.setMainCamera(camera);
    }
    
    addEntity(entity) {
        if (!entity.parent) {
            this.root.addChild(entity);
        }
        this.entities.push(entity);
        this.sceneGraph.set(entity.id, entity);
        
        // Add to spatial grid if available
        if (this.spatialGrid && entity.transform) {
            this.spatialGrid.insert(entity);
        }
    }
    
    removeEntity(entity) {
        const index = this.entities.indexOf(entity);
        if (index !== -1) {
            this.entities.splice(index, 1);
            this.sceneGraph.delete(entity.id);
            
            // Remove from parent
            if (entity.parent) {
                entity.parent.removeChild(entity);
            }
            
            // Remove from spatial grid if available
            if (this.spatialGrid) {
                this.spatialGrid.remove(entity);
            }
        }
    }
    
    findEntityById(id) {
        return this.sceneGraph.get(id) || null;
    }
    
    findEntitiesByName(name) {
        return this.entities.filter(entity => entity.name === name);
    }
    
    traverse(callback) {
        // Traverse the scene graph
        const traverseNode = (node) => {
            callback(node);
            for (const child of node.children) {
                traverseNode(child);
            }
        };
        
        traverseNode(this.root);
    }
    
    update(deltaTime) {
        // Update spatial grid
        if (this.spatialGrid) {
            this.spatialGrid.update();
        }
        
        // Update all entities
        this.traverse(entity => {
            entity.update(deltaTime);
        });
    }
    
    setMainCamera(cameraEntity) {
        this.mainCamera = cameraEntity;
    }
    
    addLight(light) {
        this.lights.push(light);
    }
    
    removeLight(light) {
        const index = this.lights.indexOf(light);
        if (index !== -1) {
            this.lights.splice(index, 1);
        }
    }
    
    // Setup spatial partitioning for performance
    setupSpatialGrid(cellSize = 32) {
        this.gridSize = cellSize;
        this.spatialGrid = {
            cells: new Map(),
            cellSize: cellSize,
            
            insert: (entity) => {
                // Implementation in later steps
            },
            
            remove: (entity) => {
                // Implementation in later steps
            },
            
            update: () => {
                // Implementation in later steps
            },
            
            query: (bounds) => {
                // Implementation in later steps
                return [];
            }
        };
    }
}

// Export for use in modules
if (typeof window !== 'undefined') {
    window.Scene = Scene;
} else if (typeof module !== 'undefined' && module.exports) {
    module.exports = Scene;
}
