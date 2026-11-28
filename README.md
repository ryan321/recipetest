# Shared apps and recipes for Adaptive Workspace

Apps and recipes that people have offered to others. Everything here was proposed in a pull request and read by the owner of this repository before it was merged.

- **`apps/`** holds finished apps. An app is a description of what to show and do, not code. Adding one in the workspace asks for your consent to each thing it wants, and grants nothing by itself.
- **`recipes/`** holds recipes: a description in words that the workspace's AI builder turns into an app for you, using whatever your own workspace can do.
- **`index.json`** is the list the workspace reads. It is rebuilt automatically; do not edit it.

## Using these

In the workspace: **Create App → Find an app → Community → Turn on**. The workspace then fetches `index.json` from this repository and lists what is here beside the built-in apps. Choosing one fetches that one file, checks it is exactly the file the list describes, and shows you what it asks for before anything is added.

## Offering one

The easy way is from the workspace itself: an app's **⋯ → Share → Share with the community**, or **Share…** beside a recipe under Settings → Recipes. It makes the file and opens this repository's "new file" page in your browser with it filled in; GitHub takes you through proposing it. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Versions and ratings

Everything here has a version, and a change to it must raise that version; the workspace then offers the update to people who added it, and they decide. Each app and recipe also has an issue labelled `rating`: a 👍 or 👎 there is counted and shown in the workspace. See [CONTRIBUTING.md](CONTRIBUTING.md).

## What "reviewed" means

Each file was checked automatically (well formed, no credentials left in it, nothing a shared app may not ask for) and read by a person before it was merged. That catches the obvious. It is not a guarantee: read what an app asks for when you add it, as you would with any app from someone else.

Shared apps may not: run commands on your computer, send requests that change things at a website, or use tools of a connected service that change things.
