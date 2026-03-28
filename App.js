import React, { useState } from 'react';
import './App.css';

function App() {
  const [formData, setFormData] = useState({
    skill: '',
    level: 'Beginner',
    timeCommitment: 2,
    goal: 'Job'
  });
  const [roadmap, setRoadmap] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [completedTopics, setCompletedTopics] = useState(new Set());
  const [activeSection, setActiveSection] = useState('input');

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const generateRoadmap = async () => {
    if (!formData.skill.trim()) {
      setError('Please enter a skill you want to learn');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch('http://localhost:5000/api/generate-roadmap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (!response.ok) throw new Error('Failed to generate roadmap');

      const data = await response.json();
      setRoadmap(data);
      setCompletedTopics(new Set());
      setActiveSection('roadmap');
    } catch (err) {
      setError('Error generating roadmap. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const toggleTopicComplete = (topicId) => {
    setCompletedTopics(prev => {
      const newSet = new Set(prev);
      if (newSet.has(topicId)) {
        newSet.delete(topicId);
      } else {
        newSet.add(topicId);
      }
      return newSet;
    });
  };

  const calculateProgress = () => {
    if (!roadmap) return 0;
    let totalTopics = 0;
    let completedCount = 0;
    
    roadmap.weeks.forEach(week => {
      week.topics.forEach(topic => {
        totalTopics++;
        if (completedTopics.has(`${week.week}-${topic.title}`)) {
          completedCount++;
        }
      });
    });
    
    return totalTopics > 0 ? Math.round((completedCount / totalTopics) * 100) : 0;
  };

  const getCurrentPosition = () => {
    if (!roadmap) return '';
    let lastCompleted = 0;
    
    for (let i = roadmap.weeks.length - 1; i >= 0; i--) {
      const week = roadmap.weeks[i];
      let allCompleted = true;
      
      week.topics.forEach(topic => {
        if (!completedTopics.has(`${week.week}-${topic.title}`)) {
          allCompleted = false;
        }
      });
      
      if (allCompleted && week.topics.length > 0) {
        lastCompleted = week.week;
        break;
      }
    }
    
    return lastCompleted > 0 ? `Week ${lastCompleted} completed` : 'Ready to start';
  };

  const resetRoadmap = () => {
    setRoadmap(null);
    setCompletedTopics(new Set());
    setActiveSection('input');
  };

  return (
    <div className="app">
      <header className="header">
        <div className="header-content">
          <h1 className="logo">
            <span className="logo-icon">🎯</span>
            SkillPath AI
          </h1>
          <p className="tagline">Your personalized learning journey, powered by AI</p>
        </div>
      </header>

      <main className="main-content">
        {roadmap && (
          <div className="progress-bar-section">
            <div className="progress-header">
              <h3>Your Progress</h3>
              <div className="progress-stats">
                <span className="progress-percentage">{calculateProgress()}% Complete</span>
                <span className="current-position">{getCurrentPosition()}</span>
              </div>
            </div>
            <div className="progress-bar">
              <div 
                className="progress-fill" 
                style={{ width: `${calculateProgress()}%` }}
              ></div>
            </div>
          </div>
        )}

        {roadmap && (
          <div className="action-buttons">
            <button onClick={resetRoadmap} className="btn btn-secondary">
              ← Create New Roadmap
            </button>
          </div>
        )}

        <section className={`input-section ${activeSection === 'input' ? 'active' : ''}`}>
          <div className="section-card">
            <h2>What do you want to learn?</h2>
            <p className="section-description">
              Tell us about your learning goals, and our AI will create a personalized roadmap just for you.
            </p>

            <div className="form-group">
              <label htmlFor="skill">Skill or Topic</label>
              <input
                type="text"
                id="skill"
                name="skill"
                value={formData.skill}
                onChange={handleInputChange}
                placeholder="e.g., Web Development, Machine Learning, Graphic Design..."
                className="input-field"
              />
            </div>

            <div className="form-group">
              <label htmlFor="level">Current Level</label>
              <select
                id="level"
                name="level"
                value={formData.level}
                onChange={handleInputChange}
                className="select-field"
              >
                <option value="Beginner">Beginner - New to this topic</option>
                <option value="Intermediate">Intermediate - Some experience</option>
                <option value="Advanced">Advanced - Looking to specialize</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="timeCommitment">Daily Time Commitment</label>
              <div className="time-slider-container">
                <input
                  type="range"
                  id="timeCommitment"
                  name="timeCommitment"
                  min="0.5"
                  max="8"
                  step="0.5"
                  value={formData.timeCommitment}
                  onChange={handleInputChange}
                  className="slider"
                />
                <div className="time-value">
                  <span className="time-number">{formData.timeCommitment}</span>
                  <span className="time-unit">hours/day</span>
                </div>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="goal">Learning Goal</label>
              <select
                id="goal"
                name="goal"
                value={formData.goal}
                onChange={handleInputChange}
                className="select-field"
              >
                <option value="Job">Get a Job</option>
                <option value="Freelancing">Start Freelancing</option>
                <option value="Curiosity">Just for Curiosity</option>
                <option value="Exam prep">Exam Preparation</option>
              </select>
            </div>

            {error && <div className="error-message">{error}</div>}

            <button 
              onClick={generateRoadmap} 
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="spinner"></span>
                  Generating Your Roadmap...
                </>
              ) : (
                <>
                  🚀 Generate My Learning Path
                </>
              )}
            </button>
          </div>
        </section>

        {roadmap && (
          <>
            <section className="roadmap-section">
              <div className="section-header">
                <h2>Your Personalized Roadmap</h2>
                <div className="roadmap-meta">
                  <span className="duration-badge">
                    ⏱️ {roadmap.duration}
                  </span>
                  <span className="skill-badge">
                    📚 {roadmap.skill}
                  </span>
                </div>
              </div>

              <div className="why-roadmap-section">
                <h3>💡 Why This Roadmap?</h3>
                <p>{roadmap.explanation}</p>
              </div>

              <div className="timeline">
                {roadmap.weeks.map((week) => (
                  <div key={week.week} className="timeline-item">
                    <div className="timeline-marker">
                      <div className="marker-circle">Week {week.week}</div>
                    </div>
                    <div className="timeline-content">
                      {week.topics.map((topic, topicIndex) => {
                        const topicId = `${week.week}-${topic.title}`;
                        const isCompleted = completedTopics.has(topicId);
                        
                        return (
                          <div 
                            key={topicIndex} 
                            className={`topic-card ${isCompleted ? 'completed' : ''}`}
                          >
                            <div className="topic-header">
                              <h4 className="topic-title">{topic.title}</h4>
                              <button
                                onClick={() => toggleTopicComplete(topicId)}
                                className={`complete-btn ${isCompleted ? 'completed' : ''}`}
                              >
                                {isCompleted ? '✓ Completed' : 'Mark Complete'}
                              </button>
                            </div>

                            <div className="topic-details">
                              <div className="subtopics">
                                <h5>What you'll learn:</h5>
                                <ul>
                                  {topic.subtopics.map((sub, i) => (
                                    <li key={i}>{sub}</li>
                                  ))}
                                </ul>
                              </div>

                              <div className="practice-task">
                                <h5>🎯 Practice Task:</h5>
                                <p>{topic.practice}</p>
                              </div>

                              <div className="resources">
                                <h5>📚 Recommended Resources</h5>
                                
                                <div className="resource-cards">
                                  <a 
                                    href={topic.resources.free.url || '#'} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="resource-card-link"
                                  >
                                    <div className="resource-card free">
                                      <div className="resource-badge free-badge">
                                        FREE
                                      </div>
                                      <h6>{topic.resources.free.title}</h6>
                                      <div className="resource-meta">
                                        <span>📺 {topic.resources.free.platform}</span>
                                        <span>⏱️ {topic.resources.free.duration}</span>
                                        <span>📊 {topic.resources.free.difficulty}</span>
                                      </div>
                                      <p className="resource-reason">
                                        💡 {topic.resources.free.reason}
                                      </p>
                                      <p className="resource-cta">Click to access →</p>
                                    </div>
                                  </a>

                                  <a 
                                    href={topic.resources.paid.url || '#'} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="resource-card-link"
                                  >
                                    <div className="resource-card paid">
                                      <div className="resource-badge paid-badge">
                                        PAID
                                      </div>
                                      <h6>{topic.resources.paid.title}</h6>
                                      <div className="resource-meta">
                                        <span>📺 {topic.resources.paid.platform}</span>
                                        <span>⏱️ {topic.resources.paid.duration}</span>
                                        <span>📊 {topic.resources.paid.difficulty}</span>
                                      </div>
                                      <p className="resource-reason">
                                        💡 {topic.resources.paid.reason}
                                      </p>
                                      <p className="resource-cta">Click to access →</p>
                                    </div>
                                  </a>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="summary-section">
              <div className="summary-card">
                <h3>📊 Learning Summary</h3>
                <div className="summary-stats">
                  <div className="stat-item">
                    <span className="stat-value">{roadmap.weeks.length}</span>
                    <span className="stat-label">Weeks</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-value">
                      {roadmap.weeks.reduce((sum, w) => sum + w.topics.length, 0)}
                    </span>
                    <span className="stat-label">Topics</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-value">{calculateProgress()}%</span>
                    <span className="stat-label">Complete</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-value">{completedTopics.size}</span>
                    <span className="stat-label">Finished</span>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      <footer className="footer">
        <p>Built with ❤️ by SkillPath AI | Powered by AI</p>
      </footer>
    </div>
  );
}

export default App;
