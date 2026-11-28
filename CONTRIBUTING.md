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

## Versions

Everything listed has a version: three numbers, like `1.0.0`.

- **An app's** is the `version` in its definition. **A recipe's** is `recipeVersion` on the file (1.0.0 when absent).
- To change something already listed, propose a change to the same file and **raise the version**. The checks refuse a change that does not. Raise the last number for a fix, the middle for something new, the first when people who use it will have to set something up again.
- Say what is different in `"changes"`: one sentence, shown in the workspace before anyone updates.
- An app must keep its `id`: that is how the workspace knows the new version is the same app. People who added it keep their data and settings when they update; anything new it asks for is theirs to allow.
- Nobody is updated automatically. The workspace shows that a newer version exists; each person decides.
- Earlier versions are not lost: they are this repository's history.

The checks on a change also tell the reviewer what the new version asks for that the last one did not.

## Signed apps

An app can carry a signature: proof that the holder of a key published exactly that definition. The workspace has the project's public key built in and shows a signed app as "✓ From Adaptive Workspace"; nothing else is ever shown that way.

- Only the project signs, with a key that is not in any repository. **Do not add a `signature` to your own app**: the checks refuse one made with a key they do not know, and one that does not match.
- A signature covers the app's id, its version and its whole definition, so any change needs signing again.
- Once an app is listed signed, an unsigned change to it is refused: people who have it could not tell the new version came from the same place.
- `trusted-keys.json` lists the public keys this repository's checks believe. A proposal that changes it is checked with the copy on `main`, like the scripts. The workspace does not read it: it believes only the keys built into it.
- Signed means "from them, unchanged". It does not mean harmless: a signed app still starts with nothing allowed.

## Ratings

Each listed app and recipe has an issue here labelled `rating`. A 👍 or 👎 on its first post is a rating (one per GitHub account, changeable); comments are for saying why. The counts are collected into `ratings.json` a few times a day and shown in the workspace, which also has a button that opens the right issue. Do not open rating issues by hand: one is made when something is listed.

## After it is merged

`index.json` is rebuilt automatically and your app or recipe appears in the workspace's Community list the next time someone refreshes it. To change it later, propose a change to the same file and raise the app's `version`.

## Do not

- Edit `index.json`, or anything under `scripts/` or `.github/`, in the same pull request as an app or a recipe.
- Offer something you did not write, unless its licence allows it and you say whose it is.
