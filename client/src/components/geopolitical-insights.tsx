import { Globe, TrendingUp, AlertTriangle, DollarSign, Bitcoin, Shield } from "lucide-react";

export default function GeopoliticalInsights() {
  const insights = [
    {
      category: "Monetary Policy",
      icon: DollarSign,
      title: "Central Bank Decisions",
      description: "Federal Reserve rate changes, ECB policy shifts, and emerging market interventions directly impact global liquidity and Bitcoin demand.",
      examples: ["Fed rate hikes → Dollar strength → Bitcoin pressure", "Bank failures → Flight to alternatives"]
    },
    {
      category: "Trade Relations",
      icon: Globe,
      title: "International Trade",
      description: "Trade wars, sanctions, and economic agreements reshape global commerce and drive demand for neutral, borderless assets like Bitcoin.",
      examples: ["US-China tensions → Supply chain disruption", "SWIFT restrictions → Crypto adoption"]
    },
    {
      category: "Political Stability",
      icon: Shield,
      title: "Government Actions",
      description: "Elections, regulatory changes, and political instability influence market confidence and alternative asset adoption worldwide.",
      examples: ["Crypto regulations → Market volatility", "Political unrest → Safe haven demand"]
    },
    {
      category: "Economic Sanctions",
      icon: AlertTriangle,
      title: "Financial Warfare",
      description: "Economic sanctions and payment system restrictions highlight Bitcoin's role as censorship-resistant money and global settlement layer.",
      examples: ["Russia sanctions → Ruble collapse", "Bank de-platforming → Self-custody rise"]
    }
  ];

  return (
    <section className="py-16 md:py-24 bg-muted/30" data-testid="geopolitical-insights">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-5xl font-bold mb-6" data-testid="insights-title">
            Geopolitical Intelligence
          </h2>
          <p className="text-xl text-muted-foreground max-w-4xl mx-auto leading-relaxed" data-testid="insights-subtitle">
            Understanding how global events shape economic policy and drive Bitcoin adoption. 
            In an interconnected world, geopolitical tensions create the economic pressures that validate decentralized money.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-16">
          {insights.map((insight, index) => {
            const IconComponent = insight.icon;
            return (
              <div 
                key={index}
                className="bg-background rounded-lg p-8 border border-border hover:border-muted transition-colors group"
                data-testid={`insight-card-${insight.category.toLowerCase().replace(/\s+/g, "-")}`}
              >
                <div className="flex items-start gap-4 mb-6">
                  <div className="bg-primary/10 p-3 rounded-lg group-hover:bg-primary/20 transition-colors">
                    <IconComponent className="w-6 h-6 text-primary" />
                  </div>
                  <div className="flex-1">
                    <span className="text-sm font-medium text-primary mb-2 block" data-testid={`insight-category-${index}`}>
                      {insight.category}
                    </span>
                    <h3 className="text-xl font-bold mb-3" data-testid={`insight-title-${index}`}>
                      {insight.title}
                    </h3>
                  </div>
                </div>
                
                <p className="text-muted-foreground mb-6 leading-relaxed" data-testid={`insight-description-${index}`}>
                  {insight.description}
                </p>
                
                <div className="space-y-2">
                  <div className="text-sm font-medium text-foreground mb-3">Recent Examples:</div>
                  {insight.examples.map((example, exampleIndex) => (
                    <div 
                      key={exampleIndex}
                      className="flex items-center gap-2 text-sm text-muted-foreground"
                      data-testid={`insight-example-${index}-${exampleIndex}`}
                    >
                      <div className="w-1.5 h-1.5 bg-primary rounded-full flex-shrink-0"></div>
                      <span>{example}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Key Principles */}
        <div className="bg-background rounded-lg p-8 border border-border" data-testid="key-principles">
          <div className="text-center mb-8">
            <h3 className="text-2xl font-bold mb-4" data-testid="principles-title">
              Why Geopolitics Drives Bitcoin Adoption
            </h3>
            <p className="text-muted-foreground leading-relaxed max-w-3xl mx-auto">
              Every geopolitical crisis reveals the limitations of traditional financial systems and strengthens the case for decentralized alternatives.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center group" data-testid="principle-sovereignty">
              <div className="bg-orange-500/10 p-4 rounded-lg mb-4 mx-auto w-16 h-16 flex items-center justify-center group-hover:bg-orange-500/20 transition-colors">
                <Bitcoin className="w-8 h-8 text-orange-500" />
              </div>
              <h4 className="font-bold mb-2">Monetary Sovereignty</h4>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Bitcoin provides protection against currency debasement and capital controls during political instability.
              </p>
            </div>
            
            <div className="text-center group" data-testid="principle-neutrality">
              <div className="bg-blue-500/10 p-4 rounded-lg mb-4 mx-auto w-16 h-16 flex items-center justify-center group-hover:bg-blue-500/20 transition-colors">
                <Globe className="w-8 h-8 text-blue-500" />
              </div>
              <h4 className="font-bold mb-2">Political Neutrality</h4>
              <p className="text-sm text-muted-foreground leading-relaxed">
                As tensions rise between nations, neutral money becomes increasingly valuable for international commerce.
              </p>
            </div>
            
            <div className="text-center group" data-testid="principle-resilience">
              <div className="bg-green-500/10 p-4 rounded-lg mb-4 mx-auto w-16 h-16 flex items-center justify-center group-hover:bg-green-500/20 transition-colors">
                <TrendingUp className="w-8 h-8 text-green-500" />
              </div>
              <h4 className="font-bold mb-2">System Resilience</h4>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Decentralized infrastructure cannot be weaponized or shut down by any single government or coalition.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}