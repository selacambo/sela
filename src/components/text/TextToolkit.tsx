
import React, { useState, useCallback } from 'react';
import { GlassCard } from '../ui/GlassCard';
import { PromptCreatorInputs, UploadedImage } from '../../types';
import { LIGHTING_OPTIONS, CAMERA_ANGLE_OPTIONS, IMAGE_STYLE_PRESETS, COMPOSITION_OPTIONS } from '../../constants';
import { CopyIcon } from '../icons/CopyIcon';
import { SparklesIcon } from '../icons/SparklesIcon';
import { CustomSelect } from '../ui/CustomSelect';
import { ChevronUpIcon } from '../icons/ChevronUpIcon';
import { UploadIcon } from '../icons/UploadIcon';
import { CloseIcon } from '../icons/CloseIcon';

interface PromptCreatorProps {
    inputs: PromptCreatorInputs;
    setInputs: (inputs: PromptCreatorInputs) => void;
    generatedPrompt: string;
    onEnhance: () => void;
    isEnhancing: boolean;
    image: UploadedImage | null;
    setImage: (file: UploadedImage | null) => void;
    onGenerate: () => void;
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

const FormField: React.FC<{ label: string, children: React.ReactNode }> = ({ label, children }) => (
    <div>
        <label className="block text-sm font-medium text-slate-300 mb-1.5">{label}</label>
        {children}
    </div>
);

const TextInput: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = (props) => (
    <input
        type="text"
        {...props}
        className="w-full bg-[#101013] border border-white/10 rounded-lg py-2 px-3 text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm transition-colors"
    />
);

const TextArea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement>> = (props) => (
    <textarea
        {...props}
        className="w-full bg-[#101013] border border-white/10 rounded-lg py-2 px-3 text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm transition-colors resize-y"
    />
);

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


export const PromptCreator: React.FC<PromptCreatorProps> = ({ 
    inputs, setInputs, generatedPrompt, onEnhance, isEnhancing, image, setImage, onGenerate
}) => {
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        navigator.clipboard.writeText(generatedPrompt);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleInputChange = (field: keyof PromptCreatorInputs, value: string) => {
        setInputs({ ...inputs, [field]: value });
    };

    const styleNames = IMAGE_STYLE_PRESETS.map(s => s.name);

    return (
        <GlassCard>
            <div className="p-5 flex flex-col space-y-6">
                <div>
                    <h1 className="text-2xl font-bold text-slate-100">Microstock Prompt Creator</h1>
                    <p className="text-slate-400 mt-1 text-sm">Visually construct detailed prompts for AI image generators.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                        <CollapsibleSection title="Subject & Setting" defaultOpen={true}>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <FormField label="Main Subject">
                                    <TextInput value={inputs.subject} onChange={e => handleInputChange('subject', e.target.value)} placeholder="e.g., A majestic lion" />
                                </FormField>
                                <FormField label="Action">
                                    <TextInput value={inputs.action} onChange={e => handleInputChange('action', e.target.value)} placeholder="e.g., roaring on a cliff" />
                                </FormField>
                            </div>
                            <FormField label="Location / Environment">
                                <TextInput value={inputs.location} onChange={e => handleInputChange('location', e.target.value)} placeholder="e.g., the Serengeti plains" />
                            </FormField>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <FormField label="Time of Day">
                                    <TextInput value={inputs.timeOfDay} onChange={e => handleInputChange('timeOfDay', e.target.value)} placeholder="e.g., at sunset" />
                                </FormField>
                                <FormField label="Weather">
                                    <TextInput value={inputs.weather} onChange={e => handleInputChange('weather', e.target.value)} placeholder="e.g., clear skies" />
                                </FormField>
                            </div>
                        </CollapsibleSection>

                        <CollapsibleSection title="Style & Composition" defaultOpen={true}>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <FormField label="Style">
                                    <CustomSelect options={styleNames} value={inputs.style} onChange={val => handleInputChange('style', val)} />
                                </FormField>
                                <FormField label="Composition">
                                    <CustomSelect options={COMPOSITION_OPTIONS} value={inputs.composition} onChange={val => handleInputChange('composition', val)} />
                                </FormField>
                            </div>
                             <FormField label="Camera Angle">
                                <CustomSelect options={CAMERA_ANGLE_OPTIONS} value={inputs.cameraAngle} onChange={val => handleInputChange('cameraAngle', val)} />
                            </FormField>
                            <FormField label="Lighting">
                                <CustomSelect options={LIGHTING_OPTIONS} value={inputs.lighting} onChange={val => handleInputChange('lighting', val)} />
                            </FormField>
                             <FormField label="Color Palette">
                                <TextInput value={inputs.colorPalette} onChange={e => handleInputChange('colorPalette', e.target.value)} placeholder="e.g., vibrant oranges and deep purples" />
                            </FormField>
                        </CollapsibleSection>
                        
                        <CollapsibleSection title="Reference Image (Optional)" defaultOpen={false}>
                            <ReferenceImageUploader image={image} setImage={setImage} />
                        </CollapsibleSection>

                        <CollapsibleSection title="Advanced" defaultOpen={false}>
                            <FormField label="Negative Prompt">
                                <TextArea rows={2} value={inputs.negativePrompt} onChange={e => handleInputChange('negativePrompt', e.target.value)} placeholder="e.g., blurry, out of frame, cartoon" />
                            </FormField>
                        </CollapsibleSection>
                    </div>

                    <div className="self-start sticky top-6">
                        <div className="bg-[#101013] rounded-lg border border-white/10 p-4 space-y-4">
                            <h3 className="font-semibold text-slate-200">Generated Prompt</h3>
                            <div className="w-full bg-[#0d0d12] p-3 rounded-md text-slate-300 text-sm whitespace-pre-wrap min-h-[150px] max-h-60 overflow-y-auto">
                                <code>{generatedPrompt || '...'}</code>
                            </div>
                            <div className="flex flex-col sm:flex-row gap-2">
                                <button onClick={handleCopy} className="w-full flex items-center justify-center text-sm font-semibold text-slate-300 bg-slate-700/60 hover:bg-slate-700/90 rounded-md py-2 px-3 transition-colors">
                                    <CopyIcon className="w-4 h-4 mr-2" />
                                    {copied ? 'Copied!' : 'Copy Prompt'}
                                </button>
                                <button 
                                    onClick={onEnhance} 
                                    disabled={isEnhancing || !generatedPrompt}
                                    className="w-full flex items-center justify-center text-sm font-semibold text-purple-200 bg-purple-500/20 hover:bg-purple-500/30 rounded-md py-2 px-3 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <SparklesIcon className="w-4 h-4 mr-2" />
                                    {isEnhancing ? 'Enhancing...' : 'Enhance with AI'}
                                </button>
                            </div>
                             <div className="pt-2">
                                <button 
                                    onClick={onGenerate}
                                    disabled={!generatedPrompt}
                                    className="w-full py-2.5 px-4 rounded-lg text-sm font-semibold text-white bg-purple-600 hover:bg-purple-500 transition-colors disabled:bg-slate-700/50 disabled:cursor-not-allowed"
                                >
                                    Generate with this Prompt
                                </button>
                             </div>
                        </div>
                    </div>
                </div>
            </div>
        </GlassCard>
    );
};
