import React, { useState, useCallback } from 'react';
import { ImageFile } from './types';
import { generateCompositeImage } from './services/geminiService';
import { DownloadIcon, LoadingSpinner, PersonIcon, SparklesIcon } from './components/icons';

// Helper to convert file to base64
const toBase64 = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve((reader.result as string).split(',')[1]);
        reader.onerror = (error) => reject(error);
    });


const ImageUpload = ({ image, onImageUpload, gender }: { image: ImageFile | null; onImageUpload: (file: ImageFile) => void; gender: 'male' | 'female' }) => {
    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            const base64 = await toBase64(file);
            onImageUpload({ name: file.name, base64, type: file.type });
        }
    };

    const handleDrop = useCallback(async (event: React.DragEvent<HTMLLabelElement>) => {
        event.preventDefault();
        event.stopPropagation();
        const file = event.dataTransfer.files?.[0];
        if (file) {
            const base64 = await toBase64(file);
            onImageUpload({ name: file.name, base64, type: file.type });
        }
    }, [onImageUpload]);

    const handleDragOver = (event: React.DragEvent<HTMLLabelElement>) => {
        event.preventDefault();
        event.stopPropagation();
    };

    return (
        <div className="w-full md:w-1/2 p-2">
            <div className="bg-slate-800/50 border-2 border-dashed border-slate-600 rounded-2xl p-4 text-center aspect-square flex flex-col items-center justify-center transition-all duration-300 hover:border-sky-400 hover:bg-slate-800">
                <label onDrop={handleDrop} onDragOver={handleDragOver} className="cursor-pointer w-full h-full flex flex-col items-center justify-center">
                    {image ? (
                        <img src={`data:${image.type};base64,${image.base64}`} alt={gender} className="max-h-full max-w-full object-contain rounded-lg" />
                    ) : (
                        <>
                            <PersonIcon gender={gender} />
                            <p className="mt-2 text-slate-400">
                                Drag & drop or click to upload <span className="capitalize">{gender}</span> reference
                            </p>
                        </>
                    )}
                    <input type="file" accept="image/png, image/jpeg" className="hidden" onChange={handleFileChange} />
                </label>
            </div>
        </div>
    );
};

export default function App() {
    const [maleImage, setMaleImage] = useState<ImageFile | null>(null);
    const [femaleImage, setFemaleImage] = useState<ImageFile | null>(null);
    const [generatedImage, setGeneratedImage] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleGenerate = async () => {
        if (!maleImage || !femaleImage) {
            setError("Please upload both reference images.");
            return;
        }
        setIsLoading(true);
        setError(null);
        setGeneratedImage(null);

        try {
            const resultBase64 = await generateCompositeImage(maleImage, femaleImage);
            setGeneratedImage(resultBase64);
        } catch (err) {
            setError(err instanceof Error ? err.message : "An unknown error occurred.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleDownload = () => {
        if (!generatedImage) return;
        const link = document.createElement('a');
        link.href = `data:image/png;base64,${generatedImage}`;
        link.download = 'composite_image.png';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="bg-slate-900 text-slate-200 min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8">
            <div className="w-full max-w-5xl mx-auto">
                <header className="text-center mb-6">
                    <h1 className="text-3xl sm:text-4xl font-bold text-sky-400">Photorealistic Composite</h1>
                    <p className="text-slate-400 mt-2">Upload two reference images to generate a composite.</p>
                </header>
                
                <main className="bg-slate-800/30 backdrop-blur-sm border border-slate-700 rounded-3xl shadow-2xl p-6">
                    <div className="flex flex-col md:flex-row md:space-x-4 mb-6">
                        <ImageUpload image={maleImage} onImageUpload={setMaleImage} gender="male" />
                        <ImageUpload image={femaleImage} onImageUpload={setFemaleImage} gender="female" />
                    </div>

                    <div className="text-center mb-6">
                        <button
                            onClick={handleGenerate}
                            disabled={!maleImage || !femaleImage || isLoading}
                            className="bg-sky-500 hover:bg-sky-600 disabled:bg-slate-600 disabled:cursor-not-allowed text-white font-bold py-3 px-8 rounded-full transition-all duration-300 transform hover:scale-105 shadow-lg shadow-sky-500/20 disabled:shadow-none"
                        >
                            {isLoading ? 'Generating...' : 'Generate Image'}
                        </button>
                    </div>

                    <div className="bg-slate-900/50 border-2 border-slate-700 rounded-2xl p-4 text-center min-h-[300px] flex flex-col items-center justify-center">
                        {isLoading && <LoadingSpinner />}
                        {error && <p className="text-red-400">{error}</p>}
                        {generatedImage && (
                            <div className="flex flex-col items-center">
                                <img src={`data:image/png;base64,${generatedImage}`} alt="Generated composite" className="max-h-[400px] max-w-full object-contain rounded-lg shadow-2xl mb-4" />
                                <button onClick={handleDownload} className="flex items-center justify-center bg-green-500 hover:bg-green-600 text-white font-bold py-2 px-6 rounded-full transition-all duration-300">
                                    <DownloadIcon />
                                    Download Image
                                </button>
                            </div>
                        )}
                        {!isLoading && !error && !generatedImage && (
                            <div className="text-slate-500">
                                <SparklesIcon />
                                <p className="mt-2">Your composite image will appear here.</p>
                            </div>
                        )}
                    </div>
                </main>
                 <footer className="text-center text-slate-500 text-sm mt-6">
                    <p>Powered by Gemini</p>
                </footer>
            </div>
        </div>
    );
}
