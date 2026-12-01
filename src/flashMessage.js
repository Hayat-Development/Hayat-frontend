export const FLASH_MESSAGE_EVENT = "hayat:flash-message";

export function showFlashMessage(message, duration = 3000, type = "success") {
  window.dispatchEvent(new CustomEvent(FLASH_MESSAGE_EVENT, { detail: { message, duration, type } }));
}
