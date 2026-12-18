import { Article, Sentence, CodeTable as CodeTableType, AppendixNote } from '@/lib/types';
import CodeTable from './CodeTable';
import CodeText from './CodeText';

// Official sentences/clauses, tables, and Appendix A explanatory notes of one
// article. Shared by the section page and the article page so the code text is
// rendered identically.
export default function ArticleBody({
  article,
  openNotes = false,
}: {
  article: Article;
  openNotes?: boolean;
}) {
  return (
    <>
      {article.sentences && article.sentences.length > 0 && (
        <div className="space-y-3 text-sm text-slate-700 leading-relaxed">
          {article.sentences.map((sentence: Sentence) => (
            <div key={sentence.number}>
              <p>
                <span className="font-semibold text-slate-400 mr-1.5 select-none">({sentence.number})</span>
                <CodeText text={sentence.text} />
              </p>
              {sentence.clauses && sentence.clauses.length > 0 && (
                <ul className="mt-1.5 space-y-1 ml-6">
                  {sentence.clauses.map((clause: string, ci: number) => (
                    <li key={ci} className="text-slate-700"><CodeText text={clause} /></li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}

      {article.tables && article.tables.length > 0 && (
        <div className="mt-4 space-y-4">
          {article.tables.map((table: CodeTableType, i: number) => (
            <CodeTable key={table.id || i} table={table} />
          ))}
        </div>
      )}

      {article.appendixNotes && article.appendixNotes.length > 0 && (
        <details
          open={openNotes}
          className="mt-4 rounded-lg border border-amber-200/80 bg-amber-50/40 overflow-hidden"
        >
          <summary className="cursor-pointer select-none px-4 py-2.5 text-xs font-semibold text-amber-900 flex items-center justify-between hover:bg-amber-50/80 transition-colors">
            <span>
              Official Appendix A Explanatory{' '}
              {article.appendixNotes.length === 1 ? 'Note' : 'Notes'} (
              {article.appendixNotes.length})
            </span>
            <span className="text-[11px] font-normal text-amber-700/80">
              OBC Volume 2
            </span>
          </summary>
          <div className="px-4 pb-4 pt-2 border-t border-amber-200/60 space-y-4 text-sm text-slate-700 leading-relaxed">
            {article.appendixNotes.map((note: AppendixNote, ni: number) => (
              <div key={`${note.id}-${ni}`} className="space-y-2">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="font-mono text-xs font-semibold text-amber-900 bg-amber-100/80 px-1.5 py-0.5 rounded">
                    {note.id}
                  </span>
                  {note.title && (
                    <span className="font-semibold text-slate-800">{note.title}</span>
                  )}
                </div>
                {note.paragraphs.map((para: string, pi: number) => (
                  <p key={pi}>
                    <CodeText text={para} />
                  </p>
                ))}
              </div>
            ))}
          </div>
        </details>
      )}
    </>
  );
}
