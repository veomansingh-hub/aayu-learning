import React, { useState } from 'react';
import { speak, startListening, playSoundEffect } from '../utils/speech';
import { logLearnedItem } from '../utils/tracker';
import { ArrowLeft, Volume2, Mic, Check, AlertCircle } from 'lucide-react';

const STORIES = [
  {
    sentence: "The cat is on the mat.",
    hindi: "बिल्ली चटाई पर है।",
    keywords: ["cat", "mat"],
    emoji: "🐱🧘"
  },
  {
    sentence: "I see a red balloon.",
    hindi: "मुझे एक लाल गुब्बारा दिख रहा है।",
    keywords: ["red", "balloon"],
    emoji: "🎈👀"
  },
  {
    sentence: "The sun is hot and bright.",
    hindi: "सूरज गर्म और चमकदार है।",
    keywords: ["sun", "hot", "bright"],
    emoji: "☀️🔥"
  },
  {
    sentence: "A little frog can jump high.",
    hindi: "एक छोटा मेंढक ऊंची छलांग लगा सकता है।",
    keywords: ["frog", "jump", "high"],
    emoji: "🐸🦘"
  },
  {
    sentence: "The blue bird sings a sweet song.",
    hindi: "नीली चिड़िया एक मीठा गाना गाती है।",
    keywords: ["blue", "bird", "song"],
    emoji: "🐦🎶"
  }
];

export default function ReadingCorner({ onBack }) {
  const [activeStoryIdx, setActiveStoryIdx] = useState(0);
  const [micState, setMicState] = useState('idle'); // 'idle' | 'listening' | 'success' | 'error'
  const [speechResult, setSpeechResult] = useState('');
  const [isMatch, setIsMatch] = useState(false);

  const activeStory = STORIES[activeStoryIdx];

  const handleSpeakSentence = () => {
    playSoundEffect('click');
    speak(activeStory.sentence, 'en-GB');
  };

  const handleSpeechRecognition = () => {
    playSoundEffect('pop');
    setSpeechResult('');
    setIsMatch(false);

    startListening(
      (result) => {
        setSpeechResult(result);
        
        // Check for matching keywords (simple check for kid friendly tolerance)
        const cleanResult = result.toLowerCase();
        const keywordsMatched = activeStory.keywords.some(word => cleanResult.includes(word));
        
        if (keywordsMatched || cleanResult.includes(activeStory.sentence.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g,""))) {
          setIsMatch(true);
          setMicState('success');
          playSoundEffect('success');
          speak("Amazing pronunciation! बहुत बढ़िया!", 'en-GB');
          logLearnedItem('words', activeStory.keywords[0]);
        } else {
          setIsMatch(false);
          setMicState('error');
          playSoundEffect('fail');
          speak("Almost there! Try repeating after me.", 'en-GB');
        }
      },
      (status) => {
        if (status === 'listening') setMicState('listening');
        if (status === 'idle' && !isMatch) setMicState('idle');
        if (status === 'error') setMicState('error');
      }
    );
  };

  const nextStory = () => {
    playSoundEffect('click');
    setActiveStoryIdx((prev) => (prev + 1) % STORIES.length);
    setMicState('idle');
    setSpeechResult('');
    setIsMatch(false);
  };

  return (
    <div className="reading-container">
      <div className="panel-header">
        <button className="back-btn" onClick={onBack}>
          <ArrowLeft size={24} />
          <span>Home</span>
        </button>
        <h2 className="title-fun">Reading Corner 📖</h2>
        <div style={{ width: 64 }}></div>
      </div>

      <div className="reading-board">
        {/* Story Illustration Card */}
        <div className="reading-card">
          <div className="story-emoji-large">{activeStory.emoji}</div>
          
          <div className="story-content">
            <h3 className="story-en-text">{activeStory.sentence}</h3>
            <p className="story-hi-text">{activeStory.hindi}</p>
          </div>

          <div className="story-buttons-row">
            <button className="action-btn-large yellow" onClick={handleSpeakSentence}>
              <Volume2 size={24} />
              <span>Listen (सुनो)</span>
            </button>

            <button 
              className={`action-btn-large mic-btn ${micState === 'listening' ? 'pulsing red' : micState === 'success' ? 'green' : 'blue'}`}
              onClick={handleSpeechRecognition}
            >
              <Mic size={24} />
              <span>
                {micState === 'listening' ? 'Speak Now! (बोलो)' : micState === 'success' ? 'Amazing! (सही)' : 'Speak (बोलो)'}
              </span>
            </button>
          </div>
        </div>

        {/* Speech Recognition Results Output */}
        {speechResult && (
          <div className={`feedback-bubble ${isMatch ? 'match' : 'no-match'}`}>
            {isMatch ? (
              <Check size={20} className="text-green-600" />
            ) : (
              <AlertCircle size={20} className="text-red-500" />
            )}
            <p className="feedback-speech-text">
              You said: <strong>"{speechResult}"</strong>
            </p>
          </div>
        )}

        <div className="reading-footer-controls">
          <button className="action-btn-large green" onClick={nextStory}>
            Next Sentence 👉
          </button>
        </div>
      </div>
    </div>
  );
}
