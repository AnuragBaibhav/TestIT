export default function ScoreChart({ data = [] }) {
  const bins = data;
  return (
    <div className="card">
      <h2 className="font-display text-xl uppercase">Score distribution</h2>
      <div className="h-48 flex items-end gap-3 mt-8">
        {bins.map((item, index) => {
          const height = typeof item === "number" ? item : item.count;
          return (
            <div
              key={index}
              className="flex-1 bg-sky border-2 border-ink"
              style={{ height: `${height}%` }}
            />
          );
        })}
        {!bins.length && (
          <p className="text-mid self-center">
            No score distribution data yet.
          </p>
        )}
      </div>
    </div>
  );
}
