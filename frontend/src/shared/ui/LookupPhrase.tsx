import type { MouseEvent } from 'react';
import { useGloss } from '@/shared/model';

interface LookupPhraseProps {
  sentence: string;
  glosses?: string[];
  targetGloss?: string;
  answered?: boolean;
  highlightMode?: 'brackets' | 'none';
}

export function LookupPhrase({
  sentence,
  glosses,
  targetGloss,
  answered = false,
  highlightMode = 'brackets',
}: LookupPhraseProps) {
  const { toggleGloss } = useGloss();

  const handleClick = (e: MouseEvent<HTMLButtonElement>, text: string | undefined) => {
    e.stopPropagation();
    if (text) toggleGloss(e.currentTarget, text);
  };

  if (highlightMode === 'none') {
    const nodes: React.ReactNode[] = [];
    let last = 0;
    let i = 0;
    for (const match of sentence.matchAll(/[\p{L}]+(?:'[\p{L}]+)*/gu)) {
      const idx = match.index ?? 0;
      if (idx > last) nodes.push(sentence.slice(last, idx));
      const gIdx = i++;
      const text = glosses?.[gIdx];
      nodes.push(
        text ? (
          <button
            key={`l-${gIdx}-${idx}`}
            type="button"
            className="lookup"
            aria-pressed="false"
            onClick={(e) => handleClick(e, text)}
          >
            {match[0]}
          </button>
        ) : (
          match[0]
        )
      );
      last = idx + match[0].length;
    }
    if (last < sentence.length) nodes.push(sentence.slice(last));
    return <>{nodes}</>;
  }

  const nodes: React.ReactNode[] = [];
  let last = 0;
  let i = 0;
  for (const match of sentence.matchAll(/\[([^\]]+)\]|[\p{L}]+(?:'[\p{L}]+)*/gu)) {
    const idx = match.index ?? 0;
    if (idx > last) nodes.push(sentence.slice(last, idx));
    const target = match[1];
    if (target !== undefined) {
      nodes.push(
        <mark key={`m-${idx}`}>
          {answered && targetGloss ? (
            <button
              type="button"
              className="lookup"
              aria-pressed="false"
              onClick={(e) => handleClick(e, targetGloss)}
            >
              {target}
            </button>
          ) : (
            target
          )}
        </mark>
      );
    } else {
      const gIdx = i++;
      const text = glosses?.[gIdx];
      nodes.push(
        text ? (
          <button
            key={`w-${gIdx}-${idx}`}
            type="button"
            className="lookup"
            aria-pressed="false"
            onClick={(e) => handleClick(e, text)}
          >
            {match[0]}
          </button>
        ) : (
          match[0]
        )
      );
    }
    last = idx + match[0].length;
  }
  if (last < sentence.length) nodes.push(sentence.slice(last));
  return <>{nodes}</>;
}
