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
        viewBox="0 0 24 24" 
        fill="none" 
        className="w-full h-full"
        style={{
          filter: 'drop-shadow(0 0 8px rgba(255, 255, 255, 0.5))'
        }}
      >
        <path 
          d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" 
          fill="white" 
          stroke="white" 
          strokeWidth="1"
          className="lightning-bolt"
        />
      </svg>
    </div>
  );
}
