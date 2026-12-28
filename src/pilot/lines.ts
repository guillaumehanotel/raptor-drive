/** The road from the garage to the relay: docs/univers/tranche-jouable.md. What is said at the relay is in src/relay/lines.ts. */
export const LINES = {
  garage_call: ['Dédé', 'Allô, c’est Dédé. J’appelle pour rien. Enfin si, cette fois j’ai un truc.'],
  garage_parcel: ['Dédé', 'Y a un bocal sur ton siège. C’est le levain du boulanger des Trois-Gouttes.'],
  garage_care: ['Dédé', 'Onze ans que je le nourris. Il s’appelle Jean-Pierre. Roule comme s’il dormait.'],
  road_directions: ['Dédé', 'Tu suis les poteaux. S’il n’y a plus de poteaux, c’est que t’es allé trop vite.'],
  road_batteries: ['Dédé', 'T’aurais pas deux piles ? Des petites. C’est pour la radio. Donc un peu pour toi.'],
  city_seen: ['Dédé', 'Tu la vois, la grande fleur ? Ma mère disait qu’on l’entendait couler d’ici.'],
  city_later: ['Dédé', 'On t’attend pas là-bas. Remarque, on t’attend nulle part. Fais comme tu veux.'],
  dede_after: ['Dédé', 'Alors, Jean-Pierre, il a fait bon voyage ? … Non, je demande. C’est tout.'],
  dede_next: ['Dédé', 'J’ai une autre adresse, si t’as le temps. Moi, j’ai le temps.'],
} as const;
export type LineId = keyof typeof LINES;
