import React from 'react';
import { Terminal } from 'lucide-react';

export const Badge = ({ children, variant = "default" }) => {
  const colors = {
    default: "bg-surface border-border text-textPrimary",
    primary: "bg-primary/10 border-primary/50 text-primary",
    secondary: "bg-secondary/10 border-secondary/50 text-secondary",
    danger: "bg-danger/10 border-danger/50 text-danger",
    warning: "bg-warning/10 border-warning/50 text-warning",
    muted: "bg-surfaceHover border-border text-textMuted",
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-mono border ${colors[variant]}`}>
      [{children}]
    </span>
  );
};

export const Card = ({ children, className = "", glowing = false }) => {
  return (
    <div className={`ctf-card p-4 ${glowing ? 'border-primary glow-green relative z-10' : ''} ${className}`}>
      {children}
    </div>
  );
};

export const Button = ({ children, onClick, type = "button", variant = "primary", className = "", disabled=false }) => {
  const styles = {
    primary: "bg-primary/10 border border-primary text-primary hover:bg-primary/20",
    danger: "bg-danger/10 border border-danger text-danger hover:bg-danger/20",
    ghost: "bg-transparent text-textMuted hover:text-primary hover:bg-surfaceHover"
  };
  return (
    <button 
      type={type} 
      onClick={onClick} 
      disabled={disabled}
      className={`px-4 py-2 font-mono text-sm transition-colors rounded disabled:opacity-50 disabled:cursor-not-allowed ${styles[variant]} ${className}`}
    >
      <div className="flex items-center justify-center gap-2">
        {variant !== 'ghost' && <Terminal size={14} />} 
        {children}
      </div>
    </button>
  );
};

export const Modal = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4">
      <div className="bg-surface border border-primary w-full max-w-2xl rounded shadow-2xl relative overflow-hidden flex flex-col max-h-[90vh]">
        <div className="h-1 w-full bg-primary absolute top-0 left-0"></div>
        <div className="p-4 border-b border-border flex justify-between items-center">
          <h2 className="font-mono text-primary text-xl font-bold">{title}</h2>
          <button onClick={onClose} className="text-textMuted hover:text-danger font-mono text-xl">&times;</button>
        </div>
        <div className="p-6 overflow-y-auto w-[100%]">
          {children}
        </div>
      </div>
    </div>
  );
};

export const Input = ({ label, type="text", value, onChange, placeholder, required=false, ...props }) => {
  return (
    <div className="flex flex-col gap-1 mb-4">
      {label && <label className="text-sm text-textMuted font-mono group-focus-within:text-primary transition-colors">{label} {required && <span className="text-danger">*</span>}</label>}
      <div className="relative group">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-primary font-mono opacity-50">$</span>
        <input 
          type={type} 
          value={value} 
          onChange={onChange} 
          placeholder={placeholder}
          required={required}
          className="terminal-input pl-8 w-full"
          {...props}
        />
      </div>
    </div>
  );
}
