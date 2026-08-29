import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';

export interface ToastMessage {
  id?: string;
  type?: 'success' | 'error' | 'warning' | 'info';
  text?: string;
  message?: string;
}

interface ToastProps {
  toasts?: ToastMessage[];
  onDismiss?: (id: string) => void;
  message?: string;
  type?: 'success' | 'error' | 'warning' | 'info';
  onClose?: () => void;
}

export const Toast: React.FC<ToastProps> = ({ 
  toasts, 
  onDismiss,
  message,
  type = 'info',
  onClose
}) => {
  // If passed single toast props
  if (message) {
    return (
      <div className="fixed bottom-5 right-5 z-50 flex flex-col space-y-2 max-w-md w-full px-4 print:hidden animate-slide-up">
        <div
          className={`flex items-start justify-between p-4 rounded-2xl shadow-xl border text-sm transition-all duration-300 ${
            type === 'success'
              ? 'bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl text-slate-800 dark:text-slate-200 border-emerald-300 ring-4 ring-emerald-500/10'
              : type === 'error'
              ? 'bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl text-slate-800 dark:text-slate-200 border-rose-300 ring-4 ring-rose-500/10'
              : type === 'warning'
              ? 'bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl text-slate-800 dark:text-slate-200 border-amber-300 ring-4 ring-amber-500/10'
              : 'bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl text-slate-800 dark:text-slate-200 border-sky-300 ring-4 ring-sky-500/10'
          }`}
        >
          <div className="flex items-start space-x-3">
            {type === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />}
            {type === 'error' && <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />}
            {type === 'warning' && <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />}
            {type === 'info' && <Info className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />}
            <p className="font-semibold text-xs sm:text-sm leading-relaxed text-slate-800 dark:text-slate-200">{message}</p>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-700 dark:text-slate-300 p-1 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    );
  }

  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col space-y-2 max-w-md w-full px-4 print:hidden">
      {toasts.map(t => {
        const itemType = t.type || 'info';
        const itemText = t.text || t.message || '';
        return (
          <div
            key={t.id || itemText}
            className={`flex items-start justify-between p-4 rounded-2xl shadow-xl border text-sm transition-all duration-300 animate-slide-up ${
              itemType === 'success'
                ? 'bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl text-slate-800 dark:text-slate-200 border-emerald-300 ring-4 ring-emerald-500/10'
                : itemType === 'error'
                ? 'bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl text-slate-800 dark:text-slate-200 border-rose-300 ring-4 ring-rose-500/10'
                : itemType === 'warning'
                ? 'bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl text-slate-800 dark:text-slate-200 border-amber-300 ring-4 ring-amber-500/10'
                : 'bg-white dark:bg-slate-900/50 dark:backdrop-blur-xl text-slate-800 dark:text-slate-200 border-sky-300 ring-4 ring-sky-500/10'
            }`}
          >
            <div className="flex items-start space-x-3">
              {itemType === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />}
              {itemType === 'error' && <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />}
              {itemType === 'warning' && <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />}
              {itemType === 'info' && <Info className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />}
              <p className="font-semibold text-xs sm:text-sm leading-relaxed text-slate-800 dark:text-slate-200">{itemText}</p>
            </div>
            {onDismiss && t.id && (
              <button
                onClick={() => onDismiss(t.id!)}
                className="text-slate-400 hover:text-slate-700 dark:text-slate-300 p-1 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
};
