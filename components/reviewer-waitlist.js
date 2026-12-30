// Taxonomy preserved from research_field_selector.js; parity is checked by tests.
export const RESEARCH_GROUPS = [
  {
    id: "health-nutrition-food",
    label: "Human health, nutrition & food safety",
    fields: [
      ["infant-child-nutrition", "Infant and child nutrition", "Formula composition, nutrient requirements, contaminants, developmental outcomes"],
      ["food-safety", "Food safety and foodborne disease", "Pathogens, food contamination, food processing, foodborne illness"],
      ["food-toxicology", "Food toxicology and contaminants", "Heavy metals, toxins, PFAS, microplastics, chemical residues"],
      ["maternal-prenatal-nutrition", "Maternal and prenatal nutrition", "Pregnancy nutrition, supplements, deficiencies, maternal and fetal outcomes"],
      ["public-health-nutrition", "Public health nutrition", "Dietary guidelines, malnutrition, obesity, population-level nutrition"],
      ["food-additives", "Food additives and preservatives", "Emulsifiers, sweeteners, preservatives, colourants, additive safety"],
      ["agricultural-chemicals-food", "Agricultural chemicals in food", "Pesticide residues, herbicides, fungicides, chemical exposure"],
      ["food-microbiology", "Food microbiology", "Microbial contamination, food spoilage, pathogens, microbial safety"]
    ]
  },
  {
    id: "medicine-clinical",
    label: "Medicine & clinical research",
    fields: [
      ["oncology", "Cancer and oncology", "Cancer treatments, chemotherapy, immunotherapy, diagnostics, clinical trials"],
      ["cardiovascular", "Cardiovascular medicine", "Heart disease, hypertension, stroke, prevention and treatment"],
      ["infectious-diseases", "Infectious diseases", "Pathogens, transmission, infectious disease treatments and prevention"],
      ["vaccinology", "Vaccines and vaccinology", "Vaccine development, efficacy, safety, immunogenicity"],
      ["neurology", "Neurology and neurodegenerative disease", "Alzheimer's, Parkinson's, neurological disorders and treatments"],
      ["reproductive-medicine", "Reproductive medicine", "Fertility, contraception, reproductive health and interventions"],
      ["neonatal-medicine", "Neonatal medicine", "Premature infants, newborn care, neonatal treatments and outcomes"],
      ["diabetes-endocrinology", "Diabetes and endocrinology", "Diabetes, insulin, hormones, metabolic disorders"],
      ["psychiatry", "Psychiatry", "Psychiatric treatments, medications, mental health interventions"],
      ["rare-diseases", "Rare diseases and genetics", "Inherited disorders, genetic diagnosis, rare disease treatments"],
      ["clinical-pharmacology", "Clinical pharmacology", "Drug efficacy, dosing, interactions, adverse effects and safety"],
      ["medical-devices", "Medical devices", "Implants, diagnostics, monitoring equipment, device safety"]
    ]
  },
  {
    id: "environmental-health",
    label: "Environmental health & pollution",
    fields: [
      ["air-pollution", "Air pollution", "PM2.5, PM10, ozone, particulate matter and human exposure"],
      ["water-contamination", "Water contamination", "Drinking water, groundwater, industrial pollutants and contaminants"],
      ["chemical-pollution", "Chemical pollution", "Industrial chemicals, solvents, persistent pollutants and exposure"],
      ["heavy-metals", "Heavy metal contamination", "Lead, arsenic, mercury, cadmium and biological effects"],
      ["pfas", "PFAS and persistent chemicals", "Forever chemicals, environmental persistence, exposure and health effects"],
      ["microplastics", "Microplastics", "Environmental distribution, human exposure and ecological toxicity"],
      ["environmental-toxicology", "Environmental toxicology", "Chemical exposure, dose-response, toxicity and biological effects"],
      ["occupational-exposure", "Occupational exposure and health", "Workplace chemicals, dust, radiation and occupational hazards"],
      ["soil-contamination", "Soil contamination", "Industrial pollution, agricultural contamination and soil remediation"]
    ]
  },
  {
    id: "climate-science",
    label: "Climate science",
    fields: [
      ["climate-modelling", "Climate modelling", "Climate projections, model assumptions, validation and uncertainty"],
      ["extreme-weather", "Extreme weather and attribution", "Heatwaves, droughts, floods, storms and climate attribution"],
      ["sea-level-rise", "Sea-level rise and ice sheets", "Glaciers, ice sheets, coastal flooding and sea-level projections"],
      ["carbon-cycle", "Carbon cycle and emissions", "Carbon sinks, greenhouse gases, emissions and sequestration"],
      ["climate-agriculture", "Climate and agriculture", "Crop yields, agricultural resilience and food security"],
      ["climate-health", "Climate and human health", "Heat mortality, infectious diseases and climate-related health risks"],
      ["climate-mitigation", "Climate mitigation", "Carbon capture, emissions reduction and mitigation technologies"],
      ["climate-adaptation", "Climate adaptation", "Infrastructure resilience, community adaptation and vulnerability"]
    ]
  },
  {
    id: "ecology-conservation",
    label: "Ecology & conservation",
    fields: [
      ["biodiversity", "Biodiversity and extinction risk", "Species populations, biodiversity measurements and extinction assessments"],
      ["conservation-biology", "Conservation biology", "Conservation interventions, protected areas and species recovery"],
      ["forest-ecology", "Forest ecology and deforestation", "Forest loss, regeneration, carbon storage and forest ecosystems"],
      ["marine-ecology", "Marine ecology", "Coral reefs, marine biodiversity, ocean ecosystems and fisheries"],
      ["freshwater-ecology", "Freshwater ecology", "Rivers, lakes, wetlands and freshwater ecosystems"],
      ["soil-ecology", "Soil ecology", "Soil organisms, microbial communities and ecosystem health"],
      ["pollination-ecology", "Pollination and insect decline", "Bees, pollinators, insect populations and ecosystem services"],
      ["invasive-species", "Invasive species", "Invasive organisms, ecological disruption and control methods"],
      ["wildlife-management", "Wildlife management", "Wildlife populations, monitoring, habitat and management strategies"],
      ["restoration-ecology", "Restoration ecology", "Reforestation, habitat restoration and ecosystem recovery"]
    ]
  },
  {
    id: "agriculture",
    label: "Agriculture & food production",
    fields: [
      ["crop-science", "Crop science", "Crop yields, resilience, productivity and crop improvement"],
      ["plant-genetics", "Plant genetics and GM crops", "Genetic modification, breeding, crop genetics and biotechnology"],
      ["agricultural-pesticides", "Agricultural pesticides", "Pesticide efficacy, toxicity, resistance and environmental impacts"],
      ["soil-science", "Soil science", "Soil fertility, degradation, regeneration and agricultural soils"],
      ["fertilizers", "Fertilizers and nutrient pollution", "Fertilizer use, nutrient runoff, eutrophication and nitrogen cycles"],
      ["irrigation", "Irrigation and water use", "Water efficiency, groundwater depletion and agricultural water systems"],
      ["sustainable-agriculture", "Sustainable agriculture", "Long-term productivity, regenerative farming and ecological impacts"],
      ["livestock-science", "Livestock science", "Animal health, farming practices, antibiotics and livestock production"],
      ["plant-pathology", "Plant pathology", "Crop diseases, plant pathogens and disease prevention"],
      ["agricultural-economics", "Agricultural economics", "Food security, agricultural policy, markets and farmer livelihoods"]
    ]
  },
  {
    id: "antimicrobial-resistance",
    label: "Antimicrobial resistance & infectious disease",
    fields: [
      ["antibiotic-resistance", "Antibiotic resistance", "Resistant bacteria, resistance mechanisms and transmission"],
      ["antimicrobial-use", "Antimicrobial use", "Antibiotic consumption, stewardship and prescribing practices"],
      ["hospital-infections", "Hospital-acquired infections", "Healthcare-associated infections, prevention and treatment"],
      ["zoonotic-diseases", "Zoonotic diseases", "Diseases transmitted between animals and humans"],
      ["pandemic-preparedness", "Pandemic preparedness", "Pathogen surveillance, outbreak detection and preparedness"],
      ["antifungal-resistance", "Antifungal resistance", "Drug-resistant fungi, treatment failures and resistance mechanisms"],
      ["antiviral-resistance", "Antiviral resistance", "Antiviral drug resistance and treatment effectiveness"],
      ["one-health", "One Health research", "Connections between human, animal and environmental health"]
    ]
  },
  {
    id: "water-infrastructure",
    label: "Water, infrastructure & other public risks",
    fields: [
      ["drinking-water", "Drinking-water safety", "Water quality, contaminants, treatment and drinking-water standards"],
      ["groundwater-hydrology", "Groundwater and hydrology", "Groundwater depletion, recharge, flooding and water availability"],
      ["wastewater", "Wastewater treatment", "Pathogen removal, chemical treatment and wastewater management"],
      ["waterborne-diseases", "Waterborne diseases", "Water-related pathogens, disease transmission and prevention"],
      ["desalination", "Desalination", "Water treatment efficiency, brine disposal and environmental impacts"],
      ["water-resources", "Water-resource management", "Water allocation, scarcity and sustainable management"],
      ["disaster-risk", "Disaster risk science", "Earthquakes, floods, landslides and disaster preparedness"],
      ["energy-safety", "Energy and nuclear safety", "Nuclear safety, power infrastructure and energy storage"],
      ["building-safety", "Building and structural safety", "Structural integrity, construction materials and building resilience"],
      ["radiation-biology", "Radiation biology", "Radiation exposure, biological effects and radiation safety"],
      ["fisheries-science", "Fisheries science", "Fish populations, overfishing, marine resources and food security"],
      ["animal-welfare", "Animal welfare", "Animal health, veterinary care and industrial farming welfare"]
    ]
  }
];


const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

export class ReviewerWaitlist extends HTMLElement {
  static observedAttributes = ['endpoint'];

  #built = false;
  #joined = false;
  #signup;
  #endpoint;
  #categories = new Set();
  #fields = new Set();
  #expanded = new Set();
  #revision = 0;
  #savedRevision = 0;
  #saving = false;
  #failed = false;
  #timer;
  #pageHide = () => this.#flushOnLeave();
  #pageShow = (event) => {
    if (event.persisted && !this.hasAttribute('preview') && this.#joined && this.#revision > this.#savedRevision) {
      this.#failed = false;
      this.#save();
    }
  };

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  connectedCallback() {
    if (!this.#built) {
      this.#build();
      this.#built = true;
    }
    this.#configure();
    window.addEventListener('pagehide', this.#pageHide);
    window.addEventListener('pageshow', this.#pageShow);
  }

  disconnectedCallback() {
    window.removeEventListener('pagehide', this.#pageHide);
    window.removeEventListener('pageshow', this.#pageShow);
    this.#flushOnLeave();
  }

  attributeChangedCallback() {
    if (this.#built) this.#configure();
  }

  #find(selector) { return this.shadowRoot.querySelector(selector); }

  #configure() {
    if (this.#signup) return;
    let available = false;
    try {
      const value = this.getAttribute('endpoint')?.trim();
      if (value) {
        const url = new URL(value, document.baseURI);
        available = !url.username && !url.password &&
          (url.protocol === 'https:' || (url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)));
        if (available) this.#endpoint = url.href;
      }
    } catch { /* An invalid endpoint is configuration, not a completed signup. */ }
    available = (available || this.hasAttribute('preview')) && typeof crypto.randomUUID === 'function';
    this.#find('[data-submit]').disabled = !available;
    this.#find('[data-signup-status]').textContent = available ? '' : 'Signup is currently unavailable. Please try again later.';
  }

  #build() {
    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; width: 100%; max-width: 560px; margin: auto; color: #24352f;
          font: 14px/1.6 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          --border: #dfe5e1; --muted: #64736b; --surface: #fff; --ink: #214c3b; }
        *, *::before, *::after { box-sizing: border-box; }
        [hidden] { display: none !important; }
        h2, h3, p { margin: 0; }
        h2 { font-size: 1.5em; line-height: 1.25; }
        h3 { font-size: 1.2em; line-height: 1.3; }
        #waitlist-title { text-align: center; font-weight: 500; max-width: 440px;
          margin: 0 auto 28px; letter-spacing: -.8px; font-size: 29px; line-height: 1.25; }
        .intro { margin: 16px auto 32px; }
        .intro p { margin: 16px auto; color: #59645e; font-size: 14px; line-height: 1.75; }
        .widget { background: var(--surface); border: 1px solid var(--border); border-radius: 24px;
          box-shadow: 0 16px 48px -20px #24463330, 0 2px 6px #24463305; overflow: hidden; }
        .widget-header { padding: 22px 28px; background: #f8faf8; border-bottom: 1px solid var(--border); }
        .steps { display: flex; align-items: center; gap: 12px; color: var(--muted); font-size: 12px; font-weight: 600; }
        .step { display: flex; align-items: center; gap: 8px; white-space: nowrap; }
        .step-number { display: grid; place-items: center; width: 25px; height: 25px; border-radius: 50%; border: 1px solid var(--border); }
        .step[aria-current=step] { color: var(--ink); }
        .step[aria-current=step] .step-number { color: white; background: var(--ink); border-color: var(--ink); }
        .step-line { height: 1px; background: var(--border); flex: 1; }
        .widget-body { padding: 28px; }
        .eyebrow { font-size: 10px; font-weight: 700; letter-spacing: 1.8px; text-transform: uppercase; color: var(--muted); margin-bottom: 8px; }
        .widget-title { font-size: 25px; letter-spacing: -.8px; font-weight: 600; margin-bottom: 6px; }
        .widget-footer { display: flex; align-items: center; justify-content: space-between; gap: 12px;
          border-top: 1px solid var(--border); padding: 15px 28px; color: var(--muted); font-size: 11px; }
        .preview-note { color: #786034; }
        .success-icon { width: 52px; height: 52px; margin-bottom: 18px; border-radius: 50%; background: #eaf3ed; display: grid; place-items: center; }
        .success-icon svg { width: 26px; fill: none; stroke: var(--ink); stroke-width: 2.5; stroke-linecap: round; stroke-linejoin: round; }
        .success-icon path { stroke-dasharray: 30; stroke-dashoffset: 0; }
        [data-success] > .help { margin-top: 8px; }
        .save-actions { margin-top: 24px; }
        .save-actions .primary { margin-top: 0; }
        @keyframes confirm { from { transform: scale(.65); opacity: 0; } to { transform: scale(1); opacity: 1; } }
        @keyframes draw { from { stroke-dashoffset: 30; } to { stroke-dashoffset: 0; } }
        @keyframes reveal { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @media (prefers-reduced-motion: no-preference) {
          [data-success]:not([hidden]) .success-icon { animation: confirm 400ms cubic-bezier(.2,.8,.2,1) both; }
          [data-success]:not([hidden]) .success-icon path { animation: draw 450ms 150ms ease both; }
          .optional:not([hidden]) { animation: reveal 350ms ease both; }
        }
        @media (max-width: 480px) {
          .widget-body { padding: 24px 20px; }
          .widget-header { padding: 20px; }
          .widget-footer { padding: 15px 20px; flex-wrap: wrap; }
          #waitlist-title { font-size: 26px; }
        }
        .muted, .help { color: var(--muted); }
        .help { font-size: .875em; }
        label { display: block; }
        .control { margin-top: 16px; }
        input:not([type=checkbox]):not([type=radio]), textarea {
          width: 100%; min-width: 0; min-height: 48px; margin-top: 7px;
          padding: 10px 12px; border: 1px solid var(--border); border-radius: 10px;
          background: #fcfdfc; color: #24352f; font: inherit;
        }
        textarea { min-height: 96px; resize: vertical; }
        input[type=checkbox], input[type=radio] { flex: 0 0 auto; width: 18px; height: 18px; margin: 3px 0 0; accent-color: var(--ink); }
        button { min-height: 44px; padding: 8px 16px; border: 1px solid var(--border);
          border-radius: 10px; background: var(--surface); color: var(--ink); font: inherit; cursor: pointer;
          transition: background-color 120ms ease-out; }
        button:hover { background: #f3f3f3; }
        button:disabled { cursor: default; opacity: .65; }
        button.primary { background: var(--ink); border-color: var(--ink); color: white; margin-top: 24px; width: 100%; font-weight: 600; }
        button.primary:hover { background: #173c2d; }
        :is(input, textarea, button):focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
        button.primary:focus-visible { outline-color: var(--ink); }
        h2:focus { outline: none; }
        fieldset { min-width: 0; margin: 0; padding: 0; border: 0; }
        legend { padding: 0; }
        .methods { margin-top: 16px; }
        .options { display: flex; gap: 8px; margin-top: 10px; }
        .options .check { flex: 1; justify-content: center; align-items: center; gap: 6px; padding: 10px 4px;
          border: 1px solid var(--border); border-radius: 10px; font-size: 13px; }
        .options .check:has(:checked) { background: #edf4ef; border-color: #668c77; color: var(--ink); }
        .options input { width: 14px; height: 14px; margin: 0; }
        .check { display: flex; align-items: flex-start; gap: 10px; min-height: 44px; padding: 10px 0; cursor: pointer; }
        .check span { min-width: 0; overflow-wrap: anywhere; }
        .status { font-size: 12px; margin-top: 12px; min-height: 1.5em; overflow-wrap: anywhere; }
        .optional { margin-top: 24px; padding-top: 24px; border-top: 1px solid var(--border); }
        .search-label { margin-top: 24px; }
        [data-groups] { max-height: 360px; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; padding-right: 4px; }
        .results { margin: 8px 0; }
        .group { border: 1px solid var(--border); border-radius: 12px; margin-top: 8px; padding: 0 14px; }
        .group:has([data-category]:checked) { border-color: #7b9c89; background: #f7faf8; }
        .group-header { padding: 12px 0; }
        .group-name { font-weight: 600; }
        .group-header button { padding: 6px 8px; margin-left: 28px; font-size: .875em; }
        .group-count { margin-left: 8px; font-size: .875em; color: var(--muted); }
        .field-list { padding: 0 0 12px 28px; }
        .field { border-top: 1px solid #e6e6e6; padding: 12px 0; }
        .field .help { display: block; margin-top: 2px; }
        .other, .summary { margin-top: 24px; }
        .chips { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
        .chip { display: inline-flex; align-items: center; gap: 8px; max-width: 100%;
          padding: 0 4px 0 8px; border: 1px solid var(--border); border-radius: 10px; font-size: .875em; }
        .chip span { overflow-wrap: anywhere; min-width: 0; }
        .chip button { flex-shrink: 0; min-width: 32px; min-height: 36px; padding: 2px; border: 0; }
        .clear { margin-top: 12px; }
        .trap { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
        @media (prefers-reduced-motion: reduce) { button { transition: none; } }
      </style>
      <section aria-labelledby="waitlist-title">
        <div class="intro">
          <h2 id="waitlist-title">Independent scrutiny of the world's most sensitive research.</h2>

          <p>Scientific fraud and misinformation are on the rise, and public trust in science is in danger.</p>
          <p>Traditional peer review is failing us. It is often cursory, subjective, and far from exhaustive, letting serious flaws go undetected. Even decades-old, highly influential papers at top journals have been found to be compromised.</p>
          <p>Today, we have an opportunity to not only revolutionize how we evaluate research  — more rigorous, transparent, and scalable at far lower human cost — but push it towards the highest level of integrity possible.</p>
          <p>Initially, we will focus on research that directly impacts human safety and public policy — think baby formula toxicology, new drug treatments, and ecological conservation.</p>
          <p>Through a novel review process, humans and AI agents will assess papers together across multiple dimensions — setting a new standard for research quality and reliability that neither could achieve alone.</p>
          <p>Whether you'd like to join as a human reviewer or enlist an AI agent on your behalf, please join the waitlist.</p>
          <p>We’ll email you when we launch.</p>
        </div>
        <div class="widget">
          <div class="widget-header">
            <div class="steps" aria-label="Signup progress">
              <span class="step" data-step-signup aria-current="step"><span class="step-number">1</span> Join the waitlist</span>
              <span class="step-line" aria-hidden="true"></span>
              <span class="step" data-step-interests><span class="step-number">2</span> Your interests</span>
            </div>
          </div>
          <div class="widget-body">
        <form>
          <p class="eyebrow">A better standard for science</p>
          <h3 class="widget-title">Be part of the review.</h3>
          <p class="help">Join a community bringing more rigor to research.</p>
          <fieldset data-identity>
            <label class="control" for="name">Name</label>
            <input id="name" name="name" autocomplete="name" maxlength="120" placeholder="Your full name" required>
            <label class="control" for="email">Email</label>
            <input id="email" name="email" type="email" autocomplete="email" maxlength="254" placeholder="you@example.com" required>
            <fieldset class="methods">
              <legend>How do you plan to review?</legend>
              <div class="options">
                <label class="check"><input type="radio" name="review_method" value="human" required><span>Human</span></label>
                <label class="check"><input type="radio" name="review_method" value="ai_agent"><span>AI agent</span></label>
                <label class="check"><input type="radio" name="review_method" value="both"><span>Both</span></label>
              </div>
            </fieldset>
            <div class="trap" aria-hidden="true"><label>Leave this blank<input name="website" tabindex="-1" autocomplete="off"></label></div>
          </fieldset>
          <button class="primary" type="submit" data-submit>Join the reviewer waitlist</button>
        </form>
        <p class="status" data-signup-status role="status" aria-live="polite"></p>
        <div data-success hidden>
          <div class="success-icon" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="m8 16 5 5 11-11" /></svg></div>
          <h2 tabindex="-1" data-confirmation>You’re on the waitlist.</h2>
          <p class="help">${this.hasAttribute('preview') ? "That’s the first step. Try personalizing your research interests below." : "We’ll email you when we launch. Add your interests to help us find your place."}</p>
          <div class="optional" aria-labelledby="interests-title" hidden>
            <h3 id="interests-title">What fields do you care about?</h3>
            <p class="help" style="margin-top:8px">Choose any broad categories or specific fields. A category records a broad interest; it does not select every field. ${this.hasAttribute('preview') ? 'Hit Save interests to try the final step. This preview does not store your choices.' : 'Your choices save automatically. Hit Save interests when you’re done.'}</p>
            <p class="status" data-save-status role="status" aria-live="polite">No interests added yet.</p>
            <button type="button" data-retry hidden>Retry saving interests</button>
            <label for="search" class="search-label">Search research interests</label>
            <input id="search" type="search" placeholder="Search fields or descriptions">
            <p class="results help" data-results role="status" aria-live="polite"></p>
            <div data-groups>${RESEARCH_GROUPS.map((group) => `
              <section class="group" data-group="${group.id}">
                <div class="group-header">
                  <label class="check group-name"><input type="checkbox" data-category="${group.id}"><span>${escapeHTML(group.label)}</span></label>
                  <button type="button" data-expand="${group.id}" aria-expanded="false" aria-controls="fields-${group.id}" aria-label="Show fields in ${escapeHTML(group.label)}">Show fields (${group.fields.length})</button><span class="group-count" data-count></span>
                </div>
                <div class="field-list" id="fields-${group.id}" hidden>
                  ${group.fields.map(([id, label, help]) => `
                    <label class="check field" data-field-row="${id}"><input type="checkbox" data-field="${id}" aria-labelledby="title-${id}" aria-describedby="help-${id}"><span><span id="title-${id}">${escapeHTML(label)}</span><span class="help" id="help-${id}">${escapeHTML(help)}</span></span></label>
                  `).join('')}
                </div>
              </section>
            `).join('')}</div>
            <p data-empty hidden>No matching interests. You can describe yours below.</p>
            <div class="other"><label for="other">Other research interests</label><textarea id="other" maxlength="4000" placeholder="Describe any areas not listed above"></textarea></div>
            <div class="summary"><h3>Your selections</h3><div class="chips" data-chips></div><p data-no-selection class="help">No categories or fields selected.</p><button type="button" class="clear" data-clear hidden>Clear selected categories and fields</button></div>
            <div class="save-actions"><button class="primary" type="button" data-save>Save interests <span aria-hidden="true">↗</span></button></div>
          </div>
        </div>
          </div>
          <div class="widget-footer"><span>Independent minds. Better science.</span><span>${this.hasAttribute('preview') ? '<span class="preview-note">Preview · Nothing submitted</span>' : 'An invitation when we’re ready.'}</span></div>
        </div>
      </section>`;

    this.#find('form').addEventListener('submit', (event) => {
      event.preventDefault();
      this.#join();
    });
    this.#find('[data-save]').addEventListener('click', () => {
      this.#failed = false;
      this.#edited();
      this.#save();
    });
    this.#find('[data-retry]').addEventListener('click', () => {
      this.#failed = false;
      this.#flushText();
      this.#save();
    });
    this.shadowRoot.addEventListener('change', (event) => {
      const { category, field } = event.target.dataset;
      if (!category && !field) return;
      const set = category ? this.#categories : this.#fields;
      const id = category || field;
      event.target.checked ? set.add(id) : set.delete(id);
      this.#refreshSelections();
      this.#edited();
    });
    this.#find('#search').addEventListener('input', () => this.#filter());
    this.#find('#other').addEventListener('input', () => this.#edited(true));
    this.#find('#other').addEventListener('blur', () => this.#flushText());
    this.shadowRoot.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      if (button.dataset.expand) {
        const id = button.dataset.expand;
        // A deliberate toggle also works during search; the next query opens matches again.
        const panel = this.#find(`#fields-${id}`);
        const expanded = panel.hidden;
        expanded ? this.#expanded.add(id) : this.#expanded.delete(id);
        this.#setExpanded(button, panel, expanded);
      }
      if (button.dataset.remove) this.#remove(button);
      if (button.hasAttribute('data-clear')) {
        this.#categories.clear();
        this.#fields.clear();
        this.#refreshSelections();
        this.#find('#search').focus();
        this.#edited();
      }
    });
  }

  #setExpanded(button, panel, expanded) {
    panel.hidden = !expanded;
    button.setAttribute('aria-expanded', String(expanded));
    const group = RESEARCH_GROUPS.find((item) => item.id === button.dataset.expand);
    button.textContent = `${expanded ? 'Hide' : 'Show'} fields (${group.fields.length})`;
    button.setAttribute('aria-label', `${expanded ? 'Hide' : 'Show'} fields in ${group.label}`);
  }

  #filter() {
    const query = this.#find('#search').value.trim().toLowerCase();
    let groups = 0;
    let fields = 0;
    RESEARCH_GROUPS.forEach((group) => {
      const section = this.#find(`[data-group="${group.id}"]`);
      let matches = 0;
      group.fields.forEach(([id, label, help]) => {
        const match = !query || `${group.id} ${group.label} ${id} ${label} ${help}`.toLowerCase().includes(query);
        section.querySelector(`[data-field-row="${id}"]`).hidden = !match;
        if (match) matches++;
      });
      section.hidden = !matches;
      if (matches) { groups++; fields += matches; }
      this.#setExpanded(section.querySelector('[data-expand]'), section.querySelector('.field-list'), query ? matches > 0 : this.#expanded.has(group.id));
    });
    this.#find('[data-results]').textContent = query ? `${groups} categories, ${fields} matching fields` : '';
    this.#find('[data-empty]').hidden = groups > 0;
  }

  #refreshSelections() {
    this.shadowRoot.querySelectorAll('[data-category]').forEach((input) => { input.checked = this.#categories.has(input.dataset.category); });
    this.shadowRoot.querySelectorAll('[data-field]').forEach((input) => { input.checked = this.#fields.has(input.dataset.field); });
    this.#find('[data-no-selection]').hidden = this.#categories.size + this.#fields.size > 0;
    this.#find('[data-clear]').hidden = this.#categories.size + this.#fields.size === 0;
    const chips = [];
    RESEARCH_GROUPS.forEach((group) => {
      const section = this.#find(`[data-group="${group.id}"]`);
      const count = group.fields.filter(([id]) => this.#fields.has(id)).length;
      section.querySelector('[data-count]').textContent = count ? `${count} fields selected` : '';
      if (this.#categories.has(group.id)) chips.push({ id: group.id, type: 'category', label: `${group.label} (broad interest)` });
      group.fields.forEach(([id, label]) => { if (this.#fields.has(id)) chips.push({ id, type: 'field', label }); });
    });
    this.#find('[data-chips]').innerHTML = chips.map(({ id, type, label }) => `<span class="chip"><span>${escapeHTML(label)}</span><button type="button" data-remove="${id}" data-type="${type}" aria-label="Remove ${escapeHTML(label)}">×</button></span>`).join('');
  }

  #remove(button) {
    const buttons = [...this.shadowRoot.querySelectorAll('[data-remove]')];
    const index = buttons.indexOf(button);
    (button.dataset.type === 'category' ? this.#categories : this.#fields).delete(button.dataset.remove);
    this.#refreshSelections();
    const remaining = this.shadowRoot.querySelectorAll('[data-remove]');
    (remaining[Math.min(index, remaining.length - 1)] || this.#find('#search')).focus();
    this.#edited();
  }

  #emit(name, detail) {
    this.dispatchEvent(new CustomEvent(`reviewer-waitlist:${name}`, { bubbles: true, composed: true, detail }));
  }

  async #request(payload) {
    // Preview is explicitly opt-in and never submits personal data.
    if (this.hasAttribute('preview')) return { ok: true, revision: payload.revision };

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(this.#endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload), signal: controller.signal, keepalive: true,
      });
      const result = await response.json();
      if (!response.ok || result.ok !== true) {
        const error = new Error('The request was not saved.');
        error.status = response.status;
        throw error;
      }
      return result;
    } finally { clearTimeout(timeout); }
  }

  async #join() {
    if (this.#joined || this.#find('form').getAttribute('aria-busy') === 'true' || this.#find('[data-submit]').disabled) return;
    const form = this.#find('form');
    if (!this.#signup) {
      const name = this.#find('#name');
      const email = this.#find('#email');
      name.value = name.value.trim();
      email.value = email.value.trim();
      if (!form.reportValidity()) return;
      this.#signup = {
        operation: 'create', signup_id: crypto.randomUUID(), update_token: crypto.randomUUID(),
        name: name.value, email: email.value,
        review_method: this.#find('[name=review_method]:checked').value,
        website: this.#find('[name=website]').value,
      };
    }
    this.#find('[data-identity]').disabled = true;
    this.#find('[data-submit]').disabled = true;
    form.setAttribute('aria-busy', 'true');
    this.#find('[data-signup-status]').textContent = 'Joining the waitlist…';
    try {
      await this.#request(this.#signup);
      this.#joined = true;
      form.hidden = true;
      this.#find('.intro').hidden = true;
      this.#find('[data-signup-status]').textContent = '';
      this.#find('[data-success]').hidden = false;
      this.#find('[data-confirmation]').focus();
      this.#find('[data-step-signup]').removeAttribute('aria-current');
      this.#find('[data-step-signup] .step-number').textContent = '✓';
      this.#find('[data-step-interests]').setAttribute('aria-current', 'step');
      this.#emit('signup', { signupId: this.#signup.signup_id });
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        await new Promise(resolve => setTimeout(resolve, 850));
      }
      this.#find('.optional').hidden = false;
    } catch (error) {
      if ([400, 413, 422].includes(error.status)) {
        this.#signup = undefined;
        this.#find('[data-identity]').disabled = false;
      }
      this.#find('[data-signup-status]').textContent = this.#signup
        ? 'Couldn’t confirm your signup. Your details are kept here; retry to confirm without creating another entry.'
        : 'Couldn’t save your signup. Check your details and try again.';
      this.#find('[data-submit]').textContent = 'Retry signup';
      this.#emit('error', { operation: 'create', message: 'Signup could not be confirmed.' });
    } finally {
      form.setAttribute('aria-busy', 'false');
      if (!this.#joined) this.#find('[data-submit]').disabled = false;
    }
  }

  #interests() {
    return { category_ids: [...this.#categories], field_ids: [...this.#fields], other_interests: this.#find('#other').value };
  }

  #edited(debounce = false) {
    this.#revision++;
    this.#failed = false;
    clearTimeout(this.#timer);
    this.#timer = undefined;
    this.#find('[data-save]').textContent = 'Save interests';
    this.#find('[data-save-status]').textContent = this.hasAttribute('preview') ? 'Unsaved changes' : 'Saving…';
    this.#find('[data-retry]').hidden = true;
    if (this.hasAttribute('preview')) return;
    if (debounce) this.#timer = setTimeout(() => { this.#timer = undefined; this.#save(); }, 600);
    else this.#save();
  }

  #flushText() {
    if (!this.#timer) return;
    clearTimeout(this.#timer);
    this.#timer = undefined;
    this.#save();
  }

  #flushOnLeave() {
    clearTimeout(this.#timer);
    this.#timer = undefined;
    if (this.hasAttribute('preview') || !this.#joined || this.#revision <= this.#savedRevision) return;
    // Teardown cannot wait for an earlier save; the server rejects stale revisions.
    const revision = this.#revision;
    this.#request({
      operation: 'save', signup_id: this.#signup.signup_id, update_token: this.#signup.update_token,
      revision, ...this.#interests(),
    }).then((result) => {
      if (!Number.isSafeInteger(result.revision) || result.revision < revision) return;
      this.#savedRevision = Math.max(this.#savedRevision, revision);
      if (this.#revision === revision) {
        this.#failed = false;
        this.#find('[data-save-status]').textContent = 'Saved';
        this.#find('[data-retry]').hidden = true;
      }
    }).catch(() => this.#saveFailed(revision));
  }

  #saveFailed(revision) {
    if (revision <= this.#savedRevision) return;
    this.#failed = true;
    this.#find('[data-save-status]').textContent = 'Couldn’t save your latest interests. Your signup is still saved.';
    this.#find('[data-retry]').hidden = false;
    this.#emit('error', { operation: 'save', message: 'Interests could not be saved.' });
  }

  async #save() {
    if (!this.#joined || this.#saving || this.#failed || this.#revision <= this.#savedRevision) return;
    this.#saving = true;
    const revision = this.#revision;
    const interests = this.#interests();
    this.#find('[data-save-status]').textContent = 'Saving…';
    this.#find('[data-retry]').hidden = true;
    try {
      const result = await this.#request({
        operation: 'save', signup_id: this.#signup.signup_id, update_token: this.#signup.update_token,
        revision, ...interests,
      });
      if (!Number.isSafeInteger(result.revision) || result.revision < revision) throw new Error('Save was not acknowledged.');
      this.#savedRevision = Math.max(this.#savedRevision, revision);
      if (this.#revision === revision) {
        this.#find('[data-save-status]').textContent = this.hasAttribute('preview') ? 'Preview complete — your interests look good. Nothing was submitted.' : 'Saved';
        this.#find('[data-save]').textContent = 'Interests saved ✓';
        this.#emit('interests-saved', { signupId: this.#signup.signup_id, revision, ...interests });
      }
    } catch {
      this.#saveFailed(revision);
    } finally {
      this.#saving = false;
      if (!this.#failed && !this.#timer && this.#revision > this.#savedRevision) this.#save();
    }
  }
}

if (!customElements.get('reviewer-waitlist')) customElements.define('reviewer-waitlist', ReviewerWaitlist);
