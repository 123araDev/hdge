// Matrix4.js - Highly optimized 4x4 matrix mathematics
class Matrix4 {
    constructor() {
        // Column-major order (same as WebGL)
        this.elements = new Float32Array(16);
        this.identity();
    }

    // Static pool for temporary matrices to avoid garbage collection
    static _pool = new Array(30);
    static _poolIndex = 0;
    
    // Pre-initialize pool for better performance
    static {
        for (let i = 0; i < 30; i++) {
            this._pool[i] = new Matrix4();
        }
    }

    static getTemp() {
        if (this._poolIndex >= 30) {
            this._poolIndex = 0; // Reset to beginning when pool is exhausted
        }
        const mat = this._pool[this._poolIndex++];
        return mat.identity();
    }

    static releaseTemp(mat) {
        // No-op since we're reusing a fixed pool
    }

    identity() {
        const e = this.elements;
        e[0] = 1; e[4] = 0; e[8] = 0; e[12] = 0;
        e[1] = 0; e[5] = 1; e[9] = 0; e[13] = 0;
        e[2] = 0; e[6] = 0; e[10] = 1; e[14] = 0;
        e[3] = 0; e[7] = 0; e[11] = 0; e[15] = 1;
        return this;
    }

    clone() {
        return new Matrix4().copy(this);
    }

    copy(m) {
        const te = this.elements;
        const me = m.elements;

        te[0] = me[0]; te[4] = me[4]; te[8] = me[8]; te[12] = me[12];
        te[1] = me[1]; te[5] = me[5]; te[9] = me[9]; te[13] = me[13];
        te[2] = me[2]; te[6] = me[6]; te[10] = me[10]; te[14] = me[14];
        te[3] = me[3]; te[7] = me[7]; te[11] = me[11]; te[15] = me[15];

        return this;
    }

    // Multiply this matrix by another matrix
    multiply(m) {
        return this.multiplyMatrices(this, m);
    }

    multiplyMatrices(a, b) {
        const ae = a.elements;
        const be = b.elements;
        const te = this.elements;

        const a11 = ae[0], a12 = ae[4], a13 = ae[8], a14 = ae[12];
        const a21 = ae[1], a22 = ae[5], a23 = ae[9], a24 = ae[13];
        const a31 = ae[2], a32 = ae[6], a33 = ae[10], a34 = ae[14];
        const a41 = ae[3], a42 = ae[7], a43 = ae[11], a44 = ae[15];

        const b11 = be[0], b12 = be[4], b13 = be[8], b14 = be[12];
        const b21 = be[1], b22 = be[5], b23 = be[9], b24 = be[13];
        const b31 = be[2], b32 = be[6], b33 = be[10], b34 = be[14];
        const b41 = be[3], b42 = be[7], b43 = be[11], b44 = be[15];

        te[0] = a11 * b11 + a12 * b21 + a13 * b31 + a14 * b41;
        te[4] = a11 * b12 + a12 * b22 + a13 * b32 + a14 * b42;
        te[8] = a11 * b13 + a12 * b23 + a13 * b33 + a14 * b43;
        te[12] = a11 * b14 + a12 * b24 + a13 * b34 + a14 * b44;

        te[1] = a21 * b11 + a22 * b21 + a23 * b31 + a24 * b41;
        te[5] = a21 * b12 + a22 * b22 + a23 * b32 + a24 * b42;
        te[9] = a21 * b13 + a22 * b23 + a23 * b33 + a24 * b43;
        te[13] = a21 * b14 + a22 * b24 + a23 * b34 + a24 * b44;

        te[2] = a31 * b11 + a32 * b21 + a33 * b31 + a34 * b41;
        te[6] = a31 * b12 + a32 * b22 + a33 * b32 + a34 * b42;
        te[10] = a31 * b13 + a32 * b23 + a33 * b33 + a34 * b43;
        te[14] = a31 * b14 + a32 * b24 + a33 * b34 + a34 * b44;

        te[3] = a41 * b11 + a42 * b21 + a43 * b31 + a44 * b41;
        te[7] = a41 * b12 + a42 * b22 + a43 * b32 + a44 * b42;
        te[11] = a41 * b13 + a42 * b23 + a43 * b33 + a44 * b43;
        te[15] = a41 * b14 + a42 * b24 + a43 * b34 + a44 * b44;

        return this;
    }

    // Set to scale matrix
    makeScale(x, y, z) {
        this.identity();
        this.elements[0] = x;
        this.elements[5] = y;
        this.elements[10] = z;
        return this;
    }

    // Set to translation matrix
    makeTranslation(x, y, z) {
        this.identity();
        this.elements[12] = x;
        this.elements[13] = y;
        this.elements[14] = z;
        return this;
    }

    // Set to rotation matrix around X axis
    makeRotationX(theta) {
        const c = Math.cos(theta);
        const s = Math.sin(theta);

        this.identity();
        this.elements[5] = c;
        this.elements[9] = -s;
        this.elements[6] = s;
        this.elements[10] = c;

        return this;
    }

    // Set to rotation matrix around Y axis
    makeRotationY(theta) {
        const c = Math.cos(theta);
        const s = Math.sin(theta);

        this.identity();
        this.elements[0] = c;
        this.elements[8] = s;
        this.elements[2] = -s;
        this.elements[10] = c;

        return this;
    }

    // Set to rotation matrix around Z axis
    makeRotationZ(theta) {
        const c = Math.cos(theta);
        const s = Math.sin(theta);

        this.identity();
        this.elements[0] = c;
        this.elements[4] = -s;
        this.elements[1] = s;
        this.elements[5] = c;

        return this;
    }

    // Set to perspective projection matrix
    makePerspective(fov, aspect, near, far) {
        const e = this.elements;
        const ymax = near * Math.tan(fov * Math.PI / 360);
        const ymin = -ymax;
        const xmin = ymin * aspect;
        const xmax = ymax * aspect;

        return this.makeFrustum(xmin, xmax, ymin, ymax, near, far);
    }

    // Set to frustum projection matrix
    makeFrustum(left, right, bottom, top, near, far) {
        const e = this.elements;
        const lr = 1 / (right - left);
        const bt = 1 / (top - bottom);
        const nf = 1 / (near - far);
        
        const n2 = 2 * near;
        const rl = (right + left) * lr;
        const tb = (top + bottom) * bt;
        const fn = (far + near) * nf;

        e[0] = n2 * lr; e[4] = 0; e[8] = rl; e[12] = 0;
        e[1] = 0; e[5] = n2 * bt; e[9] = tb; e[13] = 0;
        e[2] = 0; e[6] = 0; e[10] = fn; e[14] = far * n2 * nf;
        e[3] = 0; e[7] = 0; e[11] = -1; e[15] = 0;

        return this;
    }

    // Set to orthographic projection matrix
    makeOrthographic(left, right, top, bottom, near, far) {
        const lr = 1 / (right - left);
        const bt = 1 / (top - bottom);
        const nf = 1 / (far - near);
        
        const n2 = 2;
        const rl = (right + left) * lr;
        const tb = (top + bottom) * bt;
        const fn = (far + near) * nf;

        const e = this.elements;

        e[0] = n2 * lr; e[4] = 0; e[8] = 0; e[12] = -rl;
        e[1] = 0; e[5] = n2 * bt; e[9] = 0; e[13] = -tb;
        e[2] = 0; e[6] = 0; e[10] = -n2 * nf; e[14] = -fn;
        e[3] = 0; e[7] = 0; e[11] = 0; e[15] = 1;

        return this;
    }

    // Transpose the matrix
    transpose() {
        const e = this.elements;
        let t;

        t = e[1]; e[1] = e[4]; e[4] = t;
        t = e[2]; e[2] = e[8]; e[8] = t;
        t = e[6]; e[6] = e[9]; e[9] = t;

        t = e[3]; e[3] = e[12]; e[12] = t;
        t = e[7]; e[7] = e[13]; e[13] = t;
        t = e[11]; e[11] = e[14]; e[14] = t;

        return this;
    }

    // Invert the matrix
    invert() {
        const e = this.elements;

        const n11 = e[0], n12 = e[4], n13 = e[8], n14 = e[12];
        const n21 = e[1], n22 = e[5], n23 = e[9], n24 = e[13];
        const n31 = e[2], n32 = e[6], n33 = e[10], n34 = e[14];
        const n41 = e[3], n42 = e[7], n43 = e[11], n44 = e[15];

        const t11 = n23 * n34 * n42 - n24 * n33 * n42 + n24 * n32 * n43 - n22 * n34 * n43 - n23 * n32 * n44 + n22 * n33 * n44;
        const t12 = n14 * n33 * n42 - n13 * n34 * n42 - n14 * n32 * n43 + n12 * n34 * n43 + n13 * n32 * n44 - n12 * n33 * n44;
        const t13 = n13 * n24 * n42 - n14 * n23 * n42 + n14 * n22 * n43 - n12 * n24 * n43 - n13 * n22 * n44 + n12 * n23 * n44;
        const t14 = n14 * n23 * n32 - n13 * n24 * n32 - n14 * n22 * n33 + n12 * n24 * n33 + n13 * n22 * n34 - n12 * n23 * n34;

        const det = n11 * t11 + n21 * t12 + n31 * t13 + n41 * t14;

        if (det === 0) return this;

        const detInv = 1 / det;

        e[0] = t11 * detInv;
        e[1] = (n24 * n33 * n41 - n23 * n34 * n41 - n24 * n31 * n43 + n21 * n34 * n43 + n23 * n31 * n44 - n21 * n33 * n44) * detInv;
        e[2] = (n22 * n34 * n41 - n24 * n32 * n41 + n24 * n31 * n42 - n21 * n34 * n42 - n22 * n31 * n44 + n21 * n32 * n44) * detInv;
        e[3] = (n23 * n32 * n41 - n22 * n33 * n41 - n23 * n31 * n42 + n21 * n33 * n42 + n22 * n31 * n43 - n21 * n32 * n43) * detInv;

        e[4] = t12 * detInv;
        e[5] = (n13 * n34 * n41 - n14 * n33 * n41 + n14 * n31 * n43 - n11 * n34 * n43 - n13 * n31 * n44 + n11 * n33 * n44) * detInv;
        e[6] = (n14 * n32 * n41 - n12 * n34 * n41 - n14 * n31 * n42 + n11 * n34 * n42 + n12 * n31 * n44 - n11 * n32 * n44) * detInv;
        e[7] = (n12 * n33 * n41 - n13 * n32 * n41 + n13 * n31 * n42 - n11 * n33 * n42 - n12 * n31 * n43 + n11 * n32 * n43) * detInv;

        e[8] = t13 * detInv;
        e[9] = (n14 * n23 * n41 - n13 * n24 * n41 - n14 * n21 * n43 + n11 * n24 * n43 + n13 * n21 * n44 - n11 * n23 * n44) * detInv;
        e[10] = (n12 * n24 * n41 - n14 * n22 * n41 + n14 * n21 * n42 - n11 * n24 * n42 - n12 * n21 * n44 + n11 * n22 * n44) * detInv;
        e[11] = (n13 * n22 * n41 - n12 * n23 * n41 - n13 * n21 * n42 + n11 * n23 * n42 + n12 * n21 * n43 - n11 * n22 * n43) * detInv;

        e[12] = t14 * detInv;
        e[13] = (n13 * n24 * n31 - n14 * n23 * n31 + n14 * n21 * n33 - n11 * n24 * n33 - n13 * n21 * n34 + n11 * n23 * n34) * detInv;
        e[14] = (n14 * n22 * n31 - n12 * n24 * n31 - n14 * n21 * n32 + n11 * n24 * n32 + n12 * n21 * n34 - n11 * n22 * n34) * detInv;
        e[15] = (n12 * n23 * n31 - n13 * n22 * n31 + n13 * n21 * n32 - n11 * n23 * n32 - n12 * n21 * n33 + n11 * n22 * n33) * detInv;

        return this;
    }

    // Extract basis vectors
    extractBasis(xAxis, yAxis, zAxis) {
        const e = this.elements;

        xAxis.set(e[0], e[1], e[2]);
        yAxis.set(e[4], e[5], e[6]);
        zAxis.set(e[8], e[9], e[10]);

        return this;
    }

    // Extract position
    extractPosition(position) {
        const e = this.elements;
        position.set(e[12], e[13], e[14]);
        return this;
    }

    toArray(array, offset = 0) {
        const te = this.elements;
        array[offset] = te[0]; array[offset + 1] = te[1]; array[offset + 2] = te[2]; array[offset + 3] = te[3];
        array[offset + 4] = te[4]; array[offset + 5] = te[5]; array[offset + 6] = te[6]; array[offset + 7] = te[7];
        array[offset + 8] = te[8]; array[offset + 9] = te[9]; array[offset + 10] = te[10]; array[offset + 11] = te[11];
        array[offset + 12] = te[12]; array[offset + 13] = te[13]; array[offset + 14] = te[14]; array[offset + 15] = te[15];
        return array;
    }
    
    // Identity matrix constant for performance
    static IDENTITY = new Matrix4();
}

// Export for use in modules
if (typeof window !== 'undefined') {
    window.Matrix4 = Matrix4;
} else if (typeof module !== 'undefined' && module.exports) {
    module.exports = Matrix4;
}
