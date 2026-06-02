// Tracker utility for monitoring usage duration, learning milestones, and practice areas.

const TRACKER_KEY = 'aayu_learning_tracker_data_v1';

const getInitialData = () => ({
  totalTimeSpent: 0, // In seconds
  topicTimes: {
    english: 0,
    hindi: 0,
    science: 0,
    spelling: 0,
    reading: 0
  },
  learnedItems: {
    englishLetters: [],
    hindiLetters: [],
    words: [],
    scienceConcepts: []
  },
  needsPractice: {
    englishLetters: [],
    hindiLetters: [],
    words: []
  },
  history: [] // Array of { date: 'YYYY-MM-DD', duration: seconds }
});

export const getTrackerData = () => {
  if (typeof window === 'undefined') return getInitialData();
  const data = localStorage.getItem(TRACKER_KEY);
  if (!data) return getInitialData();
  try {
    const parsed = JSON.parse(data);
    // Ensure all structures are present
    const initial = getInitialData();
    return {
      ...initial,
      ...parsed,
      topicTimes: { ...initial.topicTimes, ...parsed.topicTimes },
      learnedItems: { ...initial.learnedItems, ...parsed.learnedItems },
      needsPractice: { ...initial.needsPractice, ...parsed.needsPractice }
    };
  } catch (e) {
    return getInitialData();
  }
};

export const saveTrackerData = (data) => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(TRACKER_KEY, JSON.stringify(data));
};

// Session tracking state
let sessionStartTime = null;
let currentTopic = null;
let topicStartTime = null;

export const startSession = () => {
  sessionStartTime = Date.now();
};

export const switchTopic = (newTopic) => {
  const now = Date.now();
  const trackerData = getTrackerData();
  
  // Save previous topic duration
  if (currentTopic && topicStartTime) {
    const duration = Math.floor((now - topicStartTime) / 1000);
    if (duration > 0 && trackerData.topicTimes[currentTopic] !== undefined) {
      trackerData.topicTimes[currentTopic] += duration;
      trackerData.totalTimeSpent += duration;
    }
  }

  currentTopic = newTopic;
  topicStartTime = now;
  saveTrackerData(trackerData);
};

export const endSession = () => {
  const now = Date.now();
  const trackerData = getTrackerData();

  // Flush remaining current topic time
  if (currentTopic && topicStartTime) {
    const duration = Math.floor((now - topicStartTime) / 1000);
    if (duration > 0 && trackerData.topicTimes[currentTopic] !== undefined) {
      trackerData.topicTimes[currentTopic] += duration;
      trackerData.totalTimeSpent += duration;
    }
  }

  // Update daily history log
  if (sessionStartTime) {
    const sessionDuration = Math.floor((now - sessionStartTime) / 1000);
    if (sessionDuration > 0) {
      const todayStr = new Date().toISOString().split('T')[0];
      const historyIndex = trackerData.history.findIndex(h => h.date === todayStr);
      if (historyIndex >= 0) {
        trackerData.history[historyIndex].duration += sessionDuration;
      } else {
        trackerData.history.push({ date: todayStr, duration: sessionDuration });
      }
    }
  }

  // Reset states
  sessionStartTime = null;
  currentTopic = null;
  topicStartTime = null;

  saveTrackerData(trackerData);
};

export const logLearnedItem = (category, item) => {
  const trackerData = getTrackerData();
  if (!trackerData.learnedItems[category]) return;
  if (!trackerData.learnedItems[category].includes(item)) {
    trackerData.learnedItems[category].push(item);
    
    // If it was in practice needed, remove it
    if (trackerData.needsPractice[category]) {
      trackerData.needsPractice[category] = trackerData.needsPractice[category].filter(x => x !== item);
    }
    saveTrackerData(trackerData);
  }
};

export const logNeedsPracticeItem = (category, item) => {
  const trackerData = getTrackerData();
  if (!trackerData.needsPractice[category]) return;
  if (!trackerData.needsPractice[category].includes(item) && !trackerData.learnedItems[category]?.includes(item)) {
    trackerData.needsPractice[category].push(item);
    saveTrackerData(trackerData);
  }
};

export const clearTrackerData = () => {
  saveTrackerData(getInitialData());
};
