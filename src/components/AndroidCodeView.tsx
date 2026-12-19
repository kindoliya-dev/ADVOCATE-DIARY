import React, { useState } from 'react';
import { Check, Copy, Download, FileCode2 } from 'lucide-react';
import {
  ANDROID_PROJECT_FILES,
  AndroidSourceFile,
} from '../data/androidProjectFiles';

export const AndroidCodeView: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<AndroidSourceFile>(
    ANDROID_PROJECT_FILES[2] // Entities.kt first for Room DB inspection
  );
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const categories = Array.from(
    new Set(ANDROID_PROJECT_FILES.map((f) => f.category))
  );

  const handleCopy = async () => {
    await navigator.clipboard.writeText(selectedFile.code);
    setCopiedPath(selectedFile.path);
    setTimeout(() => setCopiedPath(null), 2000);
  };

  const handleDownloadFile = () => {
    const fileName = selectedFile.path.split('/').pop() || 'Source.kt';
    const blob = new Blob([selectedFile.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Android Kotlin, Jetpack Compose &amp; Room Source
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Complete offline-first Android project deliverables: Room @Entity/@Dao/@Database, WorkManager 7:00 PM worker, BackupManager, ViewModel, and Material 3 screens
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Project Tree */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1b33] p-4 space-y-4 h-fit">
          {categories.map((cat) => (
            <div key={cat} className="space-y-1.5">
              <div className="text-xs font-semibold text-amber-700 dark:text-amber-400 px-2">
                {cat}
              </div>
              {ANDROID_PROJECT_FILES.filter((f) => f.category === cat).map(
                (file) => {
                  const fileName = file.path.split('/').pop() || file.path;
                  const active = selectedFile.path === file.path;
                  return (
                    <button
                      key={file.path}
                      type="button"
                      onClick={() => setSelectedFile(file)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors flex items-center gap-2 ${
                        active
                          ? 'bg-[#0c1b33] text-white dark:bg-amber-500 dark:text-[#07101f] font-semibold'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <FileCode2 className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate font-mono">{fileName}</span>
                    </button>
                  );
                }
              )}
            </div>
          ))}
        </div>

        {/* Code Viewer */}
        <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1b33] overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
                {selectedFile.path}
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 mt-1">
                {selectedFile.summary}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopy}
                className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                {copiedPath === selectedFile.path ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy Code
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDownloadFile}
                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#0c1b33] dark:bg-amber-500 text-white dark:text-[#07101f] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#13284a] dark:hover:bg-amber-400 transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Download
              </button>
            </div>
          </div>

          <pre className="p-5 overflow-x-auto text-xs leading-relaxed font-mono bg-slate-950 text-slate-100 max-h-[68vh]">
            <code>{selectedFile.code}</code>
          </pre>
        </div>
      </div>
    </div>
  );
};
