(() => {
  'use strict';
  function openLinkedModule() {
    const id = location.hash.slice(1);
    const target = document.getElementById(id);
    if (!target?.matches('.race-event, .race-module')) return;
    target.closest('.race-event').open = true;
    target.open = true;
    requestAnimationFrame(() => target.scrollIntoView({block: 'start'}));
  }
  window.addEventListener('hashchange', openLinkedModule);
  document.querySelector('.race-feature')?.addEventListener('click', () => {
    // A second click on the same anchor also reopens a manually closed topic.
    if (location.hash === '#marquez-93') openLinkedModule();
  });
  openLinkedModule();
})();
