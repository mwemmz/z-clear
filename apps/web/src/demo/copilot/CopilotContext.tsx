import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { copilotPrompt, type CopilotPromptId } from './copilotContent';

export interface CopilotMessage {
  id: number;
  author: 'copilot' | 'you';
  text: string;
  /** Set on the assistant reply so tests and chips can point at one answer. */
  promptId?: CopilotPromptId;
}

interface CopilotValue {
  open: boolean;
  messages: CopilotMessage[];
  activePromptId: CopilotPromptId | null;
  ask: (id: CopilotPromptId) => void;
  openCopilot: () => void;
  closeCopilot: () => void;
}

const CopilotContext = createContext<CopilotValue | null>(null);

/**
 * State for the demo-only case co-pilot. It intentionally exposes only three
 * preset prompts, so nothing can turn this into a general chatbot or a tax
 * calculation surface.
 */
export function CopilotProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [activePromptId, setActivePromptId] = useState<CopilotPromptId | null>(null);
  const [messages, setMessages] = useState<CopilotMessage[]>([]);
  const nextId = useRef(1);

  const ask = useCallback((id: CopilotPromptId) => {
    const prompt = copilotPrompt(id);
    const questionId = nextId.current++;
    const answerId = nextId.current++;
    setActivePromptId(id);
    setOpen(true);
    setMessages((current) => [
      ...current,
      { id: questionId, author: 'you', text: prompt.question },
      { id: answerId, author: 'copilot', text: prompt.answer, promptId: id },
    ]);
  }, []);

  const openCopilot = useCallback(() => setOpen(true), []);
  const closeCopilot = useCallback(() => setOpen(false), []);

  const value = useMemo<CopilotValue>(
    () => ({ open, messages, activePromptId, ask, openCopilot, closeCopilot }),
    [activePromptId, ask, closeCopilot, messages, open, openCopilot],
  );

  return <CopilotContext.Provider value={value}>{children}</CopilotContext.Provider>;
}

export function useCopilot(): CopilotValue {
  const value = useContext(CopilotContext);
  if (!value) throw new Error('useCopilot must be used inside CopilotProvider');
  return value;
}

/** Components shared with other screens can stay quiet outside a case file. */
export function useCopilotOptional(): CopilotValue | null {
  return useContext(CopilotContext);
}
