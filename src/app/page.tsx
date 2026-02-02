"use client";

import { Sidebar } from "@/components/layout/Sidebar";
import { Upload } from "@/components/ui/Upload";
import Scene3D from "@/components/Scene3D"; // Default export
import { useState, useRef } from "react";
import { processImageToDepthMap, generateColorHeatmap } from "@/lib/imageProcessor";
import { enhanceDepthMapWithGemini } from "@/lib/gemini";
import { Loader2, Wand2, Eye, Layers } from "lucide-react";
import clsx from "clsx";

interface SessionData {
  original: string;
  depth: string;
  heatmap: string;
}

export default function Home() {
  const [history, setHistory] = useState<SessionData[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(-1);

  const [isProcessing, setIsProcessing] = useState(false);
  const [viewMode, setViewMode] = useState<"original" | "heatmap">("heatmap");
  const [depthScale, setDepthScale] = useState(0.5); // 0 to 1

  const activeSession = currentIndex >= 0 ? history[currentIndex] : null;

  const handleImageSelect = async (file: File) => {
    setIsProcessing(true);
    try {
      const originalUrl = URL.createObjectURL(file);

      // 1. Basic Processing
      const depthUrl = await processImageToDepthMap(originalUrl);
      const heatmapUrl = await generateColorHeatmap(depthUrl);

      const newData: SessionData = {
        original: originalUrl,
        depth: depthUrl,
        heatmap: heatmapUrl
      };

      setHistory(prev => [...prev, newData]);
      setCurrentIndex(prev => prev + 1); // Select the new one

    } catch (e) {
      console.error(e);
      alert("Erro ao processar imagem");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAIMagic = async () => {
    if (!activeSession) return;
    setIsProcessing(true);
    // TODO: Ideally we would upload the original image base64, but for now let's just simulate the delay/call
    // Since our Stub doesn't do much visually yet, let's just show the loader
    try {
      await enhanceDepthMapWithGemini(activeSession.original);
      alert("Otimização de IA concluída! (Simulação: API conectada)");
    } catch (e) {
      alert("Erro na IA");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleNewGeneration = () => {
    // Reset View to Upload
    setCurrentIndex(-1);
  };

  return (
    <main className="min-h-screen bg-[#050505] text-white flex overflow-hidden">
      {/* Sidebar */}
      <Sidebar
        onNewGeneration={handleNewGeneration}
        history={history.map(h => h.original)}
        onSelectHistory={(url) => {
          const idx = history.findIndex(h => h.original === url);
          if (idx !== -1) setCurrentIndex(idx);
        }}
      />

      {/* Main Content */}
      <div className="flex-1 ml-20 md:ml-64 p-4 md:p-6 relative flex flex-col h-screen">

        {/* Header */}
        <header className="flex items-center justify-between mb-6 shrink-0">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-white/50">
              Visualizador de Profundidade
            </h1>
          </div>
          {activeSession && (
            <div className="flex items-center gap-4">
              <button
                onClick={() => setViewMode(viewMode === 'original' ? 'heatmap' : 'original')}
                className="glass-button px-4 py-2 rounded-lg flex items-center gap-2 text-sm"
              >
                {viewMode === 'original' ? <Eye className="w-4 h-4" /> : <Layers className="w-4 h-4" />}
                {viewMode === 'original' ? "Ver Mapa 3D" : "Ver Original"}
              </button>
              <button
                onClick={handleAIMagic}
                disabled={isProcessing}
                className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm transition-all shadow-lg shadow-purple-500/20"
              >
                {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                Melhorar com IA
              </button>
            </div>
          )}
        </header>

        {/* Main Stage */}
        <div className="flex-1 glass-panel rounded-3xl border border-white/10 relative overflow-hidden flex flex-col">

          {activeSession ? (
            // 3D VIEW
            <div className="relative w-full h-full">
              <Scene3D
                originalImage={activeSession.original}
                depthMap={activeSession.depth}
                heatmap={activeSession.heatmap}
                showHeatmap={viewMode === 'heatmap'}
                displacementScale={depthScale}
              />

              {/* Floating Controls */}
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-black/60 backdrop-blur-md border border-white/10 rounded-full px-8 py-4 flex items-center gap-4 w-[90%] max-w-md">
                <span className="text-xs font-bold text-white/50 uppercase tracking-wider">Profundidade</span>
                <input
                  type="range"
                  min="0"
                  max="3"
                  step="0.01"
                  value={depthScale}
                  onChange={(e) => setDepthScale(parseFloat(e.target.value))}
                  className="flex-1 accent-blue-500 h-1 bg-white/20 rounded-full appearance-none cursor-pointer"
                />
                <span className="text-xs font-mono text-white/80 w-8 text-right">{depthScale.toFixed(2)}</span>
              </div>
            </div>
          ) : (
            // UPLOAD VIEW
            <div className="w-full h-full p-4 md:p-10 relative">
              <div className="absolute inset-0 bg-gradient-to-b from-blue-500/5 to-purple-500/5 pointer-events-none" />
              {isProcessing ? (
                <div className="w-full h-full flex flex-col items-center justify-center">
                  <Loader2 className="w-12 h-12 text-blue-500 animate-spin mb-4" />
                  <p className="text-white/60 animate-pulse">Processando mapa de altura...</p>
                </div>
              ) : (
                <Upload onImageSelect={handleImageSelect} />
              )}
            </div>
          )}

        </div>

      </div>
    </main>
  );
}
