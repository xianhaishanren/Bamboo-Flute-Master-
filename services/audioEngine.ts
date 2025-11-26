import { Note, Octave } from '../types';

// Standard frequency mapping for Key of C
const BASE_FREQ_MAP: Record<number, number> = {
  0: 0,      // Rest
  1: 261.63, // C4
  2: 293.66, // D4
  3: 329.63, // E4
  4: 349.23, // F4
  5: 392.00, // G4
  6: 440.00, // A4
  7: 493.88  // B4
};

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private isPlaying: boolean = false;
  private lookahead = 25.0; // ms
  private scheduleAheadTime = 0.1; // seconds
  
  private nextNoteTime = 0.0;
  private nextBeatTime = 0.0;
  
  private timerID: number | null = null;
  private flatNoteList: Note[] = [];
  private currentNoteIndex = 0;
  
  private bpm = 60;
  private onNotePlay: ((noteId: string) => void) | null = null;
  private onStop: (() => void) | null = null;
  private mode: 'DEMO' | 'PRACTICE' = 'DEMO';
  
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;

  constructor() {}

  public init() {
    if (!this.ctx) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioContextClass();
      
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.6;
      
      // Add compression to handle the mix of noise and tones
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -10;
      this.compressor.knee.value = 40;
      this.compressor.ratio.value = 12;
      this.compressor.attack.value = 0;
      this.compressor.release.value = 0.25;

      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);
    }
  }

  public loadExercise(notes: Note[], bpm: number) {
    this.flatNoteList = notes;
    this.bpm = bpm;
  }

  public setBpm(bpm: number) {
    this.bpm = bpm;
  }

  public setMode(mode: 'DEMO' | 'PRACTICE') {
    this.mode = mode;
  }

  public setCallbacks(onNotePlay: (id: string) => void, onStop: () => void) {
    this.onNotePlay = onNotePlay;
    this.onStop = onStop;
  }

  public async start() {
    this.init();
    if (this.ctx?.state === 'suspended') {
      await this.ctx.resume();
    }

    if (this.isPlaying) return;

    this.isPlaying = true;
    this.currentNoteIndex = 0;
    
    // Start slightly in the future
    const startTime = this.ctx!.currentTime + 0.1;
    this.nextNoteTime = startTime;
    this.nextBeatTime = startTime;
    
    this.scheduler();
  }

  public stop() {
    this.isPlaying = false;
    if (this.timerID !== null) {
      window.clearTimeout(this.timerID);
      this.timerID = null;
    }
    // We let sounds decay naturally or rely on nodes stopping themselves
    if (this.onStop) this.onStop();
  }

  private scheduler() {
    if (!this.ctx) return;

    // 1. Schedule Notes
    while (this.nextNoteTime < this.ctx.currentTime + this.scheduleAheadTime) {
      if (this.currentNoteIndex >= this.flatNoteList.length) {
        // End of song logic
        const buffer = 2.0; 
        if (this.ctx.currentTime > this.nextNoteTime + buffer) {
             this.stop();
             return;
        }
        break; 
      } else {
        this.scheduleNote(this.currentNoteIndex, this.nextNoteTime);
        this.advanceNote();
      }
    }

    // 2. Schedule Metronome Beats (Independent of notes)
    // We continue scheduling beats as long as we have notes to play
    // or until we hit the end of the last note.
    
    // Approximate duration of song so far to decide when to stop clicking
    const isSongFinished = this.currentNoteIndex >= this.flatNoteList.length;
    
    if (this.isPlaying && (!isSongFinished || this.nextBeatTime < this.nextNoteTime)) {
        while (this.nextBeatTime < this.ctx.currentTime + this.scheduleAheadTime) {
            this.playClick(this.nextBeatTime);
            this.advanceBeat();
        }
    }

    // Check for global finish
    if (isSongFinished && this.ctx.currentTime > this.nextNoteTime + 0.5) {
        this.stop();
        return;
    }

    if (this.isPlaying) {
      this.timerID = window.setTimeout(() => this.scheduler(), this.lookahead);
    }
  }

  private advanceNote() {
    const note = this.flatNoteList[this.currentNoteIndex];
    const secondsPerBeat = 60.0 / this.bpm;
    // note.duration is in quarter notes
    this.nextNoteTime += note.duration * secondsPerBeat;
    this.currentNoteIndex++;
  }

  private advanceBeat() {
      const secondsPerBeat = 60.0 / this.bpm;
      this.nextBeatTime += secondsPerBeat; // Always advance by 1 beat (quarter note)
  }

  private scheduleNote(index: number, time: number) {
    if (!this.ctx || !this.masterGain) return;
    const note = this.flatNoteList[index];

    // Visual Sync
    const timeToNote = (time - this.ctx.currentTime) * 1000;
    setTimeout(() => {
        if(this.isPlaying && this.onNotePlay) {
            this.onNotePlay(note.id);
        }
    }, Math.max(0, timeToNote));

    // Flute Synthesis (Demo Mode Only)
    if (this.mode === 'DEMO' && note.pitch !== 0) {
       this.playFluteSound(note, time);
    }
  }

  private playFluteSound(note: Note, time: number) {
      if(!this.ctx || !this.masterGain) return;

      // Pitch calc
      let freq = BASE_FREQ_MAP[note.pitch];
      if (note.octave === Octave.LOW) freq /= 2;
      if (note.octave === Octave.HIGH) freq *= 2;

      // Duration calc
      const beatDuration = 60.0 / this.bpm;
      const noteDuration = note.duration * beatDuration;
      
      // Legato-ish overlap, but with a slight breath gap for articulation
      // If it's a fast note, gap is smaller
      const gap = Math.min(0.05, noteDuration * 0.1);
      const playDuration = noteDuration - gap;
      const stopTime = time + playDuration;

      // --- 1. Tone Generator (Sine + Harmonics) ---
      const osc1 = this.ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.value = freq;

      const osc2 = this.ctx.createOscillator(); // 2nd harmonic
      osc2.type = 'sine'; 
      osc2.frequency.value = freq * 2;

      const osc3 = this.ctx.createOscillator(); // 3rd harmonic (subtle)
      osc3.type = 'triangle';
      osc3.frequency.value = freq * 3;

      // --- 2. Vibrato (LFO) ---
      const lfo = this.ctx.createOscillator();
      lfo.frequency.value = 5.0; // ~5Hz vibrato
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = freq * 0.01; // +/- 1% pitch
      
      // Delay vibrato onset
      const vibratoDelay = this.ctx.createGain();
      vibratoDelay.gain.setValueAtTime(0, time);
      vibratoDelay.gain.linearRampToValueAtTime(1, time + 0.5); // Fade in vibrato
      
      lfo.connect(lfoGain);
      lfoGain.connect(vibratoDelay);
      // Connect vibrato to oscillators
      vibratoDelay.connect(osc1.frequency);
      vibratoDelay.connect(osc2.frequency);

      // --- 3. Breath Noise (Air) ---
      const bufferSize = this.ctx.sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.5;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      // Filter noise to sound like air blowing across a hole
      const noiseFilter = this.ctx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.value = freq * 1.5; // Relate air pitch to note
      noiseFilter.Q.value = 2; // Resonance

      const noiseGain = this.ctx.createGain();
      // Attack Chiff (Burst of air at start)
      noiseGain.gain.setValueAtTime(0, time);
      noiseGain.gain.linearRampToValueAtTime(0.4, time + 0.03);
      noiseGain.gain.exponentialRampToValueAtTime(0.08, time + 0.15); // Settle down
      noiseGain.gain.linearRampToValueAtTime(0, stopTime);

      // --- 4. Envelope (ADSR) ---
      const mainGain = this.ctx.createGain();
      mainGain.gain.setValueAtTime(0, time);
      mainGain.gain.linearRampToValueAtTime(0.7, time + 0.1); // Attack
      mainGain.gain.setValueAtTime(0.6, stopTime - 0.05); // Sustain level
      mainGain.gain.linearRampToValueAtTime(0, stopTime); // Release

      // Mixing Harmonics
      const osc2Gain = this.ctx.createGain();
      osc2Gain.gain.value = 0.25; // Lower volume for 2nd harmonic
      
      const osc3Gain = this.ctx.createGain();
      osc3Gain.gain.value = 0.05; // Very low for 3rd

      osc1.connect(mainGain);
      osc2.connect(osc2Gain); osc2Gain.connect(mainGain);
      osc3.connect(osc3Gain); osc3Gain.connect(mainGain);

      noise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(this.masterGain); // Noise bypasses tonal envelope slightly

      mainGain.connect(this.masterGain);

      // Start/Stop
      osc1.start(time); osc1.stop(stopTime + 0.1);
      osc2.start(time); osc2.stop(stopTime + 0.1);
      osc3.start(time); osc3.stop(stopTime + 0.1);
      noise.start(time); noise.stop(stopTime + 0.1);
      lfo.start(time); lfo.stop(stopTime + 0.1);
  }

  private playClick(time: number) {
      if(!this.ctx || !this.masterGain) return;
      
      // Woodblock-ish Metronome
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1000, time);
      osc.frequency.exponentialRampToValueAtTime(600, time + 0.05);
      
      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(0.4, time + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination); // Direct to output to ensure clarity
      
      osc.start(time);
      osc.stop(time + 0.1);
  }
}

export const audioEngine = new AudioEngine();