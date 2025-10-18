import { GoogleGenAI, Modality } from "@google/genai";
import { ImageFile } from '../types';

const GENERATION_PROMPT = `Create a single, high-resolution photorealistic composite (2:3 aspect ratio, 2000x3000 px) showing the male and female from the two provided reference images embracing each other in a warm, natural hug.

**Composition:** The composition should be waist-up or full body, ensuring both faces are clearly visible with open eyes and natural, gentle smiles. Their bodies should be angled slightly toward each other, so their shoulders meet and their arms wrap around each other naturally.

**Pose:** The male's right arm should be around the female's shoulders and the female's left arm should be around the male's waist (or a mirrored, equally natural pose). The hug must be symmetrical and believable.

**Camera & Lighting:** Match the camera focal length, perspective, and lighting from both source images to create a cohesive scene. Use a single, coherent light direction, such as soft daylight or warm golden hour light, that flatters both skin tones. Shadows and highlights must be consistent across both subjects to make it look like a single, unified photograph.

**Skin Tones & Texture:** Preserve each person's natural skin tone and distinct facial features. Do not blend their faces or alter their identities. Perform only minimal retouching to remove harsh noise or compression artifacts from the source images.

**Clothing and Hair:** Maintain the original shapes and styles of their clothing and hair as seen in the source images. Blend the edges smoothly to avoid any harsh cutouts or unnatural seams.

**Background:** Replace the original backgrounds with a simple, unobtrusive one, such as soft bokeh or a neutral studio backdrop, that complements the overall lighting and mood. An optional transparent background (PNG) is acceptable if requested.

**Color Grading:** Apply a subtle, natural color grade to harmonize the two images. Ensure the white balance is matched between the subjects and avoid over-saturation.

**Output Requirements:**
- Format: PNG
- Resolution: 2000x3000 pixels
- Quality: High quality, with no watermarks, logos, or any added text.

**Negative Constraints / What to Avoid:**
- Do NOT create extra limbs, distorted faces, or mismatched eye directions.
- Avoid strange artifacts, double-exposures, or unrealistic seams between the subjects.
- Do NOT alter the fundamental identity of either person.
- Keep their expressions natural, modest, and positive.`;

export async function generateCompositeImage(maleImage: ImageFile, femaleImage: ImageFile): Promise<string> {
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable is not set.");
    }

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    const maleImagePart = {
        inlineData: {
            data: maleImage.base64,
            mimeType: maleImage.type,
        },
    };

    const femaleImagePart = {
        inlineData: {
            data: femaleImage.base64,
            mimeType: femaleImage.type,
        },
    };

    const textPart = {
        text: GENERATION_PROMPT,
    };

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
                parts: [maleImagePart, femaleImagePart, textPart],
            },
            config: {
                responseModalities: [Modality.IMAGE],
            },
        });

        const imagePart = response.candidates?.[0]?.content?.parts?.[0];

        if (imagePart && imagePart.inlineData) {
            return imagePart.inlineData.data;
        } else {
            throw new Error("API did not return an image. The prompt may have been blocked.");
        }
    } catch (error) {
        console.error("Error generating composite image:", error);
        throw new Error("Failed to generate image. Please check the console for more details.");
    }
}
