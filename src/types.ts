

export enum GeneratorMode {
  HOME = 'HOME',
  IMAGE = 'IMAGE',
  VIDEO = 'VIDEO',
  VEO_PROMPT = 'VEO_PROMPT',
  IMAGE_TAGGER = 'IMAGE_TAGGER',
  MOVIE_PROMPT = 'MOVIE_PROMPT',
  PODIUM_PROMPTS = 'PODIUM_PROMPTS',
}

export enum LoadingState {
  IDLE = 'IDLE',
  GENERATING = 'GENERATING',
  POLLING = 'POLLING', // Specifically for video
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR',
}

export type AspectRatio = '1:1' | '16:9' | '9:16' | '4:3' | '3:4';

export interface ImageConfig {
  numberOfImages: number;
  aspectRatio: AspectRatio;
}

export interface GeneratedImage {
  src: string;
  prompt: string;
  filename: string;
}

export interface GeneratedVideo {
  src: string;
  prompt: string;
  filename: string;
}

// VEO Prompt Generator Types
export interface VEOCharacter {
    id: string;
    name: string;
    race: string;
    gender: string;
    age: string;
    outfit: string;
    hairstyle: string;
    voice: string;
    description: string;
    action: string;
}

export interface VEODialogue {
    id:string;
    characterId: string;
    dialogue: string;
}

export interface VEOEnvironment {
    description: string;
    lighting: string;
    cameraAngle: string;
    shootingStyle: string;
}

// Bulk Image Tagger Types
export interface TaggedImage {
  id: string;
  file: File;
  base64: string;
  status: 'PENDING' | 'TAGGING' | 'DONE' | 'ERROR';
  title: string;
  tags: string[];
  category: string;
  releases: string;
}

// Movie Prompt Generator Types
export interface MovieCharacter {
  name: string;
  description: string;
}

export interface MovieScene {
  id: string;
  scene_number: number;
  description: string;
}

// Uploaded Image Type
export interface UploadedImage {
  file: File;
  base64: string;
  mimeType: string;
}

// FIX: Export PromptCreatorInputs type for use in TextToolkit.tsx. This was causing a compile error.
export interface PromptCreatorInputs {
    subject: string;
    action: string;
    location: string;
    timeOfDay: string;
    weather: string;
    style: string;
    composition: string;
    cameraAngle: string;
    lighting: string;
    colorPalette: string;
    negativePrompt: string;
}
