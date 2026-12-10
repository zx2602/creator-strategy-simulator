export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

// Explicit Phase 2 boundary; never silently simulate missing logic.
export const pending = name => ({ implemented: false, phase: 2, function: name });
