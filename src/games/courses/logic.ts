import type { Rng } from '../../core/rng';
import { nameOf, RECIPES, source, stock, type Food, type Place, type Recipe } from '../../content/courses';

export interface Album { done: string[]; last?: string }

export function nextRecipe(album: Album, rng: Rng): Recipe {
  if (!album.done.length) return RECIPES[0];
  const fresh = RECIPES.filter(r => !album.done.includes(r.id));
  return rng.pick(fresh.length ? fresh : RECIPES.filter(r => r.id !== album.last));
}

/** Papa a déjà réuni le reste. Une vignette par unité, même lorsqu'il en faut deux. */
export function shopping(recipe: Recipe, level: number, rng: Rng): Food[] {
  if (level <= 2) {
    const foods = rng.shuffle(recipe.foods);
    const items = foods.slice(0, level + 2);
    // Éviter un trajet limité au potager quand la recette permet aussi de
    // passer au poulailler. La salade de fruits reste entièrement au verger.
    const first = source(items[0]);
    if (items.every(f => source(f) === first)) {
      const other = foods.find(f => source(f) !== first);
      if (other) items[items.length - 1] = other;
    }
    return items;
  }
  const items = recipe.foods.slice();
  if (level >= 4) items.splice(items.indexOf(recipe.pair), 0, recipe.pair);
  return items;
}

export function spokenList(recipe: Recipe, items: Food[]): string {
  const names = [...new Set(items)].map(f => items.indexOf(f) === items.lastIndexOf(f) ? nameOf(f) : recipe.two);
  const last = names.pop();
  return names.length ? `${names.join(', ')} et ${last}` : last!;
}

/** Les autres aliments du lieu restent à découvrir, même hors liste. */
export function display(place: Place, missing: Food[], level: number, rng: Rng): Food[] {
  const needed = [...new Set(missing.filter(f => source(f) === place))];
  const rest = stock(place).filter(f => !needed.includes(f));
  return rng.shuffle([...needed, ...rng.sample(rest, Math.max(0, Math.min(5, level + 3) - needed.length))]);
}
