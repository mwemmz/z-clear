import { Check, WarningCircle } from '@phosphor-icons/react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  SHIPMENT_STAGES,
  SHIPMENT_STATUS_LABELS,
  stageProgress,
  type ShipmentStatus,
} from '@zclear/shared';

interface Props {
  stage: ShipmentStatus;
  updatedLabel?: string;
  /** Pages with a visible status chip hide the duplicate rail label. */
  showStageLabel?: boolean;
  mobileCarousel?: boolean;
}

const ADVANCE_MS = 280;
type StepState = 'done' | 'current' | 'next';

/** Short labels for the stage track to avoid mid-word wrapping. */
const SHORT_STAGE_LABELS: Record<ShipmentStatus, string> = {
  docs_received: 'Docs',
  submitted: 'Submitted',
  duty_assessed: 'Duty assessed',
  duty_paid: 'Duty paid',
  released: 'Released',
  in_transit: 'In transit',
  delivered: 'Delivered',
  on_hold: 'On hold',
};

/** The one orchestrated motion moment: progress advances when a stage changes. */
export function StageTrack({
  stage,
  updatedLabel,
  showStageLabel = true,
  mobileCarousel = false,
}: Props) {
  const stageIndex = stageProgress(stage);
  const progress = Math.max(stageIndex, 0);
  const ratio = stageIndex < 0 ? 0 : progress / (SHIPMENT_STAGES.length - 1);
  const carouselRef = useRef<HTMLDivElement>(null);
  const previous = useRef(stage);
  const [animate, setAnimate] = useState(false);

  const stateForStep = (index: number): StepState =>
    stageIndex < 0
      ? 'next'
      : index < stageIndex
        ? 'done'
        : index === stageIndex
          ? 'current'
          : 'next';

  useEffect(() => {
    if (previous.current === stage) return;
    previous.current = stage;
    setAnimate(true);
    const timer = window.setTimeout(() => setAnimate(false), ADVANCE_MS);
    return () => window.clearTimeout(timer);
  }, [stage]);

  useEffect(() => {
    if (!mobileCarousel) return;

    const scrollCurrentIntoView = () => {
      const carousel = carouselRef.current;
      if (window.innerWidth >= 768 || !carousel || stageIndex < 0) return;

      const card = carousel.querySelector<HTMLElement>(`[data-stage-index="${stageIndex}"]`);
      if (!card || typeof carousel.scrollTo !== 'function') return;

      const cardLeft =
        carousel.scrollLeft +
        card.getBoundingClientRect().left -
        carousel.getBoundingClientRect().left;
      const left = cardLeft - (carousel.clientWidth - card.clientWidth) / 2;
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      carousel.scrollTo({ left, behavior: reduceMotion ? 'auto' : 'smooth' });
    };

    scrollCurrentIntoView();
    window.addEventListener('resize', scrollCurrentIntoView);
    return () => window.removeEventListener('resize', scrollCurrentIntoView);
  }, [mobileCarousel, stageIndex]);

  return (
    <div
      className="stage-track"
      data-mobile-carousel={mobileCarousel || undefined}
      data-animate={animate || undefined}
      data-held={stage === 'on_hold' || undefined}
      data-hide-label={showStageLabel ? undefined : true}
      style={{ '--stage-ratio': ratio } as CSSProperties}
      aria-label={`Current stage: ${SHIPMENT_STATUS_LABELS[stage]}`}
    >
      <div className="stage-track__rail" aria-hidden="true">
        <span className="stage-track__progress" />
      </div>
      <ol className="stage-track__steps">
        {SHIPMENT_STAGES.map((step, index) => {
          const state = stateForStep(index);
          return (
            <li
              key={step}
              className="stage-track__step"
              data-state={state}
              aria-current={state === 'current' ? 'step' : undefined}
            >
              <span className="stage-track__node" aria-hidden="true">
                {state === 'done' ? <Check size={16} weight="bold" /> : null}
                {state === 'current' && stage === 'on_hold' ? (
                  <WarningCircle size={16} weight="bold" />
                ) : null}
              </span>
              <span className="stage-track__label" title={SHIPMENT_STATUS_LABELS[step]}>
                {SHORT_STAGE_LABELS[step]}
              </span>
            </li>
          );
        })}
      </ol>
      {mobileCarousel && (
        <div
          ref={carouselRef}
          className="stage-track__carousel"
          role="region"
          aria-label="Shipment stages"
          aria-roledescription="carousel"
          tabIndex={0}
        >
          <ol className="stage-track__cards">
            {SHIPMENT_STAGES.map((step, index) => {
              const state = stateForStep(index);
              return (
                <li
                  key={step}
                  className="stage-track__card"
                  data-stage-index={index}
                  data-state={state}
                  aria-current={state === 'current' ? 'step' : undefined}
                >
                  <span className="stage-track__card-index" aria-hidden="true">
                    Stage {index + 1} of {SHIPMENT_STAGES.length}
                  </span>
                  <strong className="stage-track__card-title">{SHORT_STAGE_LABELS[step]}</strong>
                  <span className="stage-track__card-status" data-state={state}>
                    {state === 'done' ? 'Completed' : state === 'current' ? 'Current' : 'Upcoming'}
                  </span>
                  <span className="stage-track__card-marker" data-state={state} aria-hidden="true">
                    {state === 'done' ? (
                      <Check size={20} weight="bold" />
                    ) : state === 'current' ? (
                      <span className="stage-track__card-dot" />
                    ) : (
                      index + 1
                    )}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      )}
      {(stage === 'on_hold' || updatedLabel) && (
        <p className="stage-track__caption">
          {stage === 'on_hold' ? (
            <>
              <WarningCircle size={16} aria-hidden="true" /> On hold · last recorded stage needs
              attention
            </>
          ) : (
            <>Updated {updatedLabel}</>
          )}
        </p>
      )}
    </div>
  );
}
