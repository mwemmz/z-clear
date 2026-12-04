import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Frame } from './Frame';
import { cropForStage } from '../config/photoStory';

describe('Frame', () => {
  it('renders stage, cockpit and sheet', () => {
    const { container } = render(
      <Frame photo={cropForStage('submitted')} cockpit={<span>Cockpit</span>}>
        <span>Sheet content</span>
      </Frame>,
    );
    expect(container.querySelector('.frame')).toBeInTheDocument();
    expect(container.querySelector('.frame__stage')).toBeInTheDocument();
    expect(container.querySelector('.frame__cockpit')).toBeInTheDocument();
    expect(container.querySelector('.frame__sheet')).toBeInTheDocument();
    expect(container.querySelector('.frame')).toHaveClass('frame--plain');
    expect(container.querySelector('.frame__photo')).toBeNull();
    expect(screen.getByText('Cockpit')).toBeInTheDocument();
    expect(screen.getByText('Sheet content')).toBeInTheDocument();
  });

  it('renders without cockpit', () => {
    const { container } = render(
      <Frame photo={cropForStage('submitted')}>
        <span>Content</span>
      </Frame>,
    );
    expect(container.querySelector('.frame__cockpit')).toBeNull();
    expect(screen.getByText('Content')).toBeInTheDocument();
  });

  it('renders with aside', () => {
    const { container } = render(
      <Frame photo={cropForStage('submitted')} aside={<span>Aside</span>}>
        <span>Main</span>
      </Frame>,
    );
    expect(container.querySelector('.frame__aside')).toBeInTheDocument();
    expect(screen.getByText('Aside')).toBeInTheDocument();
  });
});
