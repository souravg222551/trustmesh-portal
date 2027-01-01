// Draws the 64-bit image hash as an 8x8 pattern: filled = 1, empty = 0.
export default function Fingerprint({ hash, className = '' }: { hash: string; className?: string }) {
  const bits = BigInt('0x' + hash).toString(2).padStart(64, '0');
  return (
    <svg viewBox="0 0 8 8" role="img" aria-label="Image fingerprint" className={className} shapeRendering="crispEdges">
      <rect width="8" height="8" fill="#d3e0dc" />
      {[...bits].map((bit, i) =>
        bit === '1' ? <rect key={i} x={i % 8} y={Math.floor(i / 8)} width="1" height="1" fill="#0c5f66" /> : null
      )}
    </svg>
  );
}
