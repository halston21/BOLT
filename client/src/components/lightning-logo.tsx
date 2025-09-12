interface LightningLogoProps {
  className?: string;
  animate?: boolean;
}

export default function LightningLogo({ className = "w-8 h-8", animate = false }: LightningLogoProps) {
  return (
    <div 
      className={`${className} ${animate ? "lightning-pulse" : ""} flex items-center justify-center`}
      data-testid="lightning-logo"
    >
      <svg 
        viewBox="0 0 16 20" 
        fill="none" 
        className="w-full h-full"
        style={{
          filter: 'drop-shadow(0 0 6px rgba(255, 255, 255, 0.6))'
        }}
      >
        <defs>
          <linearGradient id="lightning-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgba(255, 255, 255, 1)" />
            <stop offset="100%" stopColor="rgba(255, 255, 255, 0.8)" />
          </linearGradient>
        </defs>
        <path 
          d="M10 0L9 1L3 9L2 10h4L5 11L1 19L2 20L8 12L9 11h-4L6 10L12 2L11 1L10 0z" 
          fill="url(#lightning-gradient)"
          className="lightning-bolt"
        />
        <path 
          d="M9.5 1L4 8.5h3L6 10L2.5 17L7 11h-2.5L9.5 4V1z" 
          fill="rgba(255, 255, 255, 0.3)"
          className="lightning-highlight"
        />
      </svg>
    </div>
  );
}
