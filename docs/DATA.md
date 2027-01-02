# How Inky saves your data

Everything is kept in the browser's Local Storage. There is no account or server, so tasks stay in the browser where they were added, and clearing the site's data deletes them.

## What is saved

| Key | What it holds | If it is missing |
| --- | --- | --- |
| `tasks` | The list of tasks | The list is empty |
| `activity` | The last 8 things you did, newest first | Activity is empty |
| `name` | The name from the welcome page | No name is shown |
| `theme` | `light` or `dark` | Follows the device |
| `look` | `mono`, `ube`, `ocean`, `sakura` or `latte` | Mint |

## A task

```json
{
    "id": 1798812000000,
    "text": "Finish chapter 2",
    "category": "school",
    "status": "todo",
    "due": "2027-01-04",
    "time": "15:00"
}
```

| Field | Meaning |
| --- | --- |
| `id` | The time the task was added, in milliseconds. No two tasks share one. |
| `text` | What needs to be done |
| `category` | `work`, `personal`, `school`, `ideas` or `urgent` |
| `status` | `todo`, `doing` or `done` |
| `due` | Optional. The date, as year-month-day. |
| `time` | Optional. The time on a 24-hour clock. Only saved when there is a date. |
| `doneAt` | When the task was finished, in milliseconds. Only on done tasks. |

## An activity

| Field | Meaning |
| --- | --- |
| `message` | What happened, such as `Completed "Finish chapter 2"` |
| `time` | The time shown next to it |
| `at` | When it happened, in milliseconds |

## Look at it yourself

Open Inky in a computer browser, press F12, and find **Local Storage** under **Application** (Chrome and Edge) or **Storage** (Firefox).

The code for this is under `STORAGE`, `APPEARANCE` and `CHANGING TASKS` in `js/script.js`. If you change what is saved, update this page and `privacy.html` too.
