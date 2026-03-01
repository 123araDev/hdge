// AssetManager.js - Asset loading and management
class AssetManager {
    constructor(gl) {
        this.gl = gl;
        this.assets = new Map();          // Loaded assets by id
        this.loaders = new Map();         // Asset loaders by file extension
        this.loadingQueue = [];           // Assets waiting to be loaded
        this.loadingPromises = new Map(); // Pending promises
        this.cache = new Map();           // Cached assets
        
        // Register default loaders
        this.registerDefaultLoaders();
    }
    
    registerLoader(extension, loaderClass) {
        this.loaders.set(extension.toLowerCase(), loaderClass);
    }
    
    registerDefaultLoaders() {
        // Register built-in loaders
        if (typeof GLTFLoader !== 'undefined') {
            this.loaders.set('.gltf', GLTFLoader);
            this.loaders.set('.glb', GLTFLoader);
        }
        
        if (typeof DAELoader !== 'undefined') {
            this.loaders.set('.dae', DAELoader);
        }
        
        if (typeof OBJLoader !== 'undefined') {
            this.loaders.set('.obj', OBJLoader);
        }
        
        // Register basic loaders
        this.loaders.set('.png', TextureLoader);
        this.loaders.set('.jpg', TextureLoader);
        this.loaders.set('.jpeg', TextureLoader);
        this.loaders.set('.json', JSONLoader);
        this.loaders.set('.txt', TextLoader);
    }
    
    async load(id, url, options = {}) {
        // Return cached asset if available
        if (this.cache.has(url)) {
            const cached = this.cache.get(url);
            this.assets.set(id, cached);
            return cached;
        }
        
        // Return existing promise if already loading
        if (this.loadingPromises.has(url)) {
            return this.loadingPromises.get(url);
        }
        
        // Determine loader based on file extension
        const extension = url.substring(url.lastIndexOf('.')).toLowerCase();
        const LoaderClass = this.loaders.get(extension);
        
        if (!LoaderClass) {
            throw new Error(`No loader registered for extension: ${extension}`);
        }
        
        // Create loader instance and load asset
        const loader = new LoaderClass(this.gl);
        const loadPromise = loader.load(url, options)
            .then(asset => {
                // Cache the asset
                this.assets.set(id, asset);
                this.cache.set(url, asset);
                this.loadingPromises.delete(url);
                return asset;
            })
            .catch(error => {
                this.loadingPromises.delete(url);
                throw error;
            });
        
        // Store promise for future requests
        this.loadingPromises.set(url, loadPromise);
        return loadPromise;
    }
    
    get(id) {
        return this.assets.get(id);
    }
    
    has(id) {
        return this.assets.has(id);
    }
    
    remove(id) {
        const asset = this.assets.get(id);
        if (asset) {
            // Dispose of asset if it has dispose method
            if (typeof asset.dispose === 'function') {
                asset.dispose();
            }
            return this.assets.delete(id);
        }
        return false;
    }
    
    // Preload multiple assets
    async preload(assets) {
        const promises = assets.map(({ id, url, options }) => 
            this.load(id, url, options)
        );
        return Promise.all(promises);
    }
    
    // Clear all assets
    clear() {
        // Dispose of all assets that support it
        for (const [id, asset] of this.assets) {
            if (typeof asset.dispose === 'function') {
                asset.dispose();
            }
        }
        
        this.assets.clear();
        this.cache.clear();
        this.loadingPromises.clear();
    }
    
    // Get loading progress (0-1)
    getProgress() {
        const total = this.loadingQueue.length + this.loadingPromises.size;
        if (total === 0) return 1;
        
        const pending = this.loadingPromises.size;
        return 1 - (pending / total);
    }
}

// Base asset loader class
class AssetLoader {
    constructor(gl) {
        this.gl = gl;
        this.crossOrigin = 'anonymous';
    }
    
    async load(url, options = {}) {
        // Override in subclasses
        throw new Error('load method not implemented');
    }
    
    async loadFile(url, responseType = 'arraybuffer') {
        return new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.open('GET', url, true);
            xhr.responseType = responseType;
            xhr.crossOrigin = this.crossOrigin;
            
            xhr.onload = () => {
                if (xhr.status === 200) {
                    resolve(xhr.response);
                } else {
                    reject(new Error(`Failed to load ${url}: ${xhr.status} ${xhr.statusText}`));
                }
            };
            
            xhr.onerror = () => {
                reject(new Error(`Network error while loading ${url}`));
            };
            
            xhr.send();
        });
    }
}

// Texture loader
class TextureLoader extends AssetLoader {
    constructor(gl) {
        super(gl);
    }
    
    async load(url, options = {}) {
        return Texture.fromUrl(this.gl, url, options);
    }
}

// JSON loader
class JSONLoader extends AssetLoader {
    constructor(gl) {
        super(gl);
    }
    
    async load(url) {
        const response = await this.loadFile(url, 'json');
        return response;
    }
}

// Text loader
class TextLoader extends AssetLoader {
    constructor(gl) {
        super(gl);
    }
    
    async load(url) {
        const response = await this.loadFile(url, 'text');
        return response;
    }
}

// Export for use in modules
if (typeof window !== 'undefined') {
    window.AssetManager = AssetManager;
    window.AssetLoader = AssetLoader;
    window.TextureLoader = TextureLoader;
    window.JSONLoader = JSONLoader;
    window.TextLoader = TextLoader;
} else if (typeof module !== 'undefined' && module.exports) {
    module.exports = { AssetManager, AssetLoader, TextureLoader, JSONLoader, TextLoader };
}
