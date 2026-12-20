# House style

How everything on this site (and every new project demo or README) should look and sound.
The goal: it should read like one person made it by hand, not like a template.

## Colour

Warm ink and paper. One accent. No gradients, glows, neon or glass.

| Token | Hex | Use |
|---|---|---|
| bg | `#15120f` | page background (warm near-black) |
| bg-2 | `#1d1915` | cards, panels |
| raised | `#241f1a` | inputs, hover fills |
| line | `#3a3229` | borders, rules |
| ink | `#f2eadd` | main text (cream) |
| muted | `#b3a692` | secondary text |
| faint | `#857a69` | labels, captions |
| accent | `#ec6a3c` | the one accent: main buttons, italic emphasis, links on hover |
| mustard | `#e3b34c` | highlights, handwritten notes, "result" labels |
| sage | `#9fb58c` | success / "passed" states only |
| paper | `#efe5d2` | the sticky-note card, text `#2a231b` |

Charts: accent, mustard, sage, `#e07a6a` (rose), then `#8c7b65` (taupe). Never purple, cyan or blue.

## Type

- Headings: **Newsreader** (serif), weight 600. Emphasis = *italic* in the accent colour, never a gradient.
- Body: **Public Sans**.
- Code, labels, numbers in tables: **IBM Plex Mono**, lowercase, small.
- Handwritten notes (max 2 or 3 per page): **Caveat**, mustard, rotated about -2deg.
- Don't use Inter, Manrope, Syne, Space Grotesk, Poppins or JetBrains Mono for UI text.

## Shapes and motion

- Corners 2 to 4 px. No pill buttons, no 20 px rounded cards.
- Flat buttons: solid accent with dark text, or a 1 px outline. No shadows except the sticky note.
- Lists and sections separated by thin rules, like a printed page.
- No aurora blobs, grid backgrounds, particle meshes, cursor glows, typing effects, marquees,
  magnetic buttons, pulsing dots or animated borders. Movement only when the user does something.

## Words

- First person, plain and specific: "I built", "you get", not "we leverage" or "unlock".
- Headings are things a person would say out loud: "Things I've built", not "Business problems, working solutions."
- No two-part slogans ("More X. Less Y."), no "seamless", "cutting-edge", "supercharge", "elevate", "unlock", "empower".
- No emoji as icons or bullets. No ✦ sparkles. Arrows only where they point somewhere.
- Numbers only if they are real and measured; say how they were measured.

## For a new demo page

Load the fonts and `assets/house.css` after the page's own styles. It maps the common token names
(`--bg`, `--panel`, `--text`, `--accent`, `--grad` ...) to this palette. For Streamlit apps use:

```toml
[theme]
base = "dark"
primaryColor = "#ec6a3c"
backgroundColor = "#15120f"
secondaryBackgroundColor = "#241f1a"
textColor = "#f2eadd"
font = "sans serif"
```
