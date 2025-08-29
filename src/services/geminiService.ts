
import { GoogleGenAI, Type, Modality } from '@google/genai';
import { ImageConfig, MovieCharacter, MovieScene } from '../types';

let ai: GoogleGenAI | null = null;

export const initializeAiClient = (apiKey: string) => {
  if (apiKey) {
    ai = new GoogleGenAI({ apiKey });
  }
};

const checkClient = () => {
    if (!ai) {
        throw new Error('API client not initialized. Please set your API key in settings.');
    }
};

export const generateImage = async (
    prompt: string,
    config: ImageConfig,
    image: { base64: string; mimeType: string } | null
): Promise<string[]> => {
    checkClient();

    if (image) {
        // Use multi-modal generation for image-to-image tasks.
        // The 'gemini-2.5-flash-image-preview' model is suitable for editing or variations.
        // It doesn't support batching, so we loop to generate the requested number of images.
        const images: string[] = [];
        const imagePart = {
            inlineData: {
                data: image.base64,
                mimeType: image.mimeType,
            },
        };
        const textPart = { text: prompt };

        for (let i = 0; i < config.numberOfImages; i++) {
             // Add a guard against empty responses, which can happen.
            try {
                const response = await ai!.models.generateContent({
                    model: 'gemini-2.5-flash-image-preview',
                    contents: { parts: [imagePart, textPart] },
                    config: {
                        responseModalities: [Modality.IMAGE, Modality.TEXT],
                    },
                });

                const imagePartFromResponse = response.candidates?.[0]?.content?.parts?.find(part => part.inlineData);
                if (imagePartFromResponse?.inlineData) {
                    images.push(imagePartFromResponse.inlineData.data);
                }
            } catch (e) {
                console.error(`Error during image-to-image generation for image ${i + 1}:`, e);
                // If one image fails, we can decide to stop or continue.
                // For now, we'll let it throw to be handled by the caller.
                throw e;
            }
        }
        return images;

    } else {
        // Existing text-to-image logic
        const response = await ai!.models.generateImages({
            model: 'imagen-4.0-generate-001',
            prompt,
            config: {
                numberOfImages: config.numberOfImages,
                outputMimeType: 'image/png',
                aspectRatio: config.aspectRatio,
            },
        });
        return response.generatedImages.map(img => img.image.imageBytes);
    }
};


export const generateVideo = async (prompt: string, imageBase64: string | null) => {
    checkClient();
    const requestPayload: any = {
        model: 'veo-2.0-generate-001',
        prompt,
        config: {
            numberOfVideos: 1,
        }
    };

    if (imageBase64) {
        requestPayload.image = {
            imageBytes: imageBase64,
            mimeType: 'image/png', // VEO still uses imageBytes, type detection is less critical here.
        };
    }
    
    const operation = await ai!.models.generateVideos(requestPayload);
    return operation;
};

export type VideosOperation = Awaited<ReturnType<typeof generateVideo>>;

export const pollVideoStatus = async (operation: VideosOperation): Promise<VideosOperation> => {
    checkClient();
    const updatedOperation = await ai!.operations.getVideosOperation({ operation });
    return updatedOperation;
};


export const fetchVideoBlob = async (uri: string, apiKey: string): Promise<Blob> => {
    if (!apiKey) {
        throw new Error('API key is required to fetch video.');
    }
    const response = await fetch(`${uri}&key=${apiKey}`);
    if (!response.ok) {
        throw new Error(`Failed to fetch video: ${response.statusText}`);
    }
    return response.blob();
};

export const generatePodiumPrompts = async (
    coreIdea: string, 
    style: string,
    promptCount: number,
    negativePrompt: string,
    image: { base64: string; mimeType: string } | null
): Promise<{ prompts: string[] }> => {
    checkClient();
    try {
        let promptText = `Generate ${promptCount} creative and highly detailed image prompts for an AI image generator. The prompts should be based on the core idea of "${coreIdea}" and should embody a "${style}" style.`;
        if (negativePrompt) {
            promptText += ` The prompts MUST NOT include the following themes or elements: "${negativePrompt}".`;
        }
        if (image) {
            promptText += ` The prompts should also be visually inspired by the provided image.`
        }

        const request: any = {
            model: 'gemini-2.5-flash',
            config: {
                responseMimeType: 'application/json',
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        prompts: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.STRING,
                                description: 'A single, detailed and creative image prompt.'
                            },
                            description: `An array of ${promptCount} image prompts.`
                        }
                    },
                    required: ['prompts']
                },
            }
        };

        if (image) {
            const imagePart = {
                inlineData: {
                    data: image.base64,
                    mimeType: image.mimeType,
                },
            };
            const textPart = { text: promptText };
            request.contents = { parts: [imagePart, textPart] };
        } else {
            request.contents = promptText;
        }

        const response = await ai!.models.generateContent(request);

        const jsonString = response.text.trim();
        const parsed = JSON.parse(jsonString);

        if (Array.isArray(parsed.prompts)) {
            return {
                prompts: parsed.prompts.map(p => String(p))
            };
        } else {
            throw new Error('Invalid JSON structure in API response for podium prompts.');
        }

    } catch (error) {
        console.error("Error generating podium prompts:", error);
        throw error;
    }
};

export const translateText = async (text: string, targetLanguage: string): Promise<string> => {
    checkClient();
    try {
        const response = await ai!.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `Translate the following text to ${targetLanguage}: "${text}"`,
             config: {
                systemInstruction: `You are a professional translator. You will be given text and a target language. Translate the text accurately to the target language. Do not add any preamble, explanation, or quotation marks. Output only the translated text directly.`
            }
        });
        return response.text.trim();
    } catch(error) {
        console.error("Error translating text:", error);
        throw new Error('Translation failed. The API may be unavailable.');
    }
};

export const generateTitleAndTagsForImage = async (imageBase64: string): Promise<{ title: string; tags: string[]; category: string }> => {
    checkClient();
    try {
        const imagePart = {
            inlineData: {
                mimeType: 'image/jpeg',
                data: imageBase64,
            },
        };
        const textPart = {
            text: "Analyze this image for stock photography metadata. Generate a concise, descriptive title (5-10 words), a list of 10-15 relevant keywords/tags, and suggest one relevant Adobe Stock category (like a numeric code or a descriptive name such as 'Landscapes' or 'People').",
        };

        const response = await ai!.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: { parts: [imagePart, textPart] },
            config: {
                responseMimeType: 'application/json',
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        title: {
                            type: Type.STRING,
                            description: 'A concise, descriptive title for the image (5-10 words).',
                        },
                        tags: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.STRING,
                            },
                            description: 'An array of 10-15 relevant keywords or tags.',
                        },
                        category: {
                            type: Type.STRING,
                            description: 'A single suggested category for Adobe Stock (e.g., "Landscapes", "123").',
                        }
                    },
                    required: ['title', 'tags', 'category'],
                },
            },
        });

        const jsonString = response.text.trim();
        const parsed = JSON.parse(jsonString);

        if (typeof parsed.title === 'string' && Array.isArray(parsed.tags) && typeof parsed.category === 'string') {
            return {
                title: parsed.title,
                tags: parsed.tags.map(tag => String(tag).trim()).filter(Boolean),
                category: parsed.category,
            };
        } else {
            throw new Error('Invalid JSON structure in API response.');
        }

    } catch (error) {
        console.error("Error generating title and tags:", error);
        throw error;
    }
};

export const generateSynopsisAndCharacters = async (title: string, genre: string): Promise<{ synopsis: string; characters: MovieCharacter[], fullStory: string }> => {
    checkClient();
    try {
        const response = await ai!.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `Based on the movie title "${title}" and the genre "${genre}", generate a compelling synopsis, a list of 2-3 main characters with detailed descriptions, and a full story narrative.`,
            config: {
                responseMimeType: 'application/json',
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        synopsis: {
                            type: Type.STRING,
                            description: 'A short, compelling synopsis for the movie (2-3 sentences).',
                        },
                        characters: {
                            type: Type.TYPE_UNSPECIFIED,
                            description: 'An array of 2-3 main characters, each with a name and a detailed description.'
                        },
                        fullStory: {
                            type: Type.STRING,
                            description: 'A cohesive story narrative (3-4 paragraphs) that follows the synopsis and characters.'
                        }
                    },
                    required: ['synopsis', 'characters', 'fullStory'],
                },
            },
        });
        const jsonString = response.text.trim();
        return JSON.parse(jsonString);
    } catch (error) {
        console.error("Error generating synopsis and characters:", error);
        throw error;
    }
};

export const generateSceneBreakdown = async (synopsis: string, characters: MovieCharacter[], fullStory: string): Promise<{ scenes: { scene_number: number; description: string }[] }> => {
    checkClient();
    try {
        const characterDescriptions = characters.map(c => `${c.name}: ${c.description}`).join('\n');
        const response = await ai!.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `Based on this full story:\n${fullStory}\n\nAnd these characters:\n${characterDescriptions}\n\nBreak the story down into 5-7 key scenes for a text-to-video prompt. Ensure character descriptions and story events are consistent.`,
            config: {
                responseMimeType: 'application/json',
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        scenes: {
                            type: Type.TYPE_UNSPECIFIED,
                            description: 'An array of 5-7 scene objects, each with a scene_number and a detailed description for a video prompt.'
                        },
                    },
                    required: ['scenes'],
                },
            },
        });
        const jsonString = response.text.trim();
        return JSON.parse(jsonString);
    } catch (error) {
        console.error("Error generating scene breakdown:", error);
        throw error;
    }
};

export const extendMovieScene = async (synopsis: string, characters: MovieCharacter[], fullStory: string, sceneToExtend: MovieScene): Promise<{ description: string }> => {
    checkClient();
    try {
        const characterDescriptions = characters.map(c => `${c.name}: ${c.description}`).join('\n');
        const response = await ai!.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `You are a screenwriter extending a scene. Here is the full story context:\n\nFull Story: ${fullStory}\n\nCharacters: ${characterDescriptions}\n\nHere is the scene to extend (Scene ${sceneToExtend.scene_number}):\n"${sceneToExtend.description}"\n\nNow, rewrite ONLY this scene to be more detailed. Add more descriptive language, specific actions, or a short snippet of dialogue. Maintain consistency with the overall story. Do not add a scene number or any preamble.`,
            config: {
                responseMimeType: 'application/json',
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        description: { 
                            type: Type.STRING, 
                            description: 'The rewritten, more detailed description for the scene.' 
                        },
                    },
                    required: ['description'],
                },
            },
        });
        const jsonString = response.text.trim();
        return JSON.parse(jsonString);
    } catch (error) {
        console.error("Error extending scene:", error);
        throw error;
    }
};

export const generateNextScene = async (synopsis: string, characters: MovieCharacter[], fullStory: string, existingScenes: MovieScene[]): Promise<{ scene_number: number; description: string; }> => {
    checkClient();
    try {
        const characterDescriptions = characters.map(c => `${c.name}: ${c.description}`).join('\n');
        const lastSceneNumber = existingScenes.length > 0 ? existingScenes[existingScenes.length - 1].scene_number : 0;
        const previousScenes = existingScenes.map(s => `Scene ${s.scene_number}: ${s.description}`).join('\n\n');

        const prompt = `You are a screenwriter continuing a story.
Here is the full story context:
Full Story: ${fullStory}
Characters: ${characterDescriptions}

Here are the scenes so far:
${previousScenes}

Based on all of the above, write the next single scene in the story. It should be scene number ${lastSceneNumber + 1}.
Ensure the new scene description is detailed and suitable for a text-to-video prompt.`;

        const response = await ai!.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: 'application/json',
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        scene_number: { 
                            type: Type.INTEGER,
                            description: `The scene number, which should be ${lastSceneNumber + 1}.`
                        },
                        description: { 
                            type: Type.STRING, 
                            description: 'The detailed description for the new scene.' 
                        },
                    },
                    required: ['scene_number', 'description'],
                },
            },
        });
        const jsonString = response.text.trim();
        return JSON.parse(jsonString);
    } catch (error) {
        console.error("Error generating next scene:", error);
        throw error;
    }
};
