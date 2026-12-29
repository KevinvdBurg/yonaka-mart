# The night script
Indentation is structure. `#` starts a comment. Files: `n01..n14.night` (one section each) and `orders.night` (small customers).
- `who: text` a line. `_` is narration, `me` is the player. `[cond?yes:no]` inside a line picks words.
- `> who spot` enters and waits to be spoken to, `>> who spot` just appears, `< who fade` leaves, `< all`.
- `ask who: text` with `- choice {cond}` below it. `want who: text` with `hint ...`, then `+ items` (accepted) and `~ items` (a reply, keeps waiting). `oden_*` matches any oden. `= items` is something you hold up and keep: it counts as an answer, not as a sale. `+ *` accepts anything for sale in the shop. `~ *` also matches keepsakes.
- Below a `want`, after its hints: `beside mustard {cond}` (or `chopsticks`, `bag`; `beside chopsticks 2` for two) with lines below it. The player may put that thing down next to what the guest has, unasked. The lines are said then, and the story does not move. It stays possible until the guest leaves, at any of their wants. `if beside:mustard` afterwards: it could have been put down, and was not. `lay mustard`: the guest takes it themselves.
- `use spot: prompt | hint`, `go place: hint`, `prep`, `statues`, `orders n`, `end`. The hint is only ever shown in the scroll, when the player asks. The scene has to make sense without it.
- `sketch exam {cond}` as the first line under a `want` that leans on an earlier night draws that evening on the order card: the moment, never the thing. The drawings are in `ui/moments.ts`.
- `scroll ...` below a `want` (after `sketch`, before the hints): the same wish for the scroll and the order card, when what was said needs the line before it ("Next.").
- A `want` text in (brackets) is something you see, not something they say.
- `set a, b=2, c+=1, !d`, `if cond` / `else`. Conditions: `a & !b | c>=2`, `has:item`, `own:ware`, `room:x`, `prep:x`.
- `~ seeds` with `take seeds` below it: they take the keepsake, and still want what they came for. `yen back` gives back the price of what was just sold.
- `give`, `take`, `yen`, `saw id: text`, `clerk id: text` (scroll pages), `unlock room`, `fx`, `mood`, `sfx`, `weather`, `phase`, `show`, `hide`, `wait`.
`node tools/game/play-story.mjs` plays every night many times and checks for dead ends, unknown names and choices nothing reads.
