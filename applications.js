const applicationsConfig = {
  isOpen: true,
  testUrl: "https://protocolo-heron.vercel.app/"
};

document.addEventListener("DOMContentLoaded", () => {
  const button = document.querySelector("#application-button");
  const status = document.querySelector("[data-application-status]");
  const closedModal = document.querySelector("#applications-closed");
  const closeButton = document.querySelector("[data-close-applications-modal]");

  if (!button || !closedModal) return;

  if (applicationsConfig.isOpen) {
    if (status) status.hidden = true;
    button.addEventListener("click", () => {
      window.location.href = applicationsConfig.testUrl;
    });
  } else {
    button.addEventListener("click", () => {
      closedModal.showModal();
    });
  }

  closeButton?.addEventListener("click", () => {
    closedModal.close();
  });

  closedModal.addEventListener("click", (event) => {
    if (event.target === closedModal) closedModal.close();
  });
});
