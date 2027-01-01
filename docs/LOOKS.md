# Adding a look

Inky has six looks: Mint, Black & white, Ube, Ocean, Sakura and Latte. Each one works in light and dark mode. This example adds one called `mango`.

1. **Colours.** In `css/themes.css`, copy the two Ube blocks, light and dark. Change `ube` to `mango` in both, then change the colours.
2. **Small cat.** Near the end of the same file, copy the `.look-art` line for Ube and change its name and colours.
3. **Menu.** In `index.html`, find `lookPopover` and copy the Ube choice. Change `value`, `data-tile` and the name people see.
4. **First paint.** At the top of `index.html`, add `mango` to the list that starts with `mono|ube`. Without this, the page flashes mint when it opens.
5. **Saved choice.** In `js/script.js`, add `"mango"` to `LOOKS`. Without this, the choice goes back to Mint.
6. **Fresh files.** In `index.html`, raise the number after `?v=` on every line that has one, so browsers don't use the old files.

Then check that text is easy to read in both light and dark mode, and go through the [testing checklist](TESTING.md).
