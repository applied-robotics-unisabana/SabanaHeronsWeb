const applicationsConfig = {
  isOpen: true,
  testUrl: "https://juanulloa2050.github.io/semillero-robotica-prueba/"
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
      window.open(applicationsConfig.testUrl, "_blank", "noopener");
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
