import { GoogleGenAI, Type } from "@google/genai";

if (!process.env.API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const wordDetailsSchema = {
  type: Type.OBJECT,
  properties: {
    translation: {
      type: Type.STRING,
      description: 'The simplified Chinese translation of the word.',
    },
    exampleSentence: {
      type: Type.STRING,
      description: 'A simple example sentence in English using the word.',
    },
    exampleSentenceTranslation: {
        type: Type.STRING,
        description: 'The simplified Chinese translation of the example sentence.',
    },
  },
  required: ['translation', 'exampleSentence', 'exampleSentenceTranslation'],
};

/**
 * Generates details for a given word (translation, example sentence).
 * @param word The word to generate details for.
 * @returns A promise that resolves to the word details.
 */
export const generateWordDetails = async (word: string): Promise<{ translation: string; exampleSentence: string; exampleSentenceTranslation: string; }> => {
    try {
        const prompt = `Generate details for the English word "${word}". I need its simplified Chinese translation, a simple example sentence in English, and the simplified Chinese translation of that sentence.`;

        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
              responseMimeType: "application/json",
              responseSchema: wordDetailsSchema,
            },
        });
        
        const jsonText = response.text.trim();
        // The service may return markdown ```json ... ```, so strip it.
        const cleanedJsonText = jsonText.replace(/^```json/, '').replace(/```$/, '');
        const details = JSON.parse(cleanedJsonText);
        
        if (!details.translation || !details.exampleSentence || !details.exampleSentenceTranslation) {
            throw new Error("Missing required fields in the generated word details.");
        }

        return details;

    } catch (error) {
        console.error('Error generating word details with Gemini:', error);
        if (error instanceof Error && error.message.includes("API key not valid")) {
            throw new Error("The configured API key is invalid. Please check your credentials.");
        }
        throw new Error(`Failed to generate details for "${word}".`);
    }
}


/**
 * Generates an image for a given word using the Gemini API.
 * @param word The word to generate an image for.
 * @returns A promise that resolves to a base64 data URL of the generated image.
 */
export const generateImageForWord = async (word: string): Promise<string> => {
  try {
    const prompt = `A clear, simple, educational flashcard illustration of a "${word}". White background, vibrant colors, minimalist, icon-style.`;
    
    const response = await ai.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt: prompt,
        config: {
          numberOfImages: 1,
          outputMimeType: 'image/png',
          aspectRatio: '1:1',
        },
    });

    if (!response.generatedImages || response.generatedImages.length === 0) {
        throw new Error("Image generation failed: No images were returned.");
    }

    const base64ImageBytes: string = response.generatedImages[0].image.imageBytes;
    if (!base64ImageBytes) {
        throw new Error("Image generation failed: The returned image data is empty.");
    }

    return `data:image/png;base64,${base64ImageBytes}`;

  } catch (error) {
    console.error('Error generating image with Gemini:', error);
    if (error instanceof Error && error.message.includes("API key not valid")) {
        throw new Error("The configured API key is invalid. Please check your credentials.");
    }
    throw new Error(`Failed to generate an image for "${word}". Please try again.`);
  }
};
