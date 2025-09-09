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
        viewBox="0 0 20 24" 
        fill="none" 
        className="w-full h-full"
        style={{
          filter: 'drop-shadow(0 0 10px rgba(255, 255, 255, 0.8))'
        }}
      >
        <path 
          d="M12 1L2 11h6l-1 12 11-14h-6l1-8z" 
          fill="white" 
          stroke="rgba(255, 255, 255, 0.9)" 
          strokeWidth="0.5"
          className="lightning-bolt"
        />
        <path 
          d="M11 2L4 10h4l-1 8 7-9h-4l1-7z" 
          fill="rgba(255, 255, 255, 0.2)" 
          className="lightning-inner"
        />
      </svg>
    </div>
  );
}
