import { parsePortableScene, type PortableScene } from "./sceneExchange";

export interface PortableWorkspaceHandoff {
  format: "nexis-lumen-workspace";
  version: 1;
  workspace: { label: string; scenePath: string };
  scene: PortableScene;
}

export function parseWorkspaceHandoff(raw: unknown): PortableWorkspaceHandoff {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) throw new Error("Handoff must be a JSON object");
  const value = raw as Partial<PortableWorkspaceHandoff>;
  if (value.format !== "nexis-lumen-workspace" || value.version !== 1) throw new Error("Unsupported handoff format or version");
  const workspace = value.workspace;
  if (!workspace || typeof workspace.label !== "string" || !workspace.label.trim() || workspace.label.length > 80 ||
    typeof workspace.scenePath !== "string" || !/^lumen\/[a-z0-9-]{1,80}\.nexis-lumen-scene\.json$/.test(workspace.scenePath)) {
    throw new Error("Invalid workspace label or scene path");
  }
  return {
    format: "nexis-lumen-workspace", version: 1,
    workspace: { label: workspace.label.trim(), scenePath: workspace.scenePath },
    scene: parsePortableScene(value.scene),
  };
}
