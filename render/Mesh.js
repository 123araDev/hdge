// Mesh.js - Highly optimized mesh geometry representation
class Mesh {
    constructor(gl, options = {}) {
        this.gl = gl;
        
        // Geometry data
        this.vertices = options.vertices || null;      // Flattened array of vertex data
        this.indices = options.indices || null;        // Flattened array of indices
        
        // Buffers
        this.vertexBuffer = null;
        this.indexBuffer = null;
        
        // Counts
        this.vertexCount = 0;
        this.indexCount = 0;
        
        // Drawing
        this.drawMode = options.drawMode || (gl ? gl.TRIANGLES : 0);
        this.stride = 0;
        this.attributeOffsets = {};
        
        // Bounding box
        this.boundingBox = null;
        
        // Instancing
        this.instanced = false;
        this.instanceCount = 0;
        this.instanceBuffer = null;
        
        // Attribute layout optimization
        this.attributeLayout = options.attributeLayout || []; 
        
        // Initialize if data provided
        if (this.vertices && gl) {
            this.initialize(options);
        }
    }
    
    initialize(options = {}) {
        // Calculate stride and offsets
        this.stride = 0;
        this.attributeOffsets = {};
        
        for (let i = 0, len = this.attributeLayout.length; i < len; i++) {
            const attr = this.attributeLayout[i];
            this.attributeOffsets[attr.name] = this.stride;
            this.stride += attr.size * 4; // 4 bytes per float
        }
        
        // Calculate counts
        this.vertexCount = this.vertices.length / (this.stride / 4);
        this.indexCount = this.indices ? this.indices.length : 0;
        
        // Create buffers
        this.createBuffers();
        
        // Calculate bounding box
        this.calculateBoundingBox();
    }
    
    createBuffers() {
        if (!this.gl) return;
        
        const gl = this.gl;
        
        // Create and populate vertex buffer
        this.vertexBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.vertices), gl.STATIC_DRAW);
        
        // Create and populate index buffer if indices exist
        if (this.indices && this.indices.length > 0) {
            this.indexBuffer = gl.createBuffer();
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer);
            gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(this.indices), gl.STATIC_DRAW);
        }
        
        // Create instance buffer if instanced
        if (this.instanced) {
            this.instanceBuffer = gl.createBuffer();
        }
    }
    
    calculateBoundingBox() {
        if (!this.vertices || this.vertices.length === 0) return;
        
        let minX = Infinity, minY = Infinity, minZ = Infinity;
        let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
        
        // Find position attribute offset
        const positionOffset = this.attributeOffsets['position'] || this.attributeOffsets['aPosition'] || 0;
        
        // Iterate through vertices to find bounds
        for (let i = 0, len = this.vertices.length; i < len; i += this.stride / 4) {
            const idx = i + positionOffset / 4;
            const x = this.vertices[idx];
            const y = this.vertices[idx + 1];
            const z = this.vertices[idx + 2];
            
            minX = Math.min(minX, x);
            minY = Math.min(minY, y);
            minZ = Math.min(minZ, z);
            
            maxX = Math.max(maxX, x);
            maxY = Math.max(maxY, y);
            maxZ = Math.max(maxZ, z);
        }
        
        this.boundingBox = {
            min: new Vector3(minX, minY, minZ),
            max: new Vector3(maxX, maxY, maxZ)
        };
    }
    
    updateVertexData(vertices, indices = null) {
        if (!this.gl) return;
        
        const gl = this.gl;
        
        this.vertices = vertices;
        if (indices) this.indices = indices;
        
        // Update buffers
        gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.vertices), gl.DYNAMIC_DRAW);
        
        if (this.indexBuffer && this.indices && this.indices.length > 0) {
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer);
            gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(this.indices), gl.DYNAMIC_DRAW);
        }
        
        // Recalculate counts and bounding box
        this.vertexCount = this.vertices.length / (this.stride / 4);
        this.indexCount = this.indices ? this.indices.length : 0;
        this.calculateBoundingBox();
    }
    
    setInstanceData(instanceData) {
        if (!this.instanced || !this.gl) return;
        
        const gl = this.gl;
        
        gl.bindBuffer(gl.ARRAY_BUFFER, this.instanceBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(instanceData), gl.STATIC_DRAW);
        this.instanceCount = instanceData.length / 16; // Assuming 4x4 matrices
    }
    
    dispose() {
        if (!this.gl) return;
        
        const gl = this.gl;
        
        if (this.vertexBuffer) {
            gl.deleteBuffer(this.vertexBuffer);
            this.vertexBuffer = null;
        }
        
        if (this.indexBuffer) {
            gl.deleteBuffer(this.indexBuffer);
            this.indexBuffer = null;
        }
        
        if (this.instanceBuffer) {
            gl.deleteBuffer(this.instanceBuffer);
            this.instanceBuffer = null;
        }
    }
}

// Primitive mesh generators optimized for performance
class PrimitiveGenerator {
    static createPlane(width = 1, height = 1, widthSegments = 1, heightSegments = 1) {
        const vertices = [];
        const indices = [];
        
        const widthHalf = width * 0.5;
        const heightHalf = height * 0.5;
        
        const gridX = widthSegments;
        const gridY = heightSegments;
        
        const gridX1 = gridX + 1;
        const gridY1 = gridY + 1;
        
        const segmentWidth = width / gridX;
        const segmentHeight = height / gridY;
        
        // Generate vertices
        for (let iy = 0; iy < gridY1; iy++) {
            const y = iy * segmentHeight - heightHalf;
            
            for (let ix = 0; ix < gridX1; ix++) {
                const x = ix * segmentWidth - widthHalf;
                
                // Position
                vertices.push(x, -y, 0);
                
                // Normal
                vertices.push(0, 0, 1);
                
                // UV
                vertices.push(ix / gridX, 1 - (iy / gridY));
            }
        }
        
        // Generate indices
        for (let iy = 0; iy < gridY; iy++) {
            for (let ix = 0; ix < gridX; ix++) {
                const a = ix + gridX1 * iy;
                const b = ix + gridX1 * (iy + 1);
                const c = (ix + 1) + gridX1 * (iy + 1);
                const d = (ix + 1) + gridX1 * iy;
                
                indices.push(a, b, d);
                indices.push(b, c, d);
            }
        }
        
        return new Mesh(null, {
            vertices: vertices,
            indices: indices,
            attributeLayout: [
                { name: 'position', size: 3 },
                { name: 'normal', size: 3 },
                { name: 'uv', size: 2 }
            ]
        });
    }
    
    static createBox(width = 1, height = 1, depth = 1) {
        // Pre-computed box data for maximum performance
        const w = width * 0.5;
        const h = height * 0.5;
        const d = depth * 0.5;
        
        // Optimized vertex data (position + normal + uv)
        const vertices = [
            // Front face
            -w, -h,  d,  0,  0,  1,  0, 0,
             w, -h,  d,  0,  0,  1,  1, 0,
             w,  h,  d,  0,  0,  1,  1, 1,
            -w,  h,  d,  0,  0,  1,  0, 1,
            
            // Back face
            -w, -h, -d,  0,  0, -1,  1, 0,
            -w,  h, -d,  0,  0, -1,  1, 1,
             w,  h, -d,  0,  0, -1,  0, 1,
             w, -h, -d,  0,  0, -1,  0, 0,
            
            // Top face
            -w,  h, -d,  0,  1,  0,  0, 0,
            -w,  h,  d,  0,  1,  0,  0, 1,
             w,  h,  d,  0,  1,  0,  1, 1,
             w,  h, -d,  0,  1,  0,  1, 0,
            
            // Bottom face
            -w, -h, -d,  0, -1,  0,  1, 1,
             w, -h, -d,  0, -1,  0,  0, 1,
             w, -h,  d,  0, -1,  0,  0, 0,
            -w, -h,  d,  0, -1,  0,  1, 0,
            
            // Right face
             w, -h, -d,  1,  0,  0,  1, 0,
             w,  h, -d,  1,  0,  0,  1, 1,
             w,  h,  d,  1,  0,  0,  0, 1,
             w, -h,  d,  1,  0,  0,  0, 0,
            
            // Left face
            -w, -h, -d, -1,  0,  0,  0, 0,
            -w, -h,  d, -1,  0,  0,  1, 0,
            -w,  h,  d, -1,  0,  0,  1, 1,
            -w,  h, -d, -1,  0,  0,  0, 1
        ];
        
        const indices = [
            0, 1, 2, 0, 2, 3,    // front
            4, 5, 6, 4, 6, 7,    // back
            8, 9, 10, 8, 10, 11, // top
            12, 13, 14, 12, 14, 15, // bottom
            16, 17, 18, 16, 18, 19, // right
            20, 21, 22, 20, 22, 23  // left
        ];
        
        return new Mesh(null, {
            vertices: vertices,
            indices: indices,
            attributeLayout: [
                { name: 'position', size: 3 },
                { name: 'normal', size: 3 },
                { name: 'uv', size: 2 }
            ]
        });
    }
    
    static createSphere(radius = 1, widthSegments = 16, heightSegments = 12) {
        const vertices = [];
        const indices = [];
        
        // Generate vertices, normals and uvs
        for (let y = 0; y <= heightSegments; y++) {
            const v = y / heightSegments;
            const theta = v * Math.PI;
            
            for (let x = 0; x <= widthSegments; x++) {
                const u = x / widthSegments;
                const phi = u * Math.PI * 2;
                
                // Spherical coordinates
                const sinTheta = Math.sin(theta);
                const cosTheta = Math.cos(theta);
                const sinPhi = Math.sin(phi);
                const cosPhi = Math.cos(phi);
                
                const xCoord = radius * sinTheta * cosPhi;
                const yCoord = radius * cosTheta;
                const zCoord = radius * sinTheta * sinPhi;
                
                // Position
                vertices.push(xCoord, yCoord, zCoord);
                
                // Normal (normalized position)
                const normLength = 1.0 / Math.sqrt(xCoord*xCoord + yCoord*yCoord + zCoord*zCoord);
                vertices.push(xCoord * normLength, yCoord * normLength, zCoord * normLength);
                
                // UV
                vertices.push(u, 1 - v);
            }
        }
        
        // Generate indices
        for (let y = 0; y < heightSegments; y++) {
            for (let x = 0; x < widthSegments; x++) {
                const a = x + (widthSegments + 1) * y;
                const b = x + (widthSegments + 1) * (y + 1);
                const c = (x + 1) + (widthSegments + 1) * (y + 1);
                const d = (x + 1) + (widthSegments + 1) * y;
                
                indices.push(a, b, d);
                indices.push(b, c, d);
            }
        }
        
        return new Mesh(null, {
            vertices: vertices,
            indices: indices,
            attributeLayout: [
                { name: 'position', size: 3 },
                { name: 'normal', size: 3 },
                { name: 'uv', size: 2 }
            ]
        });
    }
}

// Export for use in modules
if (typeof window !== 'undefined') {
    window.Mesh = Mesh;
    window.PrimitiveGenerator = PrimitiveGenerator;
} else if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Mesh, PrimitiveGenerator };
}
