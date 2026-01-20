
import React from 'react';

interface ImageModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl?: string;
  title?: string;
  subtitle?: string;
}

const ImageModal: React.FC<ImageModalProps> = ({ isOpen, onClose, imageUrl, title, subtitle }) => {
  if (!isOpen || !imageUrl) return null;

  return (
    <div 
      className="fixed inset-0 z-[500] flex items-center justify-center p-4 bg-black/95 backdrop-blur-xl animate-fadeIn"
      onClick={onClose}
    >
      <div 
        className="relative max-w-4xl w-full max-h-[90vh] flex flex-col items-center animate-scaleIn"
        onClick={e => e.stopPropagation()}
      >
        <button 
          onClick={onClose}
          className="absolute -top-12 right-0 text-white/50 hover:text-white transition-colors"
        >
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        
        <div className="w-full h-full glass rounded-[2.5rem] overflow-hidden border border-white/10 shadow-2xl flex items-center justify-center bg-black">
          <img 
            src={imageUrl} 
            alt={title} 
            className="max-w-full max-h-full object-contain"
          />
        </div>
        
        {(title || subtitle) && (
          <div className="mt-6 text-center">
            {title && <h3 className="text-3xl font-serif font-bold text-white tracking-tight">{title}</h3>}
            {subtitle && <p className="text-amber-500 font-bold uppercase tracking-[0.3em] text-[10px] mt-2">{subtitle}</p>}
          </div>
        )}
      </div>
    </div>
  );
};

export default ImageModal;
