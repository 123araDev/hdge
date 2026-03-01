// Material.js - Material system for rendering
class Material {
    constructor(shader, properties = {}) {
        this.shader = shader;
        this.properties = Object.assign({
            color: [1.0, 1.0, 1.0],
            opacity: 1.0,
            visible: true
        }, properties);
        
        // Textures
        this.textures = new Map();
        
        // Rendering states
        this.blending = false;
        this.depthTest = true;
        this.depthWrite = true;
        this.side = Material.SIDE_FRONT; // FRONT, BACK, DOUBLE
    }
    
    static SIDE_FRONT = 0;
    static SIDE_BACK = 1;
    static SIDE_DOUBLE = 2;
    
    setProperty(name, value) {
        this.properties[name] = value;
        return this;
    }
    
    getProperty(name) {
        return this.properties[name];
    }
    
    setTexture(name, texture) {
        this.textures.set(name, texture);
        return this;
    }
    
    getTexture(name) {
        return this.textures.get(name);
    }
    
    clone() {
        const cloned = new Material(this.shader, {...this.properties});
        cloned.textures = new Map(this.textures);
        cloned.blending = this.blending;
        cloned.depthTest = this.depthTest;
        cloned.depthWrite = this.depthWrite;
        cloned.side = this.side;
        return cloned;
    }
}

// Basic material
class BasicMaterial extends Material {
    constructor(color = [1.0, 1.0, 1.0]) {
        super(BasicUnlitShader, {
            color: color,
            opacity: 1.0
        });
    }
}

// PBR material
class PBRMaterial extends Material {
    constructor(properties = {}) {
        super(PBRShader, Object.assign({
            albedo: [1.0, 1.0, 1.0],
            metallic: 0.0,
            roughness: 0.5,
            ao: 1.0
        }, properties));
    }
    
    setAlbedo(color) {
        this.properties.albedo = color;
        return this;
    }
    
    setMetallic(value) {
        this.properties.metallic = Math.max(0, Math.min(1, value));
        return this;
    }
    
    setRoughness(value) {
        this.properties.roughness = Math.max(0, Math.min(1, value));
        return this;
    }
}

// Material library for commonly used materials
class MaterialLibrary {
    constructor() {
        this.materials = new Map();
    }
    
    add(name, material) {
        this.materials.set(name, material);
        return this;
    }
    
    get(name) {
        return this.materials.get(name);
    }
    
    remove(name) {
        return this.materials.delete(name);
    }
    
    // Predefined materials
    static createDefaultMaterials() {
        const library = new MaterialLibrary();
        
        // Basic white material
        library.add('white', new BasicMaterial([1.0, 1.0, 1.0]));
        
        // Red material
        library.add('red', new BasicMaterial([1.0, 0.0, 0.0]));
        
        // Green material
        library.add('green', new BasicMaterial([0.0, 1.0, 0.0]));
        
        // Blue material
        library.add('blue', new BasicMaterial([0.0, 0.0, 1.0]));
        
        // PBR materials
        library.add('metal', new PBRMaterial({
            albedo: [0.9, 0.9, 0.9],
            metallic: 1.0,
            roughness: 0.1
        }));
        
        library.add('plastic', new PBRMaterial({
            albedo: [0.2, 0.8, 0.2],
            metallic: 0.0,
            roughness: 0.5
        }));
        
        return library;
    }
}

// Export for use in modules
if (typeof window !== 'undefined') {
    window.Material = Material;
    window.BasicMaterial = BasicMaterial;
    window.PBRMaterial = PBRMaterial;
    window.MaterialLibrary = MaterialLibrary;
} else if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Material, BasicMaterial, PBRMaterial, MaterialLibrary };
}
