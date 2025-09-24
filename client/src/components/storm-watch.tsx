import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Cloud, Clock, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import ArticleModal from "@/components/article-modal";
import LightningLogo from "./lightning-logo";
import type { DeepDiveArticle } from "@shared/schema";

export default function StormWatch() {
  const [selectedArticle, setSelectedArticle] = useState<DeepDiveArticle | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { data: articles, isLoading } = useQuery<DeepDiveArticle[]>({
    queryKey: ["/api/deep-dive-articles/featured"],
  });

  const handleArticleClick = (article: DeepDiveArticle) => {
    setSelectedArticle(article);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedArticle(null);
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      "Legislation": "bg-blue-500/20 text-blue-400 border-blue-500/30",
      "Geopolitics": "bg-red-500/20 text-red-400 border-red-500/30", 
      "Macro Economics": "bg-green-500/20 text-green-400 border-green-500/30",
      "Energy": "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
      "Technology": "bg-purple-500/20 text-purple-400 border-purple-500/30",
    };
    return colors[category] || "bg-secondary text-secondary-foreground border-border";
  };

  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button 
            variant="ghost" 
            className="flex items-center space-x-2 text-muted-foreground hover:text-foreground transition-colors"
            data-testid="storm-watch-trigger"
          >
            <div className="flex items-center space-x-1">
              <LightningLogo className="w-4 h-4" />
              <Cloud className="w-4 h-4 -ml-1" />
            </div>
            <span className="font-medium">Storm Watch</span>
            <ChevronDown className="w-4 h-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent 
          align="end" 
          className="w-80 p-0"
          data-testid="storm-watch-dropdown"
        >
          <div className="p-4 border-b border-border">
            <div className="flex items-center space-x-2 mb-2">
              <div className="flex items-center space-x-1">
                <LightningLogo className="w-5 h-5" />
                <Cloud className="w-5 h-5 text-primary -ml-1" />
              </div>
              <h3 className="font-bold text-lg">Storm Watch</h3>
            </div>
            <p className="text-sm text-muted-foreground">
              Track macro and geopolitical developments shaping Bitcoin's future
            </p>
          </div>
          
          <div className="max-h-96 overflow-y-auto">
            {isLoading ? (
              <div className="p-4 text-center">
                <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full mx-auto"></div>
                <p className="text-sm text-muted-foreground mt-2">Loading storm updates...</p>
              </div>
            ) : articles && articles.length > 0 ? (
              <div className="space-y-0">
                {articles.slice(0, 6).map((article, index) => (
                  <DropdownMenuItem
                    key={article.id}
                    onClick={() => handleArticleClick(article)}
                    className="p-4 cursor-pointer focus:bg-muted/50 flex-col items-start space-y-2"
                    data-testid={`storm-watch-item-${article.id}`}
                  >
                    <div className="w-full space-y-2">
                      <div className="flex items-center justify-between w-full">
                        <Badge 
                          className={`${getCategoryColor(article.category)} border text-xs`}
                          data-testid={`storm-watch-category-${article.id}`}
                        >
                          {article.category}
                        </Badge>
                        <div className="flex items-center text-xs text-muted-foreground">
                          <Clock className="w-3 h-3 mr-1" />
                          <span>{formatDate(article.publishedAt)}</span>
                        </div>
                      </div>
                      <h4 className="font-medium text-sm leading-tight line-clamp-2 text-left">
                        {article.title}
                      </h4>
                      <p className="text-xs text-muted-foreground line-clamp-2 text-left">
                        {article.description}
                      </p>
                    </div>
                  </DropdownMenuItem>
                ))}
              </div>
            ) : (
              <div className="p-4 text-center">
                <p className="text-sm text-muted-foreground">
                  No storm updates available
                </p>
              </div>
            )}
          </div>
          
          <div className="p-3 border-t border-border">
            <Button 
              variant="ghost" 
              size="sm" 
              className="w-full justify-center text-xs"
              onClick={() => {
                const element = document.getElementById("deep-dive-section");
                if (element) {
                  element.scrollIntoView({ behavior: "smooth" });
                }
              }}
              data-testid="storm-watch-view-all"
            >
              View All Storm Reports
            </Button>
          </div>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Article Modal */}
      <ArticleModal
        article={selectedArticle}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
      />
    </>
  );
}