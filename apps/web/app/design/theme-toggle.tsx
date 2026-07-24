'use client';

import { useEffect, useState } from 'react';

type Choice = 'light' | 'dark' | 'system';

/**
 * Both themes are designed, so the toggle offers a real three-way choice
 * rather than a switch that silently overrides what the member's device asked
 * for. The chosen value is written to the root element, where the generated
 * `[data-theme]` rules take precedence over the OS media query in both
 * directions.
 */
export function ThemeToggle() {
  const [choice, setChoice] = useState<Choice>('system');

  useEffect(() => {
    const stored = localStorage.getItem('uoy-theme');
    if (stored === 'light' || stored === 'dark') setChoice(stored);
  }, []);

  function apply(next: Choice) {
    setChoice(next);
    const root = document.documentElement;
    if (next === 'system') {
      root.removeAttribute('data-theme');
      localStorage.removeItem('uoy-theme');
    } else {
      root.setAttribute('data-theme', next);
      localStorage.setItem('uoy-theme', next);
    }
  }

  return (
    <div
      role="group"
      aria-label="Theme"
      style={{
        display: 'inline-flex',
        border: 'var(--borderWidth-hairline) solid var(--border-default)',
        borderRadius: 'var(--radius-full)',
        overflow: 'hidden',
      }}
    >
      {(['light', 'system', 'dark'] as const).map((option) => {
        const active = choice === option;
        return (
          <button
            key={option}
            type="button"
            onClick={() => apply(option)}
            aria-pressed={active}
            style={{
              minHeight: 'var(--touch-target-min)',
              paddingInline: 'var(--space-4)',
              border: 'none',
              background: active ? 'var(--accent-default)' : 'transparent',
              color: active ? 'var(--ink-on-accent)' : 'var(--ink-secondary)',
              fontSize: 'var(--fontSize-small)',
              textTransform: 'capitalize',
              transition: 'background var(--duration-fast) var(--easing-standard)',
            }}
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}
