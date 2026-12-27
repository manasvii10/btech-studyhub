import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, FileText, Play, Search, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { cn } from '../lib/utils';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';

export function BookmarksPage() {
  const { db, currentUser, toggleBookmark } = useApp();
  const { toast } = useToast();
  const [filter, setFilter] = useState<'all' | 'question' | 'material' | 'paper'>('all');
  const [search, setSearch] = useState('');

  const userBookmarks = useMemo(
    () =>
      db.bookmarks
        .filter((b) => currentUser && b.userId === currentUser.id)
        .filter((b) => filter === 'all' || b.itemType === filter),
    [currentUser, db.bookmarks, filter]
  );

  const enriched = useMemo(() => {
    return userBookmarks
      .map((b) => {
        if (b.itemType === 'question') {
          const q = db.questions.find((x) => x.id === b.itemId);
          return q ? { ...b, title: q.prompt, sub: `Question • Unit ${q.unitNumber} • ${q.type.toUpperCase()}`, extra: q.explanation, link: `/pyq/${q.paperId}/attempt` } : null;
        }
        if (b.itemType === 'paper') {
          const p = db.questionPapers.find((x) => x.id === b.itemId);
          return p ? { ...b, title: p.title, sub: `PYQ Paper • ${p.year} • ${p.paperType}`, extra: '', link: `/pyq/${p.id}/attempt` } : null;
        }
        const m = db.materials.find((x) => x.id === b.itemId);
        return m ? { ...b, title: m.title, sub: `Material • ${m.type} • Unit ${m.unitNumber}`, extra: m.description, link: '/materials' } : null;
      })
      .filter(Boolean)
      .filter((item) => {
        if (!search.trim()) return true;
        return item!.title.toLowerCase().includes(search.toLowerCase());
      }) as Array<{ id: string; itemType: 'question' | 'material' | 'paper'; itemId: string; title: string; sub: string; extra: string; note?: string; link: string }>;
  }, [db.materials, db.questionPapers, db.questions, search, userBookmarks]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Saved Bookmarks
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Your personal revision vault of tough PYQs, formula sheets, and exam papers.
        </p>
      </div>

      <div className="card p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'question', 'material', 'paper'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setFilter(t)}
              className={cn(
                'px-3.5 py-1.5 rounded-xl text-xs font-semibold capitalize transition',
                filter === t ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              )}
            >
              {t === 'all' ? 'All Saved' : `${t}s`}
            </button>
          ))}
        </div>
        <div className="relative sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter bookmarks..." className="input-field pl-9 py-2" />
        </div>
      </div>

      {enriched.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No bookmarks yet"
          description="Save important PYQ questions or formula sheets while studying so you can revise them before exams."
          action={<Link to="/pyq" className="btn-primary"><FileText className="w-4 h-4" /> Browse PYQs</Link>}
        />
      ) : (
        <div className="space-y-3">
          {enriched.map((item) => (
            <div key={item.id} className="card p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <Badge tone={item.itemType === 'question' ? 'violet' : item.itemType === 'paper' ? 'blue' : 'emerald'} className="capitalize">
                    {item.itemType}
                  </Badge>
                  <span className="text-xs text-slate-500">{item.sub}</span>
                </div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">{item.title}</h3>
                {item.note && (
                  <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1 rounded-lg inline-block">
                    Note: {item.note}
                  </p>
                )}
                {item.extra && <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{item.extra}</p>}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Link to={item.link} className="btn-secondary py-2 text-xs">
                  <Play className="w-3.5 h-3.5" /> Open
                </Link>
                <button
                  onClick={() => {
                    toggleBookmark(item.itemType, item.itemId);
                    toast('Removed from bookmarks', 'info');
                  }}
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                  aria-label="Remove bookmark"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
