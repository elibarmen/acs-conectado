<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- App data lives in a localStorage-backed store in src/lib/acs.ts (useAcs/update); all pages read/write through it so it can be swapped for a backend later.
- Age-based and mutually exclusive patient categories are derived centrally, keeping legacy saved groups compatible while every screen uses the same rules.
- Clinical-goal consultation totals are derived centrally and always exclude dental visits, which remain available as a separate indicator.
