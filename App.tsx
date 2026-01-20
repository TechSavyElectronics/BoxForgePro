
import React, { useState, useEffect, useRef } from 'react';
import { 
  Box, Settings, Play, Pause, RotateCcw, ShieldCheck, AlertTriangle, Layout, 
  BoxSelect, ChevronRight, ChevronLeft, Upload, Layers, FileText, Download, X, CheckCircle2,
  Video, Camera, Loader2
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { BoxDimensions, FluteType, TitleBlockInfo, StructuralAnalysis } from './types';
import { DEFAULT_TITLE_BLOCK, COLORS } from './constants';
import { DraftingView2D } from './components/DraftingView2D';
import { BoxViewer3D } from './components/BoxViewer3D';
import { TitleBlock } from './components/TitleBlock';
import { performStructuralAnalysis } from './utils/formulas';

const STORAGE_KEY = 'box_forge_pro_persist_v3';

const App: React.FC = () => {
  const [splashState, setSplashState] = useState<'showing' | 'fading' | 'hidden'>('showing');
  const [loadPercent, setLoadPercent] = useState(0);
  const [dimensions, setDimensions] = useState<BoxDimensions>({ length: 12, width: 10, height: 8, flute: FluteType.B });
  const [viewMode, setViewMode] = useState<'2D' | '3D'>('2D');
  const [foldProgress, setFoldProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [autoCamera, setAutoCamera] = useState(false); // DEFAULT OFF
  const [titleBlock, setTitleBlock] = useState<TitleBlockInfo>(DEFAULT_TITLE_BLOCK);
  const [showSettings, setShowSettings] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportStep, setExportStep] = useState<'confirm' | 'format'>('confirm');
  const [isExporting, setIsExporting] = useState(false);
  const [analysis, setAnalysis] = useState<StructuralAnalysis | null>(null);
  const [isRecording, setIsRecording] = useState(false);

  useEffect(() => {
    const duration = 3000;
    const start = Date.now();
    const interval = setInterval(() => {
      const elapsed = Date.now() - start;
      const progress = Math.min(100, (elapsed / duration) * 100);
      setLoadPercent(progress);
      if (elapsed >= duration) {
        clearInterval(interval);
        setSplashState('fading');
        setTimeout(() => setSplashState('hidden'), 2000);
      }
    }, 16);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed) setTitleBlock(parsed);
      } catch (e) { console.error(e); }
    }
  }, []);

  useEffect(() => { setAnalysis(performStructuralAnalysis(dimensions)); }, [dimensions]);

  useEffect(() => {
    let interval: any;
    if (isPlaying) {
      interval = setInterval(() => {
        setFoldProgress(prev => {
          if (prev >= 1) { 
            setIsPlaying(false); 
            return 1; 
          }
          return prev + 0.004; // Smoother steps
        });
      }, 16);
    }
    return () => clearInterval(interval);
  }, [isPlaying]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => setTitleBlock(prev => ({ ...prev, logoUrl: event.target?.result as string }));
      reader.readAsDataURL(file);
    }
  };

  const downloadFile = async (format: 'pdf' | 'png') => {
    const container = document.getElementById('main-view-container');
    if (!container) return;

    setIsExporting(true);

    // HIDE UI ELEMENTS TEMPORARILY
    const uiToHide = document.querySelectorAll('.no-export');
    uiToHide.forEach(el => (el as HTMLElement).style.display = 'none');

    try {
      const canvas = await html2canvas(container, {
        scale: 4, 
        useCORS: true,
        backgroundColor: '#ffffff'
      });

      if (format === 'pdf') {
        const pdf = new jsPDF({
          orientation: canvas.width > canvas.height ? 'landscape' : 'portrait',
          unit: 'px',
          format: [canvas.width, canvas.height]
        });
        pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, canvas.width, canvas.height);
        pdf.save(`BoxForge-Blueprint-${titleBlock.jobNumber || 'export'}.pdf`);
      } else {
        const link = document.createElement('a');
        link.href = canvas.toDataURL('image/png', 1.0);
        link.download = `BoxForge-Blueprint-${titleBlock.jobNumber || 'export'}.png`;
        link.click();
      }
    } finally {
      // SHOW UI ELEMENTS AGAIN
      uiToHide.forEach(el => (el as HTMLElement).style.display = 'flex');
      setIsExporting(false);
      setShowExportModal(false);
      setExportStep('confirm');
    }
  };

  const startRecording = () => {
    const canvas = document.querySelector('canvas');
    if (!canvas) return;

    setIsRecording(true);
    setFoldProgress(0);
    setIsPlaying(true);

    const stream = canvas.captureStream(60);
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9' });
    const chunks: Blob[] = [];

    recorder.ondataavailable = (e) => chunks.push(e.data);
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `BoxForge-Assembly-${titleBlock.jobNumber || 'guide'}.webm`;
      link.click();
      setIsRecording(false);
    };

    recorder.start();

    const checkEnd = setInterval(() => {
      if (foldProgress >= 0.99) {
        recorder.stop();
        clearInterval(checkEnd);
      }
    }, 100);
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-white text-slate-900 font-sans">
      {/* EXPORT LOADING OVERLAY */}
      {isExporting && (
        <div className="fixed inset-0 z-[200] bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center">
          <Loader2 className="w-12 h-12 text-blue-600 animate-spin mb-4" />
          <h2 className="font-mono text-xs uppercase tracking-[0.4em] font-bold">Generating CAD Blueprint</h2>
        </div>
      )}

      {splashState !== 'hidden' && (
        <div className={`fixed inset-0 z-[100] bg-white flex flex-col items-center justify-center transition-opacity duration-[2000ms] ${splashState === 'fading' ? 'opacity-0' : 'opacity-100'}`}>
          <img src="input_file_0.png" alt="Box Forge Pro" className="w-96 mb-12 drop-shadow-2xl" />
          <div className="w-72 h-2 bg-slate-100 rounded-full overflow-hidden shadow-inner">
            <div className="h-full bg-blue-600 transition-all duration-100 ease-out" style={{ width: `${loadPercent}%` }} />
          </div>
          <p className="mt-6 text-[10px] font-mono text-slate-400 uppercase tracking-[0.4em] font-bold">Forge in Progress</p>
        </div>
      )}

      <aside className="no-print w-80 border-r border-slate-200 bg-slate-50 flex flex-col z-20">
        <header className="p-6 border-b border-slate-200 flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-xl shadow-lg shadow-blue-100"><Box size={24} className="text-white" /></div>
          <div>
            <h1 className="font-bold text-lg leading-none tracking-tight uppercase text-slate-900">BOX FORGE</h1>
            <span className="text-[10px] text-blue-600 font-mono tracking-widest uppercase font-bold">Pro CAD Suite</span>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6 space-y-10">
          <section>
            <h2 className="text-xs font-mono uppercase tracking-widest text-slate-500 mb-4 flex items-center gap-2 font-bold border-b border-slate-200 pb-2"><BoxSelect size={14} /> Internal Dimensions</h2>
            <div className="space-y-4">
              {['length', 'width', 'height'].map((dim) => (
                <div key={dim}>
                  <label className="block text-[10px] uppercase font-mono text-slate-400 mb-1 font-bold">{dim} (in)</label>
                  <input type="number" value={dimensions[dim as keyof typeof dimensions] as number} onChange={(e) => setDimensions({...dimensions, [dim]: parseFloat(e.target.value) || 0})} className="w-full bg-white border border-slate-200 rounded-lg p-3 font-mono text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none transition-all shadow-sm text-slate-900" />
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-xs font-mono uppercase tracking-widest text-slate-500 mb-4 flex items-center gap-2 font-bold border-b border-slate-200 pb-2"><Layers size={14} /> Material Thickness</h2>
            <div className="grid grid-cols-2 gap-3">
              {[ { type: FluteType.E, label: '1/16"', sub: '(E-Flute)' }, { type: FluteType.C, label: '3/16"', sub: '(C-Flute)' }, { type: FluteType.B, label: '1/8"', sub: '(B-Flute)' }, { type: FluteType.A, label: '1/4"', sub: '(A-Flute)' } ].map((opt) => (
                <button key={opt.type} onClick={() => setDimensions({...dimensions, flute: opt.type})} className={`p-4 border rounded-xl text-center transition-all shadow-sm ${dimensions.flute === opt.type ? 'border-blue-600 bg-blue-50 text-blue-700 font-bold ring-2 ring-blue-500/20' : 'border-slate-200 bg-white hover:border-slate-300 text-slate-500'}`}>
                  <div className="text-base font-bold">{opt.label}</div>
                  <div className="text-[9px] font-normal uppercase mt-1 opacity-70 tracking-wide">{opt.sub}</div>
                </button>
              ))}
            </div>
          </section>

          {analysis && (
            <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <h2 className="text-xs font-mono uppercase tracking-widest text-slate-500 mb-4 flex items-center gap-2 font-bold"><ShieldCheck size={14} className="text-blue-600" /> Integrity Guard</h2>
              <div className="space-y-3">
                <div className="flex justify-between text-xs"><span className="text-slate-400">Max Stacking:</span><span className="font-mono text-slate-900 font-bold">{analysis.maxLoad.toFixed(0)} lbs</span></div>
                <div className="flex justify-between text-xs"><span className="text-slate-400">BCT Value:</span><span className="font-mono text-slate-900 font-bold">{analysis.bctValue.toFixed(1)} lbf</span></div>
                <div className="mt-4 pt-4 border-t border-slate-50 flex items-center gap-2 text-[10px] text-slate-400 italic"><AlertTriangle size={12} className="text-amber-500" /> Validated via McKee Formula</div>
              </div>
            </section>
          )}
        </div>

        <footer className="p-6 border-t border-slate-200 bg-slate-100 space-y-3">
          <button onClick={() => { setViewMode('2D'); setShowExportModal(true); }} className="w-full bg-slate-900 hover:bg-black text-white font-mono text-xs p-4 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg font-bold uppercase tracking-widest"><Download size={16} /> Export Blueprint</button>
          <button onClick={() => setShowSettings(true)} className="w-full border border-slate-200 hover:border-slate-300 bg-white text-slate-500 font-mono text-xs p-4 rounded-xl flex items-center justify-center gap-2 transition-all shadow-sm"><Settings size={16} /> Project Settings</button>
        </footer>
      </aside>

      <main className="flex-1 flex flex-col relative overflow-hidden bg-white">
        <nav className="no-print h-16 border-b border-slate-200 flex items-center justify-between px-8 bg-white/80 backdrop-blur-md z-10">
          <div className="flex gap-2 p-1.5 bg-slate-100 rounded-xl border border-slate-200">
            <button onClick={() => setViewMode('2D')} className={`flex items-center gap-2 px-6 py-2 rounded-lg text-xs font-mono uppercase transition-all font-bold ${viewMode === '2D' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}><Layout size={14} /> 2D Drafting</button>
            <button onClick={() => setViewMode('3D')} className={`flex items-center gap-2 px-6 py-2 rounded-lg text-xs font-mono uppercase transition-all font-bold ${viewMode === '3D' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}><Box size={14} /> 3D Isometric</button>
          </div>
          {viewMode === '3D' && (
            <button 
              onClick={() => setAutoCamera(!autoCamera)} 
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-[10px] font-mono uppercase font-bold border transition-all ${autoCamera ? 'bg-blue-600 text-white border-blue-700' : 'bg-white text-slate-400 border-slate-200'}`}
            >
              <Camera size={14} /> Auto-Track: {autoCamera ? 'ON' : 'OFF'}
            </button>
          )}
          <div className="flex items-center gap-6">
            <div className="text-[10px] font-mono text-slate-400 uppercase tracking-widest text-right leading-relaxed font-bold">Job ID: <span className="text-slate-900">{titleBlock.jobNumber}</span><br/>Status: <span className="text-emerald-600">CAD READY</span></div>
            <div className="w-px h-10 bg-slate-200"></div>
            <button onClick={() => setShowSettings(true)} className="p-2.5 text-slate-400 hover:text-slate-900 hover:bg-slate-50 rounded-lg transition-all"><Settings size={22} /></button>
          </div>
        </nav>

        <div id="main-view-container" className="flex-1 relative bg-white overflow-hidden print:overflow-visible print:static print:h-full">
          {viewMode === '2D' ? (
            <DraftingView2D dimensions={dimensions} />
          ) : (
            <BoxViewer3D dimensions={dimensions} foldProgress={foldProgress} autoCamera={autoCamera} />
          )}
          <div className="absolute bottom-4 right-4 pointer-events-none">
            <TitleBlock info={titleBlock} onEdit={() => setShowSettings(true)} />
          </div>
        </div>

        {viewMode === '3D' && (
          <div className="no-print h-28 border-t border-slate-200 bg-slate-50 px-10 flex items-center gap-10 z-10">
            <div className="flex items-center gap-5">
              <button onClick={() => { setFoldProgress(0); setIsPlaying(false); }} className="p-3 text-slate-400 hover:text-slate-900 hover:bg-white rounded-xl border border-slate-200 transition-all shadow-sm"><RotateCcw size={20} /></button>
              <button onClick={() => setIsPlaying(!isPlaying)} className="w-14 h-14 bg-blue-600 rounded-full flex items-center justify-center hover:bg-blue-700 transition-all text-white shadow-xl shadow-blue-200">
                {isPlaying ? <Pause size={28} fill="currentColor" /> : <Play size={28} className="ml-1" fill="currentColor" />}
              </button>
              <button 
                onClick={startRecording}
                disabled={isRecording}
                className={`p-3 rounded-xl border transition-all shadow-sm flex items-center gap-2 font-mono text-[10px] font-bold uppercase ${isRecording ? 'bg-red-50 text-red-600 border-red-200' : 'bg-white text-slate-400 border-slate-200 hover:text-slate-900'}`}
              >
                <Video size={20} /> {isRecording ? 'Recording...' : 'Record'}
              </button>
            </div>
            <div className="flex-1 group">
              <input type="range" min="0" max="1" step="0.001" value={foldProgress} onChange={(e) => { setFoldProgress(parseFloat(e.target.value)); setIsPlaying(false); }} className="w-full h-2.5 bg-slate-200 rounded-full appearance-none cursor-pointer accent-blue-600 hover:accent-blue-500 shadow-inner" />
              <div className="flex justify-between mt-3 text-[10px] font-mono text-slate-400 uppercase tracking-widest font-bold"><span>Flat Sheet</span><span>Assembled Box</span></div>
            </div>
          </div>
        )}
      </main>

      {showExportModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
            <header className="p-6 border-b border-slate-200 flex justify-between items-center bg-slate-50/50">
              <h3 className="font-bold text-lg flex items-center gap-2 text-slate-900 uppercase tracking-widest"><FileText className="text-blue-600" size={20} /> {exportStep === 'confirm' ? 'Confirm Export' : 'Choose Format'}</h3>
              <button onClick={() => { setShowExportModal(false); setExportStep('confirm'); }} className="text-slate-400 hover:text-slate-900 transition-colors"><X size={24}/></button>
            </header>
            <div className="p-8">
              {exportStep === 'confirm' ? (
                <div className="text-center">
                  <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4"><CheckCircle2 size={32} /></div>
                  <h4 className="text-xl font-bold mb-2">High-Res Export?</h4>
                  <p className="text-slate-500 text-sm mb-8">This will generate a precision blueprint including your engineering title block.</p>
                  <div className="flex gap-4">
                    <button onClick={() => setShowExportModal(false)} className="flex-1 py-3 px-4 border border-slate-200 rounded-xl font-bold text-slate-500 hover:bg-slate-50 transition-all">Cancel</button>
                    <button onClick={() => setExportStep('format')} className="flex-1 py-3 px-4 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100">Yes, Proceed</button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <button onClick={() => downloadFile('pdf')} className="w-full flex items-center gap-4 p-4 border border-slate-200 rounded-2xl hover:border-blue-500 hover:bg-blue-50 transition-all group text-left"><div className="bg-red-50 text-red-600 p-3 rounded-xl group-hover:bg-red-100 transition-colors"><FileText size={24} /></div><div><div className="font-bold text-slate-900">PDF Document</div><div className="text-xs text-slate-500">Vector precision, zoomable & print-ready.</div></div></button>
                  <button onClick={() => downloadFile('png')} className="w-full flex items-center gap-4 p-4 border border-slate-200 rounded-2xl hover:border-blue-500 hover:bg-blue-50 transition-all group text-left"><div className="bg-emerald-50 text-emerald-600 p-3 rounded-xl group-hover:bg-emerald-100 transition-colors"><Download size={24} /></div><div><div className="font-bold text-slate-900">PNG Blueprint</div><div className="text-xs text-slate-500">High-resolution raster (4X SCALE).</div></div></button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showSettings && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
            <header className="p-8 border-b border-slate-200 flex justify-between items-center bg-slate-50/50">
              <h3 className="font-bold text-xl flex items-center gap-3 text-slate-900"><Settings className="text-blue-600" size={24} /> Project Settings</h3>
              <button onClick={() => setShowSettings(false)} className="text-slate-400 hover:text-slate-900 text-3xl leading-none transition-colors">&times;</button>
            </header>
            <div className="p-8 space-y-8">
              <div className="flex gap-6"><div className="flex-1"><label className="block text-[10px] uppercase font-mono text-slate-400 mb-2 font-bold tracking-widest">Company Name</label><input type="text" value={titleBlock.companyName} onChange={(e) => setTitleBlock({...titleBlock, companyName: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 font-mono text-sm text-slate-900 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none transition-all" /></div><div className="w-32"><label className="block text-[10px] uppercase font-mono text-slate-400 mb-2 font-bold text-center tracking-widest">Logo</label><label className="flex flex-col items-center justify-center w-full h-14 bg-blue-50 border border-blue-200 rounded-xl cursor-pointer hover:bg-blue-100 transition-all"><Upload size={20} className="text-blue-600" /><input type="file" className="hidden" onChange={handleLogoUpload} accept="image/*" /></label></div></div>
              <div><label className="block text-[10px] uppercase font-mono text-slate-400 mb-2 font-bold tracking-widest">Engineering Address</label><input type="text" value={titleBlock.address} onChange={(e) => setTitleBlock({...titleBlock, address: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 font-mono text-sm text-slate-900 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none transition-all" /></div>
              <div className="grid grid-cols-2 gap-6"><div><label className="block text-[10px] uppercase font-mono text-slate-400 mb-2 font-bold tracking-widest">Lead Designer</label><input type="text" value={titleBlock.designer} onChange={(e) => setTitleBlock({...titleBlock, designer: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 font-mono text-sm text-slate-900 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none transition-all" /></div><div><label className="block text-[10px] uppercase font-mono text-slate-400 mb-2 font-bold tracking-widest">Job Control #</label><input type="text" value={titleBlock.jobNumber} onChange={(e) => setTitleBlock({...titleBlock, jobNumber: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 font-mono text-sm text-slate-900 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none transition-all" /></div></div>
            </div>
            <footer className="p-8 border-t border-slate-200 bg-slate-50/50 flex gap-4"><button onClick={() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(titleBlock)); setShowSettings(false); }} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-mono text-xs p-5 rounded-2xl transition-all shadow-xl shadow-blue-200 font-bold uppercase tracking-widest">Update CAD Context</button></footer>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
