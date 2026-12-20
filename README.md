# Manga Verse — Manga Discovery & Reading Tracker

A responsive, API-driven manga discovery website built with plain HTML, CSS, and JavaScript.

## Features
- Browse popular manga from the Kitsu API.
- Search manga by title using a GET request with query parameters.
- Quick search categories and pagination (Load more).
- Open a details dialog with cover, synopsis, year, type, status, and rating.
- Save manga to a personal library.
- Organize saved titles as Want to Read, Reading, or Completed.
- Update reading status or remove titles.
- Reading list persists with `localStorage`.
- Loading, error, and empty-result states.
- Responsive layout, CSS transitions, keyframe animations, and light/dark theme toggle.

## API
Kitsu API: https://kitsu.docs.apiary.io/
Endpoint used: `https://kitsu.io/api/edge/manga`
Example query: `?filter[text]=death%20note&page[limit]=18&page[offset]=0&sort=-userCount`

Manga data and cover images are provided by Kitsu. This student project is not affiliated with Kitsu or manga publishers.

## How to run
1. Extract the project folder.
2. Open the folder in Visual Studio Code.
3. Run `index.html` using a local development server (for example, the VS Code Live Server extension), or serve the folder with any simple local HTTP server.
4. Make sure you have an internet connection so the Kitsu API and remote cover images can load.

The project uses only HTML, CSS, and vanilla JavaScript. No frontend frameworks or libraries are used.

## Team members and contributions
Add your team members' names and actual contributions here before submission.

## Notes
- The featured Death Note hero artwork is included in `assets/death-note-hero.png`.
- Reading-list data is saved in the browser's local storage on the current device/browser.
- The public API may occasionally be unavailable or rate-limited; the page displays an error message when requests fail.
