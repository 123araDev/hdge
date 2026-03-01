// Component.js - Base component class and common components
class Component {
    constructor() {
        this.entity = null;
        this.enabled = true;
    }
    
    onAdded() {
        // Called when component is added to entity
    }
    
    onRemoved() {
        // Called when component is removed from entity
    }
    
    update(deltaTime) {
        // Override in subclasses
    }
}

// Camera component
class CameraComponent extends Component {
    constructor(fov = 75, aspect = 1, near = 0.1, far = 1000) {
        super();
        this.fov = fov;
        this.aspect = aspect;
        this.near = near;
        this.far = far;
        this.projectionMatrix = new Matrix4();
        this.viewMatrix = new Matrix4();
        this.updateProjectionMatrix();
    }
    
    updateProjectionMatrix() {
        this.projectionMatrix.makePerspective(this.fov, this.aspect, this.near, this.far);
    }
    
    updateViewMatrix() {
        if (this.entity && this.entity.transform) {
            const worldMatrix = this.entity.getWorldMatrix();
            this.viewMatrix.copy(worldMatrix).invert();
        }
    }
    
    update(deltaTime) {
        this.updateViewMatrix();
    }
    
    resize(width, height) {
        this.aspect = width / height;
        this.updateProjectionMatrix();
    }
}

// Mesh renderer component
class MeshRenderer extends Component {
    constructor(mesh = null, material = null) {
        super();
        this.mesh = mesh;
        this.material = material;
        this.castShadow = true;
        this.receiveShadow = true;
    }
    
    update(deltaTime) {
        // Mesh renderer doesn't need per-frame updates
    }
}

// Script component for custom behavior
class ScriptComponent extends Component {
    constructor(scriptFunction) {
        super();
        this.scriptFunction = scriptFunction;
    }
    
    update(deltaTime) {
        if (this.scriptFunction && typeof this.scriptFunction === 'function') {
            this.scriptFunction(this.entity, deltaTime);
        }
    }
}

// Animation component
class AnimationComponent extends Component {
    constructor() {
        super();
        this.clips = [];
        this.currentClip = null;
        this.isPlaying = false;
        this.time = 0;
    }
    
    addClip(name, keyframes) {
        this.clips[name] = {
            name: name,
            keyframes: keyframes,
            duration: keyframes[keyframes.length - 1].time
        };
    }
    
    play(clipName) {
        if (this.clips[clipName]) {
            this.currentClip = this.clips[clipName];
            this.isPlaying = true;
            this.time = 0;
        }
    }
    
    stop() {
        this.isPlaying = false;
        this.currentClip = null;
    }
    
    update(deltaTime) {
        if (!this.isPlaying || !this.currentClip) return;
        
        this.time += deltaTime;
        
        // Loop animation
        if (this.time > this.currentClip.duration) {
            this.time = this.time % this.currentClip.duration;
        }
        
        // Apply animation
        this.applyAnimation();
    }
    
    applyAnimation() {
        // Implementation depends on specific animation data
    }
}

// Export for use in modules
if (typeof window !== 'undefined') {
    window.Component = Component;
    window.CameraComponent = CameraComponent;
    window.MeshRenderer = MeshRenderer;
    window.ScriptComponent = ScriptComponent;
    window.AnimationComponent = AnimationComponent;
} else if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        Component,
        CameraComponent,
        MeshRenderer,
        ScriptComponent,
        AnimationComponent
    };
}
