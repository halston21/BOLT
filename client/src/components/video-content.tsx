import { useQuery } from "@tanstack/react-query";
import { Play } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import type { Video } from "@shared/schema";

export default function VideoContent() {
  const { data: videos, isLoading } = useQuery<Video[]>({
    queryKey: ["/api/videos"],
  });

  const formatViews = (views: number) => {
    if (views >= 1000000) {
      return `${(views / 1000000).toFixed(1)}M`;
    } else if (views >= 1000) {
      return `${(views / 1000).toFixed(1)}K`;
    }
    return views.toString();
  };

  const getTimeAgo = (date: string) => {
    const now = new Date();
    const videoDate = new Date(date);
    const diffInDays = Math.floor((now.getTime() - videoDate.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffInDays === 0) return "Today";
    if (diffInDays === 1) return "1 day ago";
    if (diffInDays < 7) return `${diffInDays} days ago`;
    if (diffInDays < 14) return "1 week ago";
    return `${Math.floor(diffInDays / 7)} weeks ago`;
  };

  return (
    <section id="content" className="py-16 md:py-24" data-testid="video-content">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-5xl font-bold mb-6" data-testid="content-title">
            Economic Movement
          </h2>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto" data-testid="content-subtitle">
            Creators discussing Bitcoin's role in the future of economics
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6" data-testid="videos-grid">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="bg-card rounded-lg overflow-hidden border border-border">
                <div className="aspect-[9/16]">
                  <Skeleton className="w-full h-full" />
                </div>
                <div className="p-4">
                  <Skeleton className="h-5 w-full mb-2" />
                  <Skeleton className="h-4 w-24 mb-2" />
                  <Skeleton className="h-3 w-32" />
                </div>
              </div>
            ))
          ) : videos ? (
            videos.map((video) => (
              <div 
                key={video.id} 
                className="bg-card rounded-lg overflow-hidden border border-border hover:border-muted transition-colors cursor-pointer"
                onClick={() => {
                  if (video.videoUrl) {
                    window.open(video.videoUrl, '_blank');
                  } else {
                    // Search for the video content
                    const searchQuery = encodeURIComponent(`${video.title} ${video.creator}`);
                    window.open(`https://www.youtube.com/results?search_query=${searchQuery}`, '_blank');
                  }
                }}
                data-testid={`video-card-${video.id}`}
              >
                <div className="aspect-[9/16] relative">
                  <div className="w-full h-full bg-secondary flex items-center justify-center">
                    {video.thumbnailUrl ? (
                      <img 
                        src={video.thumbnailUrl} 
                        alt={video.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Play className="w-16 h-16 text-muted-foreground" />
                    )}
                  </div>
                  <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                    <Play className="w-16 h-16 text-white" />
                  </div>
                </div>
                <div className="p-4">
                  <h3 className="font-semibold mb-2 line-clamp-2" data-testid="video-title">
                    {video.title}
                  </h3>
                  <p className="text-sm text-muted-foreground mb-2" data-testid="video-creator">
                    {video.creator}
                  </p>
                  <div className="text-xs text-muted-foreground" data-testid="video-stats">
                    {formatViews(video.views)} views • {getTimeAgo(video.createdAt.toString())}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-full text-center text-destructive" data-testid="videos-error">
              Unable to load video content
            </div>
          )}
        </div>

        <div className="text-center mt-12">
          <Button 
            className="bg-primary text-primary-foreground hover:bg-primary/90"
            onClick={() => {
              // Scroll to top to refresh content or implement actual load more functionality
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            data-testid="load-more-videos"
          >
            Load More Content
          </Button>
        </div>
      </div>
    </section>
  );
}
