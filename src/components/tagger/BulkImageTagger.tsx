
import React, { useCallback, useMemo } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { TaggedImage } from '../../types';
import { GlassCard } from '../ui/GlassCard';
import { UploadIcon } from '../icons/UploadIcon';
import { CsvIcon } from '../icons/CsvIcon';
import { ErrorIcon } from '../icons/ErrorIcon';

interface BulkImageTaggerProps {
  images: TaggedImage[];
  setImages: React.Dispatch<React.SetStateAction<TaggedImage[]>>;
  onStartTagging: () => void;
  isTagging: boolean;
  onError: (error: unknown) => void;
}

const ImageUploader: React.FC<{ onUpload: (files: File[]) => void }> = ({ onUpload }) => {
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      onUpload(Array.from(e.target.files));
      e.target.value = '';
    }
  };

  const onDragOver = (e: React.DragEvent<HTMLDivElement>) => e.preventDefault();
  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    onUpload(Array.from(e.dataTransfer.files));
  };

  return (
    <div
      onDragOver={onDragOver}
      onDrop={onDrop}
      className="mt-1 flex justify-center p-10 bg-[#101013] border-2 border-white/10 border-dashed rounded-xl transition-colors hover:border-purple-400/50"
    >
      <div className="space-y-2 text-center">
        <UploadIcon className="mx-auto h-12 w-12 text-slate-500" />
        <div className="flex text-sm text-slate-400 justify-center items-center">
          <label htmlFor="image-tag-upload" className="relative cursor-pointer bg-slate-700/80 rounded-md font-medium text-purple-300 hover:text-purple-200 px-3 py-1.5 transition-colors focus-within:outline-none focus-within:ring-2 focus-within:ring-purple-500 focus-within:ring-offset-2 focus-within:ring-offset-[#101013]">
            <span>Choose files</span>
            <input id="image-tag-upload" name="image-tag-upload" type="file" className="sr-only" accept="image/png, image/jpeg" multiple onChange={handleFileChange} />
          </label>
          <p className="pl-2">or drag and drop</p>
        </div>
        <p className="text-xs text-slate-500">PNG, JPG files are supported</p>
      </div>
    </div>
  );
};

const FormField: React.FC<{ label: string, children: React.ReactNode, htmlFor: string }> = ({ label, children, htmlFor }) => (
    <div>
        <label htmlFor={htmlFor} className="block text-xs font-medium text-slate-400 mb-1">{label}</label>
        {children}
    </div>
);

const MetadataInput: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = (props) => (
    <input
        {...props}
        className="w-full bg-[#0d0d12] border border-white/10 rounded-md py-1.5 px-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm transition-colors"
    />
);

const MetadataTextarea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement>> = (props) => (
    <textarea
        {...props}
        className="w-full bg-[#0d0d12] border border-white/10 rounded-md py-1.5 px-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm transition-colors resize-none"
    />
);


const ImageCard: React.FC<{ image: TaggedImage, onUpdate: (id: string, field: keyof TaggedImage, value: any) => void }> = ({ image, onUpdate }) => {
    
    const handleTagsChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const tagsArray = e.target.value.split(',').map(t => t.trim()).filter(Boolean);
        onUpdate(image.id, 'tags', tagsArray);
    };

    return (
        <div className={`bg-[#101013] rounded-lg border border-white/10 overflow-hidden flex flex-col relative ${image.status === 'ERROR' ? 'border-red-500/50' : ''}`}>
            {image.status === 'TAGGING' && (
                <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-10">
                    <svg className="animate-spin h-8 w-8 text-purple-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                </div>
            )}
             {image.status === 'ERROR' && (
                <div className="absolute top-2 right-2 text-red-400 z-10" title="Tagging failed">
                   <ErrorIcon className="w-5 h-5"/>
                </div>
            )}
            
            <img src={URL.createObjectURL(image.file)} alt={image.file.name} className="w-full h-40 object-cover" />
            <div className="p-3 flex flex-col flex-grow space-y-2">
                <p className="text-xs text-slate-400 break-all" title={image.file.name}>{image.file.name}</p>
                <FormField label="Title" htmlFor={`title-${image.id}`}>
                    <MetadataInput 
                        id={`title-${image.id}`}
                        value={image.title} 
                        onChange={e => onUpdate(image.id, 'title', e.target.value)}
                        placeholder="A descriptive title..."
                    />
                </FormField>
                <FormField label="Keywords (comma-separated)" htmlFor={`keywords-${image.id}`}>
                    <MetadataTextarea 
                        id={`keywords-${image.id}`}
                        rows={3}
                        value={image.tags.join(', ')} 
                        onChange={handleTagsChange}
                        placeholder="tag1, tag2, tag3..."
                    />
                </FormField>
                <div className="grid grid-cols-2 gap-2 pt-1">
                    <FormField label="Category" htmlFor={`category-${image.id}`}>
                        <MetadataInput 
                            id={`category-${image.id}`}
                            value={image.category} 
                            onChange={e => onUpdate(image.id, 'category', e.target.value)}
                            placeholder="e.g., 1234 or People"
                        />
                    </FormField>
                    <FormField label="Releases" htmlFor={`releases-${image.id}`}>
                        <MetadataInput 
                            id={`releases-${image.id}`}
                            value={image.releases} 
                            onChange={e => onUpdate(image.id, 'releases', e.target.value)}
                            placeholder="Model Release.pdf"
                        />
                    </FormField>
                </div>
            </div>
        </div>
    );
}

export const BulkImageTagger: React.FC<BulkImageTaggerProps> = ({ images, setImages, onStartTagging, isTagging, onError }) => {

    const handleUpload = useCallback((files: File[]) => {
        const newImages: TaggedImage[] = files
            .filter(file => /\.(jpe?g|png)$/i.test(file.name))
            .map(file => {
                const id = uuidv4();
                return { 
                    id, 
                    file, 
                    base64: '', 
                    status: 'PENDING', 
                    title: '', 
                    tags: [], 
                    category: '', 
                    releases: '' 
                };
            });
        
        newImages.forEach(newImage => {
            const reader = new FileReader();
            reader.onloadend = () => {
                const base64 = (reader.result as string).split(',')[1];
                setImages(prev => prev.map(img => img.id === newImage.id ? { ...img, base64 } : img));
            };
            reader.readAsDataURL(newImage.file);
        });

        setImages(prev => [...prev, ...newImages]);
    }, [setImages]);

    const handleUpdateImage = (id: string, field: keyof TaggedImage, value: any) => {
        setImages(prev => prev.map(img => img.id === id ? { ...img, [field]: value } : img));
    };

    const handleExport = () => {
        if (images.length === 0) {
            onError(new Error("No images to export."));
            return;
        }
        
        let csvContent = "data:text/csv;charset=utf-8,Filename,Title,Keywords,Category,Releases\n";
        images.forEach(image => {
            const keywords = image.tags.join(',');
            const row = `"${image.file.name}","${image.title}","${keywords}","${image.category}","${image.releases}"`;
            csvContent += row + "\r\n";
        });
        
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "adobe_stock_metadata.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const pendingImagesCount = useMemo(() => images.filter(img => img.status === 'PENDING').length, [images]);

  return (
    <GlassCard>
      <div className="p-5">
        <h1 className="text-2xl font-bold text-slate-100">Bulk Image Tagger</h1>
        <p className="text-slate-400 mb-5 text-sm">Upload images, let AI generate metadata, then edit and export for Adobe Stock.</p>
        
        <ImageUploader onUpload={handleUpload} />

        {images.length > 0 && (
            <div className="mt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <p className="text-sm text-slate-400">{images.length} image{images.length !== 1 ? 's' : ''} loaded. {pendingImagesCount > 0 ? `${pendingImagesCount} pending.` : ''}</p>
                <div className="flex items-center space-x-3">
                    <button
                        onClick={onStartTagging}
                        disabled={isTagging || pendingImagesCount === 0}
                        className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-purple-600 hover:bg-purple-500 transition-colors disabled:bg-slate-700/50 disabled:cursor-not-allowed"
                    >
                        {isTagging ? 'Tagging...' : 'Start Tagging'}
                    </button>
                     <button
                        onClick={handleExport}
                        disabled={images.length === 0}
                        className="flex items-center px-4 py-2 rounded-lg text-sm font-semibold text-slate-200 bg-slate-700/50 hover:bg-slate-700/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <CsvIcon className="w-5 h-5 mr-2" />
                        Export to CSV
                    </button>
                </div>
            </div>
        )}
        
        {images.length > 0 && (
             <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mt-6">
                {images.map(image => (
                   <ImageCard key={image.id} image={image} onUpdate={handleUpdateImage} />
                ))}
            </div>
        )}
      </div>
    </GlassCard>
  );
};
