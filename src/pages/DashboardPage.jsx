import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { configurator, proposals } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { IconArrowRight } from '../components/icons.jsx';
import { ConfigurationsTable } from './QuotesPage.jsx';
import { ProposalsTable } from './ProposalsPage.jsx';

export default function DashboardPage() {
  const { can } = useAuth();
  const seeAll = can('configurations:read_all');
  const seeProposals = can('proposals:read_own');
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const [proposalRows, setProposalRows] = useState(null);
  const [proposalError, setProposalError] = useState('');

  const load = useCallback(() => {
    setError('');
    configurator
      .list()
      .then(setRows)
      .catch((e) => setError(e.message));
  }, []);

  const loadProposals = useCallback(() => {
    setProposalError('');
    proposals
      .list()
      .then(setProposalRows)
      .catch((e) => setProposalError(e.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (seeProposals) loadProposals();
  }, [seeProposals, loadProposals]);

  return (
    <section>
      <div className="hero">
        <div>
          <h1>Configure a Lab</h1>
          <p className="muted">
            Start with your institution and requirements to create a recommended Makerspace setup.
          </p>
        </div>
        {can('configurator:use') && (
          <Link className="btn primary lg" to="/configurator">
            Configure a Lab <IconArrowRight width={16} height={16} />
          </Link>
        )}
      </div>

      <div className="dash-head">
        <span className="eyebrow">{seeAll ? 'ALL CONFIGURATIONS' : 'MY CONFIGURATIONS'}</span>
        <Link className="btn lg" to="/quotes">
          View all <IconArrowRight width={16} height={16} />
        </Link>
      </div>
      <ConfigurationsTable rows={rows?.slice(0, 5)} seeAll={seeAll} error={error} onRetry={load} />

      {seeProposals && (
        <>
          <div className="dash-head" style={{ marginTop: 32 }}>
            <span className="eyebrow">RECENT PROPOSALS</span>
            <Link className="btn lg" to="/proposals">
              View all <IconArrowRight width={16} height={16} />
            </Link>
          </div>
          <ProposalsTable
            rows={proposalRows?.slice(0, 5)}
            error={proposalError}
            onRetry={loadProposals}
          />
        </>
      )}
    </section>
  );
}