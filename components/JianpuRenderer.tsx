import React, { useRef, useEffect } from 'react';
import { Note, Bar, Octave } from '../types';

interface JianpuRendererProps {
  bars: Bar[];
  activeNoteId: string | null;
}

const NoteDisplay: React.FC<{ note: Note; isActive: boolean }> = ({ note, isActive }) => {
  const isRest = note.pitch === 0;
  
  // Base text
  const noteText = isRest ? '0' : note.pitch.toString();

  // Underlines (Duration based)
  const underlineCount = note.duration === 0.5 ? 1 : note.duration === 0.25 ? 2 : 0;

  // Dashes (for durations >= 2)
  const dashes = note.duration >= 2 ? Array(note.duration - 1).fill('-') : [];

  return (
    <div className={`flex items-baseline mx-1 transition-colors duration-100 ${isActive ? 'text-red-600 scale-110 font-bold' : 'text-gray-800'}`}>
      
      {/* Main Note Group */}
      <div className="relative flex flex-col items-center mx-1">
        
        {/* The Number */}
        <span className="text-xl sm:text-2xl font-serif relative z-10 py-1 leading-none">
          {noteText}
        </span>

        {/* Octave Dot High (One dot above) */}
        {note.octave === Octave.HIGH && !isRest && (
          <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-current rounded-full"></div>
        )}

        {/* Octave Dot Low (One dot below) */}
        {note.octave === Octave.LOW && !isRest && (
          <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-current rounded-full"></div>
        )}

        {/* Rhythm Underlines */}
        {underlineCount > 0 && (
          <div className="absolute -bottom-1 w-full flex flex-col gap-[2px]">
            {Array.from({ length: underlineCount }).map((_, i) => (
              <div key={i} className="w-full h-[2px] bg-current"></div>
            ))}
          </div>
        )}
      </div>

      {/* Extension Dashes */}
      {dashes.map((_, i) => (
        <span key={i} className="mx-2 text-xl font-light opacity-80">
          —
        </span>
      ))}
    </div>
  );
};

export const JianpuRenderer: React.FC<JianpuRendererProps> = ({ bars, activeNoteId }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to active note
  useEffect(() => {
    if (activeNoteId && containerRef.current) {
      const activeEl = containerRef.current.querySelector(`[data-note-id="${activeNoteId}"]`);
      if (activeEl) {
        activeEl.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
      }
    }
  }, [activeNoteId]);

  return (
    <div 
      ref={containerRef}
      className="w-full overflow-x-auto overflow-y-auto max-h-[60vh] p-4 bg-white shadow-inner rounded-xl border-2 border-bamboo-200 hide-scrollbar"
    >
      <div className="flex flex-wrap items-center justify-start gap-y-12 min-w-max pb-8 px-4">
        {bars.map((bar, barIndex) => (
          <div key={bar.id} className="flex items-center relative">
            {/* Bar Content */}
            <div className="flex items-baseline px-2">
              {bar.notes.map((note) => (
                <div key={note.id} data-note-id={note.id}>
                  <NoteDisplay note={note} isActive={note.id === activeNoteId} />
                </div>
              ))}
            </div>

            {/* Bar Line */}
            <div className="w-[1px] h-10 bg-gray-400 mx-2 self-center"></div>
          </div>
        ))}
        
        {/* Final double bar line */}
        <div className="flex h-10 gap-1 mx-2 self-center">
            <div className="w-[1px] bg-gray-800 h-full"></div>
            <div className="w-[3px] bg-gray-800 h-full"></div>
        </div>
      </div>
    </div>
  );
};