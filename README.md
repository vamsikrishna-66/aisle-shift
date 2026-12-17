# Aisle Shift

Two robots need to pass each other in a single-lane aisle. Which one should pull aside? Edit the walls, compare independent routes with a coordinated plan and replay each move in the browser.

## Run locally

From this directory, start a static server with Python 3 and open http://localhost:8080 in a modern browser.

    python3 -m http.server 8080 --bind 127.0.0.1

Run the planner tests with Node.js 20 or newer. No packages are required.

    node --test planner.test.mjs

## Try the passing bay

Press Step three times. Independent shortest routes would occupy the center together. The coordinated plan uses the side bay and finishes in six ticks. Click the bay above the center to close it and choose Plan routes. Both docks are individually reachable, but the robots cannot pass. Reset layout restores the bay.

## Planning rules

A tick lets every robot wait or move one cell horizontally or vertically. Robots can follow each other into vacated cells. Sharing a cell or crossing an edge in opposite directions is illegal. A robot can leave its dock if necessary. The objective is the earliest tick when all robots are at their own docks together.

The planner runs breadth-first search from each dock. The largest remaining individual distance is a lower bound on completion time and can decrease by at most one per tick. Joint A* uses that property to process integer priority buckets in ascending order. The independent warning follows one deterministic choice of shortest paths. Other equal-length routes may behave differently.

Edit maps.mjs to add rectangular maps with floor (.), walls (#), starts A and B, optional C and corresponding lowercase docks. The search runs in the browser and targets small layouts. Maps are capped at 100 cells and the default search budget is 50,000 expanded states. Budget exhaustion is reported separately from an impossible layout.

The tests compare all 360 distinct placements of two starts and two docks on an open 2 by 3 board against exhaustive breadth-first search.
