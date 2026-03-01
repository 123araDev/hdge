// OBJLoader.js - Wavefront OBJ model loader
class OBJLoader extends AssetLoader {
    constructor(gl) {
        super();
        this.gl = gl;
    }
    
    async load(url, options = {}) {
        try {
            // Load the text content
            const objText = await this.loadFile(url, 'text');
            
            // Parse the OBJ content
            return this.parse(objText, url, options);
        } catch (error) {
            console.error('Error loading OBJ:', error);
            throw error;
        }
    }
    
    parse(objText, baseUrl, options) {
        // Create scene container
        const scene = new Entity('OBJScene');
        
        // Parse the OBJ data
        const modelData = this.parseOBJ(objText);
        
        // Create mesh from parsed data
        if (modelData.vertices.length > 0) {
            const meshEntity = new Entity('OBJMesh');
            
            // Create mesh component
            const mesh = new Mesh(this.gl, {
                vertices: modelData.vertices,
                indices: modelData.indices,
                attributeLayout: [
                    { name: 'position', size: 3 },
                    { name: 'normal', size: 3 },
                    { name: 'uv', size: 2 }
                ]
            });
            
            // Create material
            const material = new BasicMaterial([0.8, 0.8, 0.8]);
            
            // Add mesh renderer component
            const meshRenderer = new MeshRenderer(mesh, material);
            meshEntity.addComponent(meshRenderer);
            
            scene.addChild(meshEntity);
        }
        
        return scene;
    }
    
    parseOBJ(data) {
        const lines = data.split('\n');
        
        // Data arrays
        const vertices = [];
        const normals = [];
        const uvs = [];
        
        // Final vertex data
        const finalVertices = [];
        const finalIndices = [];
        
        // Parse lines
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            
            if (line.length === 0 || line.startsWith('#')) {
                continue;
            }
            
            const parts = line.split(/\s+/);
            const type = parts[0];
            
            switch (type) {
                case 'v': // Vertex position
                    vertices.push(
                        parseFloat(parts[1]),
                        parseFloat(parts[2]),
                        parseFloat(parts[3])
                    );
                    break;
                    
                case 'vn': // Vertex normal
                    normals.push(
                        parseFloat(parts[1]),
                        parseFloat(parts[2]),
                        parseFloat(parts[3])
                    );
                    break;
                    
                case 'vt': // Texture coordinate
                    uvs.push(
                        parseFloat(parts[1]),
                        parseFloat(parts[2])
                    );
                    break;
                    
                case 'f': // Face
                    // Parse face indices
                    const faceIndices = [];
                    
                    for (let j = 1; j < parts.length; j++) {
                        const indices = parts[j].split('/');
                        const vertexIndex = parseInt(indices[0]) - 1; // OBJ indices are 1-based
                        
                        let normalIndex = -1;
                        if (indices[2]) {
                            normalIndex = parseInt(indices[2]) - 1;
                        }
                        
                        let uvIndex = -1;
                        if (indices[1]) {
                            uvIndex = parseInt(indices[1]) - 1;
                        }
                        
                        faceIndices.push({
                            vertex: vertexIndex,
                            normal: normalIndex,
                            uv: uvIndex
                        });
                    }
                    
                    // Triangulate if necessary (for polygons with more than 3 vertices)
                    for (let j = 1; j < faceIndices.length - 1; j++) {
                        const triIndices = [faceIndices[0], faceIndices[j], faceIndices[j + 1]];
                        
                        for (const indexData of triIndices) {
                            // Get vertex position
                            const vx = vertices[indexData.vertex * 3];
                            const vy = vertices[indexData.vertex * 3 + 1];
                            const vz = vertices[indexData.vertex * 3 + 2];
                            
                            // Get normal (or default)
                            let nx = 0, ny = 0, nz = 1;
                            if (indexData.normal >= 0 && normals[indexData.normal * 3] !== undefined) {
                                nx = normals[indexData.normal * 3];
                                ny = normals[indexData.normal * 3 + 1];
                                nz = normals[indexData.normal * 3 + 2];
                            }
                            
                            // Get UV (or default)
                            let ux = 0, uy = 0;
                            if (indexData.uv >= 0 && uvs[indexData.uv * 2] !== undefined) {
                                ux = uvs[indexData.uv * 2];
                                uy = uvs[indexData.uv * 2 + 1];
                            }
                            
                            // Add vertex data
                            finalVertices.push(vx, vy, vz, nx, ny, nz, ux, uy);
                            finalIndices.push(finalIndices.length);
                        }
                    }
                    break;
            }
        }
        
        return {
            vertices: finalVertices,
            indices: finalIndices
        };
    }
    
    // Load accompanying MTL material file
    async loadMTL(baseUrl, mtlFilename) {
        try {
            const mtlUrl = new URL(mtlFilename, baseUrl).href;
            const mtlText = await this.loadFile(mtlUrl, 'text');
            return this.parseMTL(mtlText);
        } catch (error) {
            console.warn('Could not load MTL file:', error);
            return null;
        }
    }
    
    parseMTL(mtlText) {
        const lines = mtlText.split('\n');
        const materials = {};
        let currentMaterial = null;
        
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            
            if (line.length === 0 || line.startsWith('#')) {
                continue;
            }
            
            const parts = line.split(/\s+/);
            const type = parts[0];
            
            switch (type) {
                case 'newmtl':
                    currentMaterial = parts[1];
                    materials[currentMaterial] = {
                        name: currentMaterial,
                        Ka: [0, 0, 0], // Ambient
                        Kd: [0.8, 0.8, 0.8], // Diffuse
                        Ks: [0, 0, 0], // Specular
                       Ns: 0, // Specular exponent
                        d: 1, // Dissolve (opacity)
                        map_Kd: null // Diffuse map
                    };
                    break;
                    
                case 'Ka':
                    if (currentMaterial) {
                        materials[currentMaterial].Ka = [
                            parseFloat(parts[1]),
                            parseFloat(parts[2]),
                            parseFloat(parts[3])
                        ];
                    }
                    break;
                    
                case 'Kd':
                    if (currentMaterial) {
                        materials[currentMaterial].Kd = [
                            parseFloat(parts[1]),
                            parseFloat(parts[2]),
                            parseFloat(parts[3])
                        ];
                    }
                    break;
                    
                case 'Ks':
                    if (currentMaterial) {
                        materials[currentMaterial].Ks = [
                            parseFloat(parts[1]),
                            parseFloat(parts[2]),
                            parseFloat(parts[3])
                        ];
                    }
                    break;
                    
                case 'Ns':
                    if (currentMaterial) {
                        materials[currentMaterial].Ns = parseFloat(parts[1]);
                    }
                    break;
                    
                case 'd':
                    if (currentMaterial) {
                        materials[currentMaterial].d = parseFloat(parts[1]);
                    }
                    break;
                    
                case 'map_Kd':
                    if (currentMaterial) {
                        materials[currentMaterial].map_Kd = parts[1];
                    }
                    break;
            }
        }
        
        return materials;
    }
}

// Export for use in modules
if (typeof window !== 'undefined') {
    window.OBJLoader = OBJLoader;
} else if (typeof module !== 'undefined' && module.exports) {
    module.exports = OBJLoader;
}
