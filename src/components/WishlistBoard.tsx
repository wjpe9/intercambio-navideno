import { useState } from 'react';
import { Search } from 'lucide-react';
import type { ParticipantDoc } from '../types/exchange';

interface WishlistBoardProps {
  participants: ParticipantDoc[];
}

export function WishlistBoard({ participants }: WishlistBoardProps) {
  const [query, setQuery] = useState('');

  const filtered = participants.filter((p) =>
    p.name.toLocaleLowerCase('es').includes(query.trim().toLocaleLowerCase('es')),
  );

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#163A2B]">
            Mural de deseos del grupo
          </h2>
          <p className="text-xs text-[#5C635A] mt-0.5">
            El organizador activó la vista grupal para que todos puedan inspirarse.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[#5C635A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            aria-label="Buscar participante en el mural"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar nombre..."
            className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl border border-[#E6DDD0] bg-white text-sm text-[#1E241E] focus:outline-none focus:ring-2 focus:ring-[#163A2B]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((p) => (
          <div key={p.id} className="bg-white border border-[#E6DDD0] rounded-2xl p-5">
            <h3 className="font-display text-lg font-semibold text-[#163A2B] mb-2">
              {p.name}
            </h3>
            {p.publicWishes && p.publicWishes.length === 3 ? (
              <ol className="space-y-1.5 text-sm text-[#1E241E]">
                {p.publicWishes.map((wish, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="text-xs font-semibold text-[#A62626] tabular-nums pt-0.5">
                      {idx + 1}.
                    </span>
                    <span>{wish}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-xs text-[#5C635A]">
                {p.hasSubmittedWishes
                  ? 'Ya registró sus deseos (se mostrarán aquí en cuanto vuelva a actualizar).'
                  : 'Aún no registra sus 3 opciones de regalo.'}
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
