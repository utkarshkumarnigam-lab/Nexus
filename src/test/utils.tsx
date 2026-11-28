import React from 'react';
import { render, type RenderOptions } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { MemoryRouter } from 'react-router-dom';

// Custom render with router
function renderWithRouter(ui: React.ReactElement, options?: RenderOptions & { initialEntries?: string[] }) {
  const { initialEntries = ['/'], ...rest } = options ?? {};
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      {ui}
    </MemoryRouter>,
    rest
  );
}

function renderWithBrowserRouter(ui: React.ReactElement, options?: RenderOptions) {
  return render(
    <BrowserRouter>
      {ui}
    </BrowserRouter>,
    options
  );
}

export { renderWithRouter, renderWithBrowserRouter };
export * from '@testing-library/react';
