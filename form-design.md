Below is a Codex-ready implementation specification and a standalone Web Component.
 
**Implementation choices:**

- Native Web Components: custom element, Shadow DOM, HTML, CSS and vanilla JavaScript.
- No React, Vue, Tailwind, or third-party UI dependencies.
- Form-associated custom element, so it can participate in normal HTML form submission.
- Every research option has optional explanatory help text.
- Unlimited multi-selection, search, expandable categories and removable selection chips.
- Emits structured JSON so your backend can store the selections.

I recommend using `<research-field-selector>` as the component name. It can be embedded in your existing survey without coupling it to the rest of your application.

## **1. Component code**

Give Codex this as `research-field-selector.js` (or ask it to integrate it into your existing component structure).

```html

<!-- Usage:
<form action="/reviewer-survey" method="POST">
  <research-field-selector
    name="research_expertise"
    label="Your areas of scientific interest">
  </research-field-selector>
  <button type="submit">Continue</button>
</form>

<script type="module" src="/components/research-field-selector.js"></script>
-->

<script type="module">
const RESEARCH_GROUPS = [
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

class ResearchFieldSelector extends HTMLElement {
  static formAssociated = true;

  #internals;
  #selected = new Set();
  #other = "";
  #search = "";
  #expanded = new Set(RESEARCH_GROUPS.map(group => group.id));

  constructor() {
    super();
    this.#internals = this.attachInternals();
    this.attachShadow({ mode: "open" });
  }

  connectedCallback() {
    this.#render();
    this.#syncFormValue();
  }

  get value() {
    return {
      research_fields: RESEARCH_GROUPS.flatMap(group =>
        group.fields
          .filter(([id]) => this.#selected.has(id))
          .map(([id, label]) => ({
            id,
            category_id: group.id,
            category: group.label,
            field: label
          }))
      ),
      other_research_interests: this.#other
        .split("\n")
        .map(value => value.trim())
        .filter(Boolean)
    };
  }

  set value(value) {
    this.#selected = new Set(
      (value?.research_fields || []).map(field =>
        typeof field === "string" ? field : field.id
      )
    );
    this.#other = Array.isArray(value?.other_research_interests)
      ? value.other_research_interests.join("\n")
      : value?.other_research_interests || "";
    this.#render();
    this.#syncFormValue();
  }

  #escape(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);
  }

  #syncFormValue() {
    const serialized = JSON.stringify(this.value);
    this.#internals.setFormValue(serialized, serialized);
  }

  #render() {
    const shadow = this.shadowRoot;
    const groups = RESEARCH_GROUPS.map(group => {
      const fields = group.fields.filter(([id, label, help]) => {
        if (!this.#search) return true;
        const query = this.#search.toLowerCase();
        return [id, label, help, group.label]
          .some(value => value.toLowerCase().includes(query));
      });

      if (!fields.length) return "";

      const count = fields.filter(([id]) => this.#selected.has(id)).length;
      const expanded = this.#expanded.has(group.id);

      return `
        <section class="group">
          <button
            class="group-heading"
            type="button"
            data-group="${group.id}"
            aria-expanded="${expanded}">
            <span class="group-copy">
              <strong>${this.#escape(group.label)}</strong>
              <small>${count} selected · ${group.fields.length} fields</small>
            </span>
            <span class="chevron" aria-hidden="true">${expanded ? "−" : "+"}</span>
          </button>
          ${expanded ? `
            <div class="fields">
              ${fields.map(([id, label, help]) => `
                <label class="field">
                  <input
                    type="checkbox"
                    value="${id}"
                    ${this.#selected.has(id) ? "checked" : ""}>
                  <span class="field-copy">
                    <span class="field-title">${this.#escape(label)}</span>
                    <span class="field-help">${this.#escape(help)}</span>
                  </span>
                </label>
              `).join("")}
            </div>
          ` : ""}
        </section>
      `;
    }).join("");

    const selectedFields = this.value.research_fields;

    shadow.innerHTML = `
      <style>
        :host {
          display: block;
          color: var(--rfs-text, #242424);
          font-family: inherit;
          font-size: 15px;
          line-height: 1.5;
          --rfs-border: var(--rfs-border-color, #e8e7e4);
          --rfs-muted: var(--rfs-muted-color, #77746f);
          --rfs-accent: var(--rfs-accent-color, #315e50);
          --rfs-surface: var(--rfs-surface-color, #fff);
        }

        * { box-sizing: border-box; }

        .intro { margin-bottom: 22px; }
        .intro h2 {
          font-size: clamp(21px, 3vw, 27px);
          letter-spacing: -0.035em;
          line-height: 1.2;
          margin: 0 0 9px;
          font-weight: 600;
        }
        .intro p { margin: 0; color: var(--rfs-muted); }

        .search {
          width: 100%;
          min-height: 48px;
          border: 1px solid var(--rfs-border);
          border-radius: 9px;
          padding: 0 15px;
          background: var(--rfs-surface);
          color: inherit;
          font: inherit;
          margin-bottom: 16px;
        }
        .search:focus, textarea:focus {
          outline: 2px solid var(--rfs-accent);
          outline-offset: 2px;
        }

        .section-label {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin: 0 0 12px;
          font-size: 13px;
          font-weight: 600;
          letter-spacing: .04em;
          text-transform: uppercase;
        }
        .muted { color: var(--rfs-muted); font-weight: 400; }

        .group {
          border: 1px solid var(--rfs-border);
          border-radius: 11px;
          margin-bottom: 10px;
          overflow: hidden;
          background: var(--rfs-surface);
        }
        .group-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 100%;
          min-height: 65px;
          padding: 13px 16px;
          background: transparent;
          color: inherit;
          border: 0;
          cursor: pointer;
          text-align: left;
          font: inherit;
        }
        .group-heading:hover { background: color-mix(in srgb, var(--rfs-accent) 4%, transparent); }
        .group-copy { display: grid; gap: 3px; }
        .group-copy strong { font-size: 15px; font-weight: 600; }
        .group-copy small { font-size: 12px; color: var(--rfs-muted); }
        .chevron { font-size: 23px; color: var(--rfs-muted); }

        .fields {
          border-top: 1px solid var(--rfs-border);
          padding: 5px 16px 10px;
        }
        .field {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 12px 2px;
          cursor: pointer;
          border-bottom: 1px solid color-mix(in srgb, var(--rfs-border) 65%, transparent);
        }
        .field:last-child { border-bottom: 0; }
        .field input {
          width: 17px;
          height: 17px;
          margin: 3px 0 0;
          flex: 0 0 17px;
          accent-color: var(--rfs-accent);
          cursor: pointer;
        }
        .field-copy { display: grid; gap: 2px; }
        .field-title { font-weight: 500; font-size: 14px; }
        .field-help { color: var(--rfs-muted); font-size: 12px; line-height: 1.45; }

        .empty { padding: 22px; text-align: center; color: var(--rfs-muted); }

        .other { margin-top: 22px; }
        .other label { display: block; font-weight: 600; margin-bottom: 7px; }
        .other textarea {
          display: block;
          width: 100%;
          min-height: 85px;
          padding: 12px;
          border: 1px solid var(--rfs-border);
          border-radius: 9px;
          background: var(--rfs-surface);
          color: inherit;
          font: inherit;
          resize: vertical;
        }

        .summary {
          margin-top: 24px;
          padding-top: 19px;
          border-top: 1px solid var(--rfs-border);
        }
        .chips { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 12px; }
        .chip {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          border: 1px solid color-mix(in srgb, var(--rfs-accent) 25%, var(--rfs-border));
          border-radius: 6px;
          padding: 5px 9px;
          background: color-mix(in srgb, var(--rfs-accent) 6%, transparent);
          color: inherit;
          font: inherit;
          font-size: 12px;
        }
        .remove {
          border: 0;
          background: none;
          color: var(--rfs-muted);
          font-size: 15px;
          cursor: pointer;
          padding: 0;
        }
        .clear {
          border: 0;
          background: transparent;
          color: var(--rfs-muted);
          font: inherit;
          font-size: 12px;
          text-decoration: underline;
          cursor: pointer;
          margin-top: 12px;
          padding: 0;
        }
        @media (max-width: 520px) {
          .fields { padding-left: 12px; padding-right: 12px; }
          .group-heading { padding: 12px; }
        }
      </style>

      <div class="intro">
        <h2>${this.#escape(this.getAttribute("label") || "Your areas of scientific interest")}</h2>
        <p>Select every research area you have experience in, are knowledgeable about, or would be interested in reviewing. There is no selection limit.</p>
      </div>

      <input class="search" type="search"
        placeholder="Search research fields..."
        aria-label="Search research fields"
        value="${this.#escape(this.#search)}">

      <div class="section-label">
        <span>Research disciplines</span>
        <span class="muted">${selectedFields.length} selected</span>
      </div>

      <div class="groups">
        ${groups || '<div class="empty">No matching research fields.</div>'}
      </div>

      <div class="other">
        <label for="other-fields">Other research interests</label>
        <textarea id="other-fields"
          placeholder="Describe any other areas not listed above...">${this.#escape(this.#other)}</textarea>
      </div>

      <div class="summary">
        <div class="section-label">
          <span>Your selections</span>
          <span class="muted">${selectedFields.length} fields</span>
        </div>
        <div class="chips">
          ${selectedFields.map(field => `
            <span class="chip">
              ${this.#escape(field.field)}
              <button class="remove" type="button"
                data-remove="${field.id}"
                aria-label="Remove ${this.#escape(field.field)}">×</button>
            </span>
          `).join("") || '<span class="muted">Your selected fields will appear here.</span>'}
        </div>
        ${selectedFields.length ? '<button class="clear" type="button" data-clear>Clear all selections</button>' : ""}
      </div>
    `;

    this.#bindEvents();
  }

  #bindEvents() {
    const shadow = this.shadowRoot;

    shadow.querySelector(".search").addEventListener("input", event => {
      this.#search = event.target.value;
      this.#render();
      const search = shadow.querySelector(".search");
      search.focus();
      search.setSelectionRange(search.value.length, search.value.length);
    });

    shadow.querySelectorAll(".group-heading").forEach(button => {
      button.addEventListener("click", () => {
        const id = button.dataset.group;
        this.#expanded.has(id)
          ? this.#expanded.delete(id)
          : this.#expanded.add(id);
        this.#render();
      });
    });

    shadow.querySelectorAll('input[type="checkbox"]').forEach(input => {
      input.addEventListener("change", () => {
        input.checked
          ? this.#selected.add(input.value)
          : this.#selected.delete(input.value);
        this.#update();
      });
    });

    shadow.querySelectorAll("[data-remove]").forEach(button => {
      button.addEventListener("click", () => {
        this.#selected.delete(button.dataset.remove);
        this.#render();
        this.#update();
      });
    });

    shadow.querySelector("[data-clear]")?.addEventListener("click", () => {
      this.#selected.clear();
      this.#render();
      this.#update();
    });

    shadow.querySelector("#other-fields").addEventListener("input", event => {
      this.#other = event.target.value;
      this.#update();
    });
  }

  #update() {
    this.#syncFormValue();
    this.dispatchEvent(new CustomEvent("change", {
      bubbles: true,
      composed: true,
      detail: this.value
    }));
    this.dispatchEvent(new CustomEvent("input", {
      bubbles: true,
      composed: true,
      detail: this.value
    }));

    this.#render();
  }

  formResetCallback() {
    this.#selected.clear();
    this.#other = "";
    this.#search = "";
    this.#render();
    this.#syncFormValue();
  }

  formStateRestoreCallback(state) {
    if (!state) return;
    try {
      this.value = JSON.parse(state);
    } catch {
      // Ignore invalid restored form state.
    }
  }
}

if (!customElements.get("research-field-selector")) {
  customElements.define("research-field-selector", ResearchFieldSelector);
}
</script>

```

## **2. How Codex should integrate it**

Give Codex the following instructions alongside the code:

```plaintext

Implement the ResearchFieldSelector Web Component in the existing
website.

Requirements:

1. Use native Web Components, Shadow DOM, HTML, CSS and vanilla JS.
2. Extract the component implementation into:
   components/research-field-selector.js
   Remove the outer <script> wrapper when creating this JS file.
3. Preserve all research categories, field IDs, labels and help text.
4. Do not introduce React, Vue, or third-party dependencies.
5. Integrate the component into the existing reviewer recruitment survey.
6. Ensure selected fields are submitted as structured JSON.
7. Persist submissions in the existing database.
8. Normalize selections into separate reviewer-to-research-field
   relationships, rather than storing only a JSON blob.
9. Preserve stable field IDs across future taxonomy updates.
10. Make the component responsive, keyboard accessible and usable
    with screen readers.
11. Match the existing website's design system. Avoid introducing
    unrelated visual styles.
12. Add tests for multi-selection, search, category expansion,
    removal, form submission, and form reset.

The component should emit a bubbling, composed "change" event
whose detail contains the current structured value.

Do not replace existing survey functionality.
Inspect the existing codebase and adapt the integration accordingly.

```

## **3. What the submitted data looks like**

For example, if someone selects Infant and child nutrition and Oncology:

```json
{
  "research_fields": [
    {
      "id": "infant-child-nutrition",
      "category_id": "health-nutrition-food",
      "category": "Human health, nutrition & food safety",
      "field": "Infant and child nutrition"
    },
    {
      "id": "oncology",
      "category_id": "medicine-clinical",
      "category": "Medicine & clinical research",
      "field": "Cancer and oncology"
    }
  ],
  "other_research_interests": [
    "Synthetic biology"
  ]
}
```

This is easy to parse and analyze, and the stable IDs make it possible to rename labels later without breaking historical records.

## **4. One important future improvement**

I would keep the current component focused on research interests. In a subsequent survey question, ask respondents to distinguish:

- **Experienced in:** Have conducted research or published in this field.
- **Knowledgeable in:** Have substantial subject knowledge.
- **Interested in:** Would like to review research in this field.

That gives DenseLayers three very different signals for reviewer matching.

The component is deliberately designed so you can add those dimensions later without rebuilding the taxonomy.

For the technical foundation, it uses the browser's native form-associated custom element functionality through `ElementInternals.setFormValue()`. [MDN documentation](https://developer.mozilla.org/en-US/docs/Web/API/ElementInternals/setFormValue?utm_source=chatgpt.com).