import { z } from 'zod';

export const postMessageSchema = z
  .object({
    body: z.string().trim().min(1).max(1000),
  })
  .strict();

export type PostMessageInput = z.infer<typeof postMessageSchema>;

/** Who wrote it, in the words the case thread shows. No names, emails or phones. */
export type MessageAuthor = 'importer' | 'agency' | 'operations';

export interface CaseMessageView {
  id: string;
  author: MessageAuthor;
  /** True when the signed-in user wrote this message. */
  mine: boolean;
  body: string;
  createdAt: string;
}

export interface CaseThreadView {
  messages: CaseMessageView[];
  /** False when nobody on the other side can see a message yet. */
  canPost: boolean;
  /** Plain-language reason when canPost is false. */
  reason: string | null;
}
