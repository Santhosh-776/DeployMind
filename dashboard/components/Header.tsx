'use client';

import { useState } from 'react';
import { triggerDeploy } from '@/lib/api';

export default function Header() {
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [commitHash, setCommitHash] = useState('');

  async function handleDeploy() {
    if (!commitHash.trim()) {
      setToast('Error: Commit hash is required to trigger deployment.');
      setTimeout(() => setToast(null), 4000);
      return;
    }
    setLoading(true);
    try {
      await triggerDeploy(commitHash.trim());
      setToast('Deployment triggered successfully!');
      setCommitHash('');
    } catch (err: any) {
      setToast(`Error: ${err.message}`);
    } finally {
      setLoading(false);
      setTimeout(() => setToast(null), 4000);
    }
  }

  return (
    <>
      <header style={{
        background: 'var(--color-surface-container-lowest)',
        borderBottom: '1px solid var(--color-outline-variant)',
        boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
        position: 'sticky',
        top: 0,
        zIndex: 50,
        width: '100%',
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          maxWidth: 1440,
          margin: '0 auto',
          padding: '12px 24px',
        }}>
          {/* Brand */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 32 }}>
            <span style={{
              fontSize: 22,
              fontWeight: 700,
              color: 'var(--color-primary)',
              letterSpacing: '-0.02em',
            }}>
              DeployMind
            </span>
          </div>

          {/* Right actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <input
              type="text"
              placeholder="Git Commit Hash..."
              value={commitHash}
              onChange={(e) => setCommitHash(e.target.value)}
              disabled={loading}
              style={{
                padding: '8px 16px',
                borderRadius: '20px',
                border: '1px solid var(--color-outline)',
                background: 'var(--color-surface)',
                color: 'var(--color-on-surface)',
                fontSize: 14,
                outline: 'none',
                width: 180,
                transition: 'border-color 0.2s',
              }}
            />
            <button
              id="trigger-deploy-btn"
              className="btn-primary"
              onClick={handleDeploy}
              disabled={loading}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                {loading ? 'hourglass_empty' : 'rocket_launch'}
              </span>
              {loading ? 'Deploying…' : 'Trigger Deployment'}
            </button>

            {/* Avatar placeholder */}
            <div style={{
              width: 32,
              height: 32,
              borderRadius: '50%',
              background: 'var(--color-primary-container)',
              border: '2px solid var(--color-outline-variant)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 14,
              fontWeight: 600,
              color: 'var(--color-on-primary-container)',
            }}>
              DM
            </div>
          </div>
        </div>
      </header>

      {/* Toast notification */}
      {toast && (
        <div className="animate-slide-down" style={{
          position: 'fixed',
          top: 72,
          right: 24,
          zIndex: 100,
          background: 'var(--color-inverse-surface)',
          color: 'var(--color-inverse-on-surface)',
          padding: '12px 20px',
          borderRadius: 8,
          fontSize: 14,
          fontWeight: 500,
          boxShadow: '0 4px 16px rgba(0,0,0,0.2)',
          maxWidth: 360,
        }}>
          {toast}
        </div>
      )}
    </>
  );
}
