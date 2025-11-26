// Music Theory Types

export enum Octave {
  LOW = -1,
  MID = 0,
  HIGH = 1
}

// 0 represents a rest
export type Pitch = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

// Duration relative to a quarter note. 
// 1 = quarter, 0.5 = eighth, 0.25 = sixteenth, 2 = half, 4 = whole
export type Duration = number; 

export interface Note {
  pitch: Pitch;
  octave: Octave;
  duration: Duration;
  id: string; // Unique ID for keying and tracking
  isTied?: boolean; // If true, visually connected to previous
}

export interface Bar {
  notes: Note[];
  id: string;
}

export interface Exercise {
  id: string;
  title: string;
  description?: string;
  timeSignature: [number, number]; // e.g. [4, 4]
  bars: Bar[]; // The music content organized by bars
  baseBpm: number;
}

export interface Lesson {
  id: string;
  title: string;
  subtitle?: string;
  exercises: Exercise[];
}

export enum PlayMode {
  DEMO = 'DEMO', // Flute sound + Click
  PRACTICE = 'PRACTICE' // Click only
}