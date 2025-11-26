import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { lessons } from '../data/lesson23';
import { JianpuRenderer } from '../components/JianpuRenderer';
import { audioEngine } from '../services/audioEngine';
import { PlayMode, Note } from '../types';
import { 
  PlayIcon, 
  PauseIcon, 
  StopIcon, 
  ArrowLeftIcon,
  SpeakerWaveIcon,
  MusicalNoteIcon
} from '@heroicons/react/24/solid';

export const PracticeRoom: React.FC = () => {
  const { lessonId, exerciseId } = useParams();
  
  // Resolve Data
  const currentLesson = lessons.find(l => l.id === lessonId);
  const currentExercise = currentLesson?.exercises.find(e => e.id === exerciseId);

  // State
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [bpm, setBpm] = useState(60);
  const [mode, setMode] = useState<PlayMode>(PlayMode.DEMO);

  // Flatten notes for audio engine
  const allNotes = useMemo(() => {
    if (!currentExercise) return [];
    return currentExercise.bars.flatMap(b => b.notes);
  }, [currentExercise]);

  // Initialization
  useEffect(() => {
    if (currentExercise) {
      setBpm(currentExercise.baseBpm);
      audioEngine.loadExercise(allNotes, currentExercise.baseBpm);
      audioEngine.setCallbacks(
        (noteId) => setActiveNoteId(noteId),
        () => {
          setIsPlaying(false);
          setActiveNoteId(null);
        }
      );
    }
    return () => {
      audioEngine.stop();
    };
  }, [currentExercise, allNotes]);

  // Update Engine on changes
  useEffect(() => {
    // Clamp to reasonable range for engine safety, though UI has min/max
    const safeBpm = Math.min(Math.max(bpm, 20), 240);
    audioEngine.setBpm(safeBpm);
  }, [bpm]);

  useEffect(() => {
    audioEngine.setMode(mode);
  }, [mode]);

  const togglePlay = useCallback(async () => {
    if (isPlaying) {
      audioEngine.stop();
    } else {
      await audioEngine.start();
      setIsPlaying(true);
    }
  }, [isPlaying]);

  const stop = useCallback(() => {
    audioEngine.stop();
    setIsPlaying(false);
    setActiveNoteId(null);
  }, []);

  const handleBpmChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value);
    if (!isNaN(val)) {
        setBpm(val);
    }
  };

  if (!currentExercise || !currentLesson) {
    return <div className="p-8">Exercise not found. <Link to="/">Go Back</Link></div>;
  }

  return (
    <div className="flex flex-col h-full bg-bamboo-50 relative">
      {/* Header */}
      <div className="flex items-center p-4 bg-bamboo-600 text-white shadow-md z-10">
        <Link to={`/`} className="p-2 hover:bg-bamboo-700 rounded-full mr-2">
          <ArrowLeftIcon className="w-6 h-6" />
        </Link>
        <div>
          <h1 className="text-lg font-bold leading-tight">{currentLesson.title}</h1>
          <h2 className="text-sm text-bamboo-200">{currentExercise.title}</h2>
        </div>
      </div>

      {/* Score Area */}
      <div className="flex-1 overflow-hidden relative flex flex-col items-center justify-center p-2 sm:p-6">
        <div className="bg-white p-2 rounded-t-xl border-b border-bamboo-100 w-full max-w-4xl text-center text-sm text-gray-500 uppercase tracking-widest font-semibold">
           1 = C (4/4)
        </div>
        <div className="w-full max-w-4xl">
            <JianpuRenderer bars={currentExercise.bars} activeNoteId={activeNoteId} />
        </div>
        
        {/* Mode Indicator Overlay */}
        <div className="mt-4 px-4 py-1 bg-bamboo-200 text-bamboo-800 rounded-full text-xs font-bold tracking-wider uppercase">
            {mode === PlayMode.DEMO ? 'Mode: Demonstration' : 'Mode: Follow Practice'}
        </div>
      </div>

      {/* Controls Area (Sticky Bottom) */}
      <div className="bg-white border-t border-bamboo-200 p-4 sm:p-6 pb-8 shadow-[0_-5px_15px_rgba(0,0,0,0.05)] z-20">
        <div className="max-w-2xl mx-auto flex flex-col gap-4">
          
          {/* Top Row: Metronome & Mode */}
          <div className="flex items-center justify-between gap-4">
            {/* Metronome */}
            <div className="flex-1 flex items-center gap-3 bg-bamboo-50 p-2 rounded-lg border border-bamboo-200">
               <span className="text-xs font-bold text-gray-500 uppercase">BPM</span>
               <input 
                 type="range" 
                 min="40" 
                 max="160" 
                 value={bpm} 
                 onChange={(e) => setBpm(parseInt(e.target.value))}
                 className="flex-1 accent-bamboo-600 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
               />
               <input 
                 type="number" 
                 min="40" 
                 max="160" 
                 value={bpm}
                 onChange={handleBpmChange}
                 className="font-mono font-bold text-bamboo-800 w-12 text-center bg-transparent border-b border-bamboo-300 focus:outline-none focus:border-bamboo-600"
               />
            </div>

            {/* Mode Switch */}
            <button 
              onClick={() => setMode(mode === PlayMode.DEMO ? PlayMode.PRACTICE : PlayMode.DEMO)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-bamboo-100 hover:bg-bamboo-200 text-bamboo-900 transition-colors"
            >
              {mode === PlayMode.DEMO ? (
                <SpeakerWaveIcon className="w-5 h-5 text-bamboo-700" />
              ) : (
                <MusicalNoteIcon className="w-5 h-5 text-gray-600" />
              )}
              <span className="text-xs font-bold">{mode === PlayMode.DEMO ? 'Demo' : 'Practice'}</span>
            </button>
          </div>

          {/* Bottom Row: Transport */}
          <div className="flex items-center justify-center gap-6">
             <button 
                onClick={stop}
                className="p-4 rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200 transition-all active:scale-95"
                aria-label="Stop"
             >
               <StopIcon className="w-6 h-6" />
             </button>

             <button 
               onClick={togglePlay}
               className={`p-6 rounded-full shadow-lg transition-all transform active:scale-95 ${
                 isPlaying 
                  ? 'bg-amber-100 text-amber-600 border-2 border-amber-200' 
                  : 'bg-bamboo-600 text-white hover:bg-bamboo-500'
               }`}
               aria-label={isPlaying ? "Pause" : "Play"}
             >
               {isPlaying ? (
                 <PauseIcon className="w-10 h-10" />
               ) : (
                 <PlayIcon className="w-10 h-10 ml-1" />
               )}
             </button>
          </div>

        </div>
      </div>
    </div>
  );
};