"use client";

import { Upload as UploadIcon, X, FileWarning } from "lucide-react";
import { useState, useCallback } from "react";
import clsx from "clsx";

interface UploadProps {
    onImageSelect: (file: File) => void;
}

export function Upload({ onImageSelect }: UploadProps) {
    const [isDragging, setIsDragging] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    }, []);

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
    }, []);

    const validateAndSelect = (file: File) => {
        if (!file.type.startsWith("image/")) {
            setError("Por favor, envie apenas imagens (PNG, JPG, WEBP).");
            return;
        }
        setError(null);
        onImageSelect(file);
    };

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);

        if (e.dataTransfer.files?.[0]) {
            validateAndSelect(e.dataTransfer.files[0]);
        }
    }, []);

    const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files?.[0]) {
            validateAndSelect(e.target.files[0]);
        }
    };

    return (
        <div
            className={clsx(
                "w-full h-full flex flex-col items-center justify-center border-2 border-dashed rounded-3xl transition-all duration-300",
                isDragging
                    ? "border-blue-500 bg-blue-500/10 scale-[1.02]"
                    : "border-white/10 hover:border-white/20 hover:bg-white/5"
            )}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
        >
            <div className="text-center p-10">
                <label className="cursor-pointer group block">
                    <input
                        type="file"
                        className="hidden"
                        accept="image/*"
                        onChange={handleFileInput}
                    />
                    <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-blue-600/20 to-purple-600/20 mx-auto mb-6 flex items-center justify-center border border-white/10 group-hover:scale-110 transition-transform duration-300 shadow-[0_0_30px_-5px_rgba(59,130,246,0.3)]">
                        <UploadIcon className="w-10 h-10 text-blue-400 group-hover:text-blue-300 transition-colors" />
                    </div>
                    <h3 className="text-xl font-medium text-white/90 group-hover:text-white transition-colors">
                        Carregar Imagem
                    </h3>
                    <p className="text-white/40 mt-2 max-w-xs mx-auto text-sm">
                        Arraste e solte ou clique para selecionar (PNG, JPG)
                    </p>
                </label>

                {error && (
                    <div className="mt-6 p-3 bg-red-500/10 border border-red-500/20 rounded-lg flex items-center gap-2 text-red-300 text-sm animate-in fade-in slide-in-from-bottom-2">
                        <FileWarning className="w-4 h-4" />
                        {error}
                        <button onClick={() => setError(null)} className="ml-auto hover:text-white">
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
