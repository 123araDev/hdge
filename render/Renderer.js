// Renderer.js - Highly optimized WebGL renderer implementation
class Renderer {
    constructor(gl) {
        this.gl = gl;
        
        // Rendering settings
        this.clearColor = [0.1, 0.1, 0.1, 1.0];
        this.clearDepth = 1.0;
        this.clearStencil = 0;
        
        // Viewport settings
        this.viewport = { x: 0, y: 0, width: gl.drawingBufferWidth, height: gl.drawingBufferHeight };
        
        // State management for minimizing WebGL calls
        this.currentState = {
            program: null,
            texture: null,
            blend: false,
            depthTest: false,
            cullFace: false
        };
        
        // Performance counters
        this.stats = {
            drawCalls: 0,
            instances: 0,
            triangles: 0
        };
        
        // Shader cache
        this.shaders = new Map();
        
        // Initialize WebGL settings
        this.initGL();
    }
    
    initGL() {
        const gl = this.gl;
        
        // Set clear color
        gl.clearColor(...this.clearColor);
        gl.clearDepth(this.clearDepth);
        gl.clearStencil(this.clearStencil);
        
        // Enable depth testing
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LEQUAL);
        this.currentState.depthTest = true;
        
        // Enable culling
        gl.enable(gl.CULL_FACE);
        gl.cullFace(gl.BACK);
        this.currentState.cullFace = true;
        
        // Enable blending
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        this.currentState.blend = true;
        
        console.log('WebGL initialized with renderer version:', gl.getParameter(gl.VERSION));
    }
    
    setSize(width, height) {
        this.viewport.width = width;
        this.viewport.height = height;
        this.gl.viewport(0, 0, width, height);
    }
    
    setClearColor(r, g, b, a = 1.0) {
        this.clearColor = [r, g, b, a];
        this.gl.clearColor(r, g, b, a);
    }
    
    clear(color = true, depth = true, stencil = false) {
        let flags = 0;
        if (color) flags |= this.gl.COLOR_BUFFER_BIT;
        if (depth) flags |= this.gl.DEPTH_BUFFER_BIT;
        if (stencil) flags |= this.gl.STENCIL_BUFFER_BIT;
        this.gl.clear(flags);
    }
    
    render(scene) {
        const gl = this.gl;
        
        // Reset counters
        this.stats.drawCalls = 0;
        this.stats.instances = 0;
        this.stats.triangles = 0;
        
        // Clear the screen
        this.clear(true, true, false);
        
        // Get main camera
        const camera = scene.mainCamera;
        if (!camera) {
            console.warn('No camera found in scene');
            return;
        }
        
        // Update camera matrices
        const cameraComponent = camera.getComponent(CameraComponent);
        if (cameraComponent) {
            cameraComponent.updateViewMatrix();
        }
        
        // Render all entities with mesh renderers
        this.renderSceneGraph(scene.root, cameraComponent);
    }
    
    renderSceneGraph(node, cameraComponent) {
        // Render entity if it has a mesh renderer
        const meshRenderer = node.getComponent(MeshRenderer);
        if (meshRenderer && meshRenderer.mesh && meshRenderer.material && node.visible) {
            this.renderMesh(meshRenderer.mesh, meshRenderer.material, node, cameraComponent);
        }
        
        // Render children
        for (let i = 0, len = node.children.length; i < len; i++) {
            this.renderSceneGraph(node.children[i], cameraComponent);
        }
    }
    
    renderMesh(mesh, material, entity, cameraComponent) {
        // Early exit if no mesh or material
        if (!mesh || !material || !entity) return;
        
        const gl = this.gl;
        
        // Bind shader program if different from current
        const program = material.shader.getProgram(gl);
        if (!program) return;
        
        if (this.currentState.program !== program) {
            gl.useProgram(program);
            this.currentState.program = program;
        }
        
        // Set uniforms
        this.setShaderUniforms(material.shader, entity, cameraComponent);
        
        // Bind vertex attributes
        this.bindMeshAttributes(mesh, material.shader);
        
        // Draw the mesh
        if (mesh.indexBuffer) {
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.indexBuffer);
            gl.drawElements(mesh.drawMode, mesh.indexCount, gl.UNSIGNED_SHORT, 0);
            this.stats.triangles += mesh.indexCount / 3;
        } else {
            gl.drawArrays(mesh.drawMode, 0, mesh.vertexCount);
            this.stats.triangles += mesh.vertexCount / 3;
        }
        
        this.stats.drawCalls++;
    }
    
    bindMeshAttributes(mesh, shader) {
        const gl = this.gl;
        
        // Bind vertex buffer
        gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vertexBuffer);
        
        // Enable and set vertex attributes
        for (let i = 0, len = shader.attributes.length; i < len; i++) {
            const attribute = shader.attributes[i];
            const location = shader.getAttributeLocation(gl, attribute.name);
            if (location !== -1 && mesh.attributeOffsets[attribute.name] !== undefined) {
                gl.enableVertexAttribArray(location);
                gl.vertexAttribPointer(
                    location,
                    attribute.size,
                    gl.FLOAT,
                    false,
                    mesh.stride,
                    mesh.attributeOffsets[attribute.name]
                );
            }
        }
    }
    
    setShaderUniforms(shader, entity, cameraComponent) {
        const gl = this.gl;
        const program = shader.getProgram(gl);
        
        // Set common uniforms
        if (cameraComponent) {
            shader.setUniformMatrix4(gl, program, 'uProjectionMatrix', cameraComponent.projectionMatrix);
            shader.setUniformMatrix4(gl, program, 'uViewMatrix', cameraComponent.viewMatrix);
        }
        
        // Set model matrix
        if (entity) {
            const worldMatrix = entity.getWorldMatrix();
            shader.setUniformMatrix4(gl, program, 'uModelMatrix', worldMatrix);
            Matrix4.releaseTemp(worldMatrix);
        }
        
        // Set any additional material uniforms
        // This would be extended based on material properties
    }
    
    // Stats for debugging
    getStats() {
        return { ...this.stats };
    }
}

// Simple frustum class for culling
class Frustum {
    constructor() {
        this.planes = [
            new Plane(), // left
            new Plane(), // right
            new Plane(), // bottom
            new Plane(), // top
            new Plane(), // near
            new Plane()  // far
        ];
    }
    
    setFromMatrix(matrix) {
        const me = matrix.elements;
        const planes = this.planes;
        
        planes[0].setComponents(
            me[3] + me[0], me[7] + me[4], me[11] + me[8], me[15] + me[12]
        ).normalize();
        
        planes[1].setComponents(
            me[3] - me[0], me[7] - me[4], me[11] - me[8], me[15] - me[12]
        ).normalize();
        
        planes[2].setComponents(
            me[3] + me[1], me[7] + me[5], me[11] + me[9], me[15] + me[13]
        ).normalize();
        
        planes[3].setComponents(
            me[3] - me[1], me[7] - me[5], me[11] - me[9], me[15] - me[13]
        ).normalize();
        
        planes[4].setComponents(
            me[3] + me[2], me[7] + me[6], me[11] + me[10], me[15] + me[14]
        ).normalize();
        
        planes[5].setComponents(
            me[3] - me[2], me[7] - me[6], me[11] - me[10], me[15] - me[14]
        ).normalize();
    }
    
    intersectsBox(box) {
        // Simplified box-frustum intersection test
        // Actual implementation would be more complex
        return true;
    }
}

// Simple plane class for frustum
class Plane {
    constructor(x = 0, y = 0, z = 0, w = 0) {
        this.normal = new Vector3(x, y, z);
        this.constant = w;
    }
    
    setComponents(x, y, z, w) {
        this.normal.set(x, y, z);
        this.constant = w;
        return this;
    }
    
    normalize() {
        const normalLen = this.normal.length();
        if (normalLen > 0) {
            const invLen = 1.0 / normalLen;
            this.normal.multiplyScalar(invLen);
            this.constant *= invLen;
        }
        return this;
    }
}

// Export for use in modules
if (typeof window !== 'undefined') {
    window.Renderer = Renderer;
    window.Frustum = Frustum;
    window.Plane = Plane;
} else if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Renderer, Frustum, Plane };
}
