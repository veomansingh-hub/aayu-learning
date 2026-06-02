import React, { useState, useEffect, useRef } from 'react';
import { speak, playSoundEffect } from '../utils/speech';
import { logLearnedItem, logNeedsPracticeItem } from '../utils/tracker';
import { ArrowLeft, RefreshCw, Volume2, Star, CheckCircle } from 'lucide-react';

const ENGLISH_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const HINDI_SWAR = 'अआइईउऊऋएऐओऔअंअः'.split('');
const HINDI_VYANJAN = 'कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसह'.split('');

const PHONICS_MAP = {
  A: { word: 'Apple', hindi: 'एप्पल (सेब)' },
  B: { word: 'Ball', hindi: 'बॉल (गेंद)' },
  C: { word: 'Cat', hindi: 'कैट (बिल्ली)' },
  D: { word: 'Dog', hindi: 'डॉग (कुत्ता)' },
  E: { word: 'Elephant', hindi: 'एलीफेंट (हाथी)' },
  F: { word: 'Fish', hindi: 'फिश (मछली)' },
  G: { word: 'Grapes', hindi: 'ग्रेप्स (अंगूर)' },
  H: { word: 'Horse', hindi: 'हॉर्स (घोड़ा)' },
  I: { word: 'Igloo', hindi: 'इग्लू (बर्फ का घर)' },
  J: { word: 'Jug', hindi: 'जग (पानी का जग)' },
  K: { word: 'Kite', hindi: 'काइट (पतंग)' },
  L: { word: 'Lion', hindi: 'लायन (शेर)' },
  M: { word: 'Monkey', hindi: 'मंकी (बंदर)' },
  N: { word: 'Nest', hindi: 'नेस्ट (घोंसला)' },
  O: { word: 'Orange', hindi: 'ऑरेंज (संतरा)' },
  P: { word: 'Parrot', hindi: 'पैरट (तोता)' },
  Q: { word: 'Queen', hindi: 'क्वीन (रानी)' },
  R: { word: 'Rabbit', hindi: 'रैबिट (खरगोश)' },
  S: { word: 'Sun', hindi: 'सन (सूरज)' },
  T: { word: 'Tiger', hindi: 'टाइगर (बाघ)' },
  U: { word: 'Umbrella', hindi: 'अम्ब्रेला (छाता)' },
  V: { word: 'Van', hindi: 'वैन (गाड़ी)' },
  W: { word: 'Watch', hindi: 'वॉच (घड़ी)' },
  X: { word: 'Xylophone', hindi: 'जायलोफोन' },
  Y: { word: 'Yak', hindi: 'याक (पहाड़ी बैल)' },
  Z: { word: 'Zebra', hindi: 'ज़ीब्रा' },
};

const HINDI_PHONICS = {
  'अ': 'अनार (Pomegranate)',
  'आ': 'आम (Mango)',
  'इ': 'इमली (Tamarind)',
  'ई': 'ईख (Sugarcane)',
  'उ': 'उल्लू (Owl)',
  'ऊ': 'ऊन (Wool)',
  'ऋ': 'ऋषि (Sage)',
  'ए': 'एड़ी (Heel)',
  'ऐ': 'ऐनक (Spectacles)',
  'ओ': 'ओखली (Mortar)',
  'औ': 'औरत (Woman)',
  'अं': 'अंगूर (Grapes)',
  'अः': 'खाली',
  'क': 'कबूतर (Pigeon)',
  'ख': 'खरगोश (Rabbit)',
  'ग': 'गमला (Flowerpot)',
  'घ': 'घर (House)',
  'ङ': 'खाली',
  'च': 'चम्मच (Spoon)',
  'छ': 'छतरी (Umbrella)',
  'ज': 'जहाज (Ship)',
  'झ': 'झंडा (Flag)',
  'ञ': 'खाली',
  'ट': 'टमाटर (Tomato)',
  'ठ': 'ठठेरा (Coppersmith)',
  'ड': 'डमरू (Drum)',
  'ढ': 'ढक्कन (Lid)',
  'ण': 'खाली',
  'त': 'तरबूज (Watermelon)',
  'थ': 'थर्मस (Flask)',
  'द': 'दवात (Inkpot)',
  'ध': 'धनुष (Bow)',
  'न': 'नल (Tap)',
  'प': 'पतंग (Kite)',
  'फ': 'फल (Fruit)',
  'ब': 'बकरी (Goat)',
  'भ': 'भालू (Bear)',
  'म': 'मछली (Fish)',
  'य': 'यज्ञ (Sacrifice)',
  'र': 'रथ (Chariot)',
  'ल': 'लट्टू (Top)',
  'व': 'वन (Forest)',
  'श': 'शलगम (Turnip)',
  'ष': 'षटकोण (Hexagon)',
  'स': 'सपेरा (Snake Charmer)',
  'ह': 'हवाई जहाज़ (Aeroplane)'
};

export default function TracingBoard({ onBack }) {
  const [mode, setMode] = useState('english'); // 'english' | 'hindi_swar' | 'hindi_vyanjan'
  const [selectedLetter, setSelectedLetter] = useState(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [stars, setStars] = useState([]);
  const canvasRef = useRef(null);
  const ctxRef = useRef(null);
  
  // Tracing length and auto-done timing
  const drawnLength = useRef(0);
  const lastCoords = useRef({ x: 0, y: 0 });
  const autoDoneTimer = useRef(null);

  // Guide kids when they load selection screen
  useEffect(() => {
    if (!selectedLetter) {
      speak("Choose a letter to start writing! लिखने के लिए कोई अक्षर चुनें!", 'en-GB');
    }
  }, [selectedLetter, mode]);

  // Initialize canvas
  useEffect(() => {
    if (selectedLetter && canvasRef.current) {
      const canvas = canvasRef.current;
      canvas.width = canvas.parentElement.clientWidth;
      canvas.height = 380; // Tablet-friendly taller size
      
      const ctx = canvas.getContext('2d');
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 24; // Extra thick for toddler fingers
      ctx.strokeStyle = '#35a7ff'; // Nice friendly blue brush
      ctxRef.current = ctx;
      
      clearCanvas();
      speakLetter(selectedLetter);
      
      // Voice guidance for tracing action
      setTimeout(() => {
        speak("Now, trace inside the letter using your finger!", 'en-GB');
      }, 2500);
    }

    return () => {
      if (autoDoneTimer.current) clearTimeout(autoDoneTimer.current);
    };
  }, [selectedLetter]);

  const speakLetter = (letter) => {
    playSoundEffect('pop');
    if (mode === 'english') {
      const info = PHONICS_MAP[letter];
      speak(`${letter}. ${letter} for ${info.word}`, 'en-GB');
    } else {
      const ph = HINDI_PHONICS[letter] || '';
      speak(`${letter}. ${letter} से ${ph}`, 'hi-IN');
    }
  };

  const clearCanvas = () => {
    if (autoDoneTimer.current) clearTimeout(autoDoneTimer.current);
    if (!canvasRef.current || !ctxRef.current) return;
    const canvas = canvasRef.current;
    const ctx = ctxRef.current;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw guide background letter - Larger for tablets
    ctx.font = 'bold 320px Fredoka, Quicksand, sans-serif';
    ctx.fillStyle = '#f1f5f9';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(selectedLetter, canvas.width / 2, canvas.height / 2 + 10);

    // Draw dashed outline guidelines
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 12]);
    ctx.strokeRect(15, 15, canvas.width - 30, canvas.height - 30);
    ctx.setLineDash([]);
    ctx.strokeStyle = '#35a7ff'; // Draw brush color
    ctx.lineWidth = 24;
    drawnLength.current = 0;
  };

  const getCoordinates = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  };

  const handleStartDraw = (e) => {
    e.preventDefault();
    if (!ctxRef.current) return;
    
    // Clear auto-completion timer if user starts drawing again
    if (autoDoneTimer.current) {
      clearTimeout(autoDoneTimer.current);
      autoDoneTimer.current = null;
    }

    const { x, y } = getCoordinates(e);
    ctxRef.current.beginPath();
    ctxRef.current.moveTo(x, y);
    lastCoords.current = { x, y };
    setIsDrawing(true);
  };

  const handleDraw = (e) => {
    e.preventDefault();
    if (!isDrawing || !ctxRef.current) return;
    const { x, y } = getCoordinates(e);
    
    ctxRef.current.lineTo(x, y);
    ctxRef.current.stroke();

    // Accumulate total line trace distance to avoid premature completion
    const dx = x - lastCoords.current.x;
    const dy = y - lastCoords.current.y;
    drawnLength.current += Math.sqrt(dx * dx + dy * dy);
    lastCoords.current = { x, y };
  };

  const handleStopDraw = () => {
    if (!isDrawing) return;
    setIsDrawing(false);

    // If child has drawn a substantial amount, set a timeout to trigger auto-complete
    if (drawnLength.current > 180) {
      autoDoneTimer.current = setTimeout(() => {
        handleComplete();
      }, 1200); // 1.2s of inactivity triggers auto-completion!
    }
  };

  const handleComplete = () => {
    if (autoDoneTimer.current) clearTimeout(autoDoneTimer.current);
    playSoundEffect('success');
    
    // Log in tracker
    const category = mode === 'english' ? 'englishLetters' : 'hindiLetters';
    logLearnedItem(category, selectedLetter);
    
    // Trigger celebration particles
    const id = Date.now();
    setStars(prev => [...prev, id]);
    setTimeout(() => {
      setStars(prev => prev.filter(item => item !== id));
      setSelectedLetter(null); // Return to alphabet grid
    }, 1800);

    if (mode === 'english') {
      speak(`Excellent! You traced ${selectedLetter}!`, 'en-GB');
    } else {
      speak(`बहुत बढ़िया! आपने ${selectedLetter} लिखा!`, 'hi-IN');
    }
  };

  const getLetters = () => {
    if (mode === 'english') return ENGLISH_ALPHABET;
    if (mode === 'hindi_swar') return HINDI_SWAR;
    return HINDI_VYANJAN;
  };


  return (
    <div className="tracing-container">
      {stars.map((id) => (
        <div key={id} className="celebration-overlay">
          <div className="star-bounce">⭐</div>
          <div className="star-bounce-delayed">🌟</div>
          <div className="star-text">Amazing! बहुत बढ़िया!</div>
        </div>
      ))}

      <div className="panel-header">
        <button className="back-btn" onClick={selectedLetter ? () => setSelectedLetter(null) : onBack}>
          <ArrowLeft size={24} />
          <span>{selectedLetter ? 'Back' : 'Home'}</span>
        </button>
        <h2 className="title-fun">
          {selectedLetter ? `Trace "${selectedLetter}"` : 'Choose a Letter!'}
        </h2>
        <div></div>
      </div>

      {!selectedLetter ? (
        <>
          <div className="mode-toggle-bar">
            <button 
              className={`mode-tab ${mode === 'english' ? 'active' : ''}`}
              onClick={() => { setMode('english'); playSoundEffect('click'); }}
            >
              🇬🇧 English (A-Z)
            </button>
            <button 
              className={`mode-tab ${mode === 'hindi_swar' ? 'active' : ''}`}
              onClick={() => { setMode('hindi_swar'); playSoundEffect('click'); }}
            >
              🇮🇳 स्वर (Hindi)
            </button>
            <button 
              className={`mode-tab ${mode === 'hindi_vyanjan' ? 'active' : ''}`}
              onClick={() => { setMode('hindi_vyanjan'); playSoundEffect('click'); }}
            >
              🇮🇳 व्यंजन (Hindi)
            </button>
          </div>

          <div className="alphabet-grid">
            {getLetters().map((letter) => (
              <button 
                key={letter} 
                className="letter-bubble"
                onClick={() => setSelectedLetter(letter)}
              >
                <span className="bubble-text">{letter}</span>
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className="tracing-board-layout">
          <div className="tracing-canvas-area">
            <canvas 
              ref={canvasRef}
              onMouseDown={handleStartDraw}
              onMouseMove={handleDraw}
              onMouseUp={handleStopDraw}
              onMouseLeave={handleStopDraw}
              onTouchStart={handleStartDraw}
              onTouchMove={handleDraw}
              onTouchEnd={handleStopDraw}
              className="tracing-canvas"
            />
            <div className="canvas-controls">
              <button className="icon-btn-round yellow" onClick={clearCanvas} title="Try Again">
                <RefreshCw size={24} />
                <span>Try Again</span>
              </button>
              <button className="icon-btn-round blue" onClick={() => speakLetter(selectedLetter)} title="Listen">
                <Volume2 size={24} />
                <span>Listen</span>
              </button>
              <button className="icon-btn-round green" onClick={handleComplete} title="Done">
                <CheckCircle size={24} />
                <span>Done!</span>
              </button>
            </div>
          </div>

          <div className="visual-card">
            {mode === 'english' ? (
              <>
                <div className="card-emoji">
                  {PHONICS_MAP[selectedLetter] && (
                    selectedLetter === 'A' ? '🍎' :
                    selectedLetter === 'B' ? '⚽' :
                    selectedLetter === 'C' ? '🐱' :
                    selectedLetter === 'D' ? '🐶' :
                    selectedLetter === 'E' ? '🐘' :
                    selectedLetter === 'F' ? '🐟' :
                    selectedLetter === 'G' ? '🍇' :
                    selectedLetter === 'H' ? '🐴' :
                    selectedLetter === 'I' ? '⛺' :
                    selectedLetter === 'J' ? '🫙' :
                    selectedLetter === 'K' ? '🪁' :
                    selectedLetter === 'L' ? '🦁' :
                    selectedLetter === 'M' ? '🐒' :
                    selectedLetter === 'N' ? '🪺' :
                    selectedLetter === 'O' ? '🍊' :
                    selectedLetter === 'P' ? '🦜' :
                    selectedLetter === 'Q' ? '👸' :
                    selectedLetter === 'R' ? '🐰' :
                    selectedLetter === 'S' ? '☀️' :
                    selectedLetter === 'T' ? '🐅' :
                    selectedLetter === 'U' ? '⛱️' :
                    selectedLetter === 'V' ? '🚐' :
                    selectedLetter === 'W' ? '⌚' :
                    selectedLetter === 'X' ? '🎹' :
                    selectedLetter === 'Y' ? '🐂' : '🦓'
                  )}
                </div>
                <div className="card-words">
                  <h3 className="card-word-en">{PHONICS_MAP[selectedLetter]?.word}</h3>
                  <p className="card-word-hi">{PHONICS_MAP[selectedLetter]?.hindi}</p>
                </div>
              </>
            ) : (
              <>
                <div className="card-emoji">
                  {selectedLetter === 'अ' ? '🍎' :
                   selectedLetter === 'आ' ? '🥭' :
                   selectedLetter === 'इ' ? '🫘' :
                   selectedLetter === 'ई' ? '🎋' :
                   selectedLetter === 'उ' ? '🦉' :
                   selectedLetter === 'ऊ' ? '🧶' :
                   selectedLetter === 'क' ? '🐦' :
                   selectedLetter === 'ख' ? '🐰' :
                   selectedLetter === 'ग' ? '🪴' :
                   selectedLetter === 'घ' ? '🏠' :
                   selectedLetter === 'च' ? '🥄' :
                   selectedLetter === 'छ' ? '⛱️' :
                   selectedLetter === 'ज' ? '🚢' :
                   selectedLetter === 'झ' ? '🚩' :
                   selectedLetter === 'ट' ? '🍅' :
                   selectedLetter === 'त' ? '🍉' :
                   selectedLetter === 'न' ? '🚰' :
                   selectedLetter === 'प' ? '🪁' :
                   selectedLetter === 'फ' ? '🍎' :
                   selectedLetter === 'ब' ? '🐐' :
                   selectedLetter === 'भ' ? '🐻' :
                   selectedLetter === 'म' ? '🐟' :
                   selectedLetter === 'र' ? '🛺' :
                   selectedLetter === 'ल' ? '🪵' :
                   selectedLetter === 'स' ? '🐍' :
                   selectedLetter === 'ह' ? '✈️' : '✨'}
                </div>
                <div className="card-words">
                  <h3 className="card-word-en">{HINDI_PHONICS[selectedLetter]}</h3>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
