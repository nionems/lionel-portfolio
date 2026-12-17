'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { getProjects, Project } from '@/lib/projectService';
import { getMediaByProject, MediaItem } from '@/lib/mediaService';
import VideoModal from '@/components/VideoModal';
import VideoThumbnail from '@/components/VideoThumbnail';
import MediaImage from '@/components/MediaImage';

export default function RecentProjects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectMedia, setProjectMedia] = useState<Record<string, MediaItem[]>>({});
  const [loading, setLoading] = useState(true);
  const [expandedDescriptions, setExpandedDescriptions] = useState<Record<string, boolean>>({});
  const [videoModal, setVideoModal] = useState<{
    isOpen: boolean;
    videoUrl: string;
    title: string;
  }>({
    isOpen: false,
    videoUrl: '',
    title: '',
  });

  // Helper function to truncate text to approximately 5 lines
  const truncateText = (text: string, maxLength: number = 200) => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength).trim() + '...';
  };

  // Helper function to check if text needs truncation
  const needsTruncation = (text: string, maxLength: number = 200) => {
    return text.length > maxLength;
  };

  const toggleDescription = (projectId: string) => {
    setExpandedDescriptions(prev => ({
      ...prev,
      [projectId]: !prev[projectId]
    }));
  };

  useEffect(() => {
    const loadRecentProjects = async () => {
      try {
        const projectList = await getProjects();
        // Sort by project date and take the 2 most recent
        const sortedProjects = projectList
          .sort((a, b) => {
            // Try to get dates from projectDate field (the date you entered)
            let dateA: Date;
            let dateB: Date;
            
            // For project A - use projectDate (the date you entered)
            if (a.projectDate) {
              dateA = new Date(a.projectDate);
            } else if (a.createdAt && typeof a.createdAt === 'object' && 'toDate' in a.createdAt && typeof a.createdAt.toDate === 'function') {
              dateA = a.createdAt.toDate();
            } else if (a.createdAt instanceof Date) {
              dateA = a.createdAt;
            } else if (a.createdAt && (typeof a.createdAt === 'string' || typeof a.createdAt === 'number')) {
              dateA = new Date(a.createdAt);
            } else {
              dateA = new Date(0); // Default to epoch if no date
            }
            
            // For project B - use projectDate (the date you entered)
            if (b.projectDate) {
              dateB = new Date(b.projectDate);
            } else if (b.createdAt && typeof b.createdAt === 'object' && 'toDate' in b.createdAt && typeof b.createdAt.toDate === 'function') {
              dateB = b.createdAt.toDate();
            } else if (b.createdAt instanceof Date) {
              dateB = b.createdAt;
            } else if (b.createdAt && (typeof b.createdAt === 'string' || typeof b.createdAt === 'number')) {
              dateB = new Date(b.createdAt);
            } else {
              dateB = new Date(0); // Default to epoch if no date
            }
            
            // Sort by most recent project date first
            return dateB.getTime() - dateA.getTime();
          })
          .slice(0, 2);

        setProjects(sortedProjects);

        // Load media for each project
        const mediaMap: Record<string, MediaItem[]> = {};
        for (const project of sortedProjects) {
          const projectId = project.id || project.name;
          const media = await getMediaByProject(projectId);
          mediaMap[projectId] = media;
        }
        setProjectMedia(mediaMap);
      } catch (error) {
        console.error('Error loading recent projects:', error);
      } finally {
        setLoading(false);
      }
    };

    loadRecentProjects();
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6 lg:gap-8">
        {[...Array(2)].map((_, index) => (
          <div key={index} className="bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm p-6 md:p-8 rounded-xl md:rounded-2xl shadow-lg card-hover border border-purple-100 dark:border-purple-800 animate-pulse">
            <div className="w-12 h-12 md:w-16 md:h-16 bg-gray-200 dark:bg-gray-700 rounded-xl md:rounded-2xl mb-4"></div>
            <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded mb-2"></div>
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded mb-3"></div>
            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded mb-4"></div>
            <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-24"></div>
          </div>
        ))}
      </div>
    );
  }

  if (projects.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-500 dark:text-gray-400">No projects available yet.</p>
      </div>
    );
  }

  const gradientColors = [
    'from-purple-600 to-blue-600',
    'from-pink-500 to-red-500',
    'from-blue-500 to-cyan-500',
    'from-green-500 to-emerald-500',
  ];

  const borderColors = [
    'border-purple-100 dark:border-purple-800',
    'border-pink-100 dark:border-pink-800',
    'border-blue-100 dark:border-blue-800',
    'border-green-100 dark:border-green-800',
  ];

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 md:gap-6 lg:gap-8">
        {projects.map((project, index) => {
          const projectId = project.id || project.name;
          const media = projectMedia[projectId] || [];
          
          // Get featured media or first media
          const featuredMedia = media.find(m => m.id === project.featuredMediaId);
          const firstMedia = featuredMedia || media[0];

          return (
            <div key={projectId} className={`bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm p-6 md:p-8 rounded-xl md:rounded-2xl shadow-lg card-hover border ${borderColors[index % borderColors.length]}`}>
              <div className="flex items-start gap-4 mb-4">
                <div className={`w-12 h-12 md:w-16 md:h-16 bg-gradient-to-r ${gradientColors[index % gradientColors.length]} rounded-xl md:rounded-2xl flex items-center justify-center flex-shrink-0`}>
                  {firstMedia ? (
                    firstMedia.type === 'image' ? (
                      <MediaImage
                        src={firstMedia.url}
                        alt={firstMedia.title}
                        sizes="64px"
                        className="object-cover rounded-xl md:rounded-2xl"
                      />
                    ) : firstMedia.type === 'video' ? (
                      <VideoThumbnail
                        videoUrl={firstMedia.url}
                        alt={firstMedia.title}
                        className="w-full h-full rounded-xl md:rounded-2xl cursor-pointer"
                        onClick={() => setVideoModal({
                          isOpen: true,
                          videoUrl: firstMedia.url,
                          title: firstMedia.title,
                        })}
                        showPlayButton={true}
                      />
                    ) : (
                      <span className="text-white font-bold text-lg md:text-2xl">P{index + 1}</span>
                    )
                  ) : (
                    <span className="text-white font-bold text-lg md:text-2xl">P{index + 1}</span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start mb-2 md:mb-3">
                    <h3 className="text-lg md:text-xl font-semibold text-gray-900 dark:text-gray-100 truncate">
                      {project.name}
                    </h3>
                    {project.projectDate && (
                      <span className="text-xs text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded-full flex-shrink-0 ml-2">
                        {new Date(project.projectDate).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                  <div className="mb-3 md:mb-4">
                    <p className="text-gray-600 dark:text-gray-300 text-sm md:text-base">
                      {expandedDescriptions[projectId] 
                        ? project.description 
                        : truncateText(project.description)
                      }
                    </p>
                    {needsTruncation(project.description) && (
                      <button
                        onClick={() => toggleDescription(projectId)}
                        className="text-purple-600 dark:text-purple-400 hover:text-purple-800 dark:hover:text-purple-300 text-sm font-medium mt-1 transition-colors"
                      >
                        {expandedDescriptions[projectId] ? 'Read Less' : 'Read More'}
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1 md:gap-2 mb-4 md:mb-6">
                    {project.technologies.slice(0, 3).map((tech, techIndex) => (
                      <span key={techIndex} className="bg-purple-100 text-purple-800 px-2 py-1 md:px-3 md:py-1 rounded-full text-xs md:text-sm">
                        {tech}
                      </span>
                    ))}
                    {project.technologies.length > 3 && (
                      <span className="bg-gray-100 text-gray-600 px-2 py-1 md:px-3 md:py-1 rounded-full text-xs md:text-sm">
                        +{project.technologies.length - 3} more
                      </span>
                    )}
                  </div>
                  <Link href={`/projects/${projectId}`} className="button-secondary text-xs md:text-sm py-2 px-3 md:py-2 md:px-4 inline-block">
                    View Details
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Video Modal */}
      <VideoModal
        isOpen={videoModal.isOpen}
        onClose={() => setVideoModal({ isOpen: false, videoUrl: '', title: '' })}
        videoUrl={videoModal.videoUrl}
        title={videoModal.title}
      />
    </>
  );
} 