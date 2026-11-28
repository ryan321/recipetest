# Offering an app or a recipe

## From the workspace (recommended)

1. **An app:** open its **⋯** menu → **Share** → **Share with the community**. **A recipe:** Settings → Recipes → **Share…** beside it.
2. Give your name or GitHub handle and choose a licence.
3. Your browser opens this repository's "new file" page with the file's name and contents filled in. If the file is too long to be passed in the address, it is on your clipboard instead: paste it into the empty box.
4. Press **Commit changes…** and follow GitHub through opening a pull request. If you cannot write to this repository, GitHub makes a copy under your account first; that is expected.

Only the app's definition is in the file: never your settings, your data, your folders or your credentials. Read it on GitHub before you propose it all the same.

## By hand

Add one file: `apps/<name>.json` or `recipes/<name>.json`, with a name in lower case letters, digits and hyphens. Then run:

```
node scripts/check.mjs
```

It needs only Node 20 or later. The same checks run on every pull request.

## What is checked

- The file is the kind its folder says, is well formed, and is under 600 KB.
- It names an author and one of these licences: MIT, CC0-1.0, Apache-2.0, CC-BY-4.0.
- Nothing in it looks like a credential.
- An app has an id of its own (`yourname.app-name`, not `examples.…`), a name, a description and a compact view.
- An app does not ask to run commands, to send requests that change things at a website, or to use tools of a connected service that change things. Apps that need those are not accepted here.
- Websites an app contacts are plain `https` addresses.

The checks print, for each app, what it will ask of whoever adds it. That line is what a reviewer reads first.

## After it is merged

`index.json` is rebuilt automatically and your app or recipe appears in the workspace's Community list the next time someone refreshes it. To change it later, propose a change to the same file and raise the app's `version`.

## Do not

- Edit `index.json`, or anything under `scripts/` or `.github/`, in the same pull request as an app or a recipe.
- Offer something you did not write, unless its licence allows it and you say whose it is.
