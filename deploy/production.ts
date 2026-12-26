import type { NextRequest } from 'next/server';

export const installedPackage = true;

// Customer installations contain no workspace handlers or downloadable archives.
export function workspaceTarget(_request: NextRequest): string | null { return null; }
