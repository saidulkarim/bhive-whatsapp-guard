import { clearMatrixDecode, syncMatrixDecode } from './matrixDecode';
import type { ExtensionSettings } from '../../types/settings';
import { SELECTORS } from '../selectors';

const BLUR_CLASS = 'bhive-wag-blur';
const HOVER_CLASS = 'bhive-wag-reveal-on-hover';
const BLUR_VARIABLE = '--bhive-wag-blur-intensity';

/** Collect DOM elements using the supplied selectors. */
function collectElements(selectors: string[], elements: Set<Element>): void {
  selectors.forEach((selector) => {
    document.querySelectorAll(selector).forEach((element) => {
      elements.add(element);
    });
  });
}

/** Group avatars may be siblings of the message bubble, not descendants. */
function collectGroupAvatars(elements: Set<Element>): void {
  const main = document.querySelector('#main');
  if (!main) return;
  const bubbles = Array.from(main.querySelectorAll('.message-in, [data-testid="msg-container"]'))
    .map((element) => element.getBoundingClientRect())
    .filter((rect) => rect.width > 45 && rect.height > 0);
  for (const image of main.querySelectorAll(
    'img, [role="img"], [data-icon="default-user"], [data-icon="default-group"]',
  )) {
    if (
      image.closest('header, footer, .selectable-text, [data-testid="msg-container"], .message-out')
    )
      continue;
    const rect = image.getBoundingClientRect();
    if (
      rect.width < 18 ||
      rect.width > 64 ||
      rect.height < 18 ||
      rect.height > 64 ||
      Math.abs(rect.width - rect.height) > 5
    )
      continue;
    // A small square image immediately to the left of a message row.
    if (
      bubbles.some(
        (b) =>
          rect.right <= b.left + 3 &&
          b.left - rect.right <= 64 &&
          rect.bottom >= b.top - 16 &&
          rect.top <= b.bottom + 8,
      )
    ) {
      elements.add(image);
    }
  }
}

/** Remove all privacy-related styles. */
export function clearPrivacy(): void {
  clearMatrixDecode();
  document.querySelectorAll(`.${BLUR_CLASS}`).forEach((element) => {
    element.classList.remove(BLUR_CLASS);
  });
  document.documentElement.classList.remove(HOVER_CLASS);
  document.documentElement.style.removeProperty(BLUR_VARIABLE);
}

/** Apply privacy settings to WhatsApp Web. */
export function applyPrivacy(settings: ExtensionSettings): void {
  if (!settings.enabled) {
    clearPrivacy();
    return;
  }
  const intensity = Math.min(20, Math.max(2, Number(settings.blurIntensity) || 7));
  document.documentElement.style.setProperty(BLUR_VARIABLE, `${intensity}px`);
  document.documentElement.classList.toggle(HOVER_CLASS, settings.revealOnHover);
  const targetElements = new Set<Element>();
  if (settings.blurContactNames) {
    collectElements(SELECTORS.contactNames, targetElements);
  }
  if (settings.blurContactPhotos) {
    collectElements(SELECTORS.contactPhotos, targetElements);
    collectGroupAvatars(targetElements);
  }
  if (settings.blurRecentMessages) {
    collectElements(SELECTORS.recentMessages, targetElements);
  }
  if (settings.blurConversationMessages) {
    collectElements(SELECTORS.conversationMessages, targetElements);
  }
  if (settings.blurMedia) collectElements(SELECTORS.media, targetElements);
  if (settings.blurTypingArea) collectElements(SELECTORS.typingArea, targetElements);
  if (settings.blurChatHeader) collectElements(SELECTORS.chatHeader, targetElements);
  // Remove blur from elements that no longer require it.
  document.querySelectorAll(`.${BLUR_CLASS}`).forEach((element) => {
    if (!targetElements.has(element)) {
      element.classList.remove(BLUR_CLASS);
    }
  });
  // Avoid nested filters, which otherwise prevent hover from revealing content.
  // The outer selected element takes precedence.
  for (const element of targetElements) {
    let parent = element.parentElement;
    while (parent) {
      if (targetElements.has(parent)) {
        targetElements.delete(element);
        element.classList.remove(BLUR_CLASS);
        break;
      }
      parent = parent.parentElement;
    }
  }
  // Apply blur to selected elements.
  targetElements.forEach((element) => {
    if (!element.classList.contains(BLUR_CLASS)) {
      element.classList.add(BLUR_CLASS);
    }
  });
  syncMatrixDecode(targetElements, settings.blurConversationMessages, settings.revealOnHover);
}
