export interface ImageStats {
    width: number;
    height: number;
}

export const processImageToDepthMap = (
    imageUrl: string,
    invert: boolean = true // Default to true as per user request: Black=High(1), White=Low(0)? 
    // User said: "preto e branco segnifica numeros aonde partes com relevo alto é 1 e branco é 0"
    // Usually: 1 = White, 0 = Black.
    // If User wants "Black(1) ... White(0)", that is INVERTED standard luminance.
    // Standard Luminance: high luminance (White) ~= 1, low (Black) ~= 0.
    // So if user wants Black to be the High Point (1), we need to invert standard luminance.
    // Let's clarify:
    // "relevo alto é 1 e branco é 0" -> If White is 0, then Black must be 1. 
    // So yes, Invert = True.
): Promise<string> => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = imageUrl;

        img.onload = () => {
            const canvas = document.createElement("canvas");
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext("2d");

            if (!ctx) {
                reject(new Error("Could not get canvas context"));
                return;
            }

            // Draw original
            ctx.drawImage(img, 0, 0);

            // Get Data
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const data = imageData.data;

            // Process pixels
            for (let i = 0; i < data.length; i += 4) {
                const r = data[i];
                const g = data[i + 1];
                const b = data[i + 2];

                // Standard Grayscale (Luminance)
                // Y = 0.299R + 0.587G + 0.114B
                const gray = 0.299 * r + 0.587 * g + 0.114 * b;

                // User Logic: "relevo alto (1) ... branco é 0"
                // If Gray=255 (White), we want Value=0.
                // If Gray=0 (Black), we want Value=1 (mapped to 255 in visual terms for displacement).
                // So we want the OUTPUT pixel to be:
                // High Displacement = White (in ThreeJS typically).
                // If ThreeJS reads "White" as "High", and User wants "Black" to be "High"... 
                // We should convert the USER'S "Black High" concept to THREE'S "White High" concept for the internal map.
                // Wait, User said: "transforme a foto em algo 2D preto e branco e os preto e branco segnifica numeros aonde partes com relevo alto é 1 e branco é 0"
                // If I produce a texture where "High Relief" is represented by pixel value 255 (White), Three.js will pop it up.
                // The user says their "source concept" is Black=High.
                // So: Input Black (0) -> Should become Output White (255) for ThreeJS to lift it.
                // Input White (255) -> Should become Output Black (0) for ThreeJS to keep it flat.

                let depth = 255 - gray; // Invert luminance

                // Apply contrast stretch or normalization could go here

                // Write back to RGB (Grayscale)
                data[i] = depth;
                data[i + 1] = depth;
                data[i + 2] = depth;
                // Alpha constant
                data[i + 3] = 255;
            }

            ctx.putImageData(imageData, 0, 0);
            resolve(canvas.toDataURL());
        };

        img.onerror = (err) => reject(err);
    });
};

export const generateColorHeatmap = (depthMapUrl: string): Promise<string> => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.src = depthMapUrl;
        img.onload = () => {
            const canvas = document.createElement("canvas");
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext("2d");
            if (!ctx) return;

            ctx.drawImage(img, 0, 0);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const data = imageData.data;

            for (let i = 0; i < data.length; i += 4) {
                // Depth is in R, G, B (they are equal because it's grayscale)
                // Value 0 (Black) -> Low -> Blue
                // Value 255 (White) -> High -> Green
                const val = data[i]; // 0..255

                // Simple Lerp Blue to Green
                // Blue: (0, 0, 255)
                // Green: (0, 255, 0)

                const t = val / 255.0;

                data[i] = 0; // R
                data[i + 1] = Math.floor(t * 255); // G (increases with height)
                data[i + 2] = Math.floor((1 - t) * 255); // B (decreases with height)
                data[i + 3] = 255;
            }

            ctx.putImageData(imageData, 0, 0);
            resolve(canvas.toDataURL());
        };
        img.onerror = reject;
    });
}
