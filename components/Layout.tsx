
import React from 'react';
import { Link, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith('/admin');

  return (
    <div className="min-h-screen flex flex-col">
      <header className="glass sticky top-0 z-50 px-6 py-4 flex justify-between items-center no-print">
        <Link to="/" className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-gradient-to-tr from-amber-500 to-yellow-200 rounded-full flex items-center justify-center">
            <span className="text-black font-bold text-xs">CT</span>
          </div>
          <h1 className="text-xl font-serif font-bold tracking-widest uppercase text-transparent bg-clip-text bg-gradient-to-r from-amber-200 to-yellow-500">
            CrownTab
          </h1>
        </Link>
        
        <nav className="hidden md:flex space-x-8 text-sm font-medium">
          <Link to="/admin" className={`hover:text-amber-400 transition-colors ${isAdmin ? 'text-amber-400' : 'text-gray-400'}`}>Admin</Link>
          <Link to="/public" className="text-gray-400 hover:text-amber-400 transition-colors">Public Scoreboard</Link>
          <Link to="/judge-login" className="text-gray-400 hover:text-amber-400 transition-colors">Judge Portal</Link>
        </nav>

        <div className="flex items-center space-x-4">
           <span className="text-[10px] text-gray-500 border border-gray-800 px-2 py-1 rounded">LIVE SYNC</span>
        </div>
      </header>

      <main className="flex-grow container mx-auto px-4 py-8">
        {children}
      </main>

      <footer className="py-8 text-center text-gray-600 text-xs border-t border-white/5 no-print">
        &copy; 2024 CrownTab Elite Pageant Systems. All Rights Reserved.
      </footer>
    </div>
  );
};

export default Layout;
