# Lightweight 3D HTML Game Engine

A high-performance, modular 3D game engine optimized for integrated GPUs (Intel UHD, Vega iGPU, etc.) with WebGL2 rendering.

## Features

### Rendering
- WebGL2 primary renderer with optional WebGPU abstraction layer
- Forward+ renderer for efficient multi-light scenes
- Frustum culling to eliminate off-screen objects
- Instanced rendering for repeated objects
- Batched draw calls to minimize state changes
- LOD (Level of Detail) system for distant objects
- Efficient shader management with built-in caching
- PBR (Physically Based Rendering) material system
- Optimized for 60+ FPS on integrated GPUs

### Engine Architecture
```
/html-game-engine/
├── core/
│   ├── Engine.js       # Main engine class
│   ├── Scene.js        # Scene management
│   ├── Entity.js       # Entity hierarchy system
│   └── Component.js    # Component system
├── render/
│   ├── Renderer.js     # WebGL rendering system
│   ├── Shader.js       # Shader management
│   ├── Material.js     # Material system
│   ├── Mesh.js         # Mesh geometry
│   └── Texture.js      # Texture handling
├── math/
│   ├── Vector3.js      # 3D vector mathematics
│   ├── Matrix4.js      # 4x4 matrix mathematics
│   └── Quaternion.js   # Quaternion mathematics
├── loaders/
│   ├── AssetManager.js # Asset loading and management
│   ├── GLTFLoader.js   # GLTF/GLB model loader
│   ├── DAELoader.js    # Collada model loader
│   └── OBJLoader.js    # Wavefront OBJ loader
├── editor/
│   ├── EditorUI.js     # Web-based editor interface
│   ├── HierarchyPanel.js
│   ├── InspectorPanel.js
│   ├── SceneView.js
│   └── AssetBrowser.js
├── runtime/
│   ├── GameLoop.js     # Fixed-timestep game loop
│   └── ComponentSystem.js
├── index.html          # Main entry point
└── styles.css          # Editor styling
```

### Performance Optimizations
- Object pooling to minimize garbage collection
- Reuse of typed arrays for memory efficiency
- Minimal recursion in hot paths
- Optimized matrix math operations
- DeltaTime-based update loop for consistent physics
- Instancing preferred over multiple draw calls
- Depth pre-pass for optimal overdraw reduction

### Model Support
- Import: .gltf, .glb, .dae (Collada), .obj
- Export: .gltf (preferred), custom JSON format
- Automatic conversion to internal engine format

### Editor Features
- Web-based editor UI with dockable panels
- Real-time scene editing capabilities
- Drag & drop asset import workflow
- Scene saving and loading
- Play/Edit mode separation

## Usage

1. Include the engine scripts in your HTML:
```html
<script src="math/Vector3.js"></script>
<script src="math/Matrix4.js"></script>
<script src="math/Quaternion.js"></script>
<!-- Include other modules as needed -->
```

2. Create a canvas element:
```html
<canvas id="gameCanvas" width="800" height="600"></canvas>
```

3. Initialize the engine:
```javascript
const canvas = document.getElementById('gameCanvas');
const engine = new Engine(canvas);
engine.start();
```

## Browser Support
- Modern browsers with WebGL2 support
- Chrome 56+, Firefox 51+, Safari 15+, Edge 79+

## License
MIT License - See LICENSE file for details

## Contributing
Contributions welcome! Please follow standard GitHub workflow.
