import React, { useState, useEffect } from 'react';
import { speak, speakBlended, playSoundEffect } from '../utils/speech';
import { logLearnedItem, logNeedsPracticeItem } from '../utils/tracker';
import { ArrowLeft, RefreshCw, Volume2 } from 'lucide-react';

const WORDS_POOL = [
  { word: 'CAT', emoji: '🐱', hint: 'बिल्ली (Cat)' },
  { word: 'DOG', emoji: '🐶', hint: 'कुत्ता (Dog)' },
  { word: 'SUN', emoji: '☀️', hint: 'सूरज (Sun)' },
  { word: 'RED', emoji: '🔴', hint: 'लाल (Red)' },
  { word: 'TOY', emoji: '🧸', hint: 'खिलौना (Toy)' },
  { word: 'BOX', emoji: '📦', hint: 'डिब्बा (Box)' },
  { word: 'CUP', emoji: '🥛', hint: 'कप (Cup)' },
  { word: 'FOX', emoji: '🦊', hint: 'लोमड़ी (Fox)' },
  { word: 'FISH', emoji: '🐟', hint: 'मछली (Fish)' },
  { word: 'FROG', emoji: '🐸', hint: 'मेढक (Frog)' },
  { word: 'BALL', emoji: '⚽', hint: 'गेंद (Ball)' },
  { word: 'TREE', emoji: '🌳', hint: 'पेड़ (Tree)' },
  { word: 'BOAT', emoji: '⛵', hint: 'नाव (Boat)' },
  { word: 'DUCK', emoji: '🦆', hint: 'बतख (Duck)' }
];

export default function SpellingSafari({ onBack }) {
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [scrambledLetters, setScrambledLetters] = useState([]);
  const [spelledWord, setSpelledWord] = useState([]);
  const [isSuccess, setIsSuccess] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);

  const activeWordObj = WORDS_POOL[currentWordIndex];

  // Set up word spelling puzzle
  useEffect(() => {
    if (activeWordObj) {
      // Scramble letters
      const letters = activeWordObj.word.split('');
      const scrambled = [...letters]
        .sort(() => Math.random() - 0.5)
        .map((char, index) => ({ id: `${char}-${index}`, char }));
      
      setScrambledLetters(scrambled);
      setSpelledWord(Array(letters.length).fill(null));
      setIsSuccess(false);
      setFailedAttempts(0);
      
      // Introduce word
      speak(`Spell the word ${activeWordObj.word}. ${activeWordObj.emoji}`, 'en-GB');
    }
  }, [currentWordIndex]);

  const handleLetterClick = (letterObj, scrambledIndex) => {
    if (isSuccess) return;
    
    // Find next empty spot in spelledWord
    const emptyIndex = spelledWord.indexOf(null);
    if (emptyIndex === -1) return;

    // Check if matching the correct character in sequence
    const expectedChar = activeWordObj.word[emptyIndex];
    
    if (letterObj.char === expectedChar) {
      // Correct Match!
      playSoundEffect('click');
      speak(letterObj.char, 'en-GB');
      
      const newSpelled = [...spelledWord];
      newSpelled[emptyIndex] = letterObj.char;
      setSpelledWord(newSpelled);

      // Remove from available scrambled letters
      setScrambledLetters(scrambledLetters.filter((_, idx) => idx !== scrambledIndex));

      // Check if finished
      if (newSpelled.indexOf(null) === -1) {
        handleSuccess();
      }
    } else {
      // Wrong Letter!
      playSoundEffect('fail');
      speak(`No, that is not ${expectedChar}. Try again!`, 'en-GB');
      setFailedAttempts(prev => prev + 1);
      
      // Log for parents' dashboard
      logNeedsPracticeItem('words', activeWordObj.word);
    }
  };

  const handleSuccess = async () => {
    setIsSuccess(true);
    playSoundEffect('success');
    logLearnedItem('words', activeWordObj.word);
    await speakBlended(activeWordObj.word);
    await speak(`Great job! You spelled ${activeWordObj.word}!`, 'en-GB');
  };

  const resetPuzzle = () => {
    playSoundEffect('pop');
    // Force re-triggering the useEffect
    setCurrentWordIndex(prev => prev);
    const letters = activeWordObj.word.split('');
    const scrambled = [...letters]
      .sort(() => Math.random() - 0.5)
      .map((char, index) => ({ id: `${char}-${index}`, char }));
    setScrambledLetters(scrambled);
    setSpelledWord(Array(letters.length).fill(null));
    setIsSuccess(false);
  };

  const nextWord = () => {
    playSoundEffect('click');
    setCurrentWordIndex((prev) => (prev + 1) % WORDS_POOL.length);
  };

  return (
    <div className="spelling-container">
      <div className="panel-header">
        <button className="back-btn" onClick={onBack}>
          <ArrowLeft size={24} />
          <span>Home</span>
        </button>
        <h2 className="title-fun">Spelling Safari 🦁</h2>
        <div style={{ width: 64 }}></div>
      </div>

      <div className="spelling-board">
        {/* Visual Target Card */}
        <div className="spelling-card">
          <div className="spelling-emoji-large">{activeWordObj.emoji}</div>
          <p className="spelling-hint-text">{activeWordObj.hint}</p>
          <button 
            className="icon-btn-round yellow"
            onClick={() => speak(activeWordObj.word, 'en-GB')}
            title="Hear Word"
          >
            <Volume2 size={24} />
            <span>Hear Word</span>
          </button>
        </div>

        {/* Spelling Slots */}
        <div className="slots-row">
          {spelledWord.map((letter, idx) => (
            <div 
              key={idx} 
              className={`letter-slot ${letter ? 'filled' : 'empty'} ${isSuccess ? 'pulse-success' : ''}`}
            >
              {letter || ''}
            </div>
          ))}
        </div>

        {/* Scrambled Choice Letter Pool */}
        {!isSuccess ? (
          <div className="letters-pool">
            {scrambledLetters.map((item, idx) => (
              <button
                key={item.id}
                className="letter-bubble spelling-bubble animate-bounce"
                onClick={() => handleLetterClick(item, idx)}
              >
                {item.char}
              </button>
            ))}
          </div>
        ) : (
          <div className="success-banner">
            <span className="success-emoji">🌟 Perfect! 🌟</span>
            <button className="action-btn-large green" onClick={nextWord}>
              Next Word 👉
            </button>
          </div>
        )}

        <div className="spelling-footer-controls">
          <button className="icon-btn-round yellow" onClick={resetPuzzle}>
            <RefreshCw size={20} />
            <span>Restart</span>
          </button>
        </div>
      </div>
    </div>
  );
}
