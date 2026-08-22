'use client';

import { useState, useEffect } from 'react';
import { triggerDeploy, getProjectConfig, setProjectConfig } from '@/lib/api';
import type { ProjectConfig } from '@/lib/types';

function formatRepoName(url: string | null): string {
  if (!url) return '';
  const match = url.match(/github\.com\/([^\/]+\/[^\/\.]+)/i);
  if (match) return match[1];
  return url.replace(/^https?:\/\//, '').replace(/\.git$/, '');
}

export default function Header() {
  const [config, setConfig] = useState<ProjectConfig | null>(null);
  const [repoInput, setRepoInput] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    getProjectConfig()
      .then((cfg) => {
        setConfig(cfg);
        if (cfg.repo_url) {
          setRepoInput(cfg.repo_url);
        } else {
          setIsEditing(true);
        }
      })
      .catch(() => {
        setIsEditing(true);
      });
  }, []);

  async function handleConnectAndDeploy() {
    if (!repoInput.trim()) {
      setToast('Please enter a valid Git repository URL.');
      setTimeout(() => setToast(null), 4000);
      return;
    }

    setLoading(true);
    try {
      const trimmedUrl = repoInput.trim();
      await setProjectConfig(trimmedUrl);
      setConfig((prev) => ({
        repo_url: trimmedUrl,
        branch: prev?.branch || 'main',
        updated_at: new Date().toISOString(),
      }));
      setIsEditing(false);
      await triggerDeploy(trimmedUrl);
      setToast('Repository connected & deployment triggered!');
    } catch (err: any) {
      setToast(`Error: ${err.message}`);
    } finally {
      setLoading(false);
      setTimeout(() => setToast(null), 4000);
    }
  }

  async function handleTriggerDeploy() {
    setLoading(true);
    try {
      await triggerDeploy();
      setToast('Deployment triggered successfully!');
    } catch (err: any) {
      setToast(`Error: ${err.message}`);
    } finally {
      setLoading(false);
      setTimeout(() => setToast(null), 4000);
    }
  }

  const hasConnectedRepo = !!config?.repo_url && !isEditing;

  return (
    <>
      <header className="sticky top-0 z-50 w-full bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
        <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <span className="text-xl font-black text-emerald-800 tracking-tight flex items-center gap-2">
              <span className="material-symbols-outlined text-emerald-600" style={{ fontSize: '24px' }}>
                deployed_code
              </span>
              DeployMind
            </span>
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-3">
            {hasConnectedRepo ? (
              /* State B: Connected Repository View */
              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-2 bg-emerald-50 text-emerald-950 px-3.5 py-1.5 rounded-full border border-emerald-200 text-xs shadow-xs">
                  <span className="material-symbols-outlined text-emerald-700" style={{ fontSize: '18px' }}>
                    folder_open
                  </span>
                  <span className="font-semibold font-mono">
                    {formatRepoName(config.repo_url)}
                  </span>
                  <span className="bg-emerald-200/60 text-emerald-900 text-[11px] px-2 py-0.5 rounded-full font-medium">
                    {config.branch || 'main'}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:text-emerald-800 bg-slate-100 hover:bg-emerald-50 rounded-full border border-slate-200 hover:border-emerald-300 transition-all cursor-pointer disabled:opacity-50"
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>
                    swap_horiz
                  </span>
                  Change Repo
                </button>

                <button
                  id="trigger-deploy-btn"
                  onClick={handleTriggerDeploy}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 active:scale-95 rounded-full shadow-xs hover:shadow-sm transition-all disabled:opacity-50 cursor-pointer"
                >
                  <span className={`material-symbols-outlined ${loading ? 'animate-spin' : ''}`} style={{ fontSize: '18px' }}>
                    {loading ? 'progress_activity' : 'rocket_launch'}
                  </span>
                  {loading ? 'Deploying…' : 'Trigger Deployment'}
                </button>
              </div>
            ) : (
              /* State A: Input / Connect Repository View */
              <div className="flex items-center gap-2.5">
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3.5 text-slate-400 pointer-events-none" style={{ fontSize: '18px' }}>
                    link
                  </span>
                  <input
                    type="text"
                    placeholder="https://github.com/user/repo.git"
                    value={repoInput}
                    onChange={(e) => setRepoInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleConnectAndDeploy()}
                    disabled={loading}
                    className="w-80 pl-10 pr-4 py-2 text-xs bg-slate-100/90 focus:bg-white border border-slate-300 focus:border-emerald-600 rounded-full outline-hidden text-slate-800 shadow-2xs transition-all placeholder:text-slate-400"
                  />
                </div>

                <button
                  id="connect-deploy-btn"
                  onClick={handleConnectAndDeploy}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 active:scale-95 rounded-full shadow-xs hover:shadow-sm transition-all disabled:opacity-50 cursor-pointer"
                >
                  <span className={`material-symbols-outlined ${loading ? 'animate-spin' : ''}`} style={{ fontSize: '18px' }}>
                    {loading ? 'progress_activity' : 'rocket_launch'}
                  </span>
                  {loading ? 'Deploying…' : 'Connect & Deploy'}
                </button>

                {config?.repo_url && (
                  <button
                    type="button"
                    onClick={() => {
                      setRepoInput(config.repo_url || '');
                      setIsEditing(false);
                    }}
                    disabled={loading}
                    className="text-xs font-medium text-slate-500 hover:text-slate-800 px-2 py-1 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>
            )}

            {/* Avatar placeholder */}
            <div className="w-8 h-8 rounded-full bg-emerald-100 border border-emerald-300 flex items-center justify-center text-xs font-bold text-emerald-900 shadow-xs">
              DM
            </div>
          </div>
        </div>
      </header>

      {/* Toast notification */}
      {toast && (
        <div className="fixed top-18 right-6 z-50 bg-slate-900/95 backdrop-blur text-slate-100 px-5 py-3 rounded-xl text-xs font-medium shadow-2xl border border-slate-800 max-w-sm animate-slide-down">
          {toast}
        </div>
      )}
    </>
  );
}
