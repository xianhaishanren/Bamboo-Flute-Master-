import React from 'react';
import { HashRouter, Routes, Route, Link } from 'react-router-dom';
import { lessons } from './data/lesson23';
import { PracticeRoom } from './pages/PracticeRoom';
import { ChevronRightIcon, MusicalNoteIcon } from '@heroicons/react/24/solid';

const LessonList: React.FC = () => {
  return (
    <div className="h-full overflow-y-auto bg-bamboo-50 font-sans">
      {/* Header */}
      <header className="bg-gradient-to-r from-bamboo-700 to-bamboo-600 text-white p-6 shadow-lg">
        <h1 className="text-3xl font-serif font-bold mb-2">Bamboo Flute Master</h1>
        <p className="text-bamboo-100 opacity-90">Digital Practice Companion</p>
      </header>

      {/* Content */}
      <main className="max-w-3xl mx-auto p-4 sm:p-6">
        <div className="space-y-8">
          {lessons.map((lesson) => (
            <div key={lesson.id} className="bg-white rounded-2xl shadow-sm border border-bamboo-200 overflow-hidden">
              <div className="bg-bamboo-100 px-6 py-4 border-b border-bamboo-200 flex justify-between items-center">
                <div>
                  <h2 className="text-xl font-bold text-bamboo-900">{lesson.title}</h2>
                  {lesson.subtitle && <p className="text-sm text-bamboo-700">{lesson.subtitle}</p>}
                </div>
                <div className="text-bamboo-400">
                    <MusicalNoteIcon className="w-8 h-8 opacity-20" />
                </div>
              </div>
              
              <div className="divide-y divide-gray-100">
                {lesson.exercises.map((exercise) => (
                  <Link 
                    key={exercise.id} 
                    to={`/lesson/${lesson.id}/exercise/${exercise.id}`}
                    className="block hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center px-6 py-5">
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                           <span className="w-2 h-2 rounded-full bg-bamboo-500"></span>
                           {exercise.title}
                        </h3>
                        {exercise.description && (
                          <p className="text-sm text-gray-500 ml-4 mt-1">{exercise.description}</p>
                        )}
                      </div>
                      <ChevronRightIcon className="w-5 h-5 text-gray-300" />
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </main>
      
      <footer className="text-center text-gray-400 text-sm py-8">
        <p>Interactive Jianpu & Audio Synthesis</p>
      </footer>
    </div>
  );
};

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<LessonList />} />
        <Route path="/lesson/:lessonId/exercise/:exerciseId" element={<PracticeRoom />} />
      </Routes>
    </HashRouter>
  );
}