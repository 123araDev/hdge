// Shader.js - WebGL shader management
class Shader {
    constructor(vertexSource, fragmentSource, attributes = [], uniforms = []) {
        this.vertexSource = vertexSource;
        this.fragmentSource = fragmentSource;
        this.attributes = attributes; // [{name, size}, ...]
        this.uniforms = uniforms;     // [{name, type}, ...]
        this.programCache = new Map(); // Cache per WebGL context
    }
    
    // Get compiled program for a specific WebGL context
    getProgram(gl) {
        // Check if we already have a program for this context
        if (this.programCache.has(gl)) {
            return this.programCache.get(gl);
        }
        
        // Compile shaders
        const vertexShader = this.compileShader(gl, gl.VERTEX_SHADER, this.vertexSource);
        const fragmentShader = this.compileShader(gl, gl.FRAGMENT_SHADER, this.fragmentSource);
        
        if (!vertexShader || !fragmentShader) {
            return null;
        }
        
        // Create and link program
        const program = gl.createProgram();
        gl.attachShader(program, vertexShader);
        gl.attachShader(program, fragmentShader);
        gl.linkProgram(program);
        
        // Check for linking errors
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            console.error('Shader program linking failed:', gl.getProgramInfoLog(program));
            gl.deleteProgram(program);
            return null;
        }
        
        // Cache the program
        this.programCache.set(gl, program);
        return program;
    }
    
    compileShader(gl, type, source) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        
        // Check for compilation errors
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            console.error(`Shader compilation failed (${type === gl.VERTEX_SHADER ? 'vertex' : 'fragment'}):`, gl.getShaderInfoLog(shader));
            gl.deleteShader(shader);
            return null;
        }
        
        return shader;
    }
    
    getAttributeLocation(gl, name) {
        const program = this.getProgram(gl);
        if (!program) return -1;
        return gl.getAttribLocation(program, name);
    }
    
    getUniformLocation(gl, name) {
        const program = this.getProgram(gl);
        if (!program) return null;
        return gl.getUniformLocation(program, name);
    }
    
    setUniform1f(gl, program, name, value) {
        const location = gl.getUniformLocation(program, name);
        if (location) gl.uniform1f(location, value);
    }
    
    setUniform1i(gl, program, name, value) {
        const location = gl.getUniformLocation(program, name);
        if (location) gl.uniform1i(location, value);
    }
    
    setUniform3f(gl, program, name, x, y, z) {
        const location = gl.getUniformLocation(program, name);
        if (location) gl.uniform3f(location, x, y, z);
    }
    
    setUniformMatrix4(gl, program, name, matrix) {
        const location = gl.getUniformLocation(program, name);
        if (location) gl.uniformMatrix4fv(location, false, matrix.elements);
    }
    
    // Dispose of shader programs
    dispose(gl) {
        if (this.programCache.has(gl)) {
            const program = this.programCache.get(gl);
            gl.deleteProgram(program);
            this.programCache.delete(gl);
        }
    }
}

// Built-in shaders for common rendering tasks

// Basic unlit shader
const BasicUnlitShader = new Shader(
    `#version 300 es
    in vec3 aPosition;
    in vec3 aNormal;
    in vec2 aUv;
    
    uniform mat4 uModelMatrix;
    uniform mat4 uViewMatrix;
    uniform mat4 uProjectionMatrix;
    
    out vec3 vNormal;
    out vec2 vUv;
    
    void main() {
        vNormal = aNormal;
        vUv = aUv;
        gl_Position = uProjectionMatrix * uViewMatrix * uModelMatrix * vec4(aPosition, 1.0);
    }`,
    
    `#version 300 es
    precision mediump float;
    
    in vec3 vNormal;
    in vec2 vUv;
    
    uniform vec3 uColor;
    uniform sampler2D uTexture;
    
    out vec4 fragColor;
    
    void main() {
        fragColor = vec4(uColor, 1.0);
    }`,
    
    [
        { name: 'aPosition', size: 3 },
        { name: 'aNormal', size: 3 },
        { name: 'aUv', size: 2 }
    ],
    
    [
        { name: 'uModelMatrix', type: 'mat4' },
        { name: 'uViewMatrix', type: 'mat4' },
        { name: 'uProjectionMatrix', type: 'mat4' },
        { name: 'uColor', type: 'vec3' },
        { name: 'uTexture', type: 'sampler2D' }
    ]
);

// PBR shader (simplified)
const PBRShader = new Shader(
    `#version 300 es
    in vec3 aPosition;
    in vec3 aNormal;
    in vec2 aUv;
    
    uniform mat4 uModelMatrix;
    uniform mat4 uViewMatrix;
    uniform mat4 uProjectionMatrix;
    uniform mat3 uNormalMatrix;
    
    out vec3 vWorldPos;
    out vec3 vNormal;
    out vec2 vUv;
    
    void main() {
        vec4 worldPos = uModelMatrix * vec4(aPosition, 1.0);
        vWorldPos = worldPos.xyz;
        vNormal = uNormalMatrix * aNormal;
        vUv = aUv;
        gl_Position = uProjectionMatrix * uViewMatrix * worldPos;
    }`,
    
    `#version 300 es
    precision mediump float;
    
    in vec3 vWorldPos;
    in vec3 vNormal;
    in vec2 vUv;
    
    uniform vec3 uCameraPos;
    uniform vec3 uAlbedo;
    uniform float uMetallic;
    uniform float uRoughness;
    uniform vec3 uLightPositions[4];
    uniform vec3 uLightColors[4];
    
    out vec4 fragColor;
    
    const float PI = 3.14159265359;
    
    vec3 fresnelSchlick(float cosTheta, vec3 F0) {
        return F0 + (1.0 - F0) * pow(1.0 - cosTheta, 5.0);
    }
    
    float DistributionGGX(vec3 N, vec3 H, float roughness) {
        float a = roughness * roughness;
        float a2 = a * a;
        float NdotH = max(dot(N, H), 0.0);
        float NdotH2 = NdotH * NdotH;
        
        float nom = a2;
        float denom = (NdotH2 * (a2 - 1.0) + 1.0);
        denom = PI * denom * denom;
        
        return nom / denom;
    }
    
    float GeometrySchlickGGX(float NdotV, float roughness) {
        float r = (roughness + 1.0);
        float k = (r * r) / 8.0;
        
        float nom = NdotV;
        float denom = NdotV * (1.0 - k) + k;
        
        return nom / denom;
    }
    
    float GeometrySmith(vec3 N, vec3 V, vec3 L, float roughness) {
        float NdotV = max(dot(N, V), 0.0);
        float NdotL = max(dot(N, L), 0.0);
        float ggx2 = GeometrySchlickGGX(NdotV, roughness);
        float ggx1 = GeometrySchlickGGX(NdotL, roughness);
        
        return ggx1 * ggx2;
    }
    
    void main() {
        vec3 albedo = uAlbedo;
        vec3 N = normalize(vNormal);
        vec3 V = normalize(uCameraPos - vWorldPos);
        
        // Reflectance equation
        vec3 Lo = vec3(0.0);
        for(int i = 0; i < 4; ++i) {
            vec3 L = normalize(uLightPositions[i] - vWorldPos);
            vec3 H = normalize(V + L);
            float distance = length(uLightPositions[i] - vWorldPos);
            float attenuation = 1.0 / (distance * distance);
            vec3 radiance = uLightColors[i] * attenuation;
            
            // Cook-Torrance BRDF
            float NDF = DistributionGGX(N, H, uRoughness);
            float G = GeometrySmith(N, V, L, uRoughness);
            vec3 F0 = vec3(0.04);
            F0 = mix(F0, albedo, uMetallic);
            vec3 F = fresnelSchlick(max(dot(H, V), 0.0), F0);
            
            vec3 nominator = NDF * G * F;
            float denominator = 4.0 * max(dot(N, V), 0.0) * max(dot(N, L), 0.0);
            vec3 specular = nominator / max(denominator, 0.001);
            
            // K-S light
            vec3 kS = F;
            vec3 kD = vec3(1.0) - kS;
            kD *= 1.0 - uMetallic;
            
            // Add to outgoing radiance Lo
            float NdotL = max(dot(N, L), 0.0);
            Lo += (kD * albedo / PI + specular) * radiance * NdotL;
        }
        
        // Ambient lighting
        vec3 ambient = 0.03 * albedo;
        
        vec3 color = ambient + Lo;
        
        // Reinhard tone mapping
        color = color / (color + vec3(1.0));
        
        // Gamma correction
        color = pow(color, vec3(1.0/2.2));
        
        fragColor = vec4(color, 1.0);
    }`,
    
    [
        { name: 'aPosition', size: 3 },
        { name: 'aNormal', size: 3 },
        { name: 'aUv', size: 2 }
    ],
    
    [
        { name: 'uModelMatrix', type: 'mat4' },
        { name: 'uViewMatrix', type: 'mat4' },
        { name: 'uProjectionMatrix', type: 'mat4' },
        { name: 'uNormalMatrix', type: 'mat3' },
        { name: 'uCameraPos', type: 'vec3' },
        { name: 'uAlbedo', type: 'vec3' },
        { name: 'uMetallic', type: 'float' },
        { name: 'uRoughness', type: 'float' },
        { name: 'uLightPositions', type: 'vec3[4]' },
        { name: 'uLightColors', type: 'vec3[4]' }
    ]
);

// Export for use in modules
if (typeof window !== 'undefined') {
    window.Shader = Shader;
    window.BasicUnlitShader = BasicUnlitShader;
    window.PBRShader = PBRShader;
} else if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Shader, BasicUnlitShader, PBRShader };
}
