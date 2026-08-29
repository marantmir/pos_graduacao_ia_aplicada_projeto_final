import { useEffect, useState } from "react";
import { AlertTriangle, BrainCircuit, Dumbbell, Gauge, ShieldCheck, Target, UsersRound } from "lucide-react";

import { api } from "../api/client.js";
import ErrorState from "../components/ErrorState.jsx";
import LoadingState from "../components/LoadingState.jsx";
import { useTeamSelection } from "../context/TeamSelectionContext.jsx";

const GAME_STATES = [
  ["balanced", "Plano-base"],
  ["winning", "Vencendo"],
  ["drawing", "Empatando"],
  ["losing", "Perdendo"]
];

export default function CoachInsights() {
  const { selectedRef, ownTeamRef } = useTeamSelection();
  const teamRef = selectedRef || "1";
  const defaultPerspective = ownTeamRef && String(ownTeamRef) === String(teamRef) ? "own_team" : "opponent";
  const [perspective, setPerspective] = useState(defaultPerspective);
  const [gameState, setGameState] = useState("balanced");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setPerspective(defaultPerspective);
  }, [defaultPerspective, teamRef]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    api
      .coachInsights(teamRef, perspective, gameState)
      .then((response) => {
        if (!cancelled) setData(response);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [teamRef, perspective, gameState]);

  if (loading && !data) return <LoadingState />;
  if (error && !data) return <ErrorState message={error} />;
  if (!data) return null;

  return (
    <section className="page-grid">
      <div className="section-heading coach-insights-heading">
        <div>
          <p className="eyebrow">Decisão para comissão técnica</p>
          <h2>Insights do treinador · {data.team.name}</h2>
          <p>{data.executive_summary}</p>
        </div>
        <span className={`badge ${data.confidence === "Alta" ? "badge-high" : "badge-medium"}`}>
          Confiança {data.confidence}
        </span>
      </div>

      <div className="coach-controls">
        <div className="segmented-control" aria-label="Perspectiva da análise">
          <button className={perspective === "opponent" ? "active" : ""} type="button" onClick={() => setPerspective("opponent")}>
            <Target size={15} /> Enfrentar adversário
          </button>
          <button className={perspective === "own_team" ? "active" : ""} type="button" onClick={() => setPerspective("own_team")}>
            <ShieldCheck size={15} /> Diagnóstico próprio
          </button>
        </div>
        <div className="segmented-control" aria-label="Estado do jogo">
          {GAME_STATES.map(([value, label]) => (
            <button key={value} className={gameState === value ? "active" : ""} type="button" onClick={() => setGameState(value)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {loading ? <p className="inline-message">Atualizando leitura...</p> : null}
      {error ? <p className="inline-message">{error}</p> : null}

      <div className="card-grid three">
        <article className="info-panel">
          <h3><Gauge size={17} /> Estrutura provável</h3>
          <strong className="coach-big-value">{data.match_model.likely_formation}</strong>
          <p>{data.match_model.formation_probability || 0}% de aderência na amostra disponível.</p>
        </article>
        <article className="info-panel">
          <h3><BrainCircuit size={17} /> Progressão</h3>
          <strong className="coach-big-value">{data.match_model.progression_lane}</strong>
          <p>{data.match_model.offensive_model}</p>
        </article>
        <article className="info-panel">
          <h3><AlertTriangle size={17} /> Zona crítica</h3>
          <strong className="coach-big-value">{data.match_model.risk_lane}</strong>
          <p>{data.match_model.defensive_transition}</p>
        </article>
      </div>

      <section>
        <div className="section-heading">
          <div>
            <p className="eyebrow">Prioridades</p>
            <h2>O que orientar antes e durante o jogo</h2>
          </div>
        </div>
        <div className="card-grid two">
          {data.tactical_priorities.map((item) => (
            <article className="info-panel" key={item.priority}>
              <h3>{item.priority}</h3>
              <p><strong>Ação:</strong> {item.action}</p>
              <p className="source-origin"><strong>Evidência:</strong> {item.why}</p>
            </article>
          ))}
        </div>
      </section>

      <div className="two-column">
        <article>
          <h3><UsersRound size={17} /> Performance e referências</h3>
          <p>{data.performance.summary}</p>
          <ul className="check-list">
            {data.key_players.slice(0, 4).map((player) => (
              <li key={player.name}>
                <strong>{player.name}</strong> ({player.position}) — {player.why_it_matters}
              </li>
            ))}
          </ul>
          <ul className="risk-list">
            {data.performance.alerts.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </article>

        <article>
          <h3><Target size={17} /> Ajuste pelo placar</h3>
          <p>{data.in_match_adjustment.principle}</p>
          <dl className="meta-grid">
            <div><dt>Formação sugerida</dt><dd>{data.in_match_adjustment.suggested_formation}</dd></div>
            <div><dt>Motivo</dt><dd>{data.in_match_adjustment.formation_reason}</dd></div>
          </dl>
          {data.in_match_adjustment.bench_triggers.length > 0 ? (
            <ul className="check-list">
              {data.in_match_adjustment.bench_triggers.map((item) => <li key={item}>{item}</li>)}
            </ul>
          ) : null}
        </article>
      </div>

      <div className="two-column">
        <article>
          <h3><Dumbbell size={17} /> Foco de treino</h3>
          <ul className="check-list">
            {data.training_focus.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </article>
        <article>
          <h3><Target size={17} /> Bola parada</h3>
          <p>{data.set_pieces.observed_pattern}</p>
          <p><strong>Ação da comissão:</strong> {data.set_pieces.coach_action}</p>
        </article>
      </div>

      <article className="info-panel coach-evidence-panel">
        <h3>Qualidade da evidência</h3>
        <p>
          {data.evidence.players_available} jogadores · {data.evidence.formations_available} formações · {data.evidence.public_sources} fontes públicas · {data.evidence.match_video_refs + data.evidence.analysis_video_refs} referências de vídeo.
        </p>
        {data.evidence.gaps.length > 0 ? (
          <ul className="risk-list">{data.evidence.gaps.map((item) => <li key={item}>{item}</li>)}</ul>
        ) : null}
        <p className="source-origin">{data.evidence.note}</p>
      </article>
    </section>
  );
}
