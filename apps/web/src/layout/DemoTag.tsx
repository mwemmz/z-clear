/** Small honesty tag beside the wordmark; the explanation stays behind a tap. */
export function DemoTag({ sample, label = 'Demo' }: { sample: boolean; label?: string }) {
  if (!sample) return null;
  return (
    <details className="demo-tag" data-testid="demo-tag">
      <summary aria-label="About this demo workspace">{label}</summary>
      <div className="demo-tag__panel">
        <p>
          This workspace is simulated. Case stages are recorded by your agency and messages are
          recorded without delivery.
        </p>
        <p>Nothing here files a declaration, assesses duty or contacts ZRA or ASYCUDA World.</p>
      </div>
    </details>
  );
}
