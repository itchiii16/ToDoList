<br />
<div align="center">
  <a href="https://github.com/itchiii16/ToDoList">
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
    <a href="CHANGELOG.md">Version 2.2.0</a>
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
    git clone https://github.com/itchiii16/ToDoList.git
    ```
2.  **Navigate to the project folder**
3.  **Open `index.html`** in your browser.
    * *Recommended:* Use the "Live Server" extension in VS Code for the best experience.

## 📂 Project Structure

```text
ToDoList/
├── index.html          # Welcome page, the app, and the icons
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
└── README.md
```
