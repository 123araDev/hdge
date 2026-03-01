// Vector3.js - Highly optimized 3D vector mathematics
class Vector3 {
    constructor(x = 0, y = 0, z = 0) {
        this.x = x;
        this.y = y;
        this.z = z;
    }

    // Static pool for temporary vectors to avoid garbage collection
    static _pool = new Array(50);
    static _poolIndex = 0;
    
    // Pre-initialize pool for better performance
    static {
        for (let i = 0; i < 50; i++) {
            this._pool[i] = new Vector3();
        }
    }

    static getTemp(x = 0, y = 0, z = 0) {
        if (this._poolIndex >= 50) {
            this._poolIndex = 0; // Reset to beginning when pool is exhausted
        }
        const vec = this._pool[this._poolIndex++];
        vec.x = x;
        vec.y = y;
        vec.z = z;
        return vec;
    }

    static releaseTemp(vec) {
        // No-op since we're reusing a fixed pool
    }

    set(x, y, z) {
        this.x = x;
        this.y = y;
        this.z = z;
        return this;
    }

    clone() {
        return new Vector3(this.x, this.y, this.z);
    }

    copy(v) {
        this.x = v.x;
        this.y = v.y;
        this.z = v.z;
        return this;
    }

    add(v) {
        this.x += v.x;
        this.y += v.y;
        this.z += v.z;
        return this;
    }

    addVectors(a, b) {
        this.x = a.x + b.x;
        this.y = a.y + b.y;
        this.z = a.z + b.z;
        return this;
    }

    subtract(v) {
        this.x -= v.x;
        this.y -= v.y;
        this.z -= v.z;
        return this;
    }

    subVectors(a, b) {
        this.x = a.x - b.x;
        this.y = a.y - b.y;
        this.z = a.z - b.z;
        return this;
    }

    multiplyScalar(s) {
        this.x *= s;
        this.y *= s;
        this.z *= s;
        return this;
    }

    divideScalar(s) {
        const inv = 1 / s;
        this.x *= inv;
        this.y *= inv;
        this.z *= inv;
        return this;
    }

    length() {
        return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
    }

    lengthSq() {
        return this.x * this.x + this.y * this.y + this.z * this.z;
    }

    normalize() {
        const len = this.length();
        if (len > 0) {
            return this.divideScalar(len);
        }
        return this;
    }

    dot(v) {
        return this.x * v.x + this.y * v.y + this.z * v.z;
    }

    cross(v) {
        const x = this.x, y = this.y, z = this.z;
        this.x = y * v.z - z * v.y;
        this.y = z * v.x - x * v.z;
        this.z = x * v.y - y * v.x;
        return this;
    }

    crossVectors(a, b) {
        const ax = a.x, ay = a.y, az = a.z;
        const bx = b.x, by = b.y, bz = b.z;

        this.x = ay * bz - az * by;
        this.y = az * bx - ax * bz;
        this.z = ax * by - ay * bx;
        return this;
    }

    distanceTo(v) {
        return Math.sqrt(this.distanceToSquared(v));
    }

    distanceToSquared(v) {
        const dx = this.x - v.x;
        const dy = this.y - v.y;
        const dz = this.z - v.z;
        return dx * dx + dy * dy + dz * dz;
    }

    applyMatrix4(m) {
        const x = this.x, y = this.y, z = this.z;
        const e = m.elements;

        const w = 1.0 / (e[3] * x + e[7] * y + e[11] * z + e[15]);

        this.x = (e[0] * x + e[4] * y + e[8] * z + e[12]) * w;
        this.y = (e[1] * x + e[5] * y + e[9] * z + e[13]) * w;
        this.z = (e[2] * x + e[6] * y + e[10] * z + e[14]) * w;

        return this;
    }

    equals(v) {
        return (v.x === this.x) && (v.y === this.y) && (v.z === this.z);
    }

    toArray(array, offset = 0) {
        array[offset] = this.x;
        array[offset + 1] = this.y;
        array[offset + 2] = this.z;
        return array;
    }
    
    // Zero vector constant for performance
    static ZERO = new Vector3(0, 0, 0);
    
    // One vector constant for performance
    static ONE = new Vector3(1, 1, 1);
    
    // Axis constants for performance
    static X_AXIS = new Vector3(1, 0, 0);
    static Y_AXIS = new Vector3(0, 1, 0);
    static Z_AXIS = new Vector3(0, 0, 1);
}

// Export for use in modules
if (typeof window !== 'undefined') {
    window.Vector3 = Vector3;
} else if (typeof module !== 'undefined' && module.exports) {
    module.exports = Vector3;
}
