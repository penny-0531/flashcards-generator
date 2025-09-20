import React, { useState, useCallback } from 'react';
import { generateImageForWord, generateWordDetails } from './services/geminiService';
import { type FlashcardData } from './types';
import Flashcard from './components/Flashcard';
import Loader from './components/Loader';
import { SparklesIcon, ExclamationTriangleIcon, DownloadIcon } from './components/Icons';

const FlashcardBack: React.FC<{ data: Omit<FlashcardData, 'imageUrl'> }> = ({ data }) => {
  return (
    <div className="w-full max-w-sm bg-slate-50 rounded-2xl shadow-2xl overflow-hidden transform transition-all duration-500 hover:scale-105 hover:shadow-purple-500/30 p-6 flex flex-col justify-center">
        <div className="text-center mb-4">
            <h2 className="text-3xl font-bold text-slate-800 capitalize tracking-wide">{data.word}</h2>
            <p className="text-2xl text-purple-600 font-semibold">{data.translation}</p>
        </div>
        <div className="border-t border-slate-200 pt-4 space-y-2 text-left">
            <p className="text-slate-700 text-lg">"{data.exampleSentence}"</p>
            <p className="text-slate-500">{data.exampleSentenceTranslation}</p>
        </div>
    </div>
  );
};


const App: React.FC = () => {
  const [word, setWord] = useState<string>('satnav');
  const [flashcard, setFlashcard] = useState<FlashcardData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerateFlashcard = useCallback(async () => {
    if (!word.trim()) {
      setError('Please enter a word.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setFlashcard(null);

    try {
      const [imageUrl, details] = await Promise.all([
        generateImageForWord(word),
        generateWordDetails(word)
      ]);

      setFlashcard({
        word,
        imageUrl,
        translation: details.translation,
        exampleSentence: details.exampleSentence,
        exampleSentenceTranslation: details.exampleSentenceTranslation
      });
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  }, [word]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    handleGenerateFlashcard();
  };

  const handleDownload = useCallback(() => {
    if (!flashcard) return;

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
        setError("Could not create an image for download.");
        return;
    };

    const image = new Image();
    image.src = flashcard.imageUrl;

    image.onload = () => {
      const cardWidth = 500;
      const frontImageHeight = 500;
      const frontTextHeight = 100;
      const cardHeight = frontImageHeight + frontTextHeight;
      const gap = 20;
      
      canvas.width = (cardWidth * 2) + gap;
      canvas.height = cardHeight;
      ctx.fillStyle = 'transparent';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const wrapText = (context: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number): number => {
        const isChinese = /[\u4e00-\u9fa5]/.test(text);
        const characters = isChinese ? text.split('') : text.split(' ');
        const separator = isChinese ? '' : ' ';

        let line = '';
        let currentY = y;
        for (let i = 0; i < characters.length; i++) {
            const testLine = line + characters[i] + separator;
            const metrics = context.measureText(testLine);
            if (metrics.width > maxWidth && i > 0) {
                context.fillText(line, x, currentY);
                line = characters[i] + separator;
                currentY += lineHeight;
            } else {
                line = testLine;
            }
        }
        context.fillText(line.trim(), x, currentY);
        return currentY + lineHeight;
      };

      // -- Draw Front Card (left) --
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(0, 0, cardWidth, frontImageHeight);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, frontImageHeight, cardWidth, frontTextHeight);
      ctx.drawImage(image, 0, 0, cardWidth, frontImageHeight);
      const capitalizedWord = flashcard.word.charAt(0).toUpperCase() + flashcard.word.slice(1);
      ctx.fillStyle = '#1e293b';
      ctx.font = 'bold 48px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(capitalizedWord, cardWidth / 2, frontImageHeight + (frontTextHeight / 2));

      // -- Draw Back Card (right) --
      const backX = cardWidth + gap;
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(backX, 0, cardWidth, cardHeight);
      
      ctx.fillStyle = '#1e293b';
      ctx.font = 'bold 36px sans-serif';
      ctx.fillText(capitalizedWord, backX + cardWidth / 2, 80);
      
      ctx.fillStyle = '#7c3aed';
      ctx.font = '600 30px sans-serif';
      ctx.fillText(flashcard.translation, backX + cardWidth / 2, 130);
      
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(backX + 40, 180);
      ctx.lineTo(backX + cardWidth - 40, 180);
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#334155';
      ctx.font = '18px sans-serif';
      const nextY = wrapText(ctx, `"${flashcard.exampleSentence}"`, backX + 40, 210, cardWidth - 80, 24);

      ctx.fillStyle = '#64748b';
      ctx.font = '16px sans-serif';
      wrapText(ctx, flashcard.exampleSentenceTranslation, backX + 40, nextY + 10, cardWidth - 80, 22);

      const link = document.createElement('a');
      link.download = `${flashcard.word}-flashcard.png`;
      link.href = canvas.toDataURL('image/png');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };

    image.onerror = () => {
        setError("Could not download flashcard due to an image loading error.");
    }
  }, [flashcard]);

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col items-center justify-center p-4 font-sans">
      <div className="w-full max-w-4xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-4xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600">
            AI Word Flashcards
          </h1>
          <p className="text-slate-400 mt-2">Bring words to life with AI-generated images and translations.</p>
        </header>

        <main>
          <form onSubmit={handleSubmit} className="flex max-w-md mx-auto items-center gap-3 mb-8">
            <input
              type="text"
              value={word}
              onChange={(e) => setWord(e.target.value)}
              placeholder="e.g., satnav, astronaut, molecule"
              className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-lg focus:ring-2 focus:ring-pink-500 focus:outline-none transition-all duration-200"
              disabled={isLoading}
            />
            <button
              type="submit"
              className="bg-pink-600 hover:bg-pink-700 disabled:bg-pink-800 disabled:cursor-not-allowed text-white font-bold p-3 rounded-lg transition-colors duration-200 flex items-center justify-center h-[52px] w-[52px] flex-shrink-0"
              disabled={isLoading}
            >
              {isLoading ? <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div> : <SparklesIcon />}
            </button>
          </form>

          <div className="min-h-96 flex items-center justify-center">
            {isLoading && <Loader />}
            {error && (
              <div className="bg-red-900/50 border border-red-500 text-red-300 p-4 rounded-lg flex items-center gap-3">
                <ExclamationTriangleIcon />
                <p>{error}</p>
              </div>
            )}
            {!isLoading && !error && flashcard && (
               <div className="flex flex-col items-center gap-4 w-full">
                  <div className="w-full flex flex-col md:flex-row justify-center items-stretch gap-8 animate-fade-in">
                      <Flashcard data={flashcard} />
                      <FlashcardBack data={flashcard} />
                  </div>
                  <button
                    onClick={handleDownload}
                    className="mt-4 bg-slate-700 hover:bg-slate-600 text-slate-200 font-semibold py-2 px-4 rounded-lg transition-colors duration-200 flex items-center gap-2"
                  >
                    <DownloadIcon />
                    Download
                  </button>
              </div>
            )}
            {!isLoading && !error && !flashcard && (
               <div className="text-center text-slate-500 p-8 border-2 border-dashed border-slate-700 rounded-xl max-w-md mx-auto">
                 <SparklesIcon className="mx-auto h-12 w-12 text-slate-600 mb-4"/>
                 <h2 className="text-xl font-semibold text-slate-400">Ready to learn?</h2>
                 <p>Enter a word and click the magic button to generate your first flashcard!</p>
               </div>
            )}
          </div>
        </main>
      </div>
       <footer className="text-center text-slate-500 mt-8 absolute bottom-4">
        <p>Powered by Gemini AI</p>
      </footer>
    </div>
  );
};

export default App;
