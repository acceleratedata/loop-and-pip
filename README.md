# Loop & Pip

[Watch stories](https://loopandpip.com/) · [Episode catalog](docs/episodes.json) · [Privacy policy for parents](https://loopandpip.com/privacy/)

The island opens [the game](https://loopandpip.com/play/). The menu shows up to four of the newest stories in the chosen length, plus one upcoming countdown. When a fifth story opens, **All stories** shows eight at a time with picture filters. **For parents** lists upcoming releases and links to the channel and privacy policy.

The page uses local pictures and a self-hosted [Fredoka font](docs/art/Fredoka-OFL.txt). Only choosing a video loads the YouTube privacy-enhanced player. Closing it stops playback and returns to the same shelf. For stories with a matching island activity, an optional link shows a game picture. It opens the regular game start screen. The site never starts another episode or the game on its own.

## Add a story

1. Add a 16∶9 WebP poster to [docs/art](docs/art) at 960 × 540 pixels or larger. Choose a short filename with lowercase letters, numbers and hyphens.
2. Append an entry to [docs/episodes.json](docs/episodes.json). Use the filename without its extension for the slug. The menu sorts by release date. Optional `topics` can include `ducks`, `trucks`, `water` and `shapes`. Stories without topics still appear under All. To feature an existing island activity after a story, add the location to `places` in [library.js](docs/library.js) and its matching picture under `docs/art/places/<slug>.webp`.
3. Replace each available length’s `null` with its own quoted 11-character YouTube ID. Keep any initial dash or underscore. A missing length stays unavailable and appears as “Coming soon” in the parent schedule. It never substitutes a longer movie.
4. Run `node --test`. Preview the site with `python -m http.server 8000 --bind 127.0.0.1 --directory docs`, then visit [the local menu](http://127.0.0.1:8000/). Check both durations, the Stories button, and the direct link.
5. GitHub Pages serves `/docs` on `main`. After publishing, check the live site while signed out of YouTube. The site uses relative links so it also works under a project path.

```json
{
  "slug": "example-story",
  "title": "Example Story",
  "topics": ["ducks", "water"],
  "releaseAt": "2027-02-05T09:00:00-07:00",
  "videos": { "5": null, "10": null }
}
```

## Release times

Set `releaseAt` for both lengths to the YouTube Studio release instant. Include the UTC offset for Denver on that date (−07:00 in standard time, −06:00 in daylight time). Use `null` for an unscheduled story. The site displays Mountain time wherever a family watches. Both lengths follow the same date, but a missing upload stays unavailable. Test the releases with `node --test`.

The countdown uses the time on the catalog response when available. The page enables the link at release without a refresh. This is a menu control. The static catalog still contains video IDs. Set visibility in YouTube Studio to enforce an embargo on the videos themselves. The site does not change or query YouTube's publishing schedule.

## The game

[Play Loop & Pip](https://loopandpip.com/play/) is a finished build kept in [docs/play](docs/play). Its source is a separate project. To update it, build that project with `vite build --base=./`, replace the whole `docs/play` folder and run `node --test`. The game has no accounts, saves, analytics or outside requests.

## Publishing notes

The catalog, art and linked videos are accessible to visitors. Unlisted links can be copied and shared. The page requests that search engines skip indexing it. Keep movies, project files, credentials and private review material outside this repository. Switching an existing upload from unlisted to public keeps its ID.

Check the audience settings in YouTube Studio and the [child-directed designation](https://support.google.com/webmasters/answer/3221080) for this site's exact URL prefix. [YouTube’s embedding guidance](https://support.google.com/youtube/answer/171780) covers that step even when privacy-enhanced mode is used. Recheck the designation after a domain change.

The site has no accounts, advertising scripts, analytics, external font requests or playback history. GitHub serves the pages and YouTube handles chosen videos under their respective policies.

Keep the [parent notice](docs/privacy/index.html) reachable from the story menu with JavaScript disabled. Revisit its wording and date if the host, player, storage, tracking, forms or contact details change. Before publishing, check in a clean browser that the menu and notice load only site assets and that YouTube connects only after a story or external YouTube link is selected. Keep the custom domain in [docs/CNAME](docs/CNAME).
