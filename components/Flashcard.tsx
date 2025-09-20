
import React from 'react';
import { type FlashcardData } from '../types';

interface FlashcardProps {
  data: FlashcardData;
}

const Flashcard: React.FC<FlashcardProps> = ({ data }) => {
  return (
    <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl overflow-hidden transform transition-all duration-500 hover:scale-105 hover:shadow-purple-500/30">
      <div className="aspect-square bg-slate-100 flex items-center justify-center">
        <img
          src={data.imageUrl}
          alt={`Illustration of ${data.word}`}
          className="w-full h-full object-cover"
        />
      </div>
      <div className="p-6 bg-slate-50">
        <h2 className="text-center text-3xl font-bold text-slate-800 capitalize tracking-wide">
          {data.word}
        </h2>
      </div>
    </div>
  );
};

// Add a simple fade-in animation using Tailwind config in a style tag, as we can't use external CSS files.
const style = document.createElement('style');
style.innerHTML = `
@keyframes fadeIn {
  from { opacity: 0; transform: scale(0.95); }
  to { opacity: 1; transform: scale(1); }
}
.animate-fade-in {
  animation: fadeIn 0.5s ease-out forwards;
}
`;
document.head.appendChild(style);


export default Flashcard;
