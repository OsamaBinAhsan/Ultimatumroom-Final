export default function Bluf({ items }: { items: string[] }) {
  if (!items?.length) return null;
  return (
    <aside className="bluf" aria-label="Bottom line up front">
      <ol>{items.map((b, i) => <li key={i}>{b}</li>)}</ol>
    </aside>
  );
}
