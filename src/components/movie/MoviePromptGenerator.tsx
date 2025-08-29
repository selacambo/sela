

import React, { useState } from 'react';
import { GlassCard } from '../ui/GlassCard';
import { MovieCharacter, MovieScene, LoadingState } from '../../types';
import { CopyIcon } from '../icons/CopyIcon';
import { ChevronUpIcon } from '../icons/ChevronUpIcon';
import { ErrorIcon } from '../icons/ErrorIcon';
import { CustomSelect } from '../ui/CustomSelect';
import { MOVIE_GENRE_OPTIONS } from '../../constants';
import { SparklesIcon } from '../icons/SparklesIcon';
import { PlusIcon } from '../icons/PlusIcon';

interface MoviePromptGeneratorProps {
  title: string;
  setTitle: (title: string) => void;
  genre: string;
  setGenre: (genre: string) => void;
  synopsis: string;
  fullStory: string;
  characters: MovieCharacter[];
  scenes: MovieScene[];
  onGenerate: () => void;
  onExtendScene: (sceneId: string) => void;
  onAddScene: () => void;
  loadingState: LoadingState;
  loadingMessage: string;
  error: string | null;
  extendingSceneId: string | null;
  isAddingScene: boolean;
}

const CollapsibleSection: React.FC<{ title: string, children: React.ReactNode, defaultOpen?: boolean }> = ({ title, children, defaultOpen = true }) => {
    const [isOpen, setIsOpen] = useState(defaultOpen);

    return (
        <div className="border-b border-white/10 last:border-b-0">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full flex justify-between items-center py-4 text-left"
            >
                <h2 className="text-xl font-bold text-slate-100">{title}</h2>
                <ChevronUpIcon className={`w-6 h-6 text-slate-400 transition-transform duration-300 ${!isOpen ? 'rotate-180' : ''}`} />
            </button>
            {isOpen && <div className="pb-6 space-y-4">{children}</div>}
        </div>
    );
};

const CopyButton: React.FC<{ text: string }> = ({ text }) => {
    const [copied, setCopied] = useState(false);
    const handleCopy = () => {
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };
    return (
        <button onClick={handleCopy} className="text-xs text-slate-400 hover:text-purple-300 flex items-center transition-colors">
            <CopyIcon className="w-4 h-4 mr-1.5" />
            {copied ? 'Copied!' : 'Copy'}
        </button>
    );
};


export const MoviePromptGenerator: React.FC<MoviePromptGeneratorProps> = ({
  title, setTitle, genre, setGenre, synopsis, fullStory, characters, scenes, 
  onGenerate, onExtendScene, onAddScene, loadingState, loadingMessage, error, extendingSceneId, isAddingScene
}) => {
    
    const isLoading = loadingState === LoadingState.GENERATING;

    const fullPromptText = () => {
        let fullText = `Movie Synopsis:\n${synopsis}\n\n`;
        fullText += `Full Story:\n${fullStory}\n\n`;
        fullText += "Characters:\n";
        characters.forEach(c => {
            fullText += `- ${c.name}: ${c.description}\n`;
        });
        fullText += "\nScenes:\n";
        scenes.forEach(s => {
            fullText += `\nScene ${s.scene_number}:\n${s.description}\n`;
        });
        return fullText;
    };
    
    const renderContent = () => {
        if (isLoading) {
             return (
                <div className="flex flex-col items-center justify-center h-64 text-center p-6">
                    <svg className="animate-spin h-10 w-10 text-purple-400 mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <p className="text-lg font-medium text-slate-200">{loadingMessage}</p>
                    <p className="text-sm text-slate-400 mt-1">The AI is crafting your story...</p>
                </div>
            )
        }
        if (error) {
             return (
                <div className="flex flex-col items-center justify-center h-64 text-center p-6">
                     <div className="p-6 bg-red-900/30 rounded-lg border border-red-400/20">
                        <ErrorIcon className="h-12 w-12 text-red-400 mb-4 mx-auto" />
                        <h3 className="text-xl font-semibold text-red-300">An Error Occurred</h3>
                        <p className="text-red-400 mt-2 max-w-md break-words">{error}</p>
                     </div>
                </div>
            );
        }

        if (loadingState === LoadingState.SUCCESS && synopsis) {
            return (
                <div className="mt-6 space-y-4">
                    <div className="flex justify-end">
                        <CopyButton text={fullPromptText()} />
                    </div>

                    <CollapsibleSection title="Synopsis">
                        <p className="text-slate-300 text-sm leading-relaxed">{synopsis}</p>
                    </CollapsibleSection>

                    <CollapsibleSection title="Full Story">
                        <p className="text-slate-300 text-sm leading-relaxed whitespace-pre-wrap">{fullStory}</p>
                    </CollapsibleSection>
                    
                    <CollapsibleSection title="Characters">
                        {characters.map(char => (
                            <div key={char.name} className="p-4 bg-[#101013] rounded-lg border border-white/10">
                                <h4 className="font-bold text-slate-100">{char.name}</h4>
                                <p className="text-slate-400 text-sm mt-1">{char.description}</p>
                            </div>
                        ))}
                    </CollapsibleSection>

                    <CollapsibleSection title="Scene Breakdown">
                         {scenes.map(scene => (
                            <div key={scene.id} className="p-4 bg-[#101013] rounded-lg border border-white/10">
                                <div className="flex justify-between items-center mb-2">
                                    <h4 className="font-bold text-slate-100">Scene {scene.scene_number}</h4>
                                    <CopyButton text={scene.description} />
                                </div>
                                <p className="text-slate-400 text-sm mt-2 whitespace-pre-wrap">{scene.description}</p>
                                <div className="mt-4 pt-4 border-t border-white/10 flex justify-end">
                                    <button
                                        onClick={() => onExtendScene(scene.id)}
                                        disabled={!!extendingSceneId || isAddingScene}
                                        className="flex items-center text-xs font-semibold text-purple-300 hover:text-purple-200 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors"
                                    >
                                        {extendingSceneId === scene.id ? (
                                             <svg className="animate-spin -ml-1 mr-2 h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                            </svg>
                                        ) : (
                                            <SparklesIcon className="w-4 h-4 mr-1.5" />
                                        )}
                                        {extendingSceneId === scene.id ? 'Extending...' : 'Extend Scene'}
                                    </button>
                                </div>
                            </div>
                        ))}
                        <div className="mt-4">
                            <button
                                onClick={onAddScene}
                                disabled={isLoading || !!extendingSceneId || isAddingScene}
                                className="w-full flex items-center justify-center py-2.5 text-sm font-semibold text-purple-300 bg-purple-500/10 rounded-lg hover:bg-purple-500/20 transition-colors disabled:bg-slate-800/50 disabled:text-slate-500 disabled:cursor-not-allowed"
                            >
                                {isAddingScene ? (
                                    <>
                                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        {`Generating Scene ${scenes.length + 1}...`}
                                    </>
                                ) : (
                                    <>
                                        <PlusIcon className="w-5 h-5 mr-2" />
                                        Generate Next Scene
                                    </>
                                )}
                            </button>
                        </div>
                    </CollapsibleSection>
                </div>
            )
        }
        
        return (
            <div className="text-center py-12 text-slate-500">
                <p>Enter a movie title to generate a full story prompt.</p>
            </div>
        )
    }

  return (
    <GlassCard>
      <div className="p-5">
        <h1 className="text-2xl font-bold text-slate-100">Movie Studio</h1>
        <p className="text-slate-400 mb-5 text-sm">Generate a synopsis, characters, and scene breakdown from a single title.</p>
        
        <div className="flex flex-col sm:flex-row items-center space-y-3 sm:space-y-0 sm:space-x-3">
            <input 
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="Enter your movie title..."
                className="w-full bg-[#101013] border border-white/10 rounded-lg py-2.5 px-4 text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm transition-colors"
            />
             <div className="w-full sm:w-56 flex-shrink-0">
                <CustomSelect
                    value={genre}
                    options={MOVIE_GENRE_OPTIONS}
                    onChange={setGenre}
                />
            </div>
            <button
                onClick={onGenerate}
                disabled={isLoading || !title.trim()}
                className="w-full sm:w-auto px-6 py-2.5 rounded-lg text-sm font-semibold text-white bg-purple-600 hover:bg-purple-500 transition-colors disabled:bg-slate-700/50 disabled:cursor-not-allowed flex-shrink-0"
            >
                {isLoading ? 'Generating...' : 'Generate Story'}
            </button>
        </div>

        {renderContent()}

      </div>
    </GlassCard>
  );
};