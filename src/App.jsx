import { useState, useEffect } from 'react';
import { Globe } from 'lucide-react';
import ChatPanel from './components/ChatPanel';
import DataVisualization from './components/DataVisualization';
import './App.css';

function App() {
  const [chatHistory, setChatHistory] = useState([]);
  const [currentData, setCurrentData] = useState(null);

  // Load chat history from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('emissionChatHistory');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setChatHistory(parsed);
        // Set last data if available
        const lastDataMessage = parsed.find(msg => msg.data);
        if (lastDataMessage) {
          setCurrentData(lastDataMessage.data);
        }
      } catch (e) {
        console.error('Error loading chat history:', e);
      }
    }
  }, []);

  // Save chat history to localStorage whenever it changes
  useEffect(() => {
    if (chatHistory.length > 0) {
      localStorage.setItem('emissionChatHistory', JSON.stringify(chatHistory));
    }
  }, [chatHistory]);

  const handleNewMessage = (message, data, isWebSearch = false) => {
    const newMessage = {
      role: 'assistant',
      content: message,
      data: data,
      sources: isWebSearch ? data?.sources : null,
      timestamp: new Date().toISOString()
    };
    
    setChatHistory(prev => [...prev, newMessage]);
    
    // Update visualization if data is available and is an array (only for DB queries, not web search)
    if (data && Array.isArray(data) && data.length > 0 && !isWebSearch) {
      setCurrentData(data);
    } else if (isWebSearch) {
      // Keep current data in web search mode (don't clear it)
      // This prevents UI from shifting
    }
  };

  const handleUserMessage = (message) => {
    const userMsg = {
      role: 'user',
      content: message,
      timestamp: new Date().toISOString()
    };
    setChatHistory(prev => [...prev, userMsg]);
  };

  const clearHistory = () => {
    setChatHistory([]);
    setCurrentData(null);
    localStorage.removeItem('emissionChatHistory');
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>
          <Globe className="header-icon" size={32} />
          Emissions Dashboard
        </h1>
        <p>Explore emissions data across industries and sectors</p>
      </header>
      
      <div className="app-container">
        <div className="main-content">
          <DataVisualization data={currentData} />
        </div>
        
        <div className="chat-section">
          <ChatPanel
            chatHistory={chatHistory}
            onNewMessage={handleNewMessage}
            onUserMessage={handleUserMessage}
            onClearHistory={clearHistory}
          />
        </div>
      </div>
    </div>
  );
}

export default App;
