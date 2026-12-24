import { useEffect, useState, useRef } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useConfigurator } from './ConfiguratorContext.jsx';
import { buildFlow, validate } from './flow.js';
import PricingPanel from './PricingPanel.jsx';
import { Alert } from '../components/ui.jsx';
import Logo from '../components/Logo.jsx';
import { IconArrowLeft, IconArrowRight, IconCheck } from '../components/icons.jsx';
import { inr, pad2 } from '../lib/format.js';
import CustomerStep from './steps/CustomerStep.jsx';
import StudentsStep from './steps/StudentsStep.jsx';
import ModulesStep from './steps/ModulesStep.jsx';
import RatioStep from './steps/RatioStep.jsx';
import LabsStep from './steps/LabsStep.jsx';
import FacultyStep from './steps/FacultyStep.jsx';
import InfraStep from './steps/InfraStep.jsx';
import ReviewStep from './steps/ReviewStep.jsx';
import PricingStep from './steps/PricingStep.jsx';

const SCREENS = {
  customer: CustomerStep,
  students: StudentsStep,
  modules: ModulesStep,
  ratio: RatioStep,
  labs: LabsStep,
  faculty: FacultyStep,
  review: ReviewStep,
  pricing: PricingStep,
};

export default function Layout() {
  const { screen } = useParams();
  const navigate = useNavigate();
  const { data, state, quote, error, patch, saveDraft, open } = useConfigurator();
  const [problem, setProblem] = useState(null);
  const [askInfra, setAskInfra] = useState(false);

  const [savedState, setSavedState] = useState(null);
  const isSaved = savedState !== null && savedState === state;

  const { search } = useLocation();
  const draftParam = new URLSearchParams(search).get('draft');
  const opened = useRef(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!data || opened.current) return;
    opened.current = true;
    open(draftParam).then((saved) => {
      setReady(true);
      if (draftParam && saved?.screen)
        navigate(`/configurator/${saved.screen}?draft=${draftParam}`, { replace: true });
    });
  }, [data, open, draftParam, navigate]);

  useEffect(() => {
    setProblem(null);
    window.scrollTo(0, 0);
  }, [screen]);

  if (error)
    return (
      <div className="center-page">
        <Alert>Could not load the configurator: {error}</Alert>
      </div>
    );
  if (!data || !state || !ready)
    return <div className="center-page muted">Loading configurator…</div>;

  const flow = buildFlow(data, state);
  const idx = flow.screens.findIndex((s) => s.id === screen);
  if (idx < 0) return <Navigate to={`/configurator/${flow.screens[0].id}`} replace />;

  const current = flow.screens[idx];
  const groupIdx = flow.visible.findIndex((g) => g.id === current.group);
  const Screen = current.item ? InfraStep : SCREENS[current.id];
  const isPricing = current.id === 'pricing';
  const noPanel = isPricing || current.id === 'review'; // the Figma shows these two full-width

  const goTo = (id) => navigate(`/configurator/${id}${search}`);
  const back = () => idx > 0 && goTo(flow.screens[idx - 1].id);

  const next = () => {
    const issue = validate(current.id, state, data);
    if (issue) return setProblem(issue);
    if (current.id === 'faculty' && state.infrastructure.include === null) return setAskInfra(true);
    return goTo(flow.screens[idx + 1].id);
  };

  const chooseInfra = (include) => {
    patch((d) => {
      d.infrastructure.include = include;
    });
    setAskInfra(false);
    goTo(include ? `infra-${data.labItems[0].code}` : 'review');
  };

  const handleSaveDraft = async () => {
    const id = await saveDraft(current.id);
    if (!id) return setProblem({ message: 'Could not save the draft. Please try again.' });
    setSavedState(state);
    navigate(`/configurator/${current.id}?draft=${id}`, { replace: true });
  };

  return (
    <div className="wizard">
      <header className="wiz-top">
        <Logo />
        <div className="wiz-title">New configuration</div>
        <div className="wiz-step">
          Step {groupIdx + 1} of {flow.visible.length}
        </div>
        <div className="progress">
          <div style={{ width: `${((groupIdx + 1) / flow.visible.length) * 100}%` }} />
        </div>
        <Link className="btn" to="/quotes">
          Exit
        </Link>
      </header>

      <div className={noPanel ? 'wiz-body no-panel' : 'wiz-body'}>
        <nav className="wiz-side">
          {flow.groups.map((g) => {
            const vIdx = flow.visible.findIndex((x) => x.id === g.id);
            const active = g.id === current.group;
            const done = vIdx >= 0 && vIdx < groupIdx;
            const reachable = vIdx >= 0 && vIdx <= groupIdx;
            return (
              <div
                key={g.id}
                className={`side-group${active ? ' active' : ''}${g.skipped ? ' skipped' : ''}`}
              >
                <button
                  type="button"
                  className="side-head"
                  disabled={!reachable}
                  onClick={() => goTo(g.screens[0].id)}
                >
                  <span className="side-num mono">
                    {done ? <IconCheck width={18} height={18} /> : pad2(flow.groups.indexOf(g) + 1)}
                  </span>
                  <span className="side-label">{g.label}</span>
                  {g.skipped && <span className="side-note">Not required</span>}
                </button>
                {g.screens.length > 1 && !g.skipped && (
                  <div className="side-subs">
                    {g.screens.map((s, i) => (
                      <button
                        key={s.id}
                        type="button"
                        disabled={!reachable}
                        className={s.id === current.id ? 'sub on' : 'sub'}
                        onClick={() => goTo(s.id)}
                      >
                        <span className="mono">{String.fromCharCode(65 + i)}.</span> {s.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <main className="wiz-main">
          <div className="wiz-scroll">
            <Alert>{problem?.message}</Alert>
            <Screen item={current.item} fieldErrors={problem?.fields} goTo={goTo} />
          </div>
          <footer className="wiz-foot">
            <button type="button" className="btn lg" onClick={back} disabled={idx === 0}>
              <IconArrowLeft width={16} height={16} /> Back
            </button>
            {isPricing && <div id="foot-actions" className="foot-actions" />}
            {!isPricing && (
              <div className="foot-total">
                <span className="muted">Total </span>
                <strong>{inr(quote?.total)}</strong>
              </div>
            )}
            {!isPricing && (
              <>
                <button type="button" className="btn lg" onClick={handleSaveDraft}>
                  {isSaved ? 'Draft saved ✓' : 'Save as draft'}
                </button>
                <button type="button" className="btn primary lg" onClick={next}>
                  {current.id === 'review' ? 'Continue to pricing' : 'Continue'}{' '}
                  <IconArrowRight width={16} height={16} />
                </button>
              </>
            )}
          </footer>
        </main>

        {!noPanel && <PricingPanel quote={quote} />}
      </div>

      {askInfra && (
        <div className="modal-backdrop center" onMouseDown={() => setAskInfra(false)}>
          <div className="modal small-modal" onMouseDown={(e) => e.stopPropagation()}>
            <h2>Add infrastructure theme</h2>
            <p className="muted">
              Room dimensions, theme and furniture with a live 3D layout for each lab.
            </p>
            <div className="modal-actions">
              <button type="button" className="btn" onClick={() => chooseInfra(false)}>
                No, show review now
              </button>
              <button type="button" className="btn primary" onClick={() => chooseInfra(true)}>
                Yes, Proceed
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
