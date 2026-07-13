'use client';

import React, { useState } from 'react';
import useSWR from 'swr';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, Globe, FolderGit2, FolderOpen, X } from 'lucide-react';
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
  const { data: projects, error, mutate } = useSWR<Project[]>(API_URL, fetcher);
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
        ) : projects.length === 0 ? (
          <div className={styles.emptyState}>
            <FolderOpen size={48} className={styles.emptyStateIcon} />
            <h3 className={styles.emptyStateTitle}>No projects yet</h3>
            <p className={styles.emptyStateDesc}>Create your first project to start automating.</p>
            <button className={styles.createButton} style={{ margin: '0 auto' }} onClick={() => router.push('/projects/new')}>
              <Plus size={18} /> Create Project
            </button>
          </div>
        ) : (
          <div className={styles.projectsGrid}>
            {projects.map((project) => (
              <div 
                key={project.id} 
                className={styles.projectCard}
                onClick={() => router.push(`/projects/${project.id}`)}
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
