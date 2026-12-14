(() => {
  const DATA = window.__POE2_DATA__;
  if (!DATA) return;
  const SHOW_COMPANION_PROMO = false;

  const CLASS_MAP = Object.fromEntries(DATA.classes.map(c => [c.name, c]));
  const CLASS_BY_SLUG = Object.fromEntries(DATA.classes.map(c => [c.slug, c]));
  const ASC_LIST = DATA.ascendancies;
  const ASC_BY_SLUG = Object.fromEntries(ASC_LIST.map(a => [a.slug, a]));
  const BUILDS = DATA.builds || [];
  const BUILD_BY_SLUG = Object.fromEntries(BUILDS.map(b => [b.slug, b]));
  const BUILDS_BY_ASC_SLUG = {};
  for (const b of BUILDS) {
    for (const s of b.ascendancySlugs || []) {
      if (!BUILDS_BY_ASC_SLUG[s]) BUILDS_BY_ASC_SLUG[s] = [];
      BUILDS_BY_ASC_SLUG[s].push(b);
    }
  }

  function getActiveBuildForAsc(ascSlug) {
    const list = BUILDS_BY_ASC_SLUG[ascSlug] || [];
    if (!list.length) return null;
    if (state.activeBuildSlug) {
      const hit = list.find(b => b.slug === state.activeBuildSlug);
      if (hit) return hit;
    }
    return list[0];
  }

  const CAMPAIGN_MILESTONES = [
    "Act 1: Freythorn (+30 Spirit), Beira (+10% Cold Res), Candlemass (+20 Life), Act 1 Books (+4 Passives) & Count Geonor (Sapphire Charm)",
    "Act 2: Trial of the Sekhemas (Trial 1 · Pts 1–2) & Act 2 Books (+8 Total Passives)",
    "Act 3: Azak Bog (+30 Spirit -> 60 Total), Trial of Chaos (Trial 2 · Pts 3–4) & Act 3 Venoms (+12 Passives)",
    "Act 4: Archipelago Boss Books (+16 Total Passives) & 65–75% Elemental Res Prep",
    "Act 5: Story Spirit Boss (+40 Spirit -> 100 Base Spirit) & Trial 3 (Pts 5–6)",
    "Act 6: Campaign Books of Specialisation (+24 Total Passives) & Campaign Clear",
    "Waystones Ready: 75% Elemental Res Capped, NeverSink 1.0 Filter & Trial 4 Endgame Plan",
  ];

  function getFavorites() {
    try {
      const raw = localStorage.getItem("poe2_fav_builds");
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }

  function toggleFavorite(slug) {
    const cur = getFavorites();
    const idx = cur.indexOf(slug);
    if (idx >= 0) cur.splice(idx, 1);
    else cur.push(slug);
    try { localStorage.setItem("poe2_fav_builds", JSON.stringify(cur)); } catch {}
    return cur;
  }

  function copyTextWithFallback(txt, btn) {
    if (!txt) return;
    const onDone = () => {
      if (!btn) return;
      const orig = btn.textContent;
      btn.textContent = "Copied!";
      setTimeout(() => { btn.textContent = orig; }, 1400);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(txt).then(onDone).catch(() => {
        const ta = document.createElement("textarea");
        ta.value = txt;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); } catch {}
        document.body.removeChild(ta);
        onDone();
      });
    } else {
      const ta = document.createElement("textarea");
      ta.value = txt;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch {}
      document.body.removeChild(ta);
      onDone();
    }
  }

  function getChecklist(buildSlug, fallbackAscSlug = "") {
    try {
      const raw = localStorage.getItem(`poe2_chk_${buildSlug}`)
        || (fallbackAscSlug ? localStorage.getItem(`poe2_chk_${fallbackAscSlug}`) : null);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }

  function saveChecklist(buildSlug, arr) {
    try {
      localStorage.setItem(`poe2_chk_${buildSlug}`, JSON.stringify(arr));
    } catch {}
  }

  const state = {
    route: { type: "home", slug: null }, // home | builds | class | asc
    masterTab: "guide", // guide | notables | meta
    activeBuildSlug: null,
    view: "cards", // cards | tiers | table
    query: "",
    classFilter: "ALL",
    playstyle: "ALL",
    tier: "ALL",
    onlyNew: false,
    onlyLiveTop: false,
    sortKey: "default",
    sortDir: 1,
    primerOpen: false,
    primerTab: "shifts",
    mobileFiltersOpen: false,
    compareSlugs: [],
    buildCompareSlugs: [],
    gemPhaseIdx: 0,
    actBracketIdx: 0,
    buildsSearch: "",
    buildsFavOnly: false,
    buildsSsfOnly: false,
    buildsPlaystyleFilter: "ALL",
    buildsClassFilter: "ALL",
    buildsDiffFilter: "ALL",
    buildsView: "tiers", // tiers | cards | table
    buildsSortKey: "tier",
    buildsSortDir: 1,
    quizStep: 0,
    quizAnswers: {
      weapons: [],
      apm: [],
      pace: [],
      priority: [],
      defense: [],
      experience: [],
      avoid: [],
    },
  };

  const QUIZ_QUESTIONS = [
    {
      id: "weapons",
      title: "1. Which weapons or combat fantasies excite you?",
      subtitle: "Pick as many as sound fun — or skip if you're open to anything!",
      options: [
        { val: "swords", label: "Swords, Staves & Fast Melee", desc: "Cyclone spinning, stances, agile quarterstaff or blade combos" },
        { val: "slams", label: "Heavy Slams, Shields & Totems", desc: "Shield Walls, warcries, giant slams, or melee Shockwave Totems" },
        { val: "traps", label: "Daggers, Traps & Stealth", desc: "Freezing/Null traps, shadowy clones, high-speed assassin bursts" },
        { val: "bows", label: "Bows & Spears", desc: "Lightning/Ice arrows, spreading poison clouds, crackling spears" },
        { val: "crossbows", label: "Crossbows & Grenades", desc: "Action-shooter ammo swapping, explosive mortars, freezing rounds" },
        { val: "spells", label: "Elemental & Dark Spells", desc: "Lightning arcs, spreading chaos curses, meteors, vines, time magic" },
        { val: "minions", label: "Minions & Companions", desc: "Skeleton armies, desert Djinns, or packs of wolves & beasts" },
        { val: "shapeshift", label: "Shapeshifting", desc: "Rampaging Bear, Werewolf shredding, Wyvern fire breath, or Demon Form" },
      ],
    },
    {
      id: "apm",
      title: "2. How many buttons do you want to press?",
      subtitle: "Be honest — button comfort makes or breaks a league starter!",
      options: [
        { val: "chill", label: "1-Button Chill", desc: "Hold one main skill (Cyclone, Bow, Minions, ED/Plants) and relax" },
        { val: "smooth", label: "2–3 Button Smooth", desc: "Main clear skill + 1–2 boss marks, curses, or grenades" },
        { val: "active", label: "Active Combo / Tactical", desc: "Weaving dashes, clones, warcries, bells, or multi-step setups" },
      ],
    },
    {
      id: "pace",
      title: "3. What combat pace & range feels best?",
      subtitle: "Pick all that match how you like to fight.",
      options: [
        { val: "fast", label: "Fast & Zippy", desc: "High movement speed, quick dashes, snappy screen clears" },
        { val: "heavy", label: "Heavy & Chunky", desc: "Big, meaty, screen-shaking slams and explosions" },
        { val: "ranged", label: "Safe Long-Range", desc: "Kiting from afar or letting traps/minions engage first" },
        { val: "frontline", label: "Up-Close Frontline", desc: "Right in the thick of packs, tanking or spinning through enemies" },
      ],
    },
    {
      id: "priority",
      title: "4. What matters most to you in Patch 1.0?",
      subtitle: "Pick your top priorities.",
      options: [
        { val: "tank", label: "Hard to Die / Tanky", desc: "High block, massive Energy Shield, or forgiving armour" },
        { val: "clear", label: "Fastest Map Clear", desc: "Wiping whole screens in one click" },
        { val: "boss", label: "Melting Bosses", desc: "Huge single-target damage on tough Act & Pinnacle bosses" },
        { val: "budget", label: "Zero-Budget / SSF Friendly", desc: "Works great in random campaign gear without trading" },
        { val: "new", label: "Brand-New 1.0 Class", desc: "Try Shadow or Duelist — freshly launched in 1.0!" },
      ],
    },
    {
      id: "defense",
      title: "5. How do you prefer to stay alive?",
      subtitle: "Pick any defensive styles you like.",
      options: [
        { val: "armour", label: "Armour, Shields & Block", desc: "Stand your ground and shrug off big physical hits" },
        { val: "evasion", label: "Speed & Evasion", desc: "Move fast and dodge attacks before they ever land" },
        { val: "es", label: "Energy Shield & Crowd Control", desc: "Thick magical shields, curses, or freezing bosses solid" },
        { val: "minions", label: "Minions / Clones Tank", desc: "Let wolves, skeletons, or shadow clones soak the heat" },
      ],
    },
    {
      id: "experience",
      title: "6. How much setup / respec comfort do you want?",
      subtitle: "Pick your comfort level for Acts 1–6 into Maps.",
      options: [
        { val: "blind", label: "Super Easy / Play Blind", desc: "Smooth right out of Act 1 with minimal gear fuss" },
        { val: "guided", label: "Happy Following Swaps", desc: "Fine swapping skills at Lv 22–46 when the guide tells me" },
        { val: "project", label: "Endgame Project", desc: "Willing to gear up or unlock late mechanics for unique payoffs" },
      ],
    },
    {
      id: "avoid",
      title: "7. Anything you definitely want to AVOID? (Dealbreakers)",
      subtitle: "Select any dealbreakers to filter those builds down — or skip if nothing bothers you.",
      isAvoidStep: true,
      options: [
        { val: "minions", label: "No Minions / Summoners", desc: "I want to deal the damage myself, not manage pets" },
        { val: "traps", label: "No Traps", desc: "Skip trap-throwing or delayed detonations" },
        { val: "shapeshift", label: "No Shapeshifting", desc: "Keep me in human form (skip Bear/Wolf/Wyvern/Demon)" },
        { val: "respec", label: "No Mid-Campaign Respecs", desc: "I don't want to swap builds/ascendancy later" },
        { val: "glass", label: "No Glass Cannons", desc: "Avoid squishier or life-draining setups" },
        { val: "high_apm", label: "No High-Button Combos", desc: "Keep rotation simple without heavy multi-button sequencing" },
      ],
    },
  ];

  const OPTION_LABELS = {};
  for (const q of QUIZ_QUESTIONS) {
    for (const o of q.options) OPTION_LABELS[`${q.id}:${o.val}`] = o.label;
  }

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  const GLOSSARY = [
    ["Jeweller's Orbs", "Jeweller's Orbs", "Currency that expands an active skill gem's support sockets: Lesser (Lv 25+, 3 supports), Greater (Lv 45+, 4), Perfect (Lv 65+, 5)."],
    ["Weapon Set II", "Weapon Set II", "Your second equipped weapon slot (swap automatically per skill via the Skill Panel so buffs/dashes use another weapon)."],
    ["Waystones", "Waystones", "Endgame map keys dropped after Act 6 that open Atlas maps (T1–T16); watch out for brick mods."],
    ["Spirit", "Spirit", "Resource reserved by persistent buffs, Heralds, and minions. Campaign grants 100 Base Spirit (Act 1 +30, Act 3 +30, Act 5 +40)."],
    ["Instil", "Instil", "Using Liquid Emotions at endgame to anoint a passive Notable onto your Amulet without pathing to it."],
    ["PoB", "PoB", "Path of Building — the community build planner (.build files) used to calculate exact DPS, EHP, and passive trees."],
  ];

  function enrichGlossaryHtml(escapedText) {
    let html = String(escapedText || "");
    for (const [term, label, tip] of GLOSSARY) {
      const re = new RegExp(`\\b(${term.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\$&")})\\b`, "i");
      if (re.test(html)) {
        html = html.replace(
          re,
          `<span class="gloss-term" tabindex="0" data-tip="${esc(tip)}" title="${esc(tip)}">$1</span>`
        );
      }
    }
    return html;
  }

  function sortArrow(activeKey, colKey, dir) {
    const active = activeKey === colKey;
    const ch = active ? (dir > 0 ? "▲" : "▼") : "⇅";
    return `<span class="sort-ind ${active ? "active" : ""}" aria-hidden="true">${ch}</span>`;
  }

  function iconMarkup(asc, sizeClass = "") {
    if (asc.icon) {
      return `<div class="notable-socket ${sizeClass}"><img src="${esc(asc.icon)}" alt="${esc(asc.name)}" loading="lazy"></div>`;
    }
    const cls = CLASS_MAP[asc.className];
    return `<div class="notable-socket ${sizeClass}" style="color:${cls ? cls.color : 'var(--gold)'}">${cls ? cls.svg : ""}</div>`;
  }

  function blindDots(score) {
    let html = `<span class="blind-dots" title="Blind-play friendliness: ${score}/5">`;
    for (let i = 1; i <= 5; i++) {
      html += `<span class="${i <= score ? "on" : ""}"></span>`;
    }
    html += `</span>`;
    return html;
  }

  function renderBulletList(items) {
    return items.map(it => `
      <li>
        ${it.title ? `<strong>${it.title}:</strong> ` : ""}${it.body}
        ${it.details && it.details.length ? `<div style="margin-top:6px;padding-left:10px;border-left:2px solid var(--border);font-size:0.81rem">${it.details.map(d => `<div>${d.label ? `<strong>${d.label}:</strong> ` : ""}${d.body}</div>`).join("")}</div>` : ""}
      </li>
    `).join("");
  }

  function getFiltered() {
    const q = state.query.trim().toLowerCase();
    return ASC_LIST.filter(a => {
      if (state.classFilter !== "ALL" && a.className !== state.classFilter) return false;
      if (state.playstyle !== "ALL" && !a.playstyles.includes(state.playstyle)) return false;
      if (state.tier !== "ALL" && a.consensusTier !== state.tier) return false;
      if (state.onlyNew && !a.isNewClass) return false;
      if (state.onlyLiveTop && !a.liveShare) return false;
      if (q) {
        const hay = [
          a.name,
          a.className,
          a.attribute,
          a.whatItDoes,
          a.playstyles.join(" "),
          a.friendlyBuilds.join(" "),
          a.friendlyTrap,
          ...a.notables.map(n => n.name + " " + n.stats.join(" ")),
        ].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  /* Routing */
  function navigate(hash, push = true) {
    const clean = hash.replace(/^#/, "");
    if (push) {
      if (location.hash !== (clean ? `#${clean}` : "")) {
        history.pushState(null, "", clean ? `#${clean}` : location.pathname + location.search);
      }
    }
    applyRouteFromHash();
  }

  function applyRouteFromHash() {
    const raw = location.hash.replace(/^#/, "");
    if (raw === "builds") {
      state.route = { type: "builds", slug: null };
      renderRoute();
      return;
    }
    if (raw === "new-player") {
      state.route = { type: "newplayer", slug: null };
      renderRoute();
      return;
    }
    if (raw.startsWith("build/")) {
      const bslug = raw.slice(6).toLowerCase();
      const b = BUILD_BY_SLUG[bslug];
      if (b) {
        const ascSlug = b.primaryAscSlug;
        if (state.route.type !== "asc" || state.route.slug !== ascSlug || state.activeBuildSlug !== b.slug) {
          state.gemPhaseIdx = 0;
          state.actBracketIdx = 0;
          state.masterTab = "guide";
        }
        state.activeBuildSlug = b.slug;
        state.route = { type: "asc", slug: ascSlug };
        renderRoute();
        return;
      }
    }
    if (raw.startsWith("class/")) {
      const cslug = raw.slice(6).toLowerCase();
      if (CLASS_BY_SLUG[cslug]) {
        state.route = { type: "class", slug: cslug };
        renderRoute();
        return;
      }
    }
    if (raw && ASC_BY_SLUG[raw]) {
      const variants = BUILDS_BY_ASC_SLUG[raw] || [];
      if (state.route.type !== "asc" || state.route.slug !== raw) {
        state.gemPhaseIdx = 0;
        state.actBracketIdx = 0;
        state.masterTab = "guide";
        state.activeBuildSlug = variants[0]?.slug || null;
      }
      state.route = { type: "asc", slug: raw };
      renderRoute();
      return;
    }
    if (raw && BUILD_BY_SLUG[raw]) {
      const b = BUILD_BY_SLUG[raw];
      const ascSlug = b.primaryAscSlug;
      if (state.route.type !== "asc" || state.route.slug !== ascSlug || state.activeBuildSlug !== b.slug) {
        state.gemPhaseIdx = 0;
        state.actBracketIdx = 0;
        state.masterTab = "guide";
      }
      state.activeBuildSlug = b.slug;
      state.route = { type: "asc", slug: ascSlug };
      renderRoute();
      return;
    }
    state.route = { type: "home", slug: null };
    renderRoute();
  }

  function updateTopNav() {
    $$(".topnav-link").forEach(btn => {
      const target = btn.dataset.nav;
      const isAct =
        (target === "home" && (state.route.type === "home" || state.route.type === "class")) ||
        (target === "builds" && (state.route.type === "builds" || state.route.type === "asc")) ||
        (target === "newplayer" && state.route.type === "newplayer");
      btn.classList.toggle("active", isAct);
    });
  }

  function renderRoute() {
    const homeEl = $("#home-view");
    const pageEl = $("#detail-page");
    updateTopNav();
    if (state.route.type === "home") {
      homeEl.hidden = false;
      pageEl.hidden = true;
      document.title = "Path of Exile 2 (1.0) — Class & Ascendancy Guide";
      renderMain();
    } else if (state.route.type === "builds") {
      homeEl.hidden = true;
      pageEl.hidden = false;
      renderBuildsHub();
      window.scrollTo({ top: 0, behavior: "instant" });
    } else if (state.route.type === "newplayer") {
      homeEl.hidden = true;
      pageEl.hidden = false;
      renderNewPlayerPage();
      window.scrollTo({ top: 0, behavior: "instant" });
    } else if (state.route.type === "class") {
      homeEl.hidden = true;
      pageEl.hidden = false;
      renderClassPage(CLASS_BY_SLUG[state.route.slug]);
      window.scrollTo({ top: 0, behavior: "instant" });
    } else if (state.route.type === "asc") {
      homeEl.hidden = true;
      pageEl.hidden = false;
      const asc = ASC_BY_SLUG[state.route.slug];
      const b = getActiveBuildForAsc(state.route.slug);
      renderUnifiedGuidePage(asc, b);
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }

  function renderInstallGuideHtml() {
    const filterPath = "%USERPROFILE%\\Documents\\My Games\\Path of Exile 2\\";
    return `
      <div class="install-step-card">
        <h3>How to Add NeverSink 1.0 Loot Filter (<code>.filter</code>) in 30 Seconds</h3>
        <div class="path-copy-box">
          <code>${esc(filterPath)}</code>
          <button class="btn btn-sm" data-copy-text="${esc(filterPath)}">Copy Path</button>
        </div>
        <ol>
          <li>Click <strong>Download .filter</strong> above to save <code>NeverSink's filter 2 - 2-SEMI-STRICT.filter</code>.</li>
          <li>Press <code>Win + R</code>, paste the folder path above, and press Enter (or open <code>Documents → My Games → Path of Exile 2</code>).</li>
          <li>Move the downloaded <code>.filter</code> file directly into that folder.</li>
          <li>In Path of Exile 2, open <strong>Options → Game → Item Filter</strong>, select the filter from the dropdown, and click <strong>Reload / Save</strong>.</li>
        </ol>
      </div>
    `;
  }

  function renderBuildPromoFor(className, ascSlug = null) {
    const matching = BUILDS.filter(b =>
      ascSlug ? b.ascendancySlugs.includes(ascSlug) : b.className === className
    );
    if (!matching.length) return "";
    return matching.map(b => `
      <div class="build-promo-banner">
        <div>
          <h3>⚔ Community 1.0 Guide: ${esc(b.title)}</h3>
          <p>${esc(b.subtitle)} · Includes <strong>Phased Gem Links</strong>, <strong>Rotation</strong>, <strong>Vendor Regex</strong> &amp; <strong>NeverSink 1.0 Filter</strong>.</p>
        </div>
        <button class="btn btn-primary" data-open-build="${esc(b.slug)}">Open Guide →</button>
      </div>
    `).join("");
  }

  /* New Player Survival & Weapon Swap Guide (#new-player) */
  function renderNewPlayerPage() {
    document.title = "New to PoE 2? 2-Min Survival & Weapon Swap Guide";
    const cards = DATA.newPlayerGuide || [];
    const uf = DATA.universalFilter;

    $("#detail-page").innerHTML = `
      <nav class="page-nav">
        <div class="wrap">
          <div class="page-nav-inner">
            <div class="page-breadcrumbs">
              <button class="btn btn-sm btn-ghost" data-go-home="1">← All Classes</button>
              <span class="crumb-sep">/</span>
              <strong style="color:var(--gold-bright)">New Player Survival &amp; Weapon Swap Guide</strong>
            </div>
            <div class="page-nav-actions">
              <button class="btn btn-sm btn-ghost" data-open-builds="1">Build Guides (${BUILDS.length})</button>
              <button class="btn btn-sm btn-ghost" id="page-copy-link">Copy Link</button>
            </div>
          </div>
        </div>
      </nav>

      <header class="page-hero" style="--cls-color:#34d399">
        <div class="wrap">
          <span class="hero-eyebrow"><span class="live-dot"></span> Patch 1.0.0 Essentials · Zero Prior PoE Needed</span>
          <h1>New to PoE 2? The 2-Minute Survival Guide</h1>
          <p class="page-hero-desc">
            The 7 universal PoE 2 mechanics every brand-new player wishes they knew before starting Act 1 — including Weapon Swapping, +24 Weapon Set Passive Points, Jeweller's Orbs, and Act Boss Resistances.
          </p>
        </div>
      </header>

      <main class="wrap page-body">
        <section class="page-section">
          <div class="np-flow-grid">
            <div class="np-flow-card">
              <div class="np-flow-head">
                <h3>Support Socket Progression (#1–#5)</h3>
                <span class="badge badge-live">Jeweller's Orbs</span>
              </div>
              <div class="np-flow-steps">
                <div class="np-step"><strong>Base Gem</strong><span>Act 1 · 2 Supports</span></div>
                <span class="np-arrow">→</span>
                <div class="np-step"><strong>Lesser Orb</strong><span>Lv 25+ · 3 Supports</span></div>
                <span class="np-arrow">→</span>
                <div class="np-step"><strong>Greater Orb</strong><span>Lv 45+ · 4 Supports</span></div>
                <span class="np-arrow">→</span>
                <div class="np-step"><strong>Perfect Orb</strong><span>Lv 65+ · 5 Supports</span></div>
              </div>
              <div class="np-flow-foot">Ascendancy skills (e.g. Wild Protector) unlock extra sockets automatically at Lv 40 / 65 / 90 — never spend Jeweller's Orbs on them.</div>
            </div>
            <div class="np-flow-card">
              <div class="np-flow-head">
                <h3>Campaign Spirit Budget (0 → 100 Base)</h3>
                <span class="badge badge-attr">Heralds &amp; Minions</span>
              </div>
              <div class="np-flow-steps">
                <div class="np-step"><strong>Start</strong><span>0 Base Spirit</span></div>
                <span class="np-arrow">→</span>
                <div class="np-step"><strong>Act 1 Freythorn</strong><span>+30 (30 Total)</span></div>
                <span class="np-arrow">→</span>
                <div class="np-step"><strong>Act 3 Azak Bog</strong><span>+30 (60 Total)</span></div>
                <span class="np-arrow">→</span>
                <div class="np-step"><strong>Act 5 Crypt</strong><span>+40 (100 Base)</span></div>
              </div>
              <div class="np-flow-foot">Extra Spirit beyond 100 comes from Rattling Sceptres, Solar Amulets (+Spirit), and endgame Body Armour prefixes.</div>
            </div>
          </div>

          <div class="gloss-bar">
            <span class="gloss-bar-lbl">Hover or focus key terms:</span>
            ${GLOSSARY.map(([, lbl, tip]) => `<span class="gloss-term" tabindex="0" data-tip="${esc(tip)}" title="${esc(tip)}">${esc(lbl)}</span>`).join("")}
          </div>

          <div class="newplayer-grid">
            ${cards.map(c => `
              <article class="newplayer-card">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
                  <span class="badge badge-live">${esc(c.badge)}</span>
                </div>
                <h3>${esc(c.title)}</h3>
                <p style="margin:0;font-size:0.86rem;color:var(--text)">${enrichGlossaryHtml(esc(c.summary))}</p>
                <ul>
                  ${(c.bullets || []).map(b => `<li>${enrichGlossaryHtml(esc(b))}</li>`).join("")}
                </ul>
              </article>
            `).join("")}
          </div>
        </section>

        ${SHOW_COMPANION_PROMO ? `
        <section class="page-section">
          <div class="page-section-head">
            <h2>PoE2 Companion 1.0 — Offline Desktop App</h2>
          </div>
          <div class="dl-card companion-cta-card">
            <div class="dl-row">
              <div class="dl-row-info">
                <strong>PoE2 Companion (Offline Desktop App)</strong>
                <div class="dl-row-meta">All 41 Act-by-Act Guides · Interactive 1.0 Skill Tree · Auto-Tracking Campaign HUD · Instant Gear &amp; Craft Scorer</div>
                <div style="font-size:0.82rem;color:var(--text-dim);margin-top:4px">100% offline, zero login required. Open <b>Build Guides (41) → Sync from Site</b> inside the app anytime to refresh all 41 guides.</div>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button class="btn btn-sm btn-primary" data-copy-text="https://tyrnebula.github.io/poe2-1.0-classes/guides.json">Copy Sync URL</button>
                <a class="btn btn-sm btn-ghost" href="https://github.com/TyrNebula/poe2-1.0-classes/releases" target="_blank" rel="noopener noreferrer">Download Releases ↗</a>
              </div>
            </div>
          </div>
        </section>` : ""}

        ${uf ? `
          <section class="page-section">
            <div class="page-section-head">
              <h2>Grab the NeverSink 1.0 Loot Filter Before You Start</h2>
            </div>
            <div class="dl-card" style="margin-bottom:14px">
              <div class="dl-row">
                <div class="dl-row-info">
                  <strong>${esc(uf.name)}</strong>
                  <div class="dl-row-meta">${esc(uf.filename)} · ${uf.sizeKb} KB</div>
                  <div style="font-size:0.82rem;color:var(--text-dim);margin-top:4px">${esc(uf.description)}</div>
                </div>
                <a class="btn btn-primary" href="${esc(uf.url)}" download="${esc(uf.filename)}">⬇ Download .filter</a>
              </div>
            </div>
            ${renderInstallGuideHtml()}
          </section>
        ` : ""}

        <footer class="site-footer">
          <button class="btn btn-sm btn-ghost" data-go-home="1">← Back to All 10 Classes</button>
          <button class="btn btn-sm btn-primary" data-open-builds="1">Browse ${BUILDS.length} Build Guides →</button>
        </footer>
      </main>
    `;
  }

  function renderRatingBars(r, compact = false) {
    if (!r) return "";
    if (compact) {
      return `<div class="mini-ratings">
        <span>Clear ${r.clear}/5</span><span>Boss ${r.boss}/5</span><span>Tank ${r.tank}/5</span><span>Budget ${r.budget}/5</span>
      </div>`;
    }
    const items = [
      ["Clear Speed", r.clear],
      ["Bossing", r.boss],
      ["Tankiness", r.tank],
      ["Budget / SSF", r.budget],
    ];
    return `<div class="rating-bars">
      ${items.map(([lbl, val]) => `
        <div class="rating-item">
          <div class="rating-head"><span>${lbl}</span><strong>${val}/5</strong></div>
          <div class="rating-bar-track"><span style="width:${val * 20}%"></span></div>
        </div>
      `).join("")}
    </div>`;
  }

  function matchesBuildsPlaystyle(b, ps) {
    if (!ps || ps === "ALL") return true;
    const hay = `${b.title || ""} ${b.subtitle || ""} ${(b.tags || []).join(" ")} ${b.summary || ""}`.toLowerCase();
    if (ps === "Melee") return hay.includes("melee") || hay.includes("slam") || hay.includes("sword") || hay.includes("quarterstaff") || hay.includes("shapeshift") || hay.includes("thorns");
    if (ps === "Caster") return hay.includes("spell") || hay.includes("caster") || hay.includes("dot") || hay.includes("plant") || hay.includes("cold") && !hay.includes("bow") && !hay.includes("crossbow") && !hay.includes("trap");
    if (ps === "Minion") return hay.includes("minion") || hay.includes("companion") || hay.includes("beast");
    if (ps === "Bow/Xbow") return hay.includes("bow") || hay.includes("crossbow") || hay.includes("spear");
    if (ps === "Trap") return hay.includes("trap");
    return true;
  }

  function computeFilteredBuilds() {
    const favs = new Set(getFavorites());
    const bq = (state.buildsSearch || "").trim().toLowerCase();
    return BUILDS.filter(b => {
      if (state.buildsFavOnly && !favs.has(b.slug)) return false;
      if (state.buildsSsfOnly) {
        const tagsLow = (b.tags || []).join(" ").toLowerCase();
        if ((b.ratings?.budget || 0) < 4 && !tagsLow.includes("ssf") && !tagsLow.includes("zero-budget") && !tagsLow.includes("starter")) return false;
      }
      if (!matchesBuildsPlaystyle(b, state.buildsPlaystyleFilter)) return false;
      if (state.buildsClassFilter !== "ALL" && b.className !== state.buildsClassFilter) return false;
      if (state.buildsDiffFilter !== "ALL") {
        if (state.buildsDiffFilter === "Beginner" && !b.difficulty.startsWith("Beginner")) return false;
        if (state.buildsDiffFilter === "Medium" && !b.difficulty.startsWith("Medium")) return false;
        if (state.buildsDiffFilter === "Advanced" && !b.difficulty.startsWith("Advanced") && !b.difficulty.startsWith("Endgame")) return false;
      }
      if (bq) {
        const hay = `${b.title || ""} ${b.subtitle || ""} ${b.className || ""} ${b.primaryAscSlug || ""} ${(b.tags || []).join(" ")} ${b.summary || ""}`.toLowerCase();
        if (!hay.includes(bq)) return false;
      }
      return true;
    });
  }

  function renderBuildCompareView() {
    const picked = state.buildCompareSlugs.map(s => BUILD_BY_SLUG[s]).filter(Boolean);
    const slotSelects = [0, 1, 2].map(idx => {
      const curSlug = picked[idx]?.slug || "";
      return `
        <div class="bcmp-pick-col">
          <label class="cmp-label">Build Slot #${idx + 1}</label>
          <select class="bcmp-select" data-bcmp-pick="${idx}">
            <option value="">${idx < 2 ? "— Select a build —" : "— Optional 3rd build —"}</option>
            ${BUILDS.map(b => `<option value="${esc(b.slug)}" ${b.slug === curSlug ? "selected" : ""}>[${esc(b.tier)}] ${esc(b.title)} (${esc(b.className)})</option>`).join("")}
          </select>
        </div>
      `;
    }).join("");

    if (picked.length < 2) {
      return `
        <div class="dl-card">
          <h3>Side-by-Side Build Comparator</h3>
          <p style="font-size:0.86rem;color:var(--text-dim);margin:4px 0 12px">Pick 2 or 3 builds below (or click <b>+ Compare</b> on any build card) to compare playstyle, SSF budget, leveling smoothness, Spirit budget, and boss vs. clear ratings.</p>
          <div class="bcmp-pick-row">${slotSelects}</div>
        </div>
      `;
    }

    const row = (label, fn) => `
      <tr>
        <th scope="row">${label}</th>
        ${picked.map(b => `<td>${fn(b)}</td>`).join("")}
      </tr>
    `;

    return `
      <div class="dl-card" style="margin-bottom:14px">
        <div class="bcmp-pick-row">${slotSelects}</div>
      </div>
      <div class="table-wrap">
        <table class="data-table bcmp-table">
          <thead>
            <tr>
              <th>Metric</th>
              ${picked.map(b => {
                const cls = CLASS_MAP[b.className];
                const asc = ASC_BY_SLUG[b.primaryAscSlug];
                return `<th>
                  <div style="display:flex;align-items:center;gap:8px;justify-content:space-between;">
                    <span style="color:${cls ? cls.color : 'var(--gold)'}">${esc(b.title)}</span>
                    <button type="button" class="btn btn-sm btn-ghost" data-bcmp="${esc(b.slug)}" title="Remove">×</button>
                  </div>
                  <div style="font-size:0.74rem;font-weight:400;color:var(--text-muted);margin-top:2px;">${esc(b.className)} · ${esc(asc ? asc.name : b.primaryAscSlug)}</div>
                </th>`;
              }).join("")}
            </tr>
          </thead>
          <tbody>
            ${row("1.0 Tier & Difficulty", b => `<span class="badge badge-tier tier-${b.tier}">${b.tier}</span> <span class="badge badge-live">${esc(b.difficulty)}</span>`)}
            ${row("Playstyle Tags", b => (b.tags || []).map(t => `<span class="tag">${esc(t)}</span>`).join(" "))}
            ${row("Clear Speed", b => `<strong>${b.ratings?.clear || "-"}/5</strong>`)}
            ${row("Bossing", b => `<strong>${b.ratings?.boss || "-"}/5</strong>`)}
            ${row("Tankiness", b => `<strong>${b.ratings?.tank || "-"}/5</strong>`)}
            ${row("SSF / Budget Rating", b => `<strong>${b.ratings?.budget || "-"}/5</strong>`)}
            ${row("Leveling Smoothness", b => esc(b.stages?.[0] ? `${b.stages[0].stage}: ${b.stages[0].title}` : b.difficulty))}
            ${row("Damage Type & Scaling", b => esc(b.howDamageScales || b.summary))}
            ${row("Spirit Budget", b => (b.spiritPlan || []).map(sp => `<div><b>${esc(sp.spirit)}:</b> ${esc(sp.skills)}</div>`).join("") || "30–100 Base Spirit")}
            ${row("First Jeweller's", b => esc(b.firstJeweller || "Main Clear Skill"))}
            ${row("Guide Link", b => `<button class="btn btn-sm btn-primary" data-open-build="${esc(b.slug)}">Open Full Guide →</button>`)}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderBuildsResultsHtml(filteredBuilds) {
    if (state.buildsView === "compare") {
      return renderBuildCompareView();
    }
    const favs = new Set(getFavorites());
    const cmpSet = new Set(state.buildCompareSlugs);
    if (state.buildsView === "tiers") {
      const tiers = ["S", "A", "B", "C", "D"];
      const tierDesc = {
        S: "Top Patch 1.0 all-rounders, smoothest clear & bossing",
        A: "Very strong, reliable Patch 1.0 community picks",
        B: "Fun & capable — shines with focus, mechanics, or gear",
        C: "Niche, experimental, or campaign-pivot setups",
        D: "Late-endgame unlock only",
      };
      return tiers.map(t => {
        const items = filteredBuilds.filter(b => b.tier === t);
        if (!items.length) return "";
        return `
          <div class="tier-row">
            <div class="tier-letter tier-${t}">${t}</div>
            <div>
              <div style="font-size:0.78rem;color:var(--text-muted);margin-bottom:10px;">${tierDesc[t]} (${items.length})</div>
              <div class="tier-chips">
                ${items.map(b => {
                  const asc = ASC_BY_SLUG[b.primaryAscSlug];
                  const isFav = favs.has(b.slug);
                  const isCmp = cmpSet.has(b.slug);
                  return `
                    <div class="tier-chip-card" role="button" tabindex="0" data-open-build="${esc(b.slug)}">
                      ${asc ? iconMarkup(asc, "notable-socket-sm") : ""}
                      <div class="tier-chip-info">
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                          <strong>${esc(b.title)}</strong>
                          <div style="display:flex;align-items:center;gap:4px;">
                            <button type="button" class="compare-btn ${isCmp ? "active" : ""}" data-bcmp="${esc(b.slug)}" title="Compare build">${isCmp ? "✓" : "+Cmp"}</button>
                            <button type="button" class="fav-star-btn ${isFav ? "active" : ""}" data-toggle-fav="${esc(b.slug)}" title="Favorite build">${isFav ? "★" : "☆"}</button>
                          </div>
                        </div>
                        <span>${esc(b.className)} · ${esc(asc ? asc.name : "")} · ${esc(b.difficulty)}</span>
                        ${renderRatingBars(b.ratings, true)}
                      </div>
                    </div>
                  `;
                }).join("")}
              </div>
            </div>
          </div>
        `;
      }).join("") || `<div class="empty-state">No builds match those filters.</div>`;
    }
    if (state.buildsView === "cards") {
      return `
        <div class="builds-hub-grid">
          ${filteredBuilds.map(b => {
            const cls = CLASS_MAP[b.className];
            const asc = ASC_BY_SLUG[b.primaryAscSlug];
            const isCmp = cmpSet.has(b.slug);
            return `
              <article class="build-hub-card" style="--cls-color:${cls ? cls.color : 'var(--gold)'}">
                <div style="display:flex;align-items:center;gap:12px">
                  ${asc ? iconMarkup(asc) : ""}
                  <div style="flex:1;min-width:0">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px">
                      <div style="display:flex;flex-wrap:wrap;gap:5px">
                        <span class="badge badge-attr" style="color:${cls ? cls.color : 'var(--gold)'}">${esc(b.className)}</span>
                        <span class="badge badge-live">${esc(b.difficulty)}</span>
                      </div>
                      <div style="display:flex;align-items:center;gap:5px">
                        <button type="button" class="fav-star-btn ${favs.has(b.slug) ? "active" : ""}" data-toggle-fav="${esc(b.slug)}" title="Favorite build">${favs.has(b.slug) ? "★" : "☆"}</button>
                        <span class="badge badge-tier tier-${b.tier}">${b.tier}</span>
                      </div>
                    </div>
                    <h3 style="margin:0;font-family:var(--font-display);font-size:1.1rem">${esc(b.title)}</h3>
                  </div>
                </div>
                <p style="margin:0;font-size:0.85rem;color:var(--text-dim);flex:1">${esc(b.summary)}</p>
                ${renderRatingBars(b.ratings, true)}
                <div style="display:flex;gap:8px;">
                  <button class="btn btn-primary" style="flex:1" data-open-build="${esc(b.slug)}">Open Full Guide →</button>
                  <button type="button" class="compare-btn ${isCmp ? "active" : ""}" data-bcmp="${esc(b.slug)}">${isCmp ? "✓ Comparing" : "+ Compare"}</button>
                </div>
              </article>
            `;
          }).join("")}
        </div>
      `;
    }
    const tierOrder = { S: 1, A: 2, B: 3, C: 4, D: 5 };
    const sorted = [...filteredBuilds].sort((a, b) => {
      const d = state.buildsSortDir;
      switch (state.buildsSortKey) {
        case "title": return a.title.localeCompare(b.title) * d;
        case "class": return a.className.localeCompare(b.className) * d;
        case "clear": return ((b.ratings?.clear || 0) - (a.ratings?.clear || 0)) * d;
        case "boss": return ((b.ratings?.boss || 0) - (a.ratings?.boss || 0)) * d;
        case "tank": return ((b.ratings?.tank || 0) - (a.ratings?.tank || 0)) * d;
        case "budget": return ((b.ratings?.budget || 0) - (a.ratings?.budget || 0)) * d;
        default: return ((tierOrder[a.tier] || 9) - (tierOrder[b.tier] || 9)) * d || a.title.localeCompare(b.title);
      }
    });
    const bth = (col, lbl) => `<th class="${state.buildsSortKey === col ? "is-sorted" : ""}" data-bsort="${col}">${lbl} ${sortArrow(state.buildsSortKey, col, state.buildsSortDir)}</th>`;
    return `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              ${bth("title", "Build Guide")}
              ${bth("class", "Class / Ascendancy")}
              ${bth("tier", "Tier")}
              ${bth("clear", "Clear")}
              ${bth("boss", "Boss")}
              ${bth("tank", "Tank")}
              ${bth("budget", "Budget")}
              <th>Compare</th>
            </tr>
          </thead>
          <tbody>
            ${sorted.map(b => {
              const asc = ASC_BY_SLUG[b.primaryAscSlug];
              const cls = CLASS_MAP[b.className];
              const isCmp = cmpSet.has(b.slug);
              return `
                <tr data-open-build="${esc(b.slug)}">
                  <td>
                    <div class="tbl-asc">
                      ${asc ? iconMarkup(asc, "notable-socket-sm") : ""}
                      <div>
                        <strong style="color:var(--text)">${esc(b.title)}</strong>
                        <div style="font-size:0.74rem;color:var(--text-muted)">${esc(b.difficulty)}</div>
                      </div>
                    </div>
                  </td>
                  <td><span style="color:${cls ? cls.color : 'var(--gold)'};font-weight:600">${esc(b.className)}</span> · ${esc(asc ? asc.name : "")}</td>
                  <td><span class="badge badge-tier tier-${b.tier}">${b.tier}</span></td>
                  <td><strong>${b.ratings?.clear || "-"}/5</strong></td>
                  <td><strong>${b.ratings?.boss || "-"}/5</strong></td>
                  <td><strong>${b.ratings?.tank || "-"}/5</strong></td>
                  <td><strong>${b.ratings?.budget || "-"}/5</strong></td>
                  <td><button type="button" class="compare-btn ${isCmp ? "active" : ""}" data-bcmp="${esc(b.slug)}">${isCmp ? "✓ Added" : "+ Compare"}</button></td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  /* 41-Build Guides & Tier List Hub (#builds) */
  function renderBuildsHub() {
    document.title = `Patch 1.0 Build Guides (${BUILDS.length})`;
    const uf = DATA.universalFilter;
    const favs = new Set(getFavorites());
    const filteredBuilds = computeFilteredBuilds();
    const contentHtml = renderBuildsResultsHtml(filteredBuilds);
    const hasActiveFilter = state.buildsFavOnly || state.buildsSsfOnly || state.buildsPlaystyleFilter !== "ALL" || state.buildsClassFilter !== "ALL" || state.buildsDiffFilter !== "ALL" || !!(state.buildsSearch || "").trim();

    $("#detail-page").innerHTML = `
      <nav class="page-nav">
        <div class="wrap">
          <div class="page-nav-inner">
            <div class="page-breadcrumbs">
              <button class="btn btn-sm btn-ghost" data-go-home="1">← All Classes</button>
              <span class="crumb-sep">/</span>
              <strong style="color:var(--gold-bright)">Build Guides (${BUILDS.length})</strong>
            </div>
            <div class="page-nav-actions">
              <div class="view-switch">
                <button class="view-btn ${state.buildsView === "tiers" ? "active" : ""}" data-bview="tiers">Tier List</button>
                <button class="view-btn ${state.buildsView === "cards" ? "active" : ""}" data-bview="cards">Cards</button>
                <button class="view-btn ${state.buildsView === "table" ? "active" : ""}" data-bview="table">Table</button>
                <button class="view-btn ${state.buildsView === "compare" ? "active" : ""}" data-bview="compare">Compare (${state.buildCompareSlugs.length})</button>
              </div>
              <button class="btn btn-sm btn-ghost" id="page-copy-link">Copy Link</button>
            </div>
          </div>
          <div class="class-switcher">
            <button class="chip ${state.buildsClassFilter === "ALL" ? "active" : ""}" data-bcls="ALL">All Classes (${BUILDS.length})</button>
            ${DATA.classes.map(c => `<button class="chip ${state.buildsClassFilter === c.name ? "active" : ""}" data-bcls="${esc(c.name)}">${esc(c.name)}</button>`).join("")}
          </div>
          <div class="class-switcher" style="padding-top:6px">
            <span class="filter-label" style="align-self:center">Difficulty:</span>
            ${["ALL", "Beginner", "Medium", "Advanced"].map(df => `<button class="chip ${state.buildsDiffFilter === df ? "active" : ""}" data-bdiff="${df}">${df === "ALL" ? "Any" : df}</button>`).join("")}
            <span class="filter-label" style="align-self:center;margin-left:6px">Style:</span>
            ${["ALL", "Melee", "Caster", "Minion", "Bow/Xbow", "Trap"].map(ps => `<button class="chip ${state.buildsPlaystyleFilter === ps ? "active" : ""}" data-bps="${ps}">${ps === "ALL" ? "All" : ps}</button>`).join("")}
            <button class="chip ${state.buildsSsfOnly ? "active" : ""}" data-bssf="1">SSF / Budget (4–5★)</button>
            <button class="chip ${state.buildsFavOnly ? "active" : ""}" data-bfav="1">★ Favorites (${favs.size})</button>
            ${hasActiveFilter ? `<button class="btn btn-sm btn-ghost" data-breset="1">Reset Filters</button>` : ""}
          </div>
          <div class="builds-search-row">
            <input type="search" id="builds-search-input" class="builds-search-input" value="${esc(state.buildsSearch || "")}" placeholder="Search all ${BUILDS.length} builds (e.g. Trapper, Monkey, Cyclone, Minion, Poison)..." autocomplete="off">
          </div>
        </div>
      </nav>

      <header class="page-hero" style="--cls-color:#d9ae5f">
        <div class="wrap">
          <span class="hero-eyebrow"><span class="live-dot"></span> Patch 1.0.0 · Complete Act-by-Act Build Guides</span>
          <h1>Patch 1.0 Build Guides (${BUILDS.length})</h1>
          <p class="page-hero-desc">
            Every Patch 1.0.0 build ranked by Clear Speed, Bossing, Tankiness, and Budget/SSF friendliness. Open any build for Act-by-Act gem links, rotations, damage scaling, weapon swaps, and NeverSink 1.0 filter.
          </p>
        </div>
      </header>

      <main class="wrap page-body">
        <section class="page-section">
          <div class="page-section-head">
            <h2 id="builds-count-hdr">${state.buildsView === "compare" ? `Comparing ${state.buildCompareSlugs.length} Build(s)` : `Showing ${filteredBuilds.length} of ${BUILDS.length} Build Guides`}</h2>
          </div>
          ${state.buildCompareSlugs.length && state.buildsView !== "compare" ? `
            <div class="bcmp-tray">
              <div class="bcmp-tray-items">
                <span class="cmp-label" style="margin:0;">Compare (${state.buildCompareSlugs.length}/3):</span>
                ${state.buildCompareSlugs.map(s => {
                  const bm = BUILD_BY_SLUG[s];
                  return bm ? `<span class="mini-notable-pill">${esc(bm.title)} <button type="button" class="btn-x-mini" data-bcmp="${esc(s)}">×</button></span>` : "";
                }).join("")}
              </div>
              <div style="display:flex;gap:8px;">
                <button class="btn btn-sm btn-primary" data-bcmp-go="1">Compare Side-by-Side →</button>
                <button class="btn btn-sm btn-ghost" data-bcmp-clear="1">Clear</button>
              </div>
            </div>
          ` : ""}
          <div id="builds-results-mount">${contentHtml}</div>
        </section>

        ${SHOW_COMPANION_PROMO ? `
        <section class="page-section">
          <div class="page-section-head">
            <h2>PoE2 Companion 1.0 — Offline Desktop App</h2>
          </div>
          <div class="dl-card companion-cta-card">
            <div class="dl-row">
              <div class="dl-row-info">
                <strong>PoE2 Companion (Offline Desktop App)</strong>
                <div class="dl-row-meta">All 41 Act-by-Act Guides · Interactive 1.0 Skill Tree · Auto-Tracking Campaign HUD · Instant Gear &amp; Craft Scorer</div>
                <div style="font-size:0.82rem;color:var(--text-dim);margin-top:4px">100% offline, zero login required. Open <b>Build Guides (41) → Sync from Site</b> inside the app anytime to refresh all 41 guides.</div>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button class="btn btn-sm btn-primary" data-copy-text="https://tyrnebula.github.io/poe2-1.0-classes/guides.json">Copy Sync URL</button>
                <a class="btn btn-sm btn-ghost" href="https://github.com/TyrNebula/poe2-1.0-classes/releases" target="_blank" rel="noopener noreferrer">Download Releases ↗</a>
              </div>
            </div>
          </div>
        </section>` : ""}

        ${uf ? `
          <section class="page-section">
            <div class="page-section-head">
              <h2>NeverSink 1.0.0 Community Loot Filter (All Classes)</h2>
            </div>
            <div class="dl-card">
              <div class="dl-row">
                <div class="dl-row-info">
                  <strong>${esc(uf.name)}</strong>
                  <div class="dl-row-meta">${esc(uf.filename)} · ${uf.sizeKb} KB</div>
                  <div style="font-size:0.82rem;color:var(--text-dim);margin-top:4px">${esc(uf.description)}</div>
                </div>
                <a class="btn btn-primary" href="${esc(uf.url)}" download="${esc(uf.filename)}">⬇ Download .filter</a>
              </div>
            </div>
          </section>
        ` : ""}

        <section class="page-section" id="sec-install">
          <div class="page-section-head">
            <h2>How to Add the NeverSink 1.0 Loot Filter in Path of Exile 2</h2>
          </div>
          ${renderInstallGuideHtml()}
        </section>

        <footer class="site-footer">
          <button class="btn btn-sm btn-ghost" data-go-home="1">← Back to All 10 Classes</button>
          <span>Path of Exile 2 · Patch 1.0.0 ("Conquerors of Wraeclast") Friend Guide</span>
        </footer>
      </main>
    `;
  }

  /* Full Dedicated Class Page */
  function renderClassPage(cls) {
    if (!cls) return;
    document.title = `${cls.name} — PoE 2 (1.0) Class Guide`;
    const ascs = ASC_LIST.filter(a => a.className === cls.name);
    const totalLive = ascs.reduce((acc, a) => acc + (a.liveShare || 0), 0);

    const switcher = DATA.classes.map(c =>
      `<button class="chip ${c.slug === cls.slug ? "active" : ""}" data-open-class="${esc(c.slug)}">${esc(c.name)}${c.isNew ? " ★" : ""}</button>`
    ).join("");

    $("#detail-page").innerHTML = `
      <nav class="page-nav">
        <div class="wrap">
          <div class="page-nav-inner">
            <div class="page-breadcrumbs">
              <button class="btn btn-sm btn-ghost" data-go-home="1">← All Classes</button>
              <span class="crumb-sep">/</span>
              <strong style="color:${cls.color}">${esc(cls.name)}</strong>
            </div>
            <div class="page-nav-actions">
              ${ascs.length >= 2 ? `<button class="btn btn-sm btn-primary" data-compare-class="${esc(cls.name)}">Compare All ${esc(cls.name)} Ascendancies</button>` : ""}
              <button class="btn btn-sm btn-ghost" id="page-copy-link">Copy Link</button>
            </div>
          </div>
          <div class="class-switcher">${switcher}</div>
        </div>
      </nav>

      <header class="page-hero" style="--cls-color:${cls.color}">
        <div class="wrap">
          <div class="page-hero-flex">
            <div class="page-hero-main">
              <div class="page-hero-emblem">${cls.svg}</div>
              <div>
                <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px">
                  <span class="badge badge-attr">${esc(cls.attribute)}</span>
                  ${cls.isNew ? `<span class="badge badge-new">New in 1.0</span>` : ""}
                  <span class="badge badge-attr">${ascs.length} Ascendancies</span>
                  ${totalLive > 0 ? `<span class="badge badge-live">${totalLive.toFixed(1)}% Combined Live 1.0</span>` : ""}
                </div>
                <h1>${esc(cls.name)}</h1>
                <p class="page-hero-desc">${esc(cls.tagline)}</p>
                ${cls.identityHtml ? `<div style="font-size:0.86rem;color:var(--text-dim)"><strong style="color:var(--gold-bright)">Starting Zone &amp; Identity:</strong> ${cls.identityHtml}</div>` : ""}
              </div>
            </div>
            <aside class="blind-card" style="max-width:380px">
              <div class="blind-card-title">✓ Playing ${esc(cls.name)} Blind</div>
              <p>${esc(cls.noGuideNote)}</p>
            </aside>
          </div>
        </div>
      </header>

      <main class="wrap page-body">
        ${renderBuildPromoFor(cls.name)}
        ${cls.overview && cls.overview.length ? `
          <section class="page-section">
            <div class="page-section-head">
              <h2>${esc(cls.name)} in Patch 1.0.0</h2>
            </div>
            <ul class="build-list">${renderBulletList(cls.overview)}</ul>
          </section>
        ` : ""}

        <section class="page-section">
          <div class="page-section-head">
            <h2>Choose Your ${esc(cls.name)} Ascendancy (${ascs.length})</h2>
            <span style="font-size:0.82rem;color:var(--text-muted)">Click any ascendancy for its full guide &amp; official 1.0 notables</span>
          </div>
          <div class="class-asc-grid" style="--cls-color:${cls.color}">
            ${ascs.map(a => {
              const isCmp = state.compareSlugs.includes(a.slug);
              return `
                <article class="class-asc-card">
                  <div style="display:flex;align-items:center;gap:14px">
                    ${iconMarkup(a)}
                    <div style="flex:1;min-width:0">
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
                        <h3 style="margin:0;font-family:var(--font-display);font-size:1.2rem">${esc(a.name)}</h3>
                        <span class="badge badge-tier tier-${a.consensusTier}">Tier ${a.consensusTier}</span>
                      </div>
                      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:5px">
                        ${a.liveShare ? `<span class="badge badge-live">${a.liveShare.toFixed(1)}% Live 1.0</span>` : ""}
                        <span class="badge badge-attr">${a.notables.length} Official Notables</span>
                        <span class="blind-meter" style="margin-left:auto">Blind ${blindDots(a.quiz.blind)}</span>
                      </div>
                    </div>
                  </div>

                  <p style="margin:0;font-size:0.9rem;color:var(--text-dim)">${esc(a.whatItDoes)}</p>

                  <div class="asc-tags">${a.playstyles.map(t => `<span class="tag">${esc(t)}</span>`).join("")}</div>

                  <div>
                    <div class="cmp-label">Top Build Idea</div>
                    <div style="font-size:0.84rem;color:var(--text-dim)">${esc(a.friendlyBuilds[0] || "")}</div>
                  </div>

                  <div>
                    <div class="cmp-label">Signature 1.0 Notables</div>
                    <div class="class-asc-preview-notables">
                      ${a.notables.slice(0, 4).map(n => `
                        <span class="mini-notable-pill">
                          ${n.icon ? `<img src="${esc(n.icon)}" alt="">` : ""}
                          <span>${esc(n.name)}</span>
                        </span>
                      `).join("")}
                      ${a.notables.length > 4 ? `<span class="mini-notable-pill">+${a.notables.length - 4} more</span>` : ""}
                    </div>
                  </div>

                  <div class="callout callout-warn" style="margin:0;padding:9px 11px;font-size:0.81rem">
                    <strong style="color:var(--warn)">Watch-out:</strong> ${esc(a.friendlyTrap)}
                  </div>

                  <div style="display:flex;gap:8px;margin-top:auto;padding-top:6px">
                    <button class="btn btn-sm btn-primary" style="flex:1" data-open="${esc(a.slug)}">Open Full ${esc(a.name)} Page →</button>
                    <button class="compare-btn ${isCmp ? "active" : ""}" data-compare="${esc(a.slug)}">${isCmp ? "✓ Comparing" : "+ Compare"}</button>
                  </div>
                </article>
              `;
            }).join("")}
          </div>
        </section>

        <footer class="site-footer">
          <span>Path of Exile 2 · Patch 1.0.0 ("Conquerors of Wraeclast") Friend Guide</span>
          <button class="btn btn-sm btn-ghost" data-go-home="1">← Back to All 10 Classes</button>
        </footer>
      </main>
    `;
  }

  /* Unified 3-Tab Master Guide Page (#<asc-slug> & #build/<build-slug>) */
  function renderUnifiedGuidePage(asc, b) {
    if (!asc) return;
    const cls = CLASS_MAP[asc.className];
    const siblingAscs = ASC_LIST.filter(a => a.className === asc.className);
    const isCmp = state.compareSlugs.includes(asc.slug);
    document.title = b ? `${b.title} — PoE 2 (1.0) Master Guide` : `${asc.name} (${cls.name}) — PoE 2 (1.0) Guide`;

    const idx = ASC_LIST.findIndex(a => a.slug === asc.slug);
    const prevAsc = ASC_LIST[(idx - 1 + ASC_LIST.length) % ASC_LIST.length];
    const nextAsc = ASC_LIST[(idx + 1) % ASC_LIST.length];

    const tab = b ? state.masterTab : (state.masterTab === "guide" ? "notables" : state.masterTab);

    const trialPickMap = new Map();
    if (b && b.ascendancyOrder) {
      for (const tr of b.ascendancyOrder) {
        trialPickMap.set(tr.node.toLowerCase(), tr.trial);
      }
    }

    const sortedNotables = [...asc.notables].sort((n1, n2) => {
      const t1 = trialPickMap.get(n1.name.toLowerCase()) || "zzz";
      const t2 = trialPickMap.get(n2.name.toLowerCase()) || "zzz";
      return t1.localeCompare(t2);
    });

    const renderCreditsHtml = () => {
      if (!b || !b.credits) return "";
      return `
        <section class="page-section" id="sec-credits">
          <div class="page-section-head">
            <h2>Sources &amp; Creator Attribution</h2>
          </div>
          <div class="credits-card">
            <div style="font-size:0.88rem;color:var(--text-dim)"><strong style="color:var(--text)">Credits:</strong> ${esc(b.credits.authors)}</div>
            <div class="credits-links">
              ${(b.credits.links || []).map(lk => `<a class="credit-link" href="${esc(lk.url)}" target="_blank" rel="noopener noreferrer">${esc(lk.label)} ↗</a>`).join("")}
            </div>
          </div>
        </section>
      `;
    };

    let tabContent = "";
    if (tab === "guide" && b) {
      const checkedIdxs = getChecklist(b.slug, asc.slug);
      const pIdx = Math.min(state.gemPhaseIdx, (b.gemPhases || []).length - 1);
      const phase = (b.gemPhases || [])[pIdx];

      tabContent = `
        <div class="page-jump-tabs" style="margin-top:0;margin-bottom:20px">
          <button class="btn btn-sm btn-primary" data-scroll-to="sec-act-hub">⚔ Act-by-Act Guide</button>
          <button class="btn btn-sm" data-scroll-to="sec-downloads">⬇ Loot Filter</button>
          <button class="btn btn-sm" data-scroll-to="sec-roadmap">Milestones &amp; Swaps</button>
          <button class="btn btn-sm" data-scroll-to="sec-trials">Trial 1→4</button>
          <button class="btn btn-sm" data-scroll-to="sec-scaling">Scaling &amp; Gear</button>
          <button class="btn btn-sm" data-scroll-to="sec-spirit-tree">Spirit &amp; Tree</button>
          <button class="btn btn-sm" data-scroll-to="sec-faq">FAQ &amp; Checklist</button>
        </div>

        <section class="page-section" id="sec-downloads">
          <div class="page-section-head">
            <h2>${SHOW_COMPANION_PROMO ? "Loot Filter, Companion Sync &amp; Community Sources" : "Loot Filter, Build Exports &amp; Community Sources"}</h2>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              ${SHOW_COMPANION_PROMO ? `<button class="btn btn-sm btn-primary" data-copy-text="${esc(b.slug)}" title="In PoE2 Companion, open Build Guides (41) → Sync from Site">Use in Companion App</button>` : ""}
              <button class="btn btn-sm btn-ghost" data-open-newplayer="1">2-Min Survival &amp; Weapon Swap Guide →</button>
            </div>
          </div>
          <div class="page-two-col">
            <div class="dl-card">
              <h3>NeverSink 1.0.0 Loot Filter (.filter) <span class="badge badge-live">Patch 1.0.0</span></h3>
              ${b.filterFiles.map(f => `
                <div class="dl-row">
                  <div class="dl-row-info">
                    <span class="badge badge-live" style="margin-bottom:4px">${esc(f.stage)}</span>
                    <strong>${esc(f.label)}</strong>
                    <div class="dl-row-meta">${esc(f.filename)} · ${f.sizeKb} KB</div>
                  </div>
                  <a class="btn btn-sm btn-primary" href="${esc(f.url)}" download="${esc(f.filename)}">⬇ Download .filter</a>
                </div>
              `).join("")}
              ${(b.buildFiles && b.buildFiles.length) ? `
                <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border)">
                  <div class="cmp-label" style="margin-bottom:6px">PoE 2 Build Exports (.build)</div>
                  ${b.buildFiles.map(bf => `
                    <div class="dl-row">
                      <div class="dl-row-info">
                        <span class="badge badge-live" style="margin-bottom:4px">${esc(bf.stage)}</span>
                        <strong>${esc(bf.label)}</strong>
                        <div class="dl-row-meta">${esc(bf.filename)} · ${bf.sizeKb} KB</div>
                      </div>
                      <a class="btn btn-sm" href="${esc(bf.url)}" download="${esc(bf.filename)}">⬇ .build</a>
                    </div>
                  `).join("")}
                </div>
              ` : ""}
            </div>
            <div class="dl-card">
              <h3>Community Guide Attribution <span class="badge badge-attr">Sources</span></h3>
              <div style="font-size:0.85rem;color:var(--text-dim)">${esc(b.credits ? b.credits.authors : "")}</div>
              <div class="credits-links" style="margin-top:4px">
                ${(b.credits?.links || []).map(lk => `<a class="credit-link" href="${esc(lk.url)}" target="_blank" rel="noopener noreferrer">${esc(lk.label)} ↗</a>`).join("")}
              </div>
            </div>
          </div>
          <details class="install-accordion">
            <summary>
              <span>First time installing a PoE 2 loot filter? Show 30-second setup guide</span>
              <span style="font-size:0.78rem;color:var(--text-muted)">Click to expand ▾</span>
            </summary>
            ${renderInstallGuideHtml()}
          </details>
        </section>

        ${b.actBrackets && b.actBrackets.length ? (() => {
          const bIdx = Math.min(state.actBracketIdx || 0, b.actBrackets.length - 1);
          const br = b.actBrackets[bIdx];
          const ck = br.checkpoints || {};
          const gf = br.gearFocus || {};
          const guideStyle = state.guideStyle || (localStorage.getItem("poe2_site_guide_style") || "visual");
          const isCompact = guideStyle === "compact";
          const iconTag = (icon, name, cls = "vh-gem-img") => icon
            ? `<img class="${cls}" src="${esc(icon)}" alt="${esc(name)}" loading="lazy">`
            : `<span class="vh-gem-emblem">◆</span>`;
          return `
        <section class="page-section" id="sec-act-hub">
          <div class="page-section-head">
            <h2>Act-by-Act Guide</h2>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <div class="gem-phase-tabs" role="tablist" aria-label="Guide view style" style="margin:0;">
                <button class="gem-phase-btn ${!isCompact ? "active" : ""}" role="tab" aria-selected="${!isCompact}" data-guide-style="visual">Visual Art</button>
                <button class="gem-phase-btn ${isCompact ? "active" : ""}" role="tab" aria-selected="${isCompact}" data-guide-style="compact">Compact</button>
              </div>
            </div>
          </div>
          <div class="gem-phase-tabs" role="tablist" aria-label="Act brackets">
            ${b.actBrackets.map((item, i) => `
              <button class="gem-phase-btn ${i === bIdx ? "active" : ""}" role="tab" aria-selected="${i === bIdx}" data-act-bracket="${i}">${esc(item.label)}</button>
            `).join("")}
          </div>
          ${br.stageSummary ? `<div class="callout callout-info" style="margin-bottom:14px">${esc(br.stageSummary)}</div>` : ""}
          ${isCompact ? `
          <div class="act-hub-grid">
            <div class="dl-card">
              <h3>Act ${esc(br.act)} Targets &amp; Gear</h3>
              <ul class="build-list">
                ${ck.lifeEs ? `<li><strong>Life / ES:</strong> ${esc(ck.lifeEs)}</li>` : ""}
                ${ck.resists ? `<li><strong>Resists:</strong> ${esc(ck.resists)}</li>` : ""}
                ${ck.weapon ? `<li><strong>Weapon:</strong> ${esc(ck.weapon)}</li>` : ""}
                ${gf.armour ? `<li><strong>Armour / Boots:</strong> ${esc(gf.armour)}</li>` : ""}
                ${gf.jewellery ? `<li><strong>Jewellery:</strong> ${esc(gf.jewellery)}</li>` : ""}
                ${gf.runes ? `<li><strong>Runes / Charms:</strong> ${esc(gf.runes)}</li>` : ""}
                ${gf.gamble ? `<li><strong>Gamble:</strong> ${esc(gf.gamble)}</li>` : ""}
                ${br.passivesMilestone ? `<li><strong>Passives:</strong> ${esc(br.passivesMilestone)}</li>` : ""}
              </ul>
              ${br.vendorRegex ? `
                <div style="margin-top:8px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <code class="act-regex-code">${esc(br.vendorRegex)}</code>
                  <button class="btn btn-sm btn-ghost" data-copy-text="${esc(br.vendorRegex)}" title="Paste in-game search bar (Ctrl+F)">Copy Shop Search</button>
                </div>` : ""}
            </div>
            <div class="dl-card">
              <h3>Gems, Spirit &amp; Rotation</h3>
              ${br.spiritAuras && br.spiritAuras.length ? `<div style="font-size:0.84rem;margin-bottom:6px;color:var(--text-dim)"><strong>Spirit (${esc(br.spiritTarget ?? "")}):</strong> ${br.spiritAuras.map(sa => `${esc(sa.name)} (${esc(sa.cost)})`).join(" · ")}</div>` : ""}
              <ul class="build-list">
                ${(br.gems || []).map(g => `<li><strong>${esc(g.skill)}</strong>${(g.supports && g.supports.length) ? ` → ${esc(g.supports.join(" · "))}` : ""}</li>`).join("")}
              </ul>
              ${br.rotations?.clear ? `<p style="font-size:0.84rem;margin:8px 0 4px 0;"><strong>Clear:</strong> ${esc(br.rotations.clear)}</p>` : ""}
              ${br.rotations?.boss ? `<p style="font-size:0.84rem;margin:0;"><strong>Boss:</strong> ${esc(br.rotations.boss)}</p>` : ""}
            </div>
          </div>
          ` : `
          ${br.whatChanges ? `
            <div class="dl-card" style="margin-bottom:12px;">
              <h3>What Changes in This Stage</h3>
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;font-size:0.84rem;">
                ${(br.whatChanges.added || []).length ? `<div><strong style="color:#4ade80;">+ Added:</strong> ${br.whatChanges.added.map(x => `<span class="badge" style="margin:2px 3px 2px 0;border-color:rgba(74,222,128,0.35);">${esc(x)}</span>`).join("")}</div>` : ""}
                ${(br.whatChanges.dropped || []).length ? `<div><strong style="color:#f87171;">− Dropped:</strong> ${br.whatChanges.dropped.map(x => `<span class="badge" style="margin:2px 3px 2px 0;border-color:rgba(248,113,113,0.35);">${esc(x)}</span>`).join("")}</div>` : ""}
              </div>
              ${br.whatChanges.ascendancy ? `<div style="font-size:0.84rem;margin-top:8px;"><strong>Ascendancy Impact:</strong> ${esc(br.whatChanges.ascendancy)}</div>` : ""}
              ${br.whatChanges.spiritShift ? `<div style="font-size:0.84rem;margin-top:4px;color:var(--text-dim);"><strong>Spirit Shift:</strong> ${esc(br.whatChanges.spiritShift)}</div>` : ""}
            </div>` : ""}
          <div class="dl-card" style="margin-bottom:12px;">
            <h3>Action Bar &amp; Linked Gem Chains (${esc(br.label)})</h3>
            ${br.actionBar && br.actionBar.length ? `
              <div class="vh-action-row">
                ${br.actionBar.map(ab => `
                  <div class="vh-key-tile">
                    <span class="vh-keycap">${esc(ab.key)}</span>
                    ${iconTag(ab.icon, ab.skill, "vh-gem-img")}
                    <div class="vh-key-meta">
                      <div class="vh-key-skill">${esc(ab.skill)}</div>
                      ${ab.role ? `<div class="vh-key-role">${esc(ab.role)}</div>` : ""}
                    </div>
                  </div>
                `).join("")}
              </div>` : ""}
            ${br.spiritAuras && br.spiritAuras.length ? `
              <div class="vh-spirit-row">
                <span class="vh-sub-lbl">Spirit (${esc(br.spiritTarget ?? "")}):</span>
                ${br.spiritAuras.map(sa => `
                  <span class="vh-aura-pill">
                    ${iconTag(sa.icon, sa.name, "vh-gem-img-sm")}
                    <span><b>${esc(sa.name)}</b> <small>(${esc(sa.cost)})</small></span>
                  </span>
                `).join("")}
              </div>` : ""}
            ${(br.spiritBreakdown && br.spiritBreakdown.length) || br.weaponSwap ? `
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:8px;margin:8px 0 10px 0;">
                ${(br.spiritBreakdown && br.spiritBreakdown.length) ? `
                  <div class="callout" style="margin:0;padding:8px 10px;font-size:0.8rem;">
                    <strong>Spirit Budget (${esc(br.spiritTarget ?? 0)} Base Target):</strong>
                    <ul style="margin:4px 0 0 16px;padding:0;">
                      ${br.spiritBreakdown.map(sb => `<li><b>${esc(sb.name)}</b> (${esc(sb.cost)})${sb.note ? ` — <span style="color:var(--text-dim)">${esc(sb.note)}</span>` : ""}</li>`).join("")}
                    </ul>
                  </div>` : ""}
                ${br.weaponSwap ? `
                  <div class="callout" style="margin:0;padding:8px 10px;font-size:0.8rem;">
                    <strong>Weapon Swap (Set I / Set II):</strong>
                    <div style="margin-top:4px;color:var(--text-dim);">${esc(br.weaponSwap)}</div>
                  </div>` : ""}
              </div>` : ""}
            <div class="vh-gem-chains">
              ${(() => {
                const isSpiritSkill = (g) => String(g.role || "").toLowerCase().includes("spirit") || Number(g.meta?.spirit || 0) > 0;
                const activeGems = (br.gems || []).filter(g => !isSpiritSkill(g));
                const spiritGems = (br.gems || []).filter(g => isSpiritSkill(g));
                const renderGemChain = (g) => {
                  const sups = g.supports || [];
                  const sIcons = g.supportIcons || [];
                  const sMeta = g.supportMeta || [];
                  const sPrios = g.supportPriorities || [];
                  const gmAttr = g.meta?.attr || "hybrid";
                  const gmBadge = g.meta?.levelReq ? `Lv ${g.meta.levelReq} · ${g.meta.actUnlock || ""}${g.meta.spirit ? ` · ${g.meta.spirit} Spirit` : ""}` : "";
                  return `
                    <div class="vh-gem-chain-row attr-${esc(gmAttr)}">
                      <div class="vh-active-gem">
                        ${iconTag(g.icon, g.skill, "vh-gem-img")}
                        <div>
                          <div class="vh-gem-name">${esc(g.skill)} ${gmBadge ? `<span class="vh-lvl-pill">${esc(gmBadge)}</span>` : ""}</div>
                          ${g.role ? `<div class="vh-gem-role">${esc(g.role)}</div>` : ""}
                        </div>
                      </div>
                      ${sups.length ? `<span class="vh-link-bar">━</span>` : ""}
                      <div class="vh-supports-wrap">
                        ${sups.map((sp, idx) => {
                          const sm = sMeta[idx] || {};
                          const sAttr = sm.attr || "hybrid";
                          const sLvl = sm.levelReq ? `Lv ${sm.levelReq}` : "";
                          const prio = sPrios[idx] || `#${idx + 1}`;
                          return `
                          <span class="vh-support-pill attr-${esc(sAttr)}">
                            <span class="vh-prio-pill">${esc(prio)}</span>
                            ${iconTag(sIcons[idx] || "", sp, "vh-gem-img-sm")}
                            <span>${esc(sp)}</span>
                            ${sLvl ? `<span class="vh-lvl-pill">${esc(sLvl)}</span>` : ""}
                          </span>`;
                        }).join("")}
                      </div>
                    </div>`;
                };
                return `
                  ${activeGems.length ? `<div class="vh-group-hdr">Active &amp; Utility Skill Links (${activeGems.length})</div>${activeGems.map(renderGemChain).join("")}` : ""}
                  ${spiritGems.length ? `<div class="vh-group-hdr" style="margin-top:8px;">Spirit Buffs &amp; Companions (${spiritGems.length})</div>${spiritGems.map(renderGemChain).join("")}` : ""}
                `;
              })()}
            </div>
          </div>
          <div class="act-hub-grid">
            <div class="dl-card">
              <h3>Survival &amp; Readiness Targets</h3>
              <ul class="build-list">
                ${ck.lifeEs ? `<li><strong>Life / ES:</strong> ${esc(ck.lifeEs)}</li>` : ""}
                ${ck.resists ? `<li><strong>Resists:</strong> ${esc(ck.resists)}</li>` : ""}
                ${ck.weapon ? `<li><strong>Weapon Target:</strong> ${esc(ck.weapon)}</li>` : ""}
                ${br.spiritTarget != null ? `<li><strong>Spirit Target:</strong> ${esc(br.spiritTarget)} Spirit</li>` : ""}
                ${ck.note ? `<li><strong>Act Note:</strong> ${esc(ck.note)}</li>` : ""}
              </ul>
              ${br.passivesMilestone ? `<div style="margin-top:8px;font-size:0.84rem;color:var(--text-dim)"><strong>Passive Milestone:</strong> ${esc(br.passivesMilestone)}</div>` : ""}
            </div>
            <div class="dl-card">
              <h3>Act ${esc(br.act)} Gear &amp; Stat Priorities</h3>
              <ul class="build-list">
                ${gf.weapon ? `<li><strong>Weapon:</strong> ${esc(gf.weapon)}</li>` : ""}
                ${gf.armour ? `<li><strong>Armour / Boots:</strong> ${esc(gf.armour)}</li>` : ""}
                ${gf.jewellery ? `<li><strong>Jewellery:</strong> ${esc(gf.jewellery)}</li>` : ""}
                ${gf.runes ? `<li><strong>Runes / Charms:</strong> ${esc(gf.runes)}</li>` : ""}
                ${gf.gamble ? `<li><strong>Gamble Priority:</strong> ${esc(gf.gamble)}</li>` : ""}
              </ul>
              ${br.vendorRegex ? `
                <div style="margin-top:10px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <code class="act-regex-code">${esc(br.vendorRegex)}</code>
                  <button class="btn btn-sm btn-ghost" data-copy-text="${esc(br.vendorRegex)}" title="Paste in-game search bar (Ctrl+F)">Copy Shop Search</button>
                </div>` : ""}
            </div>
          </div>
          ${(br.ssfBaseline || (br.opportunisticUpgrades && br.opportunisticUpgrades.length)) ? `
            <div class="act-hub-grid" style="margin-top:12px;">
              ${br.ssfBaseline ? `
                <div class="dl-card">
                  <h3>SSF / League-Start Baseline</h3>
                  <p style="font-size:0.84rem;margin:0;color:var(--text-dim);line-height:1.45;">${esc(br.ssfBaseline)}</p>
                </div>` : ""}
              ${(br.opportunisticUpgrades && br.opportunisticUpgrades.length) ? `
                <div class="dl-card">
                  <h3>Optional / Opportunistic Upgrades</h3>
                  <ul class="build-list" style="margin:0;">
                    ${br.opportunisticUpgrades.map(op => `<li><strong>${esc(op.item)}</strong>${op.condition ? ` <span class="badge">${esc(op.condition)}</span>` : ""}${op.why ? ` — ${esc(op.why)}` : ""}</li>`).join("")}
                  </ul>
                </div>` : ""}
            </div>` : ""}
          ${(br.slotPriorities && br.slotPriorities.length) ? `
            <div class="dl-card" style="margin-top:12px;">
              <h3>Slot-by-Slot Gear &amp; Stat Priorities (Act ${esc(br.act)})</h3>
              <div class="vh-slot-grid">
                ${br.slotPriorities.map(sp => `
                  <div class="vh-slot-card">
                    <div class="vh-slot-title">${esc(sp.slot)}</div>
                    <ol class="vh-slot-stats">
                      ${(sp.stats || []).map(st => `<li>${esc(st)}</li>`).join("")}
                    </ol>
                    ${sp.note ? `<div class="vh-slot-note">${esc(sp.note)}</div>` : ""}
                  </div>
                `).join("")}
              </div>
            </div>` : ""}
          ${(b.uniquesShowcase && b.uniquesShowcase.length) || (b.craftRecipes && b.craftRecipes.length) ? `
            <div class="act-hub-grid" style="margin-top:12px;">
              ${b.uniquesShowcase && b.uniquesShowcase.length ? `
                <div class="dl-card">
                  <h3>Unique &amp; Key Gear Showcase</h3>
                  <div class="vh-item-grid">
                    ${b.uniquesShowcase.map(u => `
                      <div class="vh-item-card">
                        ${u.icon ? `<img class="vh-item-img" src="${esc(u.icon)}" alt="${esc(u.name)}" loading="lazy">` : `<span class="vh-gem-emblem">★</span>`}
                        <div>
                          <div style="font-weight:600;font-size:0.86rem;">
                            ${esc(u.name)} <span class="badge badge-attr">${esc(u.slot || u.baseType)}</span>
                            ${u.ninjaPct ? `<span class="badge" style="color:var(--gold,#e6c27a);border-color:rgba(230,194,122,0.45);margin-left:3px;">${esc(u.ninjaPct)}</span>` : ""}
                          </div>
                          <div style="font-size:0.78rem;color:var(--text-dim);margin-top:2px;">${esc(u.why)}</div>
                          <div style="font-size:0.74rem;color:var(--text-muted);margin-top:2px;"><b>Budget:</b> ${esc(u.budgetAlt)}</div>
                        </div>
                      </div>
                    `).join("")}
                  </div>
                </div>` : ""}
              ${b.craftRecipes && b.craftRecipes.length ? `
                <div class="dl-card">
                  <h3>SSF / Trade Craft Recipes</h3>
                  ${b.craftRecipes.map((cr, idx) => `
                    <details ${idx === 0 ? "open" : ""} style="margin-bottom:8px;">
                      <summary style="cursor:pointer;font-weight:600;font-size:0.86rem;">${esc(cr.slot)} — <span style="color:var(--gold,#e6c27a)">${esc(cr.goal)}</span></summary>
                      <ol style="margin:6px 0 0 18px;padding:0;font-size:0.8rem;color:var(--text-dim);line-height:1.45;">
                        ${(cr.steps || []).map(st => `<li>${esc(st)}</li>`).join("")}
                      </ol>
                    </details>
                  `).join("")}
                </div>` : ""}
            </div>` : ""}
          ${(b.brickMods || (b.videoChapters && b.videoChapters.length)) ? `
            <div class="act-hub-grid" style="margin-top:12px;">
              ${b.brickMods ? `
                <div class="dl-card">
                  <h3>Waystone Brick Mods (Avoid on Waystones)</h3>
                  <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
                    ${(b.brickMods.avoid || []).map(m => `<span class="vh-danger-pill">✕ ${esc(m)}</span>`).join("")}
                  </div>
                  ${b.brickMods.waystoneRegex ? `
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                      <code class="act-regex-code">${esc(b.brickMods.waystoneRegex)}</code>
                      <button class="btn btn-sm btn-ghost" data-copy-text="${esc(b.brickMods.waystoneRegex)}" title="Paste in-game Waystone stash search (Ctrl+F)">Copy Waystone Filter</button>
                    </div>` : ""}
                </div>` : ""}
              ${b.videoChapters && b.videoChapters.length ? `
                <div class="dl-card">
                  <h3>Creator Guides &amp; Timestamped Videos</h3>
                  <div style="display:flex;flex-direction:column;gap:8px;">
                    ${b.videoChapters.map(vc => `
                      <div>
                        <a class="btn btn-sm btn-ghost" href="${esc(vc.url)}" target="_blank" rel="noreferrer">${vc.kind === "video" ? "▶ " : ""}${esc(vc.label)} ↗</a>
                        ${vc.chapters && vc.chapters.length ? `
                          <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:5px;">
                            ${vc.chapters.map(ch => `<a class="vh-chapter-pill" href="${esc(ch.url)}" target="_blank" rel="noreferrer"><b>${esc(ch.time)}</b> ${esc(ch.label)}</a>`).join("")}
                          </div>` : ""}
                      </div>
                    `).join("")}
                  </div>
                </div>` : ""}
            </div>` : ""}
          ${b.poeNinjaMeta && (b.poeNinjaMeta.topSkills?.length || b.poeNinjaMeta.topKeystones?.length) ? `
            <div class="dl-card" style="margin-top:12px;">
              <h3>Live poe.ninja 1.0 Snapshot · ${esc(b.poeNinjaMeta.ascName)} (${esc(b.poeNinjaMeta.share || "")} of ${(DATA.liveMeta?.total || b.poeNinjaMeta.leagueChars || 89421).toLocaleString()} chars)</h3>
              <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;">
                ${(b.poeNinjaMeta.topSkills || []).map(s => `<span class="badge badge-attr">Skill: ${esc(s.name)} (${esc(s.pct)})</span>`).join("")}
                ${(b.poeNinjaMeta.topKeystones || []).map(k => `<span class="badge">Keystone: ${esc(k.name)} (${esc(k.pct)})</span>`).join("")}
              </div>
              ${(b.poeNinjaMeta.lineageSupports || []).length ? `<div style="font-size:0.76rem;color:var(--text-muted);margin-top:6px;"><b>Top 1.0 Lineage Supports:</b> ${esc(b.poeNinjaMeta.lineageSupports.join(" · "))}</div>` : ""}
            </div>` : ""}
          ${(() => {
            const tp = b.actTreePreview;
            if (!tp || !tp.bounds || !tp.stages) return "";
            const isEndgame = String(br.id || "").includes("endgame") || Number(br.maxLvl || 0) >= 90;
            const actKey = isEndgame ? "endgame" : (br.act <= 6 ? `act${br.act}` : "endgame");
            const stg = tp.stages[actKey] || tp.stages.endgame || tp.stages.act4;
            if (!stg || !stg.pts || !stg.pts.length) return "";
            const [bx0, by0, bx1, by1] = tp.bounds;
            const vb = `${bx0} ${by0} ${Math.max(100, bx1 - bx0)} ${Math.max(100, by1 - by0)}`;
            const rScale = Math.max(18, (bx1 - bx0) * 0.012);
            const dots = stg.pts.map(([nx, ny, kind, label]) => {
              const fill = kind === "keystone" ? "#f59e0b" : (kind === "notable" ? "#d9ae5f" : (kind === "start" ? "#34d399" : "#64748b"));
              const r = kind === "keystone" ? rScale * 1.55 : (kind === "notable" ? rScale * 1.15 : (kind === "start" ? rScale * 1.7 : rScale * 0.45));
              return `<circle cx="${nx}" cy="${ny}" r="${r.toFixed(1)}" fill="${fill}" opacity="${kind === "small" ? "0.65" : "0.95"}">${label ? `<title>${esc(label)}</title>` : ""}</circle>`;
            }).join("");
            return `
              <div class="dl-card" style="margin-top:12px;">
                <h3>Passive Tree Snapshot · Act ${esc(br.act)} (${stg.count} Allocated Nodes)</h3>
                <div class="tree-preview-wrap">
                  <svg class="tree-preview-svg" viewBox="${vb}" preserveAspectRatio="xMidYMid meet">${dots}</svg>
                  <div>
                    <div style="font-size:0.8rem;color:var(--text-dim);margin-bottom:6px;">Key allocated Notables &amp; Keystones at this stage:</div>
                    <div style="display:flex;flex-wrap:wrap;gap:5px;">
                      ${(stg.notables || []).map(nm => `<span class="badge">${esc(nm)}</span>`).join("") || `<span class="badge">Pathing starter travel nodes</span>`}
                    </div>
                  </div>
                </div>
              </div>`;
          })()}
          ${(br.rotations?.clear || br.rotations?.boss || (br.removeNow && br.removeNow.length)) ? `
            <div class="dl-card" style="margin-top:12px;">
              <h3>Rotation &amp; Swap / Drop Triggers</h3>
              ${br.rotations?.clear ? `<p style="font-size:0.86rem;margin:0 0 8px 0;"><strong>Clear:</strong> ${esc(br.rotations.clear)}</p>` : ""}
              ${br.rotations?.boss ? `<p style="font-size:0.86rem;margin:0 0 8px 0;"><strong>Boss:</strong> ${esc(br.rotations.boss)}</p>` : ""}
              ${br.removeNow && br.removeNow.length ? `
                <div class="callout callout-warn" style="margin-top:8px;font-size:0.83rem;">
                  <strong>Swap / Retire Now:</strong>
                  <ul style="margin:4px 0 0 16px;padding:0;">
                    ${br.removeNow.map(rm => `<li><strong>${esc(rm.name)}:</strong> ${esc(rm.why)}</li>`).join("")}
                  </ul>
                </div>` : ""}
            </div>` : ""}
          `}
        </section>`;
        })() : ""}

        <section class="page-section" id="sec-roadmap">
          <div class="page-section-head">
            <h2>Milestones &amp; Swaps</h2>
          </div>
          <div class="stages-grid">
            ${b.stages.map(st => `
              <div class="stage-card">
                <span class="badge badge-attr">${esc(st.stage)}</span>
                <h4>${esc(st.title)}</h4>
                <p>${esc(st.body)}</p>
              </div>
            `).join("")}
          </div>
          ${b.swapTriggers && b.swapTriggers.length ? `
            <div class="swap-list">
              ${b.swapTriggers.map(sw => `
                <div class="swap-row">
                  <div class="swap-when">${esc(sw.when)}</div>
                  <div style="color:var(--text-dim)">${esc(sw.action)}</div>
                </div>
              `).join("")}
            </div>
          ` : ""}
        </section>

        ${b.ascendancyOrder && b.ascendancyOrder.length ? `
          <section class="page-section" id="sec-trials">
            <div class="page-section-head">
              <h2>Ascendancy Point Order (Trial 1 → Trial 4)</h2>
              <button class="btn btn-sm btn-ghost" data-master-tab="notables">View All ${asc.notables.length} Official Notables →</button>
            </div>
            <div class="trial-grid">
              ${b.ascendancyOrder.map(tr => `
                <div class="trial-card">
                  <div class="trial-card-head">
                    <div class="notable-socket notable-socket-sm">
                      ${tr.icon ? `<img src="${esc(tr.icon)}" alt="${esc(tr.node)}" loading="lazy">` : `<span style="color:var(--gold);font-size:0.75rem">★</span>`}
                    </div>
                    <div>
                      <span class="badge badge-attr" style="margin-bottom:3px">${esc(tr.trial)}</span>
                      <div class="trial-node-name">${esc(tr.node)}</div>
                    </div>
                  </div>
                  <p class="trial-note">${esc(tr.note)}</p>
                  ${tr.stats && tr.stats.length ? `
                    <details class="trial-stats-details">
                      <summary>Show 1.0 stats ▾</summary>
                      <ul>${tr.stats.map(s => `<li>${esc(s)}</li>`).join("")}</ul>
                    </details>
                  ` : ""}
                </div>
              `).join("")}
            </div>
          </section>
        ` : ""}

        ${phase ? `
          <details class="install-accordion" id="sec-gems" style="margin-bottom:20px">
            <summary>
              <span>Full Gem Progression (${b.gemPhases.length} Phases)</span>
              <span style="font-size:0.78rem;color:var(--text-muted)">Click to expand ▾</span>
            </summary>
            <div style="padding-top:12px">
              <div class="gem-phase-tabs">
                ${b.gemPhases.map((gp, i) => `
                  <button class="gem-phase-btn ${i === pIdx ? "active" : ""}" data-gem-phase="${i}">${esc(gp.label)}</button>
                `).join("")}
              </div>
              ${phase.note ? `<div class="callout callout-info" style="margin-bottom:14px">${esc(phase.note)}</div>` : ""}
              <div class="gem-links-list">
                ${phase.links.map(lk => `
                  <div class="gem-link-row">
                    <div class="gem-active-box">
                      ${lk.icon ? `<img class="gem-icon" src="${esc(lk.icon)}" alt="${esc(lk.skill)}" loading="lazy">` : `<div class="gem-icon" style="display:grid;place-items:center;color:var(--gold);font-size:0.75rem">◆</div>`}
                      <div>
                        <div class="gem-active-name">${esc(lk.skill)}</div>
                        ${lk.role ? `<div class="gem-active-role">${esc(lk.role)}</div>` : ""}
                      </div>
                    </div>
                    <span class="gem-arrow">${lk.supports.length ? "→" : "·"}</span>
                    <div class="gem-supports">
                      ${lk.supports.length ? lk.supports.map(sp => `
                        <span class="gem-support-pill">
                          ${sp.icon ? `<img class="gem-icon-sm" src="${esc(sp.icon)}" alt="" loading="lazy">` : ""}
                          <span>${esc(sp.name)}</span>
                        </span>
                      `).join("") : `<span style="font-size:0.8rem;color:var(--text-muted)">No support gems required</span>`}
                    </div>
                  </div>
                `).join("")}
              </div>
            </div>
          </details>
        ` : ""}

        ${b.howDamageScales || b.firstJeweller ? `
          <section class="page-section" id="sec-scaling">
            <div class="page-section-head">
              <h2>How Your Damage Scales &amp; First Jeweller's Orb (3/4-Support)</h2>
            </div>
            <div class="scaling-grid">
              ${b.howDamageScales ? `
                <div class="dl-card">
                  <h3>What Actually Scales Your DPS</h3>
                  <ul class="build-list">
                    ${b.howDamageScales.map(s => `<li>${esc(s)}</li>`).join("")}
                  </ul>
                </div>
              ` : ""}
              <div class="dl-card">
                <h3>First Jeweller's Orb Priority (3-Support / 4-Support)</h3>
                <div class="callout callout-good" style="margin:0;font-size:0.86rem">
                  ${esc(b.firstJeweller || "")}
                </div>
                ${b.upgradeOrder ? `
                  <div style="margin-top:4px">
                    <div class="cmp-label">Endgame Upgrade Order</div>
                    <ol class="upgrade-steps">
                      ${b.upgradeOrder.map(u => `<li>${esc(u)}</li>`).join("")}
                    </ol>
                  </div>
                ` : ""}
              </div>
            </div>
          </section>
        ` : ""}

        ${b.rotations && b.rotations.length ? `
          <details class="guide-collapse" id="sec-rotation">
            <summary>
              <span>Full Build Reference: Clear &amp; Boss Rotation</span>
              <span style="font-size:0.78rem;color:var(--text-muted)">Click to expand ▾</span>
            </summary>
            <div class="rotation-grid">
              ${b.rotations.map(rot => `
                <div class="rotation-card">
                  <h3>${esc(rot.label)}</h3>
                  <ol>
                    ${rot.steps.map(st => `<li>${esc(st)}</li>`).join("")}
                  </ol>
                </div>
              `).join("")}
            </div>
          </details>
        ` : ""}

        ${b.spiritPlan && b.spiritPlan.length ? `
          <section class="page-section" id="sec-spirit-tree">
            <div class="page-section-head">
              <h2>Spirit Progression &amp; Passive Tree Priorities</h2>
              <span style="font-size:0.8rem;color:var(--text-muted)">Act 1 Freythorn (+30) · Act 3 (+30) · Act 5 (+40)</span>
            </div>
            <div class="spirit-grid" style="margin-bottom:20px">
              ${b.spiritPlan.map(sp => `
                <div class="spirit-card">
                  <strong>${esc(sp.spirit)}</strong>
                  <span>${esc(sp.skills)}</span>
                </div>
              `).join("")}
            </div>
            ${b.treePriorities ? `
              <div class="page-two-col">
                <div class="dl-card">
                  <h3>Passive Tree Priorities (What to Path Toward)</h3>
                  <ul class="build-list">
                    ${b.treePriorities.pathToward.map(pt => `<li>${esc(pt)}</li>`).join("")}
                  </ul>
                </div>
                <div class="dl-card">
                  <h3>Keystones &amp; Tree Notes</h3>
                  <ul class="build-list">
                    ${b.treePriorities.keystones.map(ks => `<li>${esc(ks)}</li>`).join("")}
                  </ul>
                </div>
              </div>
            ` : ""}
            ${b.weaponSwap ? `
              <div class="swap-node-card">
                <h3>⚔ Weapon Swap &amp; +24 Weapon Set Passive Points</h3>
                <div style="font-size:0.85rem;color:var(--text-dim)">${esc(b.weaponSwap)}</div>
              </div>
            ` : ""}
          </section>
        ` : ""}

        ${b.gearCheatSheet ? `
          <details class="guide-collapse" id="sec-gear">
            <summary>
              <span>Full Build Reference: Slot Gear, Vendor Search Filter &amp; 1.0 Charms</span>
              <span style="font-size:0.78rem;color:var(--text-muted)">Click to expand ▾</span>
            </summary>
            <div class="page-two-col">
              <div class="gear-sheet">
                <div class="gear-row"><div class="gear-slot">Weapon</div><div class="gear-val">${esc(b.gearCheatSheet.weapon)}</div></div>
                <div class="gear-row"><div class="gear-slot">Armour</div><div class="gear-val">${esc(b.gearCheatSheet.armour)}</div></div>
                ${b.gearCheatSheet.gloves ? `<div class="gear-row"><div class="gear-slot">Gloves</div><div class="gear-val">${esc(b.gearCheatSheet.gloves)}</div></div>` : ""}
                ${b.gearCheatSheet.belt ? `<div class="gear-row"><div class="gear-slot">Belt</div><div class="gear-val">${esc(b.gearCheatSheet.belt)}</div></div>` : ""}
                <div class="gear-row"><div class="gear-slot">Jewellery</div><div class="gear-val">${esc(b.gearCheatSheet.jewellery)}</div></div>
                <div class="gear-row"><div class="gear-slot">Runes</div><div class="gear-val">${esc(b.gearCheatSheet.runes)}</div></div>
                <div class="gear-row"><div class="gear-slot">Key Uniques</div><div class="gear-val">${esc(b.gearCheatSheet.uniques)}</div></div>
              </div>
              ${b.defensesAndCharms ? `
                <div class="dl-card">
                  <h3>Defenses, Flasks &amp; Patch 1.0 Charms</h3>
                  <div style="font-size:0.86rem;color:var(--text-dim)"><strong style="color:var(--text)">Main Defense Layer:</strong> ${esc(b.defensesAndCharms.layer)}</div>
                  <div>
                    <div class="cmp-label">Recommended 1.0 Charms (Up to 6 Slots)</div>
                    <div class="charm-pills">
                      ${b.defensesAndCharms.charms.map(ch => `<span class="charm-pill">${esc(ch)}</span>`).join("")}
                    </div>
                  </div>
                  <div class="callout callout-good" style="margin:0;font-size:0.84rem">
                    <strong style="color:var(--good);display:block;margin-bottom:3px">Flask &amp; Sustain Tip</strong>
                    ${esc(b.defensesAndCharms.flaskTip)}
                  </div>
                </div>
              ` : ""}
            </div>
            ${b.vendorRegex ? `
              <div class="regex-box">
                <div class="regex-box-head">
                  <strong>🔍 ${esc(b.vendorRegex.label)} (Paste into Town Vendors)</strong>
                  <button class="btn btn-sm btn-primary" data-copy-text="${esc(b.vendorRegex.regex)}" title="Paste in-game vendor search bar (Ctrl+F)">Copy Vendor Search Filter</button>
                </div>
                <div class="path-copy-box" style="margin:6px 0">
                  <code>${esc(b.vendorRegex.regex)}</code>
                </div>
                <div style="font-size:0.82rem;color:var(--text-dim)">${esc(b.vendorRegex.tip)}</div>
              </div>
            ` : ""}
          </details>
        ` : ""}

        <section class="page-section" id="sec-faq">
          <div class="page-section-head">
            <h2>Common Mistakes, Anti-Synergies &amp; Campaign Checklist</h2>
          </div>
          ${b.faq && b.faq.length ? `
            <div class="faq-list">
              ${b.faq.map(item => `
                <div class="faq-item">
                  <h4>${esc(item.q)}</h4>
                  <p>${esc(item.a)}</p>
                </div>
              `).join("")}
            </div>
          ` : ""}
          <div class="callout callout-warn" style="margin-bottom:20px">
            <strong style="color:var(--warn);display:block;margin-bottom:6px">Important Watch-Outs / Don't Miss</strong>
            <ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:4px">
              ${b.watchOuts.map(w => `<li>${esc(w)}</li>`).join("")}
            </ul>
          </div>

          ${(() => {
            const checklistRows = (b.permanentRewards && b.permanentRewards.length)
              ? b.permanentRewards.map(r => `Act ${r.act}: ${r.zone} — ${r.reward}`)
              : CAMPAIGN_MILESTONES;
            return `
          <div class="dl-card">
            <h3>
              <span>Acts 1–6 Permanent Quest Rewards, Spirit &amp; Trials (${checkedIdxs.length}/${checklistRows.length})</span>
              <button class="btn btn-sm btn-ghost" data-chk-reset="1">Reset</button>
            </h3>
            <div class="checklist-grid">
              ${checklistRows.map((label, i) => {
                const isDone = checkedIdxs.includes(i);
                return `
                  <button class="check-item ${isDone ? "checked" : ""}" data-chk-idx="${i}" aria-pressed="${isDone}">
                    <span class="check-box">✓</span>
                    <span class="check-text">${esc(label)}</span>
                  </button>
                `;
              }).join("")}
            </div>
          </div>`;
          })()}
        </section>

        ${renderCreditsHtml()}
      `;
    } else if (tab === "notables") {
      tabContent = `
        <section class="page-section" id="sec-notables">
          <div class="page-section-head">
            <h2>Official Patch 1.0.0 Ascendancy Notables (${asc.notables.length})</h2>
            <span style="font-size:0.8rem;color:var(--text-muted)">Recommended Trial 1–4 picks are highlighted &amp; pinned first</span>
          </div>
          <div class="notables-grid">
            ${sortedNotables.map(n => {
              const pickTrial = trialPickMap.get(n.name.toLowerCase());
              return `
                <div class="notable-card ${pickTrial ? "trial-pick-highlight" : ""}">
                  <div class="notable-socket notable-socket-sm">
                    ${n.icon ? `<img src="${esc(n.icon)}" alt="${esc(n.name)}" loading="lazy">` : `<span style="font-size:0.7rem;color:var(--gold)">★</span>`}
                  </div>
                  <div class="notable-info">
                    <div class="notable-title-row">
                      <span class="notable-name">${esc(n.name)}</span>
                      ${pickTrial ? `<span class="badge badge-tier tier-S">${esc(pickTrial)} Pick</span>` : ""}
                      ${n.grantedSkill ? `<span class="badge badge-new">Grants Skill</span>` : ""}
                      ${n.isOverride ? `<span class="badge badge-live">Abyssal Override</span>` : ""}
                    </div>
                    ${n.stats.length ? `<ul class="notable-stats">${n.stats.map(s => `<li>${esc(s)}</li>`).join("")}</ul>` : ""}
                    ${n.options && n.options.length ? `
                      <div class="notable-options">
                        ${n.options.map(opt => `
                          <div class="notable-opt">
                            <strong>Choice: ${esc(opt.name)}</strong>
                            ${opt.stats.map(s => `<div>${esc(s)}</div>`).join("")}
                          </div>
                        `).join("")}
                      </div>
                    ` : ""}
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </section>
      `;
    } else {
      tabContent = `
        <section class="page-section" id="sec-meta">
          <div class="page-section-head">
            <h2>1.0 Launch Consensus, Patch Changes &amp; Outdated Guide Traps</h2>
          </div>
          <div class="page-two-col" style="margin-bottom:18px">
            <div class="callout" style="margin:0">
              <strong style="color:var(--gold-bright);display:block;margin-bottom:4px">1.0 Launch Consensus</strong>
              ${asc.liveShare ? `<div style="margin-bottom:6px;color:var(--good)"><strong>Live poe.ninja:</strong> ${asc.liveShare.toFixed(2)}% of all indexed Conquerors of Wraeclast characters.</div>` : ""}
              <div style="color:var(--text-dim)">${asc.consensus}</div>
            </div>
            <div class="callout callout-warn" style="margin:0">
              <strong style="color:var(--warn);display:block;margin-bottom:4px">Biggest Trap to Avoid</strong>
              ${esc(asc.friendlyTrap)}
            </div>
          </div>
          <div class="page-two-col">
            <div>
              <h3 style="margin:0 0 10px;font-size:0.82rem;text-transform:uppercase;letter-spacing:0.08em;color:var(--gold)">Key Patch 1.0.0 Changes</h3>
              <ul class="build-list">${renderBulletList(asc.changes)}</ul>
            </div>
            <div style="display:flex;flex-direction:column;gap:18px">
              <div>
                <h3 style="margin:0 0 10px;font-size:0.82rem;text-transform:uppercase;letter-spacing:0.08em;color:var(--good)">What People Are Playing</h3>
                <ul class="build-list">${renderBulletList(asc.playing)}</ul>
              </div>
              <div>
                <h3 style="margin:0 0 10px;font-size:0.82rem;text-transform:uppercase;letter-spacing:0.08em;color:var(--warn)">What to Avoid / Outdated Guides</h3>
                <ul class="build-list">${renderBulletList(asc.avoid)}</ul>
              </div>
            </div>
          </div>
        </section>
        ${renderCreditsHtml()}
      `;
    }

    $("#detail-page").innerHTML = `
      <nav class="page-nav">
        <div class="wrap">
          <div class="page-nav-inner">
            <div class="page-breadcrumbs">
              <button class="btn btn-sm btn-ghost" data-go-home="1">← All Classes</button>
              <span class="crumb-sep">/</span>
              <button class="btn btn-sm btn-ghost" style="color:${cls.color}" data-open-class="${esc(cls.slug)}">${esc(cls.name)}</button>
              <span class="crumb-sep">/</span>
              <strong>${esc(asc.name)}</strong>
            </div>
            <div class="page-nav-actions">
              <button class="btn btn-sm btn-ghost" data-open-builds="1">Build Guides (${BUILDS.length})</button>
              <button class="btn btn-sm btn-ghost" data-open="${esc(prevAsc.slug)}" title="Previous">← ${esc(prevAsc.name)}</button>
              <button class="btn btn-sm btn-ghost" data-open="${esc(nextAsc.slug)}" title="Next">${esc(nextAsc.name)} →</button>
              <button class="compare-btn ${isCmp ? "active" : ""}" data-compare="${esc(asc.slug)}">${isCmp ? "✓ Comparing" : "+ Compare"}</button>
              <button class="btn btn-sm btn-ghost" id="page-copy-link">Copy Link</button>
            </div>
          </div>
          <div class="class-switcher">
            <span class="filter-label" style="align-self:center">${esc(cls.name)} Ascendancies:</span>
            ${siblingAscs.map(s => `<button class="chip ${s.slug === asc.slug ? "active" : ""}" data-open="${esc(s.slug)}">${esc(s.name)}</button>`).join("")}
          </div>
        </div>
      </nav>

      <header class="page-hero" style="--cls-color:${cls.color}">
        <div class="wrap">
          <div class="page-hero-flex">
            <div class="page-hero-main">
              ${iconMarkup(asc, "page-hero-socket")}
              <div>
                <div style="display:flex;align-items:center;flex-wrap:wrap;gap:7px">
                  <button class="badge badge-attr" style="color:${cls.color};cursor:pointer" data-open-class="${esc(cls.slug)}">${esc(cls.name)} · ${esc(cls.attribute)}</button>
                  <span class="badge badge-tier tier-${asc.consensusTier}">1.0 Tier ${asc.consensusTier}</span>
                  ${b ? `<span class="badge badge-tier tier-${b.tier}">Build Tier ${b.tier}</span>` : ""}
                  ${asc.isNewClass ? `<span class="badge badge-new">New in 1.0</span>` : ""}
                  ${asc.liveShare ? `<span class="badge badge-live">${asc.liveShare.toFixed(2)}% Live 1.0 Ladder</span>` : ""}
                  ${b ? `<span class="badge badge-attr">${esc(b.difficulty)}</span>` : ""}
                </div>
                <h1>${esc(asc.name)}${b ? ` <span style="font-size:0.58em;color:var(--gold-bright);font-weight:500">· ${esc(b.title)}</span>` : ""}</h1>
                <p class="page-hero-desc">${enrichGlossaryHtml(esc(b ? b.summary : asc.whatItDoes))}</p>
                <div class="asc-tags">${asc.playstyles.map(t => `<span class="tag">${esc(t)}</span>`).join("")}</div>
                ${b ? renderRatingBars(b.ratings) : ""}
                ${b && b.pros ? `
                  <div class="pros-cons-bar">
                    ${b.pros.map(p => `<span class="pro-pill">✓ ${esc(p)}</span>`).join("")}
                    ${(b.cons || []).map(c => `<span class="con-pill">! ${esc(c)}</span>`).join("")}
                  </div>
                ` : ""}
              </div>
            </div>
            <aside class="blind-card" style="max-width:340px">
              <div class="blind-card-title">✓ Blind-Play: ${asc.quiz.blind}/5 ${blindDots(asc.quiz.blind)}</div>
              <p>${esc(cls.noGuideNote)}</p>
            </aside>
          </div>

          ${(() => {
            const variants = BUILDS_BY_ASC_SLUG[asc.slug] || [];
            if (variants.length <= 1) return "";
            return `
              <div class="variant-switcher">
                <span class="variant-label">Community Builds (${variants.length} variants):</span>
                ${variants.map(v => `<button class="variant-pill ${b && v.slug === b.slug ? "active" : ""}" data-select-variant="${esc(v.slug)}">${esc(v.title)}</button>`).join("")}
              </div>
            `;
          })()}

          <div class="master-tabs" role="tablist">
            ${b ? `<button class="master-tab ${tab === "guide" ? "active" : ""}" data-master-tab="guide">⚔ Starter Build Guide</button>` : ""}
            <button class="master-tab ${tab === "notables" ? "active" : ""}" data-master-tab="notables">★ Official 1.0 Notables (${asc.notables.length})</button>
            <button class="master-tab ${tab === "meta" ? "active" : ""}" data-master-tab="meta">📊 1.0 Meta &amp; Patch Notes</button>
          </div>
        </div>
      </header>

      <main class="wrap page-body">
        ${tabContent}
        <footer class="site-footer">
          <button class="btn btn-sm btn-ghost" data-open-class="${esc(cls.slug)}">← Back to ${esc(cls.name)} Class Page</button>
          <button class="btn btn-sm btn-ghost" data-open-builds="1">All ${BUILDS.length} Build Guides</button>
          <button class="btn btn-sm btn-ghost" data-go-home="1">All 10 Classes</button>
        </footer>
      </main>
    `;
  }

  /* Home View Renderers */
  function renderPulse() {
    const mount = $("#pulse-strip");
    const live = DATA.liveMeta;
    if (!live || !live.topAscendancies || !live.topAscendancies.length) {
      mount.style.display = "none";
      return;
    }
    const pills = live.topAscendancies.map(item => {
      const asc = ASC_BY_SLUG[item.slug];
      if (!asc) return "";
      const img = asc.icon ? `<img src="${esc(asc.icon)}" alt="">` : "";
      return `<button class="pulse-pill" data-open="${esc(asc.slug)}" title="Open ${esc(asc.name)} full page">
        ${img}<span>${esc(asc.name)}</span><span class="pct">${item.share.toFixed(1)}%</span>
      </button>`;
    }).join("");

    mount.innerHTML = `
      <div class="pulse-label">
        <span class="live-dot"></span>
        <span>Live 1.0 Ladder Pulse</span>
        <span class="pulse-count">(${live.total.toLocaleString()} chars · ${esc(live.updatedDate)})</span>
      </div>
      <div class="pulse-pills">${pills}</div>
    `;
  }

  function renderPrimer() {
    const panel = $("#primer-panel");
    panel.classList.toggle("open", state.primerOpen);
    $$(".primer-tab").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.ptab === state.primerTab);
    });
    const items = DATA.primer[state.primerTab] || [];
    $("#primer-grid").innerHTML = items.map(it => `
      <div class="primer-item">
        <h4>${esc(it.title)}</h4>
        <p>${esc(it.body)}</p>
      </div>
    `).join("");
  }

  function renderFilters() {
    const clsGroup = $("#filter-classes");
    clsGroup.innerHTML = `<span class="filter-label">Class</span>` +
      `<button class="chip ${state.classFilter === "ALL" ? "active" : ""}" data-cls="ALL">All (10)</button>` +
      DATA.classes.map(c =>
        `<button class="chip ${state.classFilter === c.name ? "active" : ""}" data-cls="${esc(c.name)}">${esc(c.name)}${c.isNew ? " ★" : ""}</button>`
      ).join("");

    const psGroup = $("#filter-playstyles");
    psGroup.innerHTML = `<span class="filter-label">Style</span>` +
      `<button class="chip ${state.playstyle === "ALL" ? "active" : ""}" data-ps="ALL">Any</button>` +
      DATA.playstyleTags.map(tag =>
        `<button class="chip ${state.playstyle === tag ? "active" : ""}" data-ps="${esc(tag)}">${esc(tag)}</button>`
      ).join("");

    const liveTopCount = DATA.liveMeta?.topAscendancies?.length || 8;
    const tierGroup = $("#filter-tiers");
    tierGroup.innerHTML = `<span class="filter-label">Quick</span>` +
      `<button class="chip chip-new ${state.onlyNew ? "active" : ""}" data-toggle="new">New in 1.0</button>` +
      `<button class="chip ${state.onlyLiveTop ? "active" : ""}" data-toggle="live">Live Top ${liveTopCount}</button>` +
      ["ALL", "S", "A", "B", "C", "D"].map(t =>
        `<button class="chip ${state.tier === t ? "active" : ""}" data-tier="${t}">${t === "ALL" ? "All Tiers" : "Tier " + t}</button>`
      ).join("");

    $("#toolbar-filters").classList.toggle("open", state.mobileFiltersOpen);
  }

  function renderCards(list) {
    if (!list.length) {
      return `<div class="empty-state">
        <p>No ascendancies match your current filters.</p>
        <button class="btn btn-sm" id="reset-filters-inline">Reset Filters</button>
      </div>`;
    }
    const grouped = new Map();
    for (const a of list) {
      if (!grouped.has(a.className)) grouped.set(a.className, []);
      grouped.get(a.className).push(a);
    }

    let html = "";
    for (const [clsName, ascs] of grouped.entries()) {
      const cls = CLASS_MAP[clsName];
      html += `
        <section class="class-section" style="--cls-color:${cls.color}">
          <div class="class-header" data-open-class="${esc(cls.slug)}" title="Open full ${esc(cls.name)} class page">
            <div class="class-header-left">
              <div class="class-emblem">${cls.svg}</div>
              <div>
                <div class="class-title-row">
                  <h2 class="class-name">${esc(cls.name)}</h2>
                  <span class="badge badge-attr">${esc(cls.attribute)}</span>
                  ${cls.isNew ? `<span class="badge badge-new">New in 1.0</span>` : ""}
                </div>
                <p class="class-tagline">${esc(cls.tagline)}</p>
              </div>
            </div>
            <div class="class-header-right">
              <div class="class-noguide">${esc(cls.noGuideNote)}</div>
              <span class="class-open-cta">Open ${esc(cls.name)} Page →</span>
            </div>
          </div>
          <div class="asc-grid">
            ${ascs.map(a => {
              const isCmp = state.compareSlugs.includes(a.slug);
              return `
                <article class="asc-card ${isCmp ? "compared" : ""}" data-open="${esc(a.slug)}">
                  <div class="asc-card-top">
                    ${iconMarkup(a)}
                    <div class="asc-card-head">
                      <div class="asc-name-row">
                        <h3 class="asc-name">${esc(a.name)}</h3>
                        <span class="badge badge-tier tier-${a.consensusTier}" title="1.0 Starter Strength Tier">${a.consensusTier}</span>
                      </div>
                      <div class="asc-badges">
                        ${a.liveShare ? `<span class="badge badge-live" title="Live Conquerors of Wraeclast poe.ninja ladder share">${a.liveShare.toFixed(1)}% Live 1.0</span>` : ""}
                        <span class="badge badge-attr">${a.notables.length} Notables</span>
                      </div>
                    </div>
                  </div>
                  <p class="asc-desc">${esc(a.whatItDoes)}</p>
                  <div class="asc-tags">
                    ${a.playstyles.map(t => `<span class="tag">${esc(t)}</span>`).join("")}
                  </div>
                  <div class="asc-card-foot">
                    <span class="blind-meter">Blind-play ${blindDots(a.quiz.blind)}</span>
                    <button class="compare-btn ${isCmp ? "active" : ""}" data-compare="${esc(a.slug)}">
                      ${isCmp ? "✓ Comparing" : "+ Compare"}
                    </button>
                  </div>
                </article>
              `;
            }).join("")}
          </div>
        </section>
      `;
    }
    return html;
  }

  function renderTiers(list) {
    const tiers = ["S", "A", "B", "C", "D"];
    const tierDesc = {
      S: "Smoothest 1.0 starters & top all-rounders",
      A: "Very strong, reliable 1.0 picks",
      B: "Solid & fun — shines with a bit of focus or gear",
      C: "Niche, experimental, or campaign-swap ascendancies",
      D: "Late-endgame unlock only",
    };
    return tiers.map(t => {
      const items = list.filter(a => a.consensusTier === t);
      if (!items.length) return "";
      return `
        <div class="tier-row">
          <div class="tier-letter tier-${t}">${t}</div>
          <div>
            <div style="font-size:0.78rem;color:var(--text-muted);margin-bottom:10px;">${tierDesc[t]}</div>
            <div class="tier-chips">
              ${items.map(a => `
                <div class="tier-chip-card" data-open="${esc(a.slug)}">
                  ${iconMarkup(a, "notable-socket-sm")}
                  <div class="tier-chip-info">
                    <strong>${esc(a.name)}</strong>
                    <span>${esc(a.className)}${a.liveShare ? ` · ${a.liveShare.toFixed(1)}% Live` : ""}</span>
                  </div>
                </div>
              `).join("")}
            </div>
          </div>
        </div>
      `;
    }).join("") || `<div class="empty-state">No ascendancies match your filters.</div>`;
  }

  function renderTable(list) {
    const tierOrder = { S: 1, A: 2, B: 3, C: 4, D: 5 };
    const sorted = [...list].sort((a, b) => {
      const d = state.sortDir;
      switch (state.sortKey) {
        case "name": return a.name.localeCompare(b.name) * d;
        case "class": return a.className.localeCompare(b.className) * d;
        case "tier": return ((tierOrder[a.consensusTier] || 9) - (tierOrder[b.consensusTier] || 9)) * d;
        case "live": return ((b.liveShare || 0) - (a.liveShare || 0)) * d;
        case "blind": return (b.quiz.blind - a.quiz.blind) * d;
        default: return (a.classOrder - b.classOrder) || a.name.localeCompare(b.name);
      }
    });

    const ath = (col, lbl) => `<th class="${state.sortKey === col ? "is-sorted" : ""}" data-sort="${col}">${lbl} ${sortArrow(state.sortKey, col, state.sortDir)}</th>`;
    return `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              ${ath("name", "Ascendancy")}
              ${ath("class", "Class")}
              ${ath("tier", "1.0 Tier")}
              ${ath("live", "Live 1.0 %")}
              ${ath("blind", "Blind-Play")}
              <th>Playstyles</th>
              <th>Compare</th>
            </tr>
          </thead>
          <tbody>
            ${sorted.map(a => {
              const isCmp = state.compareSlugs.includes(a.slug);
              return `
                <tr data-open="${esc(a.slug)}">
                  <td>
                    <div class="tbl-asc">
                      ${iconMarkup(a, "notable-socket-sm")}
                      <div>
                        <strong style="color:var(--text)">${esc(a.name)}</strong>
                        <div style="font-size:0.75rem;color:var(--text-muted)">${a.notables.length} official 1.0 notables</div>
                      </div>
                    </div>
                  </td>
                  <td><span style="color:${a.classColor};font-weight:600">${esc(a.className)}</span> <span class="badge badge-attr">${esc(a.attribute)}</span></td>
                  <td><span class="badge badge-tier tier-${a.consensusTier}">${a.consensusTier}</span></td>
                  <td>${a.liveShare ? `<span class="badge badge-live">${a.liveShare.toFixed(1)}%</span>` : `<span style="color:var(--text-muted)">—</span>`}</td>
                  <td>${blindDots(a.quiz.blind)}</td>
                  <td>${a.playstyles.map(t => `<span class="tag">${esc(t)}</span>`).join(" ")}</td>
                  <td>
                    <button class="compare-btn ${isCmp ? "active" : ""}" data-compare="${esc(a.slug)}">
                      ${isCmp ? "✓ Added" : "+ Compare"}
                    </button>
                  </td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderMain() {
    const list = getFiltered();
    $("#results-count").textContent = `Showing ${list.length} of ${ASC_LIST.length} ascendancies`;
    const activeFilterCount =
      (state.classFilter !== "ALL" ? 1 : 0) +
      (state.playstyle !== "ALL" ? 1 : 0) +
      (state.tier !== "ALL" ? 1 : 0) +
      (state.onlyNew ? 1 : 0) +
      (state.onlyLiveTop ? 1 : 0) +
      (state.query.trim() ? 1 : 0);

    $("#reset-filters-btn").style.display = activeFilterCount > 0 ? "inline-flex" : "none";
    $("#search-clear").classList.toggle("show", Boolean(state.query));

    $$(".view-btn").forEach(b => b.classList.toggle("active", b.dataset.view === state.view));

    const mount = $("#main-content");
    if (state.view === "cards") mount.innerHTML = renderCards(list);
    else if (state.view === "tiers") mount.innerHTML = renderTiers(list);
    else mount.innerHTML = renderTable(list);
  }

  /* Compare Tray & Modal */
  function renderCompareTray() {
    const tray = $("#compare-tray");
    if (!state.compareSlugs.length) {
      tray.classList.remove("show");
      return;
    }
    tray.classList.add("show");
    const pills = state.compareSlugs.map(slug => {
      const a = ASC_BY_SLUG[slug];
      if (!a) return "";
      return `<span class="tray-pill">
        ${a.icon ? `<img src="${esc(a.icon)}" alt="">` : ""}
        <span>${esc(a.name)}</span>
        <button data-remove-compare="${esc(slug)}" aria-label="Remove ${esc(a.name)}">×</button>
      </span>`;
    }).join("");

    $("#tray-items").innerHTML = pills;
    const openBtn = $("#open-compare-modal");
    openBtn.disabled = state.compareSlugs.length < 2;
    openBtn.textContent = state.compareSlugs.length < 2
      ? "Pick 1 more to compare"
      : `Compare (${state.compareSlugs.length})`;
  }

  function toggleCompare(slug) {
    const idx = state.compareSlugs.indexOf(slug);
    if (idx >= 0) {
      state.compareSlugs.splice(idx, 1);
    } else {
      if (state.compareSlugs.length >= 3) state.compareSlugs.shift();
      state.compareSlugs.push(slug);
    }
    renderCompareTray();
    if (state.route.type === "home") renderMain();
    else renderRoute();
  }

  function openCompareModal() {
    const ascs = state.compareSlugs.map(s => ASC_BY_SLUG[s]).filter(Boolean);
    if (ascs.length < 2) return;
    $("#compare-body").innerHTML = `
      <div class="compare-grid">
        ${ascs.map(a => {
          const cls = CLASS_MAP[a.className];
          return `
            <div class="cmp-col">
              <div style="display:flex;align-items:center;gap:12px">
                ${iconMarkup(a)}
                <div>
                  <div style="font-family:var(--font-display);font-weight:700;font-size:1.1rem">${esc(a.name)}</div>
                  <div style="font-size:0.8rem;color:${cls.color};font-weight:600">${esc(cls.name)} · ${esc(cls.attribute)}</div>
                </div>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:6px">
                <span class="badge badge-tier tier-${a.consensusTier}">Tier ${a.consensusTier}</span>
                ${a.liveShare ? `<span class="badge badge-live">${a.liveShare.toFixed(1)}% Live 1.0</span>` : ""}
                ${a.isNewClass ? `<span class="badge badge-new">New in 1.0</span>` : ""}
              </div>
              <div>
                <div class="cmp-label">Blind-Play Friendliness</div>
                <div>${blindDots(a.quiz.blind)} <span style="font-size:0.78rem;color:var(--text-muted)">(${a.quiz.blind}/5)</span></div>
              </div>
              <div>
                <div class="cmp-label">Fantasy &amp; Playstyle</div>
                <div class="cmp-val">${esc(a.whatItDoes)}</div>
              </div>
              <div>
                <div class="cmp-label">Top Build Idea</div>
                <div class="cmp-val">${esc(a.friendlyBuilds[0] || "")}</div>
              </div>
              <div>
                <div class="cmp-label">Watch-Out</div>
                <div class="cmp-val" style="color:#fde68a">${esc(a.friendlyTrap)}</div>
              </div>
              <div>
                <div class="cmp-label">Signature 1.0 Notables (${a.notables.length})</div>
                <div class="cmp-notables">
                  ${a.notables.slice(0, 5).map(n => `
                    <div class="cmp-notable-row">
                      ${n.icon ? `<img src="${esc(n.icon)}" alt="">` : ""}
                      <span>${esc(n.name)}</span>
                    </div>
                  `).join("")}
                </div>
              </div>
              <button class="btn btn-sm btn-primary" style="margin-top:auto" data-modal-open="${esc(a.slug)}">Open Full Page →</button>
            </div>
          `;
        }).join("")}
      </div>
    `;
    $("#compare-modal").classList.add("open");
    $("#backdrop").classList.add("open");
  }

  function closeModals() {
    $("#quiz-modal").classList.remove("open");
    $("#compare-modal").classList.remove("open");
    $("#backdrop").classList.remove("open");
  }

  /* 7-Step Multi-Select Build Finder Quiz (All 41 Builds) */
  function scoreBuildQuiz(ans) {
    const hasWeapons = ans.weapons.length > 0;
    const hasApm = ans.apm.length > 0;
    const hasPace = ans.pace.length > 0;
    const hasPriority = ans.priority.length > 0;
    const hasDefense = ans.defense.length > 0;
    const hasExp = ans.experience.length > 0;
    const hasAvoid = ans.avoid.length > 0;

    return BUILDS.map(b => {
      const asc = ASC_BY_SLUG[b.primaryAscSlug];
      const qz = b.quiz || {};
      let earned = 0;
      let maxPts = 0;
      const reasons = [];

      if (hasWeapons) {
        maxPts += 35;
        const hits = ans.weapons.filter(w => (qz.weapons || []).includes(w));
        if (hits.length) {
          earned += 30 + Math.min(5, (hits.length - 1) * 3);
          reasons.push(hits.map(h => OPTION_LABELS[`weapons:${h}`].split(/[ ,&]/)[0]).join(" & "));
        }
      }
      if (hasApm) {
        maxPts += 20;
        if (ans.apm.includes(qz.apm)) {
          earned += 20;
          reasons.push(OPTION_LABELS[`apm:${qz.apm}`].split(" ")[0] + " buttons");
        }
      }
      if (hasPace) {
        maxPts += 15;
        const hits = ans.pace.filter(p => (qz.pace || []).includes(p));
        if (hits.length) {
          earned += 12 + Math.min(3, hits.length - 1);
          reasons.push(`${hits[0]} pace`);
        }
      }
      if (hasPriority) {
        maxPts += 18;
        const hits = ans.priority.filter(p => (qz.priority || []).includes(p));
        if (hits.length) {
          earned += 14 + Math.min(4, (hits.length - 1) * 2);
          reasons.push(`great ${hits[0]}`);
        }
      }
      if (hasDefense) {
        maxPts += 14;
        const hits = ans.defense.filter(d => (qz.defense || []).includes(d));
        if (hits.length) {
          earned += 14;
          reasons.push("fits defense");
        }
      }
      if (hasExp) {
        maxPts += 14;
        const hits = ans.experience.filter(ex => (qz.experience || []).includes(ex));
        if (hits.length) {
          earned += 14;
        }
      }

      let pct = maxPts > 0 ? Math.round((earned / maxPts) * 100) : (68 + ((b.ratings?.budget || 3) * 4));
      let penalized = false;
      if (hasAvoid) {
        const badHits = ans.avoid.filter(av => (qz.avoidTags || []).includes(av));
        if (badHits.length) {
          pct -= badHits.length * 42;
          penalized = true;
        }
      }
      if (b.slug === "plants-abyssal-lich") pct -= 35;

      const tierBonus = { S: 4, A: 3, B: 1.5, C: 0, D: -5 }[b.tier] || 0;
      const liveBonus = asc && asc.liveShare ? Math.min(3, asc.liveShare / 5) : 0;
      pct = Math.min(99, Math.max(10, pct));

      return {
        build: b,
        asc,
        pct,
        penalized,
        sortScore: pct + tierBonus * 0.4 + liveBonus * 0.2,
        reasons: reasons.length ? reasons : [`Tier ${b.tier} 1.0 community pick`],
      };
    }).sort((x, y) => y.sortScore - x.sortScore);
  }

  function countStrongMatches(ans) {
    const scored = scoreBuildQuiz(ans);
    return scored.filter(r => !r.penalized && r.pct >= 60).length;
  }

  function renderQuiz() {
    const mount = $("#quiz-body");
    if (state.quizStep < QUIZ_QUESTIONS.length) {
      const q = QUIZ_QUESTIONS[state.quizStep];
      const selected = state.quizAnswers[q.id] || [];
      const pips = QUIZ_QUESTIONS.map((_, i) => `<div class="quiz-pip ${i <= state.quizStep ? "done" : ""}"></div>`).join("");
      const isLast = state.quizStep === QUIZ_QUESTIONS.length - 1;
      const liveMatches = countStrongMatches(state.quizAnswers);

      mount.innerHTML = `
        <div class="quiz-progress">${pips}</div>
        <div class="quiz-header-row">
          <div>
            <h3 class="quiz-q" style="margin:0">${esc(q.title)}</h3>
            <div style="font-size:0.84rem;color:var(--text-dim);margin-top:3px">${esc(q.subtitle)}</div>
          </div>
          <span class="quiz-hint">${selected.length ? `${selected.length} selected` : "Multi-select · Optional"}</span>
        </div>
        <div class="quiz-options">
          ${q.options.map(opt => {
            const isSel = selected.includes(opt.val);
            const avoidCls = q.isAvoidStep ? "quiz-opt-avoid" : "";
            return `
              <button class="quiz-opt ${avoidCls} ${isSel ? "selected" : ""}" data-qtoggle="${esc(opt.val)}" aria-pressed="${isSel}">
                <span class="quiz-check">✓</span>
                <div>
                  <strong>${esc(opt.label)}</strong>
                  <span>${esc(opt.desc)}</span>
                </div>
              </button>
            `;
          }).join("")}
        </div>
        <div class="quiz-footer">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
            ${state.quizStep > 0 ? `<button class="btn btn-sm btn-ghost" id="quiz-back">← Back</button>` : `<span style="font-size:0.78rem;color:var(--text-muted)">Step ${state.quizStep + 1} of ${QUIZ_QUESTIONS.length}</span>`}
            <span class="quiz-live-count">${liveMatches} of ${BUILDS.length} builds match so far</span>
          </div>
          <div style="display:flex;gap:8px;align-items:center">
            ${selected.length > 0 ? `<button class="btn btn-sm btn-ghost" id="quiz-clear-step">Clear</button>` : ""}
            <button class="btn btn-primary" id="quiz-next">
              ${isLast ? "Show My Top Builds →" : (selected.length ? "Next Step →" : "Skip / Any →")}
            </button>
          </div>
        </div>
      `;
    } else {
      const ranked = scoreBuildQuiz(state.quizAnswers);
      const top3 = ranked.slice(0, 3);
      const runnerUps = ranked.slice(3, 6);

      const classScores = new Map();
      for (const r of ranked) {
        const cname = r.build.className;
        const cur = classScores.get(cname) || { best: 0, topBuild: r.build };
        if (r.pct > cur.best) { cur.best = r.pct; cur.topBuild = r.build; }
        classScores.set(cname, cur);
      }
      const bestClasses = [...classScores.entries()]
        .sort((a, b) => b[1].best - a[1].best)
        .slice(0, 3);

      const prefTags = [];
      for (const q of QUIZ_QUESTIONS) {
        for (const v of state.quizAnswers[q.id] || []) {
          prefTags.push((q.isAvoidStep ? "Avoid: " : "") + OPTION_LABELS[`${q.id}:${v}`]);
        }
      }

      mount.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px">
          <div style="font-size:0.9rem;color:var(--text-dim)">Your personalized <strong>Patch 1.0 Build Matches</strong> (scored across all ${BUILDS.length} guides):</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-sm btn-primary" id="quiz-compare-top3">Compare Top 3 Ascendancies</button>
            <button class="btn btn-sm btn-ghost" id="quiz-edit-last">← Adjust Answers</button>
            <button class="btn btn-sm btn-ghost" id="quiz-restart">Start Over</button>
          </div>
        </div>

        ${prefTags.length ? `<div class="quiz-prefs">${prefTags.map(t => `<span class="badge badge-attr">${esc(t)}</span>`).join("")}</div>` : ""}

        <div class="cmp-label">Top 3 Build Recommendations</div>
        <div class="quiz-results" style="margin-top:6px;margin-bottom:20px">
          ${top3.map((r, i) => {
            const cls = CLASS_MAP[r.build.className];
            return `
              <div class="quiz-res-card">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
                  <div style="display:flex;gap:6px;align-items:center">
                    <span class="badge badge-attr">#${i + 1} Pick</span>
                    <span class="badge badge-tier tier-${r.build.tier}">Tier ${r.build.tier}</span>
                  </div>
                  <span class="quiz-match-pct">${r.pct}% Match</span>
                </div>
                <div class="quiz-match-bar"><span style="width:${r.pct}%"></span></div>
                <div style="display:flex;align-items:center;gap:12px">
                  ${r.asc ? iconMarkup(r.asc) : ""}
                  <div>
                    <div style="font-family:var(--font-display);font-weight:700;font-size:1.05rem">${esc(r.build.title)}</div>
                    <div style="font-size:0.8rem;color:${cls ? cls.color : 'var(--gold)'};font-weight:600">${esc(r.build.className)} · ${esc(r.asc ? r.asc.name : "")}</div>
                  </div>
                </div>
                <p style="margin:0;font-size:0.83rem;color:var(--text-dim);flex:1">${esc(r.build.summary)}</p>
                ${renderRatingBars(r.build.ratings, true)}
                <div style="font-size:0.77rem;color:var(--gold-bright)">Why: ${esc(r.reasons.join(" · "))}</div>
                <button class="btn btn-sm btn-primary" data-modal-open-build="${esc(r.build.slug)}">Open This Build Guide →</button>
              </div>
            `;
          }).join("")}
        </div>

        <div class="cmp-label">Strong Runner-Ups (#4–#6 Builds)</div>
        <div class="quiz-runnerups" style="margin-bottom:18px">
          ${runnerUps.map((r, i) => `
            <div class="quiz-runner-card" data-modal-open-build="${esc(r.build.slug)}">
              <div style="display:flex;align-items:center;gap:10px;min-width:0">
                ${r.asc ? iconMarkup(r.asc, "notable-socket-sm") : ""}
                <div style="min-width:0">
                  <strong style="display:block;font-size:0.85rem;color:var(--text)">#${i + 4} ${esc(r.build.title)}</strong>
                  <span style="font-size:0.74rem;color:var(--text-muted)">Tier ${r.build.tier} · ${esc(r.build.className)} · ${esc(r.reasons.slice(0, 2).join(", "))}</span>
                </div>
              </div>
              <span class="quiz-match-pct">${r.pct}%</span>
            </div>
          `).join("")}
        </div>

        <div class="cmp-label">Best Base Classes to Explore</div>
        <div class="quiz-base-classes" style="margin-bottom:0">
          ${bestClasses.map(([cname, info]) => {
            const cls = CLASS_MAP[cname];
            return `
              <div class="quiz-base-card" style="--cls-color:${cls.color}" data-modal-open-class="${esc(cls.slug)}">
                <div class="class-emblem" style="width:36px;height:36px">${cls.svg}</div>
                <div style="flex:1;min-width:0">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
                    <strong style="font-family:var(--font-display);font-size:0.98rem">${esc(cls.name)}</strong>
                    <span class="quiz-match-pct">${info.best}%</span>
                  </div>
                  <div style="font-size:0.75rem;color:var(--text-muted)">Top fit: ${esc(info.topBuild.title)} →</div>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      `;

      $("#quiz-compare-top3").addEventListener("click", () => {
        const uniqueAscs = [...new Set(top3.map(r => r.asc?.slug).filter(Boolean))];
        state.compareSlugs = uniqueAscs;
        renderCompareTray();
        $("#quiz-modal").classList.remove("open");
        if (uniqueAscs.length >= 2) openCompareModal();
      });
    }
  }

  function openQuiz() {
    state.quizStep = 0;
    state.quizAnswers = { weapons: [], apm: [], pace: [], priority: [], defense: [], experience: [], avoid: [] };
    renderQuiz();
    $("#quiz-modal").classList.add("open");
    $("#backdrop").classList.add("open");
  }

  /* Event Delegation */
  document.addEventListener("click", e => {
    const cmpBtn = e.target.closest("[data-compare]");
    if (cmpBtn) {
      e.stopPropagation();
      toggleCompare(cmpBtn.dataset.compare);
      return;
    }

    const cmpClsBtn = e.target.closest("[data-compare-class]");
    if (cmpClsBtn) {
      e.stopPropagation();
      const ascs = ASC_LIST.filter(a => a.className === cmpClsBtn.dataset.compareClass).slice(0, 3);
      state.compareSlugs = ascs.map(a => a.slug);
      renderCompareTray();
      openCompareModal();
      return;
    }

    const remCmp = e.target.closest("[data-remove-compare]");
    if (remCmp) {
      toggleCompare(remCmp.dataset.removeCompare);
      return;
    }

    const bclsChip = e.target.closest("[data-bcls]");
    if (bclsChip) {
      state.buildsClassFilter = bclsChip.dataset.bcls;
      renderBuildsHub();
      return;
    }

    const bdiffChip = e.target.closest("[data-bdiff]");
    if (bdiffChip) {
      state.buildsDiffFilter = bdiffChip.dataset.bdiff;
      renderBuildsHub();
      return;
    }

    const bpsChip = e.target.closest("[data-bps]");
    if (bpsChip) {
      state.buildsPlaystyleFilter = bpsChip.dataset.bps;
      renderBuildsHub();
      return;
    }

    const bssfChip = e.target.closest("[data-bssf]");
    if (bssfChip) {
      state.buildsSsfOnly = !state.buildsSsfOnly;
      renderBuildsHub();
      return;
    }

    const bresetBtn = e.target.closest("[data-breset]");
    if (bresetBtn) {
      state.buildsSearch = "";
      state.buildsFavOnly = false;
      state.buildsSsfOnly = false;
      state.buildsPlaystyleFilter = "ALL";
      state.buildsClassFilter = "ALL";
      state.buildsDiffFilter = "ALL";
      renderBuildsHub();
      return;
    }

    const bviewBtn = e.target.closest("[data-bview]");
    if (bviewBtn) {
      state.buildsView = bviewBtn.dataset.bview;
      renderBuildsHub();
      return;
    }

    const bsortTh = e.target.closest("[data-bsort]");
    if (bsortTh) {
      const k = bsortTh.dataset.bsort;
      if (state.buildsSortKey === k) state.buildsSortDir *= -1;
      else { state.buildsSortKey = k; state.buildsSortDir = 1; }
      renderBuildsHub();
      return;
    }

    const bcmpBtn = e.target.closest("[data-bcmp]");
    if (bcmpBtn) {
      e.stopPropagation();
      const sl = bcmpBtn.dataset.bcmp;
      const idx = state.buildCompareSlugs.indexOf(sl);
      if (idx >= 0) state.buildCompareSlugs.splice(idx, 1);
      else if (state.buildCompareSlugs.length < 3) state.buildCompareSlugs.push(sl);
      else { state.buildCompareSlugs.shift(); state.buildCompareSlugs.push(sl); }
      renderBuildsHub();
      return;
    }

    if (e.target.closest("[data-bcmp-go]")) {
      state.buildsView = "compare";
      renderBuildsHub();
      return;
    }

    if (e.target.closest("[data-bcmp-clear]")) {
      state.buildCompareSlugs = [];
      renderBuildsHub();
      return;
    }

    const openNewPlayer = e.target.closest("[data-open-newplayer]");
    if (openNewPlayer) {
      closeModals();
      navigate("new-player");
      return;
    }

    const modalOpenBuild = e.target.closest("[data-modal-open-build]");
    if (modalOpenBuild) {
      closeModals();
      navigate(`build/${modalOpenBuild.dataset.modalOpenBuild}`);
      return;
    }

    const selectVariantBtn = e.target.closest("[data-select-variant]");
    if (selectVariantBtn && state.route.type === "asc") {
      state.activeBuildSlug = selectVariantBtn.dataset.selectVariant;
      state.gemPhaseIdx = 0;
      state.actBracketIdx = 0;
      renderUnifiedGuidePage(ASC_BY_SLUG[state.route.slug], getActiveBuildForAsc(state.route.slug));
      return;
    }

    const favBtn = e.target.closest("[data-toggle-fav]");
    if (favBtn) {
      e.stopPropagation();
      toggleFavorite(favBtn.dataset.toggleFav);
      if (state.route.type === "builds") renderBuildsHub();
      return;
    }

    const bfavChip = e.target.closest("[data-bfav]");
    if (bfavChip) {
      state.buildsFavOnly = !state.buildsFavOnly;
      renderBuildsHub();
      return;
    }

    const guideStyleBtn = e.target.closest("[data-guide-style]");
    if (guideStyleBtn) {
      state.guideStyle = guideStyleBtn.dataset.guideStyle || "visual";
      try { localStorage.setItem("poe2_site_guide_style", state.guideStyle); } catch (_) {}
      if (state.route.type === "asc") {
        renderUnifiedGuidePage(ASC_BY_SLUG[state.route.slug], getActiveBuildForAsc(state.route.slug));
      }
      return;
    }

    const actBracketBtn = e.target.closest("[data-act-bracket]");
    if (actBracketBtn) {
      state.actBracketIdx = Number(actBracketBtn.dataset.actBracket) || 0;
      if (state.route.type === "asc") {
        renderUnifiedGuidePage(ASC_BY_SLUG[state.route.slug], getActiveBuildForAsc(state.route.slug));
      }
      return;
    }

    const copyBtn = e.target.closest("[data-copy-text]");
    if (copyBtn) {
      copyTextWithFallback(copyBtn.dataset.copyText || "", copyBtn);
      return;
    }

    const gemPhaseBtn = e.target.closest("[data-gem-phase]");
    if (gemPhaseBtn) {
      state.gemPhaseIdx = Number(gemPhaseBtn.dataset.gemPhase) || 0;
      if (state.route.type === "asc") {
        renderUnifiedGuidePage(ASC_BY_SLUG[state.route.slug], getActiveBuildForAsc(state.route.slug));
      }
      return;
    }

    const mtabBtn = e.target.closest("[data-master-tab]");
    if (mtabBtn) {
      state.masterTab = mtabBtn.dataset.masterTab;
      if (state.route.type === "asc") {
        renderUnifiedGuidePage(ASC_BY_SLUG[state.route.slug], getActiveBuildForAsc(state.route.slug));
      }
      return;
    }

    const chkBtn = e.target.closest("[data-chk-idx]");
    if (chkBtn && state.route.type === "asc") {
      const idx = Number(chkBtn.dataset.chkIdx);
      const curBuild = getActiveBuildForAsc(state.route.slug);
      const chkKey = curBuild ? curBuild.slug : state.route.slug;
      const cur = getChecklist(chkKey, state.route.slug);
      const pos = cur.indexOf(idx);
      if (pos >= 0) cur.splice(pos, 1);
      else cur.push(idx);
      saveChecklist(chkKey, cur);
      renderUnifiedGuidePage(ASC_BY_SLUG[state.route.slug], curBuild);
      return;
    }

    if (e.target.closest("[data-chk-reset]") && state.route.type === "asc") {
      const curBuild = getActiveBuildForAsc(state.route.slug);
      const chkKey = curBuild ? curBuild.slug : state.route.slug;
      saveChecklist(chkKey, []);
      renderUnifiedGuidePage(ASC_BY_SLUG[state.route.slug], curBuild);
      return;
    }

    const openBuilds = e.target.closest("[data-open-builds]");
    if (openBuilds) {
      closeModals();
      navigate("builds");
      return;
    }

    const openBuild = e.target.closest("[data-open-build]");
    if (openBuild) {
      closeModals();
      navigate(`build/${openBuild.dataset.openBuild}`);
      return;
    }

    const goHome = e.target.closest("[data-go-home]");
    if (goHome) {
      closeModals();
      navigate("");
      return;
    }

    const modalOpenCls = e.target.closest("[data-modal-open-class]");
    if (modalOpenCls) {
      closeModals();
      navigate(`class/${modalOpenCls.dataset.modalOpenClass}`);
      return;
    }

    const modalOpen = e.target.closest("[data-modal-open]");
    if (modalOpen) {
      closeModals();
      navigate(modalOpen.dataset.modalOpen);
      return;
    }

    const openCls = e.target.closest("[data-open-class]");
    if (openCls) {
      navigate(`class/${openCls.dataset.openClass}`);
      return;
    }

    const scrollBtn = e.target.closest("[data-scroll-to]");
    if (scrollBtn) {
      document.getElementById(scrollBtn.dataset.scrollTo)?.scrollIntoView({ behavior: "smooth" });
      return;
    }

    const openEl = e.target.closest("[data-open]");
    if (openEl) {
      navigate(openEl.dataset.open);
      return;
    }

    if (e.target.closest("#page-copy-link")) {
      navigator.clipboard?.writeText(location.href).then(() => {
        const btn = $("#page-copy-link");
        if (btn) {
          btn.textContent = "Copied!";
          setTimeout(() => (btn.textContent = "Copy Link"), 1400);
        }
      });
      return;
    }

    const clsChip = e.target.closest("[data-cls]");
    if (clsChip) {
      state.classFilter = clsChip.dataset.cls;
      renderFilters();
      renderMain();
      return;
    }

    const psChip = e.target.closest("[data-ps]");
    if (psChip) {
      state.playstyle = psChip.dataset.ps;
      renderFilters();
      renderMain();
      return;
    }

    const tierChip = e.target.closest("[data-tier]");
    if (tierChip) {
      state.tier = tierChip.dataset.tier;
      renderFilters();
      renderMain();
      return;
    }

    const togChip = e.target.closest("[data-toggle]");
    if (togChip) {
      if (togChip.dataset.toggle === "new") state.onlyNew = !state.onlyNew;
      if (togChip.dataset.toggle === "live") state.onlyLiveTop = !state.onlyLiveTop;
      renderFilters();
      renderMain();
      return;
    }

    const viewBtn = e.target.closest("[data-view]");
    if (viewBtn) {
      state.view = viewBtn.dataset.view;
      renderMain();
      return;
    }

    const sortTh = e.target.closest("[data-sort]");
    if (sortTh) {
      const k = sortTh.dataset.sort;
      if (state.sortKey === k) state.sortDir *= -1;
      else { state.sortKey = k; state.sortDir = 1; }
      renderMain();
      return;
    }

    const ptab = e.target.closest("[data-ptab]");
    if (ptab) {
      state.primerTab = ptab.dataset.ptab;
      renderPrimer();
      return;
    }

    /* Quiz multi-select controls */
    const qtog = e.target.closest("[data-qtoggle]");
    if (qtog) {
      const q = QUIZ_QUESTIONS[state.quizStep];
      const arr = state.quizAnswers[q.id];
      const val = qtog.dataset.qtoggle;
      const idx = arr.indexOf(val);
      if (idx >= 0) arr.splice(idx, 1);
      else arr.push(val);
      renderQuiz();
      return;
    }

    if (e.target.closest("#quiz-clear-step")) {
      const q = QUIZ_QUESTIONS[state.quizStep];
      state.quizAnswers[q.id] = [];
      renderQuiz();
      return;
    }

    if (e.target.closest("#quiz-next")) {
      state.quizStep += 1;
      renderQuiz();
      return;
    }

    if (e.target.closest("#quiz-back")) {
      state.quizStep = Math.max(0, state.quizStep - 1);
      renderQuiz();
      return;
    }

    if (e.target.closest("#quiz-edit-last")) {
      state.quizStep = QUIZ_QUESTIONS.length - 1;
      renderQuiz();
      return;
    }

    if (e.target.closest("#quiz-restart")) {
      openQuiz();
      return;
    }

    if (e.target.closest("#reset-filters-inline") || e.target.closest("#reset-filters-btn")) {
      state.query = "";
      state.classFilter = "ALL";
      state.playstyle = "ALL";
      state.tier = "ALL";
      state.onlyNew = false;
      state.onlyLiveTop = false;
      $("#search-input").value = "";
      renderFilters();
      renderMain();
    }
  });

  $("#search-input").addEventListener("input", e => {
    state.query = e.target.value;
    renderMain();
  });

  $("#search-clear").addEventListener("click", () => {
    state.query = "";
    $("#search-input").value = "";
    renderMain();
  });

  $("#toggle-primer-btn").addEventListener("click", () => {
    state.primerOpen = !state.primerOpen;
    renderPrimer();
  });

  $("#close-primer-btn").addEventListener("click", () => {
    state.primerOpen = false;
    renderPrimer();
  });

  $("#mobile-filter-toggle").addEventListener("click", () => {
    state.mobileFiltersOpen = !state.mobileFiltersOpen;
    $("#toolbar-filters").classList.toggle("open", state.mobileFiltersOpen);
  });

  $("#open-quiz-btn").addEventListener("click", openQuiz);
  $("#nav-quiz-btn")?.addEventListener("click", openQuiz);
  $("#close-quiz-btn").addEventListener("click", closeModals);
  $("#open-compare-modal").addEventListener("click", openCompareModal);
  $("#close-compare-btn").addEventListener("click", closeModals);
  $("#backdrop").addEventListener("click", closeModals);
  $("#clear-compare-btn").addEventListener("click", () => {
    state.compareSlugs = [];
    renderCompareTray();
    if (state.route.type === "home") renderMain();
    else renderRoute();
  });

  document.addEventListener("change", e => {
    if (e.target && e.target.matches("[data-bcmp-pick]")) {
      const slotIdx = Number(e.target.dataset.bcmpPick);
      const val = e.target.value;
      const next = [...state.buildCompareSlugs];
      if (val) next[slotIdx] = val;
      else next.splice(slotIdx, 1);
      state.buildCompareSlugs = Array.from(new Set(next.filter(Boolean))).slice(0, 3);
      renderBuildsHub();
    }
  });

  document.addEventListener("input", e => {
    if (e.target && e.target.id === "builds-search-input") {
      state.buildsSearch = e.target.value;
      const mount = document.getElementById("builds-results-mount");
      const hdr = document.getElementById("builds-count-hdr");
      if (mount) {
        const filtered = computeFilteredBuilds();
        mount.innerHTML = renderBuildsResultsHtml(filtered);
        if (hdr) hdr.textContent = `Showing ${filtered.length} of ${BUILDS.length} Build Guides`;
      } else {
        renderBuildsHub();
      }
    }
  });

  document.addEventListener("keydown", e => {
    if (e.key === "Escape") closeModals();
    if ((e.key === "Enter" || e.key === " ") && e.target?.matches?.("[data-open-build][role='button']")) {
      e.preventDefault();
      navigate(`build/${e.target.dataset.openBuild}`);
    }
  });

  window.addEventListener("hashchange", applyRouteFromHash);
  window.addEventListener("popstate", applyRouteFromHash);

  /* Init */
  renderPulse();
  renderPrimer();
  renderFilters();
  renderCompareTray();
  applyRouteFromHash();
})();
