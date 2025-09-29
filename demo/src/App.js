import React, { useState } from 'react';
import './App.css';
import Registration from './Registration';
import Verification from './Verification';

function App() {
  const [page, setPage] = useState('register'); // Can be 'register' or 'verify'

  const renderPage = () => {
    switch (page) {
      case 'register':
        return <Registration />;
      case 'verify':
        return <Verification />;
      default:
        return <Registration />;
    }
  };

  return (
    <div className="App">
      <nav className="app-nav">
        <button 
          onClick={() => setPage('register')} 
          className={page === 'register' ? 'active' : ''}
        >
          Register
        </button>
        <button 
          onClick={() => setPage('verify')}
          className={page === 'verify' ? 'active' : ''}
        >
          Verify
        </button>
      </nav>
      <main>
        {renderPage()}
      </main>
    </div>
  );
}

export default App;
