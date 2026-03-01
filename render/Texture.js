// Texture.js - Texture handling for WebGL
class Texture {
    constructor(gl, options = {}) {
        this.gl = gl;
        
        // Texture properties
        this.image = options.image || null;
        this.width = options.width || 0;
        this.height = options.height || 0;
        this.format = options.format || gl.RGBA;
        this.type = options.type || gl.UNSIGNED_BYTE;
        this.internalFormat = options.internalFormat || gl.RGBA;
        
        // Texture parameters
        this.wrapS = options.wrapS || gl.REPEAT;
        this.wrapT = options.wrapT || gl.REPEAT;
        this.minFilter = options.minFilter || gl.LINEAR_MIPMAP_LINEAR;
        this.magFilter = options.magFilter || gl.LINEAR;
        
        // WebGL texture object
        this.texture = null;
        
        // Texture unit for binding
        this.textureUnit = 0;
        
        // Mipmapping
        this.generateMipmaps = options.generateMipmaps !== false;
        
        // Initialize if image provided
        if (this.image) {
            this.initialize();
        }
    }
    
    initialize() {
        const gl = this.gl;
        
        // Create texture object
        this.texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, this.texture);
        
        // Set texture parameters
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, this.wrapS);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, this.wrapT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, this.minFilter);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, this.magFilter);
        
        // Upload image data if available
        if (this.image) {
            gl.texImage2D(gl.TEXTURE_2D, 0, this.internalFormat, this.format, this.type, this.image);
            
            // Generate mipmaps if requested
            if (this.generateMipmaps) {
                gl.generateMipmap(gl.TEXTURE_2D);
            }
        } else if (this.width > 0 && this.height > 0) {
            // Create empty texture
            gl.texImage2D(
                gl.TEXTURE_2D, 
                0, 
                this.internalFormat, 
                this.width, 
                this.height, 
                0, 
                this.format, 
                this.type, 
                null
            );
        }
        
        // Unbind texture
        gl.bindTexture(gl.TEXTURE_2D, null);
    }
    
    fromImage(image) {
        this.image = image;
        this.width = image.width;
        this.height = image.height;
        
        if (this.texture) {
            this.update();
        } else {
            this.initialize();
        }
        
        return this;
    }
    
    update() {
        if (!this.texture) return;
        
        const gl = this.gl;
        gl.bindTexture(gl.TEXTURE_2D, this.texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, this.internalFormat, this.format, this.type, this.image);
        
        if (this.generateMipmaps) {
            gl.generateMipmap(gl.TEXTURE_2D);
        }
        
        gl.bindTexture(gl.TEXTURE_2D, null);
    }
    
    bind(unit = 0) {
        if (!this.texture) return;
        
        this.textureUnit = unit;
        const gl = this.gl;
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, this.texture);
    }
    
    unbind() {
        const gl = this.gl;
        gl.activeTexture(gl.TEXTURE0 + this.textureUnit);
        gl.bindTexture(gl.TEXTURE_2D, null);
    }
    
    dispose() {
        if (this.texture) {
            this.gl.deleteTexture(this.texture);
            this.texture = null;
        }
    }
    
    // Static helper methods
    static async fromUrl(gl, url, options = {}) {
        return new Promise((resolve, reject) => {
            const image = new Image();
            image.onload = () => {
                const texture = new Texture(gl, options);
                texture.fromImage(image);
                resolve(texture);
            };
            image.onerror = reject;
            image.src = url;
        });
    }
    
    static fromData(gl, width, height, data, options = {}) {
        const texture = new Texture(gl, {
            width: width,
            height: height,
            ...options
        });
        
        // Initialize with data
        const glOpts = texture.gl;
        glOpts.bindTexture(glOpts.TEXTURE_2D, texture.texture);
        glOpts.texImage2D(
            glOpts.TEXTURE_2D,
            0,
            texture.internalFormat,
            width,
            height,
            0,
            texture.format,
            texture.type,
            data
        );
        
        if (texture.generateMipmaps) {
            glOpts.generateMipmap(glOpts.TEXTURE_2D);
        }
        
        glOpts.bindTexture(glOpts.TEXTURE_2D, null);
        
        return texture;
    }
}

// Cubemap texture
class CubeMapTexture extends Texture {
    constructor(gl, options = {}) {
        super(gl, options);
        this.images = options.images || {}; // {positive_x, negative_x, positive_y, negative_y, positive_z, negative_z}
    }
    
    initialize() {
        const gl = this.gl;
        
        this.texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_CUBE_MAP, this.texture);
        
        // Set cube map parameters
        gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, this.minFilter);
        gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, this.magFilter);
        
        // Load images for each face
        const faces = [
            { target: gl.TEXTURE_CUBE_MAP_POSITIVE_X, image: this.images.positive_x },
            { target: gl.TEXTURE_CUBE_MAP_NEGATIVE_X, image: this.images.negative_x },
            { target: gl.TEXTURE_CUBE_MAP_POSITIVE_Y, image: this.images.positive_y },
            { target: gl.TEXTURE_CUBE_MAP_NEGATIVE_Y, image: this.images.negative_y },
            { target: gl.TEXTURE_CUBE_MAP_POSITIVE_Z, image: this.images.positive_z },
            { target: gl.TEXTURE_CUBE_MAP_NEGATIVE_Z, image: this.images.negative_z }
        ];
        
        for (const face of faces) {
            if (face.image) {
                gl.texImage2D(face.target, 0, this.internalFormat, this.format, this.type, face.image);
            }
        }
        
        if (this.generateMipmaps) {
            gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
        }
        
        gl.bindTexture(gl.TEXTURE_CUBE_MAP, null);
    }
    
    bind(unit = 0) {
        if (!this.texture) return;
        
        this.textureUnit = unit;
        const gl = this.gl;
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_CUBE_MAP, this.texture);
    }
    
    unbind() {
        const gl = this.gl;
        gl.activeTexture(gl.TEXTURE0 + this.textureUnit);
        gl.bindTexture(gl.TEXTURE_CUBE_MAP, null);
    }
}

// Texture library for commonly used textures
class TextureLibrary {
    constructor() {
        this.textures = new Map();
    }
    
    add(name, texture) {
        this.textures.set(name, texture);
        return this;
    }
    
    get(name) {
        return this.textures.get(name);
    }
    
    remove(name) {
        const texture = this.textures.get(name);
        if (texture) {
            texture.dispose();
            return this.textures.delete(name);
        }
        return false;
    }
    
    // Predefined textures
    static createDefaultTextures(gl) {
        const library = new TextureLibrary();
        
        // White texture (useful for materials without textures)
        const whiteData = new Uint8Array([255, 255, 255, 255]);
        const whiteTexture = Texture.fromData(gl, 1, 1, whiteData, {
            minFilter: gl.NEAREST,
            magFilter: gl.NEAREST
        });
        library.add('white', whiteTexture);
        
        // Black texture
        const blackData = new Uint8Array([0, 0, 0, 255]);
        const blackTexture = Texture.fromData(gl, 1, 1, blackData, {
            minFilter: gl.NEAREST,
            magFilter: gl.NEAREST
        });
        library.add('black', blackTexture);
        
        // Normal map default (0.5, 0.5, 1.0)
        const normalData = new Uint8Array([128, 128, 255, 255]);
        const normalTexture = Texture.fromData(gl, 1, 1, normalData, {
            minFilter: gl.NEAREST,
            magFilter: gl.NEAREST
        });
        library.add('normal', normalTexture);
        
        return library;
    }
}

// Export for use in modules
if (typeof window !== 'undefined') {
    window.Texture = Texture;
    window.CubeMapTexture = CubeMapTexture;
    window.TextureLibrary = TextureLibrary;
} else if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Texture, CubeMapTexture, TextureLibrary };
}
