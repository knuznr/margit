const $ = (selector) => document.querySelector(selector);
const posts = $("#posts");
const input = $("textarea");
const comments = [
  [
    "Mina",
    "Can I move a post to a new URL without losing the comments?",
    "2h ago",
    4,
    "#ffc99f",
  ],
  [
    "Kai",
    "Yes! Keep the same postId and the thread follows you.",
    "1h ago",
    2,
    "#c6b4ff",
  ],
];

function addComment([name, text, time, likes, color], first = false) {
  const article = document.createElement("article");
  article.innerHTML =
    '<span class="avatar"></span><div><div class="meta"><b></b><span></span></div><p></p><button class="like" aria-pressed="false"></button></div>';
  const avatar = article.querySelector(".avatar");
  avatar.textContent = name[0];
  avatar.style.background = color;
  article.querySelector("b").textContent = name;
  article.querySelector(".meta span").textContent = time;
  article.querySelector("p").textContent = text;
  const like = article.querySelector("button");
  like.setAttribute("aria-label", "Like comment by " + name);
  like.textContent = "♡ " + likes;
  like.onclick = () => {
    const active = like.ariaPressed !== "true";
    like.ariaPressed = String(active);
    like.textContent = active ? "♥ " + (likes + 1) : "♡ " + likes;
  };
  if (first) posts.prepend(article);
  else posts.append(article);
  $("#count").textContent = posts.childElementCount + " comments";
}
comments.forEach((comment) => addComment(comment));
input.oninput = () => {
  $("#submit").disabled = !input.value.trim();
};
$("form").onsubmit = (event) => {
  event.preventDefault();
  if (!input.value.trim()) return;
  addComment(["You", input.value.trim(), "Just now", 0, "#8ee5c8"], true);
  input.value = "";
  input.oninput();
  input.focus();
};

function showCode(active) {
  $("#preview").ariaPressed = String(!active);
  $("#source").ariaPressed = String(active);
  $("#thread").hidden = active;
  $("#code").hidden = !active;
}
$("#source").onclick = () => showCode(true);
$("#preview").onclick = () => showCode(false);
$("#theme").onclick = () => {
  const dark = $(".panel").classList.toggle("dark");
  $("#theme").ariaPressed = String(dark);
  $("#mode").textContent = dark ? "dark" : "light";
};

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    $("#status").textContent = "Copied to clipboard";
    $("#copy").textContent = "Copied";
    setTimeout(() => {
      $("#status").textContent = "";
      $("#copy").textContent = "Copy";
    }, 1800);
  } catch {
    window.prompt("Copy this text", text);
  }
}
$("#install").onclick = () => copy($("#install code").textContent);
$("#copy").onclick = () => copy($("pre").textContent);
