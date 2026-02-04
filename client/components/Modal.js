"use client";
import { AlertTriangle, CheckCircle, Info, X } from 'lucide-react';

export default function Modal({ isOpen, onClose, type = 'info', title, message, onConfirm, confirmText = 'Confirm', cancelText = 'Cancel', preventClose = false }) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[300] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-slate-900 border border-white/10 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4 relative">
                {!preventClose && type !== 'success' && (
                    <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                )}

                <div className="flex items-center gap-3 text-xl font-bold">
                    {type === 'confirm' && <AlertTriangle className="text-yellow-500 w-6 h-6" />}
                    {type === 'alert' && <AlertTriangle className="text-red-500 w-6 h-6" />}
                    {type === 'success' && <CheckCircle className="text-green-500 w-6 h-6" />}
                    {type === 'info' && <Info className="text-blue-500 w-6 h-6" />}
                    {title}
                </div>

                <p className="text-gray-300 leading-relaxed whitespace-pre-line">{message}</p>

                <div className="flex justify-end gap-3 pt-4">
                    {type === 'confirm' ? (
                        <>
                            <button onClick={onClose} className="px-4 py-2 rounded-lg text-gray-300 hover:bg-white/5 transition-colors font-medium">
                                {cancelText}
                            </button>
                            <button
                                onClick={() => {
                                    if (onConfirm) onConfirm();
                                    onClose();
                                }}
                                className="px-6 py-2 bg-gradient-to-r from-red-500 to-pink-600 rounded-lg text-white font-bold hover:from-red-600 hover:to-pink-700 shadow-lg shadow-red-500/20"
                            >
                                {confirmText}
                            </button>
                        </>
                    ) : (
                        <button
                            onClick={() => {
                                if (onConfirm) onConfirm();
                                onClose();
                            }}
                            className="px-6 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-white font-bold transition-colors"
                        >
                            Okay
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
