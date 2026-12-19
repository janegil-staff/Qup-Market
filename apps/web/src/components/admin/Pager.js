// apps/web/src/components/admin/Pager.js
export default function Pager({ page, pages, onPage }) {
  if (!pages || pages <= 1) return null;
  return (
    <nav className="flex items-center justify-between border-t border-frost pt-4 text-sm" aria-label="Pages">
      <button className="btn-ghost py-2" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
      <span className="text-slate">Page {page} of {pages}</span>
      <button className="btn-ghost py-2" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button>
    </nav>
  );
}
