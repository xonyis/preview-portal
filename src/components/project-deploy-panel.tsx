"use client";

import { useEffect, useEffectEvent, useState } from "react";

import { retryProjectDeploy } from "@/app/actions/projects";
import type { DeployStatus } from "@/lib/data";

type DeployPayload = {
  deployStatus: DeployStatus;
  deployError: string | null;
  logs: string;
  error?: string;
};

export function ProjectDeployPanel({
  projectId,
  initialStatus,
  initialError,
  githubOwner,
  githubRepo,
  githubBranch,
}: {
  projectId: string;
  initialStatus: DeployStatus;
  initialError: string | null;
  githubOwner: string | null;
  githubRepo: string | null;
  githubBranch: string | null;
}) {
  const [status, setStatus] = useState(initialStatus);
  const [error, setError] = useState(initialError);
  const [logs, setLogs] = useState("");
  const [busy, setBusy] = useState(false);

  const sync = useEffectEvent(async () => {
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/projects/${projectId}/deploy`, {
        credentials: "same-origin",
        cache: "no-store",
      });
      const payload = (await response.json()) as DeployPayload;
      if (!response.ok) {
        setError(payload.error ?? "Sync Dokploy impossible.");
        return;
      }
      setStatus(payload.deployStatus);
      setError(payload.deployError);
      setLogs(payload.logs || "");
    } catch {
      setError("Sync Dokploy impossible.");
    } finally {
      setBusy(false);
    }
  });

  useEffect(() => {
    void sync();
    if (status !== "deploying") {
      return;
    }
    const timer = window.setInterval(() => {
      void sync();
    }, 3000);
    return () => window.clearInterval(timer);
  }, [projectId, status]);

  const repoLabel =
    githubOwner && githubRepo
      ? `${githubOwner}/${githubRepo}${githubBranch ? `@${githubBranch}` : ""}`
      : null;

  return (
    <div className="mt-5 rounded-3xl border border-ink/15 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] text-muted uppercase">Déploiement</p>
          <p className="mt-1 text-sm font-medium">
            {status === "online" ? "En ligne" : status === "failed" ? "Échec" : "En cours…"}
          </p>
          {repoLabel ? <p className="mt-1 break-all text-xs text-muted">{repoLabel}</p> : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn" type="button" disabled={busy} onClick={() => void sync()}>
            Rafraîchir
          </button>
          {status === "failed" || status === "online" ? (
            <form action={retryProjectDeploy}>
              <input type="hidden" name="projectId" value={projectId} />
              <button className="btn btn-primary" type="submit">
                Relancer
              </button>
            </form>
          ) : null}
        </div>
      </div>

      {error ? (
        <p className="notice-error mt-4" role="alert">
          {error}
        </p>
      ) : null}

      <pre className="mt-4 max-h-56 overflow-auto rounded-2xl bg-ink px-4 py-3 text-[11px] leading-5 whitespace-pre-wrap text-lime">
        {logs.trim() || (status === "deploying" ? "Récupération des logs Dokploy…" : "Aucun log pour l’instant.")}
      </pre>
    </div>
  );
}
