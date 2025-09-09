import { useState } from "react";
import { Menu, X } from "lucide-react";
import LightningLogo from "./lightning-logo";

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
    setIsMenuOpen(false);
  };

  return (
    <header className="border-b border-border sticky top-0 z-50 bg-background/95 backdrop-blur-sm" data-testid="header">
      <div className="container mx-auto px-4 py-4">
        <nav className="flex items-center justify-between">
          <div className="flex items-center space-x-2" data-testid="logo-section">
            <LightningLogo animate />
            <span className="text-2xl font-bold font-mono">BOLT</span>
          </div>
          
          <div className="hidden md:flex items-center space-x-8">
            <button 
              onClick={() => scrollToSection("dashboard")}
              className="text-muted-foreground hover:text-foreground transition-colors"
              data-testid="nav-dashboard"
            >
              Dashboard
            </button>
            <button 
              onClick={() => scrollToSection("content")}
              className="text-muted-foreground hover:text-foreground transition-colors"
              data-testid="nav-content"
            >
              Content
            </button>
            <button 
              onClick={() => scrollToSection("books")}
              className="text-muted-foreground hover:text-foreground transition-colors"
              data-testid="nav-books"
            >
              Books
            </button>
            <button 
              onClick={() => scrollToSection("newsletter")}
              className="text-muted-foreground hover:text-foreground transition-colors"
              data-testid="nav-newsletter"
            >
              Newsletter
            </button>
          </div>
          
          <button 
            className="md:hidden p-2"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            data-testid="mobile-menu-toggle"
          >
            {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </nav>
        
        {isMenuOpen && (
          <div className="md:hidden mt-4 pb-4 border-t border-border pt-4" data-testid="mobile-menu">
            <div className="flex flex-col space-y-4">
              <button 
                onClick={() => scrollToSection("dashboard")}
                className="text-muted-foreground hover:text-foreground transition-colors text-left"
                data-testid="mobile-nav-dashboard"
              >
                Dashboard
              </button>
              <button 
                onClick={() => scrollToSection("content")}
                className="text-muted-foreground hover:text-foreground transition-colors text-left"
                data-testid="mobile-nav-content"
              >
                Content
              </button>
              <button 
                onClick={() => scrollToSection("books")}
                className="text-muted-foreground hover:text-foreground transition-colors text-left"
                data-testid="mobile-nav-books"
              >
                Books
              </button>
              <button 
                onClick={() => scrollToSection("newsletter")}
                className="text-muted-foreground hover:text-foreground transition-colors text-left"
                data-testid="mobile-nav-newsletter"
              >
                Newsletter
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
