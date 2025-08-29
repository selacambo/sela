
import React, { useState, useCallback } from 'react';
import { GlassCard } from '../ui/GlassCard';
import { IMAGE_STYLE_PRESETS } from '../../constants';
import { SparklesIcon } from '../icons/SparklesIcon';
import { CopyIcon } from '../icons/CopyIcon';
import { UploadedImage } from '../../types';
import { ChevronUpIcon } from '../icons/ChevronUpIcon';
import { UploadIcon } from '../icons/UploadIcon';
import { CloseIcon } from '../icons/CloseIcon';

interface PodiumPromptGeneratorProps {
    coreIdea: string;
    setCoreIdea: (idea: string) => void;
    style: string;
    setStyle: (style: string) => void;
    promptCount: number;
    setPromptCount: (count: number) => void;
    negativePrompt: string;
    setNegativePrompt: (prompt: string) => void;
    referenceImage: UploadedImage | null;
    setReferenceImage: (image: UploadedImage | null) => void;
    generatedPrompts: string[];
    onGenerate: () => void;
    isGenerating: boolean;
    onUsePrompt: (prompt: string) => void;
    onError: (error: unknown) => void;
}

const CollapsibleSection: React.FC<{ title: string, children: React.ReactNode, defaultOpen?: boolean }> = ({ title, children, defaultOpen = true }) => {
    const [isOpen, setIsOpen] = useState(defaultOpen);

    return (
        <div className="border-t border-white/10 first:border-t-0">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full flex justify-between items-center py-3 px-4 text-left"
            >
                <h2 className="text-md font-semibold text-slate-200">{title}</h2>
                <ChevronUpIcon className={`w-5 h-5 text-slate-400 transition-transform duration-300 ${!isOpen ? 'rotate-180' : ''}`} />
            </button>
            {isOpen && <div className="pb-4 px-4 space-y-4">{children}</div>}
        </div>
    );
};

const ReferenceImageUploader: React.FC<{ 
    image: UploadedImage | null;
    setImage: (file: UploadedImage | null) => void 
}> = ({ image, setImage }) => {
  const handleFileChange = useCallback((files: FileList | null) => {
    const file = files?.[0];
    if (file && file.size <= 10 * 1024 * 1024) { // 10MB limit
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = (reader.result as string).split(',')[1];
        setImage({file, base64: base64String, mimeType: file.type});
      };
      reader.readAsDataURL(file);
    } else if (file) {
      alert("File size exceeds 10MB.");
    }
  }, [setImage]);

  const onDragOver = (e: React.DragEvent<HTMLDivElement>) => e.preventDefault();
  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    handleFileChange(e.dataTransfer.files);
  };

  if (image) {
    return (
        <div className="relative group">
            <img src={URL.createObjectURL(image.file)} alt="Reference Preview" className="w-full rounded-lg border border-white/10" />
            <button 
                onClick={() => setImage(null)}
                className="absolute top-2 right-2 p-1.5 bg-black/50 rounded-full text-slate-300 hover:bg-black/80 hover:text-white transition-all duration-200 opacity-0 group-hover:opacity-100"
                aria-label="Remove image"
            >
                <CloseIcon className="w-5 h-5"/>
            </button>
        </div>
    )
  }

  return (
    <div 
    onDragOver={onDragOver}
    onDrop={onDrop}
    className="mt-1 flex justify-center p-6 bg-[#101013] border-2 border-white/10 border-dashed rounded-xl transition-colors hover:border-purple-400/50">
      <div className="space-y-2 text-center">
        <UploadIcon className="mx-auto h-10 w-10 text-slate-500"/>
        <div className="flex text-sm text-slate-400 justify-center items-center">
          <label htmlFor="ref-image-upload" className="relative cursor-pointer bg-slate-700/80 rounded-md font-medium text-purple-300 hover:text-purple-200 px-3 py-1.5 transition-colors focus-within:outline-none focus-within:ring-2 focus-within:ring-purple-500 focus-within:ring-offset-2 focus-within:ring-offset-[#101013]">
            <span>Upload a file</span>
            <input id="ref-image-upload" name="ref-image-upload" type="file" className="sr-only" accept="image/png, image/jpeg" onChange={(e) => handleFileChange(e.target.files)} />
          </label>
          <p className="pl-2">or drag and drop</p>
        </div>
        <p className="text-xs text-slate-500">PNG, JPG up to 10MB</p>
      </div>
    </div>
  );
};


const StyleSelector: React.FC<{ selectedStyle: string, onSelect: (style: string) => void }> = ({ selectedStyle, onSelect }) => {
    return (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2">
            {IMAGE_STYLE_PRESETS.map(style => (
                <button
                    key={style.name}
                    onClick={() => onSelect(style.name)}
                    className={`flex flex-col items-center text-center space-y-2 p-3 rounded-lg border text-sm transition-all duration-200 group ${
                      selectedStyle === style.name
                      ? 'bg-[#2a2a32] border-slate-400 text-slate-100'
                      : 'bg-[#101013] border-white/10 text-slate-300 hover:bg-white/5 hover:border-slate-500'
                    }`}
                >
                    <style.icon className={`w-6 h-6 flex-shrink-0 transition-colors ${selectedStyle === style.name ? 'text-slate-100' : 'text-slate-400 group-hover:text-slate-200'}`} />
                    <span className="truncate text-xs w-full">{style.name}</span>
                </button>
            ))}
        </div>
    );
};

export const PodiumPromptGenerator: React.FC<PodiumPromptGeneratorProps> = ({
    coreIdea, setCoreIdea, style, setStyle, promptCount, setPromptCount,
    negativePrompt, setNegativePrompt, referenceImage, setReferenceImage,
    generatedPrompts, onGenerate, isGenerating, onUsePrompt
}) => {
    const [copiedPrompt, setCopiedPrompt] = useState<string | null>(null);

    const handleCopy = (prompt: string) => {
        navigator.clipboard.writeText(prompt);
        setCopiedPrompt(prompt);
        setTimeout(() => setCopiedPrompt(null), 2000);
    };
    
    const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = parseInt(e.target.value, 10);
        if (!isNaN(value)) {
            setPromptCount(Math.max(1, Math.min(20, value)));
        } else if (e.target.value === '') {
            setPromptCount(1);
        }
    };

    return (
        <GlassCard>
            <div className="p-5 flex flex-col space-y-6">
                <div>
                    <h1 className="text-2xl font-bold text-slate-100">Podium Prompts</h1>
                    <p className="text-slate-400 mt-1 text-sm">Generate a variety of creative prompts from a single idea.</p>
                </div>
                
                <div className="space-y-4">
                    <div>
                        <label htmlFor="core-idea" className="block text-sm font-medium text-slate-300 mb-1.5">Core Idea</label>
                        <input
                            id="core-idea"
                            type="text"
                            value={coreIdea}
                            onChange={e => setCoreIdea(e.target.value)}
                            placeholder="e.g., A cat exploring a cyberpunk city"
                            className="w-full bg-[#101013] border border-white/10 rounded-lg py-2.5 px-4 text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm transition-colors"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-300 mb-1.5">Select a Style</label>
                        <StyleSelector selectedStyle={style} onSelect={setStyle} />
                    </div>
                </div>

                <div className="bg-[#101013] rounded-lg border border-white/10">
                    <CollapsibleSection title="Advanced Options" defaultOpen={false}>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="md:col-span-1">
                                <label htmlFor="prompt-count" className="block text-sm font-medium text-slate-300 mb-1.5">Number of Prompts</label>
                                 <input
                                    type="number"
                                    id="prompt-count"
                                    min="1"
                                    max="20"
                                    value={promptCount}
                                    onChange={handleNumberChange}
                                    className="w-full bg-[#0d0d12] border border-white/10 rounded-lg py-2 px-3 text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                />
                            </div>
                            <div className="md:col-span-2">
                                <label htmlFor="negative-prompt" className="block text-sm font-medium text-slate-300 mb-1.5">Negative Prompt (Optional)</label>
                                <input
                                    id="negative-prompt"
                                    type="text"
                                    value={negativePrompt}
                                    onChange={e => setNegativePrompt(e.target.value)}
                                    placeholder="e.g., blurry, text, watermark"
                                    className="w-full bg-[#0d0d12] border border-white/10 rounded-lg py-2 px-3 text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm transition-colors"
                                />
                            </div>
                        </div>
                    </CollapsibleSection>
                    <CollapsibleSection title="Reference Image (Optional)" defaultOpen={false}>
                        <ReferenceImageUploader image={referenceImage} setImage={setReferenceImage} />
                    </CollapsibleSection>
                </div>

                <div>
                    <button
                        onClick={onGenerate}
                        disabled={isGenerating || !coreIdea.trim()}
                        className="w-full flex items-center justify-center py-3 px-4 rounded-xl text-lg font-semibold text-white transition-all duration-300 ease-in-out focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#16161a] focus:ring-purple-500 bg-[#3A3549] hover:bg-[#4a455c] disabled:bg-slate-700/50 disabled:cursor-not-allowed"
                    >
                         {isGenerating ? (
                            <svg className="animate-spin -ml-1 mr-3 h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                          ) : (
                            <SparklesIcon className="w-6 h-6 mr-2.5" />
                          )}
                        {isGenerating ? 'Generating...' : `Generate ${promptCount} Prompt${promptCount > 1 ? 's' : ''}`}
                    </button>
                </div>

                {generatedPrompts.length > 0 && (
                    <div className="space-y-3 pt-4 border-t border-white/10">
                        <h2 className="text-lg font-semibold text-slate-200">Generated Prompts:</h2>
                        {generatedPrompts.map((prompt, index) => (
                            <div key={index} className="bg-[#101013] rounded-lg border border-white/10 p-3 flex items-center justify-between gap-2">
                                <p className="text-sm text-slate-300 flex-grow">{prompt}</p>
                                <div className="flex-shrink-0 flex items-center space-x-2">
                                    <button 
                                        onClick={() => handleCopy(prompt)} 
                                        className="p-2 text-slate-400 hover:text-purple-300 rounded-md hover:bg-purple-500/10"
                                        aria-label={copiedPrompt === prompt ? 'Copied to clipboard' : 'Copy prompt'}
                                        title={copiedPrompt === prompt ? 'Copied!' : 'Copy'}
                                    >
                                        <CopyIcon className="w-4 h-4" />
                                    </button>
                                    <button 
                                        onClick={() => onUsePrompt(prompt)} 
                                        className="px-3 py-1.5 text-xs font-semibold text-white bg-purple-600 hover:bg-purple-500 rounded-md transition-colors"
                                    >
                                        Use Prompt
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </GlassCard>
    );
};
