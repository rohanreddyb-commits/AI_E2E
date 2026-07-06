"use client";

import { useState } from 'react';
import { Play, Loader2, Upload, AlertCircle } from 'lucide-react';
import { useTestRun } from '../../hooks/useTestRun';
import { uploadAuthState } from '../../lib/api';
import { RunConfig } from '../../lib/types';

export function ControlPanel() {
  const { startTestRun, loading, error, status } = useTestRun();
  
  const [url, setUrl] = useState('https://example.com');
  const [authMode, setAuthMode] = useState<'manual' | 'jwt' | 'sso'>('sso');
  
  // Auth details
  const [loginUrl, setLoginUrl] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [jwtToken, setJwtToken] = useState('');
  const [storageStatePath, setStorageStatePath] = useState('');
  
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Speed and Scope
  const [slowMo, setSlowMo] = useState(500); // Defaults to 500ms
  const [scope, setScope] = useState<'full' | 'targeted' | 'ui_ux' | 'content' | 'flow'>('full');
  const [targetFeature, setTargetFeature] = useState('');

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      const response = await uploadAuthState(file);
      setStorageStatePath(response.storageStatePath);
    } catch (err: any) {
      setUploadError(err.message || 'Failed to upload auth state file.');
    } finally {
      setUploading(false);
    }
  };

  const handleRun = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    const runConfig: RunConfig = {
      url,
      auth: {
        mode: authMode,
        login_url: loginUrl || undefined,
        credentials: username || password ? { username, password } : undefined,
        jwt: jwtToken || undefined,
        storageStatePath: storageStatePath || undefined
      },
      scope,
      targetFeature: scope === 'targeted' ? targetFeature : undefined,
      slowMo
    };

    await startTestRun(runConfig);
  };

  return (
    <form onSubmit={handleRun} className="space-y-6 font-sans text-text-primary text-sm">
      {error && (
        <div className="flex items-center gap-2 border border-status-fail-border bg-status-fail-bg/30 text-status-fail-text rounded p-3 text-xs">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* URL Input */}
      <div className="space-y-1.5">
        <label htmlFor="target-url" className="text-xs font-semibold text-text-secondary uppercase tracking-wider block">
          Target Application URL
        </label>
        <input
          id="target-url"
          type="url"
          required
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://my-app.vercel.app"
          className="w-full bg-surface-elevated border border-border-default hover:border-border-strong focus:border-accent-purple rounded-md px-3 py-2 text-xs text-text-primary outline-none transition-colors"
        />
      </div>

      {/* Scope Selector */}
      <div className="space-y-2">
        <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider block">
          Test Scope
        </span>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
          {(['full', 'targeted', 'ui_ux', 'content', 'flow'] as const).map((sc) => (
            <button
              key={sc}
              type="button"
              onClick={() => setScope(sc)}
              className={`text-xs px-2.5 py-2 border rounded-md font-medium capitalize transition-all cursor-pointer ${
                scope === sc
                  ? 'bg-accent-purple-bg border-accent-purple text-accent-purple-text font-bold shadow-sm'
                  : 'bg-surface-elevated border-border-subtle hover:border-border-strong text-text-secondary'
              }`}
            >
              {sc === 'ui_ux' ? 'UI/UX Only' : sc === 'full' ? 'Full Sweep' : sc}
            </button>
          ))}
        </div>
      </div>

      {/* Targeted Input */}
      {scope === 'targeted' && (
        <div className="space-y-1.5 animate-fadeIn">
          <label htmlFor="target-feature" className="text-xs font-semibold text-text-secondary uppercase tracking-wider block">
            Target Route or Feature
          </label>
          <input
            id="target-feature"
            type="text"
            required
            value={targetFeature}
            onChange={(e) => setTargetFeature(e.target.value)}
            placeholder="e.g. checkout, /settings, sign-up"
            className="w-full bg-surface-elevated border border-border-default hover:border-border-strong focus:border-accent-purple rounded-md px-3 py-2 text-xs text-text-primary outline-none transition-colors"
          />
        </div>
      )}

      {/* Auth Selector */}
      <div className="space-y-3 border border-border-subtle rounded-lg p-4 bg-surface-base">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider block">
            Authentication Credentials
          </span>
          <div className="flex gap-2">
            {(['sso', 'manual', 'jwt'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setAuthMode(mode)}
                className={`text-[10px] uppercase font-bold tracking-wider px-2 py-1 rounded transition-colors cursor-pointer ${
                  authMode === mode
                    ? 'bg-accent-purple text-text-primary'
                    : 'bg-surface-elevated text-text-tertiary hover:text-text-secondary'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        {/* Auth Subforms */}
        {authMode === 'manual' && (
          <div className="space-y-3 pt-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1">
                <input
                  type="text"
                  placeholder="Username / Email"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-surface-elevated border border-border-default rounded px-2.5 py-1.5 text-xs outline-none"
                />
              </div>
              <div className="space-y-1">
                <input
                  type="password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-surface-elevated border border-border-default rounded px-2.5 py-1.5 text-xs outline-none"
                />
              </div>
            </div>
            <div>
              <input
                type="url"
                placeholder="Login URL (e.g. https://example.com/login)"
                value={loginUrl}
                onChange={(e) => setLoginUrl(e.target.value)}
                className="w-full bg-surface-elevated border border-border-default rounded px-2.5 py-1.5 text-xs outline-none"
              />
            </div>
          </div>
        )}

        {authMode === 'jwt' && (
          <div className="pt-2">
            <input
              type="text"
              placeholder="eyJhbGciOiJIUzI1NiIsIn..."
              value={jwtToken}
              onChange={(e) => setJwtToken(e.target.value)}
              className="w-full bg-surface-elevated border border-border-default rounded px-2.5 py-1.5 text-xs font-mono outline-none"
            />
          </div>
        )}

        {authMode === 'sso' && (
          <div className="space-y-2 pt-2 text-xs">
            <div className="flex items-center gap-3">
              <label 
                htmlFor="auth-upload" 
                className="flex items-center gap-2 border border-border-default bg-surface-elevated hover:bg-surface-overlay rounded px-3 py-1.5 font-medium cursor-pointer transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload auth.json
              </label>
              <input
                id="auth-upload"
                type="file"
                accept=".json"
                onChange={handleFileUpload}
                className="hidden"
              />
              {uploading && <Loader2 className="w-4 h-4 animate-spin text-accent-purple" />}
              {storageStatePath && (
                <span className="text-text-secondary truncate max-w-xs font-mono text-[11px]">
                  Loaded: {storageStatePath.split(/[\\/]/).pop()}
                </span>
              )}
            </div>
            {uploadError && <p className="text-status-fail-text text-[10px]">{uploadError}</p>}
          </div>
        )}
      </div>

      {/* Speed Slider */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label htmlFor="speed-slider" className="text-xs font-semibold text-text-secondary uppercase tracking-wider block">
            Execution Pace (slow_mo)
          </label>
          <span className="text-xs font-mono text-text-tertiary">
            {slowMo}ms delay
          </span>
        </div>
        <input
          id="speed-slider"
          type="range"
          min="0"
          max="2000"
          step="100"
          value={slowMo}
          onChange={(e) => setSlowMo(Number(e.target.value))}
          className="w-full h-1 bg-surface-elevated rounded-lg appearance-none cursor-pointer accent-accent-purple"
        />
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={loading || uploading || !url.trim()}
        className="w-full bg-accent-purple hover:bg-accent-purple-strong disabled:bg-text-disabled text-text-primary disabled:text-text-tertiary font-bold py-2.5 rounded-md flex items-center justify-center gap-2 cursor-pointer shadow-md transition-colors font-sans"
      >
        {loading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Discovering App Layout...
          </>
        ) : (
          <>
            <Play className="w-4 h-4" />
            Start AI E2E Sweep
          </>
        )}
      </button>
    </form>
  );
}
export default ControlPanel;
