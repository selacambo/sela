
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { PromptBuilder } from './components/generator/PromptBuilder';
import { OutputDisplay } from './components/generator/OutputDisplay';
import { Header } from './components/layout/Header';
import { 
    initializeAiClient, generateImage, generateVideo, pollVideoStatus, 
    fetchVideoBlob, translateText, generateTitleAndTagsForImage,
    generateSynopsisAndCharacters, generateSceneBreakdown, extendMovieScene, generateNextScene, generatePodiumPrompts, type VideosOperation 
} from './services/geminiService';
import { 
    GeneratorMode, LoadingState, GeneratedImage, GeneratedVideo, ImageConfig, 
    VEOCharacter, VEODialogue, VEOEnvironment, TaggedImage, MovieCharacter, MovieScene, UploadedImage 
} from './types';
import { VEO_LOADING_MESSAGES, MOVIE_GENRE_OPTIONS, IMAGE_STYLE_PRESETS } from './constants';
import { SettingsModal } from './components/modals/SettingsModal';
import { Toast } from './components/ui/Toast';
import { ImageLightbox } from './components/modals/ImageLightbox';
import { VeoPromptGenerator } from './components/veo/VeoPromptGenerator';
import { VeoPromptOutput } from './components/veo/VeoPromptOutput';
import { BulkImageTagger } from './components/tagger/BulkImageTagger';
import { v4 as uuidv4 } from 'uuid';
import { Footer } from './components/layout/Footer';
import { MoviePromptGenerator } from './components/movie/MoviePromptGenerator';
import { PodiumPromptGenerator } from './components/podium/PodiumPromptGenerator';
import { HomePage } from './components/home/HomePage';

interface ParsedError {
  panelMessage: string;
  toast: {
    message: string;
    action?: {
      text: string;
      onClick: () => void;
    }
  } | null;
}

interface BatchProgress {
    current: number;
    total: number;
    batch: number;
    totalBatches: number;
}


// Debounce hook
function useDebounce(value: any, delay: number) {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);
  return debouncedValue;
}


const App: React.FC = () => {
  const [mode, setMode] = useState<GeneratorMode>(GeneratorMode.HOME);
  const [prompt, setPrompt] = useState<string>('');
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<GeneratedImage | null>(null);

  const [imageConfig, setImageConfig] = useState<ImageConfig>({
    numberOfImages: 4,
    aspectRatio: '1:1',
  });
  const [conditioningImage, setConditioningImage] = useState<UploadedImage | null>(null);

  const [loadingState, setLoadingState] = useState<LoadingState>(LoadingState.IDLE);
  const [loadingMessage, setLoadingMessage] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; action?: { text: string; onClick: () => void; } } | null>(null);
  const [batchProgress, setBatchProgress] = useState<BatchProgress | null>(null);
  const cancelGenerationRef = useRef(false);


  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
  const [generatedVideo, setGeneratedVideo] = useState<GeneratedVideo | null>(null);

  // VEO Prompt State
  const [characters, setCharacters] = useState<VEOCharacter[]>([]);
  const [dialogues, setDialogues] = useState<VEODialogue[]>([]);
  const [environment, setEnvironment] = useState<VEOEnvironment>({
    description: '',
    lighting: '',
    cameraAngle: '',
    shootingStyle: '',
  });
  const [veoPrompts, setVeoPrompts] = useState({ khmer: '', english: '', json: '' });
  const [isTranslating, setIsTranslating] = useState(false);
  
  // Image Tagger State
  const [taggedImages, setTaggedImages] = useState<TaggedImage[]>([]);
  const [isTagging, setIsTagging] = useState(false);
  
  // Movie Prompt State
  const [movieTitle, setMovieTitle] = useState('');
  const [movieGenre, setMovieGenre] = useState<string>(MOVIE_GENRE_OPTIONS[0]);
  const [movieSynopsis, setMovieSynopsis] = useState('');
  const [fullStory, setFullStory] = useState('');
  const [movieCharacters, setMovieCharacters] = useState<MovieCharacter[]>([]);
  const [movieScenes, setMovieScenes] = useState<MovieScene[]>([]);
  const [extendingSceneId, setExtendingSceneId] = useState<string | null>(null);
  const [isAddingScene, setIsAddingScene] = useState<boolean>(false);
  
  // Podium Prompts State
  const [podiumCoreIdea, setPodiumCoreIdea] = useState('');
  const [podiumStyle, setPodiumStyle] = useState(IMAGE_STYLE_PRESETS[0].name);
  const [podiumGeneratedPrompts, setPodiumGeneratedPrompts] = useState<string[]>([]);
  const [isGeneratingPodiumPrompts, setIsGeneratingPodiumPrompts] = useState(false);
  const [podiumPromptCount, setPodiumPromptCount] = useState<number>(10);
  const [podiumNegativePrompt, setPodiumNegativePrompt] = useState<string>('');
  const [podiumReferenceImage, setPodiumReferenceImage] = useState<UploadedImage | null>(null);


  const debouncedVeoInputs = useDebounce({ characters, dialogues, environment }, 500);

  const parseApiError = (e: unknown): ParsedError => {
    const defaultError = {
      panelMessage: 'An unexpected error occurred. Please check the console for details.',
      toast: null
    };

    if (e instanceof Error) {
        const errorMessage = e.message.toLowerCase();
        
        if (errorMessage.includes('api key not valid')) {
            return {
                panelMessage: 'The provided API key is invalid or has expired. Please check your key in the settings.',
                toast: {
                    message: 'Your Google Gemini API key is invalid.',
                    action: { text: 'Open Settings', onClick: () => setIsSettingsOpen(true) }
                }
            };
        }
        
        if (errorMessage.includes('quota') || errorMessage.includes('resource_exhausted')) {
             return {
                panelMessage: `You have exceeded your current quota. Please check your plan and billing details. For more information, visit the Google AI documentation.`,
                toast: {
                    message: 'API quota exceeded. Please check your plan and billing details.',
                    action: { text: 'Get started', onClick: () => window.open('https://ai.google.dev/pricing', '_blank') }
                }
            };
        }
        
        if (errorMessage.includes('api client not initialized')) {
             return {
                panelMessage: 'Please set your Google Gemini API key in the settings to start generating.',
                toast: {
                    message: 'Please set your API key to continue.',
                    action: { text: 'Open Settings', onClick: () => setIsSettingsOpen(true) }
                }
            };
        }

        return { ...defaultError, panelMessage: e.message };
    }
    
    return defaultError;
  };

  const handleApiError = (e: unknown) => {
    console.error("API Error caught:", e);
    const parsed = parseApiError(e);
    if (parsed.toast) {
        setToast(parsed.toast);
    } else {
        setToast({ message: parsed.panelMessage });
    }
  };


  useEffect(() => {
    const storedApiKey = localStorage.getItem('gemini-api-key');
    if (storedApiKey) {
      setApiKey(storedApiKey);
      initializeAiClient(storedApiKey);
    } else {
      setIsSettingsOpen(true);
    }
  }, []);
  
  useEffect(() => {
    const isVeoMode = mode === GeneratorMode.VEO_PROMPT;
    if (!isVeoMode) return;

    const generateEnglishPrompt = () => {
        let parts: string[] = [];
        if (environment.description) parts.push(environment.description);
        
        characters.forEach(c => {
            let charDesc = `${c.description || `${c.age}-year-old ${c.race} ${c.gender}`} wearing ${c.outfit || 'clothes'} with ${c.hairstyle || 'hair'}.`;
            if (c.action) charDesc += ` The character is ${c.action}.`;
            parts.push(charDesc);
        });

        dialogues.forEach(d => {
            const char = characters.find(c => c.id === d.characterId);
            if(char) {
                parts.push(`${char.name || `Character ${char.id.substring(0,4)}`} says: "${d.dialogue}"`);
            }
        });
        
        let sceneDetails: string[] = [];
        if (environment.lighting) sceneDetails.push(`lighting is ${environment.lighting}`);
        if (environment.cameraAngle) sceneDetails.push(`camera angle is ${environment.cameraAngle}`);
        if (environment.shootingStyle) sceneDetails.push(`shot in a ${environment.shootingStyle} style`);
        if (sceneDetails.length > 0) parts.push(`The scene's ${sceneDetails.join(', ')}.`);

        return parts.join(' ');
    };
    
    const englishPrompt = generateEnglishPrompt();
    const jsonPrompt = JSON.stringify({ characters, dialogues, environment }, null, 2);
    setVeoPrompts(prev => ({ ...prev, english: englishPrompt, json: jsonPrompt }));

    if (englishPrompt.trim()) {
        setIsTranslating(true);
        translateText(englishPrompt, 'Khmer').then(translated => {
            setVeoPrompts(prev => ({ ...prev, khmer: translated }));
        }).catch(err => {
            console.error("Translation error:", err);
            handleApiError(err);
            setVeoPrompts(prev => ({ ...prev, khmer: "Error translating prompt." }));
        }).finally(() => {
            setIsTranslating(false);
        });
    } else {
        setVeoPrompts(prev => ({...prev, khmer: ''}));
    }

  }, [debouncedVeoInputs, mode]);
  

  useEffect(() => {
    let interval: number;
    if (loadingState === LoadingState.POLLING) {
      setLoadingMessage(VEO_LOADING_MESSAGES[0]);
      let messageIndex = 1;
      interval = window.setInterval(() => {
        setLoadingMessage(VEO_LOADING_MESSAGES[messageIndex % VEO_LOADING_MESSAGES.length]);
        messageIndex++;
      }, 5000);
    }
    return () => window.clearInterval(interval);
  }, [loadingState]);
  
  const handleAddCharacter = () => {
    setCharacters(prev => [...prev, {
        id: uuidv4(), name: `Character ${prev.length + 1}`, race: 'Human', gender: 'Female', age: '30',
        outfit: '', hairstyle: '', voice: 'Natural', description: '', action: ''
    }]);
  };

  const handleRemoveCharacter = (id: string) => {
    setCharacters(prev => prev.filter(c => c.id !== id));
    // Also remove associated dialogues
    setDialogues(prev => prev.filter(d => d.characterId !== id));
  };
  
  const handleUpdateCharacter = (id: string, updatedCharacter: VEOCharacter) => {
    setCharacters(prev => prev.map(c => c.id === id ? updatedCharacter : c));
  };

  const handleAddDialogue = () => {
    if (characters.length === 0) {
        setToast({message: "Please add a character first before adding dialogue."});
        return;
    }
    setDialogues(prev => [...prev, { id: uuidv4(), characterId: characters[0].id, dialogue: '' }]);
  };
  
  const handleRemoveDialogue = (id: string) => {
    setDialogues(prev => prev.filter(d => d.id !== id));
  };

  const handleUpdateDialogue = (id: string, updatedDialogue: VEODialogue) => {
    setDialogues(prev => prev.map(d => d.id === id ? updatedDialogue : d));
  };


  const handleSaveApiKey = useCallback((newApiKey: string) => {
    setApiKey(newApiKey);
    localStorage.setItem('gemini-api-key', newApiKey);
    initializeAiClient(newApiKey);
    setIsSettingsOpen(false);
    if(error) {
      setLoadingState(LoadingState.IDLE);
      setError(null);
    }
    setToast({ message: "API Key saved successfully." });
  }, [error]);

  const handleGenerate = useCallback(async () => {
    if (!prompt.trim() || loadingState === LoadingState.GENERATING || loadingState === LoadingState.POLLING) return;
    
    setLoadingState(LoadingState.GENERATING);
    setError(null);
    setToast(null);
    setGeneratedImages([]);
    setGeneratedVideo(null);
    cancelGenerationRef.current = false;
    
    try {
      if (mode === GeneratorMode.IMAGE) {
        const totalImages = imageConfig.numberOfImages;
        const API_BATCH_SIZE = conditioningImage ? 1 : 8; // image-to-image is one-by-one
        const imageDetails = conditioningImage ? { base64: conditioningImage.base64, mimeType: conditioningImage.mimeType } : null;

        if (totalImages > API_BATCH_SIZE && !conditioningImage) {
            // Batch generation logic for text-to-image
            const totalBatches = Math.ceil(totalImages / API_BATCH_SIZE);
            let accumulatedImages: GeneratedImage[] = [];

            for (let i = 0; i < totalBatches; i++) {
                if (cancelGenerationRef.current) {
                    setLoadingState(LoadingState.IDLE);
                    break;
                }
                const imagesInThisBatch = Math.min(API_BATCH_SIZE, totalImages - (i * API_BATCH_SIZE));
                setBatchProgress({
                    current: i * API_BATCH_SIZE,
                    total: totalImages,
                    batch: i + 1,
                    totalBatches,
                });

                const batchConfig = { ...imageConfig, numberOfImages: imagesInThisBatch };
                const images = await generateImage(prompt, batchConfig, null);
                const generated: GeneratedImage[] = images.map((base64, idx) => ({
                    src: base64,
                    prompt,
                    filename: `${prompt.substring(0, 20).replace(/\s+/g, '_')}_${i * API_BATCH_SIZE + idx + 1}.png`
                }));
                accumulatedImages = [...accumulatedImages, ...generated];
                setGeneratedImages(accumulatedImages);
            }
            if (!cancelGenerationRef.current) {
                setLoadingState(LoadingState.SUCCESS);
            }

        } else {
            // Single batch or image-to-image generation
            const images = await generateImage(prompt, imageConfig, imageDetails);
            const generated: GeneratedImage[] = images.map((base64, i) => ({
                src: base64,
                prompt,
                filename: `${prompt.substring(0, 20).replace(/\s+/g, '_')}_${i + 1}.png`
            }));
            setGeneratedImages(generated);
            setLoadingState(LoadingState.SUCCESS);
        }

      } else if (mode === GeneratorMode.VIDEO) {
        setLoadingMessage('Initializing video generation...');
        let operation: VideosOperation = await generateVideo(prompt, conditioningImage?.base64 ?? null);
        setLoadingState(LoadingState.POLLING);
        
        while (!operation.done) {
            if (cancelGenerationRef.current) {
                // Video cancellation is not directly supported by the API after starting.
                // We just stop polling and return to idle state.
                setLoadingState(LoadingState.IDLE);
                return;
            }
            await new Promise(resolve => setTimeout(resolve, 5000));
            operation = await pollVideoStatus(operation);
        }

        if (operation.response?.generatedVideos?.[0]?.video?.uri) {
            const uri = operation.response.generatedVideos[0].video.uri;
            const blob = await fetchVideoBlob(uri, apiKey!);
            const videoUrl = URL.createObjectURL(blob);
            setGeneratedVideo({
                src: videoUrl,
                prompt,
                filename: `${prompt.substring(0, 20).replace(/\s+/g, '_')}.mp4`
            });
            setLoadingState(LoadingState.SUCCESS);
        } else {
            throw new Error('Video generation finished but no video URI was found.');
        }
      }
    } catch (e) {
      console.error(e);
      const parsed = parseApiError(e);
      setError(parsed.panelMessage);
      if (parsed.toast) {
        setToast(parsed.toast);
      }
      setLoadingState(LoadingState.ERROR);
    } finally {
        setBatchProgress(null);
        cancelGenerationRef.current = false;
    }
  }, [prompt, mode, imageConfig, conditioningImage, loadingState, apiKey]);
  
   const handleCancelGeneration = () => {
    cancelGenerationRef.current = true;
  };

  const handleTagImages = useCallback(async () => {
    setIsTagging(true);
    setToast(null);
    const imagesToTag = taggedImages.filter(img => img.status === 'PENDING' && img.base64);

    if (imagesToTag.length === 0) {
        setIsTagging(false);
        return;
    }

    const taggingPromises = imagesToTag.map(async (image) => {
        setTaggedImages(prev => prev.map(img => img.id === image.id ? { ...img, status: 'TAGGING' } : img));
        try {
            const { title, tags, category } = await generateTitleAndTagsForImage(image.base64);
            setTaggedImages(prev => prev.map(img => 
                img.id === image.id 
                ? { ...img, title, tags, category, status: 'DONE' } 
                : img
            ));
        } catch (e) {
            console.error(`Failed to tag image ${image.file.name}:`, e);
            handleApiError(e);
            setTaggedImages(prev => prev.map(img => img.id === image.id ? { ...img, status: 'ERROR' } : img));
        }
    });

    await Promise.all(taggingPromises);
    setIsTagging(false);
  }, [taggedImages, handleApiError]);


  const handleGenerateMovieScript = useCallback(async () => {
    if (!movieTitle.trim()) return;
    setLoadingState(LoadingState.GENERATING);
    setError(null);
    setToast(null);
    setMovieSynopsis('');
    setFullStory('');
    setMovieCharacters([]);
    setMovieScenes([]);

    try {
      setLoadingMessage('Generating synopsis and characters...');
      const { synopsis, characters, fullStory } = await generateSynopsisAndCharacters(movieTitle, movieGenre);
      setMovieSynopsis(synopsis);
      setFullStory(fullStory);
      setMovieCharacters(characters);

      setLoadingMessage('Writing scene breakdown...');
      const { scenes } = await generateSceneBreakdown(synopsis, characters, fullStory);
      const scenesWithIds = scenes.map(scene => ({...scene, id: uuidv4() }));
      setMovieScenes(scenesWithIds);
      
      setLoadingState(LoadingState.SUCCESS);
    } catch (e) {
      console.error(e);
      const parsed = parseApiError(e);
      setError(parsed.panelMessage);
      if (parsed.toast) setToast(parsed.toast);
      setLoadingState(LoadingState.ERROR);
    } finally {
      setLoadingMessage('');
    }
  }, [movieTitle, movieGenre]);

  const handleExtendScene = useCallback(async (sceneId: string) => {
    if (extendingSceneId || isAddingScene) return;
    const sceneToExtend = movieScenes.find(s => s.id === sceneId);
    if (!sceneToExtend) return;

    setExtendingSceneId(sceneId);
    setToast(null);
    try {
        const { description: newDescription } = await extendMovieScene(movieSynopsis, movieCharacters, fullStory, sceneToExtend);
        setMovieScenes(prevScenes => 
            prevScenes.map(scene => 
                scene.id === sceneId ? { ...scene, description: newDescription } : scene
            )
        );
    } catch (e) {
        console.error("Error extending scene:", e);
        handleApiError(e);
    } finally {
        setExtendingSceneId(null);
    }
  }, [extendingSceneId, isAddingScene, movieScenes, movieSynopsis, movieCharacters, fullStory, handleApiError]);

  const handleAddScene = useCallback(async () => {
    if (isAddingScene || extendingSceneId) return;

    setIsAddingScene(true);
    setToast(null);
    try {
        const newScene = await generateNextScene(movieSynopsis, movieCharacters, fullStory, movieScenes);
        setMovieScenes(prevScenes => [...prevScenes, { ...newScene, id: uuidv4() }]);
    } catch (e) {
        console.error("Error adding new scene:", e);
        handleApiError(e);
    } finally {
        setIsAddingScene(false);
    }
  }, [isAddingScene, extendingSceneId, movieScenes, movieSynopsis, movieCharacters, fullStory, handleApiError]);
  
  const handleGeneratePodiumPrompts = useCallback(async () => {
    if (!podiumCoreIdea.trim() || isGeneratingPodiumPrompts) return;
    setIsGeneratingPodiumPrompts(true);
    setError(null);
    setToast(null);
    setPodiumGeneratedPrompts([]);
    try {
        const imageDetails = podiumReferenceImage 
            ? { base64: podiumReferenceImage.base64, mimeType: podiumReferenceImage.mimeType } 
            : null;
        const { prompts } = await generatePodiumPrompts(
            podiumCoreIdea, 
            podiumStyle,
            podiumPromptCount,
            podiumNegativePrompt,
            imageDetails
        );
        setPodiumGeneratedPrompts(prompts);
    } catch (e) {
        handleApiError(e);
    } finally {
        setIsGeneratingPodiumPrompts(false);
    }
  }, [podiumCoreIdea, podiumStyle, isGeneratingPodiumPrompts, handleApiError, podiumPromptCount, podiumNegativePrompt, podiumReferenceImage]);

  const handleUsePodiumPrompt = useCallback((promptToUse: string) => {
    setMode(GeneratorMode.IMAGE);
    setPrompt(promptToUse);
  }, []);


  const renderCurrentMode = () => {
    switch (mode) {
        case GeneratorMode.HOME:
             return (
                <div className="lg:col-span-5">
                    <HomePage setMode={setMode} />
                </div>
            );
        case GeneratorMode.VEO_PROMPT:
            return (
                <>
                    <div className="lg:col-span-2 self-start sticky top-6">
                        <VeoPromptGenerator
                            characters={characters}
                            dialogues={dialogues}
                            environment={environment}
                            onAddCharacter={handleAddCharacter}
                            onRemoveCharacter={handleRemoveCharacter}
                            onUpdateCharacter={handleUpdateCharacter}
                            onAddDialogue={handleAddDialogue}
                            onRemoveDialogue={handleRemoveDialogue}
                            onUpdateDialogue={handleUpdateDialogue}
                            setEnvironment={setEnvironment}
                        />
                    </div>
                    <div className="lg:col-span-3 min-w-0">
                        <VeoPromptOutput
                            prompts={veoPrompts}
                            isTranslating={isTranslating}
                        />
                    </div>
                </>
            );
        case GeneratorMode.IMAGE_TAGGER:
            return (
                <div className="lg:col-span-5">
                    <BulkImageTagger
                        images={taggedImages}
                        setImages={setTaggedImages}
                        onStartTagging={handleTagImages}
                        isTagging={isTagging}
                        onError={handleApiError}
                    />
                </div>
            );
        case GeneratorMode.MOVIE_PROMPT:
            return (
                <div className="lg:col-span-5">
                    <MoviePromptGenerator 
                        title={movieTitle}
                        setTitle={setMovieTitle}
                        genre={movieGenre}
                        setGenre={setMovieGenre}
                        synopsis={movieSynopsis}
                        fullStory={fullStory}
                        characters={movieCharacters}
                        scenes={movieScenes}
                        onGenerate={handleGenerateMovieScript}
                        onExtendScene={handleExtendScene}
                        onAddScene={handleAddScene}
                        loadingState={loadingState}
                        loadingMessage={loadingMessage}
                        error={error}
                        extendingSceneId={extendingSceneId}
                        isAddingScene={isAddingScene}
                    />
                </div>
            );
        case GeneratorMode.PODIUM_PROMPTS:
            return (
                <div className="lg:col-span-5">
                    <PodiumPromptGenerator
                        coreIdea={podiumCoreIdea}
                        setCoreIdea={setPodiumCoreIdea}
                        style={podiumStyle}
                        setStyle={setPodiumStyle}
                        promptCount={podiumPromptCount}
                        setPromptCount={setPodiumPromptCount}
                        negativePrompt={podiumNegativePrompt}
                        setNegativePrompt={setPodiumNegativePrompt}
                        referenceImage={podiumReferenceImage}
                        setReferenceImage={setPodiumReferenceImage}
                        generatedPrompts={podiumGeneratedPrompts}
                        onGenerate={handleGeneratePodiumPrompts}
                        isGenerating={isGeneratingPodiumPrompts}
                        onUsePrompt={handleUsePodiumPrompt}
                        onError={handleApiError}
                    />
                </div>
            );
        case GeneratorMode.IMAGE:
        case GeneratorMode.VIDEO:
        default:
            return (
                <>
                    <div className="lg:col-span-2 self-start sticky top-6">
                        <PromptBuilder
                            mode={mode}
                            prompt={prompt}
                            setPrompt={setPrompt}
                            imageConfig={imageConfig}
                            setImageConfig={setImageConfig}
                            conditioningImage={conditioningImage}
                            setConditioningImage={setConditioningImage}
                            onGenerate={handleGenerate}
                            isLoading={loadingState === LoadingState.GENERATING || loadingState === LoadingState.POLLING}
                            batchProgress={batchProgress}
                            onCancel={handleCancelGeneration}
                            onError={handleApiError}
                        />
                    </div>
                    <div className="lg:col-span-3 min-w-0">
                        <OutputDisplay
                            loadingState={loadingState}
                            loadingMessage={loadingMessage}
                            error={error}
                            generatedImages={generatedImages}
                            generatedVideo={generatedVideo}
                            mode={mode}
                            aspectRatio={imageConfig.aspectRatio}
                            onImageClick={setLightboxImage}
                        />
                    </div>
                </>
            );
    }
  };

  return (
    <div className="min-h-screen flex flex-col p-4 sm:p-6 lg:p-8 font-sans relative">
      <Header 
        mode={mode} 
        setMode={setMode} 
        onOpenSettings={() => setIsSettingsOpen(true)}
        apiKeyStatus={!!apiKey}
      />

      <main className="flex-grow container mx-auto grid grid-cols-1 lg:grid-cols-5 gap-6 mt-6 lg:items-start">
        {renderCurrentMode()}
      </main>
      
      <Footer />

      <SettingsModal 
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSave={handleSaveApiKey}
      />

      <ImageLightbox
        image={lightboxImage}
        onClose={() => setLightboxImage(null)}
      />

      {toast && (
        <Toast 
          message={toast.message}
          action={toast.action}
          onDismiss={() => setToast(null)}
        />
      )}
    </div>
  );
};

export default App;
