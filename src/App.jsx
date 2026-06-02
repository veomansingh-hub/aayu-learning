import React, { useState, useEffect } from 'react';
import TracingBoard from './components/TracingBoard';
import SpellingSafari from './components/SpellingSafari';
import WonderLab from './components/WonderLab';
import ReadingCorner from './components/ReadingCorner';
import ParentZone from './components/ParentZone';
import { startSession, endSession, switchTopic } from './utils/tracker';
import { playSoundEffect, speak } from './utils/speech';
import { Settings } from 'lucide-react';

export default function App() {
  const [activeScreen, setActiveScreen] = useState('welcome'); // 'welcome' | 'tracing' | 'spelling' | 'science' | 'reading' | 'parent'

  // Initialize and track user session
  useEffect(() => {
    startSession();
    // Greet the child on application load
    speak("Hello! Welcome to Aayu! Let us learn and play!", 'en-GB');

    return () => {
      endSession();
    };
  }, []);

  // Sync tracker topic weights
  useEffect(() => {
    if (activeScreen === 'welcome') {
      switchTopic(null);
    } else if (activeScreen === 'tracing') {
      switchTopic('english'); // Tracing counts towards english/hindi
    } else if (activeScreen === 'spelling') {
      switchTopic('spelling');
    } else if (activeScreen === 'science') {
      switchTopic('science');
    } else if (activeScreen === 'reading') {
      switchTopic('reading');
    }
  }, [activeScreen]);

  const handleNavigate = (screen) => {
    playSoundEffect('pop');
    setActiveScreen(screen);
  };

  const renderActiveScreen = () => {
    switch (activeScreen) {
      case 'tracing':
        return <TracingBoard onBack={() => handleNavigate('welcome')} />;
      case 'spelling':
        return <SpellingSafari onBack={() => handleNavigate('welcome')} />;
      case 'science':
        return <WonderLab onBack={() => handleNavigate('welcome')} />;
      case 'reading':
        return <ReadingCorner onBack={() => handleNavigate('welcome')} />;
      case 'parent':
        return <ParentZone onBack={() => handleNavigate('welcome')} />;
      default:
        return (
          <div className="welcome-screen">
            <button 
              className="parent-zone-trigger" 
              onClick={() => handleNavigate('parent')}
            >
              <Settings size={18} />
              <span>Parent Zone</span>
            </button>

            <div className="app-title-wrapper">
              <div className="app-logo">🎨🦁🚀</div>
              <h1 className="title-fun">Aayu Learn & Play</h1>
              <p className="subtitle-fun">Let's learn English, Hindi & Early Science!</p>
            </div>

            <div className="games-grid">
              <button 
                className="game-card-btn orange animate-hover" 
                onClick={() => handleNavigate('tracing')}
              >
                <span className="game-card-icon">✏️</span>
                <span className="game-card-title">Letter Tracing</span>
                <span className="game-card-desc">Learn English and Hindi writing!</span>
              </button>

              <button 
                className="game-card-btn blue animate-hover" 
                onClick={() => handleNavigate('spelling')}
              >
                <span className="game-card-icon">🦁</span>
                <span className="game-card-title">Spelling Safari</span>
                <span className="game-card-desc">Spell simple words and earn stars!</span>
              </button>

              <button 
                className="game-card-btn green animate-hover" 
                onClick={() => handleNavigate('science')}
              >
                <span className="game-card-icon">🧪</span>
                <span className="game-card-title">Wonder Lab</span>
                <span className="game-card-desc">Play with gravity, magnets, and water!</span>
              </button>

              <button 
                className="game-card-btn purple animate-hover" 
                onClick={() => handleNavigate('reading')}
              >
                <span className="game-card-icon">📖</span>
                <span className="game-card-title">Reading Corner</span>
                <span className="game-card-desc">Listen and practice speaking sentences!</span>
              </button>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="app-container">
      {renderActiveScreen()}
    </div>
  );
}
