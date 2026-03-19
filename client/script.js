const chatHistory = [];

function renderMarkdown(text) {
  return text
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    .replace(/^### (.*$)/gm, "<h3>$1</h3>")
    .replace(/^## (.*$)/gm, "<h2>$1</h2>")
    .replace(/^# (.*$)/gm, "<h1>$1</h1>")
    .replace(/^\s*[-•]\s(.+)/gm, "<li>$1</li>")
    .replace(/(<li>.*<\/li>)/gs, "<ul>$1</ul>")
    .replace(/\n{2,}/g, "</p><p>")
    .trim();
}

function addMessage(role, content) {
  const feed = document.getElementById("chat-feed");
  const welcome = feed.querySelector(".welcome");
  if (welcome) welcome.remove();

  const wrapper = document.createElement("div");
  wrapper.className = `message ${role}`;

  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.innerHTML = `<p>${renderMarkdown(content)}</p>`;

  wrapper.appendChild(bubble);
  feed.appendChild(wrapper);
  feed.scrollTop = feed.scrollHeight;
}

function setLoading(state) {
  const btn = document.getElementById("send-btn");
  const input = document.getElementById("question");
  btn.disabled = state;
  input.disabled = state;
  btn.innerHTML = state
    ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>`
    : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`;
}

async function ask() {
  const input = document.getElementById("question");
  const question = input.value.trim();
  if (!question) return;

  input.value = "";
  addMessage("user", question);
  chatHistory.push({ role: "user", content: question });
  setLoading(true);

  try {
    const res = await fetch("http://localhost:3000/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, history: chatHistory.slice(-6) }),
    });

    const data = await res.json();
    const answer = data.answer || "No response received.";
    addMessage("assistant", answer);
    chatHistory.push({ role: "assistant", content: answer });
  } catch (error) {
    addMessage(
      "assistant",
      "Could not connect to server. Make sure the server is running.",
    );
    console.error("Fetch error:", error);
  }

  setLoading(false);
  input.focus();
}

function clearChat() {
  chatHistory.length = 0;
  document.getElementById("chat-feed").innerHTML = `
    <div class="welcome">
      <div class="welcome-icon">✈</div>
      <p>Hi! I'm <strong>Aero Assist</strong>. Ask me anything about IndiGo policies — baggage, cancellations, special assistance, delays, and more.</p>
    </div>`;
}

function quickAsk(text) {
  document.getElementById("question").value = text;
  ask();
}

function autoResize(el) {
  el.style.height = "auto";
  el.style.height = Math.min(el.scrollHeight, 160) + "px";
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("question").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      ask();
    }
  });
});
