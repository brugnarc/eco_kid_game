// Carnet de voyage. Les identifiants restent stables dans l'album familial.
export const worlds = {
  ville: ['🏙️', 'La ville', '🏘️', '🏢', '🌳'],
  champs: ['🌻', 'La campagne', '🐄', '🌾', '🚜'],
  bois: ['🌲', 'La forêt', '🦌', '🍄', '🪵'],
  mont: ['🏔️', 'La montagne', '🚡', '🏕️', '🐐'],
  mer: ['🏖️', 'La plage', '⛵', '🌴', '🐚'],
  neige: ['☃️', 'La neige', '⛄', '🛷', '🚜'],
  sable: ['🐪', 'Le safari du désert', '🌵', '🐪', '🌴'],
  dino: ['🦕', 'La vallée des dinosaures', '🦕', '🥚', '🦖'],
  magie: ['🌈', 'Le pays magique', '🍭', '🏰', '🧁'],
  nuit: ['🌙', 'La ville de nuit', '🏙️', '✨', '🌃'],
  lune: ['🌎', 'Sur la Lune', '👨‍🚀', '🛰️', '🪨'],
  pirate: ['🏴‍☠️', 'L’île des pirates', '🦜', '⛵', '💰'],
} as const;
export type World = keyof typeof worlds;

// pictogramme, annonce, dernier paysage, action, accessoires, résultat
export const visits = {
  plage: ['🏖️', 'À la plage', 'mer', 'Remplis le seau de sable', ['🪣', '🐚'], '🏰'],
  zoo: ['🦁', 'Au zoo', 'bois', 'Donne à manger à la girafe', ['🌿', '🥕'], '🦒'],
  caserne: ['🚒', 'À la caserne', 'ville', 'Fais monter la grande échelle', ['🪜'], '🚒'],
  aeroport: ['✈️', 'À l’aéroport', 'ville', 'Fais décoller l’avion', ['🛫'], '✈️'],
  gare: ['🚂', 'À la gare', 'ville', 'Siffle le départ du train', ['📣'], '🚂'],
  ferme: ['🐮', 'À la ferme', 'champs', 'Donne du foin aux vaches', ['🌾'], '🐄'],
  fete: ['🎡', 'À la fête foraine', 'nuit', 'Fais tourner la grande roue', ['🎟️'], '🎡'],
  chateau: ['🏰', 'Au château', 'magie', 'Choisis une couronne pour le prince', ['👑', '🎩'], '🤴'],
  jurassique: ['🦖', 'Chez les dinosaures', 'dino', 'Touche un œuf pour le faire éclore', ['🥚', '🥚', '🥚'], '🦕'],
  anniversaire: ['🎂', 'À l’anniversaire', 'magie', 'Souffle les bougies', ['🌬️'], '🎂'],
  noel: ['🎄', 'Chez le père Noël', 'neige', 'Emballe le cadeau', ['🎀', '📦'], '🎁'],
  stade: ['⚽', 'Au stade', 'ville', 'Tire dans le but', ['⚽'], '🥅'],
  camping: ['⛺', 'Au camping', 'mont', 'Monte la tente', ['🔨'], '⛺'],
  aquarium: ['🐠', 'À l’aquarium', 'mer', 'Nourris les poissons', ['🦐', '🌿'], '🐠'],
  pizza: ['🍕', 'À la pizzeria', 'ville', 'Garnis ta pizza', ['🍅', '🧀', '🍄'], '🍕'],
  espace: ['🚀', 'À la base spatiale', 'lune', 'Fais décoller la fusée', ['🔴'], '🚀'],
  maison: ['🏡', 'À la maison', 'champs', 'Fais un câlin à papa et maman', ['❤️'], '💕'],
} as const;
export type Visit = keyof typeof visits;
export const classics = {
  coiffeur: ['✂️', 'Le coiffeur'],
  courses: ['🛒', 'Les courses'],
  licorne: ['🦄', 'Monsieur Licorne'],
} as const;
export const destinations = { ...classics, ...visits };

// dessin, annonce, peinture, fréquence du klaxon, touche spéciale
export const cars = {
  rouge: ['🚗', 'La voiture rouge', 'car', 415, '⭐'],
  course: ['🏎️', 'La voiture de course', 'blue', 560, '⚡'],
  jeep: ['🚙', 'Le quatre quatre', 'green', 235, '💦'],
  feu: ['🚒', 'Les pompiers', 'car', 435, '🚨'],
  secours: ['🚑', 'L’ambulance', 'metal', 640, '🩺'],
  police: ['🚓', 'La police', 'blue', 510, '🚨'],
  tracteur: ['🚜', 'Le tracteur', 'green', 155, '🌾'],
  bus: ['🚌', 'Le bus de l’école', 'yellow', 293, '🚏'],
  colis: ['🚚', 'La livraison', 'teal', 320, '📦'],
  pelle: ['🚧', 'La pelleteuse', 'yellow', 196, '🪨'],
  depanneuse: ['🛻', 'La dépanneuse', 'blue', 250, '🪝'],
  glace: ['🍦', 'Le marchand de glaces', 'pink', 784, '🍦'],
  monster: ['🛞', 'Le monstre à grosses roues', 'violet', 120, '💥'],
  ovni: ['🛸', 'La soucoupe volante', 'teal', 880, '✨'],
} as const;
export type Car = keyof typeof cars;
export const jobs = ['bus', 'feu', 'colis', 'depanneuse', 'tracteur', 'glace', 'secours', 'police', 'pelle'] as const;
export const riders = [
  ['🐰', 'le lapin'],
  ['🐱', 'le chat'],
  ['🦄', 'Monsieur Licorne'],
] as const;
export const flavours = [
  ['🍓', 'fraise'],
  ['🍫', 'chocolat'],
  ['🍋', 'citron'],
] as const;
export const parcels = [
  ['🔴', 'rouge'],
  ['🔵', 'bleu'],
  ['🟡', 'jaune'],
] as const;
export const paints = ['car', 'blue', 'yellow', 'green', 'violet', 'pink'] as const;
export const stickers = ['⭐', '❤️', '⚡', '🌈'] as const;
export const wheels = ['tyre', 'metal-dark', 'pink-dark'] as const;

export const traffic = {
  porte: ['🚗', 'Le porte-voitures'],
  beton: ['🌀', 'La bétonnière'],
  ballons: ['🎈', 'Le camion de ballons'],
  mariage: ['💐', 'La voiture des mariés'],
  limo: ['🎩', 'La limousine'],
  convoi: ['🏕️', 'La caravane'],
  fusee: ['🚀', 'Le camion fusée'],
  echelle: ['🪜', 'La grande échelle'],
  ami: ['🦄', 'Monsieur Licorne au volant'],
  jumeau: ['🐲', 'Le jumeau du dragon'],
  pizzaiolo: ['🍕', 'La camionnette à pizzas'],
  poste: ['✉️', 'La poste'],
  chasse: ['❄️', 'Le chasse-neige'],
  banane: ['🍌', 'Le camion de bananes'],
  plumes: ['🪶', 'Le camion à plumes'],
  taxi: ['🚕', 'Le taxi'],
  cirque: ['🎪', 'Le cirque'],
  musique: ['🎵', 'La fanfare'],
  surfer: ['🏄', 'Le surfeur'],
  patissier: ['🎂', 'Le pâtissier'],
} as const;
export type Traffic = keyof typeof traffic;
export const surprises = {
  herisson: ['🦔', 'Les hérissons traversent'],
  vache: ['🐄', 'La vache barre la route'],
  chien: ['🐕', 'Le chien court après sa balle'],
  moutons: ['🐑', 'Le troupeau de moutons'],
  noix: ['🐿️', 'L’écureuil ramasse les noisettes'],
  girafe: ['🦒', 'Coucou la girafe'],
  copain: ['🦖', 'Le dinosaure fait la course'],
  lapin: ['🐰', 'Le lapin fait du stop'],
  avion: ['🛫', 'L’avion décolle'],
  ballon: ['🎈', 'Le ballon descend'],
  helico: ['🚁', 'Un hélicoptère'],
  etoile: ['🌠', 'Une étoile filante'],
  envol: ['🚀', 'Une fusée décolle'],
  traineau: ['🎅', 'Le traîneau du père Noël'],
  martien: ['🛸', 'Les extraterrestres emportent le foin'],
  atchoum: ['🔥', 'Atchoum'],
  chapeau: ['🎩', 'Le chapeau s’envole'],
  papillon: ['🦋', 'Un papillon sur le nez'],
  lunettes: ['😎', 'Les lunettes de soleil'],
  chante: ['🎶', 'Petit dragon chante'],
  mouette: ['🐦', 'Oh, une crotte de mouette'],
  duvet: ['🪶', 'Une pluie de plumes'],
  baleine: ['🐳', 'La baleine souffle'],
  lucioles: ['✨', 'Des lucioles'],
  fantome: ['👻', 'Un petit fantôme'],
  arcenciel: ['🌈', 'Un arc-en-ciel'],
  abeilles: ['🐝', 'Des abeilles'],
  kite: ['🪁', 'Un cerf-volant'],
  tortue: ['🐢', 'La famille tortue'],
  grenouille: ['🐸', 'La grenouille bondit'],
  perroquet: ['🦜', 'Un perroquet pirate'],
  feuille: ['🍂', 'Les feuilles tourbillonnent'],
  bonhomme: ['⛄', 'Un bonhomme de neige'],
  pluie: ['🌧️', 'Une averse'],
} as const;
export type Surprise = keyof typeof surprises;
export const stops = {
  feuVert: ['🚦', 'Le feu tricolore'],
  train: ['🚂', 'Le passage à niveau'],
  plein: ['⛽', 'La station-service'],
  lavage: ['🫧', 'Le lavage'],
  pont: ['🌉', 'Le pont levant'],
  bac: ['⛴️', 'La traversée en bateau'],
  roue: ['🛞', 'La roue crevée'],
  chantier: ['🚧', 'Les travaux'],
  essuie: ['🌧️', 'Les essuie-glaces'],
  parking: ['🅿️', 'Le parking'],
} as const;
export type StopId = keyof typeof stops;
export const trains = ['🧑‍🤝‍🧑', '📦', '💨', '🐘', '🎄'] as const;
export const boats = ['⛵', '🛥️', '🚢', '🏴‍☠️'] as const;
export const crossings = { tunnel: ['🚇', 'Le tunnel'], viaduc: ['🌉', 'Le grand pont'] } as const;
export const book = { ...worlds, ...destinations, ...traffic, ...surprises, ...stops, ...crossings };
