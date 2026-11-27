// Light/dark theme toggle, shared by every page.
// The default is the light theme. The visitor's choice is remembered in
// localStorage (wrapped in try/catch because some browsers block storage).
(function () {
  'use strict';

  var KEY = 'tool-portal-theme';
  var root = document.documentElement;

  function readSaved() {
    try {
      return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light';
    } catch (e) {
      return 'light';
    }
  }

  function save(theme) {
    try {
      localStorage.setItem(KEY, theme);
    } catch (e) {
      /* storage blocked: the theme just won't be remembered */
    }
  }

  // Apply right away (this script is loaded in <head>) to avoid a flash.
  root.setAttribute('data-theme', readSaved());

  document.addEventListener('DOMContentLoaded', function () {
    var button = document.getElementById('theme-toggle');
    if (!button) return;

    function syncLabel() {
      var isDark = root.getAttribute('data-theme') === 'dark';
      button.textContent = isDark ? 'Switch to light theme' : 'Switch to dark theme';
    }

    syncLabel();
    button.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      save(next);
      syncLabel();
    });
  });
})();
