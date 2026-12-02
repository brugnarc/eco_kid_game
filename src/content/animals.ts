// Les animaux. `sound` = id du cri dans public/sounds/animals/<id>.mp3 (core/sound.animal(id)).
// `name` est dit avec son article : « la vache ». `cry` est l'onomatopée dite par la voix.

export interface Animal {
  id: string;
  emoji: string;
  name: string;
  cry: string;
  /** Fichier de cri disponible ? (sinon la voix dit l'onomatopée). */
  sound?: string;
  /** Animal de la ferme (thème). */
  farm?: boolean;
}

export const ANIMALS: Animal[] = [
  { id: 'vache', emoji: '🐮', name: 'la vache', cry: 'meuh', sound: 'vache', farm: true },
  { id: 'chat', emoji: '🐱', name: 'le chat', cry: 'miaou', sound: 'chat', farm: true },
  { id: 'chien', emoji: '🐶', name: 'le chien', cry: 'ouaf ouaf', sound: 'chien', farm: true },
  { id: 'canard', emoji: '🦆', name: 'le canard', cry: 'coin coin', sound: 'canard', farm: true },
  { id: 'mouton', emoji: '🐑', name: 'le mouton', cry: 'bêêê', sound: 'mouton', farm: true },
  { id: 'cochon', emoji: '🐷', name: 'le cochon', cry: 'groin groin', sound: 'cochon', farm: true },
  { id: 'coq', emoji: '🐓', name: 'le coq', cry: 'cocorico', sound: 'coq', farm: true },
  { id: 'cheval', emoji: '🐴', name: 'le cheval', cry: 'hiiii', sound: 'cheval', farm: true },
  { id: 'poule', emoji: '🐔', name: 'la poule', cry: 'cot cot', sound: 'poule', farm: true },
  { id: 'chevre', emoji: '🐐', name: 'la chèvre', cry: 'mêêê', sound: 'chevre', farm: true },
  { id: 'lion', emoji: '🦁', name: 'le lion', cry: 'roooar', sound: 'lion' },
  { id: 'elephant', emoji: '🐘', name: "l'éléphant", cry: 'pouuuu', sound: 'elephant' },
  { id: 'singe', emoji: '🐵', name: 'le singe', cry: 'hou hou ha ha', sound: 'singe' },
  { id: 'grenouille', emoji: '🐸', name: 'la grenouille', cry: 'croâ croâ', sound: 'grenouille' },
  { id: 'oiseau', emoji: '🐦', name: "l'oiseau", cry: 'cui cui', sound: 'oiseau' },
  { id: 'hibou', emoji: '🦉', name: 'le hibou', cry: 'hou hou', sound: 'hibou' },
  { id: 'loup', emoji: '🐺', name: 'le loup', cry: 'aouuuu', sound: 'loup' },
  { id: 'abeille', emoji: '🐝', name: "l'abeille", cry: 'bzzz', sound: 'abeille' },
  { id: 'lapin', emoji: '🐰', name: 'le lapin', cry: 'hop hop' },
  { id: 'poisson', emoji: '🐟', name: 'le poisson', cry: 'blou blou' },
  { id: 'girafe', emoji: '🦒', name: 'la girafe', cry: 'mmmh' },
];

export function animalById(id: string): Animal | undefined {
  return ANIMALS.find((a) => a.id === id);
}
