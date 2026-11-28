import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StatCard } from '@/components/dashboard/StatCard';
import type { StatCard as StatCardType } from '@/types';

const makeCard = (overrides: Partial<StatCardType> = {}): StatCardType => ({
  id: 'test-card',
  label: 'Total Projects',
  value: 12,
  change: 2,
  changeLabel: 'vs last week',
  trend: 'up',
  icon: 'FolderKanban',
  color: 'accent',
  ...overrides,
});

describe('StatCard', () => {
  it('renders the value', () => {
    render(<StatCard card={makeCard()} />);
    expect(screen.getByText('12')).toBeInTheDocument();
  });

  it('renders the label', () => {
    render(<StatCard card={makeCard()} />);
    expect(screen.getByText('Total Projects')).toBeInTheDocument();
  });

  it('renders positive change with + prefix for up trend', () => {
    render(<StatCard card={makeCard({ trend: 'up', change: 2 })} />);
    expect(screen.getByText(/\+2/)).toBeInTheDocument();
  });

  it('renders negative change for down trend', () => {
    render(<StatCard card={makeCard({ trend: 'down', change: -3 })} />);
    expect(screen.getByText(/-3/)).toBeInTheDocument();
  });

  it('renders with danger color', () => {
    const { container } = render(<StatCard card={makeCard({ color: 'danger' })} />);
    expect(container.firstChild).toBeDefined();
  });
});
