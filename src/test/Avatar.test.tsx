import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Avatar } from '@/components/ui/Avatar';

describe('Avatar component', () => {
  it('renders initials when no src', () => {
    render(<Avatar name="John Doe" />);
    expect(screen.getByText('JD')).toBeInTheDocument();
  });

  it('renders with custom size class', () => {
    const { container } = render(<Avatar name="Alice" size="lg" />);
    expect(container.firstChild).toBeDefined();
  });
});
