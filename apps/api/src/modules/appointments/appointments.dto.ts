import { z } from 'zod';

export interface AgentRatingView {
  rating: number;
  comment: string;
  reviewer: string;
  /** True for synthetic demo ratings. */
  isSample: boolean;
  createdAt: string;
}

/** Only curated, published fields are exposed in the shared directory. */
export interface AgentDirectoryEntry {
  id: string;
  userId: string;
  agencyName: string;
  location: string;
  serviceArea: string | null;
  languages: string | null;
  /** Always SIMULATED until a real ZRA source is verified. */
  licenceStatus: 'SIMULATED' | 'VERIFIED';
  licenceNotice: string;
  /** Mean of published ratings, one decimal; null when there are none. */
  ratingAverage: number | null;
  ratingCount: number;
  recentRatings: AgentRatingView[];
}

export const createAgentProfileSchema = z
  .object({
    agencyName: z.string().trim().min(1).max(200),
    location: z.string().trim().min(1).max(200),
    serviceArea: z.string().trim().max(200).optional(),
    languages: z.string().trim().max(200).optional(),
    notes: z.string().trim().max(500).optional(),
  })
  .strict();

export type CreateAgentProfileInput = z.infer<typeof createAgentProfileSchema>;

export interface AgentProfileView {
  id: string;
  agencyName: string;
  location: string;
  serviceArea: string | null;
  languages: string | null;
  notes: string | null;
  isPublished: boolean;
  licenceStatus: 'SIMULATED' | 'VERIFIED';
}

/**
 * Consent is explicit and recorded verbatim. The caller cannot choose which
 * importer is being transferred — that comes from the authenticated session.
 */
export const appointAgentSchema = z
  .object({
    caseId: z.string().uuid(),
    agentUserId: z.string().uuid(),
    consentText: z.string().trim().min(10).max(500),
  })
  .strict();

export type AppointAgentInput = z.infer<typeof appointAgentSchema>;

export interface AppointmentResult {
  agencyTenantId: string;
  /** The access token still carries the old tenant; sign in again. */
  mustReauthenticate: true;
}

/** A verified rating comes from the importer on one delivered case; no name is stored. */
export const rateAgentSchema = z
  .object({
    rating: z.number().int().min(1).max(5),
    comment: z.string().trim().max(500).default(''),
  })
  .strict();

export type RateAgentInput = z.infer<typeof rateAgentSchema>;

export interface CaseAgentRatingView {
  /** True when the importer may submit a rating now. */
  canRate: boolean;
  /** Plain-language reason when canRate is false and nothing was rated yet. */
  reason: string | null;
  agencyName: string | null;
  rating: { rating: number; comment: string; createdAt: string } | null;
}
