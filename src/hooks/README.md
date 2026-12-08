# hooks

React hooks used by two or more unrelated areas. Nothing else lives here.

## What is here

| File | Does |
|---|---|
| `use-infinite-scroll.ts` | Loads the next page when the end of a list is visible |
| `use-modal-open.ts` | `useModalOpen`: true while any `dialog[open]` is on the page. The mobile promo and the gift card hide behind it |
| `use-sign-in-pause.ts` | `useSignInPause`: false for a while after a sign in on this page (`signIns` from the auth context), counted only while no window is open. The gift card and the push ask wait for it |

## Rules

- A hook is `use-<name>.ts`. `architecture.test.ts` ("keep only hooks in src/hooks") rejects any other file here.
- A hook used by one feature belongs in that feature's `hooks/`.
- A server state hook is not a local hook. It is `<name>.hook.ts` in `src/services/<domain>/`.
- Read props through a ref when the effect must not restart on every render. `src/features/widgets/pet/hooks/use-base-pet-logic.ts` does this with `propsRef`.

## Tests

Hooks cannot be rendered in a test here. Move the logic into a pure `utils/` file and test that.
