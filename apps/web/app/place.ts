/**
 * Where home is.
 *
 * ONE source of truth. Every page that names the place reads from here, so the
 * kindred's home can never be misstated in one corner of the platform and
 * correctly in another.
 *
 * A note on "Oyi": it is a name in the lineage — Ugwuanyi Oyi, son of
 * Onye-ukwunna — and not a place. It was mistaken for a local government area
 * early in this build. The kindred's home is Amama, in Owere Ede-Oballa, Nsukka
 * Local Government Area, Enugu State.
 */

export const place = {
  kindred: 'Umu Gwuanyi Oyi',
  village: 'Amama',
  community: 'Owere Ede-Oballa',
  lga: 'Nsukka',
  state: 'Enugu State',
  country: 'Nigeria',
} as const;

/** "Amama · Owere Ede-Oballa · Nsukka · Enugu State" — for an eyebrow line. */
export const placeLine = [place.village, place.community, place.lga, place.state].join(' · ');

/** "Amama, Owere Ede-Oballa, Nsukka LGA, Enugu State, Nigeria" — for prose. */
export const placeAddress = `${place.village}, ${place.community}, ${place.lga} LGA, ${place.state}, ${place.country}`;

/**
 * What a mapping service can actually find.
 *
 * Ede-Oballa is a real, mapped town; Amama is a settlement within the community
 * and is not reliably pinned on public maps. So the search deliberately targets
 * the town — it will bring a traveller to within asking distance, and the last
 * directions come from the family below. Promising a pin that does not exist
 * would strand someone on a road at night.
 */
export const mapsQuery = `Ede-Oballa, ${place.lga}, ${place.state}, ${place.country}`;

export function mapsSearchUrl(): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`;
}

export function mapsDirectionsUrl(): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(mapsQuery)}`;
}

/**
 * The journey home, in stages.
 *
 * Written for a member who has never been, or who left as a child and no longer
 * remembers. Each stage names what to ask for, because in this country the last
 * mile is asked for, not searched for.
 *
 * `landmark` and `note` are left for the family to supply where they are empty.
 * Nothing here is invented — a wrong landmark is worse than none.
 */
export interface Stage {
  step: string;
  detail: string;
  supplied: boolean;
}

export const journeyHome: Stage[] = [
  {
    step: 'Reach Enugu State',
    detail:
      'By air, the nearest airport is Akanu Ibiam International Airport in Enugu. By road, Enugu is reached from Lagos, Abuja, Port Harcourt and Onitsha on the main routes.',
    supplied: true,
  },
  {
    step: 'Travel to Nsukka',
    detail:
      'Nsukka is the local government headquarters, north of Enugu city. Buses run the Enugu–Nsukka road throughout the day.',
    supplied: true,
  },
  {
    step: 'Go to Ede-Oballa',
    detail:
      'Ede-Oballa lies within Nsukka Local Government Area. This is as far as a mapping application will reliably take you.',
    supplied: true,
  },
  {
    step: 'Ask for Owere Ede-Oballa',
    detail:
      'From Ede-Oballa, ask for Owere. The family should record here the landmark to ask by — a church, a market, a school, or a junction that everyone knows.',
    supplied: false,
  },
  {
    step: 'Find Amama, and the compound',
    detail:
      'Amama is the village of Umu Gwuanyi Oyi. The family should record here which compound to ask for, and whom to ask for on arrival.',
    supplied: false,
  },
];
