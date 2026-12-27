import React, { useMemo, useState } from 'react';
import {
  Clock,
  Download,
  Eye,
  FilePlus2,
  FileText,
  Heart,
  Printer,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { cn, downloadTextFile, formatShortDate, printStudyDocument } from '../lib/utils';
import type { MaterialType, StudyMaterial } from '../types';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { MarkdownLite } from '../components/ui/MarkdownLite';
import { Modal } from '../components/ui/Modal';

export function MaterialsPage() {
  const {
    db,
    currentUser,
    isBookmarked,
    toggleBookmark,
    markMaterialOpened,
    incrementMaterialDownload,
    addMaterial,
    deleteMaterial,
  } = useApp();
  const { toast } = useToast();

  const [tab, setTab] = useState<'all' | 'favorites' | 'recent' | 'personal'>('all');
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [reading, setReading] = useState<StudyMaterial | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);

  // Upload form
  const [newTitle, setNewTitle] = useState('');
  const [newSubjectId, setNewSubjectId] = useState(db.subjects[0]?.id ?? '');
  const [newUnit, setNewUnit] = useState(1);
  const [newType, setNewType] = useState<MaterialType>('Personal Note');
  const [newDesc, setNewDesc] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newFileName, setNewFileName] = useState('');

  const filtered = useMemo(() => {
    let list = [...db.materials];
    if (tab === 'favorites') {
      list = list.filter((m) => isBookmarked('material', m.id));
    } else if (tab === 'recent') {
      list = db.recentMaterialIds
        .map((id) => list.find((m) => m.id === id))
        .filter(Boolean) as StudyMaterial[];
    } else if (tab === 'personal') {
      list = list.filter((m) => m.isPersonal);
    }

    return list.filter((m) => {
      if (subjectFilter !== 'all' && m.subjectId !== subjectFilter) return false;
      if (typeFilter !== 'all' && m.type !== typeFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (!m.title.toLowerCase().includes(q) && !m.description.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [db.materials, db.recentMaterialIds, isBookmarked, search, subjectFilter, tab, typeFilter]);

  const handleOpenReader = (mat: StudyMaterial) => {
    setReading(mat);
    markMaterialOpened(mat.id);
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setNewFileName(file.name);
    if (!newTitle) setNewTitle(file.name.replace(/\.[^.]+$/, ''));
    if (file.type.startsWith('text/') || file.name.endsWith('.md') || file.name.endsWith('.txt')) {
      const reader = new FileReader();
      reader.onload = () => setNewContent(String(reader.result ?? ''));
      reader.readAsText(file);
    } else {
      setNewContent(`# ${file.name}\n\nAttached study document (**${Math.round(file.size / 1024)} KB**).\n\nAdd your key summary bullets or exam reminders here!`);
    }
  };

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) {
      toast('Please fill title and content', 'error');
      return;
    }
    addMaterial({
      title: newTitle.trim(),
      subjectId: newSubjectId,
      unitNumber: newUnit,
      type: newType,
      description: newDesc.trim() || 'Uploaded personal engineering study note.',
      contentMarkdown: newContent,
      fileName: newFileName || `${newTitle.toLowerCase().replace(/\s+/g, '-')}.md`,
      fileSizeKb: Math.max(4, Math.round(new Blob([newContent]).size / 1024)),
      isPersonal: true,
    });
    setUploadOpen(false);
    setNewTitle('');
    setNewDesc('');
    setNewContent('');
    setNewFileName('');
    toast('Note uploaded!', 'success', 'Saved persistently to your Study Materials.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Notes & Study Materials
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Read online notes, print PDF formula sheets, upload personal notes, and bookmark favorites.
          </p>
        </div>
        <button onClick={() => setUploadOpen(true)} className="btn-primary shrink-0">
          <Upload className="w-4 h-4" /> Upload Personal Note
        </button>
      </div>

      {/* Tabs + Filters */}
      <div className="card p-4 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: `All Materials (${db.materials.length})` },
            { id: 'favorites', label: 'Favorites' },
            { id: 'recent', label: `Recently Opened (${db.recentMaterialIds.length})` },
            { id: 'personal', label: 'My Uploaded Notes' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={cn(
                'px-3.5 py-1.5 rounded-xl text-xs font-semibold transition',
                tab === t.id
                  ? 'bg-brand-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes, formulas, PDFs..."
              className="input-field pl-10"
            />
          </div>
          <select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)} className="input-field">
            <option value="all">All Subjects</option>
            {db.subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.code} — {s.name}</option>
            ))}
          </select>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="input-field">
            <option value="all">All Material Types</option>
            <option value="Notes">Notes</option>
            <option value="Formula Sheet">Formula Sheet</option>
            <option value="PDF">PDF</option>
            <option value="Lab Manual">Lab Manual</option>
            <option value="Important Questions">Important Questions</option>
            <option value="Personal Note">Personal Note</option>
          </select>
        </div>
      </div>

      {/* Material Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No study materials here"
          description={tab === 'favorites' ? 'Tap the heart icon on any note to save it to Favorites.' : 'Try changing filters or upload your own personal note.'}
          action={<button onClick={() => setUploadOpen(true)} className="btn-primary"><FilePlus2 className="w-4 h-4" /> Add Personal Note</button>}
        />
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((mat) => {
            const subj = db.subjects.find((s) => s.id === mat.subjectId);
            const fav = isBookmarked('material', mat.id);
            const canDelete = mat.isPersonal && mat.ownerId === currentUser?.id;

            return (
              <div key={mat.id} className="card card-hover p-5 flex flex-col">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge tone={mat.isPersonal ? 'violet' : 'blue'}>{mat.type}</Badge>
                    <Badge tone="slate">{subj?.code ?? 'GEN'} • U{mat.unitNumber}</Badge>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        const added = toggleBookmark('material', mat.id);
                        toast(added ? 'Saved to favorites' : 'Removed from favorites', 'info');
                      }}
                      className={cn(
                        'p-1.5 rounded-lg transition',
                        fav ? 'text-rose-500 bg-rose-50 dark:bg-rose-950/40' : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                      )}
                      aria-label="Favorite material"
                    >
                      <Heart className={cn('w-4 h-4', fav && 'fill-current')} />
                    </button>
                    {canDelete && (
                      <button
                        onClick={() => {
                          deleteMaterial(mat.id);
                          toast('Note deleted', 'info');
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        aria-label="Delete personal note"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug">{mat.title}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed flex-1">
                  {mat.description}
                </p>

                <div className="flex items-center justify-between text-[11px] text-slate-500 mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <span>{mat.authorName}</span>
                  <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {formatShortDate(mat.createdAt)}</span>
                </div>

                <div className="grid grid-cols-2 gap-2 mt-3">
                  <button onClick={() => handleOpenReader(mat)} className="btn-primary py-2 text-xs">
                    <Eye className="w-3.5 h-3.5" /> Read Online
                  </button>
                  <button
                    onClick={() => {
                      incrementMaterialDownload(mat.id);
                      downloadTextFile(mat.fileName || `${mat.title.toLowerCase().replace(/\s+/g, '-')}.md`, mat.contentMarkdown);
                      toast('Download started', 'success', `${mat.fileName ?? mat.title}`);
                    }}
                    className="btn-secondary py-2 text-xs"
                  >
                    <Download className="w-3.5 h-3.5" /> Download ({mat.downloads})
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Online Reader Modal */}
      <Modal
        open={Boolean(reading)}
        onClose={() => setReading(null)}
        title={reading?.title}
        subtitle={reading ? `${reading.type} • Unit ${reading.unitNumber} • By ${reading.authorName}` : ''}
        size="lg"
      >
        {reading && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
              <button
                onClick={() => printStudyDocument(reading.title, reading.contentMarkdown)}
                className="btn-secondary py-1.5 text-xs"
              >
                <Printer className="w-3.5 h-3.5" /> Print / Save as PDF
              </button>
              <button
                onClick={() => {
                  incrementMaterialDownload(reading.id);
                  downloadTextFile(reading.fileName || `${reading.title}.md`, reading.contentMarkdown);
                  toast('Note downloaded', 'success');
                }}
                className="btn-primary py-1.5 text-xs"
              >
                <Download className="w-3.5 h-3.5" /> Download File
              </button>
            </div>
            <MarkdownLite content={reading.contentMarkdown} className="text-slate-700 dark:text-slate-200" />
          </div>
        )}
      </Modal>

      {/* Upload Personal Note Modal */}
      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload Personal Study Note"
        subtitle="Paste markdown notes or attach a text/markdown file — saved directly to your workspace."
        size="lg"
      >
        <form onSubmit={handleUploadSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Note Title</label>
              <input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} required placeholder="e.g., Dijkstra Quick Summary" className="input-field" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Material Type</label>
              <select value={newType} onChange={(e) => setNewType(e.target.value as MaterialType)} className="input-field">
                <option value="Personal Note">Personal Note</option>
                <option value="Notes">Notes</option>
                <option value="Formula Sheet">Formula Sheet</option>
                <option value="Important Questions">Important Questions</option>
                <option value="Lab Manual">Lab Manual</option>
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Subject</label>
              <select value={newSubjectId} onChange={(e) => setNewSubjectId(e.target.value)} className="input-field">
                {db.subjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.code} — {s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Unit Number</label>
              <input type="number" min={1} max={6} value={newUnit} onChange={(e) => setNewUnit(Number(e.target.value))} className="input-field" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Short Description</label>
            <input value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="What does this note cover?" className="input-field" />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Optional File Attach (.md, .txt, .pdf metadata)</label>
            <input type="file" onChange={handleFilePick} className="block w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-brand-50 file:text-brand-700 hover:file:bg-brand-100" />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Content (supports Markdown headings, bullets & code blocks)</label>
            <textarea
              rows={6}
              required
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              placeholder="# Key Formulas&#10;- Write your summary here..."
              className="input-field font-mono text-xs"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setUploadOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary"><Upload className="w-4 h-4" /> Save Note</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
