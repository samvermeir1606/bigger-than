# Bigger Than

Two options, one question: which one is bigger? Pick a side, and the winner grows on screen with the real numbers.

**Play:** https://samvermeir1606.github.io/bigger-than/

Play 10 questions, or keep going until you miss. Pairs get closer as you go. On a computer you can use the arrow keys and Enter. Best scores are stored in your browser.

## Run it locally

    python -m http.server 8000

Then open http://localhost:8000. There is no build step.

## Add or change data

Everything is in `js/data.js`, one line per item: `["Belgium", 11900000, "be"]`. To add a category, add a list there and an entry with the same key in `CATEGORIES` at the top of `js/game.js`.

## Sources (fetched 31 December 2026)

- Country population (2025) and surface area (2023 or 2024): [World Bank](https://data.worldbank.org/). Taiwan and most dependent territories are not in the list.
- Movies: the ten highest-grossing films of each year since 1990, plus the all-time top 50, from [Wikipedia](https://en.wikipedia.org/wiki/List_of_highest-grossing_films). Not adjusted for inflation. For some older films, later re-releases may not be counted. *Avengers: Doomsday* is left out because it is still in its first weeks.
- Flemish cities and municipalities: population on 1 January 2026 and area, from [Dutch Wikipedia](https://nl.wikipedia.org/wiki/Lijst_van_gemeenten_in_het_Vlaams_Gewest).
- Skyscrapers: a selection from [Wikipedia](https://en.wikipedia.org/wiki/List_of_tallest_buildings).

Pairs that are nearly equal are never asked. Wikipedia content is available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Flags are from [flag-icons](https://github.com/lipis/flag-icons) (MIT, see `flags/LICENSE`).
