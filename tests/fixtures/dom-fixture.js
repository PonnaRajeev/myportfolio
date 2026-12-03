/*
 * Builds a fixture DOM mirroring the element structure that script.js expects.
 * Loaded BEFORE ../script.js so the IIFE finds everything it queries.
 *
 * This deliberately mirrors index.html's contract (ids, classes, data attributes).
 * If script.js changes which selectors it needs, update this fixture — a mismatch
 * surfaces as a failing test rather than a silent skip.
 */
(function () {
  "use strict";

  var html = [
    '<a class="skip-link" href="#main">Skip to content</a>',
    '<header class="site-header" id="top">',
    '  <nav class="nav">',
    '    <a class="nav__brand" href="#top">Rajeev&nbsp;Ponna</a>',
    '    <button class="nav__toggle" type="button" aria-expanded="false" aria-controls="nav-menu">',
    '      <span class="nav__toggle-bar"></span>',
    '    </button>',
    '    <ul class="nav__menu" id="nav-menu">',
    '      <li><a href="#about">About</a></li>',
    '      <li><a href="#skills">Skills</a></li>',
    '      <li><a href="#projects">Projects</a></li>',
    '      <li><a href="#contact">Contact</a></li>',
    '      <li><button class="theme-toggle" type="button">',
    '        <span class="theme-toggle__icon" aria-hidden="true">&#9789;</span>',
    '      </button></li>',
    '    </ul>',
    '  </nav>',
    '  <div class="hero" id="about">',
    '    <p class="hero__eyebrow">OpenShift Platform Engineer</p>',
    '    <dl class="hero__stats">',
    '      <div class="stat"><dt class="stat__label">Years</dt>',
    '        <dd class="stat__value" data-count-to="3" data-suffix="+">0</dd></div>',
    '      <div class="stat"><dt class="stat__label">Envs</dt>',
    '        <dd class="stat__value" data-count-to="4">0</dd></div>',
    '    </dl>',
    '  </div>',
    '</header>',
    '<main id="main">',
    '  <section class="section section--skills" id="skills">',
    '    <article class="skill-group"><h3>Group</h3></article>',
    '  </section>',
    '  <section class="section" id="projects">',
    '    <div class="filters">',
    '      <button class="chip is-active" data-filter="all" aria-pressed="true">All</button>',
    '      <button class="chip" data-filter="openshift" aria-pressed="false">OpenShift</button>',
    '      <button class="chip" data-filter="storage" aria-pressed="false">Storage</button>',
    '    </div>',
    '    <ul class="project-grid" id="project-grid">',
    '      <li class="card" data-tags="openshift storage">A</li>',
    '      <li class="card" data-tags="openshift">B</li>',
    '      <li class="card" data-tags="ibm">C</li>',
    '    </ul>',
    '    <p class="empty-state" id="empty-state" hidden>No projects match.</p>',
    '  </section>',
    '  <section class="section section--achievements" id="achievements">',
    '    <ul class="timeline"><li class="timeline__item">Award</li></ul>',
    '  </section>',
    '  <section class="section section--contact" id="contact">',
    '    <form class="contact__form" id="contact-form"',
    '          action="https://formspree.io/f/TESTFORM" method="POST" novalidate>',
    '      <input type="hidden" name="_subject" value="New portfolio enquiry" />',
    '      <p class="honeypot" aria-hidden="true">',
    '        <label for="_gotcha">Leave this field empty</label>',
    '        <input id="_gotcha" type="text" name="_gotcha" tabindex="-1" autocomplete="off" />',
    '      </p>',
    '      <div class="field">',
    '        <label for="name">Name</label>',
    '        <input id="name" name="name" type="text" required aria-describedby="name-error" />',
    '        <p class="field__error" id="name-error" role="alert" hidden></p>',
    '      </div>',
    '      <div class="field">',
    '        <label for="email">Email</label>',
    '        <input id="email" name="email" type="email" required aria-describedby="email-error" />',
    '        <p class="field__error" id="email-error" role="alert" hidden></p>',
    '      </div>',
    '      <div class="field">',
    '        <label for="message">Message</label>',
    '        <textarea id="message" name="message" rows="5" required aria-describedby="message-error"></textarea>',
    '        <p class="field__error" id="message-error" role="alert" hidden></p>',
    '      </div>',
    '      <button class="btn btn--primary btn--wide" type="submit">Send message</button>',
    '      <p class="form-note">Privacy note.</p>',
    '      <p class="form-status" id="form-status" role="status" aria-live="polite"></p>',
    '    </form>',
    '  </section>',
    '</main>',
    '<footer class="site-footer">',
    '  <p>&copy; <span id="year">2025</span> Rajeev Ponna.</p>',
    '</footer>'
  ].join("\n");

  var container = document.createElement("div");
  container.id = "__fixture_root__";
  container.innerHTML = html;
  document.body.appendChild(container);

  window.__FIXTURE_ROOT__ = container;
})();
