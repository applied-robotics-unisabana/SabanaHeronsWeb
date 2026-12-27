/* For members: the content is encrypted in members.enc.json and only the team password opens it. */
const lock = document.getElementById("members-lock");
const field = document.getElementById("members-password");
const message = document.getElementById("members-message");
const content = document.getElementById("members-content");
const bytes = (text) => Uint8Array.from(atob(text), (character) => character.charCodeAt(0));

async function decrypt(password) {
  const response = await fetch("members.enc.json");
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const { salt, iv, iterations, data } = await response.json();
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt: bytes(salt), iterations },
    base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(iv) }, key, bytes(data)));
}

lock.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = lock.querySelector("button");
  button.disabled = true;
  message.textContent = "";
  try {
    // Capital letters and spaces are forgiven
    const html = await decrypt(field.value.trim().toLowerCase().replace(/\s+/g, "-"));
    await dictionaryReady;
    content.innerHTML = html;
    translatePage();
    lock.hidden = true;
    lock.style.display = "none";
    content.hidden = false;
    content.focus();
  } catch (error) {
    // A wrong password fails with OperationError; anything else is the connection
    message.textContent = t(error.name === "OperationError"
      ? "That password is not correct. Try again."
      : "The page could not be opened. Check your connection and try again.");
    field.select();
  } finally {
    button.disabled = false;
  }
});
