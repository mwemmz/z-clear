import { useEffect, useState } from 'react';
import { api, messageOf, type AgentDirectoryEntry } from '../api';
import { useWorkspace } from '../app/WorkspaceContext';
import { AgentDirectory } from '../AgentDirectory';
import { Button, PageHeader, StatePanel, StatusPill } from '../ui';

/** Importers appoint from this page; staff see the curated agency directory. */
export function AgentsPage() {
  const { token, user, current, handleAppointed } = useWorkspace();
  const [agents, setAgents] = useState<AgentDirectoryEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const isImporter = user?.role === 'client_viewer';

  useEffect(() => {
    if (!token || isImporter) return;
    let cancelled = false;
    void (async () => {
      try {
        const result = await api.listAgentProfiles(token);
        if (!cancelled) setAgents(result);
      } catch (cause) {
        if (!cancelled) setError(messageOf(cause));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isImporter, token]);

  if (!token || !user) return <StatePanel variant="loading" />;

  if (isImporter) {
    return (
      <section className="page" aria-label="Find an agent">
        <PageHeader
          title="Find an agent"
          description="Licence status is simulated until a verified source is connected."
          badges={[{ label: 'Simulated' }]}
        />
        {current && !current.assignedAgentId ? (
          <AgentDirectory token={token} caseId={current.id} onAppointed={handleAppointed} />
        ) : (
          <StatePanel
            variant="empty"
            title="No agent appointment is needed"
            message="An agent is already assigned, or there is no case to transfer."
            action={
              <Button variant="secondary" onClick={() => window.history.back()}>
                Go back
              </Button>
            }
          />
        )}
      </section>
    );
  }

  return (
    <section className="page" aria-label="Agencies">
      <PageHeader
        title="Agencies"
        description="Published directory fields only. No contact details or case data."
        badges={[{ label: 'Simulated' }]}
      />
      {error ? (
        <p className="alert" role="alert">
          {error}
        </p>
      ) : null}
      {agents.length === 0 ? (
        <StatePanel
          variant="empty"
          title="No published agencies"
          message="Agency owners publish their profile from their own workspace."
        />
      ) : (
        <ul className="directory-list">
          {agents.map((agent) => (
            <li key={agent.id} className="card directory-card">
              <strong>{agent.agencyName}</strong>
              <p>
                {agent.location}
                {agent.serviceArea ? ` · ${agent.serviceArea}` : ''}
              </p>
              <p className="hint">{agent.languages ?? 'Languages not recorded'}</p>
              <StatusPill tone="warning">{agent.licenceNotice}</StatusPill>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
