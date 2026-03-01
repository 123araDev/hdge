// DAELoader.js - Collada (DAE) model loader
class DAELoader extends AssetLoader {
    constructor(gl) {
        super();
        this.gl = gl;
    }
    
    async load(url, options = {}) {
        try {
            // Load the XML content
            const xmlText = await this.loadFile(url, 'text');
            
            // Parse the XML
            const parser = new DOMParser();
            const doc = parser.parseFromString(xmlText, 'text/xml');
            
            // Check for parsing errors
            if (doc.getElementsByTagName('parsererror').length > 0) {
              throw new Error('Error parsing DAE file');
            }
            
            // Parse the Collada document
            return this.parseDocument(doc, url, options);
        } catch (error) {
            console.error('Error loading DAE:', error);
            throw error;
        }
    }
    
    parseDocument(doc, baseUrl, options) {
        // Create scene container
        const scene = new Entity('DAEScene');
        
        // Parse library_geometries
        const geometries = doc.getElementsByTagName('library_geometries');
        if (geometries.length > 0) {
            this.parseGeometries(geometries[0], scene, options);
        }
        
        // Parse library_visual_scenes
        const visualScenes = doc.getElementsByTagName('library_visual_scenes');
        if (visualScenes.length > 0) {
            this.parseVisualScenes(visualScenes[0], scene, options);
        }
        
        return scene;
    }
    
    parseGeometries(geometriesNode, scene, options) {
        const geometryNodes = geometriesNode.getElementsByTagName('geometry');
        
        for (let i = 0; i < geometryNodes.length; i++) {
            const geometryNode = geometryNodes[i];
            const meshNode = geometryNode.getElementsByTagName('mesh')[0];
            
            if (meshNode) {
                const meshEntity = this.parseMesh(meshNode, options);
                if (meshEntity) {
                    meshEntity.name = geometryNode.getAttribute('id') || `Geometry${i}`;
                    scene.addChild(meshEntity);
                }
            }
        }
    }
    
    parseMesh(meshNode, options) {
        const meshEntity = new Entity('DAEMesh');
        
        // Parse sources (vertices, normals, uvs)
        const sources = this.parseSources(meshNode);
        
        // Parse vertices
        const vertices = this.parseVertices(meshNode, sources);
        
        // Parse triangles/polygons
        const primitives = this.parsePrimitives(meshNode, sources);
        
        if (vertices && primitives) {
            // Create mesh component
            const mesh = new Mesh(this.gl, {
                vertices: vertices,
                indices: primitives.indices,
                attributeLayout: primitives.attributeLayout
            });
            
            // Create material
            const material = new BasicMaterial([0.8, 0.8, 0.8]);
            
            // Add mesh renderer component
            const meshRenderer = new MeshRenderer(mesh, material);
            meshEntity.addComponent(meshRenderer);
        }
        
        return meshEntity;
    }
    
    parseSources(meshNode) {
        const sources = {};
        const sourceNodes = meshNode.getElementsByTagName('source');
        
        for (let i = 0; i < sourceNodes.length; i++) {
            const sourceNode = sourceNodes[i];
            const id = sourceNode.getAttribute('id');
            
            // Parse float_array
            const floatArrayNode = sourceNode.getElementsByTagName('float_array')[0];
            if (floatArrayNode) {
                const dataArray = floatArrayNode.textContent.trim().split(/\s+/).map(parseFloat);
                sources[id] = dataArray;
            }
        }
        
        return sources;
    }
    
    parseVertices(meshNode, sources) {
        const verticesNode = meshNode.getElementsByTagName('vertices')[0];
        if (!verticesNode) return null;
        
        const vertices = [];
        const inputNodes = verticesNode.getElementsByTagName('input');
        
        // Find position input
        for (let i = 0; i < inputNodes.length; i++) {
            const inputNode = inputNodes[i];
            const semantic = inputNode.getAttribute('semantic');
            const sourceId = inputNode.getAttribute('source').substring(1); // Remove #
            
            if (semantic === 'POSITION' && sources[sourceId]) {
                // Convert flat array to vertex array
                const positions = sources[sourceId];
                for (let j = 0; j < positions.length; j += 3) {
                    vertices.push(
                        positions[j],
                        positions[j + 1],
                        positions[j + 2]
                    );
                }
                break;
            }
        }
        
        return vertices;
    }
    
    parsePrimitives(meshNode, sources) {
        // Parse triangles
        const trianglesNodes = meshNode.getElementsByTagName('triangles');
        if (trianglesNodes.length > 0) {
            return this.parseTriangles(trianglesNodes[0], sources);
        }
        
        // Parse polylist
        const polylistNodes = meshNode.getElementsByTagName('polylist');
        if (polylistNodes.length > 0) {
            return this.parsePolylist(polylistNodes[0], sources);
        }
        
        return null;
    }
    
    parseTriangles(trianglesNode, sources) {
        const indices = [];
        const attributeLayout = [
            { name: 'position', size: 3 }
        ];
        
        // Parse inputs
        const inputNodes = trianglesNode.getElementsByTagName('input');
        let positionOffset = 0;
        let normalOffset = -1;
        let uvOffset = -1;
        
        for (let i = 0; i < inputNodes.length; i++) {
            const inputNode = inputNodes[i];
            const semantic = inputNode.getAttribute('semantic');
            const offset = parseInt(inputNode.getAttribute('offset'));
            
            if (semantic === 'VERTEX') {
                positionOffset = offset;
            } else if (semantic === 'NORMAL') {
                normalOffset = offset;
                attributeLayout.push({ name: 'normal', size: 3 });
            } else if (semantic === 'TEXCOORD') {
                uvOffset = offset;
                attributeLayout.push({ name: 'uv', size: 2 });
            }
        }
        
        // Parse index data
        const pNode = trianglesNode.getElementsByTagName('p')[0];
        if (pNode) {
            const indexData = pNode.textContent.trim().split(/\s+/).map(parseInt);
            
            // Process indexed data based on stride
            const stride = 1 + (normalOffset >= 0 ? 1 : 0) + (uvOffset >= 0 ? 1 : 0);
            
            for (let i = 0; i < indexData.length; i += stride) {
                indices.push(indexData[i + positionOffset]);
                
                if (normalOffset >= 0) {
                    // Normals would be processed here
                }
                
                if (uvOffset >= 0) {
                    // UVs would be processed here
                }
            }
        }
        
        return { indices, attributeLayout };
    }
    
    parsePolylist(polylistNode, sources) {
        // Simplified polylist parsing
        // In a full implementation, this would handle polygon lists properly
        return this.parseTriangles(polylistNode, sources);
    }
    
    parseVisualScenes(visualScenesNode, scene, options) {
        // Parse scene hierarchy and transformations
        // This would connect geometries to their scene nodes with transforms
    }
}

// Export for use in modules
if (typeof window !== 'undefined') {
    window.DAELoader = DAELoader;
} else if (typeof module !== 'undefined' && module.exports) {
    module.exports = DAELoader;
}
