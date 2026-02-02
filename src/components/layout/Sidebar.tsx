"use client";

import { History, ImagePlus, RefreshCcw, Settings } from "lucide-react";
import { useState, useEffect } from "react";

interface SidebarProps {
    onNewGeneration: () => void;
    history: string[]; // URLs of saved images
    onSelectHistory: (url: string) => void;
}

export function Sidebar({ onNewGeneration, history, onSelectHistory }: SidebarProps) {
    return (
        <aside className="fixed left-0 top-0 h-full w-20 md:w-64 glass-panel border-r border-white/10 flex flex-col z-50 transition-all duration-300">
            <div className="p-6 flex items-center justify-center md:justify-start gap-3 border-b border-white/10">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-500 to-purple-600 flex items-center justify-center shadow-lg shadow-purple-500/30">
                    <div className="w-3 h-3 bg-white rounded-full animate-pulse" />
                </div>
                <span className="hidden md:block font-bold text-xl tracking-tight gradient-text">
                    Tony
                </span>
            </div>

            <div className="p-4 flex flex-col gap-3">
                <button
                    onClick={onNewGeneration}
                    className="glass-button w-full p-3 rounded-xl flex items-center justify-center md:justify-start gap-3 text-white/90 hover:text-white group"
                >
                    <ImagePlus className="w-5 h-5 group-hover:scale-110 transition-transform" />
                    <span className="hidden md:block font-medium">Bote uma foto</span>
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                <div className="text-xs font-semibold text-white/40 uppercase tracking-wider hidden md:block px-2">
                    Histórico
                </div>
                {history.length === 0 ? (
                    <div className="text-sm text-white/30 text-center py-10 hidden md:block">
                        Sem gerações antigas
                    </div>
                ) : (
                    <div className="space-y-2">
                        {history.map((url, idx) => (
                            <div
                                key={idx}
                                onClick={() => onSelectHistory(url)}
                                className="cursor-pointer rounded-lg overflow-hidden border border-white/5 hover:border-white/20 transition-all aspect-video relative group"
                            >
                                <img src={url} alt={`History ${idx}`} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity" />
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <div className="p-4 border-t border-white/10">
                <button className="w-full p-2 rounded-lg hover:bg-white/5 text-white/50 hover:text-white flex items-center justify-center md:justify-start gap-3 transition-colors">
                    <Settings className="w-5 h-5" />
                    <span className="hidden md:block text-sm">Configuração</span>
                </button>
            </div>
        </aside>
    );
}
