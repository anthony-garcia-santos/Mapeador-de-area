"use client";

import { useState, useRef, useCallback } from "react";
import { Upload } from "@/components/ui/Upload";
import Scene3D, { Scene3DRef } from "@/components/Scene3D";
import { processImageToDepthMap, generateColorHeatmap } from "@/lib/imageProcessor";
import { Loader2, Wand2, Eye, Layers, Trash2, Download, Box, Image as ImageIcon, AlertTriangle } from "lucide-react";
import clsx from "clsx";

interface ImageSession {
  id: string;
  original: string;
  name: string;
  depth: string | null;  // Null until processed
  heatmap: string | null;
  isProcessed: boolean;
}

export default function Home() {
  const [sessions, setSessions] = useState<ImageSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

  // UI States
  const [isProcessing, setIsProcessing] = useState(false);
  const [viewMode, setViewMode] = useState<"original" | "heatmap">("heatmap");
  const [depthScale, setDepthScale] = useState(0.5);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const sceneRef = useRef<Scene3DRef>(null);

  const activeSession = sessions.find(s => s.id === activeSessionId);

  // --- ACTIONS ---

  const handleImageSelect = (file: File) => {
    const url = URL.createObjectURL(file);
    const newSession: ImageSession = {
      id: crypto.randomUUID(),
      original: url,
      name: file.name,
      depth: null,
      heatmap: null,
      isProcessed: false
    };

    setSessions(prev => [...prev, newSession]);
    setActiveSessionId(newSession.id);
  };

  const handleStartModeling = async () => {
    if (!activeSession) return;

    setIsProcessing(true);
    try {
      // Generate Depth Map & Heatmap
      const depthUrl = await processImageToDepthMap(activeSession.original);
      const heatmapUrl = await generateColorHeatmap(depthUrl);

      setSessions(prev => prev.map(s => {
        if (s.id === activeSession.id) {
          return { ...s, depth: depthUrl, heatmap: heatmapUrl, isProcessed: true };
        }
        return s;
      }));

    } catch (e) {
      console.error(e);
      alert("Falha ao processar imagem.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClearAll = () => {
    setShowClearConfirm(true);
  };

  const confirmClear = () => {
    // Revoke URLs to avoid memory leaks
    sessions.forEach(s => {
      URL.revokeObjectURL(s.original);
      if (s.depth) URL.revokeObjectURL(s.depth);
      if (s.heatmap) URL.revokeObjectURL(s.heatmap);
    });
    setSessions([]);
    setActiveSessionId(null);
    setShowClearConfirm(false);
  };

  const handleDownloadOBJ = () => {
    if (sceneRef.current) {
      const objData = sceneRef.current.exportModel();
      if (!objData) return;

      const blob = new Blob([objData], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `modelo-${activeSession?.name || '3d'}.obj`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  return (
    <main className="min-h-screen bg-[#050505] text-white flex overflow-hidden font-sans selection:bg-purple-500/30">

      {/* --- SIDEBAR --- */}
      <aside className="w-80 bg-black/40 border-r border-white/10 flex flex-col backdrop-blur-xl">
        <div className="p-6 border-b border-white/5">
          <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400">
            Mapeador de Profundidade
          </h1>
          <p className="text-xs text-white/40 mt-1">Sistema 3D Radical</p>
        </div>

        {/* Gallery List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          <div className="text-xs font-bold text-white/30 uppercase tracking-widest mb-4 px-2">Galeria</div>

          {sessions.map(session => (
            <button
              key={session.id}
              onClick={() => setActiveSessionId(session.id)}
              className={clsx(
                "w-full text-left p-3 rounded-xl flex items-center gap-3 transition-all border",
                activeSessionId === session.id
                  ? "bg-white/10 border-white/20 shadow-lg shadow-purple-500/5"
                  : "bg-transparent border-transparent hover:bg-white/5"
              )}
            >
              <div className="w-10 h-10 rounded-lg overflow-hidden bg-white/5 shrink-0 border border-white/10">
                <img src={session.original} className="w-full h-full object-cover" alt="" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-white/90">{session.name}</div>
                <div className="text-xs text-white/50 flex items-center gap-1">
                  {session.isProcessed ? (
                    <span className="text-green-400 flex items-center gap-1"><Box size={10} /> 3D Pronto</span>
                  ) : (
                    <span className="text-yellow-400 flex items-center gap-1"><ImageIcon size={10} /> Imagem</span>
                  )}
                </div>
              </div>
            </button>
          ))}

          {sessions.length === 0 && (
            <div className="text-center py-10 text-white/20 border-2 border-dashed border-white/5 rounded-2xl">
              <ImageIcon className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">Nenhuma imagem</p>
            </div>
          )}
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-white/5 space-y-3">
          {/* Multi-Upload Area (Mini) */}
          <div className="relative group">
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={(e) => {
                if (e.target.files) Array.from(e.target.files).forEach(handleImageSelect);
              }}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
            <button className="w-full bg-white/5 border border-white/10 hover:bg-white/10 text-white py-3 rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2">
              <Layers className="w-4 h-4" />
              Adicionar Imagens
            </button>
          </div>

          {sessions.length > 0 && (
            <button
              onClick={handleClearAll}
              className="w-full flex items-center justify-center gap-2 text-red-500/60 hover:text-red-400 text-xs py-2 hover:bg-red-500/10 rounded-lg transition-colors"
            >
              <Trash2 className="w-3 h-3" />
              Limpar Tudo
            </button>
          )}
        </div>
      </aside>

      {/* --- MAIN STAGE --- */}
      <div className="flex-1 relative flex flex-col">

        {activeSession ? (
          <>
            {/* Header Toolbar */}
            <header className="absolute top-0 left-0 right-0 p-6 flex items-center justify-between z-10 pointer-events-none">
              <div className="pointer-events-auto bg-black/40 backdrop-blur-md border border-white/10 rounded-full px-4 py-2 flex items-center gap-4">
                <span className="text-sm font-medium text-white/80">{activeSession.name}</span>
              </div>

              <div className="pointer-events-auto flex items-center gap-3">
                {activeSession.isProcessed && (
                  <>
                    <div className="bg-black/60 backdrop-blur-md rounded-lg flex items-center p-1 border border-white/10">
                      <button
                        onClick={() => setViewMode('original')}
                        className={clsx("px-3 py-1.5 rounded-md text-xs transition-colors", viewMode === 'original' ? "bg-white/20 text-white" : "text-white/50 hover:text-white")}
                      >
                        Original
                      </button>
                      <button
                        onClick={() => setViewMode('heatmap')}
                        className={clsx("px-3 py-1.5 rounded-md text-xs transition-colors", viewMode === 'heatmap' ? "bg-blue-500/20 text-blue-300" : "text-white/50 hover:text-white")}
                      >
                        Visualização 3D
                      </button>
                    </div>

                    <button
                      onClick={handleDownloadOBJ}
                      className="bg-white text-black hover:bg-white/90 px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 shadow-lg shadow-white/10 transition-transform active:scale-95"
                    >
                      <Download className="w-4 h-4" />
                      Baixar OBJ
                    </button>
                  </>
                )}
              </div>
            </header>

            {/* Content */}
            <div className="flex-1 relative bg-gradient-to-br from-gray-900 via-black to-gray-900">
              {activeSession.isProcessed ? (
                // 3D MODE
                <div className="w-full h-full relative">
                  <Scene3D
                    ref={sceneRef}
                    originalImage={activeSession.original}
                    depthMap={activeSession.depth!}
                    heatmap={activeSession.heatmap!}
                    showHeatmap={viewMode === 'heatmap'}
                    displacementScale={depthScale}
                  />

                  {/* Slider Controls */}
                  <div className="absolute bottom-8 left-1/2 -translate-x-1/2 bg-black/80 backdrop-blur-xl border border-white/10 rounded-2xl p-4 w-[400px] shadow-2xl">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-gray-400 uppercase">Profundidade</span>
                      <span className="text-xs font-mono text-blue-400">{depthScale.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="2"
                      step="0.05"
                      value={depthScale}
                      onChange={(e) => setDepthScale(parseFloat(e.target.value))}
                      className="w-full accent-blue-500 h-1 bg-white/10 rounded-full appearance-none cursor-pointer"
                    />
                  </div>
                </div>
              ) : (
                // PREVIEW MODE
                <div className="w-full h-full flex flex-col items-center justify-center p-10">
                  <div className="relative max-w-2xl w-full aspect-video rounded-xl overflow-hidden shadow-2xl border border-white/10 mb-8 bg-black">
                    <img src={activeSession.original} className="w-full h-full object-contain" />
                  </div>

                  <div className="max-w-md text-center">
                    <h2 className="text-2xl font-bold text-white mb-2">Pronto para Modelar</h2>
                    <p className="text-white/50 mb-6">Converta esta imagem em uma malha 3D de alta fidelidade pronta para exportação.</p>

                    <button
                      onClick={handleStartModeling}
                      disabled={isProcessing}
                      className="group relative inline-flex items-center justify-center px-8 py-4 font-bold text-white transition-all duration-200 bg-blue-600 rounded-full hover:bg-blue-500 focus:outline-none ring-offset-2 focus:ring-2 disabled:opacity-50 disabled:cursor-not-allowed overflow-hidden"
                    >
                      {isProcessing ? (
                        <>
                          <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                          Gerando Geometria...
                        </>
                      ) : (
                        <>
                          <span className="mr-2">Iniciar Modelagem</span>
                          <Box className="w-5 h-5 group-hover:scale-110 transition-transform" />
                        </>
                      )}
                      <div className="absolute inset-0 rounded-full ring-2 ring-white/20 group-hover:ring-white/40 transition-all" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        ) : (
          // EMPTY STATE
          <div className="w-full h-full flex flex-col items-center justify-center p-10 text-center relative overflow-hidden">
            <div className="absolute inset-0 opacity-20 pointer-events-none">
              <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/30 rounded-full blur-[128px]" />
              <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/30 rounded-full blur-[128px]" />
            </div>

            <div className="relative z-10 glass-panel p-12 rounded-3xl border border-white/10 bg-black/40 backdrop-blur-xl max-w-lg w-full">
              <div className="w-20 h-20 bg-gradient-to-tr from-blue-500 to-purple-500 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-purple-500/20">
                <Layers className="w-10 h-10 text-white" />
              </div>
              <h2 className="text-3xl font-bold text-white mb-4">Mapeador de Profundidade</h2>
              <p className="text-white/60 mb-8">
                Carregue qualquer imagem para gerar modelos em relevo 3D de alta qualidade.
                Exporte em OBJ para Blender ou Impressão 3D.
              </p>

              <div className="h-32 border-2 border-dashed border-white/20 rounded-xl flex items-center justify-center bg-white/5 hover:bg-white/10 transition-colors relative">
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={(e) => {
                    if (e.target.files) Array.from(e.target.files).forEach(handleImageSelect);
                  }}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <div className="flex flex-col items-center text-white/50 pointer-events-none">
                  <Layers className="mb-2" />
                  <span className="text-sm">Clique ou Arraste imagens aqui</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* --- CONFIRMATION MODAL --- */}
      {showClearConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-[#111] border border-white/10 rounded-2xl p-6 max-w-sm w-full shadow-2xl scale-100">
            <div className="w-12 h-12 bg-red-500/10 rounded-full flex items-center justify-center mb-4 text-red-500">
              <AlertTriangle size={24} />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Apagar Tudo?</h3>
            <p className="text-white/60 text-sm mb-6">
              Isso removerá todas as imagens enviadas e modelos gerados. Esta ação não pode ser desfeita.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowClearConfirm(false)}
                className="flex-1 bg-white/5 hover:bg-white/10 text-white py-2 rounded-lg text-sm font-medium transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={confirmClear}
                className="flex-1 bg-red-600 hover:bg-red-500 text-white py-2 rounded-lg text-sm font-bold transition-colors"
              >
                Sim, Apagar Tudo
              </button>
            </div>
          </div>
        </div>
      )}

    </main>
  );
}
