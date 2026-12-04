import { Article, Sentence, CodeTable as CodeTableType } from '@/lib/types';
import CodeTable from './CodeTable';
import CodeText from './CodeText';

// Official sentences/clauses and tables of one article. Shared by the section
// page and the article page so the code text is rendered identically.
export default function ArticleBody({ article }: { article: Article }) {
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
    </>
  );
}
