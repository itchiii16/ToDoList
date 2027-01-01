# How the cat works

`js/cat.js` decides Inky's mood and where she looks. The movement itself is in `css/style.css`, under "The cat, moving".

## Moods

| Mood | When |
| --- | --- |
| `idle` | Most of the time |
| `happy` | For about 2 seconds after you finish a task, add your first one from the welcome page, or pet her |
| `sleep` | When every task is done |
| `hello` | When she wakes up and waves on the welcome page |

On the welcome page she also leans in while you are in a text box, and her tail flicks as you type.

## Where she looks

Her eye follows the mouse. When you click into a text box, she looks at that box instead.

## When you can't see her

- If the big cat has been scrolled away when she gets happy, a small one pops up.
- Cats that are off the screen are paused, to save battery.
- If the device asks for less motion, the wake-up wave and the tail flick are skipped.
