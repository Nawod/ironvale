/** Letters for the build and training grids, in reading order. The camera (Q, E),
 * orders (A, M, P, S), town (H) and the build tab itself (B) keep theirs. */
export const GRID_KEYS=['W','R','T','Y','U','I','O','D','F','G','J','K','L','Z','X','C','V','N'] as const;
/** The grid slot for a pressed key, or -1. Typing, dialogs and shortcuts win. */
export function gridSlot(e:Pick<KeyboardEvent,'code'|'ctrlKey'|'metaKey'|'altKey'|'repeat'|'target'>):number{
 if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||!e.code.startsWith('Key'))return -1;
 const target=e.target as {closest?:(query:string)=>unknown}|null;
 if(target?.closest?.('input,select,textarea,[contenteditable=true],[role=dialog]'))return -1;
 return (GRID_KEYS as readonly string[]).indexOf(e.code.slice(3));
}
