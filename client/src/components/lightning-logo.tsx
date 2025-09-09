import lightningImage from "@assets/cf4d546ed8af404ced2db1b863823061_1757452230403.jpg";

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
      <img 
        src={lightningImage} 
        alt="BOLT Lightning" 
        className="w-full h-full object-contain filter brightness-0 invert"
      />
    </div>
  );
}
