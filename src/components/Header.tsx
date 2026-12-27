import { useState } from 'react';
import { LogOut, Menu, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AppSection } from '../types/medical';

interface HeaderProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  user: User | null;
  authBusy: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: { id: AppSection; label: string }[] = [
  { id: 'analyzer', label: 'Analyzer' },
  { id: 'history', label: 'History' },
  { id: 'reminders', label: 'Reminders' },
  { id: 'guide', label: 'Safety' },
];

export function Header({
  activeSection,
  onNavigate,
  user,
  authBusy,
  onSignIn,
  onSignOut,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleSelect = (section: AppSection) => {
    onNavigate(section);
    setMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 bg-[#f5f8f7]/95 backdrop-blur-sm border-b border-[#d6e0de]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('analyzer')}
          className="font-display text-lg font-bold tracking-tight text-[#0f2027] whitespace-nowrap shrink-0 hover:text-[#0f766e] transition-colors"
        >
          SehatSahulat
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'text-[#0f766e]'
                    : 'text-[#4b5f66] hover:text-[#0f2027]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-[#0f766e]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary auth action */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              disabled={authBusy}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#d6e0de] bg-white text-sm font-medium text-[#0f2027] hover:bg-[#edf2f1] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <span className="max-w-[120px] truncate hidden sm:inline">
                {user.displayName?.split(' ')[0] || 'Account'}
              </span>
              <LogOut className="w-4 h-4 text-[#4b5f66]" aria-hidden="true" />
              <span className="sm:hidden">Sign out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={authBusy}
              className="px-4 py-2 rounded-lg bg-[#0f766e] text-white text-sm font-medium hover:bg-[#115e59] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {authBusy ? 'Signing in...' : 'Sign in'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            className="md:hidden p-2 rounded-lg border border-[#d6e0de] bg-white text-[#0f2027] hover:bg-[#edf2f1] transition-colors"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {menuOpen && (
        <nav
          aria-label="Mobile"
          className="md:hidden border-t border-[#d6e0de] bg-white px-4 py-3 flex flex-col gap-1"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#e6f4f2] text-[#0f766e]'
                    : 'text-[#4b5f66] hover:bg-[#f5f8f7] hover:text-[#0f2027]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
