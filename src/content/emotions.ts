// Les émotions (jeu E12) : un visage, un nom, une phrase qu'un enfant comprend.

export interface Emotion {
  id: string;
  emoji: string;
  name: string;
  /** « Il est content » — pour la consigne et le retour. */
  phrase: string;
}

export const EMOTIONS: Emotion[] = [
  { id: 'content', emoji: '😀', name: 'content', phrase: 'Il est content' },
  { id: 'triste', emoji: '😢', name: 'triste', phrase: 'Il est triste' },
  { id: 'colere', emoji: '😠', name: 'en colère', phrase: 'Il est en colère' },
  { id: 'peur', emoji: '😨', name: 'a peur', phrase: 'Il a peur' },
  { id: 'surpris', emoji: '😮', name: 'surpris', phrase: 'Il est surpris' },
  { id: 'fatigue', emoji: '😴', name: 'fatigué', phrase: 'Il est fatigué' },
];
