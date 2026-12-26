import {
  createIcons,
  Search,
  PanelLeft,
  SquarePen,
  Images,
  LibraryBig,
  PlugZap,
  LayoutGrid,
  Gift,
  HatGlasses,
  Plus,
  Brain,
  Mic,
  AudioLines,
  Image,
  Pencil,
  Globe,
  X,
  ArrowUp,
  Square,
} from "lucide";
import { marked } from "marked";
import purify from "dompurify";
const icons = {
  Search,
  PanelLeft,
  SquarePen,
  Images,
  LibraryBig,
  PlugZap,
  LayoutGrid,
  Gift,
  HatGlasses,
  Plus,
  Brain,
  Mic,
  AudioLines,
  Image,
  Pencil,
  Globe,
  X,
  ArrowUp,
  Square,
};
const draw = () => createIcons({ icons });
const $ = (s) => document.querySelector(s),
  body = document.body,
  box = $("textarea"),
  modal = $("dialog"),
  panel = $("article"),
  log = $("#log");
const mobile = () => innerWidth <= 850;
body.classList.toggle("closed", mobile());
for (const id of ["open", "collapse", "shade"])
  $("#" + id).onclick = () => body.classList.toggle("closed");
function add(parent, tag, text, fn) {
  const el = document.createElement(tag);
  el.textContent = text;
  parent.append(el);
  if (fn) el.onclick = fn;
  return el;
}
function show(title, info) {
  panel.replaceChildren();
  add(panel, "h2", title);
  if (info) add(panel, "p", info);
  modal.showModal();
}
$("#close").onclick = () => modal.close();
modal.onclick = (e) => {
  if (e.target === modal) modal.close();
};
const chats = JSON.parse(localStorage.chats || "[]"),
  projects = JSON.parse(localStorage.projects || "[]");
let chat,
  temporary = false,
  controller;
function row(parent, c) {
  add(parent, "button", c.title, () => load(c));
}
function list() {
  const r = $("#recents"),
    p = $("#projects");
  r.replaceChildren();
  p.replaceChildren();
  chats.forEach((c) => row(r, c));
  if (!chats.length)
    add(r, "button", "No chats", () => load()).className = "empty";
  projects.forEach((name) =>
    add(p, "button", name, () => {
      show(name);
      add(panel, "button", "New chat", () => load(undefined, false, name));
      chats.filter((c) => c.project === name).forEach((c) => row(panel, c));
    }),
  );
  if (!projects.length)
    add(p, "button", "No projects", project).className = "empty";
}
function project() {
  show("New project");
  const input = add(panel, "input", "");
  input.placeholder = "Project name";
  add(panel, "button", "Create", () => {
    const name = input.value.trim();
    if (!name || projects.includes(name)) return;
    projects.push(name);
    localStorage.projects = JSON.stringify(projects);
    list();
    load(undefined, false, name);
  });
}
function load(c, temp = false, name) {
  controller?.abort();
  controller = null;
  modal.close();
  chat = c || { messages: [], project: name };
  temporary = temp;
  $("#temp").classList.toggle("active", temp);
  $("h1").textContent = temp
    ? "Temporary chat"
    : chat.project || "What’s on the agenda today?";
  if (mobile()) body.classList.add("closed");
  draft("");
  render();
}
function render() {
  body.classList.toggle("chat", !!chat.messages.length);
  log.replaceChildren();
  for (const m of chat.messages) {
    const el = add(log, "div", m.content);
    el.className = m.role;
    if (m.image) {
      const img = add(log, "img", "");
      img.src = "data:image/png;base64," + m.image;
      img.alt = "Generated image";
      img.style.maxWidth = "100%";
    }
    if (m.role === "assistant")
      el.innerHTML = purify.sanitize(marked.parse(m.content), {
        FORBID_TAGS: ["img", "style", "form", "input", "button"],
        FORBID_ATTR: ["style", "id", "name"],
      });
  }
  log.scrollTop = log.scrollHeight;
  list();
}
function draft(value) {
  box.value = value;
  box.oninput();
  box.focus();
}
box.oninput = () => {
  box.style.height = "auto";
  box.style.height = box.scrollHeight + "px";
  const send = $("#send"),
    ready = box.value.trim();
  send.title = controller ? "Stop" : ready ? "Send" : "Voice mode";
  send.innerHTML =
    '<i data-lucide="' +
    (controller ? "square" : ready ? "arrow-up" : "audio-lines") +
    '"></i>';
  draw();
};
box.onkeydown = (e) => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    if (!controller) $("form").requestSubmit();
  }
};
$("#fresh").onclick = () => load();
$("#temp").onclick = () => load(undefined, !temporary);
$("#think").onclick = (e) => e.currentTarget.classList.toggle("active");
document
  .querySelectorAll("[data-hint]")
  .forEach((b) => (b.onclick = () => draft(b.dataset.hint)));
$("#search").onclick = () => {
  show("Search chats");
  const q = add(panel, "input", ""),
    results = add(panel, "div", "");
  q.placeholder = "Search chats";
  q.focus();
  q.oninput = () => {
    results.replaceChildren();
    chats
      .filter((c) =>
        c.messages.some((m) =>
          m.content.toLowerCase().includes(q.value.toLowerCase()),
        ),
      )
      .forEach((c) => row(results, c));
    if (!results.children.length) add(results, "p", "No chats found");
  };
  q.oninput();
};
$("#library").onclick = () => {
  show("Library", chats.length ? "Saved chats" : "No saved chats");
  chats.forEach((c) => row(panel, c));
};
$("#images").onclick = () => {
  const gallery = chats.filter((c) => c.messages.some((m) => m.image));
  show("Images", gallery.length ? "" : "No images yet");
  gallery.forEach((c) => row(panel, c));
  add(panel, "button", "Create an image", () => {
    load();
    draft("Create an image of ");
  });
};
$("#plugins").onclick = () => show("Plugins", "No plugins installed.");
$("#more").onclick = () => {
  show("More");
  add(panel, "button", "New project", project);
  add(panel, "button", "Search chats", $("#search").onclick);
};
$("#profile").onclick = () => {
  show("Aryan Singh", "Free · Conversations are saved in this browser.");
  add(panel, "button", "Export chats", () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(chats)]));
    a.download = "chats.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
};
document
  .querySelectorAll(".offer")
  .forEach(
    (b) =>
      (b.onclick = () => show("Free offer", "No offers available right now.")),
  );
$("#attach").onclick = () => $("#file").click();
$("#file").onchange = async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  e.target.value = "";
  if (f.size > 50000)
    return show("File too large", "Choose a text file under 50 KB.");
  draft(box.value + "\n" + f.name + "\n" + (await f.text()));
};
function dictate() {
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Speech)
    return show(
      "Voice input",
      "Speech recognition is unavailable in this browser.",
    );
  const rec = new Speech();
  rec.onresult = (e) => draft(box.value + e.results[0][0].transcript);
  rec.onerror = () =>
    show("Voice input", "Check your microphone and browser permissions.");
  rec.onend = () => $("#mic").classList.remove("active");
  rec.start();
  $("#mic").classList.add("active");
}
$("#mic").onclick = dictate;
async function reply(messages, signal) {
  const res = await fetch("/api/chat", {
    method: "POST",
    signal,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      messages: messages.map(({ role, content }) => ({ role, content })),
      think: $("#think").classList.contains("active"),
    }),
  });
  const data = await res.json();
  if (!res.ok) throw Error(data.error);
  return { role: "assistant", content: data.text, image: data.image };
}
$("form").onsubmit = async (e) => {
  e.preventDefault();
  if (controller) return controller.abort();
  const content = box.value.trim();
  if (!content) return dictate();
  const current = chat,
    request = (controller = new AbortController());
  if (!chat.messages.length) {
    chat.title = content.slice(0, 45);
    if (!temporary) chats.unshift(chat);
  }
  chat.messages.push({ role: "user", content });
  draft("");
  render();
  add(log, "p", "Thinking…");
  log.scrollTop = log.scrollHeight;
  try {
    const answer = await reply(current.messages, request.signal);
    current.messages.push(answer);
  } catch (err) {
    if (controller === request && !request.signal.aborted)
      show("Message failed", err.message);
  } finally {
    if (controller === request) {
      controller = null;
      render();
      box.oninput();
      if (!temporary)
        try {
          localStorage.chats = JSON.stringify(chats);
        } catch {
          show("Storage full", "Export your chats before leaving this page.");
        }
    }
  }
};
load();
