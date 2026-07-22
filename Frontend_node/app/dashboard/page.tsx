'use client';

import React, { useState } from 'react';
import useSWR from 'swr';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, Globe, FolderGit2, FolderOpen, Search, X } from 'lucide-react';
import styles from './dashboard.module.css';

// Using the backend port we found (8000)
const API_URL = 'http://localhost:8000/api/projects';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

interface Project {
  id: string;
  name: string;
  description: string;
  application_url: string;
  created_at: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const { data: projects, error, mutate } = useSWR<Project[]>(API_URL, fetcher);

  const filteredProjects = (projects || []).filter(p => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase().trim();
    if (query === 'discovery') return true;
    return (
      p.name.toLowerCase().includes(query) ||
      (p.description || '').toLowerCase().includes(query) ||
      (p.application_url || '').toLowerCase().includes(query)
    );
  });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (filteredProjects.length > 0) {
      router.push(`/projects/${filteredProjects[0].id}/discovery`);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete the project "${name}"?`)) return;
    
    try {
      const res = await fetch(`${API_URL}/${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        mutate(); // Refresh the list
      } else {
        alert('Failed to delete project');
      }
    } catch (err) {
      console.error(err);
      alert('Error deleting project');
    }
  };

  if (error) return <div className={styles.dashboardContainer}>Failed to load projects. Ensure backend is running.</div>;

  return (
    <div className={styles.dashboardContainer}>
      {/* Background glowing effects */}
      <div className={styles.glowTop}></div>
      <div className={styles.glowRight}></div>

      <div className={styles.contentWrapper}>
        <header className={styles.header}>
          <div>
            <h1 className={styles.title}>Workspace</h1>
            <p className={styles.subtitle}>Manage your automation projects and environments.</p>
          </div>
          <button className={styles.createButton} onClick={() => router.push('/projects/new')}>
            <Plus size={18} /> New Project
          </button>
        </header>

        {/* Search Bar Section */}
        <form onSubmit={handleSearchSubmit} className="mb-6 flex gap-2">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input 
              id="search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search projects or type 'discovery'..."
              className="w-full bg-[#18181b] border border-[#27272a] rounded-xl pl-9 pr-8 py-2.5 text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-indigo-500 transition-colors"
            />
            {searchQuery && (
              <button 
                type="button" 
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </form>

        {/* Summary Section */}
        <section className={styles.summarySection}>
          <div className={styles.summaryCard}>
            <div className={styles.summaryIcon}>
              <FolderGit2 size={24} />
            </div>
            <div>
              <div className={styles.summaryValue}>{projects ? projects.length : '-'}</div>
              <div className={styles.summaryLabel}>Total Projects</div>
            </div>
          </div>
        </section>

        {/* Projects Grid */}
        {!projects ? (
          <div className={styles.spinner}></div>
        ) : filteredProjects.length === 0 ? (
          <div className={styles.emptyState}>
            <FolderOpen size={48} className={styles.emptyStateIcon} />
            <h3 className={styles.emptyStateTitle}>No matching projects found</h3>
            <p className={styles.emptyStateDesc}>Try clearing your search query or create a new project.</p>
            <button className={styles.createButton} style={{ margin: '0 auto' }} onClick={() => router.push('/projects/new')}>
              <Plus size={18} /> Create Project
            </button>
          </div>
        ) : (
          <div className={styles.projectsGrid}>
            {filteredProjects.map((project) => (
              <div 
                key={project.id} 
                className={styles.projectCard}
                onClick={() => router.push(`/projects/${project.id}/discovery`)}
                style={{ cursor: 'pointer' }}
              >
                <div className={styles.projectHeader}>
                  <h3 className={styles.projectName}>{project.name}</h3>
                  <button 
                    className={styles.deleteBtn}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(project.id, project.name);
                    }}
                    title="Delete project"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                
                <a 
                  href={project.application_url} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className={styles.projectUrl}
                  onClick={(e) => e.stopPropagation()}
                >
                  <Globe size={14} /> {project.application_url}
                </a>
                
                <p className={styles.projectDesc}>
                  {project.description || 'No description provided.'}
                </p>
                
                <div className={styles.projectFooter}>
                  <span className={styles.projectDate}>
                    {new Date(project.created_at).toLocaleDateString(undefined, { 
                      year: 'numeric', month: 'short', day: 'numeric' 
                    })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
