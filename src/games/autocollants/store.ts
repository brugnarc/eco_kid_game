// Ce que le jeu garde d'une partie à l'autre (la galerie), dans la sauvegarde du socle.
// Le socle n'a pas encore de place prévue pour les données d'un jeu : on range sous un champ
// `gameData[<id du jeu>]` de la même clé versionnée (core/storage garde les champs inconnus).
// (Copie de games/coloriage/store.ts : un jeu n importe pas un autre jeu.) Besoin remonté au lot 06 : un vrai `gameData` dans SaveData.

import { load, update, type SaveData } from '../../core/storage';

type WithGameData = SaveData & { gameData?: Record<string, unknown> };

export function readGameData<T>(gameId: string, fallback: T): T {
  const v = (load() as WithGameData).gameData?.[gameId];
  return v === undefined || v === null ? fallback : (v as T);
}

export function writeGameData<T>(gameId: string, value: T): void {
  update((d) => {
    const w = d as WithGameData;
    w.gameData = { ...(w.gameData ?? {}), [gameId]: value };
  });
}
