import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, FolderOpen, Terminal } from 'lucide-react';
import { JAVA_PROJECT_FILES, JavaFileEntry } from '../data/javaCodebase';
import { triggerDownload } from '../utils/zipExport';

interface JavaSourceViewerProps {
  onDownloadAllZip: () => void;
}

export const JavaSourceViewer: React.FC<JavaSourceViewerProps> = ({ onDownloadAllZip }) => {
  const [selectedPath, setSelectedPath] = useState<string>('src/Main.java');
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const [copiedCmd, setCopiedCmd] = useState(false);

  const selectedFile: JavaFileEntry = useMemo(() => {
    return JAVA_PROJECT_FILES.find((f) => f.path === selectedPath) ?? JAVA_PROJECT_FILES[0];
  }, [selectedPath]);

  const groupedFiles = useMemo(() => {
    const groups: Record<JavaFileEntry['packageGroup'], JavaFileEntry[]> = {
      Root: [],
      model: [],
      service: [],
      gui: [],
      Docs: [],
    };
    for (const file of JAVA_PROJECT_FILES) {
      groups[file.packageGroup].push(file);
    }
    return groups;
  }, []);

  const lines = useMemo(() => selectedFile.content.split('\n'), [selectedFile]);

  const handleCopyFile = async () => {
    await navigator.clipboard.writeText(selectedFile.content);
    setCopiedPath(selectedFile.path);
    setTimeout(() => setCopiedPath(null), 1800);
  };

  const handleDownloadSingleFile = () => {
    const blob = new Blob([selectedFile.content], { type: 'text/plain;charset=utf-8' });
    triggerDownload(blob, selectedFile.name);
  };

  const compileCommand =
    'mkdir -p out && javac -d out src/model/*.java src/service/*.java src/gui/*.java src/Main.java && java -cp out Main';

  const handleCopyCommand = async () => {
    await navigator.clipboard.writeText(compileCommand);
    setCopiedCmd(true);
    setTimeout(() => setCopiedCmd(false), 1800);
  };

  return (
    <div className="space-y-5">
      {/* Compile & Run Strip */}
      <div className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <Terminal className="w-4 h-4 text-slate-500 shrink-0" />
          <code className="text-xs font-mono text-slate-800 dark:text-slate-200 truncate">
            {compileCommand}
          </code>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyCommand}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            {copiedCmd ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedCmd ? 'Copied Command' : 'Copy Run Command'}
          </button>
          <button
            type="button"
            onClick={onDownloadAllZip}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md bg-indigo-600 text-white hover:bg-indigo-700 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Download All ({JAVA_PROJECT_FILES.length} files .zip)
          </button>
        </div>
      </div>

      {/* Main Split IDE Pane */}
      <div className="grid grid-cols-1 lg:grid-cols-12 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-900">
        {/* Left Package Tree */}
        <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 p-4 space-y-5">
          {(['Root', 'model', 'service', 'gui', 'Docs'] as const).map((group) => {
            const entries = groupedFiles[group];
            if (entries.length === 0) return null;
            return (
              <div key={group}>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2 px-2">
                  <FolderOpen className="w-3.5 h-3.5" />
                  <span>{group === 'Root' ? 'src (Entry)' : group === 'Docs' ? 'Project Docs' : `package ${group}`}</span>
                </div>
                <div className="space-y-0.5">
                  {entries.map((file) => {
                    const active = file.path === selectedFile.path;
                    return (
                      <button
                        key={file.path}
                        type="button"
                        onClick={() => setSelectedPath(file.path)}
                        className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-left text-xs font-mono transition-colors ${
                          active
                            ? 'bg-indigo-600 text-white font-medium'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                        }`}
                      >
                        <FileCode2 className="w-3.5 h-3.5 shrink-0 opacity-80" />
                        <span className="truncate">{file.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </aside>

        {/* Right Code Viewport */}
        <div className="lg:col-span-9 flex flex-col min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <span className="font-mono">{selectedFile.path}</span>
                <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                <span className="text-xs font-normal text-indigo-600 dark:text-indigo-400 truncate">
                  {selectedFile.umlMapping}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{selectedFile.description}</p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyFile}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                {copiedPath === selectedFile.path ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedPath === selectedFile.path ? 'Copied' : 'Copy Code'}
              </button>
              <button
                type="button"
                onClick={handleDownloadSingleFile}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Save File
              </button>
            </div>
          </div>

          <div className="overflow-auto max-h-[620px] bg-slate-950 text-slate-100 p-4 font-mono text-xs leading-relaxed">
            <table className="w-full border-collapse">
              <tbody>
                {lines.map((line, idx) => (
                  <tr key={idx} className="hover:bg-slate-900/70">
                    <td className="select-none pr-4 text-right text-slate-600 w-10 tabular-nums align-top">
                      {idx + 1}
                    </td>
                    <td className="whitespace-pre text-slate-100">{line || ' '}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
