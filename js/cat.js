/*
 * The TDL cat. The movement itself is in css/style.css ("The cat, moving").
 * This file decides its mood and where it looks.
 */
const cats = {
    all: [],
    sleepy: false,
    happyTimer: null,
    big: null,
    inView: new Set(),

    start() {
        this.all = [...document.querySelectorAll(".cat")];
        this.big = document.querySelector(".cat-large");
        this.setMood("idle");

        // Pet the cat: click it, or reach it with Tab and press Enter.
        document.querySelectorAll(".pet").forEach((button) => button.addEventListener("click", () => this.happy()));

        // Its eye follows the mouse...
        let waiting = false;
        window.addEventListener("pointermove", (event) => {
            if (event.pointerType !== "mouse" || waiting) return;
            waiting = true;
            requestAnimationFrame(() => {
                waiting = false;
                this.lookAt(event.clientX, event.clientY);
            });
        }, { passive: true });

        // ...or the box you're typing in.
        document.addEventListener("focusin", (event) => {
            if (!event.target.matches("input[type=text], input[type=search]")) return;
            const box = event.target.getBoundingClientRect();
            this.lookAt(box.left + box.width / 2, box.top + box.height / 2);
        });

        // On the welcome page it leans in while you type, and its tail flicks with each letter.
        const form = document.querySelector(".welcome-start");
        form.addEventListener("focusin", (event) => this.big.classList.toggle("curious", event.target.matches("input[type=text]")));
        form.addEventListener("focusout", () => this.big.classList.remove("curious"));
        form.addEventListener("input", () => this.flick());

        // Don't use battery on a cat nobody can see.
        const watcher = new IntersectionObserver((entries) => {
            entries.forEach((entry) => entry.target.classList.toggle("paused", !entry.isIntersecting));
        });
        this.all.forEach((cat) => watcher.observe(cat));

        // Notice when the big cat has been scrolled away.
        const faces = new IntersectionObserver((entries) => entries.forEach((entry) => {
            if (entry.isIntersecting) this.inView.add(entry.target);
            else this.inView.delete(entry.target);
        }), { threshold: 0.6 });
        document.querySelectorAll(".pet").forEach((pet) => faces.observe(pet));
    },

    setMood(mood) {
        this.all.forEach((cat) => { cat.dataset.mood = mood; });
        // The welcome cat only sleeps until you arrive.
        if (mood === "sleep") this.big.dataset.mood = "idle";
    },

    // The welcome page opens on a sleeping cat that wakes up and waves.
    welcome() {
        clearTimeout(this.happyTimer);
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) return this.setMood("idle");
        this.big.dataset.mood = "sleep";
        this.happyTimer = setTimeout(() => {
            this.big.dataset.mood = "hello";
            this.happyTimer = setTimeout(() => { this.big.dataset.mood = "idle"; }, 1900);
        }, 1300);
    },

    flick() {
        if (this.flicking?.playState === "running" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        this.flicking = this.big.querySelector(".tail").animate(
            { transform: ["rotate(0deg)", "rotate(15deg)", "rotate(-5deg)", "rotate(0deg)"] },
            { duration: 420, easing: "ease-in-out", composite: "add" },
        );
    },

    lookAt(x, y) {
        this.all.forEach((cat) => {
            const box = cat.getBoundingClientRect();
            if (!box.width) return;
            // The eye sits about 64% across and 24% down the drawing.
            const dx = x - (box.left + box.width * 0.64);
            const dy = y - (box.top + box.height * 0.24);
            const distance = Math.hypot(dx, dy) || 1;
            const pull = Math.min(1, distance / 120);
            cat.style.setProperty("--look-x", ((dx / distance) * pull * 4.5).toFixed(2));
            cat.style.setProperty("--look-y", ((dy / distance) * pull * 1.6).toFixed(2));
        });
    },

    happy() {
        clearTimeout(this.happyTimer);
        this.setMood("idle");
        this.all.forEach((cat) => cat.getBoundingClientRect());      // so the hearts start again if it's already happy
        this.setMood("happy");

        // If nobody can see the big cat, the little one pops up instead.
        const peek = document.querySelector(".peek");
        peek.classList.toggle("show", this.inView.size === 0);
        this.happyTimer = setTimeout(() => {
            peek.classList.remove("show");
            this.setMood(this.sleepy ? "sleep" : "idle");
        }, 1900);
    },

    // When everything is done, it naps. It finishes being happy first.
    sleepWhen(allDone) {
        this.sleepy = allDone;
        const mood = this.all[0]?.dataset.mood;
        if (mood !== "happy") this.setMood(allDone ? "sleep" : "idle");
    },
};
