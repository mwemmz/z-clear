/**
 * Synthetic published agency directory for the demo (used by seed-review-demo).
 *
 * Every agency, person, e-mail and rating here is invented. E-mails use the
 * reserved `.example` domain and ratings are flagged `is_sample` so the UI labels
 * them as samples. Licence status stays SIMULATED: nothing here claims ZRA
 * registration, and no duty, tax or fee figure appears anywhere.
 */
import type { SeedQueryClient } from './seed-review-demo';

export interface SampleRating {
  rating: number;
  comment: string;
  reviewer: string;
  /** Days before seeding, so ordering is stable and recent ratings come first. */
  daysAgo: number;
}

export interface SampleAgency {
  key: string;
  agencyName: string;
  location: string;
  serviceArea: string;
  languages: string;
  notes: string;
  email: string;
  ratings: readonly SampleRating[];
}

export const SAMPLE_AGENCIES: readonly SampleAgency[] = [
  {
    key: 'copperbelt',
    agencyName: 'Copperbelt Clearing',
    location: 'Ndola',
    serviceArea: 'Copperbelt, Kasumbalesa border',
    languages: 'English, Bemba',
    notes: 'Mining inputs and heavy equipment.',
    email: 'desk@copperbelt-clearing.example',
    ratings: [
      {
        rating: 5,
        comment: 'Kept us posted at every stage and answered the same day.',
        reviewer: 'Importer (sample)',
        daysAgo: 6,
      },
      {
        rating: 4,
        comment: 'Clear document checklist up front. Saved us a second trip.',
        reviewer: 'Importer (sample)',
        daysAgo: 21,
      },
      {
        rating: 5,
        comment: 'Handled a tricky consignment calmly.',
        reviewer: 'Importer (sample)',
        daysAgo: 40,
      },
    ],
  },
  {
    key: 'nakonde',
    agencyName: 'Nakonde Gateway Clearing',
    location: 'Nakonde',
    serviceArea: 'Nakonde / Tunduma border',
    languages: 'English, Bemba, Swahili',
    notes: 'Northern corridor loads from Dar es Salaam.',
    email: 'desk@nakonde-gateway.example',
    ratings: [
      {
        rating: 4,
        comment: 'Quick on the border side, updates were short and useful.',
        reviewer: 'Importer (sample)',
        daysAgo: 4,
      },
      {
        rating: 5,
        comment: 'Knew the corridor well and flagged a missing paper early.',
        reviewer: 'Importer (sample)',
        daysAgo: 18,
      },
    ],
  },
  {
    key: 'chirundu',
    agencyName: 'Chirundu Border Agents',
    location: 'Chirundu',
    serviceArea: 'Chirundu, Lusaka',
    languages: 'English, Nyanja',
    notes: 'Southern corridor consignments via Harare and Durban.',
    email: 'desk@chirundu-agents.example',
    ratings: [
      {
        rating: 4,
        comment: 'Good communication. Pricing was explained before we started.',
        reviewer: 'Importer (sample)',
        daysAgo: 9,
      },
      {
        rating: 3,
        comment: 'Reliable, though replies were slower at month end.',
        reviewer: 'Importer (sample)',
        daysAgo: 33,
      },
    ],
  },
  {
    key: 'livingstone',
    agencyName: 'Livingstone Freight Desk',
    location: 'Livingstone',
    serviceArea: 'Victoria Falls, Kazungula',
    languages: 'English, Tonga',
    notes: 'Cross-border retail and agricultural goods.',
    email: 'desk@livingstone-freight.example',
    ratings: [
      {
        rating: 5,
        comment: 'Friendly and thorough. Walked us through each stage.',
        reviewer: 'Importer (sample)',
        daysAgo: 12,
      },
    ],
  },
  {
    key: 'lusaka',
    agencyName: 'Lusaka ICD Brokers',
    location: 'Lusaka',
    serviceArea: 'Lusaka ICD, Chilanga',
    languages: 'English, Nyanja, Bemba',
    notes: 'Inland container depot clearance and delivery.',
    email: 'desk@lusaka-icd-brokers.example',
    ratings: [
      {
        rating: 5,
        comment: 'Container released and delivered without surprises.',
        reviewer: 'Importer (sample)',
        daysAgo: 3,
      },
      {
        rating: 4,
        comment: 'Organised, and the case file was always up to date.',
        reviewer: 'Importer (sample)',
        daysAgo: 15,
      },
      {
        rating: 4,
        comment: 'Helpful with the supporting documents.',
        reviewer: 'Importer (sample)',
        daysAgo: 37,
      },
    ],
  },
  {
    key: 'kasumbalesa',
    agencyName: 'Kasumbalesa Trade Services',
    location: 'Kasumbalesa',
    serviceArea: 'Kasumbalesa, Copperbelt',
    languages: 'English, Bemba, French',
    notes: 'Mixed trucks from the DRC side.',
    email: 'desk@kasumbalesa-trade.example',
    ratings: [],
  },
];

/** Deterministic UUIDs: a four-digit tag plus an eight-digit counter. */
export function sampleId(tag: string, index: number, sub = 0): string {
  const n = (index * 100 + sub).toString(16).padStart(8, '0');
  return `01920000-0000-7000-8000-${tag}${n}`;
}

/** Idempotent: safe to run on every hosted seed version bump. */
export async function seedAgencyDirectory(
  db: SeedQueryClient,
  passwordHash: string,
): Promise<number> {
  let ratingTotal = 0;
  for (const [index, agency] of SAMPLE_AGENCIES.entries()) {
    const tenantId = sampleId('e001', index);
    const userId = sampleId('e002', index);
    const profileId = sampleId('e003', index);
    await db.query(`select set_config('app.tenant_id', $1, true)`, [tenantId]);
    await db.query(
      `insert into tenants (id, name) values ($1, $2)
       on conflict (id) do update set name = excluded.name, is_active = true`,
      [tenantId, agency.agencyName],
    );
    await db.query(
      `insert into users (id, tenant_id, email, password_hash, role, is_active)
       values ($1, $2, $3, $4, 'agent_staff', true)
       on conflict (id) do update set email = excluded.email, is_active = true`,
      [userId, tenantId, agency.email, passwordHash],
    );
    await db.query(
      `insert into agent_profiles (id, tenant_id, user_id, agency_name, location, service_area,
         languages, notes, licence_status, is_published)
       values ($1, $2, $3, $4, $5, $6, $7, $8, 'SIMULATED', true)
       on conflict (id) do update set agency_name = excluded.agency_name,
         location = excluded.location, service_area = excluded.service_area,
         languages = excluded.languages, notes = excluded.notes, is_published = true,
         updated_at = now()`,
      [
        profileId,
        tenantId,
        userId,
        agency.agencyName,
        agency.location,
        agency.serviceArea,
        agency.languages,
        agency.notes,
      ],
    );
    for (const [ratingIndex, item] of agency.ratings.entries()) {
      await db.query(
        `insert into agent_ratings (id, tenant_id, agent_profile_id, rating, comment,
           reviewer_label, is_sample, created_at)
         values ($1, $2, $3, $4, $5, $6, true, now() - ($7 || ' days')::interval)
         on conflict (id) do update set rating = excluded.rating, comment = excluded.comment,
           reviewer_label = excluded.reviewer_label`,
        [
          sampleId('e004', index, ratingIndex),
          tenantId,
          profileId,
          item.rating,
          item.comment,
          item.reviewer,
          String(item.daysAgo),
        ],
      );
      ratingTotal += 1;
    }
  }
  return ratingTotal;
}
