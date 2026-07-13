'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bot, ArrowRight, ArrowLeft, Shield, Monitor, CheckCircle, Activity } from 'lucide-react';
import { createProject, startDiscovery } from '@/lib/api';

export default function NewProjectWizard() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Step 1: Basic Info
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [url, setUrl] = useState('');
  const [environment, setEnvironment] = useState('qa');

  // Step 2: Auth
  const [authType, setAuthType] = useState('none');
  const [authConfig, setAuthConfig] = useState<any>({});

  // Step 3: Browsers
  const [browsers, setBrowsers] = useState(['chromium']);
  const [viewport, setViewport] = useState({ width: 1280, height: 720 });

  const handleNext = () => setStep(s => s + 1);
  const handleBack = () => setStep(s => s - 1);

  const handleSubmit = async () => {
    setLoading(true);
    setError(null);
    try {
      // 1. Create project
      let submitType = authType;
      if (authType === 'sso_azure') submitType = 'oidc';

      const project = await createProject({
        name, description, url, environment, browsers, viewport,
        auth_type: submitType,
        auth_config: submitType !== 'none' ? authConfig : undefined
      });

      // 3. Trigger discovery
      await startDiscovery(project.id);
      
      // Navigate to discovery page
      router.push(`/projects/${project.id}/discovery`);
    } catch (err: any) {
      setError(err.message || 'An error occurred creating the project');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-page text-on-surface p-8 flex flex-col items-center">
      <div className="w-full max-w-3xl">
        <header className="mb-12 flex items-center gap-4">
          <button onClick={() => router.push('/dashboard')} className="text-text-secondary hover:text-on-surface">
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-2xl font-bold">Create New Project</h1>
        </header>

        {/* Stepper */}
        <div className="flex justify-between items-center mb-12 relative">
          <div className="absolute top-1/2 left-0 w-full h-[2px] bg-border-light -z-10 -translate-y-1/2"></div>
          {[1, 2, 3, 4].map(num => (
            <div key={num} className="flex flex-col items-center gap-2 bg-bg-page px-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                step >= num ? 'bg-primary-container text-white' : 'bg-bg-subtle text-text-tertiary border border-border-default'
              }`}>
                {num}
              </div>
              <span className="text-xs font-medium text-text-secondary">
                {num === 1 ? 'Details' : num === 2 ? 'Auth' : num === 3 ? 'Config' : 'Review'}
              </span>
            </div>
          ))}
        </div>

        {error && (
          <div className="bg-fail-bg border border-fail-border text-fail p-4 rounded-lg mb-6 text-sm">
            {error}
          </div>
        )}

        <div className="bg-bg-surface border border-border-light rounded-xl p-8 shadow-sm">
          {step === 1 && (
            <div className="space-y-6 animate-fadeIn">
              <h2 className="text-xl font-semibold mb-4 text-text-primary">Project Details</h2>
              <div>
                <label className="block text-sm font-medium mb-2 text-text-secondary">Project Name *</label>
                <input 
                  type="text" value={name} onChange={e => setName(e.target.value)} required
                  className="w-full p-3 bg-bg-subtle text-text-primary border border-border-default rounded-lg focus:ring-2 focus:ring-accent outline-none" 
                  placeholder="e.g. E-Commerce Checkout" 
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2 text-text-secondary">Application URL *</label>
                <input 
                  type="url" value={url} onChange={e => setUrl(e.target.value)} required
                  className="w-full p-3 bg-bg-subtle text-text-primary border border-border-default rounded-lg focus:ring-2 focus:ring-accent outline-none" 
                  placeholder="https://qa.example.com" 
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2 text-text-secondary">Environment</label>
                <select 
                  value={environment} onChange={e => setEnvironment(e.target.value)}
                  className="w-full p-3 bg-bg-subtle text-text-primary border border-border-default rounded-lg outline-none"
                >
                  <option value="dev">Development</option>
                  <option value="qa">QA</option>
                  <option value="uat">UAT</option>
                  <option value="prod">Production</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2 text-text-secondary">Description</label>
                <textarea 
                  value={description} onChange={e => setDescription(e.target.value)}
                  className="w-full p-3 bg-bg-subtle text-text-primary border border-border-default rounded-lg outline-none h-24 resize-none" 
                  placeholder="Brief description of this project..." 
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6 animate-fadeIn">
              <h2 className="text-xl font-semibold flex items-center gap-2 mb-4 text-text-primary">
                <Shield className="text-accent" /> Authentication
              </h2>
              <div>
                <label className="block text-sm font-medium mb-2 text-text-secondary">Auth Type</label>
                <select 
                  value={authType} onChange={e => setAuthType(e.target.value)}
                  className="w-full p-3 bg-bg-subtle text-text-primary border border-border-default rounded-lg outline-none mb-4"
                >
                  <option value="none">None (Public)</option>
                  <option value="username_password">Username / Password</option>
                  <option value="jwt">JWT / API Key</option>
                  <option value="sso_azure">Azure AD / Microsoft SSO</option>
                </select>
                
                {authType === 'username_password' && (
                  <div className="grid grid-cols-2 gap-4 p-4 border border-dashed border-border-default rounded-lg">
                    <input type="text" placeholder="Username" 
                      value={authConfig.username || ''}
                      onChange={e => setAuthConfig({...authConfig, username: e.target.value})}
                      className="p-3 bg-bg-subtle text-text-primary border border-border-default rounded-lg outline-none" />
                    <input type="password" placeholder="Password" 
                      value={authConfig.password || ''}
                      onChange={e => setAuthConfig({...authConfig, password: e.target.value})}
                      className="p-3 bg-bg-subtle text-text-primary border border-border-default rounded-lg outline-none" />
                  </div>
                )}
                {authType === 'jwt' && (
                  <div className="p-4 border border-dashed border-border-default rounded-lg">
                    <input type="text" placeholder="Bearer Token" 
                      value={authConfig.token || ''}
                      onChange={e => setAuthConfig({...authConfig, token: e.target.value})}
                      className="w-full p-3 bg-bg-subtle text-text-primary border border-border-default rounded-lg outline-none" />
                  </div>
                )}
                {authType === 'sso_azure' && (
                  <div className="space-y-4 p-4 border border-dashed border-border-default rounded-lg">
                    <input type="url" placeholder="OIDC Issuer URL (e.g., https://login.microsoftonline.com/.../v2.0)" 
                      value={authConfig.oidc_issuer || ''}
                      onChange={e => setAuthConfig({...authConfig, oidc_issuer: e.target.value})}
                      className="w-full p-3 bg-bg-subtle text-text-primary border border-border-default rounded-lg outline-none" />
                    <div className="grid grid-cols-2 gap-4">
                      <input type="text" placeholder="Client ID" 
                        value={authConfig.oidc_client_id || ''}
                        onChange={e => setAuthConfig({...authConfig, oidc_client_id: e.target.value})}
                        className="p-3 bg-bg-subtle text-text-primary border border-border-default rounded-lg outline-none" />
                      <input type="password" placeholder="Client Secret" 
                        value={authConfig.oidc_client_secret || ''}
                        onChange={e => setAuthConfig({...authConfig, oidc_client_secret: e.target.value})}
                        className="p-3 bg-bg-subtle text-text-primary border border-border-default rounded-lg outline-none" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <input type="text" placeholder="Test User Email" 
                        value={authConfig.username || ''}
                        onChange={e => setAuthConfig({...authConfig, username: e.target.value})}
                        className="p-3 bg-bg-subtle text-text-primary border border-border-default rounded-lg outline-none" />
                      <input type="password" placeholder="Test User Password" 
                        value={authConfig.password || ''}
                        onChange={e => setAuthConfig({...authConfig, password: e.target.value})}
                        className="p-3 bg-bg-subtle text-text-primary border border-border-default rounded-lg outline-none" />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6 animate-fadeIn">
              <h2 className="text-xl font-semibold flex items-center gap-2 mb-4 text-text-primary">
                <Monitor className="text-accent" /> Execution Config
              </h2>
              <div>
                <label className="block text-sm font-medium mb-2 text-text-secondary">Browsers</label>
                <div className="flex gap-4 mb-6">
                  {['chromium', 'firefox', 'webkit'].map(b => (
                    <label key={b} className="flex items-center gap-2 cursor-pointer text-text-primary">
                      <input 
                        type="checkbox" 
                        checked={browsers.includes(b)} 
                        onChange={e => {
                          if (e.target.checked) setBrowsers([...browsers, b]);
                          else setBrowsers(browsers.filter(x => x !== b));
                        }}
                        className="w-4 h-4 text-accent border-border-default rounded focus:ring-accent accent-accent"
                      />
                      <span className="capitalize text-sm">{b}</span>
                    </label>
                  ))}
                </div>
                
                <label className="block text-sm font-medium mb-2 text-text-secondary">Viewport</label>
                <div className="flex gap-4">
                  <div>
                    <span className="text-xs text-text-tertiary">Width</span>
                    <input 
                      type="number" value={viewport.width} 
                      onChange={e => setViewport({ ...viewport, width: parseInt(e.target.value) })}
                      className="w-full p-2 bg-bg-subtle text-text-primary border border-border-default rounded-lg outline-none mt-1" 
                    />
                  </div>
                  <div>
                    <span className="text-xs text-text-tertiary">Height</span>
                    <input 
                      type="number" value={viewport.height} 
                      onChange={e => setViewport({ ...viewport, height: parseInt(e.target.value) })}
                      className="w-full p-2 bg-bg-subtle text-text-primary border border-border-default rounded-lg outline-none mt-1" 
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-6 animate-fadeIn">
              <h2 className="text-xl font-semibold flex items-center gap-2 mb-4 text-text-primary">
                <CheckCircle className="text-pass" /> Review & Launch
              </h2>
              <div className="bg-bg-subtle p-6 rounded-lg space-y-4 text-sm">
                <div className="grid grid-cols-3 border-b border-border-default pb-2">
                  <span className="text-text-tertiary">Name</span>
                  <span className="col-span-2 font-medium text-text-primary">{name || '(Empty)'}</span>
                </div>
                <div className="grid grid-cols-3 border-b border-border-default pb-2">
                  <span className="text-text-tertiary">URL</span>
                  <span className="col-span-2 font-medium text-text-primary truncate">{url || '(Empty)'}</span>
                </div>
                <div className="grid grid-cols-3 border-b border-border-default pb-2">
                  <span className="text-text-tertiary">Environment</span>
                  <span className="col-span-2 uppercase font-medium text-text-primary">{environment}</span>
                </div>
                <div className="grid grid-cols-3 border-b border-border-default pb-2">
                  <span className="text-text-tertiary">Auth Type</span>
                  <span className="col-span-2 font-medium text-text-primary">{authType}</span>
                </div>
                <div className="grid grid-cols-3 pb-2">
                  <span className="text-text-tertiary">Browsers</span>
                  <span className="col-span-2 font-medium capitalize text-text-primary">{browsers.join(', ')}</span>
                </div>
              </div>
              <p className="text-sm text-text-secondary">
                Upon creation, Agentic Tester will perform an initial discovery crawl of your application to build the AI Knowledge Base.
              </p>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex justify-between items-center mt-8">
          <button 
            onClick={handleBack} 
            disabled={step === 1 || loading}
            className="px-6 py-2 border border-border-default rounded-lg text-sm font-medium hover:bg-bg-hover text-text-primary disabled:opacity-50 cursor-pointer"
          >
            Back
          </button>
          
          {step < 4 ? (
            <button 
              onClick={handleNext}
              disabled={step === 1 && (!name || !url)}
              className="px-6 py-2 bg-accent text-white rounded-lg text-sm font-medium flex items-center gap-2 hover:opacity-95 disabled:opacity-50 cursor-pointer"
            >
              Continue <ArrowRight size={16} />
            </button>
          ) : (
            <button 
              onClick={handleSubmit}
              disabled={loading}
              className="px-6 py-2 bg-accent text-white rounded-lg text-sm font-medium flex items-center gap-2 hover:opacity-95 disabled:opacity-50 cursor-pointer"
            >
              {loading ? <><Activity size={16} className="animate-spin" /> Starting Discovery...</> : 'Create & Discover'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
