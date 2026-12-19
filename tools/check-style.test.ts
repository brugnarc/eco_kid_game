import { describe, expect, it } from 'vitest';
// @ts-expect-error module .mjs sans types
import { check } from './check-style.mjs';

describe('check-style', () => {
  it('refuse couleurs et px hors de theme.css', () => {
    expect(check('src/games/x/a.css', '.a { color: #ff0000; }')).toHaveLength(1);
    expect(check('src/games/x/a.ts', "el.style.width = '12px';")).toHaveLength(1);
    expect(check('src/games/x/a.ts', "ctx.fillStyle = 'rgb(1,2,3)';")).toHaveLength(1);
    expect(check('src/ui/theme.css', ':root { --a: #fff; --b: 3px; }')).toHaveLength(0);
    expect(check('src/games/x/a.css', '.a { color: var(--coral); width: calc(var(--cs) * .5); }')).toHaveLength(0);
  });

  it('le dragon : couleurs seulement au-dessus de FIN-PALETTE', () => {
    expect(check('src/mascot/dragon.ts', "const C = { a: '#fff' };\n// FIN-PALETTE\nconst x = '3px';")).toHaveLength(0);
    expect(check('src/mascot/dragon.ts', "// FIN-PALETTE\nconst b = '#123456';")).toHaveLength(1);
  });

  it('détecte le sélecteur universel CSS * et interdit Math.random() dans les jeux', () => {
    expect(check('src/games/x/a.css', '* { color: #ff0000; width: 10px; }')).toHaveLength(2);
    expect(check('src/games/x/a.css', '/* #ff0000\n 10px */\n.ok { color: var(--coral); }')).toHaveLength(0);
    expect(check('src/games/x/a.ts', 'const x = Math.random();')).toHaveLength(1);
  });
});
