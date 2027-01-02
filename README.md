<br />
<div align="center">
  <a href="https://github.com/itchiii16/inky">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="assets/logo/logo-dark.svg">
      <img src="assets/logo/logo.svg" alt="Inky logo: the dot on the i is a black cat, and the y has her tail" width="240">
    </picture>
  </a>

  <h3 align="center">Inky - Your Productivity Companion</h3>

  <p align="center">
    A to-do list with a cat on it, built with vanilla JavaScript.
  </p>

  <p align="center">
    <a href="CHANGELOG.md">Version 2.3.0</a>
  </p>
</div>

![The Inky app](docs/screenshot.png)

## 📖 About The Project

**Inky** keeps your tasks, your calendar and your progress on one page. Inky is also the cat who lies on top of the list. She breathes, blinks and watches your mouse, gets happy when you finish a task, and naps when everything is done. You can pet her too. Look at her wink: it's a **check mark**.

This project used to be called TDL.

It uses **Local Storage** to save your data, so your tasks are still there after you close the browser, with no account or server.

## ✨ Key Features

* **Due dates and times:** Tasks are grouped into Overdue, Today, Upcoming and No date.
* **Calendar:** See which days have tasks, and pick a day to view or add to it.
* **In progress cards:** Press play on a task and it becomes a coloured card until you finish or pause it.
* **Categories, filters and search:** Work, Personal, School, Ideas and Urgent, each with its own colour.
* **Edit, delete, undo:** Deleting and clearing done tasks can be undone.
* **Progress and activity:** Overall progress, progress by category, and the last eight things you did.
* **Six looks:** Mint, Black & white, Ube, Ocean, Sakura and Latte, each in light and dark. Pick one with the palette button, or leave the mode on Auto to follow your device.
* **Made for phones too:** A bottom bar switches between tasks, calendar and activity.
* **Works with a keyboard and offline:** Fonts and icons are stored in the project.

## 🛠️ Built With

* **HTML, CSS and JavaScript** - No framework and nothing to install.
* **[shadcn/ui](https://ui.shadcn.com)** - Its components (Luma style), rebuilt in plain CSS and JavaScript in `css/ui.css` and `js/ui.js` (MIT licence).
* **[Lucide](https://lucide.dev)** - All icons, placed directly in `index.html` (ISC licence).
* **San Francisco / [Inter](https://rsms.me/inter/)** - iPhones, iPads and Macs show Apple's own font. Other devices show Inter, stored in `assets/fonts` (SIL Open Font Licence).

To change the look of the whole app, edit the variables at the top of `css/ui.css`, such as `--primary-gradient` for the mint buttons and `--radius` for the corners. The background gradients and category colours are at the top of `css/style.css`. The other looks are in `css/themes.css`, with a note on how to add your own.

## 🚀 Getting Started

To run this project locally, you don't need to install anything complex. It runs directly in the browser.

### Prerequisites

* A modern web browser (Chrome, Edge, Firefox, Safari).

### Installation

1.  **Clone the repo**
    ```sh
    git clone https://github.com/itchiii16/inky.git
    ```
2.  **Navigate to the project folder**
3.  **Open `index.html`** in your browser.
    * *Recommended:* Use the "Live Server" extension in VS Code for the best experience.

## 📱 Put Inky on Your Phone

### The widget (iPhone and iPad)

![The Inky widget in small, medium and large, and in dark mode](widget/preview.png)

Tick off tasks right on your Home Screen. You need the **newest Claude app** and **iOS 26.4 or later**, because the widget runs inside Claude.

1.  **Get the widget.** Download [`widget.js`](widget/widget.js) and [`widget.json`](widget/widget.json). In the Claude app, start a chat, attach both files and ask: *"Make this my iPhone widget."*
2.  **Add it to your Home Screen.** Touch and hold an empty spot, tap **Edit**, then **Add Widget**. Choose **Claude**, then **Widgets**, pick a size and add it.
3.  **Choose Inky.** Touch and hold the new widget, tap **Edit Widget**, and choose **Inky To-Do**.
4.  **Add your tasks.** In **Edit Widget**, type them in **Text** with commas between them, like `Finish thesis, Buy cat food, Pay bills` (up to 100 characters).
5.  **Pick a color.** In **Edit Widget**, tap **Option** and choose one of the six looks.

**For the Lock Screen:** touch and hold the Lock Screen, tap **Customize**, add **Widgets** from Claude, then tap it to choose Inky.

The widget keeps its own short list. It can't show the tasks from the website, because those are saved only in your browser.

### The app icon (any phone)

Open [Inky](https://itchiii16.github.io/inky/) in your phone's browser:

* **iPhone:** In Safari, tap **Share**, then **Add to Home Screen**.
* **Android:** In Chrome, open the **⋮** menu, then tap **Add to Home screen**.

## 📂 Project Structure

```text
inky/
├── index.html          # Welcome page, the app, and the icons
├── privacy.html        # Privacy page
├── terms.html          # Terms and copyright page
├── css/
│   ├── ui.css          # Theme, font and components (buttons, cards, menus, calendar...)
│   ├── style.css       # The app's layout, category colours and the cat
│   └── themes.css      # The looks people can choose in the Appearance menu
├── js/
│   ├── cat.js          # The cat's moods and where it looks
│   ├── ui.js           # Component behaviour (select, date picker, drawer, toast...)
│   └── script.js       # Tasks, filters, search, undo and pages
├── assets/
│   ├── fonts/          # Inter and its licence
│   ├── icons/          # App icon (light and dark) and iPhone home-screen icon
│   └── logo/           # The logo: light, dark and PNG versions, plus the first logo from when the app was called TDL
├── docs/
│   └── screenshot.png  # The picture above
├── licenses/           # Lucide and shadcn/ui licences
├── widget/             # The iPhone widget
└── README.md
```

## 📄 Copyright, Privacy and Terms

© 2025-2027 Kathleen G. All rights reserved. You're welcome to read the code and to fork it to suggest changes. For anything else, please ask first. Lucide, shadcn/ui and Inter keep their own licences.

* [Privacy](https://itchiii16.github.io/inky/privacy.html): your tasks stay in your browser.
* [Terms](https://itchiii16.github.io/inky/terms.html): the simple rules for using Inky.
