import React, { useMemo, useState } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { Play } from 'lucide-react';
import { workbenchHighlight, workbenchTheme } from '../components/CodeEditorPane';
import { siapkanNaskah, type Naskah } from '../roblox/naskah';
import { NASKAH_EXAMPLES } from '../templates';

interface NaskahPanelProps {
  value: string;
  onChange: (value: string) => void;
  onApply: (naskah: Naskah) => void;
}

export function parseNaskah(text: string): { naskah: Naskah | null; errors: string[] } {
  try {
    const naskah = JSON.parse(text) as Naskah;
    const { errors } = siapkanNaskah(naskah);
    return { naskah: errors.length > 0 ? null : naskah, errors };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const pos = /position (\d+)/.exec(message);
    const line = pos ? text.slice(0, Number(pos[1])).split('\n').length : null;
    return {
      naskah: null,
      errors: [`JSON belum benar${line ? ` di sekitar baris ${line}` : ''}. Cek koma, kurung, dan tanda kutip.`],
    };
  }
}

export const NaskahPanel: React.FC<NaskahPanelProps> = ({ value, onChange, onApply }) => {
  const [errors, setErrors] = useState<string[]>([]);
  const extensions = useMemo(() => [javascript(), workbenchHighlight], []);

  const apply = () => {
    const result = parseNaskah(value);
    setErrors(result.errors);
    if (result.naskah) onApply(result.naskah);
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#0E1014]">
      <div className="flex min-h-11 shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#222630] bg-[#111317] px-3 py-1.5">
        <select
          aria-label="Muat contoh naskah"
          className="wb-input"
          value=""
          onChange={(e) => {
            const found = NASKAH_EXAMPLES.find((n) => n.label === e.target.value);
            if (found) {
              setErrors([]);
              onChange(JSON.stringify(found.data, null, 2));
            }
          }}
        >
          <option value="" disabled>
            Contoh naskah...
          </option>
          {NASKAH_EXAMPLES.map((n) => (
            <option key={n.label} value={n.label}>
              {n.label}
            </option>
          ))}
        </select>
        <button type="button" className="wb-btn wb-btn-primary" onClick={apply}>
          <Play className="h-3 w-3 fill-current" />
          Terapkan naskah
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-hidden">
        <CodeMirror theme={workbenchTheme} value={value} height="100%" className="h-full" extensions={extensions} onChange={onChange} />
      </div>
      {errors.length > 0 && (
        <ul role="alert" className="max-h-40 shrink-0 list-disc overflow-y-auto border-t border-red-500/40 bg-[#170F12] py-2.5 pr-3 pl-8 text-xs leading-relaxed text-red-200">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
    </div>
  );
};
