import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface MockupSuggestion {
  itemName: string;
  imagePrompt: string;
  placement: {
    x: number; // percentage 0-100 (center X)
    y: number; // percentage 0-100 (center Y)
    width: number; // percentage 0-100
  };
}

export async function analyzeLogoAndSuggestMockups(logoDataUrl: string): Promise<MockupSuggestion[]> {
  // Extract base64 and mime type from data url
  const match = logoDataUrl.match(/^data:(image\/[^;]+);base64,(.+)$/);
  if (!match) {
    throw new Error("Invalid logo data URL");
  }
  const mimeType = match[1];
  const base64Data = match[2];

  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: [
      {
        inlineData: {
          mimeType,
          data: base64Data,
        },
      },
      "I am building a merch mockup generator. Analyze this logo. Based on its colors, style, and vibe, suggest exactly 3 merch items that would perfectly complement it (e.g., 'A vintage faded black hoodie', 'A sleek matte white water bottle', 'A canvas tote bag'). For each item, provide:\n1. 'itemName': short engaging name.\n2. 'imagePrompt': A highly detailed prompt to generate a realistic, high-quality, blank, empty product shot of this item setup as a flat lay or static studio shot. Must specify 'blank', 'no logos', 'clean background'.\n3. 'placement': The ideal placement for a logo on this generated image. Provide x, y (center coordinates as percentage 0-100 from top-left) and width (as percentage of image width 0-100)."
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            itemName: { type: Type.STRING },
            imagePrompt: { type: Type.STRING, description: "Prompt for image generation" },
            placement: {
              type: Type.OBJECT,
              properties: {
                x: { type: Type.NUMBER, description: "Center X percentage 0-100" },
                y: { type: Type.NUMBER, description: "Center Y percentage 0-100" },
                width: { type: Type.NUMBER, description: "Width percentage 0-100" }
              },
              required: ["x", "y", "width"]
            }
          },
          required: ["itemName", "imagePrompt", "placement"]
        }
      }
    }
  });

  if (!response.text) {
    throw new Error("Failed to generate suggestions");
  }

  const suggestions = JSON.parse(response.text) as MockupSuggestion[];
  return suggestions.slice(0, 3);
}

export async function generateMockupImage(prompt: string): Promise<string> {
  const response = await ai.models.generateContent({
    model: 'gemini-3.1-flash-image-preview',
    contents: {
      parts: [
        {
          text: prompt,
        },
      ],
    },
    config: {
      imageConfig: {
        aspectRatio: "1:1",
        imageSize: "1K"
      }
    },
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }

  throw new Error("No image generated");
}
