import LightningLogo from "./lightning-logo";

export default function Footer() {
  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <footer className="border-t border-border bg-card py-12" data-testid="footer">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-4">
            <div className="flex items-center space-x-2" data-testid="footer-logo">
              <LightningLogo className="w-6 h-6" />
              <span className="text-xl font-bold font-mono">BOLT</span>
            </div>
          <p className="text-muted-foreground text-sm">
              Economic intelligence for the Bitcoin movement
            </p>
          </div>
          
          <div className="space-y-4">
            <h4 className="font-semibold">Platform</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <button 
                  onClick={() => scrollToSection("dashboard")}
                  className="hover:text-foreground transition-colors"
                  data-testid="footer-nav-dashboard"
                >
                  Dashboard
                </button>
              </li>
              <li>
                <button 
                  onClick={() => scrollToSection("content")}
                  className="hover:text-foreground transition-colors"
                  data-testid="footer-nav-content"
                >
                  Content
                </button>
              </li>
              <li>
                <button 
                  onClick={() => scrollToSection("books")}
                  className="hover:text-foreground transition-colors"
                  data-testid="footer-nav-books"
                >
                  Reading List
                </button>
              </li>
              <li>
                <button 
                  onClick={() => scrollToSection("newsletter")}
                  className="hover:text-foreground transition-colors"
                  data-testid="footer-nav-newsletter"
                >
                  Newsletter
                </button>
              </li>
            </ul>
          </div>
          
          <div className="space-y-4">
            <h4 className="font-semibold">Community</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <a href="https://discord.gg/bitcoin" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors" data-testid="footer-link-discord">
                  Discord
                </a>
              </li>
              <li>
                <a href="https://twitter.com/bolteconomic" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors" data-testid="footer-link-twitter">
                  Twitter
                </a>
              </li>
              <li>
                <a href="https://t.me/bolteconomic" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors" data-testid="footer-link-telegram">
                  Telegram
                </a>
              </li>
              <li>
                <a href="https://github.com/bolteconomic" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors" data-testid="footer-link-github">
                  GitHub
                </a>
              </li>
            </ul>
          </div>
          
          <div className="space-y-4">
            <h4 className="font-semibold">Resources</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <button onClick={() => alert('API documentation coming soon!')} className="hover:text-foreground transition-colors text-left" data-testid="footer-link-api">
                  API Docs
                </button>
              </li>
              <li>
                <button onClick={() => alert('Privacy policy coming soon!')} className="hover:text-foreground transition-colors text-left" data-testid="footer-link-privacy">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button onClick={() => alert('Terms of service coming soon!')} className="hover:text-foreground transition-colors text-left" data-testid="footer-link-terms">
                  Terms of Service
                </button>
              </li>
              <li>
                <button onClick={() => {
                  const email = 'support@bolteconomic.com';
                  window.location.href = `mailto:${email}?subject=BOLT Support Request`;
                }} className="hover:text-foreground transition-colors text-left" data-testid="footer-link-support">
                  Support
                </button>
              </li>
            </ul>
          </div>
        </div>
        
        <div className="border-t border-border mt-12 pt-8 text-center text-sm text-muted-foreground">
          <p data-testid="footer-copyright">
            &copy; 2024 BOLT. Tracking the economic storm since inception.
          </p>
        </div>
      </div>
    </footer>
  );
}
