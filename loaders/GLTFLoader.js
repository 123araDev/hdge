// GLTFLoader.js - GLTF/GLB model loader
class GLTFLoader extends AssetLoader {
    constructor(gl) {
        super();
        this.gl = gl;
    }
    
    async load(url, options = {}) {
        try {
            // Determine if it's a GLB file
            const isBinary = url.endsWith('.glb');
            
            if (isBinary) {
                return await this.loadGLB(url, options);
            } else {
                return await this.loadGLTF(url, options);
            }
        } catch (error) {
            console.error('Error loading GLTF/GLB:', error);
            throw error;
        }
    }
    
    async loadGLTF(url, options) {
        // Load the JSON manifest
        const jsonUrl = url;
        const response = await fetch(jsonUrl);
        const json = await response.json();
        
        // Load external buffers if needed
        const basePath = url.substring(0, url.lastIndexOf('/') + 1);
        const buffers = await this.loadBuffers(json, basePath);
        
        // Parse the GLTF data
        return this.parseGLTF(json, buffers, options);
    }
    
    async loadGLB(url, options) {
        // Load binary data
        const response = await fetch(url);
        const buffer = await response.arrayBuffer();
        
        // Parse GLB structure
        const header = new Uint32Array(buffer, 0, 3);
        const version = header[1];
        const length = header[2];
        
        if (version !== 2) {
            throw new Error(`Unsupported GLB version: ${version}`);
        }
        
        // Parse chunks
        let offset = 12; // Header size
        let json = null;
        let binaryBuffer = null;
        
        while (offset < length) {
            const chunkHeader = new Uint32Array(buffer, offset, 2);
            const chunkLength = chunkHeader[0];
            const chunkType = chunkHeader[1];
            offset += 8; // Move past header
            
            const chunkData = buffer.slice(offset, offset + chunkLength);
            
            if (chunkType === 0x4E4F534A) { // JSON
                const decoder = new TextDecoder();
                json = JSON.parse(decoder.decode(chunkData));
            } else if (chunkType === 0x004E4942) { // BIN
                binaryBuffer = chunkData;
            }
            
            // Pad to 4-byte boundary
            offset += chunkLength + (4 - (chunkLength % 4)) % 4;
        }
        
        if (!json) {
            throw new Error('Invalid GLB file: missing JSON chunk');
        }
        
        const buffers = binaryBuffer ? [binaryBuffer] : [];
        return this.parseGLTF(json, buffers, options);
    }
    
    async loadBuffers(json, basePath) {
        const buffers = [];
        
        if (json.buffers) {
            for (const buffer of json.buffers) {
                if (buffer.uri) {
                    // External buffer
                    const bufferUrl = new URL(buffer.uri, basePath).href;
                    const response = await fetch(bufferUrl);
                    const arrayBuffer = await response.arrayBuffer();
                    buffers.push(arrayBuffer);
                } else {
                    // Embedded buffer (in GLB)
                    // This would be handled differently in practice
                    buffers.push(new ArrayBuffer(buffer.byteLength));
                }
            }
        }
        
        return buffers;
    }
    
    parseGLTF(json, buffers, options) {
        // Create scene container
        const scene = new Entity('GLTFScene');
        
        // Parse scenes
        if (json.scenes && json.scenes.length > 0) {
            const defaultScene = json.scenes[json.scene || 0];
            this.parseScene(json, defaultScene, buffers, scene, options);
        }
        
        return scene;
    }
    
    parseScene(json, sceneDef, buffers, sceneEntity, options) {
        if (sceneDef.nodes) {
            for (const nodeId of sceneDef.nodes) {
                const nodeEntity = this.parseNode(json, nodeId, buffers, options);
                if (nodeEntity) {
                    sceneEntity.addChild(nodeEntity);
                }
            }
        }
    }
    
    parseNode(json, nodeId, buffers, options) {
        const nodeDef = json.nodes[nodeId];
        const nodeEntity = new Entity(nodeDef.name || `Node${nodeId}`);
        
        // Parse transformation
        if (nodeDef.matrix) {
            // Matrix transformation
            const matrix = new Matrix4();
            matrix.elements.set(nodeDef.matrix);
            nodeEntity.transform.setFromMatrix(matrix);
        } else {
            // TRS transformation
            if (nodeDef.translation) {
                nodeEntity.transform.position.set(...nodeDef.translation);
            }
            
            if (nodeDef.rotation) {
                nodeEntity.transform.rotation.set(...nodeDef.rotation);
            }
            
            if (nodeDef.scale) {
                nodeEntity.transform.scale.set(...nodeDef.scale);
            }
        }
        
        // Parse mesh
        if (nodeDef.mesh !== undefined) {
            const meshEntity = this.parseMesh(json, nodeDef.mesh, buffers, options);
            if (meshEntity) {
                nodeEntity.addChild(meshEntity);
            }
        }
        
        // Parse children
        if (nodeDef.children) {
            for (const childId of nodeDef.children) {
                const childEntity = this.parseNode(json, childId, buffers, options);
                if (childEntity) {
                    nodeEntity.addChild(childEntity);
                }
            }
        }
        
        return nodeEntity;
    }
    
    parseMesh(json, meshId, buffers, options) {
        const meshDef = json.meshes[meshId];
        const meshEntity = new Entity(meshDef.name || `Mesh${meshId}`);
        
        // For simplicity, we'll just parse the first primitive
        // A full implementation would handle all primitives
        if (meshDef.primitives && meshDef.primitives.length > 0) {
            const primitive = meshDef.primitives[0];
            const meshComponent = this.parsePrimitive(json, primitive, buffers, options);
            
            if (meshComponent) {
                meshEntity.addComponent(meshComponent);
            }
        }
        
        return meshEntity;
    }
    
    parsePrimitive(json, primitive, buffers, options) {
        // Get attribute accessors
        const attributes = primitive.attributes;
        
        // Position data
        let positions = null;
        if (attributes.POSITION !== undefined) {
            positions = this.parseAccessor(json, attributes.POSITION, buffers);
        }
        
        // Normal data
        let normals = null;
        if (attributes.NORMAL !== undefined) {
            normals = this.parseAccessor(json, attributes.NORMAL, buffers);
        }
        
        // Texcoord data
        let uvs = null;
        if (attributes.TEXCOORD_0 !== undefined) {
            uvs = this.parseAccessor(json, attributes.TEXCOORD_0, buffers);
        }
        
        // Indices
        let indices = null;
        if (primitive.indices !== undefined) {
            indices = this.parseAccessor(json, primitive.indices, buffers);
        }
        
        // Create vertex data array
        const vertices = [];
        const vertexCount = positions.count;
        
        // Combine attribute data (simplified - assumes matching counts)
        for (let i = 0; i < vertexCount; i++) {
            // Position (3 floats)
            if (positions) {
                vertices.push(
                    positions.data[i * 3],
                    positions.data[i * 3 + 1],
                    positions.data[i * 3 + 2]
                );
            }
            
            // Normal (3 floats)
            if (normals) {
                vertices.push(
                    normals.data[i * 3],
                    normals.data[i * 3 + 1],
                    normals.data[i * 3 + 2]
                );
            } else {
                // Default normal
                vertices.push(0, 0, 1);
            }
            
            // UV (2 floats)
            if (uvs) {
                vertices.push(
                    uvs.data[i * 2],
                    uvs.data[i * 2 + 1]
                );
            } else {
                // Default UV
                vertices.push(0, 0);
            }
        }
        
        // Create mesh
        const mesh = new Mesh(this.gl, {
            vertices: vertices,
            indices: indices ? Array.from(indices.data) : [],
            attributeLayout: [
                { name: 'position', size: 3 },
                { name: 'normal', size: 3 },
                { name: 'uv', size: 2 }
            ]
        });
        
        // Create material
        let material = null;
        if (primitive.material !== undefined) {
            material = this.parseMaterial(json, primitive.material);
        } else {
            // Default material
            material = new BasicMaterial([0.8, 0.8, 0.8]);
        }
        
        // Create mesh renderer component
        const meshRenderer = new MeshRenderer(mesh, material);
        return meshRenderer;
    }
    
    parseAccessor(json, accessorId, buffers) {
        const accessorDef = json.accessors[accessorId];
        const bufferViewDef = json.bufferViews[accessorDef.bufferView];
        const buffer = buffers[bufferViewDef.buffer];
        
        // Get buffer view data
        const byteOffset = bufferViewDef.byteOffset || 0;
        const byteLength = bufferViewDef.byteLength;
        
        // Create typed array based on component type
        let dataArray = null;
        const arrayBuffer = buffer.slice(byteOffset, byteOffset + byteLength);
        
        switch (accessorDef.componentType) {
            case 5126: // FLOAT
                dataArray = new Float32Array(arrayBuffer);
                break;
            case 5123: // UNSIGNED_SHORT
                dataArray = new Uint16Array(arrayBuffer);
                break;
            case 5121: // UNSIGNED_BYTE
                dataArray = new Uint8Array(arrayBuffer);
                break;
            default:
                throw new Error(`Unsupported component type: ${accessorDef.componentType}`);
        }
        
        return {
            data: dataArray,
            count: accessorDef.count,
            type: accessorDef.type
        };
    }
    
    parseMaterial(json, materialId) {
        const materialDef = json.materials[materialId];
        
        // For now, create a simple PBR material
        // A full implementation would parse all material properties
        const material = new PBRMaterial();
        
        if (materialDef.pbrMetallicRoughness) {
            const pbr = materialDef.pbrMetallicRoughness;
            
            // Base color
            if (pbr.baseColorFactor) {
                material.setAlbedo(pbr.baseColorFactor.slice(0, 3));
            }
            
            // Metallic and roughness
            if (pbr.metallicFactor !== undefined) {
                material.setMetallic(pbr.metallicFactor);
            }
            
            if (pbr.roughnessFactor !== undefined) {
                material.setRoughness(pbr.roughnessFactor);
            }
        }
        
        return material;
    }
}

// Export for use in modules
if (typeof window !== 'undefined') {
    window.GLTFLoader = GLTFLoader;
} else if (typeof module !== 'undefined' && module.exports) {
    module.exports = GLTFLoader;
}
