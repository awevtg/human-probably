const imageGrid = document.getElementById("image-grid");
const challengeTitle = document.getElementById("challenge-title");
const statusBox = document.getElementById("challenge-status");
const robotCheckbox = document.getElementById("robot-checkbox");
const robotBox = document.getElementById("robot-box");
const robotText = document.getElementById("robot-text");
const robotLogo = document.getElementById("robot-logo");
const challengePopup = document.getElementById("challenge-popup");

const imageLibrary = {
  bicycles: Array.from({length:6}, (_,i) => `images/bicycles/bicycle${i+1}.svg`),
  buses: Array.from({length:6}, (_,i) => `images/buses/bus${i+1}.svg`),
  cats: Array.from({length:6}, (_,i) => `images/cats/cat${i+1}.svg`)
};

let currentCategory = "";
let currentTiles = [];
let verified = false;

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function setStatus(message, type = "") {
  statusBox.textContent = message;
  statusBox.className = `challenge-status ${type}`;
}

function resetRobot() {
  verified = false;
  robotCheckbox.classList.remove("verified");
  robotCheckbox.setAttribute("aria-pressed", "false");
  robotBox.classList.remove("verified");
  robotText.textContent = "I'm not a robot";
  robotLogo.textContent = "↻";
}

function makeChallenge() {
  const categories = Object.keys(imageLibrary);
  const available = categories.filter(category => category !== currentCategory);
  currentCategory = shuffle(available.length ? available : categories)[0];
  challengeTitle.textContent = currentCategory.toUpperCase();

  const targetImages = shuffle(imageLibrary[currentCategory]).slice(0, 4);
  const otherImages = categories
    .filter(category => category !== currentCategory)
    .flatMap(category => imageLibrary[category]);
  const distractors = shuffle(otherImages).slice(0, 5);

  currentTiles = shuffle([
    ...targetImages.map(src => ({src, correct:true})),
    ...distractors.map(src => ({src, correct:false}))
  ]);

  imageGrid.replaceChildren();
  currentTiles.forEach((item, index) => {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "tile";
    tile.setAttribute("aria-label", `Image ${index + 1}`);
    tile.setAttribute("aria-pressed", "false");

    const img = document.createElement("img");
    img.src = item.src;
    img.alt = "";
    img.draggable = false;

    const mark = document.createElement("span");
    mark.className = "selection-mark";
    mark.textContent = "✓";
    tile.append(img, mark);
    tile.addEventListener("click", () => {
      if (verified) return;
      const selected = tile.classList.toggle("selected");
      tile.setAttribute("aria-pressed", String(selected));
    });
    imageGrid.appendChild(tile);
  });

  setStatus("");
  resetRobot();
}

document.getElementById("refresh-btn").addEventListener("click", () => {
  window.speechSynthesis?.cancel();
  makeChallenge();
});

document.getElementById("audio-btn").addEventListener("click", () => {
  if (!("speechSynthesis" in window)) {
    setStatus("Audio playback is not supported by this browser.", "error");
    return;
  }
  window.speechSynthesis.cancel();
  const instruction = new SpeechSynthesisUtterance(
    `Select all images with ${currentCategory}.`
  );
  instruction.lang = "en-US";
  window.speechSynthesis.speak(instruction);
});

const infoBackdrop = document.getElementById("info-backdrop");
document.getElementById("info-btn").addEventListener("click", () => {
  infoBackdrop.hidden = false;
});
document.getElementById("close-info").addEventListener("click", () => {
  infoBackdrop.hidden = true;
});
infoBackdrop.addEventListener("click", event => {
  if (event.target === infoBackdrop) infoBackdrop.hidden = true;
});

document.getElementById("verify-btn").addEventListener("click", () => {
  if (verified) return;
  const tiles = [...imageGrid.querySelectorAll(".tile")];
  const allCorrect = tiles.every((tile, index) =>
    tile.classList.contains("selected") === currentTiles[index].correct
  );

  if (allCorrect) {
    verified = true;
    robotCheckbox.classList.add("verified");
    robotCheckbox.setAttribute("aria-pressed", "true");
    robotBox.classList.add("verified");
    robotText.textContent = "Human, probably.";
    robotLogo.textContent = "✓";
    setStatus("Verification complete. You passed this challenge.", "success");
  } else {
    setStatus("Not quite. Check the images and try again, or refresh for a new challenge.", "error");
  }
});

robotCheckbox.addEventListener("click", () => {
  if (verified) return;
  challengePopup.scrollIntoView({behavior:"smooth", block:"center"});
  setStatus("Select all matching images, then press VERIFY.");
});

makeChallenge();
