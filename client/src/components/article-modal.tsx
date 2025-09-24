import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Clock, Tag, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { DeepDiveArticle } from "@shared/schema";

interface ArticleModalProps {
  article: DeepDiveArticle | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function ArticleModal({ article, isOpen, onClose }: ArticleModalProps) {
  if (!article) return null;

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
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  // Convert markdown-style content to HTML-style formatting for display
  const formatContent = (content: string) => {
    if (!content) return "";
    
    return content
      // Convert ## headers to h2
      .replace(/^## (.+)$/gm, '<h2 class="text-2xl font-bold mt-8 mb-4 text-primary">$1</h2>')
      // Convert ### headers to h3
      .replace(/^### (.+)$/gm, '<h3 class="text-xl font-semibold mt-6 mb-3 text-primary/90">$1</h3>')
      // Convert # headers to h1
      .replace(/^# (.+)$/gm, '<h1 class="text-3xl font-bold mt-6 mb-6 text-primary">$1</h1>')
      // Convert **bold** to bold
      .replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold text-foreground">$1</strong>')
      // Convert bullet points
      .replace(/^- (.+)$/gm, '<li class="ml-4 mb-2">$1</li>')
      // Wrap consecutive li elements in ul
      .replace(/(<li.*?<\/li>\s*)+/g, '<ul class="list-disc list-inside mb-4 space-y-1">$&</ul>')
      // Convert paragraphs (double line breaks)
      .replace(/\n\n/g, '</p><p class="mb-4 leading-relaxed text-muted-foreground">')
      // Wrap in initial paragraph
      .replace(/^/, '<p class="mb-4 leading-relaxed text-muted-foreground">')
      // Close final paragraph
      .replace(/$/, '</p>')
      // Clean up empty paragraphs
      .replace(/<p class="[^"]*">\s*<\/p>/g, '')
      // Fix paragraphs that contain headers
      .replace(/<p class="[^"]*">\s*(<h[1-6][^>]*>.*?<\/h[1-6]>)\s*<\/p>/g, '$1');
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] p-0" data-testid="article-modal">
        <div className="flex flex-col h-full">
          {/* Header */}
          <DialogHeader className="p-6 pb-4 border-b border-border">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 mb-3">
                  <Badge 
                    className={`${getCategoryColor(article.category)} border`}
                    data-testid="modal-article-category"
                  >
                    {article.category}
                  </Badge>
                  <div className="flex items-center text-muted-foreground text-sm">
                    <Clock className="w-4 h-4 mr-1" />
                    <span data-testid="modal-article-read-time">{article.readTime}</span>
                  </div>
                </div>
                <DialogTitle className="text-2xl font-bold leading-tight mb-2" data-testid="modal-article-title">
                  {article.title}
                </DialogTitle>
                <p className="text-muted-foreground leading-relaxed" data-testid="modal-article-description">
                  {article.description}
                </p>
                
                {/* Tags and Date */}
                <div className="flex items-center justify-between mt-4">
                  {article.tags && article.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2" data-testid="modal-article-tags">
                      {article.tags.map((tag, index) => (
                        <div key={index} className="flex items-center gap-1 text-xs text-muted-foreground bg-muted/50 px-2 py-1 rounded">
                          <Tag className="w-3 h-3" />
                          {tag}
                        </div>
                      ))}
                    </div>
                  )}
                  <span className="text-sm text-muted-foreground" data-testid="modal-article-date">
                    {formatDate(article.publishedAt)}
                  </span>
                </div>
              </div>
              
              <Button
                variant="ghost"
                size="sm"
                onClick={onClose}
                className="flex-shrink-0"
                data-testid="modal-close-button"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </DialogHeader>

          {/* Content */}
          <ScrollArea className="flex-1 p-6">
            <div className="max-w-none prose prose-lg dark:prose-invert">
              {article.content ? (
                <div 
                  className="article-content"
                  dangerouslySetInnerHTML={{ __html: formatContent(article.content) }}
                  data-testid="modal-article-content"
                />
              ) : (
                <div className="text-center py-12" data-testid="modal-no-content">
                  <p className="text-muted-foreground">
                    Article content is not available. This article may reference external sources.
                  </p>
                </div>
              )}
            </div>
          </ScrollArea>
        </div>
      </DialogContent>
    </Dialog>
  );
}