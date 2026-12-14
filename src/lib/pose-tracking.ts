// Browser-safe pure helpers for on-device pose tracking. Never send frames or landmarks anywhere.
export type RawLandmark = { x: number; y: number; z?: number; visibility?: number };
export type NamedJoint = { name: JointName; x: number; y: number; visibility: number; visible: boolean };
export type PoseFrame = { timestamp: number; width: number; height: number; joints: NamedJoint[] };
export type LifterStatus = "loading" | "empty" | "ambiguous" | "missing" | "tracking";

// MediaPipe Pose Landmarker indices and names (33-point model), limbs only.
export const JOINTS = {
  left_shoulder: 11, right_shoulder: 12, left_elbow: 13, right_elbow: 14, left_wrist: 15, right_wrist: 16,
  left_hip: 23, right_hip: 24, left_knee: 25, right_knee: 26, left_ankle: 27, right_ankle: 28,
} as const;
export type JointName = keyof typeof JOINTS;
export const JOINT_NAMES = Object.keys(JOINTS) as JointName[];
// Subset of PoseLandmarker.POSE_CONNECTIONS between the joints above.
export const SEGMENTS: [JointName, JointName][] = [
  ["left_shoulder", "right_shoulder"], ["left_shoulder", "left_elbow"], ["left_elbow", "left_wrist"],
  ["right_shoulder", "right_elbow"], ["right_elbow", "right_wrist"], ["left_shoulder", "left_hip"],
  ["right_shoulder", "right_hip"], ["left_hip", "right_hip"], ["left_hip", "left_knee"], ["left_knee", "left_ankle"],
  ["right_hip", "right_knee"], ["right_knee", "right_ankle"],
];
export const REQUIRED_JOINTS: JointName[] = ["left_shoulder", "right_shoulder", "left_hip", "right_hip"];
export const VISIBILITY_MIN = 0.5;

/** Converts normalized landmarks into named joints in the video's native pixel space. */
export function toPoseFrame(landmarks: RawLandmark[], timestamp: number, width: number, height: number): PoseFrame {
  return {
    timestamp, width, height,
    joints: JOINT_NAMES.map(name => {
      const l = landmarks[JOINTS[name]];
      const visibility = l?.visibility ?? 0;
      const inside = !!l && l.x >= 0 && l.x <= 1 && l.y >= 0 && l.y <= 1;
      return { name, x: (l?.x ?? 0) * width, y: (l?.y ?? 0) * height, visibility, visible: inside && visibility >= VISIBILITY_MIN };
    }),
  };
}

function box(frame: PoseFrame) {
  const v = frame.joints.filter(j => j.visible);
  if (!v.length) return null;
  const xs = v.map(j => j.x), ys = v.map(j => j.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  return { cx: (minX + maxX) / 2, cy: (minY + maxY) / 2, area: Math.max(1, (maxX - minX) * (maxY - minY)) };
}

/**
 * Picks one lifter. With a previously tracked lifter, keeps the clearly nearest pose;
 * otherwise picks a clearly larger (closer) pose. Similar candidates are ambiguous.
 */
export function selectLifter(frames: PoseFrame[], previous: { cx: number; cy: number } | null): { status: "empty" | "ambiguous" | "tracking"; frame?: PoseFrame; center?: { cx: number; cy: number } } {
  const scored = frames.map(f => ({ f, b: box(f) })).filter((s): s is { f: PoseFrame; b: NonNullable<ReturnType<typeof box>> } => !!s.b);
  if (!scored.length) return { status: "empty" };
  if (scored.length === 1) { const only = scored[0]!; return { status: "tracking", frame: only.f, center: only.b }; }
  if (previous) {
    const d = scored.map(s => Math.hypot(s.b.cx - previous.cx, s.b.cy - previous.cy)).map((dist, i) => ({ dist, i })).sort((a, b) => a.dist - b.dist);
    const [near, far] = [d[0]!, d[1]!];
    if (near.dist < far.dist * 0.6) { const s = scored[near.i]!; return { status: "tracking", frame: s.f, center: s.b }; }
    return { status: "ambiguous" };
  }
  const bySize = [...scored].sort((a, b) => b.b.area - a.b.area);
  if (bySize[0]!.b.area >= bySize[1]!.b.area * 1.5) return { status: "tracking", frame: bySize[0]!.f, center: bySize[0]!.b };
  return { status: "ambiguous" };
}

export function missingJoints(frame: PoseFrame, names: JointName[] = JOINT_NAMES): JointName[] {
  return names.filter(n => !frame.joints.find(j => j.name === n)?.visible);
}
export const jointLabel = (name: JointName) => name.replace("_", " ");
export function setupMessage(missing: JointName[]): string {
  if (!missing.length) return "All tracked joints are in view.";
  if (missing.length === 1) return `Bring your ${jointLabel(missing[0]!)} into frame.`;
  if (missing.length >= 6) return "Step back so your whole body is in frame.";
  return `Bring your ${missing.slice(0, -1).map(jointLabel).join(", ")} and ${jointLabel(missing.at(-1)!)} into frame.`;
}
/** Visible segments only: both ends must be visible in this frame. */
export function visibleSegments(frame: PoseFrame): [NamedJoint, NamedJoint][] {
  const by = new Map(frame.joints.map(j => [j.name, j]));
  return SEGMENTS.map(([a, b]) => [by.get(a)!, by.get(b)!] as [NamedJoint, NamedJoint]).filter(([a, b]) => a.visible && b.visible);
}
/** Strictly increasing timestamps for detectForVideo. */
export function nextTimestamp(now: number, last: number): number { return now > last ? now : last + 1; }

/** In-memory feed for the future exercise counter; holds a short window and never persists. */
export function createPoseFeed(windowMs = 10_000) {
  let frames: PoseFrame[] = [];
  const listeners = new Set<(f: PoseFrame) => void>();
  const lostListeners = new Set<() => void>();
  return {
    push(f: PoseFrame) { frames.push(f); frames = frames.filter(x => f.timestamp - x.timestamp <= windowMs); listeners.forEach(l => l(f)); },
    subscribe(l: (f: PoseFrame) => void) { listeners.add(l); return () => { listeners.delete(l); }; },
    onLost(l: () => void) { lostListeners.add(l); return () => { lostListeners.delete(l); }; },
    lost() { frames = []; lostListeners.forEach(l => l()); },
    frames: () => frames,
    clear() { frames = []; lostListeners.forEach(l => l()); },
  };
}
export type PoseFeed = ReturnType<typeof createPoseFeed>;
