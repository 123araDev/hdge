// Quaternion.js - Highly optimized quaternion mathematics for 3D rotations
class Quaternion {
    constructor(x = 0, y = 0, z = 0, w = 1) {
        this.x = x;
        this.y = y;
        this.z = z;
        this.w = w;
    }

    // Static pool for temporary quaternions to avoid garbage collection
    static _pool = new Array(50);
    static _poolIndex = 0;
    
    // Pre-initialize pool for better performance
    static {
        for (let i = 0; i < 50; i++) {
            this._pool[i] = new Quaternion();
        }
    }

    static getTemp(x = 0, y = 0, z = 0, w = 1) {
        if (this._poolIndex >= 50) {
            this._poolIndex = 0; // Reset to beginning when pool is exhausted
        }
        const q = this._pool[this._poolIndex++];
        q.x = x;
        q.y = y;
        q.z = z;
        q.w = w;
        return q;
    }

    static releaseTemp(q) {
        // No-op since we're reusing a fixed pool
    }

    set(x, y, z, w) {
        this.x = x;
        this.y = y;
        this.z = z;
        this.w = w;
        return this;
    }

    clone() {
        return new Quaternion(this.x, this.y, this.z, this.w);
    }

    copy(q) {
        this.x = q.x;
        this.y = q.y;
        this.z = q.z;
        this.w = q.w;
        return this;
    }

    // Set from axis-angle representation
    setFromAxisAngle(axis, angle) {
        const halfAngle = angle * 0.5;
        const s = Math.sin(halfAngle);

        this.x = axis.x * s;
        this.y = axis.y * s;
        this.z = axis.z * s;
        this.w = Math.cos(halfAngle);

        return this;
    }

    // Set from Euler angles (XYZ order)
    setFromEuler(x, y, z) {
        const c1 = Math.cos(x * 0.5);
        const c2 = Math.cos(y * 0.5);
        const c3 = Math.cos(z * 0.5);

        const s1 = Math.sin(x * 0.5);
        const s2 = Math.sin(y * 0.5);
        const s3 = Math.sin(z * 0.5);

        this.x = s1 * c2 * c3 + c1 * s2 * s3;
        this.y = c1 * s2 * c3 - s1 * c2 * s3;
        this.z = c1 * c2 * s3 + s1 * s2 * c3;
        this.w = c1 * c2 * c3 - s1 * s2 * s3;

        return this.normalize();
    }

    // Set from rotation matrix
    setFromRotationMatrix(m) {
        const e = m.elements;
        const m11 = e[0], m12 = e[4], m13 = e[8];
        const m21 = e[1], m22 = e[5], m23 = e[9];
        const m31 = e[2], m32 = e[6], m33 = e[10];

        const trace = m11 + m22 + m33;

        if (trace > 0) {
            const s = 0.5 / Math.sqrt(trace + 1.0);

            this.w = 0.25 / s;
            this.x = (m32 - m23) * s;
            this.y = (m13 - m31) * s;
            this.z = (m21 - m12) * s;
        } else if (m11 > m22 && m11 > m33) {
            const s = 2.0 * Math.sqrt(1.0 + m11 - m22 - m33);

            this.w = (m32 - m23) / s;
            this.x = 0.25 * s;
            this.y = (m12 + m21) / s;
            this.z = (m13 + m31) / s;
        } else if (m22 > m33) {
            const s = 2.0 * Math.sqrt(1.0 + m22 - m11 - m33);

            this.w = (m13 - m31) / s;
            this.x = (m12 + m21) / s;
            this.y = 0.25 * s;
            this.z = (m23 + m32) / s;
        } else {
            const s = 2.0 * Math.sqrt(1.0 + m33 - m11 - m22);

            this.w = (m21 - m12) / s;
            this.x = (m13 + m31) / s;
            this.y = (m23 + m32) / s;
            this.z = 0.25 * s;
        }

        return this.normalize();
    }

    // Normalize the quaternion
    normalize() {
        let l = this.length();

        if (l === 0) {
            this.x = 0;
            this.y = 0;
            this.z = 0;
            this.w = 1;
        } else {
            l = 1 / l;
            this.x *= l;
            this.y *= l;
            this.z *= l;
            this.w *= l;
        }

        return this;
    }

    // Calculate length
    length() {
        return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z + this.w * this.w);
    }

    // Multiply with another quaternion
    multiply(q) {
        return this.multiplyQuaternions(this, q);
    }

    multiplyQuaternions(a, b) {
        const qax = a.x, qay = a.y, qaz = a.z, qaw = a.w;
        const qbx = b.x, qby = b.y, qbz = b.z, qbw = b.w;

        this.x = qax * qbw + qaw * qbx + qay * qbz - qaz * qby;
        this.y = qay * qbw + qaw * qby + qaz * qbx - qax * qbz;
        this.z = qaz * qbw + qaw * qbz + qax * qby - qay * qbx;
        this.w = qaw * qbw - qax * qbx - qay * qby - qaz * qbz;

        return this;
    }

    // Conjugate (inverse for unit quaternions)
    conjugate() {
        this.x *= -1;
        this.y *= -1;
        this.z *= -1;
        return this;
    }

    // Invert
    invert() {
        return this.conjugate().normalize();
    }

    // Spherical linear interpolation
    slerp(qb, t) {
        if (t === 0) return this;
        if (t === 1) return this.copy(qb);

        const x = this.x, y = this.y, z = this.z, w = this.w;

        let cosHalfTheta = w * qb.w + x * qb.x + y * qb.y + z * qb.z;

        if (cosHalfTheta < 0) {
            this.w = -qb.w;
            this.x = -qb.x;
            this.y = -qb.y;
            this.z = -qb.z;
            cosHalfTheta = -cosHalfTheta;
        } else {
            this.copy(qb);
        }

        if (cosHalfTheta >= 1.0) {
            this.w = w;
            this.x = x;
            this.y = y;
            this.z = z;
            return this;
        }

        const sqrSinHalfTheta = 1.0 - cosHalfTheta * cosHalfTheta;

        if (sqrSinHalfTheta <= Number.EPSILON) {
            const s = 1 - t;
            this.w = s * w + t * this.w;
            this.x = s * x + t * this.x;
            this.y = s * y + t * this.y;
            this.z = s * z + t * this.z;
            this.normalize();
            return this;
        }

        const sinHalfTheta = Math.sqrt(sqrSinHalfTheta);
        const halfTheta = Math.atan2(sinHalfTheta, cosHalfTheta);
        const ratioA = Math.sin((1 - t) * halfTheta) / sinHalfTheta;
        const ratioB = Math.sin(t * halfTheta) / sinHalfTheta;

        this.w = (w * ratioA + this.w * ratioB);
        this.x = (x * ratioA + this.x * ratioB);
        this.y = (y * ratioA + this.y * ratioB);
        this.z = (z * ratioA + this.z * ratioB);

        return this;
    }

    // Convert to Euler angles
    toEuler(vector) {
        const x = this.x, y = this.y, z = this.z, w = this.w;

        const xx = x * x;
        const yy = y * y;
        const zz = z * z;

        const xy = x * y;
        const zw = z * w;
        const zx = z * x;
        const yw = y * w;
        const yz = y * z;
        const xw = x * w;

        vector.x = Math.asin(2.0 * (yw - zx));
        vector.y = Math.atan2(2.0 * (xy + zw), 1.0 - 2.0 * (yy + zz));
        vector.z = Math.atan2(2.0 * (yz + xw), 1.0 - 2.0 * (xx + zz));

        return vector;
    }

    equals(q) {
        return (q.x === this.x) && (q.y === this.y) && (q.z === this.z) && (q.w === this.w);
    }
    
    // Identity quaternion constant for performance
    static IDENTITY = new Quaternion(0, 0, 0, 1);
}

// Export for use in modules
if (typeof window !== 'undefined') {
    window.Quaternion = Quaternion;
} else if (typeof module !== 'undefined' && module.exports) {
    module.exports = Quaternion;
}
