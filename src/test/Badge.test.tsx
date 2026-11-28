import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Badge } from '@/components/ui/Badge';

describe('Badge component', () => {
  it('renders children', () => {
    render(<Badge>Active</Badge>);
    expect(screen.getByText('Active')).toBeInTheDocument();
  });

  it('renders with variant prop without crash', () => {
    const { container } = render(<Badge variant="success">Done</Badge>);
    expect(container.firstChild).toBeDefined();
  });
});
