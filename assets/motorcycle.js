(() => {
  'use strict';
  const index = document.querySelector('.race-index');
  if (!index) return;
  const races = [...index.querySelectorAll('.race-event')];

  const raceNav = document.createElement('div');
  raceNav.className = 'race-tabs';
  raceNav.setAttribute('role', 'group');
  raceNav.setAttribute('aria-label', '切换赛事');
  index.prepend(raceNav);
  const entries = races.map(race => {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.textContent = race.dataset.raceName;
    const discipline = document.createElement('small');
    discipline.textContent = race.dataset.discipline;
    tab.append(discipline);
    tab.setAttribute('aria-controls', race.id);
    raceNav.append(tab);

    const modules = [...race.querySelectorAll('.race-module')];
    const list = race.querySelector('.race-modules');
    const dossier = list.querySelector('.rider-dossier');
    const riderModules = new Set(dossier?.querySelectorAll('.race-module') || []);
    const chooser = document.createElement('div');
    chooser.className = 'module-chooser';
    const select = document.createElement('select');
    select.setAttribute('aria-label', '选择专题');
    if (dossier) {
      const directory = new Option('赛事目录', '');
      directory.disabled = true;
      select.add(directory);
    }
    const desktop = document.createElement('div');
    desktop.className = 'module-nav';
    desktop.setAttribute('role', 'group');
    desktop.setAttribute('aria-label', '专题目录');
    chooser.append(select, desktop);
    const reading = document.createElement('div');
    reading.className = 'race-reading';
    const links = modules.map(module => {
      const title = module.dataset.navTitle || module.querySelector('.module-summary strong').textContent;
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = title;
      button.setAttribute('aria-controls', module.id);
      button.addEventListener('click', () => { module.open = true; update(); });
      if (riderModules.has(module)) {
        dossier.append(button);
      } else {
        select.add(new Option(title, module.id));
        desktop.append(button);
      }
      reading.append(module);
      return [module, button];
    });
    if (dossier) {
      chooser.classList.add('with-dossier');
      chooser.append(dossier);
    }
    list.replaceChildren(chooser, reading);
    select.addEventListener('change', () => {
      document.getElementById(select.value).open = true;
      update();
    });
    let previousModule;
    function update() {
      const active = modules.find(module => module.open);
      if (active) {
        if (dossier && active !== previousModule) dossier.open = riderModules.has(active);
        previousModule = active;
        select.value = riderModules.has(active) ? '' : active.id;
      }
      for (const [module, button] of links) button.setAttribute('aria-pressed', String(module.open));
      tab.setAttribute('aria-pressed', String(race.open));
    }
    tab.addEventListener('click', () => {
      race.open = true;
      modules[0].open = true;
      if (dossier) dossier.open = false;
      update();
    });
    race.addEventListener('toggle', () => {
      if (race.open && !modules.some(module => module.open)) modules[0].open = true;
      update();
    });
    for (const module of modules) module.addEventListener('toggle', update);
    update();
    return {race, first: modules[0]};
  });

  function openLinkedModule() {
    const target = document.getElementById(location.hash.slice(1));
    if (!target?.matches('.race-event, .race-module')) return false;
    target.closest('.race-event').open = true;
    target.open = true;
    requestAnimationFrame(() => index.scrollIntoView({block: 'start'}));
    return true;
  }

  index.classList.add('has-race-navigation');
  if (!openLinkedModule()) {
    entries[0].race.open = true;
    entries[0].first.open = true;
  }
  window.addEventListener('hashchange', openLinkedModule);
})();
