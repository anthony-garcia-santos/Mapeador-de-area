import * as THREE from 'three';

/**
 * Applies depth map displacement directly to the geometry vertices (CPU side).
 * This ensures the mesh is physically deformed, allowing for valid export.
 */
export const applyDepthToGeometry = (
    geometry: THREE.PlaneGeometry,
    depthMapUrl: string,
    displacementScale: number,
    invert: boolean = true // Black = High (1), White = Low (0)
): Promise<void> => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = depthMapUrl;

        img.onload = () => {
            const canvas = document.createElement("canvas");
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext("2d");

            if (!ctx) {
                reject(new Error("Could not get canvas context"));
                return;
            }

            ctx.drawImage(img, 0, 0);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const data = imageData.data;

            // Geometry details
            const posAttribute = geometry.attributes.position;
            const uvAttribute = geometry.attributes.uv;
            const vertexCount = posAttribute.count;

            // Iterate all vertices
            for (let i = 0; i < vertexCount; i++) {
                // Get UV coordinates (0..1)
                const u = uvAttribute.getX(i);
                const v = uvAttribute.getY(i);

                // Map UV to Pixel Coordinates
                // Texture Y is usually inverted relative to UV Y in some standard cases, 
                // but PlaneGeometry UV (0,0) is bottom-left. Canvas (0,0) is top-left.
                // So v needs to be flipped: (1 - v)
                const px = Math.floor(u * (img.width - 1));
                const py = Math.floor((1 - v) * (img.height - 1));

                const index = (py * img.width + px) * 4;

                // Get Gray value (R=G=B)
                const gray = data[index];

                // Calculate Displacement
                // If invert (Black=High): Depth = (255 - gray) / 255
                // If normal (White=High): Depth = gray / 255
                let normalizedDepth = invert ? (255 - gray) / 255.0 : gray / 255.0;

                // Apply Scale
                const z = normalizedDepth * displacementScale;

                // Set Z
                posAttribute.setZ(i, z);
            }

            posAttribute.needsUpdate = true;
            geometry.computeVertexNormals();
            resolve();
        };

        img.onerror = (err) => reject(err);
    });
};

/**
 * Exports a Mesh to OBJ string format.
 */
export const exportToOBJ = (mesh: THREE.Mesh): string => {
    const geometry = mesh.geometry;
    const vertices = geometry.attributes.position;
    const normals = geometry.attributes.normal;
    const uvs = geometry.attributes.uv;

    // Check index (PlaneGeometry usually has index)
    const indices = geometry.index;

    let output = "# 3D Depth Mapper Export\n";
    output += "o Mesh\n";

    // Write Vertices
    for (let i = 0; i < vertices.count; i++) {
        output += `v ${vertices.getX(i)} ${vertices.getY(i)} ${vertices.getZ(i)}\n`;
    }

    // Write UVs
    if (uvs) {
        for (let i = 0; i < uvs.count; i++) {
            output += `vt ${uvs.getX(i)} ${uvs.getY(i)}\n`;
        }
    }

    // Write Normals
    if (normals) {
        for (let i = 0; i < normals.count; i++) {
            output += `vn ${normals.getX(i)} ${normals.getY(i)} ${normals.getZ(i)}\n`;
        }
    }

    // Write Faces
    // OBJ indices are 1-based
    if (indices) {
        for (let i = 0; i < indices.count; i += 3) {
            const a = indices.getX(i) + 1;
            const b = indices.getX(i + 1) + 1;
            const c = indices.getX(i + 2) + 1;

            if (uvs && normals) {
                // v/vt/vn
                output += `f ${a}/${a}/${a} ${b}/${b}/${b} ${c}/${c}/${c}\n`;
            } else if (uvs) {
                // v/vt
                output += `f ${a}/${a} ${b}/${b} ${c}/${c}\n`;
            } else {
                // v
                output += `f ${a} ${b} ${c}\n`;
            }
        }
    } else {
        // Non-indexed geometry (unlikely for standard PlaneGeometry but good to handle)
        // Assume triangles
        for (let i = 0; i < vertices.count; i += 3) {
            const a = i + 1;
            const b = i + 2;
            const c = i + 3;
            output += `f ${a} ${b} ${c}\n`;
        }
    }

    return output;
};
