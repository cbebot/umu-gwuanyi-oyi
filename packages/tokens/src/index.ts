/**
 * @uoy/tokens — the generated design token bindings.
 *
 * The source of truth is `design/tokens.json` at the repo root. Run
 * `pnpm build:tokens` after editing it; `generated.ts` and `tokens.css` are
 * written by the build and must not be edited by hand.
 *
 * Components consume SEMANTIC tokens only:
 *
 *   import { token } from '@uoy/tokens';
 *   const style = { color: token('ink-primary') };
 *
 * An invalid token name is a compile error, not a silently blank colour.
 */
export {
  token,
  SEMANTIC_TOKENS,
  COMPONENT_TOKENS,
  RESOLVED,
  type Token,
  type SemanticToken,
  type ComponentToken,
  type PrimitiveToken,
} from './generated';
