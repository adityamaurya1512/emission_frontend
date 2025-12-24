import { useState, useRef, useEffect } from 'react';
import { Database, Search, MessageSquare } from 'lucide-react';
import axios from 'axios';
import './ChatPanel.css';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

function ChatPanel({ chatHistory, onNewMessage, onUserMessage, onClearHistory }) {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [useWebSearch, setUseWebSearch] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatHistory]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    onUserMessage(userMessage);
    setIsLoading(true);

    try {
      const endpoint = useWebSearch ? '/api/web-search' : '/api/chat';
      const response = await axios.post(`${API_BASE_URL}${endpoint}`, {
        message: userMessage,
        chatHistory: chatHistory.slice(-5) // Send last 5 messages for context
      });

      // Use chartData if available (normalized for charts), otherwise use data (raw for table)
      // Ensure we always pass an array or null
      const dataForChart = response.data.chartData || 
                          (Array.isArray(response.data.data) ? response.data.data : null);
      
      onNewMessage(
        response.data.message,
        dataForChart,
        useWebSearch
      );
    } catch (error) {
      console.error('Error:', error);
      onNewMessage(
        'Sorry, I encountered an error. Please try again.',
        null,
        useWebSearch
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="chat-panel">
      <div className="chat-header">
        <h2>
          <MessageSquare className="header-icon" size={20} />
          Chat
        </h2>
        <div className="chat-controls">
          <label className="search-toggle">
            <span className="toggle-icon">
              <Search size={18} />
            </span>
            <input
              type="checkbox"
              checked={useWebSearch}
              onChange={(e) => setUseWebSearch(e.target.checked)}
            />
            <span className="toggle-label">Web Search</span>
          </label>
          {chatHistory.length > 0 && (
            <button onClick={onClearHistory} className="clear-btn">
              Clear
            </button>
          )}
        </div>
      </div>

      <div className="chat-messages">
        {chatHistory.length === 0 ? (
          <div className="welcome-message">
            <p>👋 Welcome! Ask me about emissions data:</p>
            <ul>
              <li>"What are total emissions by industry?"</li>
              <li>"Show emissions for Energy sector in 2022"</li>
              <li>"Which sector has the highest emissions?"</li>
            </ul>
            <p className="mode-hint">
              💡 Toggle <strong>Web Search</strong> to fetch information from the internet
            </p>
          </div>
        ) : (
          chatHistory.map((msg, idx) => (
            <div key={idx} className={`message ${msg.role}`}>
              <div className="message-content">
                {msg.role === 'user' ? (
                  <div className="user-message">{msg.content}</div>
                ) : (
                  <>
                    <div className="assistant-message" style={{ whiteSpace: 'pre-line' }}>
                      {msg.content}
                    </div>
                    {msg.sources && msg.sources.length > 0 && (
                      <div className="sources">
                        <strong>Sources:</strong>
                        <ul>
                          {msg.sources.map((source, i) => (
                            <li key={i}>
                              <a href={source.link} target="_blank" rel="noopener noreferrer">
                                {source.title}
                              </a>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          ))
        )}
        {isLoading && (
          <div className="message assistant">
            <div className="loading">Thinking...</div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="chat-input-container">
        <div className="input-wrapper">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder={
              useWebSearch
                ? "Ask about emissions (searches the web)..."
                : "Ask about emissions data..."
            }
            className="chat-input"
            rows="2"
            disabled={isLoading}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="send-button"
          >
            Send
          </button>
        </div>
        <div className="mode-indicator">
          {useWebSearch ? (
            <span className="web-mode">
              <Search size={14} />
              Web Search Mode
            </span>
          ) : (
            <span className="db-mode">
              <Database size={14} />
              Database Query Mode
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default ChatPanel;

