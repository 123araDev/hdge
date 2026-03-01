// Entity.js - Highly optimized entity class
class Entity {
    constructor(name = '') {
        this.id = Entity.generateId();
        this.name = name;
        this.parent = null;
        this.children = [];
        this.components = new Map();
        this.transform = new Transform();
        
        // Entity flags
        this.active = true;
        this.visible = true;
        this.static = false; // For optimization purposes
        
        // Bounding volume for culling
        this.boundingBox = null;
        
        // Cache for world matrix
        this._worldMatrix = null;
        this._worldMatrixDirty = true;
    }
    
    static _idCounter = 0;
    static generateId() {
        return ++Entity._idCounter;
    }
    
    addChild(child) {
        if (child.parent) {
            child.parent.removeChild(child);
        }
        
        child.parent = this;
        this.children.push(child);
        child._worldMatrixDirty = true;
        return this;
    }
    
    removeChild(child) {
        const index = this.children.indexOf(child);
        if (index !== -1) {
            this.children.splice(index, 1);
            child.parent = null;
            child._worldMatrixDirty = true;
        }
        return this;
    }
    
    addComponent(component) {
        const componentName = component.constructor.name;
        this.components.set(componentName, component);
        component.entity = this;
        component.onAdded();
        return component;
    }
    
    removeComponent(component) {
        const componentName = component.constructor.name;
        if (this.components.has(componentName)) {
            component.onRemoved();
            this.components.delete(componentName);
            component.entity = null;
        }
        return this;
    }
    
    getComponent(type) {
        return this.components.get(typeof type === 'string' ? type : type.name) || null;
    }
    
    hasComponent(type) {
        return this.components.has(typeof type === 'string' ? type : type.name);
    }
    
    update(deltaTime) {
        if (!this.active) return this;
        
        // Update all components
        for (const [name, component] of this.components) {
            if (component.enabled !== false) {
                component.update(deltaTime);
            }
        }
        
        // Update children
        for (let i = 0, len = this.children.length; i < len; i++) {
            this.children[i].update(deltaTime);
        }
        
        return this;
    }
    
    // Set active state recursively
    setActive(active) {
        this.active = active;
        for (let i = 0, len = this.children.length; i < len; i++) {
            this.children[i].setActive(active);
        }
        return this;
    }
    
    // Set visibility recursively
    setVisible(visible) {
        this.visible = visible;
        for (let i = 0, len = this.children.length; i < len; i++) {
            this.children[i].setVisible(visible);
        }
        return this;
    }
    
    // Get world transform matrix with caching
    getWorldMatrix() {
        if (this._worldMatrixDirty) {
            if (!this._worldMatrix) {
                this._worldMatrix = new Matrix4();
            }
            
            if (this.parent) {
                const parentMatrix = this.parent.getWorldMatrix();
                const localMatrix = this.transform.getMatrix();
                this._worldMatrix.multiplyMatrices(parentMatrix, localMatrix);
            } else {
                this.transform.getMatrix(this._worldMatrix);
            }
            
            this._worldMatrixDirty = false;
        }
        
        return this._worldMatrix;
    }
    
    // Mark world matrix as dirty when transform changes
    invalidateWorldMatrix() {
        this._worldMatrixDirty = true;
        // Also invalidate children
        for (let i = 0, len = this.children.length; i < len; i++) {
            this.children[i].invalidateWorldMatrix();
        }
        return this;
    }
}

// Transform component for positioning, rotation, scaling
class Transform {
    constructor() {
        this.position = new Vector3();
        this.rotation = new Quaternion();
        this.scale = new Vector3(1, 1, 1);
        this._matrix = new Matrix4();
        this._dirty = true;
    }
    
    setFromMatrix(matrix) {
        matrix.extractPosition(this.position);
        this.rotation.setFromRotationMatrix(matrix);
        // Scale extraction would go here
        this._dirty = true;
        return this;
    }
    
    lookAt(target, up = Vector3.Y_AXIS) {
        // Implementation for orienting toward target
        this._dirty = true;
        return this;
    }
    
    getMatrix(matrix = new Matrix4()) {
        if (this._dirty) {
            // Position
            matrix.makeTranslation(this.position.x, this.position.y, this.position.z);
            
            // Rotation
            const rotMatrix = Matrix4.getTemp();
            // Simplified conversion from quaternion to matrix
            const x = this.rotation.x, y = this.rotation.y, z = this.rotation.z, w = this.rotation.w;
            
            const x2 = x + x, y2 = y + y, z2 = z + z;
            const xx = x * x2, xy = x * y2, xz = x * z2;
            const yy = y * y2, yz = y * z2, zz = z * z2;
            const wx = w * x2, wy = w * y2, wz = w * z2;
            
            const e = rotMatrix.elements;
            e[0] = 1 - (yy + zz);
            e[4] = xy - wz;
            e[8] = xz + wy;
            
            e[1] = xy + wz;
            e[5] = 1 - (xx + zz);
            e[9] = yz - wx;
            
            e[2] = xz - wy;
            e[6] = yz + wx;
            e[10] = 1 - (xx + yy);
            
            matrix.multiply(rotMatrix);
            Matrix4.releaseTemp(rotMatrix);
            
            // Scale
            const scaleMatrix = Matrix4.getTemp();
            scaleMatrix.makeScale(this.scale.x, this.scale.y, this.scale.z);
            matrix.multiply(scaleMatrix);
            Matrix4.releaseTemp(scaleMatrix);
            
            this._dirty = false;
        }
        
        return matrix.copy(this._matrix);
    }
    
    translate(x, y, z) {
        this.position.x += x;
        this.position.y += y;
        this.position.z += z;
        this._dirty = true;
        return this;
    }
    
    rotateX(angle) {
        const quat = Quaternion.getTemp();
        quat.setFromAxisAngle(Vector3.X_AXIS, angle);
        this.rotation.multiply(quat);
        Quaternion.releaseTemp(quat);
        this._dirty = true;
        return this;
    }
    
    rotateY(angle) {
        const quat = Quaternion.getTemp();
        quat.setFromAxisAngle(Vector3.Y_AXIS, angle);
        this.rotation.multiply(quat);
        Quaternion.releaseTemp(quat);
        this._dirty = true;
        return this;
    }
    
    rotateZ(angle) {
        const quat = Quaternion.getTemp();
        quat.setFromAxisAngle(Vector3.Z_AXIS, angle);
        this.rotation.multiply(quat);
        Quaternion.releaseTemp(quat);
        this._dirty = true;
        return this;
    }
    
    setScale(x, y, z) {
        this.scale.set(x, y, z);
        this._dirty = true;
        return this;
    }
    
    setPosition(x, y, z) {
        this.position.set(x, y, z);
        this._dirty = true;
        return this;
    }
}

// Export for use in modules
if (typeof window !== 'undefined') {
    window.Entity = Entity;
    window.Transform = Transform;
} else if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Entity, Transform };
}
