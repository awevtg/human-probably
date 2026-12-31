// Get the elements that JavaScript will need to work with.
const robotBox = document.getElementById("robot-box");
const robotCheckbox = document.getElementById("robot-checkbox");
const robotText = document.getElementById("robot-text");

const challengePopup = document.getElementById("challenge-popup");
const challengeTitle = document.getElementById("challenge-title");
const imageGrid = document.getElementById("image-grid");
const statusBox = document.getElementById("challenge-status");

const refreshButton = document.getElementById("refresh-btn");
const audioButton = document.getElementById("audio-btn");
const infoButton = document.getElementById("info-btn");
const verifyButton = document.getElementById("verify-btn");

const infoPanel = document.getElementById("info-panel");


// The image files are kept in folders by category.
const imageLibrary = {
    bicycles: [
        "images/bicycles/bicycle1.svg",
        "images/bicycles/bicycle2.svg",
        "images/bicycles/bicycle3.svg",
        "images/bicycles/bicycle4.svg",
        "images/bicycles/bicycle5.svg",
        "images/bicycles/bicycle6.svg"
    ],
    buses: [
        "images/buses/bus1.svg",
        "images/buses/bus2.svg",
        "images/buses/bus3.svg",
        "images/buses/bus4.svg",
        "images/buses/bus5.svg",
        "images/buses/bus6.svg"
    ],
    cats: [
        "images/cats/cat1.svg",
        "images/cats/cat2.svg",
        "images/cats/cat3.svg",
        "images/cats/cat4.svg",
        "images/cats/cat5.svg",
        "images/cats/cat6.svg"
    ]
};


// Keep track of the challenge currently on screen.
let currentCategory = "";
let currentTiles = [];
let isVerified = false;
let round = 0;           // changes on refresh, so old timers are ignored
let isChecking = false;


// Return a shuffled copy of an array.
function shuffle(items) {
    const mixedItems = [...items];

    for (let i = mixedItems.length - 1; i > 0; i--) {
        const randomIndex = Math.floor(Math.random() * (i + 1));

        // Swap two items in the array.
        [mixedItems[i], mixedItems[randomIndex]] =
            [mixedItems[randomIndex], mixedItems[i]];
    }

    return mixedItems;
}


// Show a message below the image grid.
function showStatus(message, type = "") {
    statusBox.textContent = message;
    statusBox.className = `challenge-status ${type}`;
}


// Open the image panel above the checkbox.
function openChallenge() {
    if (isVerified) return;

    challengePopup.classList.add("open");
    challengePopup.setAttribute("aria-hidden", "false");

    // Build the first challenge only when the panel is opened.
    if (currentTiles.length === 0) {
        makeChallenge();
    }
}


// Hide the image panel.
function closeChallenge() {
    challengePopup.classList.remove("open");
    challengePopup.setAttribute("aria-hidden", "true");
}


// Return the checkbox to its starting appearance.
function resetCheckbox() {
    isVerified = false;

    robotCheckbox.classList.remove("verified");
    robotCheckbox.setAttribute("aria-pressed", "false");

    robotBox.classList.remove("verified");
    robotText.textContent = "I'm not a robot";
}


// Pick a category and make a new set of nine tiles.
function makeChallenge() {
    const categories = Object.keys(imageLibrary);

    // Try not to repeat the category from the previous challenge.
    const otherCategories = categories.filter(
        category => category !== currentCategory
    );
    const choices = otherCategories.length > 0 ? otherCategories : categories;

    currentCategory = shuffle(choices)[0];
    challengeTitle.textContent = currentCategory;

    // Four images are correct answers.
    const correctImages = shuffle(imageLibrary[currentCategory]).slice(0, 4);

    // The other five images come from the remaining categories.
    const otherImages = categories
        .filter(category => category !== currentCategory)
        .flatMap(category => imageLibrary[category]);
    const wrongImages = shuffle(otherImages).slice(0, 5);

    // Store whether each tile is a correct answer.
    currentTiles = shuffle([
        ...correctImages.map(src => ({ src: src, isCorrect: true })),
        ...wrongImages.map(src => ({ src: src, isCorrect: false }))
    ]);

    round++;
    isChecking = false;
    verifyButton.disabled = false;
    showTiles();
    showStatus("");
}


// Create the nine image buttons.
function showTiles() {
    imageGrid.replaceChildren();

    currentTiles.forEach((item, index) => {
        const tile = document.createElement("button");
        tile.type = "button";
        tile.className = "tile";
        tile.setAttribute("aria-label", `Image ${index + 1}`);
        tile.setAttribute("aria-pressed", "false");

        const picture = document.createElement("img");
        picture.src = item.src;
        picture.alt = "";
        picture.draggable = false;

        const selectionMark = document.createElement("span");
        selectionMark.className = "selection-mark";

        tile.append(picture, selectionMark);

        // Clicking the same tile again will deselect it.
        tile.addEventListener("click", () => {
            if (isVerified || isChecking) return;

            const selected = tile.classList.toggle("selected");
            tile.setAttribute("aria-pressed", String(selected));
            showStatus("");
        });

        imageGrid.appendChild(tile);
    });
}


// Correct when exactly the matching tiles are selected.
function checkAnswer() {
    const tiles = [...imageGrid.querySelectorAll(".tile")];
    return tiles.every((tile, index) =>
        tile.classList.contains("selected") === currentTiles[index].isCorrect);
}

// Show the completed checkbox after a correct answer.
function markAsHuman() {
    isVerified = true;
    robotCheckbox.classList.add("verified");
    robotCheckbox.setAttribute("aria-pressed", "true");
    robotBox.classList.add("verified");
    robotText.textContent = "Human, probably.";
    closeChallenge();
    robotCheckbox.focus();
}

// Show a spinner for a moment, then open the challenge.
robotCheckbox.addEventListener("click", () => {
    if (isVerified || robotCheckbox.classList.contains("loading") ||
        challengePopup.classList.contains("open")) return;

    robotCheckbox.classList.add("loading");
    setTimeout(() => {
        robotCheckbox.classList.remove("loading");
        openChallenge();
    }, 1200);
});

// The speaker button reads the question aloud.
let speech = null;

audioButton.addEventListener("click", () => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();

    speech = new SpeechSynthesisUtterance(`Select all images with ${currentCategory}.`);
    speech.lang = "en-US";

    // Some browsers stay silent if speak() follows cancel() immediately.
    setTimeout(() => window.speechSynthesis.speak(speech), 150);
});

// Refresh makes a fresh challenge in whichever mode is open.
refreshButton.addEventListener("click", () => {
    window.speechSynthesis?.cancel();
    makeChallenge();

    // Spin the icon so the refresh is easy to see.
    refreshButton.querySelector("svg").animate(
        [{ transform: "rotate(0deg)" }, { transform: "rotate(360deg)" }], 500);
});

infoButton.addEventListener("click", () => {
    infoPanel.hidden = !infoPanel.hidden;
    infoButton.setAttribute("aria-expanded", String(!infoPanel.hidden));
});

verifyButton.addEventListener("click", () => {
    if (isVerified || isChecking) return;

    isChecking = true;
    verifyButton.disabled = true;
    infoPanel.hidden = true;
    infoButton.setAttribute("aria-expanded", "false");
    showStatus("Checking...");
    const checkRound = round;

    setTimeout(() => {
        if (checkRound !== round) return;
        isChecking = false;
        verifyButton.disabled = false;

        const passed = checkAnswer();

        if (passed) {
            markAsHuman();
        } else {
            showStatus("Please try again.", "error");
        }
    }, 900);
});

// Count page loads. This is saved in this browser only.
let visits = 1;
try {
    visits = Number(localStorage.getItem("visits") || 0) + 1;
    localStorage.setItem("visits", visits);
} catch (error) {
    // Storage is blocked, so just show this visit.
}
document.getElementById("visit-count").textContent = visits;

// The blue arrow on the checkbox box starts again, even after verification.
document.getElementById("brand-refresh").addEventListener("click", () => {
    window.speechSynthesis?.cancel();
    resetCheckbox();
    makeChallenge();
});
