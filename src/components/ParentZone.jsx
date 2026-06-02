import React, { useState, useEffect } from 'react';
import { getTrackerData, clearTrackerData } from '../utils/tracker';
import { ArrowLeft, Clock, Award, AlertTriangle, RefreshCw, KeyRound } from 'lucide-react';
import { playSoundEffect, speak } from '../utils/speech';

export default function ParentZone({ onBack }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [gateQuestion, setGateQuestion] = useState({ q: '', ans: 0 });
  const [parentAnswer, setParentAnswer] = useState('');
  const [gateError, setGateError] = useState(false);
  const [stats, setStats] = useState(null);

  // Generate gate math problem
  useEffect(() => {
    generateGateQuestion();
    setStats(getTrackerData());
  }, []);

  const generateGateQuestion = () => {
    const num1 = Math.floor(Math.random() * 10) + 5;
    const num2 = Math.floor(Math.random() * 8) + 2;
    setGateQuestion({
      q: `What is ${num1} + ${num2}?`,
      ans: num1 + num2
    });
    setParentAnswer('');
    setGateError(false);
    
    // Speak the question out loud
    speak(`Parent Gate. Solve the math problem: What is ${num1} plus ${num2}?`, 'en-GB');
  };


  const handleGateSubmit = (e) => {
    e.preventDefault();
    if (parseInt(parentAnswer) === gateQuestion.ans) {
      playSoundEffect('success');
      setIsAuthenticated(true);
    } else {
      playSoundEffect('fail');
      setGateError(true);
      generateGateQuestion();
    }
  };

  const handleClear = () => {
    if (confirm("Are you sure you want to clear all learning records?")) {
      clearTrackerData();
      setStats(getTrackerData());
      playSoundEffect('pop');
    }
  };

  const formatDuration = (seconds) => {
    if (!seconds) return '0 minutes';
    const mins = Math.floor(seconds / 60);
    if (mins === 0) return `${seconds} seconds`;
    return `${mins} min ${seconds % 60} sec`;
  };

  if (!isAuthenticated) {
    return (
      <div className="parent-gate-container">
        <div className="gate-card">
          <div className="gate-header">
            <KeyRound size={48} className="gate-icon" />
            <h2 className="title-fun">Parent Zone Lock</h2>
            <p className="gate-subtitle">Only parents can enter! Solve the math problem:</p>
          </div>

          <form onSubmit={handleGateSubmit} className="gate-form">
            <h3 className="gate-question-text">{gateQuestion.q}</h3>
            <input 
              type="number"
              value={parentAnswer}
              onChange={(e) => setParentAnswer(e.target.value)}
              placeholder="Your answer"
              className="gate-input"
              autoFocus
            />
            {gateError && <p className="gate-error-message">Oops! Incorrect, try this one.</p>}
            
            <div className="gate-buttons">
              <button type="button" className="gate-btn cancel" onClick={onBack}>
                Back to App
              </button>
              <button type="submit" className="gate-btn submit">
                Enter Dashboard
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="parent-dashboard-container">
      <div className="panel-header">
        <button className="back-btn" onClick={onBack}>
          <ArrowLeft size={24} />
          <span>Back to Games</span>
        </button>
        <h2 className="title-fun">Parent Dashboard 📊</h2>
        <div></div>
      </div>

      <div className="dashboard-grid">
        {/* Core Stats Overview */}
        <div className="stat-card duration-summary">
          <div className="stat-icon-wrapper blue">
            <Clock size={32} />
          </div>
          <div className="stat-details">
            <h3>Total Play Time</h3>
            <p className="stat-value">{formatDuration(stats?.totalTimeSpent)}</p>
          </div>
        </div>

        {/* Topic Breakdown Progress */}
        <div className="dashboard-panel">
          <h3 className="panel-title">Topic Playtime Distribution</h3>
          <div className="progress-bars-list">
            {stats && Object.keys(stats.topicTimes).map((topic) => {
              const seconds = stats.topicTimes[topic];
              const total = stats.totalTimeSpent || 1;
              const percent = Math.min(100, Math.round((seconds / total) * 100));
              return (
                <div key={topic} className="progress-item">
                  <div className="progress-label">
                    <span className="capitalize">{topic}</span>
                    <span>{formatDuration(seconds)} ({percent}%)</span>
                  </div>
                  <div className="progress-track">
                    <div 
                      className={`progress-fill ${topic}`} 
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Mastered & Needs Practice Logs */}
        <div className="dashboard-panel split-logs">
          <div className="log-section">
            <h3 className="panel-title text-green-700 flex items-center gap-2">
              <Award size={20} /> Mastered Milestones
            </h3>
            <div className="milestone-bubbles">
              {stats && [
                ...stats.learnedItems.englishLetters.map(x => ({ type: 'EN Letter', val: x })),
                ...stats.learnedItems.hindiLetters.map(x => ({ type: 'HI Letter', val: x })),
                ...stats.learnedItems.words.map(x => ({ type: 'Word', val: x })),
                ...stats.learnedItems.scienceConcepts.map(x => ({ type: 'Science', val: x }))
              ].map((item, idx) => (
                <span key={idx} className={`milestone-badge ${item.type.toLowerCase().replace(' ', '-')}`}>
                  {item.val} <small>({item.type})</small>
                </span>
              ))}
              {(!stats || (
                stats.learnedItems.englishLetters.length === 0 &&
                stats.learnedItems.hindiLetters.length === 0 &&
                stats.learnedItems.words.length === 0 &&
                stats.learnedItems.scienceConcepts.length === 0
              )) && <p className="empty-log-text">No items completed yet. Keep playing!</p>}
            </div>
          </div>

          <div className="log-section">
            <h3 className="panel-title text-orange-600 flex items-center gap-2">
              <AlertTriangle size={20} /> Practice Alerts (Needs Work)
            </h3>
            <div className="milestone-bubbles">
              {stats && [
                ...stats.needsPractice.englishLetters.map(x => ({ type: 'EN Letter', val: x })),
                ...stats.needsPractice.hindiLetters.map(x => ({ type: 'HI Letter', val: x })),
                ...stats.needsPractice.words.map(x => ({ type: 'Word', val: x }))
              ].map((item, idx) => (
                <span key={idx} className="practice-badge">
                  {item.val}
                </span>
              ))}
              {(!stats || (
                stats.needsPractice.englishLetters.length === 0 &&
                stats.needsPractice.hindiLetters.length === 0 &&
                stats.needsPractice.words.length === 0
              )) && <p className="empty-log-text">No trouble areas detected yet!</p>}
            </div>
          </div>
        </div>

        {/* Danger Area Control */}
        <div className="dashboard-panel danger-zone">
          <h3 className="panel-title text-red-600">Danger Zone</h3>
          <p className="danger-desc">Resetting clears all custom playtime statistics and mastered learning targets.</p>
          <button className="gate-btn danger flex items-center gap-2" onClick={handleClear}>
            <RefreshCw size={16} />
            <span>Reset All Progress Logs</span>
          </button>
        </div>
      </div>
    </div>
  );
}
