# Adding a category

Inky has five categories: Work, Personal, School, Ideas and Urgent. This example adds one called `health`.

1. **Name and icon.** In `js/script.js`, add `"health"` to `CATEGORIES` and give it an icon in `CATEGORY_ICONS`.
2. **Icon drawing.** If the icon is not in `index.html` yet, copy it from [Lucide](https://lucide.dev) and add it next to the others. Its `id` is `i-` and then the icon's name.
3. **Choices.** In `index.html`, add it to the three lists that have `<option value="ideas">`, and to the buttons in the task form that have `name="category"`.
4. **Colours.** At the top of `css/style.css`, copy the lines for `--ideas` and rename them. Do the same for the line that starts with `[data-category="ideas"]`.
5. **Other looks.** In `css/themes.css`, add the colours to any look that needs its own, such as Black & white.
6. **Fresh files.** In `index.html`, raise the number after `?v=` on every line that has one.

Urgent is special: urgent tasks come first within a day, and the heading counts them. That code is in `js/script.js`.

Before removing or renaming a category, remember that people may already have tasks saved with it. Those tasks stay, but lose their icon.
