# Putting Inky online

Inky is live at <https://itchiii16.github.io/ToDoList/>. GitHub Pages publishes it from the `main` branch, so **every push to `main` updates the live site**, usually within a few minutes. There is nothing to build.

## Before pushing

1. Go through the [testing checklist](TESTING.md).
2. If you changed a CSS or JavaScript file, raise the number after `?v=` on every line in `index.html` that has one. Otherwise people may keep seeing the old version.

## After pushing

1. Open the **Actions** tab on GitHub and wait for the green check.
2. Open the live site and refresh it.

## If something breaks

Undo the last commit with a new one, then push:

```sh
git revert HEAD
git push
```

## If the address changes

Update the `og:url` and `og:image` lines at the top of `index.html`, so the preview still works when people share the link.
