import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BandAndSheet } from './BandAndSheet';
import { PhotoFigure } from './PhotoFigure';
import { RouteIllustration } from './RouteIllustration';
import { SplitHero } from './SplitHero';
import { StripAndSolid } from './StripAndSolid';
import { cropForStage } from '../config/photoStory';

describe('photo components', () => {
  it('renders SplitHero with photo and panel', () => {
    const { container } = render(
      <SplitHero photo={cropForStage('submitted')}>
        <span>Panel content</span>
      </SplitHero>,
    );
    expect(container.querySelector('.split-hero')).toBeInTheDocument();
    expect(screen.getByText('Panel content')).toBeInTheDocument();
  });

  it('renders BandAndSheet with band and sheet', () => {
    const { container } = render(
      <BandAndSheet photo={cropForStage('submitted')} band={<span>Band</span>}>
        <span>Sheet</span>
      </BandAndSheet>,
    );
    expect(container.querySelector('.band-sheet')).toBeInTheDocument();
    expect(screen.getByText('Band')).toBeInTheDocument();
    expect(screen.getByText('Sheet')).toBeInTheDocument();
  });

  it('renders StripAndSolid with strip and body', () => {
    const { container } = render(
      <StripAndSolid photo={cropForStage('submitted')} strip={<span>Strip</span>}>
        <span>Body</span>
      </StripAndSolid>,
    );
    expect(container.querySelector('.strip-solid')).toBeInTheDocument();
    expect(screen.getByText('Strip')).toBeInTheDocument();
    expect(screen.getByText('Body')).toBeInTheDocument();
  });

  it('renders RouteIllustration with SVG', () => {
    const { container } = render(
      <RouteIllustration
        route={[
          { x: 0, y: 0 },
          { x: 100, y: 50 },
        ]}
      />,
    );
    expect(container.querySelector('svg.route-illustration')).toBeInTheDocument();
  });

  it('renders PhotoFigure with picture element', () => {
    const { container } = render(
      <PhotoFigure scene="2-dashboard" name="queue" aspect="16:9" viewportClass="pc" />,
    );
    expect(container.querySelector('picture.photo-figure')).toBeInTheDocument();
  });
});
